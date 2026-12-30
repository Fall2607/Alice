import { NextResponse } from "next/server";
import pool from "@/app/lib/db";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { verifyAdminRequest } from "@/app/lib/recruitmentAuth";
import { getActiveEssayBundleForOpening } from "@/app/lib/essayAssessment";
import { getActivePgPackageForOpening } from "@/app/lib/pgAssessment";
import { buildPsikotestInviteEmail } from "@/app/lib/recruitmentEmails";

export async function POST(request: Request) {
  const user = await verifyAdminRequest(request);
  if (!user) {
    return NextResponse.json({ message: "Sesi admin tidak valid." }, { status: 401 });
  }
  if (!user.isHcLowonganManager) {
    return NextResponse.json(
      { message: "Akses ditolak: hanya HC yang dapat mengundang kandidat ke tahap tes." },
      { status: 403 }
    );
  }

  const client = await pool.connect();
  
  try {
    const { candidate_id, job_opening_id, email, candidate_name, job_title, scheduled_date } = await request.json();

    // Validasi data input wajib
    if (!candidate_id || !job_opening_id || !email || !candidate_name || !job_title || !scheduled_date) {
      return NextResponse.json(
        { message: "Informasi kandidat, lowongan, email, dan tanggal tes wajib diisi." }, 
        { status: 400 }
      );
    }

    // Memulai Transaksi Database
    await client.query("BEGIN");

    // 1. Generate Token (UUID acak untuk URL) & OTP (6 digit angka acak)
    const token = crypto.randomUUID();
    const accessCode = Math.floor(100000 + Math.random() * 900000).toString(); // OTP: '100000' - '999999'
    
    const validFrom = new Date(`${scheduled_date}T00:00:00`);
    const expiresAt = new Date(`${scheduled_date}T23:59:59`); // Masa berlaku diakhiri di penghujung hari jadwal tes

    // 2. Simpan Sesi Assessment baru ke tabel candidate_assessments
    const assessmentRes = await client.query(
      `INSERT INTO public.candidate_assessments (candidate_id, job_opening_id, token, access_code, status, valid_from, expires_at)
       VALUES ($1, $2, $3, $4, 'INVITED', $5, $6)
       RETURNING id`,
      [candidate_id, job_opening_id, token, accessCode, validFrom, expiresAt]
    );

    // 3. Update status pelamar di application_status menjadi 'PSIKOTEST'
    await client.query(
      `UPDATE public.application_status 
       SET status = 'PSIKOTEST', updated_at = NOW()
       WHERE candidate_id = $1 AND job_opening_id = $2`,
      [candidate_id, job_opening_id]
    );

    // Selesaikan transaksi DB
    await client.query("COMMIT");

    // 4. Konfigurasi SMTP Transporter Nodemailer
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true", // true untuk port 465, false untuk port lainnya
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Link Ujian & Link Konfirmasi Menolak Melanjutkan
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
    const testUrl = `${baseUrl}/assessment/${token}`;
    const declineUrl = `${baseUrl}/assessment/${token}/decline`;
    const [essayBundle, pgPkg] = await Promise.all([
      getActiveEssayBundleForOpening(job_opening_id, client),
      getActivePgPackageForOpening(job_opening_id, client),
    ]);
    const emailPayload = buildPsikotestInviteEmail({
      candidateName: candidate_name,
      jobTitle: job_title,
      accessCode,
      scheduledDate: scheduled_date,
      testUrl,
      declineUrl,
      hasExtraModule: Boolean(essayBundle || pgPkg),
    });

    // 5. Kirim Template Email Pemanggilan Psikotest
    await transporter.sendMail({
      from: `"People Development RSU Avisena" <${process.env.SMTP_USER}>`,
      to: email,
      subject: emailPayload.subject,
      html: emailPayload.html,
    });

    return NextResponse.json({ 
      success: true, 
      message: "Undangan ujian psikometri berhasil dikirim ke email pelamar!" 
    });

  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("Invite Assessment Error:", error);
    return NextResponse.json(
      { message: "Gagal mengirimkan undangan tes.", error: error.message }, 
      { status: 500 }
    );
  } finally {
    client.release();
  }
}