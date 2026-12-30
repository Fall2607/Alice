/**
 * Path: src/app/api/apply/[id]/route.ts
 * Deskripsi: API untuk mengambil profil lengkap kandidat.
 * Perbaikan: Sinkronisasi kolom job_opening_id untuk menghindari SQL Error 500.
 */

import { NextResponse, NextRequest } from "next/server";
import pool from "@/app/lib/db";
import {
  canUserAccessJobOpening,
  verifyAdminRequest,
} from "@/app/lib/recruitmentAuth";
import { isValidPipelineStatus } from "@/app/lib/recruitmentPipeline";
import { getActiveEssayBundleForOpening } from "@/app/lib/essayAssessment";
import { ensureEssayReviewColumns } from "@/app/lib/essayReviewDb";
import {
  ensurePgTestResultsTable,
  getActivePgPackageForOpening,
} from "@/app/lib/pgAssessment";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const jobOpeningId = searchParams.get("job_opening_id");
    const isAdminScope = searchParams.get("scope") === "admin";

    if (isAdminScope) {
      const user = await verifyAdminRequest(req);
      if (!user) {
        return NextResponse.json({ message: "Sesi admin tidak valid." }, { status: 401 });
      }
      if (jobOpeningId) {
        const allowed = await canUserAccessJobOpening({ user, jobOpeningId });
        if (!allowed) {
          return NextResponse.json(
            { message: "Anda tidak memiliki akses melihat detail kandidat ini." },
            { status: 403 }
          );
        }
      }
    }

    // 1. Ambil data induk kandidat
    const candidateRes = await pool.query(`SELECT * FROM candidates WHERE id = $1`, [id]);
    if (candidateRes.rows.length === 0) {
      return NextResponse.json({ message: "Kandidat tidak ditemukan" }, { status: 404 });
    }
    const candidate = candidateRes.rows[0];

    // 2. Ambil semua detail terkait (Gunakan Promise.all untuk performa)
    const [spouse, parents, siblings, eduFormal, eduNonFormal, experience, docs, otherDocs, appData, assessmentRes] = await Promise.all([
      pool.query(`SELECT * FROM candidate_spouse WHERE candidate_id = $1`, [id]),
      pool.query(`SELECT * FROM candidate_parents WHERE candidate_id = $1`, [id]),
      pool.query(`SELECT * FROM candidate_siblings WHERE candidate_id = $1`, [id]),
      pool.query(`SELECT * FROM candidate_education_formal WHERE candidate_id = $1 ORDER BY tahun_masuk DESC`, [id]),
      pool.query(`SELECT * FROM candidate_education_nonformal WHERE candidate_id = $1 ORDER BY tahun_masuk DESC`, [id]),
      pool.query(`SELECT * FROM candidate_work_experience WHERE candidate_id = $1 ORDER BY tahun_mulai DESC`, [id]),
      pool.query(`SELECT * FROM candidate_documents WHERE candidate_id = $1`, [id]),
      pool.query(`SELECT * FROM candidate_other_documents WHERE candidate_id = $1`, [id]),
      pool.query(`
        SELECT 
          ast.status, 
          ast.updated_at as applied_at, 
          ast.job_opening_id,
          ast.sumber_info_loker,
          jo.title AS job_title 
        FROM application_status ast 
        LEFT JOIN job_openings jo ON ast.job_opening_id = jo.id 
        WHERE ast.candidate_id = $1
        ORDER BY CASE WHEN ast.job_opening_id = $2::uuid THEN 0 ELSE 1 END, ast.updated_at DESC
      `, [id, jobOpeningId]),
      pool.query(
        `SELECT id, job_opening_id, status, created_at, expires_at
         FROM candidate_assessments
         WHERE candidate_id = $1
         ORDER BY CASE WHEN job_opening_id = $2::uuid THEN 0 ELSE 1 END, created_at DESC
         LIMIT 1`,
        [id, jobOpeningId]
      )
    ]);

    let assessmentResults = null;
    if (assessmentRes && (assessmentRes.rowCount ?? 0) > 0) {
      const sessionRow = assessmentRes.rows[0];
      const assessmentId = sessionRow.id;
      await ensurePgTestResultsTable();
      await ensureEssayReviewColumns();

      const [mbti, disc, papi, cfit, essay, activeEssayBundle, pgResult, activePgPackage] = await Promise.all([
        pool.query(`SELECT * FROM mbti_test_results WHERE assessment_id = $1`, [assessmentId]),
        pool.query(`SELECT * FROM disc_test_results WHERE assessment_id = $1`, [assessmentId]),
        pool.query(`SELECT * FROM papi_test_results WHERE assessment_id = $1`, [assessmentId]),
        pool.query(`SELECT * FROM cfit_test_results WHERE assessment_id = $1`, [assessmentId]),
        pool.query(
          `SELECT id, assessment_id, bundle_id, answers, time_spent_seconds, started_at, submitted_at,
                  review_decision, review_notes, question_notes, reviewed_by_name, reviewed_at,
                  koor_score, koor_decision, koor_notes, koor_question_notes, koor_reviewed_by_name, koor_reviewed_at,
                  spv_score, spv_decision, spv_notes, spv_question_notes, spv_reviewed_by_name, spv_reviewed_at
           FROM public.essay_test_results
           WHERE assessment_id = $1
           LIMIT 1`,
          [assessmentId]
        ),
        getActiveEssayBundleForOpening(sessionRow.job_opening_id),
        pool.query(
          `SELECT id, assessment_id, package_key, package_title, total_questions, correct_count,
                  score, section_scores, answers, time_spent_seconds, started_at, submitted_at
           FROM public.pg_test_results
           WHERE assessment_id = $1
           LIMIT 1`,
          [assessmentId]
        ),
        getActivePgPackageForOpening(sessionRow.job_opening_id),
      ]);
      assessmentResults = {
        session: sessionRow,
        mbti: mbti.rows[0] || null,
        disc: disc.rows[0] || null,
        papi: papi.rows[0] || null,
        cfit: cfit.rows[0] || null,
        essay: essay.rows[0] || null,
        essay_required: activeEssayBundle !== null,
        essay_bundle_name: activeEssayBundle?.namaBundle ?? null,
        pg: pgResult.rows[0] || null,
        pg_required: activePgPackage !== null,
        pg_package_title: activePgPackage?.config.title ?? null,
      };
    }

    // 3. Susun objek JSON yang rapi untuk Frontend
    const fullData = {
      ...candidate,
      application: {
        status: appData.rows[0]?.status || 'Submitted',
        jobTitle: appData.rows[0]?.job_title || 'Posisi Tidak Diketahui',
        appliedAt: appData.rows[0]?.applied_at || candidate.created_at,
        sumberInfoLoker: appData.rows[0]?.sumber_info_loker || candidate.sumber_info_loker || null,
      },
      spouse: spouse.rows[0] || null,
      parents: parents.rows[0] || null,
      siblings: siblings.rows,
      education: { 
        formal: eduFormal.rows, 
        nonFormal: eduNonFormal.rows 
      },
      experience: experience.rows,
      documents: docs.rows[0] || null,
      otherDocuments: otherDocs.rows,
      assessment_results: assessmentResults
    };

    return NextResponse.json(fullData);
  } catch (error: any) {
    console.error("API Detail Error:", error.message);
    return NextResponse.json(
      { message: "Gagal mengambil detail profil.", error: error.message }, 
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await verifyAdminRequest(req);
    if (!user) {
      return NextResponse.json({ message: "Sesi admin tidak valid." }, { status: 401 });
    }
    if (!user.isHcLowonganManager) {
      return NextResponse.json(
        { message: "Akses ditolak: keputusan status akhir pelamar hanya dapat dilakukan oleh HC." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const { status, job_opening_id } = await req.json();

    if (!status || !job_opening_id) {
      return NextResponse.json({ message: "Status dan job_opening_id wajib diisi" }, { status: 400 });
    }
    if (!isValidPipelineStatus(status)) {
      return NextResponse.json({ message: "Status tahapan rekrutmen tidak valid." }, { status: 400 });
    }

    const result = await pool.query(
      `UPDATE application_status 
       SET status = $1, updated_at = NOW() 
       WHERE candidate_id = $2 AND job_opening_id = $3 
       RETURNING *`,
      [status, id, job_opening_id]
    );

    if ((result.rowCount ?? 0) === 0) {
      return NextResponse.json({ message: "Data aplikasi tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Status berhasil diperbarui", data: result.rows[0] });
  } catch (error: any) {
    console.error("Update Status Error:", error.message);
    return NextResponse.json(
      { message: "Gagal memperbarui status.", error: error.message }, 
      { status: 500 }
    );
  }
}