import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { ensureSuratSakitTable } from "../route";
import { injectSakitToShift, restoreShiftFromSakit } from "../inject-shift";
import {
  createDelegasiOvertimeEntries,
  resolveShiftSlotsForSickEmployee,
  type ResolvedOvertimeSlot,
} from "@/app/lib/suratSakitDelegation";

export const dynamic = "force-dynamic";

/**
 * POST /api/surat-sakit/approve
 * Alur Persetujuan Surat Sakit:
 * 1. Hanya membutuhkan ACC 1 Level Atasan Langsung (sesuai karyawan.atasan_id di database:
 *    bisa Koordinator, SPV, Kabid, atau Direktur).
 * 2. Setelah di-ACC oleh 1 level atasan langsung tersebut:
 *    - Jika pemohon bukan dari divisi HC, status lanjut ke 'Menunggu HC' (untuk diketahui/diverifikasi HC).
 *    - Jika pemohon dari divisi HC atau disetujui langsung oleh HC, status menjadi 'Disetujui'.
 * 3. Jika ditolak ('reject'), jadwal shift 'Sakit' yang sudah diplot saat submit
 *    akan dikembalikan ke jadwal shift semula dari backup_jadwal.
 */
export async function POST(request: NextRequest) {
  try {
    await ensureSuratSakitTable();

    const body = await request.json();
    const {
      surat_sakit_id,
      action,
      approver_id,
      is_hc,
      catatan,
      delegasi_karyawan_id,
      is_delegasi_lembur,
      delegasi_jam_mulai,
      delegasi_jam_selesai,
    } = body;

    if (!surat_sakit_id || !["approve", "reject"].includes(action)) {
      return NextResponse.json(
        { message: "Parameter surat_sakit_id dan action (approve/reject) wajib diisi." },
        { status: 400 }
      );
    }

    const skdRes = await pool.query(
      `SELECT
        s.*,
        k.atasan_id,
        k.nama_lengkap,
        d.nama_departemen,
        r.nama_role
       FROM pengajuan_surat_sakit s
       JOIN karyawan k ON s.karyawan_id = k.id
       LEFT JOIN jabatan j ON k.jabatan_id = j.id
       LEFT JOIN departemen d ON j.departemen_id = d.id
       LEFT JOIN users u ON (k.user_id = u.id OR k.email = u.email)
       LEFT JOIN roles r ON u.role_id = r.id
       WHERE s.id = $1
       LIMIT 1`,
      [surat_sakit_id]
    );

    if (skdRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Data pengajuan surat sakit tidak ditemukan." },
        { status: 404 }
      );
    }

    const skd = skdRes.rows[0];

    if (skd.status === "Disetujui" || skd.status === "Ditolak") {
      return NextResponse.json(
        { message: "Pengajuan surat sakit ini sudah selesai diproses sebelumnya." },
        { status: 400 }
      );
    }

    const deptName = (skd.nama_departemen || "").toUpperCase();
    const roleName = (skd.nama_role || "").toUpperCase();
    const isApplicantHC =
      deptName.includes("HC") ||
      deptName.includes("HUMAN CAPITAL") ||
      deptName.includes("HRD") ||
      roleName.includes("HRD") ||
      roleName.includes("HC") ||
      roleName.includes("HUMAN CAPITAL");

    if (action === "reject") {
      let approverName = "Atasan/HC";
      if (approver_id) {
        const appRes = await pool.query(
          `SELECT nama_lengkap FROM karyawan WHERE id = $1 LIMIT 1`,
          [approver_id]
        );
        if (appRes.rows[0]?.nama_lengkap) {
          approverName = appRes.rows[0].nama_lengkap;
        }
      }

      const rejectedByLabel =
        skd.status === "Menunggu HC" ? `HC (${approverName})` : `Atasan (${approverName})`;

      const updateRes = await pool.query(
        `UPDATE pengajuan_surat_sakit
         SET status = 'Ditolak',
             rejected_by = $1,
             catatan_verifikasi = COALESCE($2, catatan_verifikasi),
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [rejectedByLabel, catatan || null, surat_sakit_id]
      );

      // Kembalikan jadwal shift semula karena surat sakit ditolak
      await restoreShiftFromSakit({
        karyawanId: skd.karyawan_id,
        tanggalMulai: skd.tanggal_mulai,
        tanggalSelesai: skd.tanggal_selesai,
        backupJadwal: skd.backup_jadwal,
      });

      return NextResponse.json({
        message: "Pengajuan surat sakit ditolak dan jadwal shift karyawan telah dikembalikan.",
        data: updateRes.rows[0],
      });
    }

    // ACTION === "approve"
    if (skd.status === "Menunggu Atasan") {
      const isDirectAtasan = Boolean(approver_id && skd.atasan_id === approver_id);
      let isSuperAdmin = false;

      if (!isDirectAtasan && approver_id) {
        const roleRes = await pool.query(
          `SELECT r.nama_role
           FROM users u
           LEFT JOIN roles r ON u.role_id = r.id
           LEFT JOIN karyawan k ON (k.user_id = u.id OR k.email = u.email)
           WHERE k.id = $1`,
          [approver_id]
        );
        const approverRole = (roleRes.rows[0]?.nama_role || "").toLowerCase();
        isSuperAdmin = approverRole === "admin" || approverRole === "superadmin";
      }

      if (!isDirectAtasan && !isSuperAdmin) {
        return NextResponse.json(
          {
            message:
              "Tidak diizinkan. Hanya Atasan Langsung (1 level sesuai struktur pegawai) yang dapat menyetujui tahap ini.",
          },
          { status: 403 }
        );
      }

      const effectiveDelegasiId: string | null =
        delegasi_karyawan_id || skd.delegasi_karyawan_id || null;
      if (!effectiveDelegasiId) {
        return NextResponse.json(
          {
            message:
              "Atasan wajib memilih delegasi pengganti sebelum menyetujui surat sakit.",
          },
          { status: 400 }
        );
      }

      if (effectiveDelegasiId === skd.karyawan_id) {
        return NextResponse.json(
          {
            message:
              "Delegasi pengganti tidak boleh sama dengan karyawan yang sedang sakit.",
          },
          { status: 400 }
        );
      }

      const shouldCreateOvertime = Boolean(is_delegasi_lembur);
      let resolvedOvertimeSlots: readonly ResolvedOvertimeSlot[] = [];

      if (shouldCreateOvertime) {
        const slotClient = await pool.connect();
        try {
          const resolved = await resolveShiftSlotsForSickEmployee({
            client: slotClient,
            karyawanId: skd.karyawan_id,
            tanggalMulai: skd.tanggal_mulai,
            tanggalSelesai: skd.tanggal_selesai,
            backupJadwal: skd.backup_jadwal,
            fallbackJamMulai: delegasi_jam_mulai || null,
            fallbackJamSelesai: delegasi_jam_selesai || null,
          });
          if (resolved.missingDates.length > 0) {
            return NextResponse.json(
              {
                message: `Karyawan tidak memiliki jadwal shift pada tanggal ${resolved.missingDates.join(", ")}. Isi jam mulai & selesai lembur manual.`,
              },
              { status: 400 }
            );
          }
          resolvedOvertimeSlots = resolved.slots;
        } finally {
          slotClient.release();
        }
      }

      // Cukup 1 level atasan saja: tidak ada tahap Menunggu SPV.
      // Setelah di-ACC atasan langsung (baik Koordinator, SPV, atau Kabid), langsung diteruskan ke HC untuk diketahui.
      const nextStatus = isApplicantHC ? "Disetujui" : "Menunggu HC";

      const updateRes = await pool.query(
        `UPDATE pengajuan_surat_sakit
         SET status = $1,
             atasan_approved_by_id = $2,
             atasan_approved_at = NOW(),
             catatan_verifikasi = COALESCE($3, catatan_verifikasi),
             delegasi_karyawan_id = $4,
             is_delegasi_lembur = $5,
             delegasi_jam_mulai = $6,
             delegasi_jam_selesai = $7,
             updated_at = NOW()
         WHERE id = $8
         RETURNING *`,
        [
          nextStatus,
          approver_id || null,
          catatan || null,
          effectiveDelegasiId,
          shouldCreateOvertime,
          shouldCreateOvertime ? delegasi_jam_mulai || null : null,
          shouldCreateOvertime ? delegasi_jam_selesai || null : null,
          surat_sakit_id,
        ]
      );

      // Pastikan jadwal shift Sakit tetap terplot
      await injectSakitToShift({
        suratSakitId: skd.id,
        karyawanId: skd.karyawan_id,
        tanggalMulai: skd.tanggal_mulai,
        tanggalSelesai: skd.tanggal_selesai,
      });

      let overtimeCreatedCount = 0;
      if (shouldCreateOvertime && resolvedOvertimeSlots.length > 0) {
        const otClient = await pool.connect();
        try {
          await otClient.query("BEGIN");
          overtimeCreatedCount = await createDelegasiOvertimeEntries({
            client: otClient,
            delegasiKaryawanId: effectiveDelegasiId,
            sickEmployeeName: skd.nama_lengkap,
            assignerId: approver_id || null,
            slots: resolvedOvertimeSlots,
          });
          await otClient.query("COMMIT");
        } catch (otErr) {
          await otClient.query("ROLLBACK");
          throw otErr;
        } finally {
          otClient.release();
        }
      }

      return NextResponse.json({
        message:
          overtimeCreatedCount > 0
            ? `Surat sakit disetujui, delegasi ditetapkan, dan ${overtimeCreatedCount} jadwal lembur otomatis masuk ke Ajuan Lembur.`
            : nextStatus === "Menunggu HC"
            ? "Surat sakit disetujui oleh Atasan Langsung dengan delegasi dan diteruskan untuk diketahui HC."
            : "Surat sakit telah disetujui sepenuhnya dengan delegasi.",
        data: updateRes.rows[0],
        overtimeCreatedCount,
      });
    }

    if (skd.status === "Menunggu HC" || skd.status === "Menunggu Verifikasi HC") {
      if (!is_hc) {
        return NextResponse.json(
          { message: "Tidak diizinkan. Tahap ini membutuhkan verifikasi / diketahui oleh HC." },
          { status: 403 }
        );
      }

      const updateRes = await pool.query(
        `UPDATE pengajuan_surat_sakit
         SET status = 'Disetujui',
             hc_approved_by_id = $1,
             hc_approved_at = NOW(),
             verified_by_id = $1,
             verified_at = NOW(),
             catatan_verifikasi = COALESCE($2, catatan_verifikasi),
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [approver_id || null, catatan || null, surat_sakit_id]
      );

      // Pastikan jadwal shift Sakit terplot di karyawan_shift
      await injectSakitToShift({
        suratSakitId: skd.id,
        karyawanId: skd.karyawan_id,
        tanggalMulai: skd.tanggal_mulai,
        tanggalSelesai: skd.tanggal_selesai,
      });

      return NextResponse.json({
        message: "Surat sakit telah diketahui & disetujui oleh HC.",
        data: updateRes.rows[0],
      });
    }

    return NextResponse.json(
      { message: "Status surat sakit tidak dapat diproses." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/surat-sakit/approve error:", error);
    return NextResponse.json(
      {
        message: "Gagal memproses persetujuan surat sakit.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
