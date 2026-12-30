interface PsikotestInviteEmailOptions {
  readonly candidateName: string;
  readonly jobTitle: string;
  readonly accessCode: string;
  readonly scheduledDate: string;
  readonly testUrl: string;
  readonly declineUrl: string;
  readonly hasExtraModule: boolean;
}

export interface EmailTemplateOutput {
  readonly subject: string;
  readonly html: string;
}

/**
 * Menyusun template email resmi pemanggilan psikotest RSU Avisena Cimahi
 * lengkap dengan Kode Akses, tombol Buka Modul Ujian, dan tombol Menolak Melanjutkan.
 */
export function buildPsikotestInviteEmail(
  options: PsikotestInviteEmailOptions
): EmailTemplateOutput {
  const {
    candidateName,
    jobTitle,
    accessCode,
    scheduledDate,
    testUrl,
    declineUrl,
    hasExtraModule,
  } = options;

  const formattedDeadline = new Date(`${scheduledDate}T00:00:00`).toLocaleDateString(
    "id-ID",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  const moduleListText = hasExtraModule
    ? "tes DISC, tes MBTI, Tes Papicostik, Tes Intelegensi dan Tes Bidang"
    : "tes DISC, tes MBTI, Tes Papicostik, dan Tes Intelegensi";

  const subject = `Pemanggilan Proses Rekrutmen ${jobTitle} di RSU Avisena Cimahi`;

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 32px; border-radius: 16px; color: #1e293b; background-color: #ffffff; line-height: 1.65;">
      <div style="text-align: center; margin-bottom: 28px; padding-bottom: 18px; border-bottom: 1px solid #f1f5f9;">
        <span style="font-size: 22px; font-weight: 900; color: #0173b6; letter-spacing: -0.02em;">RSU AVISENA CIMAHI</span>
        <p style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 6px 0 0 0;">HRIS Recruitment (Alice)</p>
      </div>

      <p style="margin: 0 0 12px 0;">Selamat siang.</p>
      <p style="margin: 0 0 16px 0;">Kepada Yth. <strong>${candidateName}</strong></p>

      <p style="margin: 0 0 16px 0;">Perkenalkan saya Dhiyan, Tim Rekrutmen RSU Avisena.</p>

      <p style="margin: 0 0 16px 0;">
        Terima kasih telah mengirimkan lamaran Anda untuk posisi <strong>${jobTitle}</strong> di RSU Avisena.
        Kami dengan senang hati menginformasikan bahwa lamaran Anda telah kami terima dan sedang kami proses.
      </p>

      <p style="margin: 0 0 22px 0;">
        Tim rekrutmen RSU Avisena Cimahi sudah mengirimkan link untuk psikotest melalui email HRIS RSU Avisena Cimahi (Alice).
        Silakan untuk mengisi semua test tersebut (${moduleListText}). Apabila sudah mengisi semua test silakan klik
        <strong>Selesaikan Seluruh Test</strong> di bagian bawah. Untuk pengerjaan tes tersebut batas pengisian
        <strong>${formattedDeadline} hingga pukul 23.59 WIB</strong> (rentang waktu pengisian bebas).
        Apabila ada pertanyaan silakan hubungi email ini.
      </p>

      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px; margin: 24px 0; text-align: center;">
        <p style="margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: #64748b; font-weight: 800;">Kode Akses / Token Ujian</p>
        <div style="font-size: 36px; letter-spacing: 0.22em; color: #0173b6; font-family: 'Courier New', Courier, monospace; font-weight: 900; margin: 0;">${accessCode}</div>
        <p style="margin: 10px 0 0 0; font-size: 11px; color: #94a3b8;">Masukkan kode 6 digit ini saat membuka tautan psikotest di bawah</p>
      </div>

      <div style="text-align: center; margin: 28px 0;">
        <a href="${testUrl}" style="background-color: #0173b6; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: 700; display: inline-block; font-size: 13px; margin: 6px 6px;">
          Mulai Tes Psikotest
        </a>
        <a href="${declineUrl}" style="background-color: #ffffff; color: #e11d48; border: 1.5px solid #fda4af; padding: 13px 24px; text-decoration: none; border-radius: 10px; font-weight: 700; display: inline-block; font-size: 13px; margin: 6px 6px;">
          Menolak Melanjutkan
        </a>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin: 24px 0 22px 0; font-size: 12px; color: #64748b;">
        <tr>
          <td style="padding: 6px 0; font-weight: bold; width: 160px;">Jadwal Pelaksanaan</td>
          <td style="padding: 6px 0; font-weight: 800; color: #0173b6;">: ${formattedDeadline} (Hanya 1 Hari)</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Durasi Tes</td>
          <td style="padding: 6px 0;">: ± 45 Menit (Sistem Timer Aktif)</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Perangkat Rekomendasi</td>
          <td style="padding: 6px 0;">: Smartphone / PC dengan koneksi stabil</td>
        </tr>
      </table>

      <div style="background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 15px; font-size: 11px; color: #b45309; line-height: 1.6; margin-bottom: 24px;">
        <strong>Penting:</strong> Pastikan Anda mengerjakan ujian di lingkungan yang kondusif. Sistem akan otomatis menyimpan progres pengerjaan Anda saat batas waktu habis.
      </div>

      <p style="margin: 24px 0 20px 0;">
        Demikian surat panggilan ini dibuat. Atas perhatian Saudara, kami ucapkan terima kasih.
      </p>

      <div style="margin-top: 28px; padding-top: 18px; border-top: 1px solid #f1f5f9;">
        <p style="margin: 0 0 4px 0;">Best Regards,</p>
        <p style="margin: 10px 0 2px 0; font-weight: 700; color: #05445e;">Dhiyan Hazriya</p>
        <p style="margin: 0; font-size: 13px; color: #64748b;">Recruitment - RSU Avisena Cimahi</p>
      </div>

      <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 26px 0 16px 0;" />
      <p style="font-size: 11px; color: #94a3b8; text-align: center; margin: 0;">
        Email ini dikirim otomatis oleh Sistem Rekrutmen RSU Avisena. Mohon tidak membalas email ini.
      </p>
    </div>
  `;

  return { subject, html };
}
