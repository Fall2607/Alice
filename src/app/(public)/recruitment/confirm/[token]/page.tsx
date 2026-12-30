"use client";

import React, { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Video,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import {
  formatInterviewDateIndo,
  formatInterviewTimeIndo,
} from "@/app/lib/recruitmentEmails";

interface InvitationSummary {
  stage: "INTERVIEW_AWAL" | "TEST_PRAKTEK" | "INTERVIEW_LANJUTAN" | "MCU";
  mode: "OFFLINE" | "ONLINE";
  scheduled_date: string;
  scheduled_time: string;
  response: "PENDING" | "CONFIRMED" | "DECLINED";
  link_email_sent: boolean;
  candidate_name: string;
  job_title: string;
  alasan_tidak_melanjutkan: string | null;
}

const STAGE_LABEL_MAP: Record<InvitationSummary["stage"], string> = {
  INTERVIEW_AWAL: "Interview Awal",
  TEST_PRAKTEK: "Tes Praktik",
  INTERVIEW_LANJUTAN: "Interview Lanjutan",
  MCU: "MCU (Medical Check-Up)",
};

const DECLINE_REASON_OPTIONS = [
  "Ekspektasi Salary/Gaji Tidak Sesuai",
  "Sudah Bekerja di Tempat Lain",
  "Jarak dan Waktu Tempuh",
  "Izin Orangtua/Suami/Keluarga",
  "Melanjutkan Pendidikan dalam Waktu Dekat",
] as const;

export default function RecruitmentConfirmPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const token = typeof params?.token === "string" ? params.token : "";
  const initialAction = (searchParams?.get("action") || "").toUpperCase();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<InvitationSummary | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [showDeclineForm, setShowDeclineForm] = useState(initialAction === "DECLINE");
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [isOtherChecked, setIsOtherChecked] = useState(false);
  const [otherReason, setOtherReason] = useState("");
  const [feedback, setFeedback] = useState("");

  const toggleReason = (item: string) => {
    setSelectedReasons((prev) =>
      prev.includes(item) ? prev.filter((r) => r !== item) : [...prev, item]
    );
    setError(null);
  };

  useEffect(() => {
    if (!token) {
      setError("Tautan konfirmasi tidak valid.");
      setLoading(false);
      return;
    }

    let isMounted = true;
    fetch(`/api/recruitment/respond?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || "Gagal memuat data undangan.");
        if (isMounted) setData(json);
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Gagal memuat data undangan.");
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/recruitment/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "CONFIRM" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menyimpan konfirmasi.");

      setData((prev) =>
        prev
          ? {
              ...prev,
              response: "CONFIRMED",
              link_email_sent: Boolean(json.linkEmailSent || prev.link_email_sent),
            }
          : prev
      );
      setResultMessage(json.message);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memproses konfirmasi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecline = async (e: React.FormEvent) => {
    e.preventDefault();
    const parts = [...selectedReasons];
    const trimmedOther = otherReason.trim();
    if (isOtherChecked) {
      if (!trimmedOther) {
        setError('Mohon tuliskan alasan pada kolom "Yang lain".');
        return;
      }
      parts.push(trimmedOther);
    }

    if (parts.length === 0) {
      setError("Pilih minimal satu alasan tidak melanjutkan proses rekrutmen.");
      return;
    }

    const finalReason = parts.join(", ");
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/recruitment/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action: "DECLINE",
          reason: finalReason,
          feedback: feedback.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menyimpan konfirmasi.");

      setData((prev) => (prev ? { ...prev, response: "DECLINED" } : prev));
      setResultMessage(json.message);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memproses konfirmasi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-slate-600 text-sm font-semibold">
          <Loader2 size={20} className="animate-spin text-[#0173b6]" />
          <span>Memuat data undangan...</span>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-3">
          <AlertTriangle size={36} className="mx-auto text-amber-500" />
          <h1 className="text-lg font-bold text-slate-900">Tautan Tidak Valid</h1>
          <p className="text-sm text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const stageLabel = STAGE_LABEL_MAP[data.stage] || data.stage;
  const isOnline = data.mode === "ONLINE";

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
        <div className="bg-[#05445e] px-6 py-6 text-center text-white">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-200">
            RSU Avisena Cimahi
          </p>
          <h1 className="text-xl font-extrabold mt-1">
            Konfirmasi {stageLabel}
          </h1>
          <p className="text-xs text-sky-100 mt-1">{data.job_title}</p>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5 text-sm">
            <p className="text-slate-700">
              Halo, <span className="font-bold text-slate-900">sdr. {data.candidate_name}</span>
            </p>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Calendar size={15} className="text-[#0173b6] shrink-0" />
              <span className="font-semibold">
                {formatInterviewDateIndo(data.scheduled_date)}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Clock size={15} className="text-[#0173b6] shrink-0" />
              <span className="font-mono tabular-nums font-semibold">
                Pukul {formatInterviewTimeIndo(data.scheduled_time)} WIB - Selesai
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              {isOnline ? (
                <Video size={15} className="text-[#0173b6] shrink-0" />
              ) : (
                <MapPin size={15} className="text-[#0173b6] shrink-0" />
              )}
              <span>
                {isOnline
                  ? "Online via Google Meet (link dikirim ke email setelah konfirmasi)"
                  : "Offline di RSU Avisena Cimahi"}
              </span>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {data.response === "CONFIRMED" ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-2">
              <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
              <h2 className="text-base font-bold text-emerald-900">
                Konfirmasi Kehadiran Diterima
              </h2>
              <p className="text-xs text-emerald-800 leading-relaxed">
                {resultMessage ||
                  (isOnline
                    ? "Link Google Meet sudah dikirim ke email Anda. Silakan cek kotak masuk atau folder spam."
                    : "Terima kasih atas konfirmasi Anda. Silakan hadir sesuai jadwal yang tertera di RSU Avisena Cimahi.")}
              </p>
            </div>
          ) : data.response === "DECLINED" ? (
            <div className="rounded-2xl bg-slate-100 border border-slate-200 p-5 text-center space-y-2">
              <XCircle size={36} className="mx-auto text-slate-500" />
              <h2 className="text-base font-bold text-slate-800">
                Konfirmasi Tidak Melanjutkan Tercatat
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {resultMessage ||
                  "Terima kasih telah menginformasikan keputusan Anda kepada Tim Rekrutmen RSU Avisena Cimahi."}
              </p>
            </div>
          ) : showDeclineForm ? (
            <form onSubmit={handleDecline} className="space-y-4">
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
                          setError(null);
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
                          setError(null);
                        }}
                        placeholder="Tuliskan alasan lainnya"
                        className="flex-1 min-w-0 bg-transparent border-b border-slate-300 focus:border-[#0173b6] outline-none py-0.5 text-xs text-slate-800"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  Kritik dan Saran{" "}
                  <span className="font-normal text-slate-400">(Opsional)</span>
                </label>
                <input
                  type="text"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Jawaban Anda"
                  className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:border-[#0173b6] focus:ring-2 focus:ring-[#0173b6]/15 outline-none transition-all"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowDeclineForm(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white text-slate-600 font-bold text-xs uppercase tracking-wider hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 size={15} className="animate-spin" />}
                  <span>Kirim Konfirmasi</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-slate-600 text-center">
                Apakah Anda bersedia melanjutkan ke tahap <strong>{stageLabel}</strong>?
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirm}
                  className="flex-1 min-h-[46px] rounded-xl bg-[#0173b6] hover:bg-[#05445e] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 size={15} className="animate-spin" />}
                  <span>Ya, Bersedia</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowDeclineForm(true)}
                  className="flex-1 min-h-[46px] rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                >
                  Tidak Melanjutkan
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
