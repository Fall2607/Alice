"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  XCircle,
} from "lucide-react";
import type {
  GradedPgAnswer,
  PgSectionScore,
} from "@/app/data/tests/medicalPgData";

export interface PgResultRecord {
  readonly id: string;
  readonly assessment_id: string;
  readonly package_key: string;
  readonly package_title: string;
  readonly total_questions: number;
  readonly correct_count: number;
  readonly score: number | string;
  readonly section_scores: readonly PgSectionScore[];
  readonly answers: readonly GradedPgAnswer[];
  readonly time_spent_seconds?: number | null;
  readonly started_at?: string | null;
  readonly submitted_at?: string | null;
}

interface PgResultPanelProps {
  readonly pgResult: PgResultRecord | null;
  readonly pgRequired: boolean;
  readonly pgPackageTitle: string | null;
}

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return "-";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}d`;
}

export default function PgResultPanel({
  pgResult,
  pgRequired,
  pgPackageTitle,
}: PgResultPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!pgRequired && !pgResult) {
    return null;
  }

  if (!pgResult) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-sky-50 text-[#0173b6] rounded-xl border border-sky-100 shrink-0">
            <ClipboardCheck size={20} />
          </div>
          <div>
            <h4 className="text-sm font-black uppercase tracking-tight text-slate-800">
              {pgPackageTitle || "Tes Kompetensi Pilihan Ganda"}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Pelamar belum mengerjakan tes pilihan ganda klinis.
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold self-start sm:self-center">
          Menunggu Pengerjaan
        </span>
      </div>
    );
  }

  const numericScore = Number(pgResult.score ?? 0);
  const sectionScores = Array.isArray(pgResult.section_scores)
    ? pgResult.section_scores
    : [];
  const answersList = Array.isArray(pgResult.answers) ? pgResult.answers : [];

  const scoreTone =
    numericScore >= 75
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : numericScore >= 60
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-rose-50 text-rose-700 border-rose-200";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header & Ringkasan Nilai */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-sky-50 text-[#0173b6] rounded-xl border border-sky-100 shrink-0">
            <ClipboardCheck size={20} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-black uppercase tracking-tight text-slate-800">
                {pgResult.package_title}
              </h4>
              <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#0173b6] text-[10px] font-bold uppercase">
                Auto-Scored
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Clock size={13} className="text-slate-400" />
                Durasi: {formatDuration(pgResult.time_spent_seconds)}
              </span>
              <span className="font-mono tabular-nums">
                Benar:{" "}
                <strong className="text-slate-800">
                  {pgResult.correct_count}/{pgResult.total_questions}
                </strong>{" "}
                soal
              </span>
            </div>
          </div>
        </div>

        <div
          className={`px-4 py-2.5 rounded-xl border flex items-center gap-3 shrink-0 ${scoreTone}`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider">
            Skor Akhir
          </span>
          <span className="font-mono tabular-nums text-xl font-black">
            {numericScore.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Breakdown Per Bagian */}
      {sectionScores.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sectionScores.map((sec) => (
            <div
              key={sec.section}
              className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Bagian {sec.section}
                </p>
                <p className="font-mono tabular-nums text-sm font-extrabold text-slate-800 mt-0.5">
                  {sec.correct}/{sec.total} benar
                </p>
              </div>
              <span className="font-mono tabular-nums text-sm font-black text-[#0173b6]">
                {Number(sec.percentage).toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Toggle Detail Jawaban */}
      {answersList.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-2 transition-all active:scale-[0.98]"
          >
            {isExpanded ? (
              <>
                <ChevronUp size={15} />
                Sembunyikan Rincian Jawaban ({answersList.length} Soal)
              </>
            ) : (
              <>
                <ChevronDown size={15} />
                Lihat Rincian Jawaban ({answersList.length} Soal)
              </>
            )}
          </button>

          {isExpanded && (
            <div className="mt-4 max-h-96 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {answersList.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-4 bg-white flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-xs font-bold text-slate-500">
                        #{idx + 1}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                        {item.section}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                      {item.pertanyaan}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                      <span
                        className={
                          item.isCorrect
                            ? "text-emerald-700 font-bold"
                            : "text-rose-600 font-bold"
                        }
                      >
                        Jawaban Pelamar:{" "}
                        {item.selectedKey
                          ? `${item.selectedKey}. ${item.selectedText ?? ""}`
                          : "Tidak dijawab"}
                      </span>
                      {!item.isCorrect && (
                        <span className="text-emerald-700 font-semibold">
                          Kunci: {item.correctKey}. {item.correctText}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 pt-0.5">
                    {item.isCorrect ? (
                      <CheckCircle2 size={18} className="text-emerald-500" />
                    ) : (
                      <XCircle size={18} className="text-rose-500" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
