"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  UserX,
} from "lucide-react";

interface DeclineSummary {
  readonly candidate_name: string;
  readonly job_title: string;
  readonly session_status: string;
  readonly application_status: string | null;
  readonly alasan_tidak_melanjutkan: string | null;
}

const QUICK_REASONS = [
  "Sudah diterima bekerja di tempat lain",
  "Jadwal / waktu pelaksanaan belum memungkinkan",
  "Lokasi kerja kurang sesuai",
  "Alasan pribadi / keluarga",
  "Tidak lagi berminat dengan posisi ini",
] as const;

export default function DeclineAssessmentPage() {
  const params = useParams();
  const token = typeof params?.token === "string" ? params.token : "";

  const [summary, setSummary] = useState<DeclineSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedQuick, setSelectedQuick] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!token) {
      setErrorMsg("Token undangan tidak ditemukan.");
      setIsLoading(false);
      return;
    }

    const loadSummary = async () => {
      try {
        const res = await fetch(
          `/api/assessment/decline?token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Tautan konfirmasi tidak valid.");
        }
        setSummary(data);
        if (data.application_status === "TIDAK_MELANJUTKAN") {
          setIsSubmitted(true);
          if (data.alasan_tidak_melanjutkan) {
            setReason(data.alasan_tidak_melanjutkan);
          }
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Gagal memuat data undangan."
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadSummary();
  }, [token]);

  const handleSelectQuickReason = (item: string) => {
    setSelectedQuick(item);
    setReason(item);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = reason.trim();
    if (!cleaned) {
      setErrorMsg("Mohon tuliskan alasan Anda tidak melanjutkan proses psikotest.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/assessment/decline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, reason: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan konfirmasi.");
      }
      setIsSubmitted(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan saat mengirim data."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl bg-white rounded-[28px] border border-slate-200/90 shadow-xl overflow-hidden">
        {/* Header Navy RSU Avisena */}
        <div className="px-6 py-5 bg-[#05445e] text-white flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <UserX size={22} className="text-sky-200" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-sky-200">
              RSU Avisena Cimahi • Rekrutmen
            </p>
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-snug">
              Konfirmasi Tidak Melanjutkan Seleksi
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-7">
          {isLoading ? (
            <div className="py-12 text-center space-y-2">
              <Loader2 className="animate-spin text-[#0173b6] mx-auto" size={28} />
              <p className="text-xs font-bold text-slate-500">
                Memeriksa data undangan Anda...
              </p>
            </div>
          ) : errorMsg && !summary ? (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
              <AlertCircle size={20} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Tautan Tidak Dapat Digunakan</p>
                <p className="text-xs mt-1">{errorMsg}</p>
              </div>
            </div>
          ) : isSubmitted ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={32} />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Konfirmasi Telah Diterima
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Terima kasih atas informasi yang Anda berikan,{" "}
                  <strong>{summary?.candidate_name}</strong>. Status lamaran Anda
                  untuk posisi <strong>{summary?.job_title}</strong> telah kami
                  perbarui menjadi <strong>Tidak Melanjutkan</strong>.
                </p>
              </div>
              {reason && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs text-slate-700">
                  <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400 block mb-1">
                    Alasan yang Disampaikan
                  </span>
                  <p className="leading-relaxed">{reason}</p>
                </div>
              )}
              <p className="text-xs text-slate-400 pt-2">
                Semoga sukses dalam proses karier Anda berikutnya.
              </p>
            </div>
          ) : summary?.session_status === "COMPLETED" ? (
            <div className="p-5 rounded-2xl bg-sky-50 border border-sky-200 text-[#05445e] text-sm flex items-start gap-3">
              <CheckCircle2 size={20} className="shrink-0 mt-0.5 text-[#0173b6]" />
              <div>
                <p className="font-bold">Psikotest Sudah Diselesaikan</p>
                <p className="text-xs mt-1 text-slate-700">
                  Anda telah menyelesaikan rangkaian tes psikotest untuk posisi{" "}
                  <strong>{summary.job_title}</strong>. Apabila Anda ingin
                  mengundurkan diri dari proses seleksi, silakan membalas email
                  pemanggilan dari Tim Rekrutmen RSU Avisena Cimahi.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                <p className="text-slate-500">
                  Kandidat:{" "}
                  <strong className="text-slate-900">{summary?.candidate_name}</strong>
                </p>
                <p className="text-slate-500">
                  Posisi Dilamar:{" "}
                  <strong className="text-[#0173b6]">{summary?.job_title}</strong>
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Pilih Alasan Singkat (Opsional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {QUICK_REASONS.map((item) => {
                    const active = selectedQuick === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleSelectQuickReason(item)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer min-h-[38px] ${
                          active
                            ? "bg-[#0173b6] text-white border-[#0173b6]"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Alasan Tidak Melanjutkan Psikotest{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Tuliskan alasan Anda secara singkat agar tim rekrutmen kami dapat mencatatnya..."
                  className="w-full px-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:border-[#0173b6] focus:ring-2 focus:ring-[#0173b6]/20 outline-none transition-all resize-none"
                  required
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={15} />
                )}
                <span>Kirim Konfirmasi Tidak Melanjutkan</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
