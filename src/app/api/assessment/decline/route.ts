import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";

export const dynamic = "force-dynamic";

/**
 * GET: Mengambil ringkasan kandidat & lowongan berdasarkan token magic link
 * untuk ditampilkan pada halaman konfirmasi "Menolak Melanjutkan".
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { message: "Token undangan tidak ditemukan." },
        { status: 400 }
      );
    }

    const res = await pool.query<{
      assessment_id: string;
      candidate_id: string;
      job_opening_id: string;
      session_status: string;
      candidate_name: string;
      job_title: string;
      application_status: string | null;
      alasan_tidak_melanjutkan: string | null;
      kritik_saran_tidak_melanjutkan: string | null;
    }>(
      `SELECT
         ca.id AS assessment_id,
         ca.candidate_id,
         ca.job_opening_id,
         ca.status::text AS session_status,
         c.nama AS candidate_name,
         jo.title AS job_title,
         ast.status AS application_status,
         ast.alasan_tidak_melanjutkan,
         ast.kritik_saran_tidak_melanjutkan
       FROM public.candidate_assessments ca
       INNER JOIN public.candidates c ON c.id = ca.candidate_id
       INNER JOIN public.job_openings jo ON jo.id = ca.job_opening_id
       LEFT JOIN public.application_status ast
         ON ast.candidate_id = ca.candidate_id
        AND ast.job_opening_id = ca.job_opening_id
       WHERE ca.token = $1
       LIMIT 1`,
      [token]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { message: "Tautan konfirmasi tidak valid atau sudah tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json(res.rows[0]);
  } catch (error) {
    console.error("GET Decline Assessment Error:", error);
    return NextResponse.json(
      { message: "Gagal memuat data undangan." },
      { status: 500 }
    );
  }
}

/**
 * POST: Menyimpan alasan kandidat yang menolak melanjutkan proses psikotest,
 * mengubah status lamaran menjadi TIDAK_MELANJUTKAN, dan menonaktifkan tautan ujian.
 */
export async function POST(request: NextRequest) {
  const client = await pool.connect();
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    const feedback = typeof body?.feedback === "string" ? body.feedback.trim() : "";

    if (!token) {
      return NextResponse.json(
        { message: "Token undangan tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!reason) {
      return NextResponse.json(
        { message: "Mohon tuliskan alasan Anda tidak melanjutkan proses seleksi." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    const sessionRes = await client.query<{
      id: string;
      candidate_id: string;
      job_opening_id: string;
      status: string;
    }>(
      `SELECT id, candidate_id, job_opening_id, status::text AS status
       FROM public.candidate_assessments
       WHERE token = $1
       LIMIT 1
       FOR UPDATE`,
      [token]
    );

    if (sessionRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Tautan undangan tidak valid." },
        { status: 404 }
      );
    }

    const session = sessionRes.rows[0];
    if (session.status === "COMPLETED") {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Anda sudah menyelesaikan rangkaian psikotest sebelumnya." },
        { status: 409 }
      );
    }

    await client.query(
      `UPDATE public.application_status
       SET status = 'TIDAK_MELANJUTKAN',
           alasan_tidak_melanjutkan = $1,
           kritik_saran_tidak_melanjutkan = $2,
           declined_at = NOW(),
           updated_at = NOW()
       WHERE candidate_id = $3 AND job_opening_id = $4`,
      [reason, feedback || null, session.candidate_id, session.job_opening_id]
    );

    await client.query(
      `UPDATE public.candidate_assessments
       SET status = 'EXPIRED', updated_at = NOW()
       WHERE id = $1`,
      [session.id]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Terima kasih atas konfirmasi Anda. Informasi telah diteruskan ke Tim Rekrutmen RSU Avisena Cimahi.",
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    console.error("POST Decline Assessment Error:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan konfirmasi. Silakan coba lagi." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
