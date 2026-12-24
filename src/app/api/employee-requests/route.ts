import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { verifyAdminRequest } from "@/app/lib/recruitmentAuth";

export const dynamic = "force-dynamic";

// Interface untuk menangani error dari PostgreSQL secara type-safe
interface DatabaseError extends Error {
  code?: string;
  detail?: string;
}

/**
 * GET: Mengambil semua permintaan pegawai.
 * Relasi diubah dari NIP ke ID (UUID) karyawan.
 */
export async function GET(request: NextRequest) {
  try {
    const user = await verifyAdminRequest(request);
    const baseSelect = `
      SELECT
        er.id,
        er.request_date,
        er.quantity,
        er.type,
        er.urgency,
        er.status,
        er.mbti_results,
        j.nama_job AS position,
        k.nama_lengkap AS requester,
        d.nama_departemen AS department,
        lj.nama_level AS level,
        jo.id AS job_opening_id,
        jo.status AS job_opening_status,
        COALESCE(app_cnt.cnt, 0)::int AS applicant_count
      FROM employee_requests er
      LEFT JOIN job j ON er.job_id = j.id
      LEFT JOIN karyawan k ON er.requester_id = k.id 
      LEFT JOIN jabatan kj ON k.jabatan_id = kj.id
      LEFT JOIN departemen d ON kj.departemen_id = d.id
      LEFT JOIN level_jabatan lj ON kj.level_jabatan_id = lj.id
      LEFT JOIN LATERAL (
        SELECT id, status
        FROM public.job_openings
        WHERE request_id = er.id
        ORDER BY created_at DESC
        LIMIT 1
      ) jo ON true
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS cnt
        FROM public.application_status
        WHERE job_opening_id = jo.id
      ) app_cnt ON true
    `;

    const orderBy = `
      ORDER BY
        CASE er.status
          WHEN 'Menunggu Persetujuan' THEN 1
          WHEN 'Disetujui' THEN 2
          WHEN 'Ditolak' THEN 3
          ELSE 4
        END,
        er.request_date DESC;
    `;

    // Jika bukan HC/Admin, batasi berdasarkan requester sendiri, bawahan (atasan melihat Koor),
    // atasan langsung (Koor melihat request SPV), dan satu departemen/unit.
    if (user && !user.isHcLowonganManager) {
      if (!user.karyawanId) {
        return NextResponse.json([]);
      }

      const selfRes = await pool.query<{
        atasan_id: string | null;
        departemen_id: string | null;
      }>(
        `SELECT k.atasan_id, j.departemen_id
         FROM public.karyawan k
         LEFT JOIN public.jabatan j ON k.jabatan_id = j.id
         WHERE k.id = $1
         LIMIT 1`,
        [user.karyawanId]
      );

      const userAtasanId = selfRes.rows[0]?.atasan_id || null;
      const userDepartemenId = selfRes.rows[0]?.departemen_id || null;

      const scopedResult = await pool.query(
        `WITH RECURSIVE subordinates AS (
           SELECT id, 0 AS depth
           FROM public.karyawan
           WHERE atasan_id = $1::uuid
           UNION ALL
           SELECT k.id, s.depth + 1
           FROM public.karyawan k
           INNER JOIN subordinates s ON k.atasan_id = s.id
           WHERE s.depth < 15
         )
         ${baseSelect}
         WHERE er.requester_id = $1::uuid
            OR er.requester_id IN (SELECT id FROM subordinates)
            OR ($2::uuid IS NOT NULL AND er.requester_id = $2::uuid)
            OR ($3::uuid IS NOT NULL AND kj.departemen_id = $3::uuid)
         ${orderBy}`,
        [user.karyawanId, userAtasanId, userDepartemenId]
      );

      return NextResponse.json(scopedResult.rows);
    }

    const result = await pool.query(`${baseSelect} ${orderBy}`);
    return NextResponse.json(result.rows);
  } catch (error: unknown) {
    console.error("API Error - Gagal mengambil request pegawai:", error);
    const errorMessage = error instanceof Error ? error.message : "Terjadi kesalahan tidak diketahui";
    return NextResponse.json(
      { message: "Gagal mengambil data", error: errorMessage },
      { status: 500 }
    );
  }
}

/**
 * POST: Membuat permintaan pegawai baru.
 * requester_id harus berupa UUID yang valid dari tabel karyawan.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Destructuring dengan tipe data eksplisit (UUID sebagai string)
    const {
      requester_id,
      job_id,
      quantity,
      type,
      urgency,
      mbti_results,
    }: {
      requester_id: string; // UUID karyawan
      job_id: string;        // UUID job
      quantity: number;
      type: string;
      urgency: string;
      mbti_results?: string[];
    } = body;

    // Validasi input wajib
    if (!requester_id || !job_id || !quantity || !type || !urgency) {
      return NextResponse.json(
        { message: "Data dasar (requester_id, job_id, jumlah, tipe, urgensi) wajib diisi." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO employee_requests (
        requester_id, job_id, quantity, type, urgency, mbti_results
      ) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [requester_id, job_id, quantity, type, urgency, mbti_results]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error: unknown) {
    console.error("API Error - Gagal membuat request pegawai:", error);

    if (error instanceof Error) {
      const dbError = error as DatabaseError;

      // Kode '23503' adalah foreign_key_violation di PostgreSQL
      // Ini terjadi jika requester_id atau job_id tidak ada di tabel induknya
      if (dbError.code === "23503") {
        return NextResponse.json(
          {
            message: "Gagal: ID Requester (Karyawan) atau ID Job tidak valid.",
            error: dbError.message,
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { message: "Gagal membuat request baru", error: dbError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "Terjadi kesalahan internal server" },
      { status: 500 }
    );
  }
}