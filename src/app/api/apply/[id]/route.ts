/**
 * Path: src/app/api/apply/[id]/route.ts
 * Deskripsi: API untuk mengambil profil lengkap kandidat.
 * Perbaikan: Sinkronisasi kolom job_opening_id untuk menghindari SQL Error 500.
 */

import crypto from "crypto";
import { NextResponse, NextRequest } from "next/server";
import pool from "@/app/lib/db";
import {
  canUserAccessJobOpening,
  verifyAdminRequest,
} from "@/app/lib/recruitmentAuth";
import {
  isPracticalTestPosition,
  isValidPipelineStatus,
  PIPELINE_STATUS,
} from "@/app/lib/recruitmentPipeline";
import { getActiveEssayBundleForOpening } from "@/app/lib/essayAssessment";
import { ensureEssayReviewColumns } from "@/app/lib/essayReviewDb";
import {
  ensurePgTestResultsTable,
  getActivePgPackageForOpening,
} from "@/app/lib/pgAssessment";
import {
  buildInterviewAwalEmail,
  buildInterviewLanjutanEmail,
  buildMcuEmail,
  buildOnboardingEmail,
  buildTestPraktekEmail,
  detectOnboardingCategory,
  INTERVIEW_MODE,
  MCU_RESULT,
  ONBOARDING_CATEGORY,
  type InterviewMode,
  type McuResultType,
  type OnboardingCategory,
} from "@/app/lib/recruitmentEmails";
import { ensureInterviewAwalColumns } from "@/app/lib/interviewAwalDb";
import { ensureStageInvitationsTable } from "@/app/lib/stageInvitationDb";
import { getTransporter } from "@/app/lib/email";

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
    const body = (await req.json()) as {
      status?: string;
      job_opening_id?: string;
      interview_awal?: {
        mode?: string;
        date?: string;
        time?: string;
        link?: string;
        send_email?: boolean;
      };
      stage_invitation?: {
        mode?: string;
        date?: string;
        time?: string;
        link?: string;
        send_email?: boolean;
      };
      onboarding_invitation?: {
        mcu_result?: string;
        category?: string;
        date?: string;
        time?: string;
        custom_message?: string;
        send_email?: boolean;
      };
    };
    const { status, job_opening_id, interview_awal, stage_invitation, onboarding_invitation } = body;

    if (!status || !job_opening_id) {
      return NextResponse.json({ message: "Status dan job_opening_id wajib diisi" }, { status: 400 });
    }
    if (!isValidPipelineStatus(status)) {
      return NextResponse.json({ message: "Status tahapan rekrutmen tidak valid." }, { status: 400 });
    }

    const normalizedStatus = status.trim().toUpperCase();
    const invitationPayload = stage_invitation || interview_awal;
    const isInvitationStage =
      normalizedStatus === PIPELINE_STATUS.INTERVIEW_AWAL ||
      normalizedStatus === PIPELINE_STATUS.TEST_PRAKTEK ||
      normalizedStatus === PIPELINE_STATUS.INTERVIEW_LANJUTAN ||
      normalizedStatus === PIPELINE_STATUS.MCU;

    if (isInvitationStage && invitationPayload) {
      const isTestPraktek = normalizedStatus === PIPELINE_STATUS.TEST_PRAKTEK;
      const isMcu = normalizedStatus === PIPELINE_STATUS.MCU;
      const rawMode =
        isTestPraktek || isMcu
          ? INTERVIEW_MODE.OFFLINE
          : (invitationPayload.mode || "").trim().toUpperCase();

      if (rawMode !== INTERVIEW_MODE.ONLINE && rawMode !== INTERVIEW_MODE.OFFLINE) {
        return NextResponse.json(
          { message: "Metode pelaksanaan wajib dipilih (Online atau Offline)." },
          { status: 400 }
        );
      }

      const mode: InterviewMode = rawMode;
      const scheduledDate = (invitationPayload.date || "").trim();
      const scheduledTime = (invitationPayload.time || "").trim();
      const meetingLink = (invitationPayload.link || "").trim();
      const shouldSendEmail = invitationPayload.send_email !== false;

      if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
        return NextResponse.json(
          { message: "Tanggal jadwal wajib diisi dengan format yang valid." },
          { status: 400 }
        );
      }
      if (!/^\d{2}:\d{2}$/.test(scheduledTime)) {
        return NextResponse.json(
          { message: "Jam mulai wajib diisi (format HH:MM)." },
          { status: 400 }
        );
      }
      if (mode === INTERVIEW_MODE.ONLINE && shouldSendEmail) {
        try {
          const parsedUrl = new URL(meetingLink);
          if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
            throw new Error("Invalid protocol");
          }
        } catch {
          return NextResponse.json(
            { message: "Link Google Meet wajib berupa URL valid (https://...)." },
            { status: 400 }
          );
        }
      }

      const infoRes = await pool.query<{
        nama: string;
        email: string;
        job_title: string;
      }>(
        `SELECT c.nama, c.email, jo.title AS job_title
         FROM public.application_status ast
         INNER JOIN public.candidates c ON c.id = ast.candidate_id
         INNER JOIN public.job_openings jo ON jo.id = ast.job_opening_id
         WHERE ast.candidate_id = $1 AND ast.job_opening_id = $2
         LIMIT 1`,
        [id, job_opening_id]
      );

      if ((infoRes.rowCount ?? 0) === 0) {
        return NextResponse.json({ message: "Data aplikasi tidak ditemukan" }, { status: 404 });
      }

      const candidateInfo = infoRes.rows[0];
      await Promise.all([ensureInterviewAwalColumns(), ensureStageInvitationsTable()]);

      const updateRes =
        normalizedStatus === PIPELINE_STATUS.INTERVIEW_AWAL
          ? await pool.query(
              `UPDATE public.application_status
               SET status = $1,
                   interview_awal_mode = $2,
                   interview_awal_date = $3::date,
                   interview_awal_time = $4,
                   interview_awal_link = $5,
                   updated_at = NOW()
               WHERE candidate_id = $6 AND job_opening_id = $7
               RETURNING *`,
              [
                PIPELINE_STATUS.INTERVIEW_AWAL,
                mode,
                scheduledDate,
                scheduledTime,
                mode === INTERVIEW_MODE.ONLINE ? meetingLink || null : null,
                id,
                job_opening_id,
              ]
            )
          : await pool.query(
              `UPDATE public.application_status
               SET status = $1, updated_at = NOW()
               WHERE candidate_id = $2 AND job_opening_id = $3
               RETURNING *`,
              [normalizedStatus, id, job_opening_id]
            );

      let emailSent = false;
      if (shouldSendEmail) {
        const token = crypto.randomUUID();
        const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "").replace(/\/+$/, "");
        const confirmUrl = `${baseUrl}/recruitment/confirm/${token}`;
        const declineUrl = `${baseUrl}/recruitment/confirm/${token}?action=decline`;

        await pool.query(
          `INSERT INTO public.recruitment_stage_invitations (
             candidate_id, job_opening_id, stage, mode,
             scheduled_date, scheduled_time, meeting_link, token
           )
           VALUES ($1, $2, $3, $4, $5::date, $6, $7, $8::uuid)`,
          [
            id,
            job_opening_id,
            normalizedStatus,
            mode,
            scheduledDate,
            scheduledTime,
            mode === INTERVIEW_MODE.ONLINE ? meetingLink || null : null,
            token,
          ]
        );

        const isPracticalRole = isPracticalTestPosition(candidateInfo.job_title);
        const emailPayload =
          normalizedStatus === PIPELINE_STATUS.INTERVIEW_AWAL
            ? buildInterviewAwalEmail({
                mode,
                candidateName: candidateInfo.nama,
                jobTitle: candidateInfo.job_title,
                interviewDate: scheduledDate,
                interviewTime: scheduledTime,
                meetingLink: mode === INTERVIEW_MODE.ONLINE ? meetingLink : null,
                confirmUrl,
                declineUrl,
              })
            : normalizedStatus === PIPELINE_STATUS.TEST_PRAKTEK
            ? buildTestPraktekEmail({
                candidateName: candidateInfo.nama,
                jobTitle: candidateInfo.job_title,
                testDate: scheduledDate,
                testTime: scheduledTime,
                confirmUrl,
                declineUrl,
              })
            : normalizedStatus === PIPELINE_STATUS.MCU
            ? buildMcuEmail({
                isPracticalRole,
                candidateName: candidateInfo.nama,
                jobTitle: candidateInfo.job_title,
                mcuDate: scheduledDate,
                mcuTime: scheduledTime,
                confirmUrl,
                declineUrl,
              })
            : buildInterviewLanjutanEmail({
                mode,
                isPracticalRole,
                candidateName: candidateInfo.nama,
                jobTitle: candidateInfo.job_title,
                interviewDate: scheduledDate,
                interviewTime: scheduledTime,
                confirmUrl,
                declineUrl,
              });

        const transporter = getTransporter();
        await transporter.sendMail({
          from: `"People Development RSU Avisena" <${process.env.SMTP_USER}>`,
          to: candidateInfo.email,
          subject: emailPayload.subject,
          html: emailPayload.html,
        });

        if (normalizedStatus === PIPELINE_STATUS.INTERVIEW_AWAL) {
          await pool.query(
            `UPDATE public.application_status
             SET interview_awal_sent_at = NOW()
             WHERE candidate_id = $1 AND job_opening_id = $2`,
            [id, job_opening_id]
          );
        }
        emailSent = true;
      }

      const stageLabel =
        normalizedStatus === PIPELINE_STATUS.INTERVIEW_AWAL
          ? `Interview Awal (${mode === INTERVIEW_MODE.ONLINE ? "Online" : "Offline"})`
          : normalizedStatus === PIPELINE_STATUS.TEST_PRAKTEK
          ? "Test Praktek"
          : normalizedStatus === PIPELINE_STATUS.MCU
          ? "MCU"
          : `Interview Lanjutan (${mode === INTERVIEW_MODE.ONLINE ? "Online" : "Offline"})`;

      return NextResponse.json({
        success: true,
        emailSent,
        message: emailSent
          ? `Status berhasil dipindahkan ke ${stageLabel} dan email konfirmasi telah dikirim.`
          : `Status berhasil diperbarui ke ${stageLabel}.`,
        data: updateRes.rows[0],
      });
    }

    if (normalizedStatus === PIPELINE_STATUS.ONBOARDING && onboarding_invitation) {
      const mcuResultRaw = (onboarding_invitation.mcu_result || "").trim().toUpperCase();
      const mcuResult: McuResultType =
        mcuResultRaw === MCU_RESULT.TIDAK_NORMAL
          ? MCU_RESULT.TIDAK_NORMAL
          : MCU_RESULT.NORMAL;
      const shouldSendEmail = onboarding_invitation.send_email !== false;
      const onboardingDate = (onboarding_invitation.date || "").trim();
      const onboardingTime = (onboarding_invitation.time || "").trim();
      const customMessage = (onboarding_invitation.custom_message || "").trim();

      if (shouldSendEmail && mcuResult === MCU_RESULT.NORMAL) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(onboardingDate)) {
          return NextResponse.json(
            { message: "Tanggal onboarding wajib diisi dengan format yang valid." },
            { status: 400 }
          );
        }
        if (!/^\d{2}:\d{2}$/.test(onboardingTime)) {
          return NextResponse.json(
            { message: "Jam kedatangan onboarding wajib diisi (format HH:MM)." },
            { status: 400 }
          );
        }
      }

      if (shouldSendEmail && mcuResult === MCU_RESULT.TIDAK_NORMAL && !customMessage) {
        return NextResponse.json(
          { message: "Pesan untuk hasil MCU tidak normal wajib diisi." },
          { status: 400 }
        );
      }

      const infoRes = await pool.query<{
        nama: string;
        email: string;
        job_title: string;
        jenis_job: string | null;
      }>(
        `SELECT c.nama, c.email, jo.title AS job_title, j.jenis_job
         FROM public.application_status ast
         INNER JOIN public.candidates c ON c.id = ast.candidate_id
         INNER JOIN public.job_openings jo ON jo.id = ast.job_opening_id
         LEFT JOIN public.job j ON j.id = jo.job_id
         WHERE ast.candidate_id = $1 AND ast.job_opening_id = $2
         LIMIT 1`,
        [id, job_opening_id]
      );

      if ((infoRes.rowCount ?? 0) === 0) {
        return NextResponse.json({ message: "Data aplikasi tidak ditemukan" }, { status: 404 });
      }

      const candidateInfo = infoRes.rows[0];
      const validCategories = Object.values(ONBOARDING_CATEGORY) as string[];
      const rawCat = (onboarding_invitation.category || "").trim().toUpperCase();
      const category: OnboardingCategory = validCategories.includes(rawCat)
        ? (rawCat as OnboardingCategory)
        : detectOnboardingCategory(candidateInfo.job_title, candidateInfo.jenis_job);

      const updateRes = await pool.query(
        `UPDATE public.application_status
         SET status = $1, updated_at = NOW()
         WHERE candidate_id = $2 AND job_opening_id = $3
         RETURNING *`,
        [PIPELINE_STATUS.ONBOARDING, id, job_opening_id]
      );

      let emailSent = false;
      if (shouldSendEmail) {
        const emailPayload = buildOnboardingEmail({
          mcuResult,
          category,
          candidateName: candidateInfo.nama,
          jobTitle: candidateInfo.job_title,
          onboardingDate,
          onboardingTime,
          customMessage,
        });

        const transporter = getTransporter();
        await transporter.sendMail({
          from: `"People Development RSU Avisena" <${process.env.SMTP_USER}>`,
          to: candidateInfo.email,
          subject: emailPayload.subject,
          html: emailPayload.html,
        });
        emailSent = true;
      }

      return NextResponse.json({
        success: true,
        emailSent,
        message: emailSent
          ? mcuResult === MCU_RESULT.TIDAK_NORMAL
            ? "Status diperbarui ke Onboarding & pesan hasil MCU tidak normal telah dikirim."
            : "Status diperbarui ke Onboarding & email pemanggilan telah dikirim."
          : "Status berhasil diperbarui ke Onboarding.",
        data: updateRes.rows[0],
      });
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