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

export const INTERVIEW_MODE = {
  OFFLINE: "OFFLINE",
  ONLINE: "ONLINE",
} as const;

export type InterviewMode = (typeof INTERVIEW_MODE)[keyof typeof INTERVIEW_MODE];

export interface InterviewAwalEmailOptions {
  readonly mode: InterviewMode;
  readonly candidateName: string;
  readonly jobTitle: string;
  readonly interviewDate: string; // YYYY-MM-DD
  readonly interviewTime: string; // HH:mm
  readonly meetingLink?: string | null;
  readonly confirmUrl?: string | null;
  readonly declineUrl?: string | null;
}

export interface TestPraktekEmailOptions {
  readonly candidateName: string;
  readonly jobTitle: string;
  readonly testDate: string; // YYYY-MM-DD
  readonly testTime: string; // HH:mm
  readonly confirmUrl: string;
  readonly declineUrl: string;
}

export interface InterviewLanjutanEmailOptions {
  readonly mode: InterviewMode;
  readonly isPracticalRole: boolean;
  readonly candidateName: string;
  readonly jobTitle: string;
  readonly interviewDate: string; // YYYY-MM-DD
  readonly interviewTime: string; // HH:mm
  readonly confirmUrl: string;
  readonly declineUrl: string;
}

export interface OnlineLinkEmailOptions {
  readonly stage: "INTERVIEW_AWAL" | "INTERVIEW_LANJUTAN";
  readonly candidateName: string;
  readonly jobTitle: string;
  readonly interviewDate: string; // YYYY-MM-DD
  readonly interviewTime: string; // HH:mm
  readonly meetingLink: string;
}

export const ONBOARDING_CATEGORY = {
  PERAWAT_BIDAN: "PERAWAT_BIDAN",
  NAKES: "NAKES",
  NON_MEDIS: "NON_MEDIS",
  DOKTER: "DOKTER",
} as const;

export type OnboardingCategory =
  (typeof ONBOARDING_CATEGORY)[keyof typeof ONBOARDING_CATEGORY];

export const MCU_RESULT = {
  NORMAL: "NORMAL",
  TIDAK_NORMAL: "TIDAK_NORMAL",
} as const;

export type McuResultType = (typeof MCU_RESULT)[keyof typeof MCU_RESULT];

export interface OnboardingEmailOptions {
  readonly mcuResult: McuResultType;
  readonly category: OnboardingCategory;
  readonly candidateName: string;
  readonly jobTitle: string;
  readonly onboardingDate?: string; // YYYY-MM-DD
  readonly onboardingTime?: string; // HH:mm
  readonly customMessage?: string;
}

export interface McuEmailOptions {
  readonly isPracticalRole: boolean;
  readonly candidateName: string;
  readonly jobTitle: string;
  readonly mcuDate: string; // YYYY-MM-DD
  readonly mcuTime: string; // HH:mm
  readonly confirmUrl?: string | null;
  readonly declineUrl?: string | null;
}

const DEFAULT_INTERVIEW_LOCATION =
  "RSU Avisena (silahkan menemui satpam terlebih dahulu kemudian menunggu di lobby dalam kaca)";

const DEFAULT_TEST_PRAKTEK_LOCATION =
  "RSU Avisena Cimahi (silahkan menemui satpam kemudian menunggu di lobby ruang kaca)";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildConfirmationButtonsHtml(confirmUrl?: string | null, declineUrl?: string | null): string {
  if (!confirmUrl || !declineUrl) return "";
  const safeConfirm = escapeHtml(confirmUrl);
  const safeDecline = escapeHtml(declineUrl);
  return `
      <div style="text-align: center; margin: 26px 0 22px 0;">
        <a href="${safeConfirm}" style="background-color: #0173b6; color: #ffffff; padding: 13px 26px; text-decoration: none; border-radius: 10px; font-weight: 700; display: inline-block; font-size: 13px; margin: 6px;">
          Ya, Bersedia Melanjutkan
        </a>
        <a href="${safeDecline}" style="background-color: #ffffff; color: #e11d48; border: 1.5px solid #fda4af; padding: 12px 22px; text-decoration: none; border-radius: 10px; font-weight: 700; display: inline-block; font-size: 13px; margin: 6px;">
          Tidak Melanjutkan
        </a>
      </div>
  `;
}

export function formatInterviewDateIndo(dateStr: string): string {
  if (!dateStr) return "-";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatInterviewTimeIndo(timeStr: string): string {
  if (!timeStr) return "09.00";
  return timeStr.trim().replace(":", ".");
}

/**
 * Email ke-1 Pemanggilan Interview Awal (Offline / Online) RSU Avisena Cimahi.
 * Untuk Online, link Google Meet dikirim pada email ke-2 setelah kandidat klik "Ya, Bersedia".
 */
export function buildInterviewAwalEmail(
  options: InterviewAwalEmailOptions
): EmailTemplateOutput {
  const {
    mode,
    candidateName,
    jobTitle,
    interviewDate,
    interviewTime,
    confirmUrl,
    declineUrl,
  } = options;

  const safeName = escapeHtml(candidateName.trim());
  const safeJobTitle = escapeHtml(jobTitle.trim());
  const formattedDate = escapeHtml(formatInterviewDateIndo(interviewDate));
  const formattedTime = escapeHtml(formatInterviewTimeIndo(interviewTime));

  const subject = "Pemanggilan Interview Awal Rekrutmen RSU Avisena Cimahi";
  const isOnline = mode === INTERVIEW_MODE.ONLINE;

  const introText = isOnline
    ? `Sehubungan dengan proses rekrutmen untuk posisi <strong>${safeJobTitle}</strong> di RSU Avisena, bersama ini kami sampaikan undangan untuk mengikuti tahapan seleksi selanjutnya berupa Wawancara Awal secara online melalui gmeet yang akan dilaksanakan pada:`
    : `Sehubungan dengan proses rekrutmen untuk posisi <strong>${safeJobTitle}</strong> di RSU Avisena, bersama ini kami sampaikan undangan untuk mengikuti tahapan seleksi selanjutnya berupa Wawancara Awal yang akan dilaksanakan pada:`;

  const locationOrLinkRow = isOnline
    ? `
        <tr>
          <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Link</td>
          <td style="padding: 6px 0; vertical-align: top; color: #475569;">: Akan dikirimkan ke email ini setelah Anda menekan tombol konfirmasi <strong>Ya, Bersedia</strong></td>
        </tr>`
    : `
        <tr>
          <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Tempat</td>
          <td style="padding: 6px 0; vertical-align: top;">: ${DEFAULT_INTERVIEW_LOCATION}</td>
        </tr>`;

  const closingParagraph = isOnline
    ? "Mohon konfirmasinya apakah masih bersedia mengikuti tahap Wawancara Awal ini atau tidak. Apabila terdapat kendala, silahkan hubungi pada email ini. Demikian kami sampaikan, atas perhatian dan kerjasamanya kami ucapkan terima kasih."
    : "Dimohon untuk membawa berkas lamaran seperti surat lamaran, CV, salinan STR, ijazah, transkip nilai, (ijazah dan transkip nilai bagi yang belum terbit dipersilahkan menyusul) serta berkas pendukung lainnya (satu bendel dimasukkan ke amplop coklat tanpa diberi nama). Demikian kami sampaikan, atas perhatian dan kerjasamanya kami ucapkan terima kasih.";

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 32px; border-radius: 16px; color: #1e293b; background-color: #ffffff; line-height: 1.65;">
      <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9;">
        <span style="font-size: 20px; font-weight: 900; color: #0173b6; letter-spacing: -0.02em;">RSU AVISENA CIMAHI</span>
        <p style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 6px 0 0 0;">HRIS Recruitment (Alice)</p>
      </div>

      <p style="margin: 0 0 16px 0;">Selamat pagi, sdr. <strong>${safeName}</strong></p>

      <p style="margin: 0 0 18px 0;">${introText}</p>

      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin: 18px 0 22px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #1e293b;">
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Hari/Tanggal</td>
            <td style="padding: 6px 0; vertical-align: top;">: ${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Waktu</td>
            <td style="padding: 6px 0; vertical-align: top;">: Pukul ${formattedTime} WIB - Selesai</td>
          </tr>
          ${locationOrLinkRow}
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Pakaian</td>
            <td style="padding: 6px 0; vertical-align: top;">: Bebas Sopan Rapi</td>
          </tr>
        </table>
      </div>

      ${buildConfirmationButtonsHtml(confirmUrl, declineUrl)}

      <p style="margin: 0 0 24px 0;">${closingParagraph}</p>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9;">
        <p style="margin: 0 0 6px 0;">Hormat kami,</p>
        <p style="margin: 14px 0 0 0; font-weight: 700; color: #05445e;">Dhiyan Hazriya</p>
      </div>
    </div>
  `;

  return { subject, html };
}

/**
 * Email Pemanggilan Test Praktik (Perawat & Bidan disamakan sesuai kebijakan HC).
 */
export function buildTestPraktekEmail(
  options: TestPraktekEmailOptions
): EmailTemplateOutput {
  const { candidateName, jobTitle, testDate, testTime, confirmUrl, declineUrl } = options;

  const safeName = escapeHtml(candidateName.trim());
  const safeJobTitle = escapeHtml(jobTitle.trim());
  const formattedDate = escapeHtml(formatInterviewDateIndo(testDate));
  const formattedTime = escapeHtml(formatInterviewTimeIndo(testTime));

  const subject = "Pemanggilan Test Praktik Perawat di RSU Avisena Cimahi";

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 32px; border-radius: 16px; color: #1e293b; background-color: #ffffff; line-height: 1.65;">
      <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9;">
        <span style="font-size: 20px; font-weight: 900; color: #0173b6; letter-spacing: -0.02em;">RSU AVISENA CIMAHI</span>
        <p style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 6px 0 0 0;">HRIS Recruitment (Alice)</p>
      </div>

      <p style="margin: 0 0 16px 0;">Selamat siang, sdr. <strong>${safeName}</strong></p>

      <p style="margin: 0 0 18px 0;">
        Sehubungan dengan proses rekrutmen untuk posisi <strong>${safeJobTitle}</strong> di RSU Avisena, bersama ini kami sampaikan undangan untuk mengikuti tahapan seleksi selanjutnya berupa Tes Praktik yang akan dilaksanakan pada:
      </p>

      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin: 18px 0 22px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #1e293b;">
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Hari/Tanggal</td>
            <td style="padding: 6px 0; vertical-align: top;">: ${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Waktu</td>
            <td style="padding: 6px 0; vertical-align: top;">: Pukul ${formattedTime} WIB - Selesai</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Tempat</td>
            <td style="padding: 6px 0; vertical-align: top;">: ${DEFAULT_TEST_PRAKTEK_LOCATION}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Pakaian</td>
            <td style="padding: 6px 0; vertical-align: top;">: Seragam perawat putih-putih</td>
          </tr>
        </table>
      </div>

      ${buildConfirmationButtonsHtml(confirmUrl, declineUrl)}

      <p style="margin: 0 0 24px 0;">
        Mohon konfirmasinya ya apakah masih ingin melanjutkan pada proses rekrutmen ini atau tidak. Demikian kami sampaikan, atas perhatian dan kerjasamanya kami ucapkan terima kasih.
      </p>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9;">
        <p style="margin: 0 0 6px 0;">Hormat kami,</p>
        <p style="margin: 14px 0 0 0; font-weight: 700; color: #05445e;">Dhiyan Hazriya</p>
      </div>
    </div>
  `;

  return { subject, html };
}

/**
 * Email ke-1 Konfirmasi Interview Lanjutan (4 varian: Offline/Online x Perawat/Non-Perawat).
 */
export function buildInterviewLanjutanEmail(
  options: InterviewLanjutanEmailOptions
): EmailTemplateOutput {
  const {
    mode,
    isPracticalRole,
    candidateName,
    jobTitle,
    interviewDate,
    interviewTime,
    confirmUrl,
    declineUrl,
  } = options;

  const safeName = escapeHtml(candidateName.trim());
  const safeJobTitle = escapeHtml(jobTitle.trim());
  const formattedDate = escapeHtml(formatInterviewDateIndo(interviewDate));
  const formattedTime = escapeHtml(formatInterviewTimeIndo(interviewTime));
  const isOnline = mode === INTERVIEW_MODE.ONLINE;

  const subject = isOnline
    ? "Konfirmasi Interview Online Lanjutan Rekrutmen RSU Avisena Cimahi"
    : isPracticalRole
    ? "Konfirmasi Interview Lanjutan"
    : "Konfirmasi Interview Lanjutan Rekrutmen RSU Avisena Cimahi";

  const stageSummary = isPracticalRole
    ? isOnline
      ? `Setelah melakukan Psikotest, Interview Awal, Tes Praktik untuk posisi <strong>${safeJobTitle}</strong>.`
      : `Setelah melakukan Psikotest, Interview Awal, dan Tes Praktik untuk posisi <strong>${safeJobTitle}</strong>.`
    : `Setelah melakukan Psikotest dan Interview Awal, untuk posisi <strong>${safeJobTitle}</strong>.`;

  const scheduleLine = isOnline
    ? `Jika masih berkenan kami jadwalkan kembali untuk interview lanjutan dengan user secara online melalui gmeet pada hari <strong>${formattedDate}</strong> pukul <strong>${formattedTime} WIB</strong> di RSU Avisena Cimahi (pakaian bebas sopan rapi)`
    : `Jika masih berkenan kami jadwalkan kembali untuk interview lanjutan dengan user pada hari <strong>${formattedDate}</strong> pukul <strong>${formattedTime} WIB</strong> di RSU Avisena Cimahi (pakaian bebas sopan rapi)`;

  const closingText = isOnline
    ? "Mohon konfirmasinya akan melanjutkan proses rekrutmen atau tidak untuk informasi pengiriman link interview. Terimakasih"
    : "Mohon konfirmasinya akan melanjutkan proses rekrutmen atau tidak. Terimakasih";

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 32px; border-radius: 16px; color: #1e293b; background-color: #ffffff; line-height: 1.65;">
      <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9;">
        <span style="font-size: 20px; font-weight: 900; color: #0173b6; letter-spacing: -0.02em;">RSU AVISENA CIMAHI</span>
        <p style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 6px 0 0 0;">HRIS Recruitment (Alice)</p>
      </div>

      <p style="margin: 0 0 16px 0;">Selamat siang sdr. <strong>${safeName}</strong></p>

      <p style="margin: 0 0 16px 0;">${stageSummary} Apakah sdr masih berkenan untuk melanjutkan ketahap selanjutnya?</p>

      <p style="margin: 0 0 18px 0;">${scheduleLine}</p>

      ${buildConfirmationButtonsHtml(confirmUrl, declineUrl)}

      <p style="margin: 0 0 24px 0;">${closingText}</p>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9;">
        <p style="margin: 0 0 6px 0;">Best regards,</p>
        <p style="margin: 14px 0 0 0; font-weight: 700; color: #05445e;">Dhiyan Hazriya</p>
      </div>
    </div>
  `;

  return { subject, html };
}

/**
 * Email ke-2 khusus pengiriman Link Google Meet (dikirim otomatis setelah kandidat klik "Ya, Bersedia").
 */
export function buildOnlineInterviewLinkEmail(
  options: OnlineLinkEmailOptions
): EmailTemplateOutput {
  const { stage, candidateName, jobTitle, interviewDate, interviewTime, meetingLink } = options;

  const safeName = escapeHtml(candidateName.trim());
  const safeJobTitle = escapeHtml(jobTitle.trim());
  const formattedDate = escapeHtml(formatInterviewDateIndo(interviewDate));
  const formattedTime = escapeHtml(formatInterviewTimeIndo(interviewTime));
  const safeLink = escapeHtml(meetingLink.trim());

  const isLanjutan = stage === "INTERVIEW_LANJUTAN";
  const subject = isLanjutan
    ? "Link Interview lanjutan Rekrutmen RSU Avisena Cimahi"
    : "Link Interview Awal Rekrutmen RSU Avisena Cimahi";

  const stagePhrase = isLanjutan ? "interview lanjutan" : "interview awal";

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 32px; border-radius: 16px; color: #1e293b; background-color: #ffffff; line-height: 1.65;">
      <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9;">
        <span style="font-size: 20px; font-weight: 900; color: #0173b6; letter-spacing: -0.02em;">RSU AVISENA CIMAHI</span>
        <p style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 6px 0 0 0;">HRIS Recruitment (Alice)</p>
      </div>

      <p style="margin: 0 0 12px 0;">Halo, sdr. <strong>${safeName}</strong></p>
      <p style="margin: 0 0 18px 0;">Berikut kami kirimkan jadwal ${stagePhrase} secara online untuk posisi <strong>${safeJobTitle}</strong>:</p>

      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin: 18px 0 22px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #1e293b;">
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Hari, tanggal</td>
            <td style="padding: 6px 0; vertical-align: top;">: ${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Pukul</td>
            <td style="padding: 6px 0; vertical-align: top;">: Pukul ${formattedTime} WIB - Selesai</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Pakaian</td>
            <td style="padding: 6px 0; vertical-align: top;">: Bebas Sopan Rapi</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 130px; vertical-align: top; color: #334155;">Link</td>
            <td style="padding: 6px 0; vertical-align: top;">: <a href="${safeLink}" style="color: #0173b6; font-weight: 600; word-break: break-all;">${safeLink}</a></td>
          </tr>
        </table>
      </div>

      <p style="margin: 0 0 24px 0;">
        Silahkan untuk mempersiapkan dari 10 menit sebelum interview dimulai. Apabila terdapat kendala, silahkan hubungi pada email ini. Terima kasih.
      </p>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9;">
        <p style="margin: 0 0 6px 0;">Best regards,</p>
        <p style="margin: 14px 0 0 0; font-weight: 700; color: #05445e;">Dhiyan Hazriya</p>
      </div>
    </div>
  `;

  return { subject, html };
}


/**
 * Email Pemanggilan MCU (Perawat/Bidan & Non-Perawat) RSU Avisena Cimahi.
 */
export function buildMcuEmail(options: McuEmailOptions): EmailTemplateOutput {
  const {
    isPracticalRole,
    candidateName,
    jobTitle,
    mcuDate,
    mcuTime,
    confirmUrl,
    declineUrl,
  } = options;

  const safeName = escapeHtml(candidateName.trim());
  const safeJobTitle = escapeHtml(jobTitle.trim());
  const formattedDate = escapeHtml(formatInterviewDateIndo(mcuDate));
  const formattedTime = escapeHtml(formatInterviewTimeIndo(mcuTime));

  const subject = "Pemanggilan MCU Rekrutment RSU Avisena Cimahi";

  const evaluationStagesText = isPracticalRole
    ? "hasil Psikotest, wawancara awal, tes praktik dan wawancara dengan user"
    : "hasil Psikotest, wawancara awal, dan wawancara dengan user";

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 32px; border-radius: 16px; color: #1e293b; background-color: #ffffff; line-height: 1.65;">
      <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9;">
        <span style="font-size: 20px; font-weight: 900; color: #0173b6; letter-spacing: -0.02em;">RSU AVISENA CIMAHI</span>
        <p style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 6px 0 0 0;">HRIS Recruitment (Alice)</p>
      </div>

      <p style="margin: 0 0 16px 0;">Selamat pagi sdr. <strong>${safeName}</strong></p>

      <p style="margin: 0 0 18px 0;">
        Setelah dilakukan evaluasi terhadap ${evaluationStagesText} pada posisi <strong>${safeJobTitle}</strong>, kami akan menjadwalkan tahapan terakhir yaitu tes MCU pada hari <strong>${formattedDate}</strong> pukul <strong>${formattedTime} WIB</strong> di RSU Avisena Cimahi, dengan pemeriksaan meliputi darah rutin, HBsAg, dan Thorax, serta biaya sebesar Rp150.000,-.
      </p>

      ${buildConfirmationButtonsHtml(confirmUrl, declineUrl)}

      <p style="margin: 0 0 8px 0;">Mohon konfirmasinya, ya apabila ingin reschedule jadwal.</p>
      <p style="margin: 0 0 24px 0;">Terima kasih.</p>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9;">
        <p style="margin: 0 0 6px 0;">Best regards,</p>
        <p style="margin: 14px 0 0 0; font-weight: 700; color: #05445e;">Dhiyan Hazriya</p>
      </div>
    </div>
  `;

  return { subject, html };
}

/**
 * Deteksi otomatis kategori template onboarding berdasarkan nama posisi dan jenis job.
 */
export function detectOnboardingCategory(
  jobTitle?: string | null,
  jobCategory?: string | null
): OnboardingCategory {
  const titleLower = (jobTitle || "").trim().toLowerCase();
  const catLower = (jobCategory || "").trim().toLowerCase();

  if (titleLower.includes("dokter") || titleLower.startsWith("dr.")) {
    return ONBOARDING_CATEGORY.DOKTER;
  }
  if (titleLower.includes("perawat") || titleLower.includes("bidan")) {
    return ONBOARDING_CATEGORY.PERAWAT_BIDAN;
  }
  if (catLower === "medis" || catLower === "nakes") {
    return ONBOARDING_CATEGORY.NAKES;
  }
  return ONBOARDING_CATEGORY.NON_MEDIS;
}

/**
 * Email Pemanggilan Onboarding (Normal: 4 kategori | Tidak Normal: pesan kustom HC).
 */
export function buildOnboardingEmail(
  options: OnboardingEmailOptions
): EmailTemplateOutput {
  const {
    mcuResult,
    category,
    candidateName,
    jobTitle,
    onboardingDate,
    onboardingTime,
    customMessage,
  } = options;

  const safeName = escapeHtml(candidateName.trim());
  const safeJobTitle = escapeHtml(jobTitle.trim());
  const subject = "Pemanggilan Onboarding Rekrutmen RSU Avisena Cimahi";

  if (mcuResult === MCU_RESULT.TIDAK_NORMAL) {
    const formattedCustom = escapeHtml((customMessage || "").trim()).replace(
      /\n/g,
      "<br />"
    );

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 32px; border-radius: 16px; color: #1e293b; background-color: #ffffff; line-height: 1.65;">
        <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9;">
          <span style="font-size: 20px; font-weight: 900; color: #0173b6; letter-spacing: -0.02em;">RSU AVISENA CIMAHI</span>
          <p style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 6px 0 0 0;">HRIS Recruitment (Alice)</p>
        </div>

        <p style="margin: 0 0 16px 0;">Kepada Yth. <strong>${safeName}</strong></p>

        <div style="margin: 0 0 24px 0;">${formattedCustom}</div>

        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9;">
          <p style="margin: 0 0 6px 0;">Hormat kami,</p>
          <p style="margin: 12px 0 2px 0; font-weight: 700; color: #05445e;">Mardhiyan Hazriya</p>
          <p style="margin: 0; font-size: 13px; color: #64748b;">Tim Rekrutmen RSU Avisena Cimahi</p>
        </div>
      </div>
    `;
    return { subject, html };
  }

  const formattedDate = escapeHtml(formatInterviewDateIndo(onboardingDate || ""));
  const formattedTime = escapeHtml(formatInterviewTimeIndo(onboardingTime || "09:00"));
  const isDokter = category === ONBOARDING_CATEGORY.DOKTER;

  const dressCodeMap: Record<OnboardingCategory, string> = {
    [ONBOARDING_CATEGORY.PERAWAT_BIDAN]:
      "Putih-putih perawat/bidan (apabila wanita menggunakan hijab silahkan menggunakan hijab warna putih), menggunakan sepatu tertutup",
    [ONBOARDING_CATEGORY.NAKES]:
      "Baju kemeja putih, celana/rok hitam, bagi wanita yang menggunakan hijab silahkan menggunakan hijab hitam, menggunakan sepatu",
    [ONBOARDING_CATEGORY.NON_MEDIS]:
      "Silakan mengenakan pakaian Kemeja Putih dan Celana/Rok Hitam, Hijab Hitam.",
    [ONBOARDING_CATEGORY.DOKTER]: "Menggunakan Pakaian Scrub",
  };

  const agendaText = isDokter
    ? "Tanda Tangan Perjanjian Kerja Sama, orientasi singkat, perkenalan tim, serta pembekalan awal mengenai tugas dan tanggung jawab."
    : "Tanda Tangan Kontrak kerja, orientasi singkat, perkenalan tim, serta pembekalan awal mengenai tugas dan tanggung jawab.";

  const noteRow =
    category === ONBOARDING_CATEGORY.PERAWAT_BIDAN ||
    category === ONBOARDING_CATEGORY.NAKES
      ? `
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 165px; vertical-align: top; color: #334155;">Note</td>
            <td style="padding: 6px 0; vertical-align: top;">: silahkan membawa 1 buah materai untuk penandatanganan Surat Keterangan Tempat Praktik</td>
          </tr>`
      : "";

  const subjectPronoun = isDokter ? "Dokter" : "Anda";

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 32px; border-radius: 16px; color: #1e293b; background-color: #ffffff; line-height: 1.65;">
      <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9;">
        <span style="font-size: 20px; font-weight: 900; color: #0173b6; letter-spacing: -0.02em;">RSU AVISENA CIMAHI</span>
        <p style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 6px 0 0 0;">HRIS Recruitment (Alice)</p>
      </div>

      <p style="margin: 0 0 16px 0;">Kepada Yth. <strong>${safeName}</strong></p>

      <p style="margin: 0 0 18px 0;">
        Kami dengan senang hati menginformasikan bahwa ${subjectPronoun} telah lolos proses seleksi untuk posisi <strong>${safeJobTitle}</strong> di RSU Avisena. Kami juga menerima hasil MCU ${subjectPronoun}, yang menunjukkan hasil normal dan sesuai dengan persyaratan.
      </p>

      <p style="margin: 0 0 10px 0;">Untuk memudahkan proses onboarding, berikut beberapa hal yang perlu diperhatikan:</p>

      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin: 0 0 22px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #1e293b;">
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 165px; vertical-align: top; color: #334155;">Hari/Tanggal</td>
            <td style="padding: 6px 0; vertical-align: top;">: ${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 165px; vertical-align: top; color: #334155;">Waktu Kedatangan</td>
            <td style="padding: 6px 0; vertical-align: top;">: Mohon hadir pukul ${formattedTime} WIB. (Menunggu di Lobby)</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 165px; vertical-align: top; color: #334155;">Dress Code</td>
            <td style="padding: 6px 0; vertical-align: top;">: ${dressCodeMap[category]}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; width: 165px; vertical-align: top; color: #334155;">Agenda Hari Pertama</td>
            <td style="padding: 6px 0; vertical-align: top;">: ${agendaText}</td>
          </tr>
          ${noteRow}
        </table>
      </div>

      <p style="margin: 0 0 14px 0;">
        Jika ada pertanyaan atau kendala terkait hari pertama, jangan ragu untuk menghubungi kami. Kami sangat antusias menyambut ${subjectPronoun} sebagai bagian dari tim yang berkomitmen memberikan pelayanan terbaik di RSU Avisena.
      </p>

      <p style="margin: 0 0 24px 0;">
        Sampai jumpa pada hari pertama ${subjectPronoun}, dan selamat mempersiapkan diri untuk perjalanan karir yang baru!
      </p>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9;">
        <p style="margin: 0 0 6px 0;">Hormat kami,</p>
        <p style="margin: 12px 0 2px 0; font-weight: 700; color: #05445e;">Mardhiyan Hazriya</p>
        <p style="margin: 0; font-size: 13px; color: #64748b;">Tim Rekrutmen RSU Avisena Cimahi</p>
      </div>
    </div>
  `;

  return { subject, html };
}
