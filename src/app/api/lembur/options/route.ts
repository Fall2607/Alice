import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const karyawanId = searchParams.get("karyawan_id");

    if (!karyawanId) {
      return NextResponse.json(
        { message: "Parameter karyawan_id wajib diisi." },
        { status: 400 }
      );
    }

    const selfRes = await pool.query(
      `SELECT
        k.id,
        k.nama_lengkap,
        k.nip,
        j.departemen_id,
        d.nama_departemen,
        lj.nama_level
       FROM karyawan k
       LEFT JOIN jabatan j ON k.jabatan_id = j.id
       LEFT JOIN departemen d ON j.departemen_id = d.id
       LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
       WHERE k.id = $1
       LIMIT 1`,
      [karyawanId]
    );

    if (selfRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Data karyawan tidak ditemukan." },
        { status: 404 }
      );
    }

    const selfRow = selfRes.rows[0];
    const levelLower = (selfRow.nama_level || "").toLowerCase();

    const isWadirOrDirektur =
      levelLower.includes("direktur") || levelLower.includes("wadir");
    const isSupervisor =
      !isWadirOrDirektur &&
      (levelLower.includes("supervisor") || levelLower.includes("spv"));
    const isKoordinator =
      !isWadirOrDirektur &&
      (levelLower.includes("koordinator") || levelLower.includes("koor"));

    const canAssignSubordinates = isSupervisor || isKoordinator;
    let subordinates: Array<{
      id: string;
      nama_lengkap: string;
      nip: string | null;
      nama_level: string | null;
      nama_departemen: string | null;
    }> = [];

    if (isKoordinator) {
      const subRes = await pool.query(
        `SELECT
          k.id,
          k.nama_lengkap,
          k.nip,
          lj.nama_level,
          d.nama_departemen
         FROM karyawan k
         LEFT JOIN jabatan j ON k.jabatan_id = j.id
         LEFT JOIN departemen d ON j.departemen_id = d.id
         LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
         WHERE k.atasan_id = $1
           AND k.id <> $1
         ORDER BY k.nama_lengkap ASC`,
        [karyawanId]
      );
      subordinates = subRes.rows;
    } else if (isSupervisor) {
      const subRes = await pool.query(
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
        SELECT DISTINCT
          k.id,
          k.nama_lengkap,
          k.nip,
          lj.nama_level,
          d.nama_departemen
        FROM karyawan k
        LEFT JOIN jabatan j ON k.jabatan_id = j.id
        LEFT JOIN departemen d ON j.departemen_id = d.id
        LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
        WHERE k.id IN (
          SELECT id FROM subordinates
          UNION
          SELECT id FROM delegated_karyawan
        )
          AND k.id <> $1
        ORDER BY k.nama_lengkap ASC`,
        [karyawanId]
      );
      subordinates = subRes.rows;
    }

    return NextResponse.json({
      self: selfRow,
      canAssignSubordinates,
      subordinates,
    });
  } catch (error) {
    console.error("GET /api/lembur/options error:", error);
    return NextResponse.json(
      {
        message: "Gagal memuat opsi penugasan lembur.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
