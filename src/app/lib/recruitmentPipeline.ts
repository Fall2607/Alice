export const PIPELINE_STATUS = {
  VERIFIKASI_BERKAS: "VERIFIKASI_BERKAS",
  PSIKOTEST: "PSIKOTEST",
  INTERVIEW_AWAL: "INTERVIEW_AWAL",
  TEST_PRAKTEK: "TEST_PRAKTEK",
  INTERVIEW_LANJUTAN: "INTERVIEW_LANJUTAN",
  MCU: "MCU",
  ONBOARDING: "ONBOARDING",
  DITOLAK: "DITOLAK",
  TIDAK_MELANJUTKAN: "TIDAK_MELANJUTKAN",
} as const;

export type PipelineStatus =
  (typeof PIPELINE_STATUS)[keyof typeof PIPELINE_STATUS];

export interface PipelineStageConfig {
  readonly value: PipelineStatus;
  readonly label: string;
  readonly shortLabel: string;
  readonly badgeClass: string;
  readonly activeButtonClass: string;
  readonly countBadgeActiveClass: string;
  readonly countBadgeIdleClass: string;
  readonly onlyPracticalRoles?: boolean;
}

export const PIPELINE_STAGES: readonly PipelineStageConfig[] = [
  {
    value: PIPELINE_STATUS.VERIFIKASI_BERKAS,
    label: "Verifikasi Berkas",
    shortLabel: "Verifikasi Berkas",
    badgeClass: "bg-amber-100 text-amber-800 border border-amber-200",
    activeButtonClass: "bg-amber-600 text-white border-amber-600 shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-amber-100 text-amber-800",
  },
  {
    value: PIPELINE_STATUS.PSIKOTEST,
    label: "Test Psikotest",
    shortLabel: "Test Psikotest",
    badgeClass: "bg-indigo-100 text-indigo-800 border border-indigo-200",
    activeButtonClass: "bg-indigo-600 text-white border-indigo-600 shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-indigo-100 text-indigo-800",
  },
  {
    value: PIPELINE_STATUS.INTERVIEW_AWAL,
    label: "Interview Awal",
    shortLabel: "Interview Awal",
    badgeClass: "bg-sky-100 text-sky-800 border border-sky-200",
    activeButtonClass: "bg-[#0173b6] text-white border-[#0173b6] shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-sky-100 text-sky-800",
  },
  {
    value: PIPELINE_STATUS.TEST_PRAKTEK,
    label: "Test Praktek",
    shortLabel: "Test Praktek",
    badgeClass: "bg-cyan-100 text-cyan-800 border border-cyan-200",
    activeButtonClass: "bg-cyan-700 text-white border-cyan-700 shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-cyan-100 text-cyan-800",
    onlyPracticalRoles: true,
  },
  {
    value: PIPELINE_STATUS.INTERVIEW_LANJUTAN,
    label: "Interview Lanjutan",
    shortLabel: "Interview Lanjutan",
    badgeClass: "bg-blue-100 text-blue-900 border border-blue-200",
    activeButtonClass: "bg-[#05445e] text-white border-[#05445e] shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-blue-100 text-blue-900",
  },
  {
    value: PIPELINE_STATUS.MCU,
    label: "MCU",
    shortLabel: "MCU",
    badgeClass: "bg-teal-100 text-teal-800 border border-teal-200",
    activeButtonClass: "bg-teal-600 text-white border-teal-600 shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-teal-100 text-teal-800",
  },
  {
    value: PIPELINE_STATUS.ONBOARDING,
    label: "Onboarding",
    shortLabel: "Onboarding",
    badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    activeButtonClass: "bg-emerald-600 text-white border-emerald-600 shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-emerald-100 text-emerald-800",
  },
  {
    value: PIPELINE_STATUS.DITOLAK,
    label: "Ditolak",
    shortLabel: "Ditolak",
    badgeClass: "bg-rose-100 text-rose-800 border border-rose-200",
    activeButtonClass: "bg-rose-600 text-white border-rose-600 shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-rose-100 text-rose-800",
  },
  {
    value: PIPELINE_STATUS.TIDAK_MELANJUTKAN,
    label: "Tidak Melanjutkan",
    shortLabel: "Tidak Melanjutkan",
    badgeClass: "bg-slate-200 text-slate-700 border border-slate-300",
    activeButtonClass: "bg-slate-700 text-white border-slate-700 shadow-xs",
    countBadgeActiveClass: "bg-white/25 text-white",
    countBadgeIdleClass: "bg-slate-200 text-slate-700",
  },
];

/**
 * Test Praktek wajib ada untuk semua posisi yang mengandung "Perawat" atau "Bidan".
 */
export function isPracticalTestPosition(jobNameOrTitle?: string | null): boolean {
  const normalized = (jobNameOrTitle || "").trim().toLowerCase();
  if (!normalized) return false;
  return normalized.includes("perawat") || normalized.includes("bidan");
}

export function getPipelineStagesForJob(
  jobNameOrTitle?: string | null
): readonly PipelineStageConfig[] {
  const includePractical = isPracticalTestPosition(jobNameOrTitle);
  return includePractical
    ? PIPELINE_STAGES
    : PIPELINE_STAGES.filter((stage) => !stage.onlyPracticalRoles);
}

/**
 * Menormalkan status lama (submitted, ASSESSMENT, COMPLETED, ACCEPTED, REJECTED)
 * agar langsung terpetakan rapi ke 9 status pipeline rekrutmen terbaru.
 */
export function normalizePipelineStatus(rawStatus?: string | null): PipelineStatus {
  const upper = (rawStatus || "").trim().toUpperCase();
  switch (upper) {
    case "":
    case "SUBMITTED":
    case "APPLIED":
    case "PENDING":
    case "VERIFIKASI_BERKAS":
      return PIPELINE_STATUS.VERIFIKASI_BERKAS;
    case "ASSESSMENT":
    case "COMPLETED":
    case "PSIKOTEST":
      return PIPELINE_STATUS.PSIKOTEST;
    case "INTERVIEW_AWAL":
      return PIPELINE_STATUS.INTERVIEW_AWAL;
    case "TEST_PRAKTEK":
      return PIPELINE_STATUS.TEST_PRAKTEK;
    case "INTERVIEW_LANJUTAN":
      return PIPELINE_STATUS.INTERVIEW_LANJUTAN;
    case "MCU":
      return PIPELINE_STATUS.MCU;
    case "ONBOARDING":
    case "ACCEPTED":
      return PIPELINE_STATUS.ONBOARDING;
    case "REJECTED":
    case "DITOLAK":
      return PIPELINE_STATUS.DITOLAK;
    case "TIDAK_MELANJUTKAN":
      return PIPELINE_STATUS.TIDAK_MELANJUTKAN;
    default:
      return PIPELINE_STATUS.VERIFIKASI_BERKAS;
  }
}

export function getPipelineStageConfig(rawStatus?: string | null): PipelineStageConfig {
  const normalized = normalizePipelineStatus(rawStatus);
  return (
    PIPELINE_STAGES.find((stage) => stage.value === normalized) ??
    PIPELINE_STAGES[0]
  );
}

export function isValidPipelineStatus(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const upper = value.trim().toUpperCase();
  const legacyAllowed = new Set([
    "SUBMITTED",
    "APPLIED",
    "PENDING",
    "ASSESSMENT",
    "COMPLETED",
    "ACCEPTED",
    "REJECTED",
  ]);
  return (
    legacyAllowed.has(upper) ||
    Object.values(PIPELINE_STATUS).includes(upper as PipelineStatus)
  );
}
