import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { injectSakitToShift } from "./inject-shift";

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
      ADD COLUMN IF NOT EXISTS backup_jadwal JSONB;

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
    const atasanId = searchParams.get("atasan_id");
    const status = searchParams.get("status");
    const year = searchParams.get("year");
    const month = searchParams.get("month");

    let query = `
      SELECT
        s.id,
        s.karyawan_id,
        s.jenis_faskes,
        s.nama_faskes,
        s.nama_dokter,
        TO_CHAR(s.tanggal_mulai, 'YYYY-MM-DD') AS tanggal_mulai,
        TO_CHAR(s.tanggal_selesai, 'YYYY-MM-DD') AS tanggal_selesai,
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
        d.nama_departemen,
        lj.nama_level AS nama_jabatan
      FROM pengajuan_surat_sakit s
      JOIN karyawan k ON s.karyawan_id = k.id
      LEFT JOIN karyawan atasan ON k.atasan_id = atasan.id
      LEFT JOIN jabatan atasan_j ON atasan.jabatan_id = atasan_j.id
      LEFT JOIN level_jabatan atasan_lj ON atasan_j.level_jabatan_id = atasan_lj.id
      LEFT JOIN karyawan acc_atasan ON s.atasan_approved_by_id = acc_atasan.id
      LEFT JOIN karyawan acc_hc ON s.hc_approved_by_id = acc_hc.id
      LEFT JOIN jabatan j ON k.jabatan_id = j.id
      LEFT JOIN departemen d ON j.departemen_id = d.id
      LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
      WHERE 1=1
    `;

    const params: unknown[] = [];

    if (karyawanId) {
      params.push(karyawanId);
      query += ` AND s.karyawan_id = $${params.length}`;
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
      jenis_faskes,
      nama_faskes,
      nama_dokter,
      tanggal_mulai,
      tanggal_selesai,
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

    const { atasan_id } = karyRes.rows[0];
    // Bila karyawan punya atasan langsung (Koor / SPV / Kabid / Direktur), masuk ke 'Menunggu Atasan'.
    // Bila karyawan tidak memiliki atasan_id di database, langsung masuk ke 'Menunggu HC'.
    const initialStatus = atasan_id ? "Menunggu Atasan" : "Menunggu HC";

    const calculatedDays =
      typeof jumlah_hari === "number" && jumlah_hari > 0
        ? jumlah_hari
        : Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const insertResult = await pool.query(
      `INSERT INTO pengajuan_surat_sakit (
        karyawan_id,
        jenis_faskes,
        nama_faskes,
        nama_dokter,
        tanggal_mulai,
        tanggal_selesai,
        jumlah_hari,
        diagnosa,
        file_url,
        nama_file,
        ukuran_file,
        status,
        tanggal_pengajuan
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_DATE)
      RETURNING
        id,
        karyawan_id,
        jenis_faskes,
        nama_faskes,
        nama_dokter,
        TO_CHAR(tanggal_mulai, 'YYYY-MM-DD') AS tanggal_mulai,
        TO_CHAR(tanggal_selesai, 'YYYY-MM-DD') AS tanggal_selesai,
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
        jenis_faskes.trim(),
        nama_faskes.trim(),
        nama_dokter.trim(),
        tanggal_mulai,
        tanggal_selesai,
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
    // agar di absensi & rekap kehadiran langsung tercatat Sakit (dan menyimpan backup jadwal semula)
    await injectSakitToShift({
      suratSakitId: createdRow.id,
      karyawanId: karyawan_id,
      tanggalMulai: tanggal_mulai,
      tanggalSelesai: tanggal_selesai,
    });

    return NextResponse.json(
      {
        message:
          "Surat Sakit berhasil dikirim dan jadwal shift Anda pada tanggal tersebut telah otomatis terplot sebagai Sakit.",
        data: createdRow,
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
