"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Loader2,
  Save,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { getAuthHeaders } from "@/app/lib/adminFetch";

export interface EssayAnswerSnapshot {
  readonly question_id: string;
  readonly urutan: number;
  readonly pertanyaan: string;
  readonly panduan_penilaian?: string | null;
  readonly answer: string;
}

export interface EssayResultRecord {
  readonly id: string;
  readonly assessment_id: string;
  readonly answers: readonly EssayAnswerSnapshot[];
  readonly time_spent_seconds: number;
  readonly submitted_at: string;
  readonly review_decision: "LOLOS" | "TIDAK_LOLOS" | null;
  readonly review_notes: string | null;
  readonly question_notes: Record<string, string> | null;
  readonly reviewed_by_name: string | null;
  readonly reviewed_at: string | null;
  // Layer 1: Koordinator
  readonly koor_score?: number | string | null;
  readonly koor_decision?: "LOLOS" | "TIDAK_LOLOS" | null;
  readonly koor_notes?: string | null;
  readonly koor_question_notes?: Record<string, string> | null;
  readonly koor_reviewed_by_name?: string | null;
  readonly koor_reviewed_at?: string | null;
  // Layer 2: Supervisor
  readonly spv_score?: number | string | null;
  readonly spv_decision?: "LOLOS" | "TIDAK_LOLOS" | null;
  readonly spv_notes?: string | null;
  readonly spv_question_notes?: Record<string, string> | null;
  readonly spv_reviewed_by_name?: string | null;
  readonly spv_reviewed_at?: string | null;
}

interface EssayReviewPanelProps {
  readonly essayResult: EssayResultRecord | null;
  readonly essayRequired: boolean;
  readonly essayBundleName?: string | null;
  readonly canManageLowongan: boolean;
  readonly onSaved: (updatedReview: Partial<EssayResultRecord>) => void;
}

type ReviewerLayer = "KOOR" | "SPV";

function detectClientLayer(): ReviewerLayer {
  if (typeof window === "undefined") return "KOOR";
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return "KOOR";
    const parsed = JSON.parse(raw) as { role?: string };
    const lower = (parsed.role || "").toLowerCase();
    if (
      lower.includes("supervisor") ||
      lower.includes("spv") ||
      lower.includes("direktur") ||
      lower.includes("wadir") ||
      lower.includes("manager") ||
      lower.includes("manajer") ||
      lower.includes("kabid")
    ) {
      return "SPV";
    }
  } catch {
    return "KOOR";
  }
  return "KOOR";
}

export default function EssayReviewPanel({
  essayResult,
  essayRequired,
  essayBundleName,
  canManageLowongan,
  onSaved,
}: EssayReviewPanelProps) {
  const defaultLayer = detectClientLayer();
  const [activeLayer, setActiveLayer] = useState<ReviewerLayer>(defaultLayer);

  const [scoreInput, setScoreInput] = useState<string>("");
  const [decision, setDecision] = useState<"LOLOS" | "TIDAK_LOLOS" | "">("");
  const [reviewNotes, setReviewNotes] = useState<string>("");
  const [questionNotes, setQuestionNotes] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setActiveLayer(detectClientLayer());
  }, [essayResult?.assessment_id]);

  useEffect(() => {
    if (!essayResult) return;
    if (activeLayer === "SPV") {
      setScoreInput(
        essayResult.spv_score !== null && essayResult.spv_score !== undefined
          ? String(essayResult.spv_score)
          : ""
      );
      setDecision(essayResult.spv_decision ?? "");
      setReviewNotes(essayResult.spv_notes ?? "");
      setQuestionNotes(essayResult.spv_question_notes ?? {});
    } else {
      setScoreInput(
        essayResult.koor_score !== null && essayResult.koor_score !== undefined
          ? String(essayResult.koor_score)
          : ""
      );
      setDecision(essayResult.koor_decision ?? "");
      setReviewNotes(essayResult.koor_notes ?? "");
      setQuestionNotes(essayResult.koor_question_notes ?? {});
    }
    setFeedback(null);
  }, [essayResult, activeLayer]);

  if (!essayRequired && !essayResult) {
    return null;
  }

  const canEditActiveLayer =
    canManageLowongan || activeLayer === defaultLayer;

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} menit ${secs} detik`;
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!essayResult || !canEditActiveLayer) return;

    const trimmedScore = scoreInput.trim();
    const numericScore = Number(trimmedScore);
    if (
      trimmedScore === "" ||
      !Number.isFinite(numericScore) ||
      numericScore < 0 ||
      numericScore > 100
    ) {
      setFeedback({
        type: "error",
        text: "Nilai angka wajib diisi antara 0 hingga 100.",
      });
      return;
    }

    if (!decision) {
      setFeedback({
        type: "error",
        text: "Pilih rekomendasi tes essay: Lolos atau Tidak Lolos.",
      });
      return;
    }

    if (!reviewNotes.trim()) {
      setFeedback({
        type: "error",
        text: "Mohon isi catatan hasil penilaian tes essay.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/assessment/essay/review", {
        method: "PUT",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          assessment_id: essayResult.assessment_id,
          reviewer_layer: activeLayer,
          score: numericScore,
          review_decision: decision,
          review_notes: reviewNotes.trim(),
          question_notes: questionNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan penilaian tes essay.");
      }

      setFeedback({
        type: "success",
        text:
          data.message ||
          `Penilaian tes essay layer ${
            activeLayer === "SPV" ? "Supervisor" : "Koordinator"
          } berhasil disimpan.`,
      });
      onSaved(data.review);
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Gagal menyimpan penilaian.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const renderLayerSummaryCard = (
    label: string,
    icon: React.ReactNode,
    score: number | string | null | undefined,
    layerDecision: "LOLOS" | "TIDAK_LOLOS" | null | undefined,
    notes: string | null | undefined,
    reviewerName: string | null | undefined,
    reviewedAt: string | null | undefined
  ) => {
    const isReviewed = Boolean(layerDecision);
    const isPass = layerDecision === "LOLOS";

    return (
      <div
        className={`p-4 rounded-xl border transition-all space-y-2 ${
          !isReviewed
            ? "bg-slate-50/70 border-slate-200"
            : isPass
            ? "bg-emerald-50/40 border-emerald-200"
            : "bg-rose-50/40 border-rose-200"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
            <span
              className={
                !isReviewed
                  ? "text-slate-400"
                  : isPass
                  ? "text-emerald-600"
                  : "text-rose-600"
              }
            >
              {icon}
            </span>
            <span>{label}</span>
          </div>
          {isReviewed ? (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                isPass
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              {isPass ? "Lolos" : "Tidak Lolos"}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-200/80 text-slate-500">
              Belum Dinilai
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-[10px] font-bold uppercase text-slate-400">
            Nilai:
          </span>
          <span className="text-lg font-black font-mono tabular-nums text-slate-900">
            {score !== null && score !== undefined ? Number(score).toFixed(0) : "-"}
          </span>
          {score !== null && score !== undefined && (
            <span className="text-[11px] font-semibold text-slate-400">/ 100</span>
          )}
        </div>

        {notes ? (
          <p className="text-xs text-slate-600 italic leading-relaxed line-clamp-3">
            &quot;{notes}&quot;
          </p>
        ) : (
          <p className="text-[11px] text-slate-400 italic">
            Belum ada catatan penilaian.
          </p>
        )}

        {reviewerName && reviewedAt && (
          <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
            Oleh <strong className="text-slate-600">{reviewerName}</strong> &bull;{" "}
            {new Date(reviewedAt).toLocaleString("id-ID", {
              dateStyle: "short",
              timeStyle: "short",
            })}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-50 text-primary rounded-xl border border-sky-100">
            <FileText size={20} />
          </div>
          <div>
            <h4 className="font-extrabold text-primary-dark text-sm uppercase tracking-wider">
              Tes Essay Kompetensi {essayBundleName ? `— ${essayBundleName}` : ""}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {essayResult
                ? `Dikirim pada ${new Date(essayResult.submitted_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })} • Durasi: ${formatDuration(essayResult.time_spent_seconds)}`
                : "Kandidat belum menyelesaikan modul tes essay."}
            </p>
          </div>
        </div>
      </div>

      {/* Ringkasan 2 Layer Penilaian (Koordinator & Supervisor) */}
      {essayResult && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {renderLayerSummaryCard(
            "Layer 1: Koordinator",
            <UserCheck size={15} />,
            essayResult.koor_score,
            essayResult.koor_decision,
            essayResult.koor_notes,
            essayResult.koor_reviewed_by_name,
            essayResult.koor_reviewed_at
          )}
          {renderLayerSummaryCard(
            "Layer 2: Supervisor (SPV)",
            <ShieldCheck size={15} />,
            essayResult.spv_score,
            essayResult.spv_decision,
            essayResult.spv_notes,
            essayResult.spv_reviewed_by_name,
            essayResult.spv_reviewed_at
          )}
        </div>
      )}

      {!essayResult ? (
        <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500 font-medium flex flex-col items-center gap-2">
          <Clock size={22} className="text-slate-300" />
          <span>Jawaban tes essay belum tersedia sampai kandidat mengirimkan modul essay.</span>
        </div>
      ) : (
        <>
          {/* Daftar Jawaban Kandidat */}
          <div className="space-y-4">
            {essayResult.answers.map((item, idx) => (
              <div
                key={item.question_id || idx}
                className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-primary text-white text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {item.urutan || idx + 1}
                  </span>
                  <p className="text-sm font-bold text-slate-800 leading-relaxed">
                    {item.pertanyaan}
                  </p>
                </div>

                {item.panduan_penilaian && (
                  <div className="ml-8 p-3 rounded-lg bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900">
                    <span className="font-extrabold uppercase tracking-wider block text-[10px] text-amber-700 mb-1">
                      Panduan Penilaian (Internal)
                    </span>
                    <p className="whitespace-pre-line leading-relaxed">{item.panduan_penilaian}</p>
                  </div>
                )}

                <div className="ml-8 p-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {item.answer ? (
                    item.answer
                  ) : (
                    <span className="italic text-slate-400">
                      (Kandidat tidak mengisi jawaban untuk soal ini)
                    </span>
                  )}
                </div>

                <div className="ml-8">
                  <input
                    type="text"
                    disabled={!canEditActiveLayer}
                    value={questionNotes[item.question_id] ?? ""}
                    onChange={(e) =>
                      setQuestionNotes((prev) => ({
                        ...prev,
                        [item.question_id]: e.target.value,
                      }))
                    }
                    placeholder={`Catatan singkat ${activeLayer === "SPV" ? "SPV" : "Koordinator"} untuk butir ini (opsional)...`}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-primary disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Form Penilaian 2 Layer */}
          <form
            onSubmit={handleSaveReview}
            className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setActiveLayer("KOOR")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeLayer === "KOOR"
                      ? "bg-[#0173b6] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <UserCheck size={14} />
                  <span>Nilai Koordinator</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLayer("SPV")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeLayer === "SPV"
                      ? "bg-[#0173b6] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ShieldCheck size={14} />
                  <span>Nilai Supervisor (SPV)</span>
                </button>
              </div>
            </div>

            {!canEditActiveLayer && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                <Info size={15} className="text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Anda sedang melihat tab <strong>{activeLayer === "SPV" ? "Supervisor" : "Koordinator"}</strong> dalam mode baca. Anda dapat mengisi penilaian pada tab sesuai peran Anda.
                </span>
              </div>
            )}

            {/* Textbox Terpisah: Nilai (Angka) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Nilai Angka (0–100) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="1"
                  disabled={!canEditActiveLayer}
                  value={scoreInput}
                  onChange={(e) => setScoreInput(e.target.value)}
                  placeholder="Contoh: 85"
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-base font-black font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-primary disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Rekomendasi Hasil Essay *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={!canEditActiveLayer}
                    onClick={() => setDecision("LOLOS")}
                    className={`p-3 rounded-xl border-2 text-left transition-all flex items-center gap-2.5 active:scale-[0.98] min-h-[48px] disabled:opacity-60 ${
                      decision === "LOLOS"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                    }`}
                  >
                    <CheckCircle2
                      size={18}
                      className={decision === "LOLOS" ? "text-emerald-600" : "text-slate-300"}
                    />
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      Lolos Essay
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!canEditActiveLayer}
                    onClick={() => setDecision("TIDAK_LOLOS")}
                    className={`p-3 rounded-xl border-2 text-left transition-all flex items-center gap-2.5 active:scale-[0.98] min-h-[48px] disabled:opacity-60 ${
                      decision === "TIDAK_LOLOS"
                        ? "border-rose-500 bg-rose-50 text-rose-800 shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-rose-300"
                    }`}
                  >
                    <XCircle
                      size={18}
                      className={decision === "TIDAK_LOLOS" ? "text-rose-600" : "text-slate-300"}
                    />
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      Tidak Lolos
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Textbox Terpisah: Catatan Hasil Penilaian */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Catatan Hasil Penilaian Tes Essay ({activeLayer === "SPV" ? "Supervisor" : "Koordinator"}) *
              </label>
              <textarea
                rows={3}
                disabled={!canEditActiveLayer}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Tuliskan ringkasan penilaian kompetensi, kelebihan, atau catatan pertimbangan untuk HC..."
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-primary disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                  feedback.type === "success"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                <AlertCircle size={14} />
                <span>{feedback.text}</span>
              </div>
            )}

            {canEditActiveLayer && (
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 disabled:opacity-50 active:scale-[0.98] transition-all min-h-[44px]"
                >
                  {isSaving ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}
                  <span>
                    Simpan Penilaian {activeLayer === "SPV" ? "SPV" : "Koordinator"}
                  </span>
                </button>
              </div>
            )}
          </form>
        </>
      )}
    </div>
  );
}
