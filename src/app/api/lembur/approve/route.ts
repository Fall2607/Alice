import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { ensureLemburColumns } from "@/app/lib/lemburService";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    await ensureLemburColumns();

    const body = await request.json();
    const {
      lembur_id,
      action,
      approver_id,
      is_hc,
      catatan,
    }: {
      lembur_id?: string;
      action?: "approve" | "reject";
      approver_id?: string;
      is_hc?: boolean;
      catatan?: string;
    } = body;

    if (!lembur_id || !action || !["approve", "reject"].includes(action)) {
      return NextResponse.json(
        { message: "Parameter lembur_id dan action (approve/reject) wajib diisi." },
        { status: 400 }
      );
    }

    const lemburRes = await pool.query(
      `SELECT
        pl.*,
        k.atasan_id,
        k.nama_lengkap,
        d.nama_departemen,
        r.nama_role
       FROM pengajuan_lembur pl
       JOIN karyawan k ON pl.karyawan_id = k.id
       LEFT JOIN jabatan j ON k.jabatan_id = j.id
       LEFT JOIN departemen d ON j.departemen_id = d.id
       LEFT JOIN users u ON (k.user_id = u.id OR k.email = u.email)
       LEFT JOIN roles r ON u.role_id = r.id
       WHERE pl.id = $1
       LIMIT 1`,
      [lembur_id]
    );

    if (lemburRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Data pengajuan lembur tidak ditemukan." },
        { status: 404 }
      );
    }

    const lembur = lemburRes.rows[0];
    if (lembur.status !== "Pending") {
      return NextResponse.json(
        { message: `Pengajuan lembur ini sudah diproses (${lembur.status}).` },
        { status: 400 }
      );
    }

    const currentStage: string =
      lembur.approval_stage ||
      (lembur.tipe_lembur === "Penugasan" ? "Menunggu HC" : "Menunggu Atasan");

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
        currentStage === "Menunggu HC" ? `HC (${approverName})` : `Atasan (${approverName})`;

      const upd = await pool.query(
        `UPDATE pengajuan_lembur
         SET status = 'Ditolak'::status_approval_enum,
             approval_stage = 'Ditolak',
             rejected_by = $1,
             catatan_approval = COALESCE($2, catatan_approval),
             approved_by_id = COALESCE($3, approved_by_id)
         WHERE id = $4
         RETURNING *`,
        [rejectedByLabel, catatan || null, approver_id || null, lembur_id]
      );

      return NextResponse.json({
        message: "Pengajuan lembur ditolak.",
        data: upd.rows[0],
      });
    }

    // ACTION === "approve"
    if (currentStage === "Menunggu Atasan") {
      const isDirectAtasan = Boolean(approver_id && lembur.atasan_id === approver_id);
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
              "Tidak diizinkan. Hanya Atasan Langsung (1 level) yang dapat menyetujui tahap ini.",
          },
          { status: 403 }
        );
      }

      const deptName = (lembur.nama_departemen || "").toUpperCase();
      const roleName = (lembur.nama_role || "").toUpperCase();
      const isApplicantHC =
        deptName.includes("HC") ||
        deptName.includes("HUMAN CAPITAL") ||
        deptName.includes("HRD") ||
        roleName.includes("HRD") ||
        roleName.includes("HC") ||
        roleName.includes("HUMAN CAPITAL");

      if (isApplicantHC) {
        const upd = await pool.query(
          `UPDATE pengajuan_lembur
           SET status = 'Disetujui'::status_approval_enum,
               approval_stage = 'Disetujui',
               atasan_approved_by_id = $1,
               atasan_approved_at = NOW(),
               approved_by_id = $1,
               catatan_approval = COALESCE($2, catatan_approval)
           WHERE id = $3
           RETURNING *`,
          [approver_id || null, catatan || null, lembur_id]
        );

        return NextResponse.json({
          message: "Lembur disetujui sepenuhnya.",
          data: upd.rows[0],
        });
      }

      const upd = await pool.query(
        `UPDATE pengajuan_lembur
         SET approval_stage = 'Menunggu HC',
             atasan_approved_by_id = $1,
             atasan_approved_at = NOW(),
             catatan_approval = COALESCE($2, catatan_approval)
         WHERE id = $3
         RETURNING *`,
        [approver_id || null, catatan || null, lembur_id]
      );

      return NextResponse.json({
        message: "Lembur disetujui oleh Atasan dan diteruskan untuk verifikasi HC.",
        data: upd.rows[0],
      });
    }

    if (currentStage === "Menunggu HC") {
      if (!is_hc) {
        return NextResponse.json(
          { message: "Tahap ini membutuhkan verifikasi oleh tim HC / Personalia." },
          { status: 403 }
        );
      }

      const upd = await pool.query(
        `UPDATE pengajuan_lembur
         SET status = 'Disetujui'::status_approval_enum,
             approval_stage = 'Disetujui',
             hc_approved_by_id = $1,
             hc_approved_at = NOW(),
             approved_by_id = COALESCE(atasan_approved_by_id, $1),
             catatan_approval = COALESCE($2, catatan_approval)
         WHERE id = $3
         RETURNING *`,
        [approver_id || null, catatan || null, lembur_id]
      );

      return NextResponse.json({
        message: "Lembur diverifikasi & disetujui oleh HC.",
        data: upd.rows[0],
      });
    }

    return NextResponse.json(
      { message: "Tahap persetujuan lembur tidak valid." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/lembur/approve error:", error);
    return NextResponse.json(
      {
        message: "Gagal memproses persetujuan lembur.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
