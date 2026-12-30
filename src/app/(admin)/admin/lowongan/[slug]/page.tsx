/**
 * Path: src/app/(admin)/admin/lowongan/[slug]/page.tsx
 * Deskripsi: Detail Lowongan Kerja, Antrean Berkas Pelamar, dan Hasil Psikometri/Essay RS Avisena.
 * Standar: UI/UX Pro Max, DaisyUI, GSAP Motion, Alice Design System & Impeccable Craft.
 */

"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ChevronLeft,
  Briefcase,
  Clock,
  Eye,
  Loader2,
  AlertTriangle,
  User,
  Phone,
  Mail,
  Calendar,
  FileText,
  CheckCircle2,
  X,
  XCircle,
  GraduationCap,
  Heart,
  Users,
  Download,
  Paperclip,
  ClipboardList,
  Target,
  Info,
  FileSpreadsheet,
  Zap,
  Sparkles,
  Building2,
  Brain,
  Search,
  RotateCcw,
  Send,
  Check,
  CheckSquare,
  Square,
  BadgeCheck,
  Printer,
  QrCode,
  CalendarClock,
  Copy,
  Trash2,
  ArrowRightLeft,
  Video,
  MapPin,
  Link2,
  MoreVertical,
} from "lucide-react";

import JobQrModal from "@/app/components/admin/JobQrModal";
import CandidateProfileModal from "@/app/components/admin/CandidateProfileModal";
import {
  PIPELINE_STATUS,
  getPipelineStageConfig,
  getPipelineStagesForJob,
  isPracticalTestPosition,
  normalizePipelineStatus,
  type PipelineStatus,
} from "@/app/lib/recruitmentPipeline";
import {
  INTERVIEW_MODE,
  MCU_RESULT,
  ONBOARDING_CATEGORY,
  detectOnboardingCategory,
  formatInterviewDateIndo,
  formatInterviewTimeIndo,
  type InterviewMode,
  type McuResultType,
  type OnboardingCategory,
} from "@/app/lib/recruitmentEmails";

import AssessmentSelector from "@/app/components/admin/AssessmentSelector";
import EssayBundleSelector from "@/app/components/admin/EssayBundleSelector";
import EssayReviewPanel, { type EssayResultRecord } from "@/app/components/admin/EssayReviewPanel";
import PgResultPanel, { type PgResultRecord } from "@/app/components/admin/PgResultPanel";
import PAPIResultView from "@/app/components/admin/PAPIResultView";
import CFITResultView from "@/app/components/admin/CFITResultView";
import SearchableSelect from "@/app/components/admin/SearchableSelect";
import Pagination from "@/app/components/admin/Pagination";
import { showSuccessToast, showErrorToast } from "@/app/components/admin/Alert";
import { getAuthHeaders, getStoredAdminUser } from "@/app/lib/adminFetch";
import { getDISCProfileDetail } from "@/app/utils/discUtils";
import { getMBTIProfileDetail } from "@/app/utils/mbtiUtils";
import { printAssessmentReport } from "@/app/utils/printAssessmentReport";
import Swal from "sweetalert2";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

// --- INTERFACES & TYPES ---

type FormOption = { value: string | number; label: string };

interface JobDetail {
  id: string;
  job_id: string;
  title: string;
  status: string;
  posted_date: string | null;
  closing_date: string | null;
  nama_job: string;
  category: string;
  deskripsi_job: string[];
  kualifikasi_job: string[];
  requester_name?: string | null;
  requester_jabatan?: string | null;
  unit_name?: string | null;
  can_manage_lowongan?: boolean;
}

interface ApplicantSummary {
  id: string;
  nama: string;
  email: string;
  no_whatsapp: string;
  created_at: string;
  status: string;
  alasan_tidak_melanjutkan?: string | null;
  declined_at?: string | null;
  job_opening_id: string;
  suitability_match?: string | number;
  application_status_id?: string;
  assessment_session_status?: string | null;
  assessment_valid_from?: string | null;
  assessment_expires_at?: string | null;
  assessment_token?: string | null;
  assessment_access_code?: string | null;
  pg_score?: number | string | null;
  pg_correct_count?: number | null;
  pg_total_questions?: number | null;
  essay_submitted?: boolean;
  essay_review_decision?: string | null;
  essay_reviewed_by_name?: string | null;
  essay_koor_score?: number | string | null;
  essay_koor_decision?: string | null;
  essay_koor_reviewed_by_name?: string | null;
  essay_koor_reviewed_at?: string | null;
  essay_spv_score?: number | string | null;
  essay_spv_decision?: string | null;
  essay_spv_reviewed_by_name?: string | null;
  essay_spv_reviewed_at?: string | null;
  essay_required?: boolean;
}

interface ScoreDetailItem {
  question: string;
  answer_value: string;
  fuzzy_score: number;
}

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "2xl" | "5xl";
}

// Standard Modal Component
const StandardModal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = "md",
}: ModalProps) => {
  if (!isOpen) return null;

  const sizeClasses: Record<string, string> = {
    sm: "max-w-sm",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
    "2xl": "max-w-5xl",
    "5xl": "max-w-6xl",
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className={`bg-white rounded-2xl shadow-2xl w-full ${sizeClasses[size] || sizeClasses.md} border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]`}
      >
        <div className="px-6 py-4 bg-primary-dark text-white flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-base font-bold tracking-tight text-white leading-snug">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-blue-100/80 font-medium mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

// Helper format inisial
const getInitials = (name?: string): string => {
  if (!name) return "PL";
  const parts = name.trim().split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Helper format tanggal Indonesia
const formatDateIndonesia = (dateStr?: string | null): string => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const PIPELINE_FILTER_OPTIONS: FormOption[] = [
  { value: "ALL", label: "Semua Status Pipeline" },
  { value: "PENDING", label: "Menunggu Seleksi Berkas" },
  { value: "ASSESSMENT", label: "Tahap Assessment / Ujian" },
  { value: "COMPLETED", label: "Tes Selesai" },
  { value: "ACCEPTED", label: "Diterima / Lolos" },
  { value: "REJECTED", label: "Ditolak / Gugur" },
];

const ESSAY_FILTER_OPTIONS: FormOption[] = [
  { value: "ALL", label: "Semua Status Essay" },
  { value: "PERLU_REVIEW", label: "Perlu Review" },
  { value: "LOLOS", label: "Essay: Lolos" },
  { value: "TIDAK_LOLOS", label: "Essay: Tidak Lolos" },
  { value: "MENUNGGU", label: "Menunggu Jawaban" },
];

export default function DetailLowonganPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const containerRef = useRef<HTMLDivElement>(null);

  // Data states
  const [job, setJob] = useState<JobDetail | null>(null);
  const [canManageLowongan, setCanManageLowongan] = useState(false);
  const [applicants, setApplicants] = useState<ApplicantSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Tab mode
  const [activeTab, setActiveTab] = useState<"detail" | "assessment">("detail");
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  // Selection states
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [isBulkInviting, setIsBulkInviting] = useState(false);

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [activePipelineStage, setActivePipelineStage] = useState<"ALL" | PipelineStatus>("ALL");
  const [essayFilter, setEssayFilter] = useState<FormOption | null>(null);

  // Move pipeline stage modal (also handles bulk Interview Awal blast)
  const [stageModal, setStageModal] = useState<{
    isOpen: boolean;
    applicant: ApplicantSummary | null;
    bulkCandidateIds: string[];
    nextStatus: PipelineStatus;
    isSaving: boolean;
    psikotestDate: string;
    sendPsikotestEmail: boolean;
    interviewMode: InterviewMode;
    interviewDate: string;
    interviewTime: string;
    interviewLink: string;
    sendInterviewEmail: boolean;
    onboardingMcuResult: McuResultType;
    onboardingCategory: OnboardingCategory;
    onboardingCustomMessage: string;
  }>({
    isOpen: false,
    applicant: null,
    bulkCandidateIds: [],
    nextStatus: PIPELINE_STATUS.VERIFIKASI_BERKAS,
    isSaving: false,
    psikotestDate: "",
    sendPsikotestEmail: true,
    interviewMode: INTERVIEW_MODE.OFFLINE,
    interviewDate: "",
    interviewTime: "09:00",
    interviewLink: "",
    sendInterviewEmail: true,
    onboardingMcuResult: MCU_RESULT.NORMAL,
    onboardingCategory: ONBOARDING_CATEGORY.NON_MEDIS,
    onboardingCustomMessage: "",
  });

  // Row action dropdown menu state (fixed positioning to avoid overflow clipping)
  const [openActionMenu, setOpenActionMenu] = useState<{
    applicantId: string;
    top: number;
    right: number;
  } | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Detail Modal states
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);
  const [assessmentModalTab, setAssessmentModalTab] = useState<"all" | "pg" | "essay">("all");
  const [candidateDetail, setCandidateDetail] = useState<any>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [resettingTestType, setResettingTestType] = useState<string | null>(null);

  // Reset magic link validation modal
  const [resetLinkModal, setResetLinkModal] = useState<{
    isOpen: boolean;
    applicant: ApplicantSummary | null;
    scheduledDate: string;
    regenerateCode: boolean;
    resendEmail: boolean;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    applicant: null,
    scheduledDate: "",
    regenerateCode: false,
    resendEmail: true,
    isSubmitting: false,
  });

  // Score details modal
  const [scoreModal, setScoreModal] = useState<{
    isOpen: boolean;
    applicantName: string;
    details: ScoreDetailItem[];
    isLoading: boolean;
  }>({ isOpen: false, applicantName: "", details: [], isLoading: false });

  // Invite modal
  const [inviteModal, setInviteModal] = useState<{
    isOpen: boolean;
    type: "single" | "bulk";
    candidateId?: string;
    scheduledDate: string;
  }>({ isOpen: false, type: "single", scheduledDate: "" });

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

  // --- FETCH DETAIL DATA ---
  const fetchData = async () => {
    if (!slug) return;
    setIsLoading(true);
    setError(null);
    try {
      const headers = getAuthHeaders();
      const [jobRes, applicantsRes] = await Promise.all([
        fetch(`${baseUrl}/job-openings/${slug}?scope=admin`, { headers, cache: "no-store" }),
        fetch(`${baseUrl}/apply?scope=admin&job_opening_id=${slug}`, { headers, cache: "no-store" }),
      ]);

      const jobPayload = await jobRes.json();
      if (!jobRes.ok) {
        throw new Error(jobPayload.error || jobPayload.message || "Anda tidak memiliki akses ke lowongan ini.");
      }

      setJob(jobPayload);
      setCanManageLowongan(Boolean(jobPayload.can_manage_lowongan));

      if (applicantsRes.ok) {
        const filtered = await applicantsRes.json();
        setApplicants(Array.isArray(filtered) ? filtered : []);
      }
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Gagal memuat detail lowongan.";
      setError(msg);
      showErrorToast(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [slug]);

  const availableStages = useMemo(
    () => getPipelineStagesForJob(job?.nama_job || job?.title),
    [job?.nama_job, job?.title]
  );

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: applicants.length };
    for (const stage of availableStages) {
      counts[stage.value] = 0;
    }
    for (const applicant of applicants) {
      const normalized = normalizePipelineStatus(applicant.status);
      counts[normalized] = (counts[normalized] || 0) + 1;
    }
    return counts;
  }, [applicants, availableStages]);

  // --- STATS KPI PELAMAR ---
  const stats = useMemo(() => {
    const total = applicants.length;
    const pending = stageCounts[PIPELINE_STATUS.VERIFIKASI_BERKAS] || 0;
    const assessment = stageCounts[PIPELINE_STATUS.PSIKOTEST] || 0;
    const accepted =
      (stageCounts[PIPELINE_STATUS.ONBOARDING] || 0) +
      (stageCounts[PIPELINE_STATUS.MCU] || 0);
    return { total, pending, assessment, accepted };
  }, [applicants.length, stageCounts]);

  // --- FILTER & SEARCH APPLICANTS ---
  const filteredApplicants = useMemo(() => {
    return applicants.filter((applicant) => {
      // Search
      if (searchTerm) {
        const query = searchTerm.toLowerCase();
        const namaMatch = applicant.nama?.toLowerCase().includes(query);
        const emailMatch = applicant.email?.toLowerCase().includes(query);
        const waMatch = applicant.no_whatsapp?.includes(query);
        if (!namaMatch && !emailMatch && !waMatch) return false;
      }

      // Status Pipeline Filter (button strip)
      if (activePipelineStage !== "ALL") {
        const normalized = normalizePipelineStatus(applicant.status);
        if (normalized !== activePipelineStage) return false;
      }

      // Essay Filter
      if (essayFilter && essayFilter.value !== "ALL") {
        if (essayFilter.value === "PERLU_REVIEW" && !applicant.essay_submitted) return false;
        if (essayFilter.value === "LOLOS" && applicant.essay_review_decision !== "LOLOS") return false;
        if (essayFilter.value === "TIDAK_LOLOS" && applicant.essay_review_decision !== "TIDAK_LOLOS") return false;
        if (essayFilter.value === "MENUNGGU" && (!applicant.essay_required || applicant.essay_submitted)) return false;
      }

      return true;
    });
  }, [applicants, searchTerm, activePipelineStage, essayFilter]);

  // Reset pagination saat filter berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activePipelineStage, essayFilter]);

  const hasActiveFilters = Boolean(
    searchTerm ||
    activePipelineStage !== "ALL" ||
    (essayFilter && essayFilter.value !== "ALL")
  );

  const handleResetFilters = () => {
    setSearchTerm("");
    setActivePipelineStage("ALL");
    setEssayFilter(null);
  };

  const getApplicantInterviewReadiness = (applicant: ApplicantSummary) => {
    const hasCompletedTest =
      (applicant.assessment_session_status || "").toUpperCase() === "COMPLETED";
    const needsEssay = Boolean(applicant.essay_required || applicant.essay_submitted);
    const hasEssayReview = Boolean(
      applicant.essay_koor_decision ||
        applicant.essay_spv_decision ||
        applicant.essay_review_decision
    );
    const isEssayReady = !needsEssay || hasEssayReview;
    return {
      hasCompletedTest,
      needsEssay,
      isEssayReady,
      isFullyReady: hasCompletedTest && isEssayReady,
    };
  };

  const handleOpenStageModal = (applicant: ApplicantSummary) => {
    const todayWib = new Date().toISOString().split("T")[0];
    const currentStatus = normalizePipelineStatus(applicant.status);
    const readiness = getApplicantInterviewReadiness(applicant);
    const isPractical = isPracticalTestPosition(job?.title);

    const suggestedStatus: PipelineStatus =
      currentStatus === PIPELINE_STATUS.VERIFIKASI_BERKAS
        ? PIPELINE_STATUS.PSIKOTEST
        : currentStatus === PIPELINE_STATUS.PSIKOTEST && readiness.isFullyReady
        ? PIPELINE_STATUS.INTERVIEW_AWAL
        : currentStatus === PIPELINE_STATUS.INTERVIEW_AWAL
        ? isPractical
          ? PIPELINE_STATUS.TEST_PRAKTEK
          : PIPELINE_STATUS.INTERVIEW_LANJUTAN
        : currentStatus === PIPELINE_STATUS.TEST_PRAKTEK
        ? PIPELINE_STATUS.INTERVIEW_LANJUTAN
        : currentStatus === PIPELINE_STATUS.INTERVIEW_LANJUTAN
        ? PIPELINE_STATUS.MCU
        : currentStatus === PIPELINE_STATUS.MCU
        ? PIPELINE_STATUS.ONBOARDING
        : currentStatus;

    const detectedOnboardingCat = detectOnboardingCategory(
      job?.title,
      job?.category
    );

    const defaultTime =
      suggestedStatus === PIPELINE_STATUS.MCU
        ? "14:00"
        : suggestedStatus === PIPELINE_STATUS.ONBOARDING
        ? detectedOnboardingCat === ONBOARDING_CATEGORY.DOKTER
          ? "10:00"
          : "09:00"
        : suggestedStatus === PIPELINE_STATUS.TEST_PRAKTEK ||
          suggestedStatus === PIPELINE_STATUS.INTERVIEW_LANJUTAN
        ? "10:00"
        : "09:00";

    setStageModal({
      isOpen: true,
      applicant,
      bulkCandidateIds: [],
      nextStatus: suggestedStatus,
      isSaving: false,
      psikotestDate: todayWib,
      sendPsikotestEmail: true,
      interviewMode: INTERVIEW_MODE.OFFLINE,
      interviewDate: todayWib,
      interviewTime: defaultTime,
      interviewLink: "",
      sendInterviewEmail: true,
      onboardingMcuResult: MCU_RESULT.NORMAL,
      onboardingCategory: detectedOnboardingCat,
      onboardingCustomMessage: "",
    });
  };

  const handleOpenBulkInterviewModal = (candidateIds: string[]) => {
    const todayWib = new Date().toISOString().split("T")[0];
    setStageModal({
      isOpen: true,
      applicant: null,
      bulkCandidateIds: candidateIds,
      nextStatus: PIPELINE_STATUS.INTERVIEW_AWAL,
      isSaving: false,
      psikotestDate: todayWib,
      sendPsikotestEmail: false,
      interviewMode: INTERVIEW_MODE.OFFLINE,
      interviewDate: todayWib,
      interviewTime: "09:00",
      interviewLink: "",
      sendInterviewEmail: true,
      onboardingMcuResult: MCU_RESULT.NORMAL,
      onboardingCategory: detectOnboardingCategory(job?.title, job?.category),
      onboardingCustomMessage: "",
    });
  };

  const handleSaveStageChange = async () => {
    const isBulkInterview = stageModal.bulkCandidateIds.length > 0;
    const target = stageModal.applicant;
    if (!isBulkInterview && !target) return;

    const isMovingToPsikotest =
      !isBulkInterview &&
      stageModal.nextStatus === PIPELINE_STATUS.PSIKOTEST &&
      Boolean(target) &&
      normalizePipelineStatus(target!.status) === PIPELINE_STATUS.VERIFIKASI_BERKAS &&
      stageModal.sendPsikotestEmail;

    const isMovingToInterviewAwal =
      stageModal.nextStatus === PIPELINE_STATUS.INTERVIEW_AWAL;
    const isMovingToTestPraktek =
      stageModal.nextStatus === PIPELINE_STATUS.TEST_PRAKTEK;
    const isMovingToInterviewLanjutan =
      stageModal.nextStatus === PIPELINE_STATUS.INTERVIEW_LANJUTAN;
    const isMovingToMcu = stageModal.nextStatus === PIPELINE_STATUS.MCU;
    const isMovingToOnboarding =
      !isBulkInterview && stageModal.nextStatus === PIPELINE_STATUS.ONBOARDING;
    const isInvitationStage =
      isMovingToInterviewAwal ||
      isMovingToTestPraktek ||
      isMovingToInterviewLanjutan ||
      isMovingToMcu;
    const needsOnlineLink =
      (isMovingToInterviewAwal || isMovingToInterviewLanjutan) &&
      stageModal.interviewMode === INTERVIEW_MODE.ONLINE;

    if (isMovingToPsikotest && !stageModal.psikotestDate) {
      showErrorToast("Tanggal ujian psikotest wajib diisi.");
      return;
    }

    if (isMovingToOnboarding && stageModal.sendInterviewEmail) {
      if (stageModal.onboardingMcuResult === MCU_RESULT.TIDAK_NORMAL) {
        if (!stageModal.onboardingCustomMessage.trim()) {
          showErrorToast("Pesan untuk hasil MCU tidak normal wajib diisi.");
          return;
        }
      } else {
        if (!stageModal.interviewDate) {
          showErrorToast("Tanggal onboarding wajib diisi.");
          return;
        }
        if (!stageModal.interviewTime) {
          showErrorToast("Jam kedatangan onboarding wajib diisi.");
          return;
        }
      }
    }

    if (isInvitationStage && stageModal.sendInterviewEmail) {
      if (!stageModal.interviewDate) {
        showErrorToast("Tanggal jadwal wajib diisi.");
        return;
      }
      if (!stageModal.interviewTime) {
        showErrorToast("Jam mulai wajib diisi.");
        return;
      }
      if (needsOnlineLink) {
        const trimmedLink = stageModal.interviewLink.trim();
        if (!trimmedLink) {
          showErrorToast("Link Google Meet wajib diisi (disimpan untuk dikirim otomatis setelah kandidat klik Ya).");
          return;
        }
        try {
          const parsedUrl = new URL(trimmedLink);
          if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
            throw new Error("Invalid protocol");
          }
        } catch {
          showErrorToast("Format link interview online harus berupa URL valid (https://...).");
          return;
        }
      }
    }

    setStageModal((prev) => ({ ...prev, isSaving: true }));
    try {
      // Skenario 1: Blast Interview Awal massal
      if (isBulkInterview) {
        const interviewPayload = {
          mode: stageModal.interviewMode,
          date: stageModal.interviewDate,
          time: stageModal.interviewTime,
          link:
            stageModal.interviewMode === INTERVIEW_MODE.ONLINE
              ? stageModal.interviewLink.trim()
              : "",
          send_email: stageModal.sendInterviewEmail,
        };

        let successCount = 0;
        let emailCount = 0;
        const updatedIds = new Set<string>();

        for (const candidateId of stageModal.bulkCandidateIds) {
          const res = await fetch(`/api/apply/${candidateId}`, {
            method: "PATCH",
            headers: getAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({
              status: PIPELINE_STATUS.INTERVIEW_AWAL,
              job_opening_id: slug,
              interview_awal: interviewPayload,
            }),
          });
          if (res.ok) {
            const resData = await res.json();
            successCount++;
            updatedIds.add(candidateId);
            if (resData.emailSent) emailCount++;
          }
        }

        setApplicants((prev) =>
          prev.map((a) =>
            updatedIds.has(a.id)
              ? { ...a, status: PIPELINE_STATUS.INTERVIEW_AWAL }
              : a
          )
        );
        setSelectedCandidates([]);
        const modeLabel =
          stageModal.interviewMode === INTERVIEW_MODE.ONLINE ? "Online" : "Offline";
        if (stageModal.sendInterviewEmail) {
          showSuccessToast(
            `Berhasil memindahkan ${successCount}/${stageModal.bulkCandidateIds.length} pelamar ke Interview Awal (${modeLabel}) & mengirim ${emailCount} email undangan.`
          );
        } else {
          showSuccessToast(
            `Berhasil memindahkan ${successCount}/${stageModal.bulkCandidateIds.length} pelamar ke Interview Awal.`
          );
        }
        setStageModal((prev) => ({
          ...prev,
          isOpen: false,
          isSaving: false,
          bulkCandidateIds: [],
        }));
        return;
      }

      if (!target) return;

      // Skenario 2: Verifikasi Berkas -> Test Psikotest dengan kirim email undangan
      if (isMovingToPsikotest) {
        const invited = await processInvite(target, stageModal.psikotestDate, false);
        setStageModal((prev) => ({ ...prev, isSaving: false, isOpen: !invited }));
        return;
      }

      // Skenario 3: Update status satuan (termasuk Interview Awal, Test Praktek, Interview Lanjutan)
      const payload: Record<string, unknown> = {
        status: stageModal.nextStatus,
        job_opening_id: slug,
      };

      if (isInvitationStage) {
        payload.stage_invitation = {
          mode:
            isMovingToTestPraktek || isMovingToMcu
              ? INTERVIEW_MODE.OFFLINE
              : stageModal.interviewMode,
          date: stageModal.interviewDate,
          time: stageModal.interviewTime,
          link: needsOnlineLink ? stageModal.interviewLink.trim() : "",
          send_email: stageModal.sendInterviewEmail,
        };
      }

      if (isMovingToOnboarding) {
        payload.onboarding_invitation = {
          mcu_result: stageModal.onboardingMcuResult,
          category: stageModal.onboardingCategory,
          date: stageModal.interviewDate,
          time: stageModal.interviewTime,
          custom_message: stageModal.onboardingCustomMessage.trim(),
          send_email: stageModal.sendInterviewEmail,
        };
      }

      const response = await fetch(`/api/apply/${target.id}`, {
        method: "PATCH",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Gagal memperbarui status tahapan pelamar.");
      }

      const stageCfg = getPipelineStageConfig(stageModal.nextStatus);
      setApplicants((prev) =>
        prev.map((a) =>
          a.id === target.id ? { ...a, status: stageModal.nextStatus } : a
        )
      );
      if (isMovingToOnboarding && data.emailSent) {
        showSuccessToast(
          stageModal.onboardingMcuResult === MCU_RESULT.TIDAK_NORMAL
            ? `Status ${target.nama} dipindahkan ke Onboarding & pesan MCU tidak normal terkirim.`
            : `Status ${target.nama} dipindahkan ke Onboarding & email pemanggilan terkirim.`
        );
      } else if (isInvitationStage && data.emailSent) {
        const modeLabel = needsOnlineLink ? "Online" : "Offline";
        showSuccessToast(
          `Status ${target.nama} dipindahkan ke ${stageCfg.label} (${modeLabel}) & email konfirmasi terkirim.`
        );
      } else {
        showSuccessToast(`Status ${target.nama} dipindahkan ke ${stageCfg.label}.`);
      }
      setStageModal((prev) => ({ ...prev, isOpen: false, isSaving: false }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memproses perubahan status.";
      showErrorToast(msg);
      setStageModal((prev) => ({ ...prev, isSaving: false }));
    }
  };

  // Pagination slice
  const totalPages = Math.max(1, Math.ceil(filteredApplicants.length / itemsPerPage));
  const currentApplicants = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredApplicants.slice(start, start + itemsPerPage);
  }, [filteredApplicants, currentPage, itemsPerPage]);

  // --- GSAP MOTION ---
  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      tl.from(".detail-hero", {
        y: -12,
        opacity: 0,
        duration: 0.35,
        clearProps: "all",
      })
        .from(
          ".detail-kpi-card",
          {
            y: 14,
            opacity: 0,
            duration: 0.3,
            stagger: 0.05,
            clearProps: "all",
          },
          "-=0.15"
        )
        .from(
          ".detail-desc-card",
          {
            y: 10,
            opacity: 0,
            duration: 0.25,
            clearProps: "all",
          },
          "-=0.1"
        )
        .from(
          ".detail-tab-container",
          {
            y: 10,
            opacity: 0,
            duration: 0.25,
            clearProps: "all",
          },
          "-=0.1"
        );
    },
    { dependencies: [activeTab], scope: containerRef, revertOnUpdate: true }
  );

  // --- SELECTION BULK (Seragam: Verifikasi Berkas -> Psikotest & Psikotest Selesai -> Interview Awal) ---
  const isBlastPsikotestEligible = (applicant: ApplicantSummary) =>
    normalizePipelineStatus(applicant.status) === PIPELINE_STATUS.VERIFIKASI_BERKAS;

  const isBlastInterviewEligible = (applicant: ApplicantSummary) =>
    normalizePipelineStatus(applicant.status) === PIPELINE_STATUS.PSIKOTEST &&
    getApplicantInterviewReadiness(applicant).isFullyReady;

  const selectableCandidates = useMemo(() => {
    return filteredApplicants.filter(
      (a) =>
        normalizePipelineStatus(a.status) === PIPELINE_STATUS.VERIFIKASI_BERKAS ||
        (normalizePipelineStatus(a.status) === PIPELINE_STATUS.PSIKOTEST &&
          (a.assessment_session_status || "").toUpperCase() === "COMPLETED" &&
          (!(a.essay_required || a.essay_submitted) ||
            Boolean(a.essay_koor_decision || a.essay_spv_decision || a.essay_review_decision)))
    );
  }, [filteredApplicants]);

  const selectedBlastKind = useMemo<"NONE" | "PSIKOTEST" | "INTERVIEW_AWAL" | "MIXED">(() => {
    if (selectedCandidates.length === 0) return "NONE";
    const selectedSet = new Set(selectedCandidates);
    const chosen = applicants.filter((a) => selectedSet.has(a.id));
    if (chosen.length === 0) return "NONE";

    const allPsikotest = chosen.every(
      (a) => normalizePipelineStatus(a.status) === PIPELINE_STATUS.VERIFIKASI_BERKAS
    );
    if (allPsikotest) return "PSIKOTEST";

    const allInterview = chosen.every(
      (a) =>
        normalizePipelineStatus(a.status) === PIPELINE_STATUS.PSIKOTEST &&
        (a.assessment_session_status || "").toUpperCase() === "COMPLETED" &&
        (!(a.essay_required || a.essay_submitted) ||
          Boolean(a.essay_koor_decision || a.essay_spv_decision || a.essay_review_decision))
    );
    if (allInterview) return "INTERVIEW_AWAL";

    return "MIXED";
  }, [selectedCandidates, applicants]);

  const toggleSelectAll = () => {
    const targetList =
      activePipelineStage === PIPELINE_STATUS.PSIKOTEST
        ? selectableCandidates.filter(isBlastInterviewEligible)
        : activePipelineStage === PIPELINE_STATUS.VERIFIKASI_BERKAS
        ? selectableCandidates.filter(isBlastPsikotestEligible)
        : selectableCandidates;

    const targetIds = targetList.map((a) => a.id);
    if (targetIds.length > 0 && targetIds.every((id) => selectedCandidates.includes(id))) {
      setSelectedCandidates([]);
    } else {
      setSelectedCandidates(targetIds);
    }
  };

  const toggleSelect = (candidateId: string) => {
    if (selectedCandidates.includes(candidateId)) {
      setSelectedCandidates((prev) => prev.filter((id) => id !== candidateId));
    } else {
      setSelectedCandidates((prev) => [...prev, candidateId]);
    }
  };

  // --- PROCESS INVITE TES ---
  const processInvite = async (applicant: ApplicantSummary, scheduledDate: string, quiet = false) => {
    try {
      const response = await fetch(`/api/assessment/invite`, {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          candidate_id: applicant.id,
          job_opening_id: slug,
          email: applicant.email,
          candidate_name: applicant.nama,
          job_title: job?.title,
          scheduled_date: scheduledDate,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Gagal mengirim undangan tes psikometri.");
      }

      if (!quiet) {
        showSuccessToast(`Undangan tes berhasil dikirim ke ${applicant.nama}!`);
      }

      setApplicants((prev) =>
        prev.map((a) => (a.id === applicant.id ? { ...a, status: "PSIKOTEST" } : a))
      );
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan";
      if (!quiet) showErrorToast(msg);
      return false;
    }
  };

  // --- REJECT CANDIDATE ---
  const handleRejectCandidate = (candidateId: string) => {
    const applicant = applicants.find((a) => a.id === candidateId);
    if (!applicant) return;

    Swal.fire({
      title: "Tolak Berkas Pelamar?",
      html: `Apakah Anda yakin ingin menolak kandidat <strong class="text-slate-800">${applicant.nama}</strong>?<br/><span class="text-xs text-rose-500 font-semibold mt-2 block">* Status akan diubah menjadi REJECTED (Gugur Administrasi).</span>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Tolak Kandidat",
      cancelButtonText: "Batal",
      reverseButtons: true,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await fetch(`/api/apply/${candidateId}`, {
            method: "PATCH",
            headers: getAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ status: "REJECTED", job_opening_id: slug }),
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.message || "Gagal mengubah status pelamar.");
          }

          setApplicants((prev) =>
            prev.map((a) => (a.id === candidateId ? { ...a, status: "REJECTED" } : a))
          );
          showSuccessToast(`Kandidat ${applicant.nama} telah ditolak.`);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "Gagal memproses penolakan.";
          showErrorToast(msg);
        }
      }
    });
  };

  // --- VIEW CANDIDATE PROFILE ---
  const handleViewCandidate = async (candidateId: string) => {
    setSelectedCandidateId(candidateId);
    setIsLoadingDetail(true);
    try {
      const res = await fetch(
        `${baseUrl}/apply/${candidateId}?scope=admin&job_opening_id=${slug}`,
        { headers: getAuthHeaders() }
      );
      if (!res.ok) throw new Error("Gagal memuat profil kandidat.");
      setCandidateDetail(await res.json());
    } catch (err: unknown) {
      console.error(err);
      setCandidateDetail(null);
      showErrorToast("Gagal memuat berkas profil pelamar.");
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // --- VIEW ASSESSMENT RESULTS ---
  const handleViewAssessment = async (
    candidateId: string,
    initialTab: "all" | "pg" | "essay" = "all"
  ) => {
    setAssessmentModalTab(initialTab);
    setSelectedAssessmentId(candidateId);
    setIsLoadingDetail(true);
    try {
      const res = await fetch(
        `${baseUrl}/apply/${candidateId}?scope=admin&job_opening_id=${slug}`,
        { headers: getAuthHeaders() }
      );
      if (!res.ok) throw new Error("Gagal memuat laporan hasil assessment.");
      setCandidateDetail(await res.json());
    } catch (err: unknown) {
      console.error(err);
      setCandidateDetail(null);
      showErrorToast("Gagal memuat laporan hasil psikometri kandidat.");
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleResetTestResult = (
    testType: "mbti" | "disc" | "papi" | "cfit" | "pg" | "essay",
    label: string
  ) => {
    const assessmentId = candidateDetail?.assessment_results?.session?.id;
    const candidateId = candidateDetail?.id;
    if (!assessmentId || !candidateId) return;

    Swal.fire({
      title: `Hapus Hasil Tes ${label}?`,
      html: `Hasil tes <strong>${label}</strong> milik <strong class="text-slate-800">${candidateDetail.nama}</strong> akan dihapus.<br/><span class="text-xs text-blue-700 font-semibold mt-2 block">Status magic link akan dibuka kembali (INVITED) agar kandidat dapat mengerjakan ulang tes ${label}.</span>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: `Ya, Hapus & Buka Link`,
      cancelButtonText: "Batal",
      reverseButtons: true,
    }).then(async (result) => {
      if (!result.isConfirmed) return;
      setResettingTestType(testType);
      try {
        const res = await fetch("/api/assessment/reset-test", {
          method: "DELETE",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ assessment_id: assessmentId, test_type: testType }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || `Gagal menghapus hasil tes ${label}.`);
        }

        setCandidateDetail((prev: any) =>
          prev
            ? {
                ...prev,
                assessment_results: {
                  ...prev.assessment_results,
                  [testType]: null,
                  session: {
                    ...(prev.assessment_results?.session ?? {}),
                    status: data.sessionStatus || "INVITED",
                    expires_at: data.expiresAt || prev.assessment_results?.session?.expires_at,
                  },
                },
              }
            : prev
        );

        setApplicants((prev) =>
          prev.map((app) =>
            app.id === candidateId
              ? {
                  ...app,
                  status: ["ACCEPTED", "REJECTED"].includes((app.status || "").toUpperCase())
                    ? app.status
                    : "ASSESSMENT",
                  assessment_session_status: data.sessionStatus || "INVITED",
                  assessment_expires_at: data.expiresAt || app.assessment_expires_at,
                  ...(testType === "pg"
                    ? { pg_score: null, pg_correct_count: null, pg_total_questions: null }
                    : {}),
                  ...(testType === "essay"
                    ? {
                        essay_submitted: false,
                        essay_review_decision: null,
                        essay_reviewed_by_name: null,
                      }
                    : {}),
                }
              : app
          )
        );

        showSuccessToast(data.message || `Hasil tes ${label} dihapus & magic link dibuka ulang.`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : `Gagal menghapus hasil tes ${label}.`;
        showErrorToast(msg);
      } finally {
        setResettingTestType(null);
      }
    });
  };

  const handleOpenResetLinkModal = (applicant: ApplicantSummary) => {
    const todayStr = new Date().toISOString().split("T")[0];
    setResetLinkModal({
      isOpen: true,
      applicant,
      scheduledDate: todayStr,
      regenerateCode: false,
      resendEmail: true,
      isSubmitting: false,
    });
  };

  const handleSubmitResetLink = async () => {
    const target = resetLinkModal.applicant;
    if (!target || !resetLinkModal.scheduledDate) {
      showErrorToast("Tanggal pelaksanaan baru wajib ditentukan.");
      return;
    }

    setResetLinkModal((prev) => ({ ...prev, isSubmitting: true }));
    try {
      const res = await fetch("/api/assessment/reset-validation", {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          candidate_id: target.id,
          job_opening_id: slug,
          scheduled_date: resetLinkModal.scheduledDate,
          regenerate_code: resetLinkModal.regenerateCode,
          resend_email: resetLinkModal.resendEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal mengatur ulang validasi magic link.");
      }

      setApplicants((prev) =>
        prev.map((app) =>
          app.id === target.id
            ? {
                ...app,
                status:
                  ["ACCEPTED", "REJECTED", "COMPLETED"].includes((app.status || "").toUpperCase())
                    ? app.status
                    : "ASSESSMENT",
                assessment_session_status: data.session?.status || "INVITED",
                assessment_valid_from: data.session?.valid_from || app.assessment_valid_from,
                assessment_expires_at: data.session?.expires_at || app.assessment_expires_at,
                assessment_access_code: data.session?.access_code || app.assessment_access_code,
              }
            : app
        )
      );
      showSuccessToast(data.message || "Validasi magic link berhasil diperbarui.");
      setResetLinkModal((prev) => ({ ...prev, isOpen: false, isSubmitting: false }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengatur ulang validasi magic link.";
      showErrorToast(msg);
      setResetLinkModal((prev) => ({ ...prev, isSubmitting: false }));
    }
  };

  // --- VIEW SCORE DETAILS ---
  const handleViewScores = async (applicationStatusId: string, applicantName: string) => {
    setScoreModal({
      isOpen: true,
      applicantName,
      details: [],
      isLoading: true,
    });
    try {
      const res = await fetch(`/api/job-assessments/scores/${applicationStatusId}`);
      if (!res.ok) throw new Error("Gagal mengambil rincian skor kecocokan.");
      const data = await res.json();
      setScoreModal((prev) => ({ ...prev, details: data, isLoading: false }));
    } catch (err: unknown) {
      setScoreModal((prev) => ({ ...prev, isLoading: false }));
      showErrorToast("Gagal memuat rincian skor kecocokan.");
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="animate-spin text-primary mx-auto mb-3" size={36} />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Memuat Berkas Lowongan &amp; Antrean Pelamar...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !job) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={32} />
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {error || "Lowongan Pekerjaan Tidak Ditemukan"}
        </h1>
        <p className="text-xs text-slate-500 mt-1 mb-6">
          Pastikan ID lowongan benar atau hubungi administrator Human Capital untuk wewenang akses unit.
        </p>
        <Link
          href="/admin/lowongan"
          className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-primary-dark transition-all"
        >
          <ChevronLeft size={16} />
          <span>Kembali ke Direktori Lowongan</span>
        </Link>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="p-8 font-sans min-h-screen space-y-6 max-w-full mx-auto">
      {/* Tombol Navigasi Kembali */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/lowongan"
          className="inline-flex items-center gap-1.5 text-slate-500 hover:text-primary font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer group"
        >
          <ChevronLeft
            size={16}
            className="group-hover:-translate-x-1 transition-transform"
          />
          <span>Kembali ke Manajemen Lowongan</span>
        </Link>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setIsQrModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all active:scale-[0.98] shadow-xs min-h-[38px]"
          >
            <QrCode size={15} />
            <span>QR Code Lowongan</span>
          </button>

          {!canManageLowongan && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
              <Building2 size={12} /> Mode Penilai / Evaluator Unit
            </span>
          )}
        </div>
      </div>

      {/* Layer 1: Hero Banner Informasi Lowongan */}
      <div className="detail-hero bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 relative overflow-hidden space-y-5">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 pb-5 border-b border-slate-100">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-md border ${
                  job.category === "Medis"
                    ? "bg-blue-50 text-blue-800 border-blue-200"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                }`}
              >
                {job.category}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 text-[10px] font-semibold rounded-full ${
                  job.status === "Published"
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    : job.status === "Draft"
                    ? "bg-amber-100 text-amber-800 border border-amber-200"
                    : "bg-slate-100 text-slate-600 border border-slate-200"
                }`}
              >
                {job.status}
              </span>
              {(job.unit_name || job.requester_name) && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50/80 text-primary border border-blue-200/60 font-semibold text-xs">
                  <Building2 size={13} />
                  <span>{job.unit_name || "Unit Terkait"}</span>
                  {job.requester_name && <span className="text-slate-400">&bull; {job.requester_name}</span>}
                </span>
              )}
            </div>

            <h1 className="text-3xl font-bold text-primary-dark tracking-tight">
              {job.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <Calendar size={14} className="text-primary" />
                Diposting:{" "}
                <strong className="font-mono tabular-nums text-slate-700">
                  {formatDateIndonesia(job.posted_date)}
                </strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Clock size={14} className="text-primary" />
                Batas Akhir:{" "}
                <strong className="font-mono tabular-nums text-slate-700">
                  {job.closing_date ? formatDateIndonesia(job.closing_date) : "Tanpa Batas"}
                </strong>
              </span>
            </div>
          </div>

          {/* Quick Counter Box */}
          <div className="w-full lg:w-auto bg-gradient-to-br from-primary-dark to-primary text-white p-5 rounded-2xl flex items-center justify-between lg:justify-center gap-6 shadow-xs shrink-0">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                Total Berkas Masuk
              </p>
              <p className="text-3xl font-black font-mono tabular-nums mt-0.5">
                {applicants.length}{" "}
                <span className="text-xs font-semibold text-blue-200 font-sans">Kandidat</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-white font-bold">
              <Users size={22} />
            </div>
          </div>
        </div>

        {/* 2-Kolom Deskripsi & Kualifikasi */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 detail-desc-card pt-1">
          {/* Deskripsi */}
          <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
            <h3 className="text-xs font-bold text-primary-dark uppercase tracking-wider flex items-center gap-2">
              <div className="w-1.5 h-4 bg-primary rounded-full"></div>
              <span>Deskripsi Tugas &amp; Tanggung Jawab</span>
            </h3>
            <div className="space-y-1.5 text-xs text-slate-600 leading-relaxed font-medium">
              {Array.isArray(job.deskripsi_job) && job.deskripsi_job.length > 0 ? (
                job.deskripsi_job.map((desc, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-primary font-bold mt-0.5">•</span>
                    <span>{desc}</span>
                  </div>
                ))
              ) : (
                <p className="italic text-slate-400">Deskripsi pekerjaan umum operasional rumah sakit.</p>
              )}
            </div>
          </div>

          {/* Kualifikasi */}
          <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
            <h3 className="text-xs font-bold text-primary-dark uppercase tracking-wider flex items-center gap-2">
              <div className="w-1.5 h-4 bg-emerald-600 rounded-full"></div>
              <span>Kualifikasi &amp; Persyaratan Formasi</span>
            </h3>
            <div className="space-y-1.5 text-xs text-slate-600 leading-relaxed font-medium">
              {Array.isArray(job.kualifikasi_job) && job.kualifikasi_job.length > 0 ? (
                job.kualifikasi_job.map((qual, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-emerald-600 font-bold mt-0.5">•</span>
                    <span>{qual}</span>
                  </div>
                ))
              ) : (
                <p className="italic text-slate-400">Kualifikasi sesuai standar kompetensi posisi.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Layer 2: KPI Ribbon Pelamar (Horizontal 4-Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="detail-kpi-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Pelamar
            </p>
            <p className="text-xl font-black text-slate-800 font-mono tabular-nums mt-0.5">
              {stats.total}{" "}
              <span className="text-xs font-semibold text-slate-400 font-sans">Berkas</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0173b6] flex items-center justify-center font-bold">
            <Users size={20} />
          </div>
        </div>

        <div className="detail-kpi-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
              Menunggu Seleksi
            </p>
            <p className="text-xl font-black text-amber-600 font-mono tabular-nums mt-0.5">
              {stats.pending}{" "}
              <span className="text-xs font-semibold text-slate-400 font-sans">Pending</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Clock size={20} />
          </div>
        </div>

        <div className="detail-kpi-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
              Tahap Assessment
            </p>
            <p className="text-xl font-black text-indigo-700 font-mono tabular-nums mt-0.5">
              {stats.assessment}{" "}
              <span className="text-xs font-semibold text-slate-400 font-sans">Kandidat</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <ClipboardList size={20} />
          </div>
        </div>

        <div className="detail-kpi-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              Lolos / Diterima
            </p>
            <p className="text-xl font-black text-emerald-600 font-mono tabular-nums mt-0.5">
              {stats.accepted}{" "}
              <span className="text-xs font-semibold text-slate-400 font-sans">Lolos</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 size={20} />
          </div>
        </div>
      </div>

      {/* Layer 3: Navigasi Segmented Control (DaisyUI Tab Box) */}
      <div className="detail-tab-container flex items-center gap-2 border-b border-slate-200/80 pb-3">
        <button
          onClick={() => setActiveTab("detail")}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === "detail"
              ? "bg-primary text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80"
          }`}
        >
          <Users size={15} />
          <span>Antrean Berkas &amp; Seleksi Pelamar</span>
          <span
            className={`font-mono tabular-nums text-[10px] px-2 py-0.5 rounded-full ${
              activeTab === "detail" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {applicants.length}
          </span>
        </button>

        {canManageLowongan && (
          <button
            onClick={() => setActiveTab("assessment")}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "assessment"
                ? "bg-primary text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80"
            }`}
          >
            <FileSpreadsheet size={15} />
            <span>Konfigurasi Ujian &amp; Bundel Essay</span>
          </button>
        )}
      </div>

      {/* ======================================================== */}
      {/* KONTEN TAB 1: DAFTAR PELAMAR */}
      {/* ======================================================== */}
      {activeTab === "detail" || !canManageLowongan ? (
        <div className="space-y-5">
          {/* Pipeline Stage Buttons (Dengan Jumlah Pelamar per Tahap) */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Tahapan Seleksi Pelamar
              </span>
              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-dark transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Reset Filter</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActivePipelineStage("ALL")}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all active:scale-[0.98] cursor-pointer min-h-[38px] ${
                  activePipelineStage === "ALL"
                    ? "bg-[#05445e] text-white border-[#05445e] shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <span>Semua</span>
                <span
                  className={`font-mono tabular-nums text-[11px] font-black px-2 py-0.5 rounded-full ${
                    activePipelineStage === "ALL"
                      ? "bg-white/25 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {stageCounts.ALL ?? 0}
                </span>
              </button>

              {availableStages.map((stage) => {
                const isActive = activePipelineStage === stage.value;
                const count = stageCounts[stage.value] ?? 0;
                return (
                  <button
                    key={stage.value}
                    type="button"
                    onClick={() => setActivePipelineStage(stage.value)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all active:scale-[0.98] cursor-pointer min-h-[38px] ${
                      isActive
                        ? stage.activeButtonClass
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>{stage.shortLabel}</span>
                    <span
                      className={`font-mono tabular-nums text-[11px] font-black px-2 py-0.5 rounded-full ${
                        isActive
                          ? stage.countBadgeActiveClass
                          : stage.countBadgeIdleClass
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-center pt-3 border-t border-slate-100">
              {/* Input Cari */}
              <div className="relative lg:col-span-2">
                <input
                  type="text"
                  placeholder="Cari nama kandidat, email, atau no wa..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-[38px] pl-9 pr-8 bg-slate-50/80 border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Filter Evaluasi Essay */}
              <div>
                <SearchableSelect
                  options={ESSAY_FILTER_OPTIONS}
                  value={essayFilter}
                  onChange={(val) => setEssayFilter(val as FormOption | null)}
                  placeholder="Semua Status Essay"
                />
              </div>

              {/* Tombol Aksi Massal (Blast Psikotest / Blast Interview Awal) */}
              {canManageLowongan && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedCandidates.length === 0) {
                        showErrorToast("Centang minimal 1 kandidat untuk blast undangan.");
                        return;
                      }
                      if (selectedBlastKind === "MIXED") {
                        showErrorToast(
                          "Pilih kandidat dari tahap yang sama (semua Verifikasi Berkas atau semua Selesai Test)."
                        );
                        return;
                      }
                      if (selectedBlastKind === "INTERVIEW_AWAL") {
                        handleOpenBulkInterviewModal(selectedCandidates);
                        return;
                      }
                      setInviteModal({
                        isOpen: true,
                        type: "bulk",
                        scheduledDate: new Date().toISOString().split("T")[0],
                      });
                    }}
                    disabled={selectedCandidates.length === 0 || isBulkInviting}
                    className={`w-full inline-flex items-center justify-center gap-2 disabled:opacity-50 text-white font-bold py-2 px-3 rounded-xl shadow-xs transition-all text-xs uppercase tracking-wider min-h-[38px] cursor-pointer ${
                      selectedBlastKind === "INTERVIEW_AWAL"
                        ? "bg-[#0173b6] hover:bg-[#05445e]"
                        : selectedBlastKind === "MIXED"
                        ? "bg-amber-500 hover:bg-amber-600"
                        : "bg-emerald-600 hover:bg-emerald-700"
                    }`}
                  >
                    {isBulkInviting ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : selectedBlastKind === "INTERVIEW_AWAL" ? (
                      <Video size={14} />
                    ) : (
                      <Send size={14} />
                    )}
                    <span>
                      {selectedBlastKind === "INTERVIEW_AWAL"
                        ? `Blast Interview (${selectedCandidates.length})`
                        : selectedBlastKind === "PSIKOTEST"
                        ? `Blast Psikotest (${selectedCandidates.length})`
                        : selectedBlastKind === "MIXED"
                        ? `Campuran Tahap (${selectedCandidates.length})`
                        : "Blast Undangan (0)"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Baris Judul Tabel */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-primary-dark">
              Daftar Antrean Berkas Kandidat
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Total <strong className="font-mono tabular-nums text-slate-800">{filteredApplicants.length}</strong> pelamar
            </span>
          </div>

          {/* Tabel Data Eksekutif */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-xs bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="text-xs text-white uppercase bg-primary-dark font-semibold">
                  <tr>
                    {canManageLowongan && (
                      <th scope="col" className="px-4 py-3.5 w-12 text-center text-white">
                        <button
                          type="button"
                          onClick={toggleSelectAll}
                          className="text-white/80 hover:text-white transition-colors cursor-pointer"
                          title="Pilih semua kandidat yang siap di-blast pada tampilan ini"
                        >
                          {selectableCandidates.length > 0 &&
                          selectableCandidates.every((a) => selectedCandidates.includes(a.id)) ? (
                            <CheckSquare size={16} />
                          ) : (
                            <Square size={16} />
                          )}
                        </button>
                      </th>
                    )}
                    <th scope="col" className="px-6 py-3.5 text-white">Nama Pelamar</th>
                    <th scope="col" className="px-6 py-3.5 text-white">Kontak (Email / WA)</th>
                    <th scope="col" className="px-6 py-3.5 text-white">Tanggal Melamar</th>
                    <th scope="col" className="px-6 py-3.5 text-white">Status Pipeline</th>
                    <th scope="col" className="px-6 py-3.5 text-white">Evaluasi Essay</th>
                    <th scope="col" className="px-6 py-3.5 text-center text-white">Kecocokan</th>
                    <th scope="col" className="px-6 py-3.5 text-center text-white">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentApplicants.length > 0 ? (
                    currentApplicants.map((applicant) => {
                      const canSelectForBlast =
                        isBlastPsikotestEligible(applicant) ||
                        isBlastInterviewEligible(applicant);
                      const isSelected = selectedCandidates.includes(applicant.id);

                      return (
                        <tr
                          key={applicant.application_status_id || applicant.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isSelected ? "bg-blue-50/40" : ""
                          }`}
                        >
                          {/* Checkbox */}
                          {canManageLowongan && (
                            <td className="px-4 py-4 text-center">
                              {canSelectForBlast ? (
                                <button
                                  type="button"
                                  onClick={() => toggleSelect(applicant.id)}
                                  className="text-slate-400 hover:text-primary transition-colors cursor-pointer"
                                  title={
                                    isBlastInterviewEligible(applicant)
                                      ? "Pilih untuk Blast Undangan Interview Awal"
                                      : "Pilih untuk Blast Undangan Psikotest"
                                  }
                                >
                                  {isSelected ? (
                                    <CheckSquare size={16} className="text-primary" />
                                  ) : (
                                    <Square size={16} />
                                  )}
                                </button>
                              ) : (
                                <span className="text-slate-300 font-bold">-</span>
                              )}
                            </td>
                          )}

                          {/* Nama & Avatar */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary font-bold text-xs border border-blue-200/60 flex items-center justify-center shrink-0 shadow-xs">
                                {getInitials(applicant.nama)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 text-sm">{applicant.nama}</p>
                                <p className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                                  ID: {applicant.id.substring(0, 8)}...
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Kontak */}
                          <td className="px-6 py-4">
                            <p className="font-medium text-slate-800">{applicant.email}</p>
                            <a
                              href={`https://wa.me/${applicant.no_whatsapp?.replace(/[^0-9]/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:underline mt-0.5 font-mono tabular-nums"
                            >
                              <Phone size={11} />
                              <span>{applicant.no_whatsapp}</span>
                            </a>
                          </td>

                          {/* Tanggal Melamar */}
                          <td className="px-6 py-4">
                            <span className="font-mono tabular-nums text-xs font-semibold text-slate-700">
                              {formatDateIndonesia(applicant.created_at)}
                            </span>
                          </td>

                          {/* Status Pipeline */}
                          <td className="px-6 py-4">
                            {(() => {
                              const normalized = normalizePipelineStatus(applicant.status);
                              const stageCfg = getPipelineStageConfig(normalized);
                              const sess = (applicant.assessment_session_status || "").toUpperCase();
                              const isSessionDone =
                                sess === "COMPLETED" ||
                                (applicant.status || "").toUpperCase() === "COMPLETED";

                              return (
                                <div className="flex flex-col items-start gap-1">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full ${stageCfg.badgeClass}`}
                                  >
                                    {stageCfg.label}
                                  </span>
                                  {normalized === PIPELINE_STATUS.PSIKOTEST && (
                                    isSessionDone ? (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                                        <CheckCircle2 size={11} /> Selesai Test
                                      </span>
                                    ) : sess === "EXPIRED" ? (
                                      <span className="text-[10px] font-bold text-rose-600">
                                        Link Kedaluwarsa
                                      </span>
                                    ) : sess === "ONGOING" ? (
                                      <span className="text-[10px] font-bold text-sky-700">
                                        Sedang Mengerjakan
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold text-amber-700">
                                        Belum Mengerjakan Test
                                      </span>
                                    )
                                  )}
                                  {normalized === PIPELINE_STATUS.TIDAK_MELANJUTKAN &&
                                    applicant.alasan_tidak_melanjutkan && (
                                      <span
                                        className="text-[10px] font-medium text-slate-500 max-w-[190px] truncate"
                                        title={applicant.alasan_tidak_melanjutkan}
                                      >
                                        Alasan: {applicant.alasan_tidak_melanjutkan}
                                      </span>
                                    )}
                                </div>
                              );
                            })()}
                          </td>

                          {/* Evaluasi Essay (2 Layer: Koor & SPV) & PG */}
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {applicant.essay_submitted ||
                              applicant.essay_koor_decision ||
                              applicant.essay_spv_decision ? (
                                <div className="inline-flex items-center gap-1">
                                  {/* Ikon 1: Koordinator */}
                                  {(() => {
                                    const dec = applicant.essay_koor_decision;
                                    const scoreText =
                                      applicant.essay_koor_score !== null &&
                                      applicant.essay_koor_score !== undefined
                                        ? ` • Nilai: ${Math.round(Number(applicant.essay_koor_score))}`
                                        : "";
                                    const tip =
                                      dec === "LOLOS"
                                        ? `Koordinator: Lolos${scoreText}${applicant.essay_koor_reviewed_by_name ? ` (${applicant.essay_koor_reviewed_by_name})` : ""}`
                                        : dec === "TIDAK_LOLOS"
                                        ? `Koordinator: Tidak Lolos${scoreText}${applicant.essay_koor_reviewed_by_name ? ` (${applicant.essay_koor_reviewed_by_name})` : ""}`
                                        : "Koordinator: Belum Menilai (Klik untuk menilai)";

                                    return (
                                      <button
                                        type="button"
                                        onClick={() => handleViewAssessment(applicant.id, "essay")}
                                        title={tip}
                                        className={`inline-flex items-center justify-center min-w-[46px] px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                                          dec === "LOLOS"
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                            : dec === "TIDAK_LOLOS"
                                            ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                            : "bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200 hover:text-slate-600"
                                        }`}
                                      >
                                        Koor
                                      </button>
                                    );
                                  })()}

                                  {/* Ikon 2: Supervisor (SPV) */}
                                  {(() => {
                                    const dec = applicant.essay_spv_decision;
                                    const scoreText =
                                      applicant.essay_spv_score !== null &&
                                      applicant.essay_spv_score !== undefined
                                        ? ` • Nilai: ${Math.round(Number(applicant.essay_spv_score))}`
                                        : "";
                                    const tip =
                                      dec === "LOLOS"
                                        ? `Supervisor (SPV): Lolos${scoreText}${applicant.essay_spv_reviewed_by_name ? ` (${applicant.essay_spv_reviewed_by_name})` : ""}`
                                        : dec === "TIDAK_LOLOS"
                                        ? `Supervisor (SPV): Tidak Lolos${scoreText}${applicant.essay_spv_reviewed_by_name ? ` (${applicant.essay_spv_reviewed_by_name})` : ""}`
                                        : "Supervisor (SPV): Belum Menilai (Klik untuk menilai)";

                                    return (
                                      <button
                                        type="button"
                                        onClick={() => handleViewAssessment(applicant.id, "essay")}
                                        title={tip}
                                        className={`inline-flex items-center justify-center min-w-[46px] px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                                          dec === "LOLOS"
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                            : dec === "TIDAK_LOLOS"
                                            ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                            : "bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200 hover:text-slate-600"
                                        }`}
                                      >
                                        SPV
                                      </button>
                                    );
                                  })()}
                                </div>
                              ) : applicant.essay_required ? (
                                <span className="text-[11px] font-medium text-slate-400">
                                  Menunggu Jawaban
                                </span>
                              ) : applicant.pg_score === null || applicant.pg_score === undefined ? (
                                <span className="text-slate-300 font-bold">-</span>
                              ) : null}

                              {applicant.pg_score !== null && applicant.pg_score !== undefined && (
                                <button
                                  type="button"
                                  onClick={() => handleViewAssessment(applicant.id, "pg")}
                                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono tabular-nums bg-sky-50 text-[#0173b6] border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
                                  title="Klik untuk melihat rincian hasil Tes Pilihan Ganda"
                                >
                                  PG: {Math.round(Number(applicant.pg_score))}
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Kecocokan Skor */}
                          <td className="px-6 py-4 text-center">
                            {applicant.suitability_match !== null &&
                            applicant.suitability_match !== undefined ? (
                              <div
                                onClick={() =>
                                  applicant.application_status_id &&
                                  handleViewScores(applicant.application_status_id, applicant.nama)
                                }
                                className="inline-flex flex-col items-center gap-1 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                                title="Klik untuk melihat rincian skor"
                              >
                                <div className="w-16 bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className={`h-full ${
                                      Number(applicant.suitability_match) >= 80
                                        ? "bg-emerald-500"
                                        : Number(applicant.suitability_match) >= 50
                                        ? "bg-amber-500"
                                        : "bg-rose-500"
                                    }`}
                                    style={{
                                      width: `${Math.round(Number(applicant.suitability_match))}%`,
                                    }}
                                  ></div>
                                </div>
                                <span
                                  className={`font-mono tabular-nums text-xs font-bold ${
                                    Number(applicant.suitability_match) >= 80
                                      ? "text-emerald-700"
                                      : Number(applicant.suitability_match) >= 50
                                      ? "text-amber-700"
                                      : "text-rose-700"
                                  }`}
                                >
                                  {Math.round(Number(applicant.suitability_match))}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-300 font-bold">-</span>
                            )}
                          </td>

                          {/* Aksi Cepat Seragam (Maks. 3 ikon netral: Lihat, Ubah Tahap, Titik Tiga) */}
                          <td className="px-6 py-4 text-center">
                            {(() => {
                              const hasAssessmentReport =
                                applicant.status?.toUpperCase() === "ASSESSMENT" ||
                                applicant.status?.toUpperCase() === "COMPLETED" ||
                                applicant.status?.toUpperCase() === "ACCEPTED" ||
                                applicant.status?.toUpperCase() === "REJECTED" ||
                                applicant.essay_submitted ||
                                Boolean(applicant.assessment_session_status);
                              const canResetLink =
                                canManageLowongan &&
                                Boolean(applicant.assessment_session_status) &&
                                (applicant.assessment_session_status || "").toUpperCase() !==
                                  "COMPLETED" &&
                                !["ACCEPTED", "REJECTED", "COMPLETED"].includes(
                                  (applicant.status || "").toUpperCase()
                                );
                              const normalizedStage = normalizePipelineStatus(applicant.status);
                              const canReject =
                                canManageLowongan &&
                                normalizedStage !== PIPELINE_STATUS.DITOLAK &&
                                normalizedStage !== PIPELINE_STATUS.ONBOARDING &&
                                normalizedStage !== PIPELINE_STATUS.TIDAK_MELANJUTKAN;
                              const hasOverflowActions =
                                hasAssessmentReport || canResetLink || canReject;

                              return (
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleViewCandidate(applicant.id)}
                                    className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                    title="Lihat Profil & Dokumen Lamaran"
                                  >
                                    <Eye size={16} />
                                  </button>

                                  {canManageLowongan && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenStageModal(applicant)}
                                      className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                      title="Ubah Tahap / Pindahkan Sesi Pelamar"
                                    >
                                      <ArrowRightLeft size={16} />
                                    </button>
                                  )}

                                  {hasOverflowActions && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        if (openActionMenu?.applicantId === applicant.id) {
                                          setOpenActionMenu(null);
                                          return;
                                        }
                                        const rect = e.currentTarget.getBoundingClientRect();
                                        const spaceBelow = window.innerHeight - rect.bottom;
                                        const top =
                                          spaceBelow < 180 ? rect.top - 8 : rect.bottom + 6;
                                        setOpenActionMenu({
                                          applicantId: applicant.id,
                                          top: spaceBelow < 180 ? Math.max(12, top - 140) : top,
                                          right: window.innerWidth - rect.right,
                                        });
                                      }}
                                      className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                      title="Aksi lainnya"
                                    >
                                      <MoreVertical size={16} />
                                    </button>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={canManageLowongan ? 8 : 7} className="px-6 py-14 text-center text-slate-400">
                        <Users size={32} className="mx-auto mb-2 opacity-50" />
                        <p className="text-sm font-semibold">Tidak ada data pelamar yang sesuai</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {hasActiveFilters
                            ? "Coba sesuaikan kata kunci pencarian atau reset filter."
                            : "Belum ada berkas pelamar yang mendaftar pada lowongan ini."}
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Terintegrasi */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      ) : (
        /* KONTEN TAB 2: KONFIGURASI ASSESSMENT & ESSAY */
        <div className="space-y-6">
          <AssessmentSelector jobOpeningId={slug} jobId={job.job_id} />
          <EssayBundleSelector jobOpeningId={slug} />
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: PROFIL KANDIDAT LENGKAP */}
      {/* ======================================================== */}
      <CandidateProfileModal
        isOpen={!!selectedCandidateId}
        isLoading={isLoadingDetail}
        candidateDetail={candidateDetail}
        onClose={() => setSelectedCandidateId(null)}
      />

      {/* ======================================================== */}
      {/* MODAL 2: LAPORAN HASIL ASSESSMENT PSIKOMETRI & ESSAY */}
      {/* ======================================================== */}
      <StandardModal
        isOpen={!!selectedAssessmentId}
        onClose={() => setSelectedAssessmentId(null)}
        title="Laporan Psikometri & Evaluasi Essay Kandidat"
        subtitle="Analisis psikologi kerja: MBTI, DISC, PAPI Kostick, CFIT, dan Uji Essay"
        size="5xl"
      >
        {isLoadingDetail ? (
          <div className="p-16 text-center">
            <Loader2 className="animate-spin text-primary mx-auto mb-3" size={32} />
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Menghitung Hasil Evaluasi Psikometri...
            </p>
          </div>
        ) : candidateDetail && candidateDetail.assessment_results ? (
          <div className="space-y-6">
            {/* Header Sesi */}
            <div className="bg-slate-50/90 p-4 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{candidateDetail.nama}</h3>
                <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                  Token: {candidateDetail.assessment_results.session?.token || "-"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full ${
                    candidateDetail.assessment_results.session?.status === "COMPLETED"
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      : "bg-blue-100 text-blue-800 border border-blue-200"
                  }`}
                >
                  {candidateDetail.assessment_results.session?.status || "IN_PROGRESS"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    printAssessmentReport({
                      candidate: candidateDetail,
                      job,
                      printedBy: getStoredAdminUser()?.name,
                    })
                  }
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-bold py-2 px-4 rounded-xl shadow-xs transition-all active:scale-[0.98] text-xs uppercase tracking-wider cursor-pointer"
                  title="Cetak laporan resmi A4 dengan Kop RSU Avisena"
                >
                  <Printer size={15} />
                  <span>Cetak Laporan (A4 / PDF)</span>
                </button>
              </div>
            </div>

            {/* Navigasi Cepat Modul Laporan (Psikometri / PG / Essay) */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
              <button
                type="button"
                onClick={() => setAssessmentModalTab("all")}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  assessmentModalTab === "all"
                    ? "bg-primary text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Semua Modul
              </button>
              {(candidateDetail.assessment_results.pg_required ||
                candidateDetail.assessment_results.pg) && (
                <button
                  type="button"
                  onClick={() => setAssessmentModalTab("pg")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    assessmentModalTab === "pg"
                      ? "bg-primary text-white shadow-xs"
                      : "bg-sky-50 text-[#0173b6] border border-sky-200 hover:bg-sky-100"
                  }`}
                >
                  <span>Tes Pilihan Ganda (PG)</span>
                  {candidateDetail.assessment_results.pg && (
                    <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-white/80 text-[#0173b6] text-[10px]">
                      {Math.round(Number(candidateDetail.assessment_results.pg.score ?? 0))}
                    </span>
                  )}
                </button>
              )}
              {(candidateDetail.assessment_results.essay_required ||
                candidateDetail.assessment_results.essay) && (
                <button
                  type="button"
                  onClick={() => setAssessmentModalTab("essay")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    assessmentModalTab === "essay"
                      ? "bg-primary text-white shadow-xs"
                      : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  <span>Penilaian Tes Essay</span>
                  {candidateDetail.assessment_results.essay?.review_decision ? (
                    <span className="px-1.5 py-0.5 rounded bg-white/80 text-emerald-700 text-[10px]">
                      {candidateDetail.assessment_results.essay.review_decision === "LOLOS"
                        ? "Lolos"
                        : "Tidak Lolos"}
                    </span>
                  ) : candidateDetail.assessment_results.essay ? (
                    <span className="px-1.5 py-0.5 rounded bg-white/80 text-amber-700 text-[10px]">
                      Perlu Review
                    </span>
                  ) : null}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {assessmentModalTab === "all" && (
              <>
              {/* MBTI Card */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-2">
                  <h4 className="text-xs font-bold text-primary-dark uppercase tracking-wider flex items-center gap-2">
                    <Sparkles size={15} className="text-primary" />
                    <span>MBTI Personality Type</span>
                  </h4>
                  <div className="flex items-center gap-2">
                    {candidateDetail.assessment_results.mbti && (
                      <span className="font-mono tabular-nums font-black text-lg text-primary">
                        {candidateDetail.assessment_results.mbti.final_result}
                      </span>
                    )}
                    {canManageLowongan && candidateDetail.assessment_results.mbti && (
                      <button
                        type="button"
                        disabled={resettingTestType === "mbti"}
                        onClick={() => handleResetTestResult("mbti", "MBTI")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                        title="Hapus hasil MBTI & buka ulang magic link"
                      >
                        {resettingTestType === "mbti" ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Trash2 size={12} />
                        )}
                        <span>Reset</span>
                      </button>
                    )}
                  </div>
                </div>

                {candidateDetail.assessment_results.mbti ? (() => {
                  const mbti = candidateDetail.assessment_results.mbti;
                  const scoreE = Number(mbti.score_e || 0);
                  const scoreI = Number(mbti.score_i || 0);
                  const scoreS = Number(mbti.score_s || 0);
                  const scoreN = Number(mbti.score_n || 0);
                  const scoreT = Number(mbti.score_t || 0);
                  const scoreF = Number(mbti.score_f || 0);
                  const scoreJ = Number(mbti.score_j || 0);
                  const scoreP = Number(mbti.score_p || 0);

                  const totalEI = scoreE + scoreI || 1;
                  const totalSN = scoreS + scoreN || 1;
                  const totalTF = scoreT + scoreF || 1;
                  const totalJP = scoreJ + scoreP || 1;

                  const ePct = Math.round((scoreE / totalEI) * 100);
                  const iPct = 100 - ePct;
                  const sPct = Math.round((scoreS / totalSN) * 100);
                  const nPct = 100 - sPct;
                  const tPct = Math.round((scoreT / totalTF) * 100);
                  const fPct = 100 - tPct;
                  const jPct = Math.round((scoreJ / totalJP) * 100);
                  const pPct = 100 - jPct;

                  const profile = getMBTIProfileDetail(mbti.final_result);

                  return (
                    <div className="space-y-3 text-xs">
                      {/* E vs I */}
                      <div>
                        <div className="flex justify-between items-center text-[11px] mb-1 font-semibold">
                          <span className={scoreE >= scoreI ? "text-primary font-bold" : "text-slate-400"}>
                            E ({ePct}%)
                          </span>
                          <span className={scoreI > scoreE ? "text-primary font-bold" : "text-slate-400"}>
                            ({iPct}%) I
                          </span>
                        </div>
                        <progress className="progress progress-primary w-full h-1.5" value={ePct} max="100"></progress>
                      </div>

                      {/* S vs N */}
                      <div>
                        <div className="flex justify-between items-center text-[11px] mb-1 font-semibold">
                          <span className={scoreS >= scoreN ? "text-emerald-700 font-bold" : "text-slate-400"}>
                            S ({sPct}%)
                          </span>
                          <span className={scoreN > scoreS ? "text-emerald-700 font-bold" : "text-slate-400"}>
                            ({nPct}%) N
                          </span>
                        </div>
                        <progress className="progress progress-success w-full h-1.5" value={sPct} max="100"></progress>
                      </div>

                      {/* T vs F */}
                      <div>
                        <div className="flex justify-between items-center text-[11px] mb-1 font-semibold">
                          <span className={scoreT >= scoreF ? "text-amber-700 font-bold" : "text-slate-400"}>
                            T ({tPct}%)
                          </span>
                          <span className={scoreF > scoreT ? "text-amber-700 font-bold" : "text-slate-400"}>
                            ({fPct}%) F
                          </span>
                        </div>
                        <progress className="progress progress-warning w-full h-1.5" value={tPct} max="100"></progress>
                      </div>

                      {/* J vs P */}
                      <div>
                        <div className="flex justify-between items-center text-[11px] mb-1 font-semibold">
                          <span className={scoreJ >= scoreP ? "text-indigo-700 font-bold" : "text-slate-400"}>
                            J ({jPct}%)
                          </span>
                          <span className={scoreP > scoreJ ? "text-indigo-700 font-bold" : "text-slate-400"}>
                            ({pPct}%) P
                          </span>
                        </div>
                        <progress className="progress progress-info w-full h-1.5" value={jPct} max="100"></progress>
                      </div>

                      {profile && (
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 mt-3 space-y-1">
                          <p className="font-bold text-primary-dark text-xs">{profile.julukan}</p>
                          <p className="text-[11px] text-slate-600 leading-relaxed">{profile.ciri_ciri_umum}</p>
                        </div>
                      )}
                    </div>
                  );
                })() : (
                  <p className="text-xs italic text-slate-400 py-3">Belum menyelesaikan ujian MBTI.</p>
                )}
              </div>

              {/* DISC Card */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-2">
                  <h4 className="text-xs font-bold text-primary-dark uppercase tracking-wider flex items-center gap-2">
                    <Zap size={15} className="text-amber-500" />
                    <span>DISC Profile Pattern</span>
                  </h4>
                  {canManageLowongan && candidateDetail.assessment_results.disc && (
                    <button
                      type="button"
                      disabled={resettingTestType === "disc"}
                      onClick={() => handleResetTestResult("disc", "DISC")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                      title="Hapus hasil DISC & buka ulang magic link"
                    >
                      {resettingTestType === "disc" ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Trash2 size={12} />
                      )}
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                {candidateDetail.assessment_results.disc ? (() => {
                  const disc = candidateDetail.assessment_results.disc;
                  const diffD = Number(disc.diff_d || 0);
                  const diffI = Number(disc.diff_i || 0);
                  const diffS = Number(disc.diff_s || 0);
                  const diffC = Number(disc.diff_c || 0);

                  const diffMap: Record<string, number> = { D: diffD, I: diffI, S: diffS, C: diffC };
                  const dims: Array<"D" | "I" | "S" | "C"> = ["D", "I", "S", "C"];
                  const positive = dims.filter((d) => diffMap[d] >= 0).sort((a, b) => diffMap[b] - diffMap[a]).join("");
                  const negative = dims.filter((d) => diffMap[d] < 0).sort((a, b) => diffMap[b] - diffMap[a]).join("");
                  const pattern = `${positive}/${negative}`;
                  const profile = getDISCProfileDetail({ positive, negative, pattern });

                  return (
                    <div className="space-y-3 text-xs">
                      <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Pola DISC</p>
                          <p className="font-mono tabular-nums text-lg font-black text-amber-900 mt-0.5">{pattern}</p>
                        </div>
                        {profile?.karakter_utama && (
                          <span className="font-bold text-xs bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-amber-800">
                            {profile.karakter_utama}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                          <p className="text-[10px] font-bold text-slate-400">D</p>
                          <p className="font-bold text-slate-800">{diffD}</p>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                          <p className="text-[10px] font-bold text-slate-400">I</p>
                          <p className="font-bold text-slate-800">{diffI}</p>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                          <p className="text-[10px] font-bold text-slate-400">S</p>
                          <p className="font-bold text-slate-800">{diffS}</p>
                        </div>
                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                          <p className="text-[10px] font-bold text-slate-400">C</p>
                          <p className="font-bold text-slate-800">{diffC}</p>
                        </div>
                      </div>

                      {profile?.deskripsi && (
                        <p className="text-[11px] text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          {profile.deskripsi}
                        </p>
                      )}
                    </div>
                  );
                })() : (
                  <p className="text-xs italic text-slate-400 py-3">Belum menyelesaikan ujian DISC.</p>
                )}
              </div>

              {/* PAPI Card (Full Width) */}
              <div className="col-span-1 md:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 gap-2">
                  <h4 className="text-xs font-bold text-primary-dark uppercase tracking-wider flex items-center gap-2">
                    <ClipboardList size={15} className="text-emerald-600" />
                    <span>PAPI Kostick (Roles &amp; Needs Profile)</span>
                  </h4>
                  {canManageLowongan && candidateDetail.assessment_results.papi && (
                    <button
                      type="button"
                      disabled={resettingTestType === "papi"}
                      onClick={() => handleResetTestResult("papi", "PAPI Kostick")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                      title="Hapus hasil PAPI Kostick & buka ulang magic link"
                    >
                      {resettingTestType === "papi" ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Trash2 size={12} />
                      )}
                      <span>Reset</span>
                    </button>
                  )}
                </div>
                {candidateDetail.assessment_results.papi ? (
                  <PAPIResultView scores={candidateDetail.assessment_results.papi} />
                ) : (
                  <p className="text-xs italic text-slate-400 py-3">Belum menyelesaikan ujian PAPI Kostick.</p>
                )}
              </div>

              {/* CFIT Card (Full Width) */}
              <div className="col-span-1 md:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 gap-2">
                  <h4 className="text-xs font-bold text-primary-dark uppercase tracking-wider flex items-center gap-2">
                    <Brain size={15} className="text-purple-600" />
                    <span>Culture Fair Intelligence Test (CFIT Skala 3)</span>
                  </h4>
                  <div className="flex items-center gap-2">
                    {candidateDetail.assessment_results.cfit && (
                      <span className="font-mono tabular-nums text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                        IQ: {candidateDetail.assessment_results.cfit.iq_score} &bull; {candidateDetail.assessment_results.cfit.category}
                      </span>
                    )}
                    {canManageLowongan && candidateDetail.assessment_results.cfit && (
                      <button
                        type="button"
                        disabled={resettingTestType === "cfit"}
                        onClick={() => handleResetTestResult("cfit", "CFIT")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                        title="Hapus hasil CFIT & buka ulang magic link"
                      >
                        {resettingTestType === "cfit" ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Trash2 size={12} />
                        )}
                        <span>Reset</span>
                      </button>
                    )}
                  </div>
                </div>
                {candidateDetail.assessment_results.cfit ? (
                  <CFITResultView result={candidateDetail.assessment_results.cfit} />
                ) : (
                  <p className="text-xs italic text-slate-400 py-3">Belum menyelesaikan ujian CFIT.</p>
                )}
              </div>
              </>
              )}

              {/* Hasil Tes Pilihan Ganda (PG) Eksklusif (Full Width) */}
              {(assessmentModalTab === "all" || assessmentModalTab === "pg") &&
                (candidateDetail.assessment_results.pg_required ||
                  candidateDetail.assessment_results.pg) && (
                <div className="col-span-1 md:col-span-2">
                  <PgResultPanel
                    pgResult={(candidateDetail.assessment_results.pg as PgResultRecord | null) ?? null}
                    pgRequired={Boolean(candidateDetail.assessment_results.pg_required)}
                    pgPackageTitle={candidateDetail.assessment_results.pg_package_title ?? null}
                  />
                </div>
              )}

              {/* Evaluasi Essay Panel (Full Width) */}
              {(assessmentModalTab === "all" || assessmentModalTab === "essay") && (
              <div className="col-span-1 md:col-span-2">
                <EssayReviewPanel
                  essayResult={(candidateDetail.assessment_results.essay as EssayResultRecord | null) ?? null}
                  essayRequired={Boolean(candidateDetail.assessment_results.essay_required)}
                  essayBundleName={candidateDetail.assessment_results.essay_bundle_name ?? null}
                  canManageLowongan={canManageLowongan}
                  onSaved={(updated: Partial<EssayResultRecord>) => {
                    setCandidateDetail((prev: any) =>
                      prev
                        ? {
                            ...prev,
                            assessment_results: {
                              ...prev.assessment_results,
                              essay: {
                                ...(prev.assessment_results?.essay ?? {}),
                                ...updated,
                              },
                            },
                          }
                        : prev
                    );
                    setApplicants((prev) =>
                      prev.map((app) =>
                        app.id === selectedAssessmentId
                          ? {
                              ...app,
                              essay_submitted: true,
                              essay_review_decision: updated.review_decision ?? app.essay_review_decision ?? null,
                              essay_reviewed_by_name: updated.reviewed_by_name ?? app.essay_reviewed_by_name ?? null,
                              essay_koor_score:
                                updated.koor_score !== undefined ? updated.koor_score : app.essay_koor_score,
                              essay_koor_decision:
                                updated.koor_decision !== undefined ? updated.koor_decision : app.essay_koor_decision,
                              essay_koor_reviewed_by_name:
                                updated.koor_reviewed_by_name !== undefined
                                  ? updated.koor_reviewed_by_name
                                  : app.essay_koor_reviewed_by_name,
                              essay_koor_reviewed_at:
                                updated.koor_reviewed_at !== undefined
                                  ? updated.koor_reviewed_at
                                  : app.essay_koor_reviewed_at,
                              essay_spv_score:
                                updated.spv_score !== undefined ? updated.spv_score : app.essay_spv_score,
                              essay_spv_decision:
                                updated.spv_decision !== undefined ? updated.spv_decision : app.essay_spv_decision,
                              essay_spv_reviewed_by_name:
                                updated.spv_reviewed_by_name !== undefined
                                  ? updated.spv_reviewed_by_name
                                  : app.essay_spv_reviewed_by_name,
                              essay_spv_reviewed_at:
                                updated.spv_reviewed_at !== undefined
                                  ? updated.spv_reviewed_at
                                  : app.essay_spv_reviewed_at,
                            }
                          : app
                      )
                    );
                  }}
                />
              </div>
              )}
            </div>

            {/* Footer Tutup & Cetak */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-slate-400 font-medium">
                Cetakan menggunakan tata letak dokumen A4 resmi RSU Avisena (terpisah dari tampilan modal).
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    printAssessmentReport({
                      candidate: candidateDetail,
                      job,
                      printedBy: getStoredAdminUser()?.name,
                    })
                  }
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-bold py-2.5 px-5 rounded-xl shadow-xs transition-all active:scale-[0.98] text-xs uppercase tracking-wider cursor-pointer"
                >
                  <Printer size={15} />
                  <span>Cetak Laporan (A4 / PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAssessmentId(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Tutup Laporan
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-10 text-center text-slate-400">
            <ClipboardList size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm font-semibold">Belum ada sesi tes psikometri untuk kandidat ini.</p>
          </div>
        )}
      </StandardModal>

      {/* ======================================================== */}
      {/* MODAL 3: DETAIL SKOR ASSESSMENT */}
      {/* ======================================================== */}
      <StandardModal
        isOpen={scoreModal.isOpen}
        onClose={() => setScoreModal((prev) => ({ ...prev, isOpen: false }))}
        title={`Rincian Skor Kecocokan - ${scoreModal.applicantName}`}
        subtitle="Analisis pembobotan per butir pertanyaan dan jawaban pelamar"
        size="lg"
      >
        <div className="space-y-4">
          {scoreModal.isLoading ? (
            <div className="p-10 text-center">
              <Loader2 className="animate-spin text-primary mx-auto mb-2" size={28} />
              <p className="text-xs font-semibold text-slate-500">Memuat rincian skor kecocokan...</p>
            </div>
          ) : scoreModal.details.length === 0 ? (
            <p className="text-xs text-slate-400 italic text-center py-6">
              Tidak ada data butir skor khusus untuk kandidat ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {scoreModal.details.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="flex-1 space-y-1">
                    <p className="font-semibold text-slate-800">{item.question}</p>
                    <p className="text-slate-500 font-medium">
                      Jawaban:{" "}
                      <span className="font-bold text-primary bg-blue-50 px-2 py-0.5 rounded border border-blue-200/60">
                        {item.answer_value}
                      </span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Skor</span>
                    <span
                      className={`font-mono tabular-nums text-base font-black ${
                        item.fuzzy_score >= 80
                          ? "text-emerald-600"
                          : item.fuzzy_score >= 50
                          ? "text-amber-600"
                          : "text-rose-600"
                      }`}
                    >
                      {Math.round(item.fuzzy_score)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="button"
              onClick={() => setScoreModal((prev) => ({ ...prev, isOpen: false }))}
              className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </StandardModal>

      {/* ======================================================== */}
      {/* MODAL 4: PENJADWALAN UNDANGAN TES PSIKOMETRI */}
      {/* ======================================================== */}
      <StandardModal
        isOpen={inviteModal.isOpen}
        onClose={() => setInviteModal((prev) => ({ ...prev, isOpen: false }))}
        title={inviteModal.type === "single" ? "Jadwalkan & Kirim Undangan Ujian" : "Kirim Undangan Ujian Massal"}
        subtitle="Undangan tes psikometri beserta Token & Kode Akses akan dikirimkan otomatis"
        size="md"
      >
        <div className="space-y-5">
          <p className="text-xs text-slate-600 font-medium leading-relaxed">
            {inviteModal.type === "single"
              ? "Tentukan tanggal aktif ujian psikometri untuk kandidat terpilih. Kode akses hanya berlaku pada tanggal tersebut."
              : `Tentukan tanggal aktif ujian psikometri untuk ${selectedCandidates.length} kandidat terpilih.`}
          </p>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Tanggal Pelaksanaan Ujian <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={inviteModal.scheduledDate}
                onChange={(e) => setInviteModal({ ...inviteModal, scheduledDate: e.target.value })}
                className="w-full h-[40px] pl-9 pr-3 bg-slate-50/80 border border-slate-200/90 rounded-xl text-xs font-semibold font-mono tabular-nums text-slate-800 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                required
              />
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setInviteModal((prev) => ({ ...prev, isOpen: false }))}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!inviteModal.scheduledDate) {
                  showErrorToast("Tanggal ujian psikometri wajib ditentukan");
                  return;
                }
                const schedDate = inviteModal.scheduledDate;
                setInviteModal((prev) => ({ ...prev, isOpen: false }));

                if (inviteModal.type === "single" && inviteModal.candidateId) {
                  const applicant = applicants.find((a) => a.id === inviteModal.candidateId);
                  if (applicant) processInvite(applicant, schedDate);
                } else if (inviteModal.type === "bulk") {
                  setIsBulkInviting(true);
                  let successCount = 0;
                  for (const candidateId of selectedCandidates) {
                    const applicant = applicants.find((a) => a.id === candidateId);
                    if (applicant) {
                      const success = await processInvite(applicant, schedDate, true);
                      if (success) successCount++;
                    }
                  }
                  setIsBulkInviting(false);
                  setSelectedCandidates([]);
                  showSuccessToast(
                    `Berhasil mengirim ${successCount} dari ${selectedCandidates.length} undangan tes!`
                  );
                }
              }}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-bold py-2.5 px-6 rounded-xl shadow-xs transition-all active:scale-[0.98] text-xs uppercase tracking-wider cursor-pointer"
            >
              <Send size={15} />
              <span>Kirim Undangan Sekarang</span>
            </button>
          </div>
        </div>
      </StandardModal>

      <StandardModal
        isOpen={resetLinkModal.isOpen}
        onClose={() =>
          !resetLinkModal.isSubmitting &&
          setResetLinkModal((prev) => ({ ...prev, isOpen: false }))
        }
        title="Setting Ulang Validasi Magic Link Ujian"
        subtitle="Perbarui tanggal berlaku link ujian apabila kandidat melewati jadwal tes sebelumnya"
        size="md"
      >
        {resetLinkModal.applicant && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800 text-sm">
                  {resetLinkModal.applicant.nama}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    (resetLinkModal.applicant.assessment_session_status || "").toUpperCase() ===
                    "EXPIRED"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-indigo-50 text-indigo-700 border-indigo-200"
                  }`}
                >
                  {resetLinkModal.applicant.assessment_session_status || "INVITED"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-600">
                <div>
                  <span className="text-slate-400 block">Jadwal Sebelumnya</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-800">
                    {formatDateIndonesia(resetLinkModal.applicant.assessment_expires_at)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Kode Akses Saat Ini</span>
                  <span className="font-mono tabular-nums font-bold text-[#0173b6]">
                    {resetLinkModal.applicant.assessment_access_code || "-"}
                  </span>
                </div>
              </div>
              {resetLinkModal.applicant.assessment_token && (
                <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-slate-500 truncate">
                    /assessment/{resetLinkModal.applicant.assessment_token}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/assessment/${resetLinkModal.applicant?.assessment_token}`;
                      navigator.clipboard?.writeText(url);
                      showSuccessToast("Tautan ujian disalin ke clipboard.");
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    <Copy size={12} /> Salin Link
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Tanggal Pelaksanaan Baru <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={resetLinkModal.scheduledDate}
                  onChange={(e) =>
                    setResetLinkModal((prev) => ({
                      ...prev,
                      scheduledDate: e.target.value,
                    }))
                  }
                  className="w-full h-[42px] pl-9 pr-3 bg-slate-50/80 border border-slate-200/90 rounded-xl text-xs font-semibold font-mono tabular-nums text-slate-800 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetLinkModal.regenerateCode}
                  onChange={(e) =>
                    setResetLinkModal((prev) => ({
                      ...prev,
                      regenerateCode: e.target.checked,
                    }))
                  }
                  className="checkbox checkbox-sm checkbox-primary rounded"
                />
                <span>Buat Kode Akses (OTP 6 Digit) baru</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetLinkModal.resendEmail}
                  onChange={(e) =>
                    setResetLinkModal((prev) => ({
                      ...prev,
                      resendEmail: e.target.checked,
                    }))
                  }
                  className="checkbox checkbox-sm checkbox-primary rounded"
                />
                <span>Kirim ulang email pembaruan jadwal ke kandidat</span>
              </label>
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={resetLinkModal.isSubmitting}
                onClick={() =>
                  setResetLinkModal((prev) => ({ ...prev, isOpen: false }))
                }
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={resetLinkModal.isSubmitting}
                onClick={handleSubmitResetLink}
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-bold py-2.5 px-5 min-h-[44px] rounded-xl shadow-xs transition-all active:scale-[0.98] text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {resetLinkModal.isSubmitting ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <CalendarClock size={15} />
                )}
                <span>Aktifkan Ulang Validasi</span>
              </button>
            </div>
          </div>
        )}
      </StandardModal>

      <StandardModal
        isOpen={stageModal.isOpen}
        onClose={() =>
          !stageModal.isSaving &&
          setStageModal((prev) => ({ ...prev, isOpen: false, bulkCandidateIds: [] }))
        }
        title={
          stageModal.bulkCandidateIds.length > 0
            ? `Blast Undangan Interview Awal (${stageModal.bulkCandidateIds.length} Pelamar)`
            : "Ubah Tahap Seleksi Pelamar"
        }
        subtitle={
          stageModal.bulkCandidateIds.length > 0
            ? "Pilih metode wawancara, jadwal, dan tautan Google Meet untuk dikirim ke seluruh pelamar terpilih"
            : "Pindahkan pelamar ke tahapan rekrutmen berikutnya atau tandai hasil akhir"
        }
        size={
          stageModal.nextStatus === PIPELINE_STATUS.INTERVIEW_AWAL ||
          stageModal.nextStatus === PIPELINE_STATUS.TEST_PRAKTEK ||
          stageModal.nextStatus === PIPELINE_STATUS.INTERVIEW_LANJUTAN ||
          stageModal.nextStatus === PIPELINE_STATUS.MCU ||
          stageModal.nextStatus === PIPELINE_STATUS.ONBOARDING
            ? "lg"
            : "md"
        }
      >
        {(stageModal.applicant || stageModal.bulkCandidateIds.length > 0) && (() => {
          const isBulk = stageModal.bulkCandidateIds.length > 0;
          const singleApplicant = stageModal.applicant;
          const isInterviewAwal =
            stageModal.nextStatus === PIPELINE_STATUS.INTERVIEW_AWAL;
          const isTestPraktek =
            stageModal.nextStatus === PIPELINE_STATUS.TEST_PRAKTEK;
          const isInterviewLanjutan =
            stageModal.nextStatus === PIPELINE_STATUS.INTERVIEW_LANJUTAN;
          const isMcu = stageModal.nextStatus === PIPELINE_STATUS.MCU;
          const isOnboarding =
            !isBulk && stageModal.nextStatus === PIPELINE_STATUS.ONBOARDING;
          const isOfflineOnlyStage = isTestPraktek || isMcu;
          const isInvitationStage =
            isInterviewAwal || isTestPraktek || isInterviewLanjutan || isMcu;
          const isPracticalRole = isPracticalTestPosition(job?.title);
          const isVerifikasiToPsikotest =
            !isBulk &&
            Boolean(singleApplicant) &&
            normalizePipelineStatus(singleApplicant!.status) ===
              PIPELINE_STATUS.VERIFIKASI_BERKAS &&
            stageModal.nextStatus === PIPELINE_STATUS.PSIKOTEST;
          const readiness = singleApplicant
            ? getApplicantInterviewReadiness(singleApplicant)
            : { hasCompletedTest: true, needsEssay: false, isEssayReady: true, isFullyReady: true };
          const isOnline =
            !isOfflineOnlyStage && stageModal.interviewMode === INTERVIEW_MODE.ONLINE;

          return (
            <div className="space-y-4">
              {!isBulk && singleApplicant ? (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {singleApplicant.nama}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {singleApplicant.email}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 text-[11px] font-semibold rounded-full shrink-0 ${
                      getPipelineStageConfig(singleApplicant.status).badgeClass
                    }`}
                  >
                    {getPipelineStageConfig(singleApplicant.status).label}
                  </span>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200/80 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      {stageModal.bulkCandidateIds.length} Pelamar Terpilih
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      {applicants
                        .filter((a) => stageModal.bulkCandidateIds.includes(a.id))
                        .map((a) => a.nama)
                        .join(", ")}
                    </p>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-semibold rounded-full shrink-0 bg-sky-100 text-sky-800 border border-sky-200">
                    Interview Awal
                  </span>
                </div>
              )}

              {!isBulk && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Pilih Tahap / Status Baru
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {availableStages.map((stage) => {
                      const isSelected = stageModal.nextStatus === stage.value;
                      return (
                        <button
                          key={stage.value}
                          type="button"
                          onClick={() =>
                            setStageModal((prev) => ({
                              ...prev,
                              nextStatus: stage.value,
                            }))
                          }
                          className={`px-3.5 py-2.5 min-h-[42px] rounded-xl border text-left text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? stage.activeButtonClass
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <span>{stage.label}</span>
                          {isSelected && <Check size={14} strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isVerifikasiToPsikotest && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Send size={15} className="text-emerald-700" />
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                        Undangan Email Test Psikotest
                      </h4>
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 select-none">
                      <input
                        type="checkbox"
                        checked={stageModal.sendPsikotestEmail}
                        onChange={(e) =>
                          setStageModal((prev) => ({
                            ...prev,
                            sendPsikotestEmail: e.target.checked,
                          }))
                        }
                        className="checkbox checkbox-xs checkbox-success rounded"
                      />
                      <span>Kirim link tes ke email</span>
                    </label>
                  </div>

                  {stageModal.sendPsikotestEmail && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Tanggal Aktif Ujian (Batas 23.59 WIB)
                      </label>
                      <div className="relative">
                        <Calendar
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="date"
                          value={stageModal.psikotestDate}
                          onChange={(e) =>
                            setStageModal((prev) => ({
                              ...prev,
                              psikotestDate: e.target.value,
                            }))
                          }
                          className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-800 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isInvitationStage && (
                <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mail size={15} className="text-[#0173b6]" />
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#05445e]">
                        {isMcu
                          ? `Pemanggilan MCU (${isPracticalRole ? "Perawat/Bidan" : "Non-Perawat"})`
                          : isTestPraktek
                          ? "Undangan Email Test Praktik"
                          : isInterviewLanjutan
                          ? `Konfirmasi Interview Lanjutan (${isPracticalRole ? "Perawat/Bidan" : "Non-Perawat"})`
                          : "Undangan Email Interview Awal"}
                      </h4>
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 select-none">
                      <input
                        type="checkbox"
                        checked={stageModal.sendInterviewEmail}
                        onChange={(e) =>
                          setStageModal((prev) => ({
                            ...prev,
                            sendInterviewEmail: e.target.checked,
                          }))
                        }
                        className="checkbox checkbox-xs checkbox-info rounded"
                      />
                      <span>Kirim email konfirmasi</span>
                    </label>
                  </div>

                  {!isBulk && isInterviewAwal && !readiness.isFullyReady && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-800">
                      <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                      <p className="leading-relaxed">
                        {!readiness.hasCompletedTest && !readiness.isEssayReady
                          ? "Pelamar belum menyelesaikan seluruh tes dan evaluasi essay belum dinilai."
                          : !readiness.hasCompletedTest
                          ? "Pelamar belum berstatus selesai pada sesi tes psikotest."
                          : "Pelamar memiliki tes essay yang belum dinilai oleh Koor/SPV."}
                      </p>
                    </div>
                  )}

                  {!isOfflineOnlyStage && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Metode Pelaksanaan
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setStageModal((prev) => ({
                              ...prev,
                              interviewMode: INTERVIEW_MODE.OFFLINE,
                            }))
                          }
                          className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            !isOnline
                              ? "bg-[#0173b6] text-white border-[#0173b6] shadow-xs"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <MapPin size={15} />
                          <span>Offline (RSU Avisena)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setStageModal((prev) => ({
                              ...prev,
                              interviewMode: INTERVIEW_MODE.ONLINE,
                            }))
                          }
                          className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            isOnline
                              ? "bg-[#0173b6] text-white border-[#0173b6] shadow-xs"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <Video size={15} />
                          <span>Online (Google Meet)</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Hari / Tanggal
                      </label>
                      <div className="relative">
                        <Calendar
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="date"
                          value={stageModal.interviewDate}
                          onChange={(e) =>
                            setStageModal((prev) => ({
                              ...prev,
                              interviewDate: e.target.value,
                            }))
                          }
                          className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-800 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#0173b6]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Waktu Mulai (WIB)
                      </label>
                      <div className="relative">
                        <Clock
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="time"
                          value={stageModal.interviewTime}
                          onChange={(e) =>
                            setStageModal((prev) => ({
                              ...prev,
                              interviewTime: e.target.value,
                            }))
                          }
                          className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-800 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#0173b6]"
                        />
                      </div>
                    </div>
                  </div>

                  {isOnline && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Link Google Meet <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Link2
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="url"
                          placeholder="https://meet.google.com/xxx-xxxx-xxx"
                          value={stageModal.interviewLink}
                          onChange={(e) =>
                            setStageModal((prev) => ({
                              ...prev,
                              interviewLink: e.target.value,
                            }))
                          }
                          className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#0173b6]"
                        />
                      </div>
                    </div>
                  )}

                  {stageModal.sendInterviewEmail && (
                    <div className="rounded-xl bg-white border border-slate-200/80 p-3 text-[11px] text-slate-600 space-y-1">
                      <p className="font-bold text-slate-800">
                        Ringkasan Email:{" "}
                        {isMcu
                          ? "Pemanggilan MCU Rekrutment RSU Avisena Cimahi"
                          : isTestPraktek
                          ? "Pemanggilan Test Praktik Perawat di RSU Avisena Cimahi"
                          : isInterviewLanjutan
                          ? isOnline
                            ? "Konfirmasi Interview Online Lanjutan Rekrutmen RSU Avisena Cimahi"
                            : isPracticalRole
                            ? "Konfirmasi Interview Lanjutan"
                            : "Konfirmasi Interview Lanjutan Rekrutmen RSU Avisena Cimahi"
                          : "Pemanggilan Interview Awal Rekrutmen RSU Avisena Cimahi"}
                      </p>
                      <p>
                        Kepada:{" "}
                        <span className="font-semibold text-slate-800">
                          {isBulk
                            ? `${stageModal.bulkCandidateIds.length} pelamar terpilih (nama menyesuaikan)`
                            : `sdr. ${singleApplicant?.nama || ""}`}
                        </span>{" "}
                        • Posisi:{" "}
                        <span className="font-semibold text-slate-800">{job?.title || "-"}</span>
                      </p>
                      <p className="font-mono tabular-nums">
                        {formatInterviewDateIndo(stageModal.interviewDate)} • Pukul{" "}
                        {formatInterviewTimeIndo(stageModal.interviewTime)} WIB - Selesai
                      </p>
                      <p className="text-slate-500">
                        {isMcu
                          ? "RSU Avisena Cimahi • Darah rutin, HBsAg, Thorax • Biaya Rp150.000,- • Konfirmasi Ya / Tidak disertakan"
                          : isTestPraktek
                          ? "Tempat: RSU Avisena Cimahi (lobby ruang kaca) • Pakaian: Seragam perawat putih-putih • Tombol Ya / Tidak disertakan"
                          : isOnline
                          ? "Email ke-1 berisi tombol Ya / Tidak. Link Google Meet dikirim otomatis pada email ke-2 setelah kandidat klik Ya, Bersedia."
                          : "Offline di RSU Avisena Cimahi • Pakaian: Bebas Sopan Rapi • Tombol Ya / Tidak disertakan"}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {isOnboarding && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mail size={15} className="text-emerald-700" />
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                        Email Pemanggilan Onboarding
                      </h4>
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 select-none">
                      <input
                        type="checkbox"
                        checked={stageModal.sendInterviewEmail}
                        onChange={(e) =>
                          setStageModal((prev) => ({
                            ...prev,
                            sendInterviewEmail: e.target.checked,
                          }))
                        }
                        className="checkbox checkbox-xs checkbox-success rounded"
                      />
                      <span>Kirim email onboarding</span>
                    </label>
                  </div>

                  {/* Pilihan Hasil MCU */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Status Hasil MCU
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setStageModal((prev) => ({
                            ...prev,
                            onboardingMcuResult: MCU_RESULT.NORMAL,
                          }))
                        }
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          stageModal.onboardingMcuResult === MCU_RESULT.NORMAL
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        MCU Normal (Lolos)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStageModal((prev) => ({
                            ...prev,
                            onboardingMcuResult: MCU_RESULT.TIDAK_NORMAL,
                          }))
                        }
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          stageModal.onboardingMcuResult === MCU_RESULT.TIDAK_NORMAL
                            ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        MCU Tidak Normal
                      </button>
                    </div>
                  </div>

                  {stageModal.onboardingMcuResult === MCU_RESULT.TIDAK_NORMAL ? (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        Pesan untuk Pelamar (MCU Tidak Normal){" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows={5}
                        value={stageModal.onboardingCustomMessage}
                        onChange={(e) =>
                          setStageModal((prev) => ({
                            ...prev,
                            onboardingCustomMessage: e.target.value,
                          }))
                        }
                        placeholder="Tuliskan informasi hasil MCU dan tindak lanjut yang ingin disampaikan kepada pelamar..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 leading-relaxed"
                      />
                      <p className="text-[11px] text-slate-500">
                        Isi pesan di atas akan langsung dikirim ke email pelamar dengan subject{" "}
                        <strong>Pemanggilan Onboarding Rekrutmen RSU Avisena Cimahi</strong>.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          Kategori Template Onboarding
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(
                            [
                              { key: ONBOARDING_CATEGORY.PERAWAT_BIDAN, label: "Perawat / Bidan" },
                              { key: ONBOARDING_CATEGORY.NAKES, label: "Nakes" },
                              { key: ONBOARDING_CATEGORY.NON_MEDIS, label: "Non-Medis" },
                              { key: ONBOARDING_CATEGORY.DOKTER, label: "Dokter" },
                            ] as const
                          ).map((item) => {
                            const selected = stageModal.onboardingCategory === item.key;
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() =>
                                  setStageModal((prev) => ({
                                    ...prev,
                                    onboardingCategory: item.key,
                                    interviewTime:
                                      item.key === ONBOARDING_CATEGORY.DOKTER
                                        ? "10:00"
                                        : "09:00",
                                  }))
                                }
                                className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                                  selected
                                    ? "bg-[#0173b6] text-white border-[#0173b6] shadow-xs"
                                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                                }`}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            Hari / Tanggal Onboarding
                          </label>
                          <div className="relative">
                            <Calendar
                              size={15}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            />
                            <input
                              type="date"
                              value={stageModal.interviewDate}
                              onChange={(e) =>
                                setStageModal((prev) => ({
                                  ...prev,
                                  interviewDate: e.target.value,
                                }))
                              }
                              className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-800 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            Waktu Kedatangan (WIB)
                          </label>
                          <div className="relative">
                            <Clock
                              size={15}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            />
                            <input
                              type="time"
                              value={stageModal.interviewTime}
                              onChange={(e) =>
                                setStageModal((prev) => ({
                                  ...prev,
                                  interviewTime: e.target.value,
                                }))
                              }
                              className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-800 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                            />
                          </div>
                        </div>
                      </div>

                      {stageModal.sendInterviewEmail && (
                        <div className="rounded-xl bg-white border border-slate-200/80 p-3 text-[11px] text-slate-600 space-y-1">
                          <p className="font-bold text-slate-800">
                            Ringkasan Email: Pemanggilan Onboarding Rekrutmen RSU Avisena Cimahi
                          </p>
                          <p>
                            Kepada:{" "}
                            <span className="font-semibold text-slate-800">
                              {singleApplicant?.nama || ""}
                            </span>{" "}
                            • Posisi:{" "}
                            <span className="font-semibold text-slate-800">
                              {job?.title || "-"}
                            </span>
                          </p>
                          <p className="font-mono tabular-nums">
                            {formatInterviewDateIndo(stageModal.interviewDate)} • Pukul{" "}
                            {formatInterviewTimeIndo(stageModal.interviewTime)} WIB (Lobby)
                          </p>
                          <p className="text-slate-500">
                            {stageModal.onboardingCategory === ONBOARDING_CATEGORY.PERAWAT_BIDAN
                              ? "Putih-putih perawat/bidan • Bawa 1 materai (Surat Keterangan Tempat Praktik)"
                              : stageModal.onboardingCategory === ONBOARDING_CATEGORY.NAKES
                              ? "Kemeja putih, celana/rok hitam, hijab hitam • Bawa 1 materai"
                              : stageModal.onboardingCategory === ONBOARDING_CATEGORY.DOKTER
                              ? "Pakaian Scrub • Tanda Tangan Perjanjian Kerja Sama"
                              : "Kemeja putih, celana/rok hitam, hijab hitam • Tanda Tangan Kontrak Kerja"}
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={stageModal.isSaving}
                  onClick={() =>
                    setStageModal((prev) => ({ ...prev, isOpen: false, bulkCandidateIds: [] }))
                  }
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={stageModal.isSaving}
                  onClick={handleSaveStageChange}
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-bold py-2.5 px-5 min-h-[44px] rounded-xl shadow-xs transition-all active:scale-[0.98] text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {stageModal.isSaving ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : ((isInvitationStage || isOnboarding) && stageModal.sendInterviewEmail) ||
                    (isVerifikasiToPsikotest && stageModal.sendPsikotestEmail) ? (
                    <Send size={15} />
                  ) : (
                    <Check size={15} />
                  )}
                  <span>
                    {isBulk
                      ? stageModal.sendInterviewEmail
                        ? `Kirim Blast (${stageModal.bulkCandidateIds.length})`
                        : `Pindahkan (${stageModal.bulkCandidateIds.length})`
                      : ((isInvitationStage || isOnboarding) && stageModal.sendInterviewEmail) ||
                        (isVerifikasiToPsikotest && stageModal.sendPsikotestEmail)
                      ? "Simpan & Kirim Email"
                      : "Simpan Status"}
                  </span>
                </button>
              </div>
            </div>
          );
        })()}
      </StandardModal>

      {/* Dropdown Aksi Baris Tabel (Fixed position agar tidak terpotong overflow) */}
      {openActionMenu && (() => {
        const activeApplicant = applicants.find(
          (a) => a.id === openActionMenu.applicantId
        );
        if (!activeApplicant) return null;

        const hasAssessmentReport =
          activeApplicant.status?.toUpperCase() === "ASSESSMENT" ||
          activeApplicant.status?.toUpperCase() === "COMPLETED" ||
          activeApplicant.status?.toUpperCase() === "ACCEPTED" ||
          activeApplicant.status?.toUpperCase() === "REJECTED" ||
          activeApplicant.essay_submitted ||
          Boolean(activeApplicant.assessment_session_status);
        const canResetLink =
          canManageLowongan &&
          Boolean(activeApplicant.assessment_session_status) &&
          (activeApplicant.assessment_session_status || "").toUpperCase() !== "COMPLETED" &&
          !["ACCEPTED", "REJECTED", "COMPLETED"].includes(
            (activeApplicant.status || "").toUpperCase()
          );
        const normalizedStage = normalizePipelineStatus(activeApplicant.status);
        const canReject =
          canManageLowongan &&
          normalizedStage !== PIPELINE_STATUS.DITOLAK &&
          normalizedStage !== PIPELINE_STATUS.ONBOARDING &&
          normalizedStage !== PIPELINE_STATUS.TIDAK_MELANJUTKAN;

        return (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpenActionMenu(null)}
            />
            <div
              style={{ top: openActionMenu.top, right: openActionMenu.right }}
              className="fixed z-50 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl"
            >
              {hasAssessmentReport && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenActionMenu(null);
                    handleViewAssessment(activeApplicant.id, "all");
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <ClipboardList size={15} className="text-slate-500" />
                  <span>Laporan Psikometri & Essay</span>
                </button>
              )}

              {canResetLink && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenActionMenu(null);
                    handleOpenResetLinkModal(activeApplicant);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <CalendarClock size={15} className="text-slate-500" />
                  <span>Setting Ulang Magic Link</span>
                </button>
              )}

              {canReject && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenActionMenu(null);
                    handleRejectCandidate(activeApplicant.id);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <XCircle size={15} />
                  <span>Tolak Kandidat</span>
                </button>
              )}
            </div>
          </>
        );
      })()}

      <JobQrModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        job={
          job
            ? {
                id: job.id,
                title: job.title,
                category: job.category,
                unit: job.unit_name,
                status: job.status,
              }
            : null
        }
      />
    </div>
  );
}
