import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { ensureLemburColumns } from "@/app/lib/lemburService";
import {
  ABSENSI_GEOFENCE,
  formatDistance,
  getDistanceFromGeofence,
} from "@/app/lib/geofence";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    await ensureLemburColumns();

    const body = await request.json();
    const {
      lembur_id,
      karyawan_id,
      type,
      latitude,
      longitude,
      foto_url,
    }: {
      lembur_id?: string;
      karyawan_id?: string;
      type?: "checkin" | "checkout";
      latitude?: number;
      longitude?: number;
      foto_url?: string;
    } = body;

    if (!lembur_id || !karyawan_id || !type || !["checkin", "checkout"].includes(type)) {
      return NextResponse.json(
        { message: "Parameter lembur_id, karyawan_id, dan type (checkin/checkout) wajib diisi." },
        { status: 400 }
      );
    }

    if (typeof latitude !== "number" || typeof longitude !== "number") {
      return NextResponse.json(
        { message: "Koordinat GPS wajib tersedia untuk absensi lembur." },
        { status: 400 }
      );
    }

    if (!foto_url) {
      return NextResponse.json(
        { message: "Foto selfie bukti kehadiran lembur wajib diambil." },
        { status: 400 }
      );
    }

    const distanceMeters = getDistanceFromGeofence(latitude, longitude);
    if (distanceMeters > ABSENSI_GEOFENCE.radiusMeters) {
      return NextResponse.json(
        {
          message: `Gagal absen lembur: lokasi Anda (${formatDistance(distanceMeters)}) berada di luar radius ${formatDistance(ABSENSI_GEOFENCE.radiusMeters)} dari ${ABSENSI_GEOFENCE.name}.`,
        },
        { status: 403 }
      );
    }

    const lemburRes = await pool.query(
      `SELECT id, karyawan_id, status, checkin_at, checkout_at
       FROM pengajuan_lembur
       WHERE id = $1
       LIMIT 1`,
      [lembur_id]
    );

    if (lemburRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Data tugas lembur tidak ditemukan." },
        { status: 404 }
      );
    }

    const lembur = lemburRes.rows[0];
    if (lembur.karyawan_id !== karyawan_id) {
      return NextResponse.json(
        { message: "Tidak diizinkan melakukan absensi untuk tugas lembur pegawai lain." },
        { status: 403 }
      );
    }

    if (lembur.status === "Ditolak") {
      return NextResponse.json(
        { message: "Tugas lembur yang sudah ditolak tidak dapat diabsen." },
        { status: 400 }
      );
    }

    if (type === "checkin") {
      if (lembur.checkin_at) {
        return NextResponse.json(
          { message: "Anda sudah melakukan check-in untuk tugas lembur ini." },
          { status: 400 }
        );
      }

      const upd = await pool.query(
        `UPDATE pengajuan_lembur
         SET checkin_at = NOW(),
             checkin_lat = $1,
             checkin_lng = $2,
             checkin_foto = $3
         WHERE id = $4
         RETURNING *`,
        [latitude, longitude, foto_url, lembur_id]
      );

      return NextResponse.json({
        message: "Check-in lembur berhasil dicatat.",
        data: upd.rows[0],
      });
    }

    // type === "checkout"
    if (!lembur.checkin_at) {
      return NextResponse.json(
        { message: "Harap lakukan check-in lembur terlebih dahulu sebelum check-out." },
        { status: 400 }
      );
    }

    if (lembur.checkout_at) {
      return NextResponse.json(
        { message: "Anda sudah melakukan check-out untuk tugas lembur ini." },
        { status: 400 }
      );
    }

    const upd = await pool.query(
      `UPDATE pengajuan_lembur
       SET checkout_at = NOW(),
           checkout_lat = $1,
           checkout_lng = $2,
           checkout_foto = $3
       WHERE id = $4
       RETURNING *`,
      [latitude, longitude, foto_url, lembur_id]
    );

    return NextResponse.json({
      message: "Check-out lembur berhasil dicatat.",
      data: upd.rows[0],
    });
  } catch (error) {
    console.error("POST /api/lembur/absen error:", error);
    return NextResponse.json(
      {
        message: "Gagal mencatat absensi lembur.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
