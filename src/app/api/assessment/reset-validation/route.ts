import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import pool from "@/app/lib/db";
import { verifyAdminRequest } from "@/app/lib/recruitmentAuth";
import { getActiveEssayBundleForOpening } from "@/app/lib/essayAssessment";
import { getActivePgPackageForOpening } from "@/app/lib/pgAssessment";
import { buildPsikotestInviteEmail } from "@/app/lib/recruitmentEmails";

export const dynamic = "force-dynamic";

interface ResetValidationBody {
  readonly candidate_id?: string;
  readonly job_opening_id?: string;
  readonly scheduled_date?: string;
  readonly regenerate_code?: boolean;
  readonly resend_email?: boolean;
}

/**
 * POST: Mengatur ulang masa berlaku (valid_from & expires_at) serta status magic link ujian kandidat.
 * Khusus digunakan HC ketika kandidat melewati jadwal ujian sebelumnya.
 */
export async function POST(request: NextRequest) {
  const user = await verifyAdminRequest(request);
  if (!user) {
    return NextResponse.json({ message: "Sesi admin tidak valid." }, { status: 401 });
  }
  if (!user.isHcLowonganManager) {
    return NextResponse.json(
      { message: "Akses ditolak: hanya HC yang dapat mengatur ulang validasi magic link ujian." },
      { status: 403 }
    );
  }

  const client = await pool.connect();
  try {
    const body = (await request.json()) as ResetValidationBody;
    const {
      candidate_id,
      job_opening_id,
      scheduled_date,
      regenerate_code = false,
      resend_email = true,
    } = body;

    if (!candidate_id || !job_opening_id || !scheduled_date) {
      return NextResponse.json(
        { message: "ID kandidat, lowongan, dan tanggal pelaksanaan baru wajib diisi." },
        { status: 400 }
      );
    }

    const validFrom = new Date(`${scheduled_date}T00:00:00`);
    const expiresAt = new Date(`${scheduled_date}T23:59:59`);
    if (Number.isNaN(validFrom.getTime()) || Number.isNaN(expiresAt.getTime())) {
      return NextResponse.json(
        { message: "Format tanggal pelaksanaan baru tidak valid." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    const sessionRes = await client.query<{
      id: string;
      token: string;
      access_code: string;
      status: string;
      candidate_name: string;
      candidate_email: string;
      job_title: string;
    }>(
      `SELECT
         ca.id,
         ca.token,
         ca.access_code,
         ca.status,
         c.nama AS candidate_name,
         c.email AS candidate_email,
         jo.title AS job_title
       FROM public.candidate_assessments ca
       INNER JOIN public.candidates c ON c.id = ca.candidate_id
       INNER JOIN public.job_openings jo ON jo.id = ca.job_opening_id
       WHERE ca.candidate_id = $1 AND ca.job_opening_id = $2
       ORDER BY ca.created_at DESC
       LIMIT 1
       FOR UPDATE OF ca`,
      [candidate_id, job_opening_id]
    );

    if (sessionRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Kandidat belum memiliki sesi magic link ujian untuk lowongan ini." },
        { status: 404 }
      );
    }

    const session = sessionRes.rows[0];
    if (session.status === "COMPLETED") {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Sesi ujian kandidat ini sudah berstatus Selesai Test (COMPLETED)." },
        { status: 400 }
      );
    }

    const nextAccessCode = regenerate_code
      ? Math.floor(100000 + Math.random() * 900000).toString()
      : session.access_code;
    const nextStatus = session.status === "EXPIRED" ? "INVITED" : session.status;

    const updatedRes = await client.query<{
      id: string;
      token: string;
      access_code: string;
      status: string;
      valid_from: string;
      expires_at: string;
    }>(
      `UPDATE public.candidate_assessments
       SET valid_from = $1,
           expires_at = $2,
           access_code = $3,
           status = $4,
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, token, access_code, status, valid_from, expires_at`,
      [validFrom, expiresAt, nextAccessCode, nextStatus, session.id]
    );

    await client.query(
      `UPDATE public.application_status
       SET status = 'ASSESSMENT', updated_at = NOW()
       WHERE candidate_id = $1
         AND job_opening_id = $2
         AND UPPER(COALESCE(status, '')) NOT IN ('ACCEPTED', 'REJECTED', 'COMPLETED')`,
      [candidate_id, job_opening_id]
    );

    await client.query("COMMIT");

    let emailSent = false;
    let emailWarning: string | null = null;

    if (resend_email && session.candidate_email) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT),
          secure: process.env.SMTP_SECURE === "true",
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
        const testUrl = `${baseUrl}/assessment/${session.token}`;
        const declineUrl = `${baseUrl}/assessment/${session.token}/decline`;
        const [essayBundle, pgPkg] = await Promise.all([
          getActiveEssayBundleForOpening(job_opening_id, client),
          getActivePgPackageForOpening(job_opening_id, client),
        ]);
        const emailPayload = buildPsikotestInviteEmail({
          candidateName: session.candidate_name,
          jobTitle: session.job_title,
          accessCode: nextAccessCode,
          scheduledDate: scheduled_date,
          testUrl,
          declineUrl,
          hasExtraModule: Boolean(essayBundle || pgPkg),
        });

        await transporter.sendMail({
          from: `"People Development RSU Avisena" <${process.env.SMTP_USER}>`,
          to: session.candidate_email,
          subject: emailPayload.subject,
          html: emailPayload.html,
        });
        emailSent = true;
      } catch (mailErr) {
        console.error("Reset Validation Email Error:", mailErr);
        emailWarning = "Jadwal link berhasil diaktifkan ulang, namun pengiriman email notifikasi gagal.";
      }
    }

    return NextResponse.json({
      success: true,
      message: emailWarning || (emailSent
        ? "Validasi magic link berhasil direset dan undangan baru dikirim ke email kandidat."
        : "Validasi magic link berhasil diperbarui."),
      session: updatedRes.rows[0],
      emailSent,
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    console.error("POST Reset Validation Error:", error);
    return NextResponse.json(
      {
        message: "Gagal mengatur ulang validasi magic link.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
