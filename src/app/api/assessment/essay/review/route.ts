import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import {
  canUserAccessJobOpening,
  verifyAdminRequest,
} from "@/app/lib/recruitmentAuth";
import {
  detectDefaultReviewerLayer,
  ensureEssayReviewColumns,
  type EssayReviewerLayer,
} from "@/app/lib/essayReviewDb";

export const dynamic = "force-dynamic";

const VALID_DECISIONS = new Set(["LOLOS", "TIDAK_LOLOS"]);

/**
 * PUT: Menyimpan penilaian tes essay 2 layer (Koordinator & Supervisor) secara paralel.
 * Setiap layer menyimpan nilai angka (0-100), catatan kualitatif, catatan per soal, dan rekomendasi.
 */
export async function PUT(request: NextRequest) {
  try {
    await ensureEssayReviewColumns();

    const user = await verifyAdminRequest(request);
    if (!user) {
      return NextResponse.json({ message: "Sesi admin tidak valid." }, { status: 401 });
    }

    const body = await request.json();
    const {
      assessment_id,
      reviewer_layer,
      score,
      review_decision,
      review_notes,
      question_notes,
    }: {
      assessment_id?: string;
      reviewer_layer?: EssayReviewerLayer;
      score?: number | string;
      review_decision?: string;
      review_notes?: string;
      question_notes?: Record<string, string>;
    } = body;

    if (!assessment_id) {
      return NextResponse.json(
        { message: "ID sesi assessment wajib disertakan." },
        { status: 400 }
      );
    }

    const parsedScore =
      score === undefined || score === null || String(score).trim() === ""
        ? NaN
        : Number(score);
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 100) {
      return NextResponse.json(
        { message: "Nilai angka wajib diisi antara 0 hingga 100." },
        { status: 400 }
      );
    }

    if (!review_decision || !VALID_DECISIONS.has(review_decision)) {
      return NextResponse.json(
        { message: "Pilih keputusan tes essay: Lolos atau Tidak Lolos." },
        { status: 400 }
      );
    }

    const cleanedNotes = String(review_notes ?? "").trim();
    if (!cleanedNotes) {
      return NextResponse.json(
        { message: "Catatan hasil penilaian tes essay wajib diisi." },
        { status: 400 }
      );
    }

    const sessionRes = await pool.query(
      `SELECT ca.id, ca.job_opening_id
       FROM public.candidate_assessments ca
       INNER JOIN public.essay_test_results etr ON etr.assessment_id = ca.id
       WHERE ca.id = $1
       LIMIT 1`,
      [assessment_id]
    );

    if (sessionRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Data jawaban essay kandidat tidak ditemukan." },
        { status: 404 }
      );
    }

    const jobOpeningId: string = sessionRes.rows[0].job_opening_id;
    const allowed = await canUserAccessJobOpening({ user, jobOpeningId });
    if (!allowed) {
      return NextResponse.json(
        { message: "Anda tidak memiliki izin menilai kandidat pada lowongan ini." },
        { status: 403 }
      );
    }

    // Tentukan layer penilaian: HC/Admin boleh memilih layer; Koordinator/SPV otomatis sesuai jabatannya
    const targetLayer: EssayReviewerLayer =
      user.isHcLowonganManager && (reviewer_layer === "KOOR" || reviewer_layer === "SPV")
        ? reviewer_layer
        : detectDefaultReviewerLayer(user.roleName);

    const qNotesJson = question_notes ? JSON.stringify(question_notes) : null;

    const updateRes =
      targetLayer === "SPV"
        ? await pool.query(
            `UPDATE public.essay_test_results
             SET spv_score = $2,
                 spv_decision = $3,
                 spv_notes = $4,
                 spv_question_notes = $5::jsonb,
                 spv_reviewed_by_karyawan_id = $6,
                 spv_reviewed_by_name = $7,
                 spv_reviewed_at = NOW(),
                 review_decision = $3,
                 review_notes = $4,
                 question_notes = $5::jsonb,
                 reviewed_by_karyawan_id = $6,
                 reviewed_by_name = $7,
                 reviewed_at = NOW()
             WHERE assessment_id = $1
             RETURNING id, assessment_id,
                       review_decision, review_notes, question_notes,
                       reviewed_by_karyawan_id, reviewed_by_name, reviewed_at,
                       koor_score, koor_decision, koor_notes, koor_question_notes,
                       koor_reviewed_by_karyawan_id, koor_reviewed_by_name, koor_reviewed_at,
                       spv_score, spv_decision, spv_notes, spv_question_notes,
                       spv_reviewed_by_karyawan_id, spv_reviewed_by_name, spv_reviewed_at`,
            [
              assessment_id,
              parsedScore,
              review_decision,
              cleanedNotes,
              qNotesJson,
              user.karyawanId,
              user.name,
            ]
          )
        : await pool.query(
            `UPDATE public.essay_test_results
             SET koor_score = $2,
                 koor_decision = $3,
                 koor_notes = $4,
                 koor_question_notes = $5::jsonb,
                 koor_reviewed_by_karyawan_id = $6,
                 koor_reviewed_by_name = $7,
                 koor_reviewed_at = NOW(),
                 review_decision = COALESCE(spv_decision, $3),
                 review_notes = COALESCE(spv_notes, $4),
                 question_notes = COALESCE(spv_question_notes, $5::jsonb),
                 reviewed_by_karyawan_id = COALESCE(spv_reviewed_by_karyawan_id, $6),
                 reviewed_by_name = COALESCE(spv_reviewed_by_name, $7),
                 reviewed_at = COALESCE(spv_reviewed_at, NOW())
             WHERE assessment_id = $1
             RETURNING id, assessment_id,
                       review_decision, review_notes, question_notes,
                       reviewed_by_karyawan_id, reviewed_by_name, reviewed_at,
                       koor_score, koor_decision, koor_notes, koor_question_notes,
                       koor_reviewed_by_karyawan_id, koor_reviewed_by_name, koor_reviewed_at,
                       spv_score, spv_decision, spv_notes, spv_question_notes,
                       spv_reviewed_by_karyawan_id, spv_reviewed_by_name, spv_reviewed_at`,
            [
              assessment_id,
              parsedScore,
              review_decision,
              cleanedNotes,
              qNotesJson,
              user.karyawanId,
              user.name,
            ]
          );

    return NextResponse.json({
      success: true,
      layer: targetLayer,
      message: `Penilaian tes essay layer ${targetLayer === "SPV" ? "Supervisor" : "Koordinator"} berhasil disimpan.`,
      review: updateRes.rows[0],
    });
  } catch (error) {
    console.error("PUT Essay Review Error:", error);
    return NextResponse.json(
      {
        message: "Gagal menyimpan penilaian tes essay.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
