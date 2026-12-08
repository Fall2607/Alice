import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { ensureKontrakEvaluasiTables } from "@/app/lib/kontrakEvaluasiDb";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    await ensureKontrakEvaluasiTables();
    const body = (await request.json()) as { karyawan_ids?: string[] };
    const karyawanIds = Array.isArray(body.karyawan_ids)
      ? body.karyawan_ids.filter(Boolean)
      : [];

    if (karyawanIds.length === 0) {
      return NextResponse.json(
        { message: "Daftar karyawan_ids tidak boleh kosong." },
        { status: 400 }
      );
    }

    await pool.query(
      `UPDATE evaluasi_kontrak ek
       SET status_kirim_link = 'TERKIRIM',
           tgl_kirim_link = NOW(),
           updated_at = NOW()
       FROM karyawan k
       WHERE ek.karyawan_id = k.id
         AND ek.tanggal_habis_kontrak = k.tanggal_habis_kontrak
         AND ek.karyawan_id = ANY($1::uuid[])`,
      [karyawanIds]
    );

    return NextResponse.json({
      message: `Status pengiriman link untuk ${karyawanIds.length} pegawai berhasil diperbarui.`,
    });
  } catch (error) {
    console.error("POST /api/karyawan/kontrak/blast error:", error);
    return NextResponse.json(
      {
        message: "Gagal memperbarui status pengiriman link.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
