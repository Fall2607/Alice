import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import {
  ensureEvaluasiRecords,
  ensureKontrakEvaluasiTables,
} from "@/app/lib/kontrakEvaluasiDb";

export const dynamic = "force-dynamic";

interface SaveEvaluasiPayload {
  readonly karyawan_id: string;
  readonly scores: Record<string, number>;
  readonly totalSkor: number;
  readonly indeksPrestasi: number;
  readonly norma: number;
  readonly kategoriNorma: string;
  readonly rekomendasiUtama: string;
  readonly kontrakTahun?: number;
  readonly kelebihan?: string;
  readonly kekurangan?: string;
  readonly pelatihan?: string;
  readonly catatanSaran?: string;
  readonly sumberPenilaian?: "DASHBOARD" | "MAGIC_LINK";
  readonly dinilaiOlehId?: string | null;
  readonly dinilaiOlehNama?: string | null;
  readonly isHCAdmin?: boolean;
}

export async function POST(request: NextRequest) {
  try {
    await ensureKontrakEvaluasiTables();
    const body = (await request.json()) as SaveEvaluasiPayload;

    if (!body.karyawan_id || !body.scores || !body.rekomendasiUtama) {
      return NextResponse.json(
        { message: "Data penilaian tidak lengkap." },
        { status: 400 }
      );
    }

    const karyRes = await pool.query<{
      id: string;
      tanggal_habis_kontrak: string | null;
      atasan_nama: string | null;
    }>(
      `SELECT
         k.id,
         TO_CHAR(k.tanggal_habis_kontrak, 'YYYY-MM-DD') AS tanggal_habis_kontrak,
         atasan.nama_lengkap AS atasan_nama
       FROM karyawan k
       LEFT JOIN karyawan atasan ON k.atasan_id = atasan.id
       WHERE k.id = $1
       LIMIT 1`,
      [body.karyawan_id]
    );

    if (karyRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Pegawai tidak ditemukan." },
        { status: 404 }
      );
    }

    const tanggalHabisKontrak = karyRes.rows[0].tanggal_habis_kontrak;
    if (!tanggalHabisKontrak) {
      return NextResponse.json(
        { message: "Pegawai tidak memiliki tanggal habis kontrak aktif." },
        { status: 400 }
      );
    }

    await ensureEvaluasiRecords([
      {
        karyawanId: body.karyawan_id,
        tanggalHabisKontrak,
      },
    ]);

    const existingRes = await pool.query<{
      id: string;
      is_ditindaklanjuti: boolean;
    }>(
      `SELECT id, is_ditindaklanjuti
       FROM evaluasi_kontrak
       WHERE karyawan_id = $1 AND tanggal_habis_kontrak = $2::date
       LIMIT 1`,
      [body.karyawan_id, tanggalHabisKontrak]
    );

    const existing = existingRes.rows[0];
    if (existing?.is_ditindaklanjuti && !body.isHCAdmin) {
      return NextResponse.json(
        {
          message:
            "Evaluasi ini sudah ditindaklanjuti oleh HC/HRD sehingga tidak dapat diubah lagi.",
        },
        { status: 403 }
      );
    }

    const assessorName =
      body.dinilaiOlehNama?.trim() ||
      karyRes.rows[0].atasan_nama ||
      "Penilai";

    const updateRes = await pool.query(
      `UPDATE evaluasi_kontrak
       SET status_penilaian = 'SELESAI',
           tgl_dinilai = COALESCE(tgl_dinilai, NOW()),
           dinilai_oleh_id = COALESCE($1::uuid, dinilai_oleh_id),
           dinilai_oleh_nama = $2,
           sumber_penilaian = COALESCE($3, 'DASHBOARD'),
           scores = $4::jsonb,
           total_skor = $5,
           indeks_prestasi = $6,
           norma = $7,
           kategori_norma = $8,
           rekomendasi_utama = $9,
           kontrak_tahun = $10,
           kelebihan = $11,
           kekurangan = $12,
           pelatihan = $13,
           catatan_saran = $14,
           updated_at = NOW()
       WHERE id = $15::uuid
       RETURNING *`,
      [
        body.dinilaiOlehId || null,
        assessorName,
        body.sumberPenilaian || "DASHBOARD",
        JSON.stringify(body.scores),
        body.totalSkor,
        body.indeksPrestasi,
        body.norma,
        body.kategoriNorma,
        body.rekomendasiUtama,
        body.kontrakTahun || 1,
        body.kelebihan || "",
        body.kekurangan || "",
        body.pelatihan || "",
        body.catatanSaran || "",
        existing.id,
      ]
    );

    return NextResponse.json({
      message: "Hasil evaluasi kinerja berhasil disimpan permanen.",
      data: updateRes.rows[0],
    });
  } catch (error) {
    console.error("POST /api/karyawan/kontrak/evaluasi error:", error);
    return NextResponse.json(
      {
        message: "Gagal menyimpan hasil evaluasi kinerja.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
