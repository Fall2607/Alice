"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";

interface DeclineSummary {
  readonly candidate_name: string;
  readonly job_title: string;
  readonly session_status: string;
  readonly application_status: string | null;
  readonly alasan_tidak_melanjutkan: string | null;
  readonly kritik_saran_tidak_melanjutkan: string | null;
}

const DECLINE_REASON_OPTIONS = [
  "Ekspektasi Salary/Gaji Tidak Sesuai",
  "Sudah Bekerja di Tempat Lain",
  "Jarak dan Waktu Tempuh",
  "Izin Orangtua/Suami/Keluarga",
  "Melanjutkan Pendidikan dalam Waktu Dekat",
] as const;

export default function DeclineAssessmentPage() {
  const params = useParams();
  const token = typeof params?.token === "string" ? params.token : "";

  const [summary, setSummary] = useState<DeclineSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [isOtherChecked, setIsOtherChecked] = useState(false);
  const [otherReason, setOtherReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const [savedReason, setSavedReason] = useState("");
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
          setSavedReason(data.alasan_tidak_melanjutkan || "");
          setFeedback(data.kritik_saran_tidak_melanjutkan || "");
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

  const toggleReason = (item: string) => {
    setSelectedReasons((prev) =>
      prev.includes(item) ? prev.filter((r) => r !== item) : [...prev, item]
    );
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parts = [...selectedReasons];
    const trimmedOther = otherReason.trim();
    if (isOtherChecked) {
      if (!trimmedOther) {
        setErrorMsg("Mohon tuliskan alasan pada kolom \"Yang lain\".");
        return;
      }
      parts.push(trimmedOther);
    }

    if (parts.length === 0) {
      setErrorMsg("Pilih minimal satu alasan tidak melanjutkan proses rekrutmen.");
      return;
    }

    const finalReason = parts.join(", ");
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/assessment/decline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          reason: finalReason,
          feedback: feedback.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan konfirmasi.");
      }
      setSavedReason(finalReason);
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
    <div className="w-full flex items-start justify-center pt-6 pb-8 px-4">
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header Navy Ringkas */}
        <div className="px-5 py-4 bg-[#05445e] text-white">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-200">
            RSU Avisena Cimahi • Rekrutmen
          </p>
          <h1 className="text-base font-bold leading-snug mt-0.5">
            Konfirmasi Tidak Melanjutkan Seleksi
          </h1>
        </div>

        <div className="p-5">
          {isLoading ? (
            <div className="py-10 text-center space-y-2">
              <Loader2 className="animate-spin text-[#0173b6] mx-auto" size={24} />
              <p className="text-xs font-medium text-slate-500">
                Memeriksa data undangan...
              </p>
            </div>
          ) : errorMsg && !summary ? (
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Tautan Tidak Dapat Digunakan</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          ) : isSubmitted ? (
            <div className="py-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={26} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Konfirmasi Telah Diterima
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Terima kasih, <strong>{summary?.candidate_name}</strong>. Status
                  lamaran posisi <strong>{summary?.job_title}</strong> telah
                  diperbarui menjadi <strong>Tidak Melanjutkan</strong>.
                </p>
              </div>
              {savedReason && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-left text-xs text-slate-700">
                  <span className="font-bold text-slate-500 block mb-0.5">
                    Alasan:
                  </span>
                  <p>{savedReason}</p>
                </div>
              )}
              {feedback && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-left text-xs text-slate-700">
                  <span className="font-bold text-slate-500 block mb-0.5">
                    Kritik &amp; Saran:
                  </span>
                  <p>{feedback}</p>
                </div>
              )}
            </div>
          ) : summary?.session_status === "COMPLETED" ? (
            <div className="p-4 rounded-lg bg-sky-50 border border-sky-200 text-[#05445e] text-xs flex items-start gap-2.5">
              <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-[#0173b6]" />
              <div>
                <p className="font-bold">Psikotest Sudah Diselesaikan</p>
                <p className="mt-0.5 text-slate-700">
                  Anda telah menyelesaikan psikotest untuk posisi{" "}
                  <strong>{summary.job_title}</strong>. Silakan membalas email
                  pemanggilan jika ingin mengundurkan diri.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Info Kandidat Ringkas */}
              <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-wrap justify-between gap-2">
                <span className="text-slate-600">
                  Kandidat: <strong className="text-slate-900">{summary?.candidate_name}</strong>
                </span>
                <span className="text-slate-600">
                  Posisi: <strong className="text-[#0173b6]">{summary?.job_title}</strong>
                </span>
              </div>

              {/* Pilihan Checkbox */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800">
                  Alasan Tidak Melanjutkan Proses Rekrutmen{" "}
                  <span className="text-rose-600">*</span>
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {DECLINE_REASON_OPTIONS.map((item) => {
                    const checked = selectedReasons.includes(item);
                    return (
                      <label
                        key={item}
                        className={`flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                          checked
                            ? "bg-sky-50/70 text-[#05445e]"
                            : "bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleReason(item)}
                          className="checkbox checkbox-sm checkbox-primary rounded"
                        />
                        <span>{item}</span>
                      </label>
                    );
                  })}

                  <div
                    className={`px-3.5 py-2.5 transition-colors ${
                      isOtherChecked ? "bg-sky-50/70" : "bg-white"
                    }`}
                  >
                    <label className="flex items-center gap-3 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isOtherChecked}
                        onChange={(e) => {
                          setIsOtherChecked(e.target.checked);
                          setErrorMsg(null);
                        }}
                        className="checkbox checkbox-sm checkbox-primary rounded"
                      />
                      <span className="shrink-0">Yang lain:</span>
                      <input
                        type="text"
                        value={otherReason}
                        onFocus={() => setIsOtherChecked(true)}
                        onChange={(e) => {
                          setIsOtherChecked(true);
                          setOtherReason(e.target.value);
                          setErrorMsg(null);
                        }}
                        placeholder="Tuliskan alasan lainnya"
                        className="flex-1 min-w-0 bg-transparent border-b border-slate-300 focus:border-[#0173b6] outline-none py-0.5 text-xs text-slate-800"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Kritik dan Saran */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  Kritik dan Saran <span className="font-normal text-slate-400">(Opsional)</span>
                </label>
                <input
                  type="text"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Jawaban Anda"
                  className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:border-[#0173b6] focus:ring-2 focus:ring-[#0173b6]/15 outline-none transition-all"
                />
              </div>

              {errorMsg && (
                <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                <span>Kirim Konfirmasi</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
