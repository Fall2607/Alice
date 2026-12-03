import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { injectSakitToShift } from "./inject-shift";
import {
  createDelegasiOvertimeEntries,
  resolveShiftSlotsForSickEmployee,
  type ResolvedOvertimeSlot,
} from "@/app/lib/suratSakitDelegation";

export const dynamic = "force-dynamic";

let isTableInitialized = false;

export async function ensureSuratSakitTable() {
  if (isTableInitialized) return;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS pengajuan_surat_sakit (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      karyawan_id UUID NOT NULL REFERENCES karyawan(id) ON DELETE CASCADE,
      jenis_faskes VARCHAR(100) NOT NULL,
      nama_faskes VARCHAR(200) NOT NULL,
      nama_dokter VARCHAR(200) NOT NULL,
      tanggal_mulai DATE NOT NULL,
      tanggal_selesai DATE NOT NULL,
      jumlah_hari INT NOT NULL DEFAULT 1,
      diagnosa TEXT NOT NULL,
      file_url TEXT NOT NULL,
      nama_file VARCHAR(255),
      ukuran_file VARCHAR(50),
      status VARCHAR(50) NOT NULL DEFAULT 'Menunggu Atasan',
      catatan_verifikasi TEXT,
      atasan_approved_by_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      atasan_approved_at TIMESTAMP,
      hc_approved_by_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      hc_approved_at TIMESTAMP,
      rejected_by VARCHAR(150),
      backup_jadwal JSONB,
      verified_by_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      verified_at TIMESTAMP,
      tanggal_pengajuan DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    ALTER TABLE pengajuan_surat_sakit
      ADD COLUMN IF NOT EXISTS atasan_approved_by_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS atasan_approved_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS hc_approved_by_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS hc_approved_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS rejected_by VARCHAR(150),
      ADD COLUMN IF NOT EXISTS backup_jadwal JSONB,
      ADD COLUMN IF NOT EXISTS reported_by_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS delegasi_karyawan_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS is_delegasi_lembur BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS delegasi_jam_mulai VARCHAR(10),
      ADD COLUMN IF NOT EXISTS delegasi_jam_selesai VARCHAR(10),
      ADD COLUMN IF NOT EXISTS tanggal_kembali_kerja DATE;

    CREATE INDEX IF NOT EXISTS idx_surat_sakit_karyawan_id ON pengajuan_surat_sakit(karyawan_id);
    CREATE INDEX IF NOT EXISTS idx_surat_sakit_tanggal ON pengajuan_surat_sakit(tanggal_mulai, tanggal_selesai);
    CREATE INDEX IF NOT EXISTS idx_surat_sakit_status ON pengajuan_surat_sakit(status);
  `);

  isTableInitialized = true;
}

export async function GET(request: NextRequest) {
  try {
    await ensureSuratSakitTable();

    const { searchParams } = new URL(request.url);
    const karyawanId = searchParams.get("karyawan_id");
    const includeReported = searchParams.get("include_reported") === "true" || searchParams.get("include_reported") === "1";
    const atasanId = searchParams.get("atasan_id");
    const status = searchParams.get("status");
    const year = searchParams.get("year");
    const month = searchParams.get("month");

    let query = `
      SELECT
        s.id,
        s.karyawan_id,
        s.reported_by_id,
        s.delegasi_karyawan_id,
        COALESCE(s.is_delegasi_lembur, false) AS is_delegasi_lembur,
        s.delegasi_jam_mulai,
        s.delegasi_jam_selesai,
        s.jenis_faskes,
        s.nama_faskes,
        s.nama_dokter,
        TO_CHAR(s.tanggal_mulai, 'YYYY-MM-DD') AS tanggal_mulai,
        TO_CHAR(s.tanggal_selesai, 'YYYY-MM-DD') AS tanggal_selesai,
        TO_CHAR(s.tanggal_kembali_kerja, 'YYYY-MM-DD') AS tanggal_kembali_kerja,
        s.jumlah_hari,
        s.diagnosa,
        s.file_url,
        s.nama_file,
        s.ukuran_file,
        s.status,
        s.catatan_verifikasi,
        s.atasan_approved_by_id,
        s.atasan_approved_at,
        s.hc_approved_by_id,
        s.hc_approved_at,
        s.rejected_by,
        TO_CHAR(s.tanggal_pengajuan, 'YYYY-MM-DD') AS tanggal_pengajuan,
        s.created_at,
        k.nama_lengkap,
        k.nip,
        k.atasan_id,
        atasan.nama_lengkap AS nama_atasan,
        atasan_lj.nama_level AS jabatan_atasan,
        acc_atasan.nama_lengkap AS nama_acc_atasan,
        acc_hc.nama_lengkap AS nama_acc_hc,
        pelapor.nama_lengkap AS nama_pelapor,
        delegasi.nama_lengkap AS nama_delegasi,
        delegasi.nip AS nip_delegasi,
        d.nama_departemen,
        lj.nama_level AS nama_jabatan
      FROM pengajuan_surat_sakit s
      JOIN karyawan k ON s.karyawan_id = k.id
      LEFT JOIN karyawan atasan ON k.atasan_id = atasan.id
      LEFT JOIN jabatan atasan_j ON atasan.jabatan_id = atasan_j.id
      LEFT JOIN level_jabatan atasan_lj ON atasan_j.level_jabatan_id = atasan_lj.id
      LEFT JOIN karyawan acc_atasan ON s.atasan_approved_by_id = acc_atasan.id
      LEFT JOIN karyawan acc_hc ON s.hc_approved_by_id = acc_hc.id
      LEFT JOIN karyawan pelapor ON s.reported_by_id = pelapor.id
      LEFT JOIN karyawan delegasi ON s.delegasi_karyawan_id = delegasi.id
      LEFT JOIN jabatan j ON k.jabatan_id = j.id
      LEFT JOIN departemen d ON j.departemen_id = d.id
      LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
      WHERE 1=1
    `;

    const params: unknown[] = [];

    if (karyawanId) {
      params.push(karyawanId);
      if (includeReported) {
        query += ` AND (s.karyawan_id = $${params.length} OR s.reported_by_id = $${params.length})`;
      } else {
        query += ` AND s.karyawan_id = $${params.length}`;
      }
    }

    // 1-level direct superior filter: hanya bawahan langsung (k.atasan_id = atasanId)
    if (atasanId) {
      params.push(atasanId);
      query += ` AND k.atasan_id = $${params.length}`;
    }

    if (status && status !== "Semua") {
      if (status === "Menunggu") {
        params.push("%Menunggu%");
        query += ` AND s.status ILIKE $${params.length}`;
      } else if (status.includes(",")) {
        const statuses = status.split(",").map((st) => st.trim());
        const placeholders = statuses.map((_, idx) => `$${params.length + idx + 1}`).join(", ");
        params.push(...statuses);
        query += ` AND s.status IN (${placeholders})`;
      } else {
        params.push(status);
        query += ` AND s.status = $${params.length}`;
      }
    }

    if (year && month) {
      params.push(Number(year), Number(month));
      const yIdx = params.length - 1;
      const mIdx = params.length;
      query += ` AND (
        (EXTRACT(YEAR FROM s.tanggal_mulai) = $${yIdx} AND EXTRACT(MONTH FROM s.tanggal_mulai) = $${mIdx})
        OR
        (EXTRACT(YEAR FROM s.tanggal_selesai) = $${yIdx} AND EXTRACT(MONTH FROM s.tanggal_selesai) = $${mIdx})
      )`;
    }

    query += ` ORDER BY s.created_at DESC, s.tanggal_mulai DESC`;

    const result = await pool.query(query, params);
    return NextResponse.json(result.rows, { status: 200 });
  } catch (error) {
    console.error("GET /api/surat-sakit error:", error);
    return NextResponse.json(
      {
        message: "Gagal memuat data pengajuan surat sakit.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureSuratSakitTable();

    const body = await request.json();
    const {
      karyawan_id,
      reported_by_id,
      delegasi_karyawan_id,
      is_delegasi_lembur,
      delegasi_jam_mulai,
      delegasi_jam_selesai,
      jenis_faskes,
      nama_faskes,
      nama_dokter,
      tanggal_mulai,
      tanggal_selesai,
      tanggal_kembali_kerja,
      jumlah_hari,
      diagnosa,
      file_url,
      nama_file,
      ukuran_file,
    } = body;

    if (
      !karyawan_id ||
      !jenis_faskes ||
      !nama_faskes ||
      !nama_dokter ||
      !tanggal_mulai ||
      !tanggal_selesai ||
      !diagnosa ||
      !file_url
    ) {
      return NextResponse.json(
        {
          message:
            "Seluruh kolom wajib diisi termasuk lampiran berkas Surat Keterangan Dokter (SKD).",
        },
        { status: 400 }
      );
    }

    const startDate = new Date(tanggal_mulai);
    const endDate = new Date(tanggal_selesai);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate < startDate) {
      return NextResponse.json(
        { message: "Rentang tanggal mulai dan selesai istirahat medis tidak valid." },
        { status: 400 }
      );
    }

    // Cek atasan_id langsung pada database karyawan (1 level atasan saja + diketahui HC)
    const karyRes = await pool.query(
      `SELECT id, nama_lengkap, atasan_id FROM karyawan WHERE id = $1 LIMIT 1`,
      [karyawan_id]
    );
    if (karyRes.rows.length === 0) {
      return NextResponse.json({ message: "Data karyawan tidak ditemukan." }, { status: 404 });
    }

    const { nama_lengkap: sickEmployeeName, atasan_id } = karyRes.rows[0];
    const effectiveReporterId: string = reported_by_id || karyawan_id;
    const isReportingForSubordinate = effectiveReporterId !== karyawan_id;
    const shouldCreateOvertime = Boolean(isReportingForSubordinate && is_delegasi_lembur);

    if (isReportingForSubordinate) {
      // Validasi level pelapor: hanya Koordinator (bawahan langsung) dan Supervisor (seluruh hierarki bawah)
      const reporterRes = await pool.query(
        `SELECT lj.nama_level
         FROM karyawan k
         LEFT JOIN jabatan j ON k.jabatan_id = j.id
         LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
         WHERE k.id = $1
         LIMIT 1`,
        [effectiveReporterId]
      );
      const levelLower = (reporterRes.rows[0]?.nama_level || "").toLowerCase();
      const isWadirOrDirektur = levelLower.includes("direktur") || levelLower.includes("wadir");
      const isSupervisor = !isWadirOrDirektur && levelLower.includes("supervisor");
      const isKoordinator = !isWadirOrDirektur && levelLower.includes("koordinator");

      if (!isSupervisor && !isKoordinator) {
        return NextResponse.json(
          {
            message:
              "Hanya Koordinator atau Supervisor yang dapat melaporkan surat sakit untuk bawahan.",
          },
          { status: 403 }
        );
      }

      if (isKoordinator && atasan_id !== effectiveReporterId) {
        return NextResponse.json(
          {
            message:
              "Koordinator hanya dapat melaporkan surat sakit untuk staff bawahan langsung.",
          },
          { status: 403 }
        );
      }

      if (isSupervisor) {
        const hierarchyCheck = await pool.query(
          `WITH RECURSIVE subordinates AS (
            SELECT id FROM karyawan WHERE atasan_id = $1
            UNION
            SELECT k.id FROM karyawan k
            INNER JOIN subordinates s ON s.id = k.atasan_id
          ),
          delegated_karyawan AS (
            SELECT k.id FROM karyawan k
            INNER JOIN jabatan j ON k.jabatan_id = j.id
            INNER JOIN schedule_delegations sd ON j.departemen_id = sd.departemen_id
            WHERE sd.karyawan_id = $1
          )
          SELECT 1 FROM (
            SELECT id FROM subordinates UNION SELECT id FROM delegated_karyawan
          ) sub WHERE sub.id = $2 LIMIT 1`,
          [effectiveReporterId, karyawan_id]
        );
        if (hierarchyCheck.rows.length === 0) {
          return NextResponse.json(
            {
              message:
                "Karyawan yang dipilih tidak berada di bawah hierarki Supervisor Anda.",
            },
            { status: 403 }
          );
        }
      }

      if (!delegasi_karyawan_id) {
        return NextResponse.json(
          { message: "Delegasi pengganti wajib dipilih saat melaporkan surat sakit bawahan." },
          { status: 400 }
        );
      }

      if (delegasi_karyawan_id === karyawan_id) {
        return NextResponse.json(
          { message: "Delegasi pengganti tidak boleh sama dengan karyawan yang sakit." },
          { status: 400 }
        );
      }
    }

    // Jika Koor/SPV melapor untuk bawahan, approval atasan otomatis terlewati -> langsung Menunggu HC
    const initialStatus = isReportingForSubordinate
      ? "Menunggu HC"
      : atasan_id
      ? "Menunggu Atasan"
      : "Menunggu HC";

    // Ambil jadwal shift sebelum injectSakitToShift menimpa shift dengan 'Sakit'
    let resolvedOvertimeSlots: readonly ResolvedOvertimeSlot[] = [];
    if (shouldCreateOvertime && delegasi_karyawan_id) {
      const client = await pool.connect();
      try {
        const resolved = await resolveShiftSlotsForSickEmployee({
          client,
          karyawanId: karyawan_id,
          tanggalMulai: tanggal_mulai,
          tanggalSelesai: tanggal_selesai,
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
        client.release();
      }
    }

    const calculatedDays =
      typeof jumlah_hari === "number" && jumlah_hari > 0
        ? jumlah_hari
        : Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const computedReturnDate = tanggal_kembali_kerja || null;

    const insertResult = await pool.query(
      `INSERT INTO pengajuan_surat_sakit (
        karyawan_id,
        reported_by_id,
        delegasi_karyawan_id,
        is_delegasi_lembur,
        delegasi_jam_mulai,
        delegasi_jam_selesai,
        atasan_approved_by_id,
        atasan_approved_at,
        jenis_faskes,
        nama_faskes,
        nama_dokter,
        tanggal_mulai,
        tanggal_selesai,
        tanggal_kembali_kerja,
        jumlah_hari,
        diagnosa,
        file_url,
        nama_file,
        ukuran_file,
        status,
        tanggal_pengajuan
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, CASE WHEN $7::uuid IS NOT NULL THEN NOW() ELSE NULL END,
        $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, CURRENT_DATE
      )
      RETURNING
        id,
        karyawan_id,
        reported_by_id,
        delegasi_karyawan_id,
        is_delegasi_lembur,
        jenis_faskes,
        nama_faskes,
        nama_dokter,
        TO_CHAR(tanggal_mulai, 'YYYY-MM-DD') AS tanggal_mulai,
        TO_CHAR(tanggal_selesai, 'YYYY-MM-DD') AS tanggal_selesai,
        TO_CHAR(tanggal_kembali_kerja, 'YYYY-MM-DD') AS tanggal_kembali_kerja,
        jumlah_hari,
        diagnosa,
        file_url,
        nama_file,
        ukuran_file,
        status,
        TO_CHAR(tanggal_pengajuan, 'YYYY-MM-DD') AS tanggal_pengajuan,
        created_at`,
      [
        karyawan_id,
        effectiveReporterId,
        isReportingForSubordinate ? delegasi_karyawan_id : null,
        shouldCreateOvertime,
        shouldCreateOvertime ? delegasi_jam_mulai || null : null,
        shouldCreateOvertime ? delegasi_jam_selesai || null : null,
        isReportingForSubordinate ? effectiveReporterId : null,
        jenis_faskes.trim(),
        nama_faskes.trim(),
        nama_dokter.trim(),
        tanggal_mulai,
        tanggal_selesai,
        computedReturnDate,
        calculatedDays,
        diagnosa.trim(),
        file_url.trim(),
        nama_file || "Surat_Sakit.pdf",
        ukuran_file || "-",
        initialStatus,
      ]
    );

    const createdRow = insertResult.rows[0];

    // Langsung plot jadwal shift 'Sakit' pada tanggal yang ditandai di karyawan_shift
    await injectSakitToShift({
      suratSakitId: createdRow.id,
      karyawanId: karyawan_id,
      tanggalMulai: tanggal_mulai,
      tanggalSelesai: tanggal_selesai,
    });

    // Jika dijadikan lembur, masukkan ke pengajuan_lembur untuk user delegasi
    let overtimeCreatedCount = 0;
    if (shouldCreateOvertime && delegasi_karyawan_id && resolvedOvertimeSlots.length > 0) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        overtimeCreatedCount = await createDelegasiOvertimeEntries({
          client,
          delegasiKaryawanId: delegasi_karyawan_id,
          sickEmployeeName,
          assignerId: effectiveReporterId,
          slots: resolvedOvertimeSlots,
        });
        await client.query("COMMIT");
      } catch (otErr) {
        await client.query("ROLLBACK");
        throw otErr;
      } finally {
        client.release();
      }
    }

    return NextResponse.json(
      {
        message: isReportingForSubordinate
          ? overtimeCreatedCount > 0
            ? `Surat Sakit bawahan berhasil dilaporkan, jadwal shift diplot Sakit, dan ${overtimeCreatedCount} jadwal lembur delegasi telah dikirim ke Ajuan Lembur.`
            : "Surat Sakit bawahan berhasil dilaporkan dan jadwal shift telah diplot sebagai Sakit."
          : "Surat Sakit berhasil dikirim dan jadwal shift Anda pada tanggal tersebut telah otomatis terplot sebagai Sakit.",
        data: createdRow,
        overtimeCreatedCount,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/surat-sakit error:", error);
    return NextResponse.json(
      {
        message: "Gagal menyimpan pengajuan surat sakit.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
