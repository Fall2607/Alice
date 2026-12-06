"use client";

import React, { use, useState, useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

import type { KaryawanKontrakItem } from "@/app/data/penilaianKinerjaData";
import FormPenilaianKinerjaView, {
  FormAssessmentData,
} from "@/app/components/admin/FormPenilaianKinerjaView";
import {
  ShieldCheck,
  Printer,
  Sparkles,
  Lock,
  Loader2,
  AlertTriangle,
  Pencil,
} from "lucide-react";

interface PageProps {
  params: Promise<{
    token: string;
  }>;
}

export default function PenilaianKinerjaPublicPage({ params }: PageProps) {
  const pageRef = useRef<HTMLDivElement>(null);
  const resolvedParams = use(params);
  const token = resolvedParams.token;

  const [karyawan, setKaryawan] = useState<KaryawanKontrakItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [submissionResult, setSubmissionResult] =
    useState<FormAssessmentData | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const fetchKaryawan = async () => {
      setIsLoading(true);
      setIsNotFound(false);
      try {
        const res = await fetch(
          `/api/karyawan/kontrak?token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          if (!isCancelled) {
            setIsNotFound(true);
            setKaryawan(null);
          }
          return;
        }
        const data: KaryawanKontrakItem = await res.json();
        if (!isCancelled) {
          setKaryawan(data);
          if (data.statusPenilaian === "SELESAI" && data.hasil) {
            setIsCompleted(true);
            setSubmissionResult({
              karyawanId: data.id,
              scores: data.hasil.scores || {},
              totalSkor: data.hasil.totalSkor,
              indeksPrestasi: data.hasil.indeksPrestasi,
              norma: data.hasil.norma,
              kategoriNorma: data.hasil.kategoriNorma,
              rekomendasiUtama: data.hasil.rekomendasi.tipe,
              kontrakTahun: data.hasil.kontrakTahun || 1,
              kelebihan: data.hasil.kelebihan || "",
              kekurangan: data.hasil.kekurangan || "",
              pelatihan: data.hasil.pelatihan || "",
              catatanSaran: data.hasil.catatanSaran || "",
            });
          }
        }
      } catch {
        if (!isCancelled) {
          setIsNotFound(true);
          setKaryawan(null);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchKaryawan();
    return () => {
      isCancelled = true;
    };
  }, [token]);

  useGSAP(
    () => {
      if (isLoading || !karyawan) return;
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      tl.from(".portal-header", {
        y: -14,
        opacity: 0,
        duration: 0.45,
        clearProps: "all",
      }).from(
        ".portal-content",
        {
          y: 16,
          opacity: 0,
          duration: 0.4,
          clearProps: "all",
        },
        "-=0.2"
      );
    },
    { scope: pageRef, dependencies: [isLoading] }
  );

  const handleSaveAssessment = async (resultData: FormAssessmentData) => {
    if (!karyawan) return;
    setIsSaving(true);
    setSaveError(null);

    try {
      const res = await fetch("/api/karyawan/kontrak/evaluasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          karyawan_id: karyawan.id,
          scores: resultData.scores,
          totalSkor: resultData.totalSkor,
          indeksPrestasi: resultData.indeksPrestasi,
          norma: resultData.norma,
          kategoriNorma: resultData.kategoriNorma,
          rekomendasiUtama: resultData.rekomendasiUtama,
          kontrakTahun: resultData.kontrakTahun,
          kelebihan: resultData.kelebihan,
          kekurangan: resultData.kekurangan,
          pelatihan: resultData.pelatihan,
          catatanSaran: resultData.catatanSaran,
          sumberPenilaian: "MAGIC_LINK",
          dinilaiOlehNama: karyawan.penilai.nama,
          isHCAdmin: false,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || "Gagal menyimpan hasil evaluasi.");
      }

      setSubmissionResult(resultData);
      setIsCompleted(true);
      setIsEditMode(false);
      setKaryawan((prev) =>
        prev
          ? {
              ...prev,
              statusPenilaian: "SELESAI",
              hasil: {
                totalSkor: resultData.totalSkor,
                indeksPrestasi: resultData.indeksPrestasi,
                norma: resultData.norma,
                kategoriNorma: resultData.kategoriNorma,
                scores: resultData.scores,
                kontrakTahun: resultData.kontrakTahun,
                kelebihan: resultData.kelebihan,
                kekurangan: resultData.kekurangan,
                pelatihan: resultData.pelatihan,
                catatanSaran: resultData.catatanSaran,
                rekomendasi: {
                  tipe: resultData.rekomendasiUtama,
                  detail: resultData.catatanSaran,
                },
              },
            }
          : prev
      );

      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Gagal menyimpan hasil evaluasi."
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50/70 flex flex-col items-center justify-center p-6 text-slate-500 gap-3 font-sans">
        <Loader2 className="animate-spin text-[#0173b6]" size={36} />
        <p className="text-sm font-bold">Memuat data evaluasi kontrak pegawai...</p>
      </div>
    );
  }

  if (isNotFound || !karyawan) {
    return (
      <div className="min-h-screen bg-slate-50/70 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/90 shadow-sm p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200/80">
            <AlertTriangle size={24} />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            Data Kontrak Tidak Ditemukan
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Tautan penilaian tidak valid atau data kontrak pegawai tidak ditemukan. Hubungi HC RSU Avisena.
          </p>
        </div>
      </div>
    );
  }

  const isLockedByHRD = Boolean(karyawan.isDitindaklanjuti);

  return (
    <div ref={pageRef} className="min-h-screen bg-slate-50/70 font-sans antialiased text-slate-800">
      <header className="portal-header bg-white border-b border-slate-200/90 px-4 sm:px-8 py-3.5 flex justify-between items-center sticky top-0 z-50 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 bg-[#0173b6] rounded-xl flex items-center justify-center text-white font-black italic shadow-xs shrink-0 text-base">
            A
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-slate-900 tracking-tight uppercase text-xs sm:text-sm block leading-none">
                RSU Avisena
              </span>
              <span className="badge badge-primary badge-outline text-[9px] font-bold uppercase py-0.5 px-1.5">
                SDM Medis
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mt-0.5">
              Formulir Evaluasi Kinerja Pegawai (PKWT)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-xl border border-emerald-200/80 text-[11px] font-bold">
            <Lock size={12} className="text-emerald-600" />
            <span>Tautan Rahasia Terverifikasi</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-xl border border-slate-200 text-xs font-mono font-bold tabular-nums">
            <ShieldCheck size={13} className="text-[#0173b6]" />
            <span className="text-[11px]">{token.slice(0, 12)}...</span>
          </div>
        </div>
      </header>

      <main className="portal-content max-w-6xl mx-auto py-6 sm:py-8 px-4 sm:px-6 space-y-6">
        {saveError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {isCompleted && submissionResult && !isEditMode && (
          <div className="p-6 rounded-2xl border-2 border-emerald-500 bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <Sparkles size={16} className="text-amber-300" />
                <span className="badge badge-sm font-black uppercase tracking-widest bg-white/20 text-white border-none">
                  {isLockedByHRD
                    ? "Sudah Ditindaklanjuti HC"
                    : "Evaluasi Tersimpan Permanen"}
                </span>
              </div>
              <h3 className="text-lg font-black tracking-tight">
                Penilaian Kinerja Berhasil Disimpan ke Bagian SDM
              </h3>
              <p className="text-xs text-emerald-100 font-medium">
                Nilai Norma:{" "}
                <b className="font-mono tabular-nums">
                  {Number(submissionResult.norma).toFixed(2)}
                </b>{" "}
                ({submissionResult.kategoriNorma}) &bull; Rekomendasi:{" "}
                <b>{submissionResult.rekomendasiUtama}</b>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isLockedByHRD && (
                <button
                  type="button"
                  onClick={() => setIsEditMode(true)}
                  className="btn btn-sm bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold rounded-xl gap-1.5 active:scale-[0.98] transition-all"
                >
                  <Pencil size={13} />
                  <span>Edit Nilai</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="btn btn-sm bg-white hover:bg-emerald-50 text-emerald-900 font-bold rounded-xl gap-2 active:scale-[0.98] transition-all shadow-sm"
              >
                <Printer size={14} />
                <span>Cetak Dokumen</span>
              </button>
            </div>
          </div>
        )}

        <FormPenilaianKinerjaView
          key={`${karyawan.id}-${isEditMode ? "edit" : "view"}`}
          karyawan={karyawan}
          readOnly={isCompleted && !isEditMode}
          isSaving={isSaving}
          onSave={handleSaveAssessment}
          onCancel={isEditMode ? () => setIsEditMode(false) : undefined}
        />

        <footer className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 py-6 border-t border-slate-200/80 space-y-1">
          <p>Form Penilaian / HRD / XI / REV.1 &bull; Rumah Sakit Umum Avisena</p>
          <p className="text-[10px] text-slate-400 font-normal">
            Jl. Raya Melong No. 170, Cimahi Selatan &bull; Sistem Informasi Manajemen Rumah Sakit
          </p>
        </footer>
      </main>
    </div>
  );
}
