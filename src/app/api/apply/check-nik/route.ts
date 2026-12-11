import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const nikRaw = searchParams.get("nik") || "";
    const jobOpeningId = (searchParams.get("jobOpeningId") || "").trim();

    const cleanNik = nikRaw.replace(/\s+/g, "").trim();
    if (!cleanNik || !jobOpeningId) {
      return NextResponse.json(
        { alreadyApplied: false },
        { status: 200 }
      );
    }

    const res = await pool.query<{
      id: string;
      nama: string;
      email: string;
      application_status_id: string;
    }>(
      `SELECT
         c.id,
         c.nama,
         c.email,
         as_stat.id AS application_status_id
       FROM candidates c
       INNER JOIN application_status as_stat
         ON as_stat.candidate_id = c.id
       WHERE REGEXP_REPLACE(TRIM(COALESCE(c.no_ktp, '')), '\\s+', '', 'g') = $1
         AND as_stat.job_opening_id = $2
       LIMIT 1`,
      [cleanNik, jobOpeningId]
    );

    if (res.rows.length > 0) {
      return NextResponse.json(
        {
          alreadyApplied: true,
          nama: res.rows[0].nama,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ alreadyApplied: false }, { status: 200 });
  } catch (error) {
    console.error("GET /api/apply/check-nik error:", error);
    return NextResponse.json(
      {
        alreadyApplied: false,
        message: "Gagal memverifikasi NIK pelamar.",
      },
      { status: 500 }
    );
  }
}
