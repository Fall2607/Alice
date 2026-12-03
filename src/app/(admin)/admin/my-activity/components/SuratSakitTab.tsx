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
  Clock,
  ExternalLink,
  Users,
  UserCheck,
} from "lucide-react";
import Select, { type StylesConfig } from "react-select";
import DatePicker, { registerLocale } from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { id as idLocale } from "date-fns/locale/id";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { getSafeImageUrl } from "@/app/utils/imageUrl";

registerLocale("id", idLocale);

function formatYmd(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

interface SelectOption {
  readonly value: string;
  readonly label: string;
}

interface SuratSakitItem {
  readonly id: string;
  readonly karyawan_id: string;
  readonly nama_lengkap?: string;
  readonly nip?: string | null;
  readonly reported_by_id?: string | null;
  readonly nama_pelapor?: string | null;
  readonly delegasi_karyawan_id?: string | null;
  readonly nama_delegasi?: string | null;
  readonly is_delegasi_lembur?: boolean;
  readonly tanggal_mulai: string;
  readonly tanggal_selesai: string;
  readonly tanggal_kembali_kerja?: string | null;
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

interface EmployeeOption {
  readonly id: string;
  readonly nama_lengkap: string;
  readonly nip: string | null;
  readonly nama_level: string | null;
  readonly nama_jabatan: string | null;
  readonly nama_departemen: string | null;
}

interface ShiftCoverageInfo {
  readonly datesWithShift: ReadonlyArray<{
    readonly tanggal: string;
    readonly nama_shift: string;
    readonly jam_masuk: string;
    readonly jam_keluar: string;
    readonly is_cross_day: boolean;
  }>;
  readonly datesWithoutShift: readonly string[];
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
  const [restRange, setRestRange] = useState<[Date | null, Date | null]>([null, null]);
  const [returnWorkDate, setReturnWorkDate] = useState<Date | null>(null);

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

  const [selfKaryawanId, setSelfKaryawanId] = useState<string>("");
  const [selfName, setSelfName] = useState<string>("Diri Sendiri");
  const [canReportSubordinates, setCanReportSubordinates] = useState(false);
  const [subordinates, setSubordinates] = useState<readonly EmployeeOption[]>([]);
  const [delegationCandidates, setDelegationCandidates] = useState<readonly EmployeeOption[]>([]);
  const [targetKaryawanId, setTargetKaryawanId] = useState<string>("");
  const [delegasiKaryawanId, setDelegasiKaryawanId] = useState<string>("");
  const [isDelegasiLembur, setIsDelegasiLembur] = useState<boolean>(false);
  const [delegasiJamMulai, setDelegasiJamMulai] = useState<string>("");
  const [delegasiJamSelesai, setDelegasiJamSelesai] = useState<string>("");
  const [shiftCoverage, setShiftCoverage] = useState<ShiftCoverageInfo | null>(null);
  const [isCheckingShift, setIsCheckingShift] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchSuratSakitHistory = useCallback(async () => {
    try {
      const userString = localStorage.getItem("user");
      if (!userString) return;
      const user = JSON.parse(userString);
      if (!user.karyawan_id) return;

      const res = await fetch(
        `/api/surat-sakit?karyawan_id=${user.karyawan_id}&include_reported=true`,
        {
          cache: "no-store",
        }
      );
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

  const fetchReportingOptions = useCallback(async () => {
    try {
      const userString = localStorage.getItem("user");
      if (!userString) return;
      const user = JSON.parse(userString);
      if (!user.karyawan_id) return;

      setSelfKaryawanId(user.karyawan_id);
      setTargetKaryawanId((prev) => prev || user.karyawan_id);

      const res = await fetch(
        `/api/surat-sakit/options?karyawan_id=${user.karyawan_id}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      setSelfName(data.self?.nama_lengkap || user.nama_lengkap || "Diri Sendiri");
      setCanReportSubordinates(Boolean(data.canReportSubordinates));
      setSubordinates(Array.isArray(data.subordinates) ? data.subordinates : []);
      setDelegationCandidates(
        Array.isArray(data.delegationCandidates) ? data.delegationCandidates : []
      );
    } catch (error) {
      console.error("Gagal memuat opsi pelaporan surat sakit:", error);
    }
  }, []);

  useEffect(() => {
    fetchSuratSakitHistory();
    fetchReportingOptions();
  }, [fetchSuratSakitHistory, fetchReportingOptions]);

  const isReportingForSubordinate = Boolean(
    canReportSubordinates &&
      selfKaryawanId &&
      targetKaryawanId &&
      targetKaryawanId !== selfKaryawanId
  );

  useEffect(() => {
    if (
      !isReportingForSubordinate ||
      !isDelegasiLembur ||
      !selfKaryawanId ||
      !targetKaryawanId ||
      !formState.tanggal_mulai ||
      !formState.tanggal_selesai
    ) {
      setShiftCoverage(null);
      return;
    }

    const controller = new AbortController();
    setIsCheckingShift(true);
    fetch(
      `/api/surat-sakit/options?karyawan_id=${encodeURIComponent(selfKaryawanId)}&target_karyawan_id=${encodeURIComponent(targetKaryawanId)}&tanggal_mulai=${encodeURIComponent(formState.tanggal_mulai)}&tanggal_selesai=${encodeURIComponent(formState.tanggal_selesai)}`,
      { signal: controller.signal, cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.shiftCoverage) {
          setShiftCoverage(data.shiftCoverage);
        }
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          console.error("Gagal memeriksa jadwal shift:", err);
        }
      })
      .finally(() => setIsCheckingShift(false));

    return () => controller.abort();
  }, [
    isReportingForSubordinate,
    isDelegasiLembur,
    selfKaryawanId,
    targetKaryawanId,
    formState.tanggal_mulai,
    formState.tanggal_selesai,
  ]);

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
    const start = new Date(`${formState.tanggal_mulai}T00:00:00`);
    const end = new Date(`${formState.tanggal_selesai}T00:00:00`);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return null;
    const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  }, [formState.tanggal_mulai, formState.tanggal_selesai]);

  const tanggalKembaliKerja = useMemo(() => {
    return returnWorkDate ? formatYmd(returnWorkDate) : "";
  }, [returnWorkDate]);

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
        text: "Pilih tanggal istirahat sakit terlebih dahulu.",
      });
      return;
    }

    if (!tanggalKembaliKerja) {
      setFeedbackMsg({
        type: "error",
        text: "Pilih tanggal kembali kerja terlebih dahulu.",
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

    const effectiveTargetId =
      canReportSubordinates && targetKaryawanId ? targetKaryawanId : user.karyawan_id;
    const isSubordinateMode = effectiveTargetId !== user.karyawan_id;

    if (isSubordinateMode && !delegasiKaryawanId) {
      setFeedbackMsg({
        type: "error",
        text: "Pilih karyawan delegasi pengganti terlebih dahulu sebelum mengirim laporan.",
      });
      return;
    }

    if (
      isSubordinateMode &&
      isDelegasiLembur &&
      shiftCoverage &&
      shiftCoverage.datesWithoutShift.length > 0 &&
      (!delegasiJamMulai || !delegasiJamSelesai)
    ) {
      setFeedbackMsg({
        type: "error",
        text: "Isi jam mulai dan jam selesai lembur manual karena karyawan belum memiliki jadwal shift pada tanggal tersebut.",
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
          karyawan_id: effectiveTargetId,
          reported_by_id: user.karyawan_id,
          delegasi_karyawan_id: isSubordinateMode ? delegasiKaryawanId : null,
          is_delegasi_lembur: isSubordinateMode ? isDelegasiLembur : false,
          delegasi_jam_mulai:
            isSubordinateMode && isDelegasiLembur ? delegasiJamMulai || null : null,
          delegasi_jam_selesai:
            isSubordinateMode && isDelegasiLembur ? delegasiJamSelesai || null : null,
          jenis_faskes: formState.jenis_faskes,
          nama_faskes: formState.nama_faskes,
          nama_dokter: formState.nama_dokter,
          tanggal_mulai: formState.tanggal_mulai,
          tanggal_selesai: formState.tanggal_selesai,
          tanggal_kembali_kerja: tanggalKembaliKerja || null,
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
      setRestRange([null, null]);
      setReturnWorkDate(null);
      setTargetKaryawanId(user.karyawan_id);
      setDelegasiKaryawanId("");
      setIsDelegasiLembur(false);
      setDelegasiJamMulai("");
      setDelegasiJamSelesai("");
      setShiftCoverage(null);
      setUploadedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await fetchSuratSakitHistory();

      setFeedbackMsg({
        type: "success",
        text:
          saveData.message ||
          "Surat Sakit berhasil dikirim! Jadwal pada tanggal tersebut telah otomatis diplot sebagai Sakit.",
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
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-primary-dark tracking-tight flex items-center gap-2.5">
              <FileHeart className="text-primary" size={21} />
              <span>Pelaporan &amp; Unggah Surat Keterangan Sakit</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Lampirkan surat keterangan dokter sesuai periode istirahat medis.
            </p>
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

            {/* Selector Pelaporan Untuk (Koordinator & Supervisor) */}
            {canReportSubordinates && (
              <fieldset className="fieldset bg-slate-50/80 border border-slate-200 rounded-2xl p-4">
                <legend className="fieldset-legend text-xs font-bold text-slate-700 px-1 flex items-center gap-1.5">
                  <Users size={14} className="text-[#0173b6]" />
                  <span>Laporkan Surat Sakit Untuk</span>
                </legend>
                <Select<SelectOption, false>
                  instanceId="target-karyawan-select"
                  options={[
                    { value: selfKaryawanId, label: `Diri Sendiri (${selfName})` },
                    ...subordinates.map((sub) => ({
                      value: sub.id,
                      label: `${sub.nama_lengkap}${sub.nip ? ` (${sub.nip})` : ""}${
                        sub.nama_level ? ` — ${sub.nama_level}` : ""
                      }`,
                    })),
                  ]}
                  value={
                    targetKaryawanId === selfKaryawanId || !targetKaryawanId
                      ? { value: selfKaryawanId, label: `Diri Sendiri (${selfName})` }
                      : (() => {
                          const found = subordinates.find((s) => s.id === targetKaryawanId);
                          return found
                            ? {
                                value: found.id,
                                label: `${found.nama_lengkap}${
                                  found.nip ? ` (${found.nip})` : ""
                                }${found.nama_level ? ` — ${found.nama_level}` : ""}`,
                              }
                            : { value: selfKaryawanId, label: `Diri Sendiri (${selfName})` };
                        })()
                  }
                  onChange={(opt) => {
                    const nextId = opt?.value || selfKaryawanId;
                    setTargetKaryawanId(nextId);
                    if (nextId === selfKaryawanId || nextId === delegasiKaryawanId) {
                      setDelegasiKaryawanId("");
                    }
                  }}
                  styles={selectStyles}
                  isSearchable
                />
              </fieldset>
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

            {/* Baris 3: Tanggal Istirahat (Range) & Tanggal Kembali Kerja */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar size={13} className="text-primary" />
                  <span>Tanggal Istirahat (Sakit)</span>
                  <span className="text-rose-500">*</span>
                </label>
                <DatePicker
                  selectsRange
                  startDate={restRange[0]}
                  endDate={restRange[1]}
                  onChange={(update: [Date | null, Date | null]) => {
                    const [start, end] = update;
                    setRestRange([start, end]);
                    if (!start) {
                      setFormState((prev) => ({
                        ...prev,
                        tanggal_mulai: "",
                        tanggal_selesai: "",
                      }));
                      return;
                    }
                    const startStr = formatYmd(start);
                    const endStr = end ? formatYmd(end) : startStr;
                    setFormState((prev) => ({
                      ...prev,
                      tanggal_mulai: startStr,
                      tanggal_selesai: endStr,
                    }));
                  }}
                  locale="id"
                  dateFormat="dd MMM yyyy"
                  isClearable
                  placeholderText="Pilih 1 tanggal atau rentang tanggal..."
                  wrapperClassName="w-full"
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-mono tabular-nums"
                />
                <p className="text-[11px] text-slate-500">
                  Klik 1 tanggal untuk 1 hari sakit, atau klik tanggal awal &amp; akhir untuk rentang istirahat.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar size={13} className="text-emerald-600" />
                  <span>Tanggal Kembali Kerja</span>
                  <span className="text-rose-500">*</span>
                </label>
                <DatePicker
                  selected={returnWorkDate}
                  onChange={(date: Date | null) => setReturnWorkDate(date)}
                  minDate={
                    formState.tanggal_selesai
                      ? (() => {
                          const d = new Date(`${formState.tanggal_selesai}T00:00:00`);
                          d.setDate(d.getDate() + 1);
                          return d;
                        })()
                      : undefined
                  }
                  locale="id"
                  dateFormat="dd MMM yyyy"
                  isClearable
                  placeholderText="Pilih tanggal kembali kerja..."
                  wrapperClassName="w-full"
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-mono tabular-nums"
                />
                <p className="text-[11px] text-slate-500">
                  Pilih manual sesuai jadwal masuk kembali (mis. bila ada lepas/libur setelah sakit).
                </p>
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

            {/* Panel Delegasi & Opsi Lembur (Saat Koor/SPV Melaporkan Bawahan) */}
            {isReportingForSubordinate && (
              <div className="p-4 sm:p-5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <UserCheck size={14} className="text-[#0173b6]" />
                      <span>Delegasi Pengganti &amp; Pengaturan Lembur</span>
                    </h3>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Pilih rekan pengganti untuk meng-cover tugas karyawan yang sakit dan tentukan apakah dihitung sebagai lembur.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Delegasi Kepada <span className="text-rose-500">*</span>
                  </label>
                  <Select<SelectOption, false>
                    instanceId="delegasi-karyawan-select"
                    placeholder="Pilih karyawan pengganti..."
                    options={delegationCandidates
                      .filter((cand) => cand.id !== targetKaryawanId)
                      .map((cand) => ({
                        value: cand.id,
                        label: `${cand.nama_lengkap}${cand.nip ? ` (${cand.nip})` : ""}${
                          cand.nama_jabatan ? ` — ${cand.nama_jabatan}` : ""
                        }`,
                      }))}
                    value={
                      (() => {
                        const found = delegationCandidates.find(
                          (c) => c.id === delegasiKaryawanId
                        );
                        return found
                          ? {
                              value: found.id,
                              label: `${found.nama_lengkap}${
                                found.nip ? ` (${found.nip})` : ""
                              }${found.nama_jabatan ? ` — ${found.nama_jabatan}` : ""}`,
                            }
                          : null;
                      })()
                    }
                    onChange={(opt) => setDelegasiKaryawanId(opt?.value || "")}
                    styles={selectStyles}
                    isSearchable
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700">
                    Status Lembur Delegasi
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsDelegasiLembur(false)}
                      className={`btn min-h-[44px] rounded-xl text-xs font-bold transition-all active:scale-[0.98] ${
                        !isDelegasiLembur
                          ? "btn-neutral text-white"
                          : "btn-outline border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      Tidak Dijadikan Lembur
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsDelegasiLembur(true)}
                      className={`btn min-h-[44px] rounded-xl text-xs font-bold transition-all active:scale-[0.98] ${
                        isDelegasiLembur
                          ? "bg-[#0173b6] hover:bg-[#05445e] text-white border-[#0173b6]"
                          : "btn-outline border-slate-200 bg-white text-slate-700 hover:bg-sky-50"
                      }`}
                    >
                      Jadikan Lembur (Masuk Ajuan Lembur)
                    </button>
                  </div>
                </div>

                {isDelegasiLembur && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3 text-xs">
                    {isCheckingShift ? (
                      <div className="flex items-center gap-2 text-slate-500">
                        <Loader2 size={14} className="animate-spin text-[#0173b6]" />
                        <span>Memeriksa jadwal shift karyawan yang sakit...</span>
                      </div>
                    ) : shiftCoverage ? (
                      <>
                        {shiftCoverage.datesWithShift.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="font-bold text-emerald-700">
                              Jam lembur otomatis mengikuti jadwal shift:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {shiftCoverage.datesWithShift.map((s) => (
                                <span
                                  key={s.tanggal}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono tabular-nums text-[11px] font-semibold"
                                >
                                  {s.tanggal}: {s.nama_shift} ({s.jam_masuk.slice(0, 5)}–
                                  {s.jam_keluar.slice(0, 5)})
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {shiftCoverage.datesWithoutShift.length > 0 && (
                          <div className="space-y-2.5 pt-1">
                            <p className="font-bold text-amber-700">
                              Tanggal tanpa jadwal shift ({shiftCoverage.datesWithoutShift.join(", ")}). Isi jam lembur manual:
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">
                                  Jam Mulai Lembur
                                </label>
                                <input
                                  type="time"
                                  value={delegasiJamMulai}
                                  onChange={(e) => setDelegasiJamMulai(e.target.value)}
                                  className="w-full px-3 py-2 min-h-[42px] bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums font-bold text-slate-800"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-600">
                                  Jam Selesai Lembur
                                </label>
                                <input
                                  type="time"
                                  value={delegasiJamSelesai}
                                  onChange={(e) => setDelegasiJamSelesai(e.target.value)}
                                  className="w-full px-3 py-2 min-h-[42px] bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums font-bold text-slate-800"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-slate-500">
                        Isi tanggal mulai dan selesai sakit untuk mendeteksi jam shift otomatis.
                      </p>
                    )}
                  </div>
                )}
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
                        {item.tanggal_mulai === item.tanggal_selesai
                          ? new Date(item.tanggal_mulai).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : `${new Date(item.tanggal_mulai).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                            })} – ${new Date(item.tanggal_selesai).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}`}{" "}
                        ({item.jumlah_hari} Hari)
                      </p>
                      {item.tanggal_kembali_kerja && (
                        <p className="text-[10px] font-mono tabular-nums text-emerald-700 font-semibold mt-0.5">
                          Kembali kerja:{" "}
                          {new Date(`${item.tanggal_kembali_kerja}T00:00:00`).toLocaleDateString(
                            "id-ID",
                            { day: "numeric", month: "short", year: "numeric" }
                          )}
                        </p>
                      )}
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
                      {item.karyawan_id !== selfKaryawanId && item.nama_lengkap && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-50 text-[#0173b6] border border-sky-200/70 font-bold">
                          Untuk: {item.nama_lengkap}
                        </span>
                      )}
                      {item.nama_delegasi && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/70 font-semibold">
                          Delegasi: {item.nama_delegasi}
                          {item.is_delegasi_lembur ? " (Lembur)" : ""}
                        </span>
                      )}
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
