import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { verifyAdminRequest } from "@/app/lib/recruitmentAuth";

export const dynamic = "force-dynamic";

const TEST_TABLE_MAP = {
  mbti: { table: "public.mbti_test_results", label: "MBTI" },
  disc: { table: "public.disc_test_results", label: "DISC" },
  papi: { table: "public.papi_test_results", label: "PAPI Kostick" },
  cfit: { table: "public.cfit_test_results", label: "CFIT" },
  pg: { table: "public.pg_test_results", label: "Tes Pilihan Ganda (PG)" },
  essay: { table: "public.essay_test_results", label: "Tes Essay" },
} as const;

type ResettableTestType = keyof typeof TEST_TABLE_MAP;

function isResettableTestType(value: unknown): value is ResettableTestType {
  return typeof value === "string" && value in TEST_TABLE_MAP;
}

/**
 * DELETE: Menghapus hasil satu modul tes kandidat dan membuka kembali status magic link
 * agar kandidat dapat mengerjakan ulang modul tes tersebut. (Khusus Admin & HC)
 */
export async function DELETE(request: NextRequest) {
  const user = await verifyAdminRequest(request);
  if (!user) {
    return NextResponse.json({ message: "Sesi admin tidak valid." }, { status: 401 });
  }
  if (!user.isHcLowonganManager) {
    return NextResponse.json(
      { message: "Akses ditolak: hanya Admin / HC yang dapat menghapus hasil tes kandidat." },
      { status: 403 }
    );
  }

  const client = await pool.connect();
  try {
    const body = await request.json();
    const assessmentId = body?.assessment_id;
    const rawTestType = body?.test_type;

    if (!assessmentId || !isResettableTestType(rawTestType)) {
      return NextResponse.json(
        { message: "ID sesi assessment dan jenis tes yang valid wajib disertakan." },
        { status: 400 }
      );
    }

    const targetMeta = TEST_TABLE_MAP[rawTestType];

    await client.query("BEGIN");

    const sessionRes = await client.query<{
      id: string;
      candidate_id: string;
      job_opening_id: string;
    }>(
      `SELECT id, candidate_id, job_opening_id
       FROM public.candidate_assessments
       WHERE id = $1
       LIMIT 1
       FOR UPDATE`,
      [assessmentId]
    );

    if (sessionRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Sesi assessment kandidat tidak ditemukan." },
        { status: 404 }
      );
    }

    const session = sessionRes.rows[0];

    const deleteRes = await client.query(
      `DELETE FROM ${targetMeta.table} WHERE assessment_id = $1`,
      [assessmentId]
    );

    if ((deleteRes.rowCount ?? 0) === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: `Hasil tes ${targetMeta.label} untuk kandidat ini tidak ditemukan.` },
        { status: 404 }
      );
    }

    // Buka kembali status magic link menjadi INVITED dan pastikan minimal berlaku hingga akhir hari ini
    const reopenRes = await client.query<{
      status: string;
      expires_at: string;
    }>(
      `UPDATE public.candidate_assessments
       SET status = 'INVITED',
           valid_from = LEAST(COALESCE(valid_from, NOW()), NOW()),
           expires_at = GREATEST(COALESCE(expires_at, NOW()), (CURRENT_DATE + TIME '23:59:59')),
           updated_at = NOW()
       WHERE id = $1
       RETURNING status, expires_at`,
      [assessmentId]
    );

    await client.query(
      `UPDATE public.application_status
       SET status = 'ASSESSMENT', updated_at = NOW()
       WHERE candidate_id = $1
         AND job_opening_id = $2
         AND UPPER(COALESCE(status, '')) NOT IN ('ACCEPTED', 'REJECTED')`,
      [session.candidate_id, session.job_opening_id]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: `Hasil tes ${targetMeta.label} berhasil dihapus. Magic link kandidat dibuka kembali untuk pengerjaan ulang.`,
      testType: rawTestType,
      sessionStatus: reopenRes.rows[0]?.status ?? "INVITED",
      expiresAt: reopenRes.rows[0]?.expires_at ?? null,
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    console.error("DELETE Reset Test Error:", error);
    return NextResponse.json(
      {
        message: "Gagal menghapus hasil tes kandidat.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
