import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { evaluateAssessmentCompletion } from "@/app/lib/essayAssessment";
import {
  ensurePgTestResultsTable,
  getActivePgPackageForOpening,
} from "@/app/lib/pgAssessment";
import {
  gradePgAnswers,
  stripPgAnswerKeys,
} from "@/app/data/tests/medicalPgData";

export const dynamic = "force-dynamic";

/**
 * GET: Mengambil daftar soal Tes PG eksklusif (Perawat Pelaksana / Bidan) tanpa kunci jawaban.
 */
export async function GET(request: NextRequest) {
  try {
    await ensurePgTestResultsTable();

    const { searchParams } = new URL(request.url);
    const assessmentIdParam = searchParams.get("assessment_id");
    const tokenParam = searchParams.get("token");

    if (!assessmentIdParam && !tokenParam) {
      return NextResponse.json(
        { message: "Assessment ID atau Token wajib disertakan." },
        { status: 400 }
      );
    }

    const sessionRes = assessmentIdParam
      ? await pool.query(
          `SELECT id, job_opening_id, status FROM public.candidate_assessments WHERE id = $1 LIMIT 1`,
          [assessmentIdParam]
        )
      : await pool.query(
          `SELECT id, job_opening_id, status FROM public.candidate_assessments WHERE token = $1 LIMIT 1`,
          [tokenParam]
        );

    if (sessionRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Sesi ujian kandidat tidak ditemukan." },
        { status: 404 }
      );
    }

    const session = sessionRes.rows[0];
    const pgData = await getActivePgPackageForOpening(session.job_opening_id);

    if (!pgData) {
      return NextResponse.json({
        pgRequired: false,
        bundle: null,
        questions: [],
        alreadySubmitted: false,
      });
    }

    const existingResultRes = await pool.query(
      `SELECT id, submitted_at FROM public.pg_test_results WHERE assessment_id = $1 LIMIT 1`,
      [session.id]
    );

    return NextResponse.json({
      pgRequired: true,
      assessmentId: session.id,
      bundle: {
        packageKey: pgData.config.packageKey,
        title: pgData.config.title,
        subtitle: pgData.config.subtitle,
        durasi_menit: pgData.config.durasiMenit,
        question_count: pgData.config.questionCount,
      },
      questions: stripPgAnswerKeys(pgData.pkg.questions),
      alreadySubmitted: (existingResultRes.rowCount ?? 0) > 0,
    });
  } catch (error) {
    console.error("GET Assessment PG Error:", error);
    return NextResponse.json(
      {
        message: "Gagal memuat soal tes pilihan ganda.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * POST: Menilai jawaban Tes PG secara otomatis (auto-scoring) dan menyimpan ke pg_test_results.
 */
export async function POST(request: NextRequest) {
  const client = await pool.connect();
  try {
    await ensurePgTestResultsTable(client);

    const body = await request.json();
    const {
      assessment_id,
      token,
      answers,
      time_spent_seconds,
      started_at,
    }: {
      assessment_id?: string;
      token?: string;
      answers?: Record<string, string>;
      time_spent_seconds?: number;
      started_at?: string;
    } = body;

    let targetAssessmentId = assessment_id;
    let jobOpeningId: string | null = null;

    if (targetAssessmentId) {
      const s = await client.query(
        `SELECT id, job_opening_id FROM public.candidate_assessments WHERE id = $1 LIMIT 1`,
        [targetAssessmentId]
      );
      if (s.rows.length > 0) {
        jobOpeningId = s.rows[0].job_opening_id;
      }
    } else if (token) {
      const s = await client.query(
        `SELECT id, job_opening_id FROM public.candidate_assessments WHERE token = $1 LIMIT 1`,
        [token]
      );
      if (s.rows.length > 0) {
        targetAssessmentId = s.rows[0].id;
        jobOpeningId = s.rows[0].job_opening_id;
      }
    }

    if (!targetAssessmentId) {
      return NextResponse.json(
        { message: "Sesi assessment kandidat tidak ditemukan." },
        { status: 404 }
      );
    }

    const pgData = await getActivePgPackageForOpening(jobOpeningId, client);
    if (!pgData) {
      return NextResponse.json(
        { message: "Lowongan ini tidak memiliki modul Tes PG eksklusif." },
        { status: 400 }
      );
    }

    const graded = gradePgAnswers(pgData.pkg.questions, answers || {});
    const maxSeconds = pgData.config.durasiMenit * 60;
    const boundedDuration = Math.min(
      maxSeconds,
      Math.max(0, Math.round(Number(time_spent_seconds) || 0))
    );

    await client.query("BEGIN");

    await client.query(
      `INSERT INTO public.pg_test_results
         (assessment_id, package_key, package_title, total_questions, correct_count, score, section_scores, answers, time_spent_seconds, started_at, submitted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10::timestamptz, NOW())
       ON CONFLICT (assessment_id) DO UPDATE SET
         package_key = EXCLUDED.package_key,
         package_title = EXCLUDED.package_title,
         total_questions = EXCLUDED.total_questions,
         correct_count = EXCLUDED.correct_count,
         score = EXCLUDED.score,
         section_scores = EXCLUDED.section_scores,
         answers = EXCLUDED.answers,
         time_spent_seconds = EXCLUDED.time_spent_seconds,
         started_at = COALESCE(EXCLUDED.started_at, public.pg_test_results.started_at),
         submitted_at = NOW()`,
      [
        targetAssessmentId,
        pgData.config.packageKey,
        pgData.config.title,
        graded.totalQuestions,
        graded.correctCount,
        graded.score,
        JSON.stringify(graded.sectionScores),
        JSON.stringify(graded.gradedAnswers),
        boundedDuration,
        started_at || null,
      ]
    );

    const completion = await evaluateAssessmentCompletion(targetAssessmentId, client);
    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Jawaban tes pilihan ganda berhasil disimpan.",
      completion,
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    console.error("POST Assessment PG Submit Error:", error);
    return NextResponse.json(
      {
        message: "Gagal menyimpan jawaban tes pilihan ganda.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
