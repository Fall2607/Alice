import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { ensureKontrakEvaluasiTables } from "@/app/lib/kontrakEvaluasiDb";

export const dynamic = "force-dynamic";

type KeputusanHrd = "PERPANJANG_KONTRAK" | "ANGKAT_TETAP" | "TIDAK_LANJUT";

interface TindakLanjutPayload {
  readonly karyawan_id: string;
  readonly evaluasi_id?: string;
  readonly jenis_keputusan: KeputusanHrd;
  readonly tanggal_kontrak_baru?: string | null;
  readonly durasi_tahun?: number;
  readonly catatan?: string;
  readonly diproses_oleh_id?: string | null;
}

export async function POST(request: NextRequest) {
  const client = await pool.connect();
  try {
    await ensureKontrakEvaluasiTables();
    const body = (await request.json()) as TindakLanjutPayload;

    if (!body.karyawan_id || !body.jenis_keputusan) {
      return NextResponse.json(
        { message: "karyawan_id dan jenis_keputusan wajib diisi." },
        { status: 400 }
      );
    }

    if (
      body.jenis_keputusan === "PERPANJANG_KONTRAK" &&
      !body.tanggal_kontrak_baru
    ) {
      return NextResponse.json(
        { message: "Tanggal berakhir kontrak baru wajib diisi." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    const karyRes = await client.query<{
      id: string;
      nama_lengkap: string;
      tanggal_habis_kontrak: string | null;
    }>(
      `SELECT id, nama_lengkap, TO_CHAR(tanggal_habis_kontrak, 'YYYY-MM-DD') AS tanggal_habis_kontrak
       FROM karyawan
       WHERE id = $1
       FOR UPDATE`,
      [body.karyawan_id]
    );

    if (karyRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Pegawai tidak ditemukan." },
        { status: 404 }
      );
    }

    const karyawan = karyRes.rows[0];
    const tanggalKontrakLama = karyawan.tanggal_habis_kontrak;

    let evaluasiId = body.evaluasi_id || null;
    if (!evaluasiId && tanggalKontrakLama) {
      const evRes = await client.query<{ id: string }>(
        `SELECT id FROM evaluasi_kontrak
         WHERE karyawan_id = $1 AND tanggal_habis_kontrak = $2::date
         LIMIT 1`,
        [body.karyawan_id, tanggalKontrakLama]
      );
      evaluasiId = evRes.rows[0]?.id || null;
    }

    if (evaluasiId) {
      await client.query(
        `UPDATE evaluasi_kontrak
         SET is_ditindaklanjuti = TRUE,
             ditindaklanjuti_oleh_id = $1::uuid,
             ditindaklanjuti_at = NOW(),
             keputusan_hrd = $2,
             catatan_hrd = $3,
             updated_at = NOW()
         WHERE id = $4::uuid`,
        [
          body.diproses_oleh_id || null,
          body.jenis_keputusan,
          body.catatan || null,
          evaluasiId,
        ]
      );
    }

    await client.query(
      `INSERT INTO riwayat_kontrak (
         karyawan_id,
         evaluasi_id,
         jenis_keputusan,
         tanggal_kontrak_lama,
         tanggal_kontrak_baru,
         durasi_tahun,
         catatan,
         diproses_oleh_id
       ) VALUES ($1::uuid, $2::uuid, $3, $4::date, $5::date, $6, $7, $8::uuid)`,
      [
        body.karyawan_id,
        evaluasiId,
        body.jenis_keputusan,
        tanggalKontrakLama,
        body.jenis_keputusan === "PERPANJANG_KONTRAK"
          ? body.tanggal_kontrak_baru
          : null,
        body.durasi_tahun || null,
        body.catatan || null,
        body.diproses_oleh_id || null,
      ]
    );

    if (body.jenis_keputusan === "PERPANJANG_KONTRAK") {
      await client.query(
        `UPDATE karyawan
         SET tanggal_habis_kontrak = $1::date,
             status_kepegawaian = 'Kontrak'
         WHERE id = $2::uuid`,
        [body.tanggal_kontrak_baru, body.karyawan_id]
      );
    } else if (body.jenis_keputusan === "ANGKAT_TETAP") {
      await client.query(
        `UPDATE karyawan
         SET tanggal_habis_kontrak = NULL,
             status_kepegawaian = 'Tetap'
         WHERE id = $1::uuid`,
        [body.karyawan_id]
      );
    } else if (body.jenis_keputusan === "TIDAK_LANJUT") {
      await client.query(
        `UPDATE karyawan
         SET is_active = FALSE,
             tanggal_keluar = COALESCE(tanggal_habis_kontrak, CURRENT_DATE),
             alasan_resign = COALESCE($1, 'Kontrak kerja tidak dilanjutkan')
         WHERE id = $2::uuid`,
        [body.catatan || null, body.karyawan_id]
      );
    }

    await client.query("COMMIT");

    return NextResponse.json({
      message:
        body.jenis_keputusan === "PERPANJANG_KONTRAK"
          ? `Kontrak ${karyawan.nama_lengkap} berhasil diperpanjang s/d ${body.tanggal_kontrak_baru}.`
          : body.jenis_keputusan === "ANGKAT_TETAP"
          ? `${karyawan.nama_lengkap} berhasil diangkat menjadi Pegawai Tetap.`
          : `Status kontrak ${karyawan.nama_lengkap} telah diproses (Tidak Dilanjutkan).`,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("POST /api/karyawan/kontrak/tindak-lanjut error:", error);
    return NextResponse.json(
      {
        message: "Gagal memproses tindak lanjut kontrak.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
