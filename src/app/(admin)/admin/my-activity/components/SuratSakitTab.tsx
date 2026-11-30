"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  FileHeart,
  Send,
  AlertCircle,
  CheckCircle2,
  Calendar,
  History,
  Loader2,
  UploadCloud,
  FileText,
  Stethoscope,
  Building2,
  Trash2,
  Eye,
  X,
  ShieldCheck,
  Clock,
  ExternalLink,
} from "lucide-react";
import Select, { type StylesConfig } from "react-select";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { getSafeImageUrl } from "@/app/utils/imageUrl";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

interface SelectOption {
  readonly value: string;
  readonly label: string;
}

interface SuratSakitItem {
  readonly id: string;
  readonly tanggal_mulai: string;
  readonly tanggal_selesai: string;
  readonly jumlah_hari: number;
  readonly jenis_faskes: string;
  readonly nama_faskes: string;
  readonly nama_dokter: string;
  readonly diagnosa: string;
  readonly nama_file: string;
  readonly ukuran_file: string;
  readonly file_url: string;
  readonly status: "Disetujui" | "Menunggu Atasan" | "Menunggu HC" | "Ditolak" | string;
  readonly tanggal_pengajuan: string;
  readonly nama_atasan?: string | null;
  readonly jabatan_atasan?: string | null;
  readonly nama_acc_atasan?: string | null;
  readonly nama_acc_hc?: string | null;
  readonly rejected_by?: string | null;
}

const FASKES_OPTIONS: readonly SelectOption[] = [
  { value: "Internal RSU Avisena", label: "Poliklinik / IGD Internal RSU Avisena" },
  { value: "RS Rujukan", label: "Rumah Sakit Rujukan / Faskes Lanjutan" },
  { value: "Klinik / Puskesmas", label: "Klinik Pratama / Puskesmas BPJS" },
  { value: "Dokter Praktik Mandiri", label: "Dokter Praktik Mandiri Resmi (SIP)" },
];

const selectStyles: StylesConfig<SelectOption, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: "44px",
    backgroundColor: state.isFocused ? "#ffffff" : "#f8fafc",
    borderColor: state.isFocused ? "#0173b6" : "#e2e8f0",
    borderRadius: "0.75rem",
    boxShadow: state.isFocused ? "0 0 0 2px rgba(1, 115, 182, 0.18)" : "none",
    fontSize: "0.8125rem",
    fontWeight: 700,
    "&:hover": {
      borderColor: "#0173b6",
    },
  }),
  option: (base, state) => ({
    ...base,
    fontSize: "0.8125rem",
    fontWeight: state.isSelected ? 700 : 500,
    backgroundColor: state.isSelected
      ? "#0173b6"
      : state.isFocused
      ? "#eff6ff"
      : "#ffffff",
    color: state.isSelected ? "#ffffff" : "#1e293b",
    cursor: "pointer",
  }),
  menu: (base) => ({
    ...base,
    borderRadius: "0.75rem",
    overflow: "hidden",
    zIndex: 30,
  }),
};

export default function SuratSakitTab() {
  const [historyList, setHistoryList] = useState<readonly SuratSakitItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [previewItem, setPreviewItem] = useState<SuratSakitItem | null>(null);

  const [formState, setFormState] = useState({
    jenis_faskes: FASKES_OPTIONS[0].value,
    nama_faskes: "",
    nama_dokter: "",
    tanggal_mulai: "",
    tanggal_selesai: "",
    diagnosa: "",
  });

  const [uploadedFile, setUploadedFile] = useState<{
    readonly file: File;
    readonly name: string;
    readonly sizeLabel: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    readonly type: "error" | "success";
    readonly text: string;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchSuratSakitHistory = useCallback(async () => {
    try {
      const userString = localStorage.getItem("user");
      if (!userString) return;
      const user = JSON.parse(userString);
      if (!user.karyawan_id) return;

      const res = await fetch(`/api/surat-sakit?karyawan_id=${user.karyawan_id}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data: SuratSakitItem[] = await res.json();
        setHistoryList(data);
      }
    } catch (error) {
      console.error("Gagal memuat riwayat surat sakit:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuratSakitHistory();
  }, [fetchSuratSakitHistory]);

  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-skd-form",
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "all" }
      );
      gsap.fromTo(
        ".gsap-skd-side",
        { opacity: 0, x: 12 },
        { opacity: 1, x: 0, duration: 0.35, ease: "power2.out", delay: 0.08, clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [] }
  );

  const durasiHari = useMemo(() => {
    if (!formState.tanggal_mulai || !formState.tanggal_selesai) return null;
    const start = new Date(formState.tanggal_mulai);
    const end = new Date(formState.tanggal_selesai);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return null;
    const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  }, [formState.tanggal_mulai, formState.tanggal_selesai]);

  const totalHariTerlapor = useMemo(() => {
    return historyList
      .filter((item) => item.status !== "Ditolak")
      .reduce((acc, item) => acc + (Number(item.jumlah_hari) || 0), 0);
  }, [historyList]);

  const filteredHistory = useMemo(() => {
    if (statusFilter === "Semua") return historyList;
    return historyList.filter((item) =>
      item.status.toLowerCase().includes(statusFilter.toLowerCase())
    );
  }, [historyList, statusFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFeedbackMsg({
        type: "error",
        text: "Ukuran berkas Surat Keterangan Dokter maksimal 5 MB.",
      });
      return;
    }
    const sizeKB = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel =
      sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
    setUploadedFile({
      file,
      name: file.name,
      sizeLabel,
    });
    setFeedbackMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);

    if (!durasiHari || durasiHari <= 0) {
      setFeedbackMsg({
        type: "error",
        text: "Tanggal selesai istirahat harus sama atau setelah tanggal mulai sakit.",
      });
      return;
    }

    if (!uploadedFile) {
      setFeedbackMsg({
        type: "error",
        text: "Mohon unggah lampiran foto atau PDF Surat Keterangan Dokter (SKD).",
      });
      return;
    }

    const userString = localStorage.getItem("user");
    if (!userString) {
      setFeedbackMsg({
        type: "error",
        text: "Sesi login tidak ditemukan. Silakan masuk kembali.",
      });
      return;
    }
    const user = JSON.parse(userString);
    if (!user.karyawan_id) {
      setFeedbackMsg({
        type: "error",
        text: "Akun Anda belum terhubung dengan profil karyawan.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Upload berkas SKD ke Mini Server Proxmox (subfolder: uploads/surat-sakit)
      const uploadFormData = new FormData();
      uploadFormData.append("folder", "surat-sakit");
      uploadFormData.append("file", uploadedFile.file);

      const uploadRes = await fetch("/api/upload?folder=surat-sakit", {
        method: "POST",
        body: uploadFormData,
      });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok || !uploadData.url) {
        throw new Error(
          uploadData.message || "Gagal mengunggah berkas SKD ke server storage Proxmox."
        );
      }

      // 2. Simpan data laporan Surat Sakit beserta URL berkas Proxmox ke tabel pengajuan_surat_sakit
      const saveRes = await fetch("/api/surat-sakit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          karyawan_id: user.karyawan_id,
          jenis_faskes: formState.jenis_faskes,
          nama_faskes: formState.nama_faskes,
          nama_dokter: formState.nama_dokter,
          tanggal_mulai: formState.tanggal_mulai,
          tanggal_selesai: formState.tanggal_selesai,
          jumlah_hari: durasiHari,
          diagnosa: formState.diagnosa,
          file_url: uploadData.url,
          nama_file: uploadedFile.name,
          ukuran_file: uploadedFile.sizeLabel,
        }),
      });

      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveData.message || "Gagal menyimpan laporan surat sakit.");
      }

      setFormState({
        jenis_faskes: FASKES_OPTIONS[0].value,
        nama_faskes: "",
        nama_dokter: "",
        tanggal_mulai: "",
        tanggal_selesai: "",
        diagnosa: "",
      });
      setUploadedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await fetchSuratSakitHistory();

      setFeedbackMsg({
        type: "success",
        text: "Surat Sakit berhasil dikirim! Jadwal Anda pada tanggal tersebut telah otomatis diplot sebagai Sakit dan menunggu ACC Atasan Langsung.",
      });
    } catch (err) {
      setFeedbackMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengirim laporan surat sakit.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isImageFile = (fileNameOrUrl?: string) => {
    if (!fileNameOrUrl) return false;
    return /\.(jpg|jpeg|png|webp|gif)$/i.test(fileNameOrUrl);
  };

  return (
    <div ref={containerRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Sisi Kiri: Formulir Pelaporan Surat Sakit */}
      <div className="lg:col-span-8">
        <div className="gsap-skd-form bg-white rounded-2xl shadow-xs border border-slate-200/80 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-bold text-primary-dark tracking-tight flex items-center gap-2.5">
                <FileHeart className="text-primary" size={21} />
                <span>Pelaporan &amp; Unggah Surat Keterangan Sakit</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                Saat dikirim, jadwal dinas Anda pada tanggal sakit otomatis terplot sebagai <strong>Sakit</strong> di absensi. Persetujuan cukup <strong>1 level Atasan Langsung</strong> dan diketahui oleh <strong>HC</strong>.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-primary border border-blue-200/70 text-[11px] font-bold shrink-0 self-start sm:self-center">
              <ShieldCheck size={14} />
              <span>Auto-Plot Sakit &amp; 1-Level ACC</span>
            </span>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {feedbackMsg && (
              <div
                className={`p-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-3 ${
                  feedbackMsg.type === "error"
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                {feedbackMsg.type === "error" ? (
                  <AlertCircle size={18} className="shrink-0" />
                ) : (
                  <CheckCircle2 size={18} className="shrink-0" />
                )}
                <span>{feedbackMsg.text}</span>
              </div>
            )}

            {/* Baris 1: Jenis Faskes & Nama Faskes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Building2 size={13} className="text-primary" />
                  <span>Kategori Faskes Penerbit</span>
                  <span className="text-rose-500">*</span>
                </label>
                <Select<SelectOption, false>
                  instanceId="faskes-type-select"
                  options={FASKES_OPTIONS}
                  value={
                    FASKES_OPTIONS.find((opt) => opt.value === formState.jenis_faskes) ||
                    FASKES_OPTIONS[0]
                  }
                  onChange={(opt) =>
                    opt && setFormState({ ...formState, jenis_faskes: opt.value })
                  }
                  styles={selectStyles}
                  isSearchable={false}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Building2 size={13} className="text-primary" />
                  <span>Nama Rumah Sakit / Klinik</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formState.nama_faskes}
                  onChange={(e) =>
                    setFormState({ ...formState, nama_faskes: e.target.value })
                  }
                  placeholder="Contoh: IGD RSU Avisena Cimahi"
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                />
              </div>
            </div>

            {/* Baris 2: Nama Dokter Pemeriksa */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Stethoscope size={13} className="text-primary" />
                <span>Nama Dokter Pemeriksa</span>
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formState.nama_dokter}
                onChange={(e) =>
                  setFormState({ ...formState, nama_dokter: e.target.value })
                }
                placeholder="Contoh: dr. Hendra Wijaya, Sp.PD"
                className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>

            {/* Baris 3: Tanggal Mulai & Tanggal Selesai */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar size={13} className="text-primary" />
                  <span>Tanggal Mulai Istirahat</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formState.tanggal_mulai}
                  onChange={(e) =>
                    setFormState({ ...formState, tanggal_mulai: e.target.value })
                  }
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar size={13} className="text-primary" />
                  <span>Tanggal Selesai Istirahat</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formState.tanggal_selesai}
                  onChange={(e) =>
                    setFormState({ ...formState, tanggal_selesai: e.target.value })
                  }
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-mono tabular-nums"
                />
              </div>
            </div>

            {/* Preview Durasi Istirahat Medis */}
            {durasiHari !== null && (
              <div className="flex items-center justify-between gap-3 bg-blue-50/70 p-3.5 rounded-xl border border-blue-100 text-xs">
                <div className="flex items-center gap-2 text-primary font-bold">
                  <Clock size={16} />
                  <span>Total Durasi Rekomendasi Istirahat Medis:</span>
                </div>
                <span className="font-mono font-bold text-primary text-sm tabular-nums">
                  {durasiHari} Hari Kalender
                </span>
              </div>
            )}

            {/* Baris 4: Diagnosa / Keterangan Medis */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Diagnosa Ringkas / Keterangan Medis <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={formState.diagnosa}
                onChange={(e) =>
                  setFormState({ ...formState, diagnosa: e.target.value })
                }
                placeholder="Tuliskan keterangan keluhan medis atau diagnosa sesuai surat dokter..."
                className="w-full px-4 py-3 bg-slate-50/80 border border-slate-200/90 rounded-xl font-medium text-slate-700 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none"
              />
            </div>

            {/* Baris 5: Unggah Dokumen Surat Keterangan Dokter */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>
                  Lampiran Foto / Scan Surat Keterangan Dokter <span className="text-rose-500">*</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  Format JPG, PNG, atau PDF (Maks. 5 MB)
                </span>
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={handleFileChange}
                className="hidden"
                id="upload-surat-sakit"
              />

              {!uploadedFile ? (
                <label
                  htmlFor="upload-surat-sakit"
                  className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-slate-200 hover:border-primary/60 bg-slate-50/60 hover:bg-blue-50/30 rounded-2xl cursor-pointer transition-all text-center"
                >
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-primary flex items-center justify-center">
                    <UploadCloud size={22} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      Klik untuk memilih berkas Surat Sakit
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Berkas akan disimpan ke folder khusus <span className="font-mono font-semibold">uploads/surat-sakit</span>
                    </p>
                  </div>
                </label>
              ) : (
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <FileText size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {uploadedFile.name}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-emerald-700 font-semibold">
                        Siap diunggah ke Proxmox • {uploadedFile.sizeLabel}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-100/70 transition-colors"
                    title="Hapus Berkas"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-3 bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition-all shadow-xs active:scale-[0.98] text-xs uppercase tracking-wider disabled:opacity-50 min-h-[44px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Mengunggah Berkas &amp; Menyimpan Laporan...</span>
                </>
              ) : (
                <>
                  <Send size={16} />
                  <span>Kirim Laporan &amp; Lampiran Surat Sakit</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Sisi Kanan: Summary Card & Riwayat Surat Sakit */}
      <div className="gsap-skd-side lg:col-span-4 space-y-6">
        {/* Hospital Navy Summary Card */}
        <div className="rounded-2xl p-6 text-white shadow-xs relative overflow-hidden bg-primary-dark border border-slate-700/50">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-white/10 rounded-xl text-blue-200">
              <FileHeart size={16} />
            </div>
            <h3 className="text-xs font-bold text-blue-100 uppercase tracking-wider">
              Akumulasi Izin Sakit Terlapor
            </h3>
          </div>

          <div className="flex items-baseline gap-2">
            {isLoading ? (
              <div className="h-12 w-20 bg-white/10 rounded animate-pulse" />
            ) : (
              <span className="text-5xl font-bold font-mono leading-none tracking-tight tabular-nums text-white">
                {totalHariTerlapor < 10 ? `0${totalHariTerlapor}` : totalHariTerlapor}
              </span>
            )}
            <span className="text-sm font-bold text-blue-200 uppercase tracking-wider">
              Hari Istirahat
            </span>
          </div>

          <p className="text-xs text-blue-100/90 mt-4 font-medium leading-relaxed">
            Izin sakit dengan lampiran SKD terverifikasi dihitung dalam komponen kehadiran resmi dan tidak mengurangi jatah cuti tahunan.
          </p>
        </div>

        {/* Riwayat Surat Sakit Card */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <History size={14} className="text-primary" />
              <span>Riwayat Surat Sakit</span>
            </h3>
            <div className="flex items-center gap-1">
              {["Semua", "Menunggu", "Disetujui"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    statusFilter === st
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3.5 max-h-[460px] overflow-y-auto pr-1">
            {isLoading ? (
              Array.from({ length: 2 }).map((_, idx) => (
                <div key={idx} className="h-24 bg-slate-50 rounded-xl animate-pulse" />
              ))
            ) : filteredHistory.length === 0 ? (
              <div className="text-center py-10 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                <FileHeart size={28} className="text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-400">
                  Belum ada riwayat surat sakit
                </p>
              </div>
            ) : (
              filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200/80 hover:border-primary/40 hover:shadow-xs transition-all bg-white space-y-2.5"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 tabular-nums">
                        {item.jenis_faskes}
                      </span>
                      <p className="text-xs font-bold text-slate-900 font-mono tabular-nums">
                        {new Date(item.tanggal_mulai).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                        })}{" "}
                        –{" "}
                        {new Date(item.tanggal_selesai).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        ({item.jumlah_hari} Hari)
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        item.status === "Disetujui"
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : item.status === "Ditolak"
                          ? "bg-rose-100 text-rose-800 border-rose-200"
                          : "bg-amber-100 text-amber-800 border-amber-200"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-1">
                    <p className="font-bold text-primary flex items-center gap-1.5">
                      <Stethoscope size={12} />
                      <span>
                        {item.nama_dokter} • {item.nama_faskes}
                      </span>
                    </p>
                    <p className="text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-1">
                      &quot;{item.diagnosa}&quot;
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-bold">
                        ✓ Terplot Sakit di Jadwal
                      </span>
                      {item.nama_acc_atasan ? (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-primary border border-blue-200/70 font-semibold">
                          ACC Atasan: {item.nama_acc_atasan}
                        </span>
                      ) : item.nama_atasan ? (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                          Atasan (1 Level): {item.nama_atasan}
                        </span>
                      ) : null}
                      {item.nama_acc_hc && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-semibold">
                          Diketahui HC: {item.nama_acc_hc}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-2 border-t border-slate-100">
                    <span className="text-[10px] font-mono text-slate-400 truncate">
                      📎 {item.nama_file || "Berkas SKD"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline shrink-0"
                    >
                      <Eye size={12} />
                      <span>Lihat Berkas SKD</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal Preview Detail & Lampiran Berkas Surat Keterangan Dokter */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center">
                  <FileHeart size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Detail Surat Keterangan Dokter
                  </h4>
                  <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                    Dilaporkan: {previewItem.tanggal_pengajuan} • {previewItem.status}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Faskes Penerbit
                  </span>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {previewItem.nama_faskes}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Dokter Pemeriksa
                  </span>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {previewItem.nama_dokter}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Periode Istirahat
                  </span>
                  <p className="font-bold font-mono tabular-nums text-primary mt-0.5">
                    {previewItem.tanggal_mulai} s/d {previewItem.tanggal_selesai}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Durasi Hari
                  </span>
                  <p className="font-bold font-mono tabular-nums text-slate-800 mt-0.5">
                    {previewItem.jumlah_hari} Hari Kalender
                  </p>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Diagnosa / Catatan Medis
                </span>
                <p className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-700 font-medium mt-1">
                  {previewItem.diagnosa}
                </p>
              </div>

              {/* Pratinjau Gambar Langsung jika File adalah Gambar (JPG/PNG) */}
              {previewItem.file_url && isImageFile(previewItem.file_url) && (
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 max-h-64 flex items-center justify-center">
                  <img
                    src={getSafeImageUrl(previewItem.file_url)}
                    alt="Lampiran Surat Sakit"
                    className="max-h-64 w-auto object-contain"
                  />
                </div>
              )}

              <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50/60 border border-blue-200/70 gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText size={18} className="text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">
                      {previewItem.nama_file || "Berkas_SKD"}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500 truncate">
                      Ukuran: {previewItem.ukuran_file || "-"} • Proxmox (uploads/surat-sakit)
                    </p>
                  </div>
                </div>
                {previewItem.file_url && (
                  <a
                    href={getSafeImageUrl(previewItem.file_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-dark text-white font-bold text-[11px] shrink-0 transition-colors"
                  >
                    <span>Buka Berkas</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors"
            >
              Tutup Pratinjau
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
