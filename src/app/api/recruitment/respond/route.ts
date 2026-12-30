import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { getTransporter } from "@/app/lib/email";
import { buildOnlineInterviewLinkEmail } from "@/app/lib/recruitmentEmails";
import {
  ensureStageInvitationsTable,
  STAGE_INVITATION_RESPONSE,
} from "@/app/lib/stageInvitationDb";

export const dynamic = "force-dynamic";

interface InvitationQueryRow {
  id: string;
  candidate_id: string;
  job_opening_id: string;
  stage: "INTERVIEW_AWAL" | "TEST_PRAKTEK" | "INTERVIEW_LANJUTAN";
  mode: "OFFLINE" | "ONLINE";
  scheduled_date: string;
  scheduled_time: string;
  meeting_link: string | null;
  token: string;
  response: string;
  responded_at: string | null;
  link_email_sent_at: string | null;
  candidate_name: string;
  candidate_email: string;
  job_title: string;
  alasan_tidak_melanjutkan: string | null;
}

function toIsoDate(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

/**
 * GET: Mengambil ringkasan undangan tahapan rekrutmen berdasarkan token magic link.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = (searchParams.get("token") || "").trim();

    if (!token) {
      return NextResponse.json(
        { message: "Token undangan tidak ditemukan." },
        { status: 400 }
      );
    }

    await ensureStageInvitationsTable();

    const res = await pool.query<InvitationQueryRow>(
      `SELECT
         rsi.id,
         rsi.candidate_id,
         rsi.job_opening_id,
         rsi.stage,
         rsi.mode,
         rsi.scheduled_date,
         rsi.scheduled_time,
         rsi.meeting_link,
         rsi.token,
         rsi.response,
         rsi.responded_at,
         rsi.link_email_sent_at,
         c.nama AS candidate_name,
         c.email AS candidate_email,
         jo.title AS job_title,
         ast.alasan_tidak_melanjutkan
       FROM public.recruitment_stage_invitations rsi
       INNER JOIN public.candidates c ON c.id = rsi.candidate_id
       INNER JOIN public.job_openings jo ON jo.id = rsi.job_opening_id
       LEFT JOIN public.application_status ast
         ON ast.candidate_id = rsi.candidate_id
        AND ast.job_opening_id = rsi.job_opening_id
       WHERE rsi.token = $1::uuid
       LIMIT 1`,
      [token]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { message: "Tautan konfirmasi tidak valid atau sudah tidak ditemukan." },
        { status: 404 }
      );
    }

    const row = res.rows[0];
    return NextResponse.json({
      stage: row.stage,
      mode: row.mode,
      scheduled_date: toIsoDate(row.scheduled_date),
      scheduled_time: row.scheduled_time,
      response: row.response,
      responded_at: row.responded_at,
      link_email_sent: Boolean(row.link_email_sent_at),
      candidate_name: row.candidate_name,
      job_title: row.job_title,
      alasan_tidak_melanjutkan: row.alasan_tidak_melanjutkan,
    });
  } catch (error) {
    console.error("GET Stage Invitation Error:", error);
    return NextResponse.json(
      { message: "Gagal memuat data undangan." },
      { status: 500 }
    );
  }
}

/**
 * POST: Memproses konfirmasi kandidat ("CONFIRM" atau "DECLINE").
 * Untuk undangan Online saat kandidat klik "CONFIRM", sistem otomatis mengirim email ke-2
 * berisi link Google Meet yang telah disiapkan HC sebelumnya.
 */
export async function POST(request: NextRequest) {
  const client = await pool.connect();
  try {
    const body = (await request.json()) as {
      token?: string;
      action?: string;
      reason?: string;
      feedback?: string;
    };

    const token = (body.token || "").trim();
    const action = (body.action || "").trim().toUpperCase();
    const reason = (body.reason || "").trim();
    const feedback = (body.feedback || "").trim();

    if (!token) {
      return NextResponse.json(
        { message: "Token undangan tidak ditemukan." },
        { status: 400 }
      );
    }

    if (action !== "CONFIRM" && action !== "DECLINE") {
      return NextResponse.json(
        { message: "Aksi konfirmasi tidak valid." },
        { status: 400 }
      );
    }

    if (action === "DECLINE" && !reason) {
      return NextResponse.json(
        { message: "Mohon tuliskan alasan Anda tidak melanjutkan proses seleksi." },
        { status: 400 }
      );
    }

    await ensureStageInvitationsTable();
    await client.query("BEGIN");

    const res = await client.query<InvitationQueryRow>(
      `SELECT
         rsi.id,
         rsi.candidate_id,
         rsi.job_opening_id,
         rsi.stage,
         rsi.mode,
         rsi.scheduled_date,
         rsi.scheduled_time,
         rsi.meeting_link,
         rsi.token,
         rsi.response,
         rsi.responded_at,
         rsi.link_email_sent_at,
         c.nama AS candidate_name,
         c.email AS candidate_email,
         jo.title AS job_title,
         ast.alasan_tidak_melanjutkan
       FROM public.recruitment_stage_invitations rsi
       INNER JOIN public.candidates c ON c.id = rsi.candidate_id
       INNER JOIN public.job_openings jo ON jo.id = rsi.job_opening_id
       LEFT JOIN public.application_status ast
         ON ast.candidate_id = rsi.candidate_id
        AND ast.job_opening_id = rsi.job_opening_id
       WHERE rsi.token = $1::uuid
       LIMIT 1
       FOR UPDATE OF rsi`,
      [token]
    );

    if (res.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Tautan undangan tidak valid." },
        { status: 404 }
      );
    }

    const invitation = res.rows[0];

    if (action === "DECLINE") {
      if (invitation.response === STAGE_INVITATION_RESPONSE.DECLINED) {
        await client.query("ROLLBACK");
        return NextResponse.json({
          success: true,
          response: STAGE_INVITATION_RESPONSE.DECLINED,
          message: "Konfirmasi Anda sebelumnya sudah tercatat.",
        });
      }

      await client.query(
        `UPDATE public.recruitment_stage_invitations
         SET response = $1,
             responded_at = NOW(),
             updated_at = NOW()
         WHERE id = $2`,
        [STAGE_INVITATION_RESPONSE.DECLINED, invitation.id]
      );

      await client.query(
        `UPDATE public.application_status
         SET status = 'TIDAK_MELANJUTKAN',
             alasan_tidak_melanjutkan = $1,
             kritik_saran_tidak_melanjutkan = $2,
             declined_at = NOW(),
             updated_at = NOW()
         WHERE candidate_id = $3 AND job_opening_id = $4`,
        [reason, feedback || null, invitation.candidate_id, invitation.job_opening_id]
      );

      await client.query("COMMIT");

      return NextResponse.json({
        success: true,
        response: STAGE_INVITATION_RESPONSE.DECLINED,
        message:
          "Terima kasih atas konfirmasi Anda. Informasi telah diteruskan ke Tim Rekrutmen RSU Avisena Cimahi.",
      });
    }

    // action === "CONFIRM"
    await client.query(
      `UPDATE public.recruitment_stage_invitations
       SET response = $1,
           responded_at = COALESCE(responded_at, NOW()),
           updated_at = NOW()
       WHERE id = $2`,
      [STAGE_INVITATION_RESPONSE.CONFIRMED, invitation.id]
    );

    const shouldSendOnlineLink =
      invitation.mode === "ONLINE" &&
      (invitation.stage === "INTERVIEW_AWAL" || invitation.stage === "INTERVIEW_LANJUTAN") &&
      Boolean(invitation.meeting_link) &&
      !invitation.link_email_sent_at;

    await client.query("COMMIT");

    let linkEmailSent = Boolean(invitation.link_email_sent_at);

    if (shouldSendOnlineLink && invitation.meeting_link) {
      const linkStage =
        invitation.stage === "INTERVIEW_LANJUTAN"
          ? "INTERVIEW_LANJUTAN"
          : "INTERVIEW_AWAL";
      const emailPayload = buildOnlineInterviewLinkEmail({
        stage: linkStage,
        candidateName: invitation.candidate_name,
        jobTitle: invitation.job_title,
        interviewDate: toIsoDate(invitation.scheduled_date),
        interviewTime: invitation.scheduled_time,
        meetingLink: invitation.meeting_link,
      });

      const transporter = getTransporter();
      await transporter.sendMail({
        from: `"People Development RSU Avisena" <${process.env.SMTP_USER}>`,
        to: invitation.candidate_email,
        subject: emailPayload.subject,
        html: emailPayload.html,
      });

      await pool.query(
        `UPDATE public.recruitment_stage_invitations
         SET link_email_sent_at = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [invitation.id]
      );
      linkEmailSent = true;
    }

    return NextResponse.json({
      success: true,
      response: STAGE_INVITATION_RESPONSE.CONFIRMED,
      linkEmailSent,
      message: linkEmailSent
        ? "Terima kasih atas konfirmasi Anda. Link Google Meet sudah dikirim ke email Anda."
        : "Terima kasih atas konfirmasi Anda. Kehadiran Anda telah tercatat di sistem RSU Avisena Cimahi.",
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    console.error("POST Stage Invitation Error:", error);
    return NextResponse.json(
      { message: "Gagal memproses konfirmasi. Silakan coba lagi." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
