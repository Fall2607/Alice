"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  Send,
} from "lucide-react";
import type {
  PgOptionKey,
  PublicPgQuestion,
} from "@/app/data/tests/medicalPgData";

interface PgTestProps {
  readonly title: string;
  readonly subtitle: string;
  readonly durationMinutes: number;
  readonly questions: readonly PublicPgQuestion[];
  readonly answers: Record<string, PgOptionKey>;
  readonly setAnswers: React.Dispatch<
    React.SetStateAction<Record<string, PgOptionKey>>
  >;
  readonly isSubmitting: boolean;
  readonly onSubmit: () => void;
}

const SECTION_BADGE_CLASS: Record<PublicPgQuestion["section"], string> = {
  IGD: "bg-rose-50 text-rose-700 border-rose-200",
  Anak: "bg-sky-50 text-[#0173b6] border-sky-200",
  Kebidanan: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function PgTestContent({
  title,
  subtitle,
  durationMinutes,
  questions,
  answers,
  setAnswers,
  isSubmitting,
  onSubmit,
}: PgTestProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id])).length,
    [questions, answers]
  );

  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const activeQuestion = questions[currentIndex] ?? null;

  const sections = useMemo(() => {
    const seen = new Set<PublicPgQuestion["section"]>();
    const list: PublicPgQuestion["section"][] = [];
    for (const q of questions) {
      if (!seen.has(q.section)) {
        seen.add(q.section);
        list.push(q.section);
      }
    }
    return list;
  }, [questions]);

  const handleSelectOption = (questionId: string, optionKey: PgOptionKey) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  if (!activeQuestion) {
    return (
      <div className="max-w-3xl mx-auto w-full bg-white p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
        Soal pilihan ganda tidak tersedia untuk sesi ini.
      </div>
    );
  }

  const selectedKey = answers[activeQuestion.id];

  return (
    <div className="max-w-4xl mx-auto w-full space-y-5 pb-12">
      {/* Header Status */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-2.5 bg-sky-50 text-[#0173b6] rounded-xl border border-sky-100 shrink-0">
            <ClipboardCheck size={22} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-slate-800 uppercase tracking-tight">
              {title}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {subtitle} — batas waktu{" "}
              <span className="font-mono tabular-nums font-bold text-slate-700">
                {durationMinutes}
              </span>{" "}
              menit.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Terjawab:
          </span>
          <span className="font-mono tabular-nums text-sm font-black text-[#0173b6]">
            {answeredCount}/{questions.length}
          </span>
        </div>
      </div>

      {/* Navigasi Nomor Soal */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Navigasi Soal
          </span>
          {sections.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {sections.map((sec) => {
                const firstIdx = questions.findIndex((q) => q.section === sec);
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => firstIdx >= 0 && setCurrentIndex(firstIdx)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all active:scale-[0.98] ${SECTION_BADGE_CLASS[sec]}`}
                  >
                    Bagian {sec}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-15 gap-1.5">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = Boolean(answers[q.id]);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`min-h-[36px] rounded-lg font-mono tabular-nums text-xs font-bold border transition-all active:scale-[0.97] ${
                  isCurrent
                    ? "bg-[#0173b6] text-white border-[#0173b6] ring-2 ring-blue-500/30"
                    : isAnswered
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Kartu Soal Aktif */}
      <div className="bg-white p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-lg bg-[#0173b6] text-white font-mono tabular-nums text-xs font-extrabold">
              Soal {currentIndex + 1} / {questions.length}
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${SECTION_BADGE_CLASS[activeQuestion.section]}`}
            >
              {activeQuestion.section}
            </span>
          </div>
          {selectedKey && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
              <CheckCircle2 size={15} />
              Terjawab ({selectedKey})
            </span>
          )}
        </div>

        <p className="text-sm sm:text-base font-bold text-slate-800 leading-relaxed whitespace-pre-line">
          {activeQuestion.pertanyaan}
        </p>

        <div className="space-y-2.5">
          {activeQuestion.options.map((option) => {
            const isSelected = selectedKey === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() =>
                  handleSelectOption(activeQuestion.id, option.key)
                }
                className={`w-full min-h-[48px] px-4 py-3 rounded-xl border text-left flex items-start gap-3 transition-all active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                  isSelected
                    ? "bg-sky-50/90 border-[#0173b6] text-slate-900 shadow-xs"
                    : "bg-slate-50/70 border-slate-200/90 text-slate-700 hover:bg-white hover:border-slate-300"
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg font-mono text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                    isSelected
                      ? "bg-[#0173b6] text-white"
                      : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  {option.key}
                </span>
                <span className="text-sm font-medium leading-relaxed pt-0.5">
                  {option.text}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tombol Navigasi Soal */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
          >
            <ChevronLeft size={16} />
            Sebelumnya
          </button>

          <button
            type="button"
            disabled={currentIndex >= questions.length - 1}
            onClick={() =>
              setCurrentIndex((prev) =>
                Math.min(questions.length - 1, prev + 1)
              )
            }
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
          >
            Berikutnya
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Footer Submit */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-2.5 text-xs text-slate-600">
          <AlertCircle
            size={16}
            className={
              allAnswered
                ? "text-emerald-500 shrink-0 mt-0.5"
                : "text-amber-500 shrink-0 mt-0.5"
            }
          />
          <span>
            {allAnswered
              ? "Semua pertanyaan pilihan ganda telah terjawab. Silakan kirim jawaban Anda."
              : `Masih ada ${questions.length - answeredCount} soal belum dijawab. Pastikan seluruh soal sudah terisi sebelum mengirim.`}
          </span>
        </div>

        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting || !allAnswered}
          className="min-h-[44px] px-6 py-3 bg-[#0173b6] hover:bg-[#05445e] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 shrink-0"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Menyimpan Jawaban...
            </>
          ) : (
            <>
              <Send size={16} />
              Kirim Jawaban PG
            </>
          )}
        </button>
      </div>
    </div>
  );
}
