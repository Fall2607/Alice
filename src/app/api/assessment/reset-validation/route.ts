import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import pool from "@/app/lib/db";
import { verifyAdminRequest } from "@/app/lib/recruitmentAuth";
import { getActiveEssayBundleForOpening } from "@/app/lib/essayAssessment";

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

        const testUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/assessment/${session.token}`;
        const essayBundle = await getActiveEssayBundleForOpening(job_opening_id, client);
        const modulesSummary = essayBundle
          ? `Ujian Psikometri Online (MBTI, DISC, PAPI Kostik, CFIT) & Tes Essay Kompetensi (${essayBundle.durasiMenit} Menit)`
          : `Ujian Psikometri Online (MBTI, DISC, PAPI Kostik, & CFIT)`;

        await transporter.sendMail({
          from: `"People Development RSU Avisena" <${process.env.SMTP_USER}>`,
          to: session.candidate_email,
          subject: `Pembaruan Jadwal Tes Seleksi: ${session.job_title} - RSU Avisena`,
          html: `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #f1f5f9; padding: 30px; border-radius: 16px; color: #1e293b; background-color: #ffffff;">
              <div style="text-align: center; margin-bottom: 30px;">
                <span style="font-size: 24px; font-weight: 900; color: #0173b6; letter-spacing: -0.05em;">ALICE ASSESSMENT</span>
                <p style="font-size: 10px; font-weight: bold; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.2em; margin-top: 5px;">RSU Avisena Recruitment</p>
              </div>
              <p>Yth. <strong>${session.candidate_name}</strong>,</p>
              <p>Masa berlaku tautan ujian Anda untuk posisi <strong>${session.job_title}</strong> telah diperbarui oleh Tim HC RSU Avisena (${modulesSummary}).</p>

              <div style="background-color: #f8fafc; border: 1px solid #f1f5f9; border-radius: 12px; padding: 25px; margin: 30px 0; text-align: center;">
                <p style="margin: 0 0 10px 0; font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #64748b; font-weight: 800;">Kode Akses Otorisasi</p>
                <h1 style="margin: 0; font-size: 40px; letter-spacing: 0.2em; color: #0173b6; font-family: 'Courier New', Courier, monospace; font-weight: 900;">${nextAccessCode}</h1>
                <p style="margin: 15px 0 0 0; font-size: 10px; color: #94a3b8; font-style: italic;">* Gunakan kode ini pada halaman verifikasi ujian</p>
              </div>

              <div style="text-align: center; margin: 35px 0;">
                <a href="${testUrl}" style="background-color: #0173b6; color: #ffffff; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; font-size: 13px; text-transform: uppercase; letter-spacing: 0.1em;">Buka Modul Ujian</a>
              </div>

              <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; color: #64748b;">
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; width: 160px;">Jadwal Aktif Baru</td>
                  <td style="padding: 6px 0; font-weight: 800; color: #0173b6;">: ${new Date(scheduled_date).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} (00:00 - 23:59 WIB)</td>
                </tr>
              </table>

              <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 24px 0;">
              <p style="font-size: 11px; color: #94a3b8; text-align: center; margin: 0;">Email ini dikirim otomatis oleh Sistem Rekrutmen RSU Avisena.</p>
            </div>
          `,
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
