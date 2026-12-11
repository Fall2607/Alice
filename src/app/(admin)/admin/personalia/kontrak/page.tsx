"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}
import {
  KaryawanKontrakItem,
} from "@/app/data/penilaianKinerjaData";
import FormPenilaianKinerjaView, {
  FormAssessmentData,
} from "@/app/components/admin/FormPenilaianKinerjaView";
import SearchableSelect from "@/app/components/admin/SearchableSelect";
import Pagination from "@/app/components/admin/Pagination";
import {
  showSuccessToast,
  showInfoToast,
  showErrorToast,
} from "@/app/components/admin/Alert";
import {
  FileSignature,
  Search,
  Send,
  Mail,
  Copy,
  ExternalLink,
  CheckCircle2,
  Clock,
  X,
  Check,
  AlertTriangle,
  RotateCcw,
  Calendar,
  FileText,
  Loader2,
  Pencil,
  Eye,
  BadgeCheck,
  MoreVertical,
} from "lucide-react";

type FormOption = { value: string; label: string };

const LEVEL_OPTIONS: FormOption[] = [
  { value: "all", label: "Semua Level" },
  { value: "Staff", label: "Staff (Penilai: Koordinator)" },
  { value: "Koordinator", label: "Koordinator (Penilai: SPV)" },
  { value: "Kanit", label: "Kanit / Kepala Unit" },
  { value: "SPV", label: "SPV (Penilai: Direktur)" },
  { value: "Manager", label: "Manager / Kabid / Direktur" },
];

const STATUS_OPTIONS: FormOption[] = [
  { value: "all", label: "Semua Status" },
  { value: "BELUM_DINILAI", label: "Belum Dilakukan Penilaian" },
  { value: "SELESAI", label: "Sudah Dinilai" },
  { value: "DITINDAKLANJUTI", label: "Sudah Ditindaklanjuti HC" },
];

const URGENCY_OPTIONS: FormOption[] = [
  { value: "all", label: "Semua Status Kontrak" },
  { value: "EXPIRED", label: "Sudah Habis Kontrak" },
  { value: "UPCOMING", label: "Akan Habis (≤ 1 Bulan)" },
];

function parseLocalDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  const dateOnly = dateStr.split("T")[0];
  const parts = dateOnly.split("-").map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return null;
}

function formatTanggalKontrak(dateStr: string | null | undefined): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return "-";
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatSisaHariText(sisaHari: number): string {
  if (sisaHari < 0) return `lewat ${Math.abs(sisaHari)} hari`;
  if (sisaHari === 0) return "habis hari ini";
  return `${sisaHari} hari lagi`;
}

function addYearsToDateStr(dateStr: string, years: number): string {
  const parsed = parseLocalDate(dateStr) || new Date();
  const next = new Date(parsed);
  next.setFullYear(next.getFullYear() + years);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, "0");
  const d = String(next.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isHCOrAdminRole(role?: string | null): boolean {
  const userRole = (role || "").toLowerCase().trim();
  return (
    userRole === "admin" ||
    userRole === "superadmin" ||
    userRole.includes("admin") ||
    userRole.includes("hrd") ||
    userRole === "hc" ||
    userRole === "human capital"
  );
}

const getInitials = (name: string): string => {
  if (!name) return "??";
  const parts = name.trim().split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function KontrakPegawaiPage() {
  const [karyawanList, setKaryawanList] = useState<readonly KaryawanKontrakItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLevel, setSelectedLevel] = useState<FormOption | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<FormOption | null>(null);
  const [selectedUrgency, setSelectedUrgency] = useState<FormOption | null>(null);

  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [activeKaryawanForm, setActiveKaryawanForm] =
    useState<KaryawanKontrakItem | null>(null);
  const [isFormReadOnly, setIsFormReadOnly] = useState(false);
  const [isSavingForm, setIsSavingForm] = useState(false);

  const [currentUserInfo, setCurrentUserInfo] = useState<{
    isHCAdmin: boolean;
    karyawanId: string;
    name: string;
  }>({ isHCAdmin: false, karyawanId: "", name: "" });

  const [blastModalData, setBlastModalData] = useState<{
    readonly items: readonly KaryawanKontrakItem[];
    readonly isOpen: boolean;
  }>({
    items: [],
    isOpen: false,
  });
  const [isSendingBlast, setIsSendingBlast] = useState(false);

  const [tindakLanjutTarget, setTindakLanjutTarget] =
    useState<KaryawanKontrakItem | null>(null);
  const [tindakLanjutKeputusan, setTindakLanjutKeputusan] = useState<
    "PERPANJANG_KONTRAK" | "ANGKAT_TETAP" | "TIDAK_LANJUT"
  >("PERPANJANG_KONTRAK");
  const [tindakLanjutDurasi, setTindakLanjutDurasi] = useState<number>(1);
  const [tindakLanjutTanggalBaru, setTindakLanjutTanggalBaru] = useState<string>("");
  const [tindakLanjutCatatan, setTindakLanjutCatatan] = useState<string>("");
  const [isSubmittingTindakLanjut, setIsSubmittingTindakLanjut] = useState(false);

  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadKontrakList = async (showSpinner = true) => {
    if (showSpinner) setIsLoading(true);
    setLoadError(null);
    try {
      let isHCAdmin = false;
      let karyawanId = "";
      let userName = "";
      try {
        const userStr = localStorage.getItem("user");
        if (userStr) {
          const parsedUser = JSON.parse(userStr) as {
            role?: string;
            karyawan_id?: string;
            name?: string;
          };
          isHCAdmin = isHCOrAdminRole(parsedUser?.role);
          karyawanId = parsedUser?.karyawan_id || "";
          userName = parsedUser?.name || "";
        }
      } catch {
        isHCAdmin = false;
        karyawanId = "";
        userName = "";
      }

      setCurrentUserInfo({ isHCAdmin, karyawanId, name: userName });

      if (!isHCAdmin && !karyawanId) {
        setKaryawanList([]);
        return;
      }

      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
      const url = isHCAdmin
        ? `${apiBase}/karyawan/kontrak`
        : `${apiBase}/karyawan/kontrak?superior_id=${encodeURIComponent(karyawanId)}`;

      const res = await fetch(url, { cache: "no-store" });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || "Gagal memuat data kontrak pegawai.");
      }
      setKaryawanList(Array.isArray(payload) ? payload : []);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memuat data kontrak pegawai.";
      setLoadError(msg);
      showErrorToast(msg);
    } finally {
      if (showSpinner) setIsLoading(false);
    }
  };

  useEffect(() => {
    loadKontrakList(true);
  }, []);

  // GSAP: Animasi entrance halus saat halaman pertama kali dimuat
  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      tl.from(".kontrak-header", {
        y: -16,
        opacity: 0,
        duration: 0.45,
        clearProps: "all",
      })
        .from(
          ".kontrak-kpi-card",
          {
            y: 14,
            opacity: 0,
            duration: 0.4,
            stagger: 0.05,
            clearProps: "all",
          },
          "-=0.25"
        )
        .from(
          ".kontrak-filter",
          {
            y: 12,
            opacity: 0,
            duration: 0.35,
            clearProps: "all",
          },
          "-=0.2"
        )
        .from(
          [".kontrak-title-bar", ".kontrak-table-wrap"],
          {
            y: 16,
            opacity: 0,
            duration: 0.4,
            stagger: 0.08,
            clearProps: "all",
          },
          "-=0.2"
        );
    },
    { scope: containerRef }
  );

  // Overall Statistics for KPI Ribbon
  const stats = useMemo(() => {
    const total = karyawanList.length;
    const expiredCount = karyawanList.filter((k) => k.sisa_hari < 0).length;
    const waitingCount = karyawanList.filter(
      (k) => k.statusPenilaian === "BELUM_DINILAI"
    ).length;
    const doneCount = karyawanList.filter((k) => k.statusPenilaian === "SELESAI").length;

    return {
      total,
      expiredCount,
      waitingCount,
      doneCount,
    };
  }, [karyawanList]);

  // Filter dan sort dari tanggal habis kontrak paling awal (ascending)
  const sortedAndFilteredList = useMemo(() => {
    return karyawanList
      .filter((k) => {
        const term = searchTerm.toLowerCase();
        const searchMatch =
          k.nama_lengkap.toLowerCase().includes(term) ||
          k.nip.toLowerCase().includes(term) ||
          k.unit.toLowerCase().includes(term) ||
          k.jabatan.toLowerCase().includes(term) ||
          k.penilai.nama.toLowerCase().includes(term) ||
          k.penilai.jabatan.toLowerCase().includes(term);

        if (!searchMatch) return false;

        if (selectedLevel && selectedLevel.value !== "all" && k.level !== selectedLevel.value) {
          return false;
        }

        if (selectedStatus && selectedStatus.value !== "all") {
          if (selectedStatus.value === "DITINDAKLANJUTI") {
            if (!k.isDitindaklanjuti) return false;
          } else if (k.statusPenilaian !== selectedStatus.value) {
            return false;
          }
        }

        if (selectedUrgency && selectedUrgency.value === "EXPIRED" && k.sisa_hari >= 0) {
          return false;
        }
        if (selectedUrgency && selectedUrgency.value === "UPCOMING" && k.sisa_hari < 0) {
          return false;
        }

        return true;
      })
      .sort((a, b) => a.sisa_hari - b.sisa_hari);
  }, [karyawanList, searchTerm, selectedLevel, selectedStatus, selectedUrgency]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedLevel, selectedStatus, selectedUrgency]);

  const itemOffset = (currentPage - 1) * itemsPerPage;
  const currentItems = sortedAndFilteredList.slice(itemOffset, itemOffset + itemsPerPage);
  const totalPages = Math.ceil(sortedAndFilteredList.length / itemsPerPage);

  // GSAP: Animasi mikro-transisi halus untuk baris tabel saat data/halaman berganti
  useGSAP(
    () => {
      gsap.from(".kontrak-row-item", {
        y: 8,
        opacity: 0,
        duration: 0.28,
        stagger: 0.025,
        ease: "power2.out",
        clearProps: "all",
      });
    },
    { scope: containerRef, dependencies: [currentPage, currentItems] }
  );

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyMagicLink = (token: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const url = `${window.location.origin}/penilaian-kinerja/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    showSuccessToast("Tautan Magic Link Penilaian berhasil disalin.");
    setTimeout(() => {
      setCopiedToken(null);
    }, 2500);
  };

  const handleOpenSingleBlast = (k: KaryawanKontrakItem) => {
    setBlastModalData({
      items: [k],
      isOpen: true,
    });
  };

  const handleOpenBulkBlast = () => {
    const selectedItems = karyawanList.filter((k) => selectedIds.includes(k.id));
    if (selectedItems.length === 0) {
      showInfoToast("Pilih minimal 1 karyawan untuk dikirimkan link evaluasi.");
      return;
    }
    setBlastModalData({
      items: selectedItems,
      isOpen: true,
    });
  };

  const handleExecuteBlast = async () => {
    const idsToUpdate = blastModalData.items.map((k) => k.id);
    if (idsToUpdate.length === 0) return;

    setIsSendingBlast(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
      const res = await fetch(`${apiBase}/karyawan/kontrak/blast`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ karyawan_ids: idsToUpdate }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || "Gagal memperbarui status kirim link.");
      }

      showSuccessToast(
        `Magic link berhasil dikirimkan & dicatat untuk ${blastModalData.items.length} pimpinan penilai.`
      );
      setBlastModalData({ items: [], isOpen: false });
      setSelectedIds([]);
      await loadKontrakList(false);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal mengirim tautan evaluasi."
      );
    } finally {
      setIsSendingBlast(false);
    }
  };

  const handleSaveForm = async (resultData: FormAssessmentData) => {
    if (!activeKaryawanForm) return;

    setIsSavingForm(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
      const res = await fetch(`${apiBase}/karyawan/kontrak/evaluasi`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          karyawan_id: activeKaryawanForm.id,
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
          sumberPenilaian: "DASHBOARD",
          dinilaiOlehId: currentUserInfo.karyawanId || null,
          dinilaiOlehNama:
            currentUserInfo.name || activeKaryawanForm.penilai.nama,
          isHCAdmin: currentUserInfo.isHCAdmin,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || "Gagal menyimpan evaluasi kinerja.");
      }

      showSuccessToast(
        `Hasil penilaian kinerja ${activeKaryawanForm.nama_lengkap} berhasil disimpan permanen.`
      );
      setActiveKaryawanForm(null);
      setIsFormReadOnly(false);
      await loadKontrakList(false);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menyimpan evaluasi kinerja."
      );
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleOpenTindakLanjut = (employee: KaryawanKontrakItem) => {
    const recTipe = employee.hasil?.rekomendasi?.tipe;
    const defaultKeputusan =
      recTipe === "TETAP"
        ? "ANGKAT_TETAP"
        : recTipe === "TIDAK_LANJUT"
        ? "TIDAK_LANJUT"
        : "PERPANJANG_KONTRAK";
    const defaultDurasi = employee.hasil?.kontrakTahun || 1;
    setTindakLanjutTarget(employee);
    setTindakLanjutKeputusan(defaultKeputusan);
    setTindakLanjutDurasi(defaultDurasi);
    setTindakLanjutTanggalBaru(
      addYearsToDateStr(employee.tgl_selesai_kontrak, defaultDurasi)
    );
    setTindakLanjutCatatan(employee.hasil?.catatanSaran || "");
  };

  const handleExecuteTindakLanjut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tindakLanjutTarget) return;

    setIsSubmittingTindakLanjut(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
      const res = await fetch(`${apiBase}/karyawan/kontrak/tindak-lanjut`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          karyawan_id: tindakLanjutTarget.id,
          evaluasi_id: tindakLanjutTarget.evaluasiId,
          jenis_keputusan: tindakLanjutKeputusan,
          tanggal_kontrak_baru:
            tindakLanjutKeputusan === "PERPANJANG_KONTRAK"
              ? tindakLanjutTanggalBaru
              : null,
          durasi_tahun:
            tindakLanjutKeputusan === "PERPANJANG_KONTRAK"
              ? tindakLanjutDurasi
              : undefined,
          catatan: tindakLanjutCatatan,
          diproses_oleh_id: currentUserInfo.karyawanId || null,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || "Gagal memproses tindak lanjut kontrak.");
      }

      showSuccessToast(
        payload?.message || "Keputusan tindak lanjut kontrak berhasil diterapkan."
      );
      setTindakLanjutTarget(null);
      await loadKontrakList(false);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memproses tindak lanjut kontrak."
      );
    } finally {
      setIsSubmittingTindakLanjut(false);
    }
  };

  const hasActiveFilters = Boolean(
    searchTerm ||
      (selectedLevel && selectedLevel.value !== "all") ||
      (selectedStatus && selectedStatus.value !== "all") ||
      (selectedUrgency && selectedUrgency.value !== "all")
  );

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedLevel(null);
    setSelectedStatus(null);
    setSelectedUrgency(null);
  };

  return (
    <div ref={containerRef} className="p-8 font-sans min-h-screen space-y-6">
      {/* 1. Header Halaman (Identik dengan Manajemen Pegawai) */}
      <div className="kontrak-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1 text-primary font-bold uppercase tracking-wider text-xs">
            <FileSignature size={15} />
            <span>Direktori SDM &amp; Personalia</span>
          </div>
          <h1 className="text-3xl font-bold text-primary-dark tracking-tight">
            Monitoring Masa Kontrak Pegawai (PKWT)
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1 max-w-2xl">
            Daftar pegawai dengan masa kontrak yang sudah berakhir dan yang akan berakhir dalam 1 bulan ke depan, diurutkan dari tanggal habis kontrak paling awal.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenBulkBlast}
            disabled={selectedIds.length === 0}
            className={`inline-flex items-center gap-2 font-bold py-2.5 px-5 rounded-xl shadow-xs transition-all active:scale-[0.98] text-xs uppercase tracking-wider min-h-[44px] ${
              selectedIds.length > 0
                ? "bg-primary hover:bg-primary-dark text-white cursor-pointer"
                : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
            }`}
          >
            <Send size={16} />
            <span>Blast Magic Link</span>
            {selectedIds.length > 0 && (
              <span className="badge badge-sm bg-white text-[#0173b6] font-mono tabular-nums font-bold">
                {selectedIds.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 2. Compact Inline KPI Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="kontrak-kpi-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total PKWT Dimonitor</p>
            <p className="text-xl font-black text-slate-800 font-mono tabular-nums mt-0.5">
              {stats.total} <span className="text-xs font-semibold text-slate-400 font-sans">Pegawai</span>
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">Habis &amp; &le; 1 bulan ke depan</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0173b6] flex items-center justify-center font-bold">
            <Calendar size={20} />
          </div>
        </div>

        <div className="kontrak-kpi-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-500">Sudah Habis Kontrak</p>
            <p className="text-xl font-black text-rose-600 font-mono tabular-nums mt-0.5">
              {stats.expiredCount} <span className="text-xs font-semibold text-rose-400 font-sans">Pegawai</span>
            </p>
            <p className="text-[10px] text-rose-600 font-medium mt-0.5">Perlu keputusan perpanjangan</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <AlertTriangle size={20} />
          </div>
        </div>

        <div className="kontrak-kpi-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-500">Belum Dinilai</p>
            <p className="text-xl font-black text-amber-600 font-mono tabular-nums mt-0.5">
              {stats.waitingCount} <span className="text-xs font-semibold text-amber-400 font-sans">Pegawai</span>
            </p>
            <p className="text-[10px] text-amber-700 font-medium mt-0.5">Siap dinilai penilai/HC</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Clock size={20} />
          </div>
        </div>

        <div className="kontrak-kpi-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Evaluasi Selesai</p>
            <p className="text-xl font-black text-emerald-600 font-mono tabular-nums mt-0.5">
              {stats.doneCount} <span className="text-xs font-semibold text-emerald-500 font-sans">Pegawai</span>
            </p>
            <p className="text-[10px] text-emerald-700 font-medium mt-0.5">Form nilai terverifikasi</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 size={20} />
          </div>
        </div>
      </div>

      {/* 3. Filter Section (Identik dengan Manajemen Pegawai) */}
      <div className="kontrak-filter bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Filter &amp; Pencarian Pegawai
          </span>
          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-dark transition-colors"
            >
              <RotateCcw size={13} />
              <span>Reset Filter</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Input Search NIP / Nama */}
          <div className="relative lg:col-span-2">
            <input
              type="text"
              placeholder="Cari NIP, nama pegawai, unit kerja, atau atasan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2.5 bg-slate-50/80 border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={15}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter Level */}
          <div>
            <SearchableSelect
              options={LEVEL_OPTIONS}
              value={selectedLevel}
              onChange={(val) => setSelectedLevel(val as FormOption | null)}
              placeholder="Semua Level"
            />
          </div>

          {/* Filter Status */}
          <div>
            <SearchableSelect
              options={STATUS_OPTIONS}
              value={selectedStatus}
              onChange={(val) => setSelectedStatus(val as FormOption | null)}
              placeholder="Semua Status"
            />
          </div>

          {/* Filter Sisa Waktu */}
          <div>
            <SearchableSelect
              options={URGENCY_OPTIONS}
              value={selectedUrgency}
              onChange={(val) => setSelectedUrgency(val as FormOption | null)}
              placeholder="Semua Sisa Waktu"
            />
          </div>
        </div>
      </div>



      {/* 4. Baris Judul Tabel (Identik dengan Manajemen Pegawai) */}
      <div className="kontrak-title-bar flex items-center justify-between">
        <h2 className="text-xl font-bold text-primary-dark">
          Daftar Kontrak Pegawai
        </h2>
        <span className="text-xs font-semibold text-slate-500">
          Total <strong className="font-mono tabular-nums text-slate-800">{sortedAndFilteredList.length}</strong> pegawai
        </span>
      </div>

      {/* 5. Tabel Utama Eksekutif (Identik dengan Manajemen Pegawai) */}
      <div className="kontrak-table-wrap overflow-hidden rounded-2xl border border-slate-200/80 shadow-xs bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="text-xs text-white uppercase bg-primary-dark font-semibold">
              <tr>
                <th scope="col" className="px-6 py-3.5 w-12 text-center text-white">
                  <input
                    type="checkbox"
                    checked={
                      currentItems.length > 0 &&
                      currentItems.every((k) => selectedIds.includes(k.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        const newIds = Array.from(
                          new Set([...selectedIds, ...currentItems.map((k) => k.id)])
                        );
                        setSelectedIds(newIds);
                      } else {
                        setSelectedIds(
                          selectedIds.filter((id) => !currentItems.some((k) => k.id === id))
                        );
                      }
                    }}
                    className="checkbox checkbox-primary checkbox-sm rounded-md border-white/40"
                  />
                </th>
                <th scope="col" className="px-6 py-3.5 text-white">Nama Pegawai</th>
                <th scope="col" className="px-6 py-3.5 text-white">Level &amp; Jabatan</th>
                <th scope="col" className="px-6 py-3.5 text-white">Status Masa Kontrak</th>
                <th scope="col" className="px-6 py-3.5 text-white">Atasan Penilai</th>
                <th scope="col" className="px-6 py-3.5 text-center text-white">Status Evaluasi</th>
                <th scope="col" className="px-6 py-3.5 text-center text-white">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-slate-500 space-y-2">
                    <Loader2 className="animate-spin h-8 w-8 text-primary mx-auto" />
                    <p className="text-xs font-bold">Memuat data kontrak pegawai...</p>
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-rose-600 space-y-2">
                    <AlertTriangle size={32} className="mx-auto" />
                    <p className="text-xs font-bold">{loadError}</p>
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-slate-400 space-y-2">
                    <FileText size={36} className="mx-auto text-slate-300" />
                    <p className="font-bold text-slate-700">
                      {karyawanList.length === 0
                        ? "Tidak ada kontrak pegawai yang habis atau akan habis dalam 1 bulan ke depan."
                        : "Tidak ada data pegawai yang sesuai"}
                    </p>
                    {karyawanList.length > 0 && (
                      <p className="text-xs text-slate-400">
                        Ubah kata kunci pencarian atau sesuaikan filter di atas.
                      </p>
                    )}
                  </td>
                </tr>
              ) : (
                currentItems.map((employee) => {
                  const isSelected = selectedIds.includes(employee.id);
                  const isExpired = employee.sisa_hari < 0;
                  const isToday = employee.sisa_hari === 0;
                  const initials = getInitials(employee.nama_lengkap);

                  return (
                    <tr
                      key={employee.id}
                      className={`kontrak-row-item hover:bg-slate-50/80 transition-colors border-b border-slate-100 last:border-b-0 ${
                        isSelected ? "bg-blue-50/70" : ""
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="px-6 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(employee.id)}
                          className="checkbox checkbox-primary checkbox-sm rounded-md"
                        />
                      </td>

                      {/* Kolom Pegawai (Avatar Inisial + Nama + NIP) */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary font-bold text-xs border border-blue-200/60 flex items-center justify-center shrink-0 shadow-xs">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm leading-snug">
                              {employee.gelar_depan ? `${employee.gelar_depan} ` : ""}
                              {employee.nama_lengkap}
                              {employee.gelar_belakang ? `, ${employee.gelar_belakang}` : ""}
                            </p>
                            <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                              NIP: {employee.nip} &bull; {employee.unit}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Level & Jabatan */}
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">{employee.jabatan}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span
                            className={`badge badge-sm font-bold uppercase text-[9px] ${
                              employee.level === "SPV"
                                ? "bg-purple-100 text-purple-800 border-purple-200"
                                : employee.level === "Koordinator"
                                ? "bg-indigo-100 text-indigo-800 border-indigo-200"
                                : "bg-blue-100 text-[#0173b6] border-blue-200"
                            }`}
                          >
                            {employee.level}
                          </span>
                          {employee.hasSubordinates && (
                            <span className="badge badge-warning badge-xs font-semibold text-[9px]">
                              + Manajerial
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status Masa Kontrak */}
                      <td className="px-6 py-4 font-mono tabular-nums">
                        <div className="flex items-center gap-2">
                          {isExpired ? (
                            <span className="badge badge-error badge-sm text-white font-black font-mono tabular-nums shadow-2xs gap-1">
                              <AlertTriangle size={11} />
                              Lewat {Math.abs(employee.sisa_hari)} Hari
                            </span>
                          ) : isToday ? (
                            <span className="badge badge-error badge-sm text-white font-black font-mono tabular-nums shadow-2xs gap-1">
                              <AlertTriangle size={11} />
                              Habis Hari Ini
                            </span>
                          ) : (
                            <span className="badge badge-warning badge-sm text-slate-900 font-bold font-mono tabular-nums shadow-2xs">
                              {employee.sisa_hari} Hari Lagi
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-1">
                          s/d {formatTanggalKontrak(employee.tgl_selesai_kontrak)}
                        </p>
                      </td>

                      {/* Atasan Penilai */}
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">{employee.penilai.nama}</p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Mail size={11} className="text-slate-400" />
                          <span>{employee.penilai.jabatan}</span>
                        </p>
                      </td>

                      {/* Status Penilaian */}
                      <td className="px-6 py-4 text-center">
                        {employee.statusPenilaian === "SELESAI" && employee.hasil ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <span
                              className={`badge badge-sm font-bold text-white shadow-2xs ${
                                employee.hasil.kategoriNorma === "EXCELENT"
                                  ? "badge-success"
                                  : employee.hasil.kategoriNorma === "BAIK"
                                  ? "badge-info"
                                  : employee.hasil.kategoriNorma === "CUKUP"
                                  ? "badge-warning text-slate-900"
                                  : "badge-error"
                              }`}
                            >
                              Norma {employee.hasil.norma.toFixed(2)} ({employee.hasil.kategoriNorma})
                            </span>
                            <span className="text-[10px] text-slate-500 font-medium font-mono tabular-nums">
                              Rekomendasi: <strong>{employee.hasil.rekomendasi.tipe}</strong>
                            </span>
                            {employee.isDitindaklanjuti ? (
                              <span className="badge badge-xs bg-emerald-100 text-emerald-800 border-0 font-bold text-[9px] gap-1">
                                <BadgeCheck size={10} />
                                Ditindaklanjuti ({employee.keputusanHrd})
                              </span>
                            ) : (
                              <span className="text-[10px] text-amber-700 font-semibold">
                                Menunggu Tindak Lanjut HC
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="inline-flex flex-col items-center gap-1">
                            <span className="badge badge-warning badge-sm text-slate-900 font-bold gap-1 shadow-2xs">
                              <Clock size={12} />
                              Belum Dinilai
                            </span>
                            <span
                              className={`text-[10px] font-semibold ${
                                employee.statusKirimLink === "TERKIRIM"
                                  ? "text-emerald-600"
                                  : "text-slate-400"
                              }`}
                            >
                              {employee.statusKirimLink === "TERKIRIM"
                                ? "Link sudah dikirim"
                                : "Link belum dikirim"}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex items-center justify-center gap-1 whitespace-nowrap">
                          {employee.statusPenilaian === "SELESAI" ? (
                            !employee.isDitindaklanjuti || currentUserInfo.isHCAdmin ? (
                              <div className="tooltip tooltip-top" data-tip="Edit Nilai Evaluasi">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsFormReadOnly(false);
                                    setActiveKaryawanForm(employee);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                  aria-label="Edit Nilai Evaluasi"
                                >
                                  <Pencil size={16} />
                                </button>
                              </div>
                            ) : (
                              <div className="tooltip tooltip-top" data-tip="Lihat Nilai Evaluasi">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsFormReadOnly(true);
                                    setActiveKaryawanForm(employee);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                  aria-label="Lihat Nilai Evaluasi"
                                >
                                  <Eye size={16} />
                                </button>
                              </div>
                            )
                          ) : (
                            <div className="tooltip tooltip-top" data-tip="Isi Form Nilai">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsFormReadOnly(false);
                                  setActiveKaryawanForm(employee);
                                }}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                aria-label="Isi Form Nilai"
                              >
                                <FileSignature size={16} />
                              </button>
                            </div>
                          )}

                          {currentUserInfo.isHCAdmin &&
                            employee.statusPenilaian === "SELESAI" &&
                            !employee.isDitindaklanjuti && (
                              <div className="tooltip tooltip-top" data-tip="Tindak Lanjut Kontrak">
                                <button
                                  type="button"
                                  onClick={() => handleOpenTindakLanjut(employee)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                  aria-label="Tindak Lanjut Kontrak"
                                >
                                  <BadgeCheck size={16} />
                                </button>
                              </div>
                            )}

                          <div className="tooltip tooltip-top" data-tip="Kirim Link ke Penilai">
                            <button
                              type="button"
                              onClick={() => handleOpenSingleBlast(employee)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                              aria-label="Kirim Link ke Penilai"
                            >
                              <Mail size={16} />
                            </button>
                          </div>

                          <div className="dropdown dropdown-end">
                            <div className="tooltip tooltip-top" data-tip="Opsi Lainnya">
                              <button
                                type="button"
                                tabIndex={0}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                aria-label="Opsi Lainnya"
                              >
                                <MoreVertical size={16} />
                              </button>
                            </div>
                            <ul
                              tabIndex={0}
                              className="dropdown-content menu p-1.5 shadow-xl bg-white rounded-xl border border-slate-200 w-52 z-30 text-left text-xs font-semibold text-slate-700"
                            >
                              <li>
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyMagicLink(employee.magicLinkToken, e)}
                                  className="flex items-center gap-2 rounded-lg hover:bg-slate-100 hover:text-slate-900"
                                >
                                  {copiedToken === employee.magicLinkToken ? (
                                    <Check size={14} className="text-slate-700" />
                                  ) : (
                                    <Copy size={14} />
                                  )}
                                  <span>
                                    {copiedToken === employee.magicLinkToken
                                      ? "Tautan Tersalin"
                                      : "Salin Magic Link"}
                                  </span>
                                </button>
                              </li>
                              <li>
                                <Link
                                  href={`/penilaian-kinerja/${employee.magicLinkToken}`}
                                  target="_blank"
                                  className="flex items-center gap-2 rounded-lg hover:bg-slate-100 hover:text-slate-900"
                                >
                                  <ExternalLink size={14} />
                                  <span>Buka Form di Tab Baru</span>
                                </Link>
                              </li>
                            </ul>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Identik dengan Halaman Manajemen Pegawai */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* ================= MODAL BLAST EMAIL MAGIC LINK ================= */}
      {blastModalData.isOpen && blastModalData.items.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header Modal */}
            <div className="px-5 py-4 bg-primary-dark text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Send size={18} className="text-cyan-300" />
                <h3 className="font-bold text-sm">
                  Pengiriman Magic Link Evaluasi Kinerja
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBlastModalData({ items: [], isOpen: false })}
                className="text-slate-300 hover:text-white p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* Email Preview Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-slate-600 font-medium">
                <div>
                  <span className="text-slate-400 w-16 inline-block">Pengirim:</span>
                  <span className="font-semibold text-slate-800">
                    Human Capital RSU Avisena &lt;hrd@avisena.co.id&gt;
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 w-16 inline-block">Penerima:</span>
                  <span className="font-semibold text-slate-800">
                    {blastModalData.items
                      .map((it) => it.penilai.email)
                      .filter(Boolean)
                      .join(", ") || "Email atasan belum terdaftar"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 w-16 inline-block">Perihal:</span>
                  <span className="font-semibold text-primary">
                    [RSU Avisena] Permohonan Penilaian Kinerja Karyawan Habis Kontrak
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3 text-slate-700 leading-relaxed">
                <p>
                  Yth.{" "}
                  <strong>
                    {blastModalData.items.length === 1
                      ? `${blastModalData.items[0].penilai.nama}`
                      : "Bapak / Ibu Pimpinan Penilai"}
                  </strong>
                  ,
                </p>
                <p>
                  Sehubungan dengan akan berakhirnya masa perjanjian kerja pegawai di unit Anda, kami
                  memohon kesediaan Bapak/Ibu untuk mengisi formulir evaluasi kinerja resmi RSU Avisena.
                </p>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                  <p className="font-bold text-slate-800">Daftar Pegawai yang Perlu Dinilai:</p>
                  <ul className="list-disc list-inside space-y-1 text-slate-600">
                    {blastModalData.items.map((it) => (
                      <li key={it.id}>
                        <strong>{it.nama_lengkap}</strong> ({it.jabatan} - {it.unit}) &mdash; Status:{" "}
                        <span className="text-rose-600 font-bold font-mono tabular-nums">
                          {formatSisaHariText(it.sisa_hari)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="text-slate-500 text-[11px] pt-2 border-t border-slate-100">
                  Tautan evaluasi bersifat rahasia dan dapat diakses langsung oleh atasan tanpa kata sandi melalui Magic Link.
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setBlastModalData({ items: [], isOpen: false })}
                className="px-4 py-2 text-slate-600 hover:text-slate-800 text-xs font-semibold rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSendingBlast}
                onClick={handleExecuteBlast}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-xl shadow-xs transition-colors disabled:opacity-60"
              >
                {isSendingBlast ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                <span>{isSendingBlast ? "Mengirim..." : "Kirimkan Sekarang"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL FULL FORM PENILAIAN KINERJA ================= */}
      {activeKaryawanForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl w-full max-w-6xl h-[94vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-primary-dark text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <FileSignature size={18} className="text-white" />
                <div>
                  <h2 className="text-sm font-bold truncate">
                    Evaluasi Kinerja: {activeKaryawanForm.nama_lengkap}
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    {activeKaryawanForm.jabatan} &bull; Penilai:{" "}
                    <span className="text-white font-semibold">
                      {activeKaryawanForm.penilai.nama}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveKaryawanForm(null)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
              <FormPenilaianKinerjaView
                key={`${activeKaryawanForm.id}-${isFormReadOnly ? "ro" : "rw"}`}
                karyawan={activeKaryawanForm}
                readOnly={isFormReadOnly}
                isSaving={isSavingForm}
                onSave={handleSaveForm}
                onCancel={() => {
                  setActiveKaryawanForm(null);
                  setIsFormReadOnly(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL TINDAK LANJUT KONTRAK (HC / ADMIN) ================= */}
      {tindakLanjutTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-[#05445e] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BadgeCheck size={18} className="text-emerald-400" />
                <div>
                  <h3 className="font-bold text-sm">Tindak Lanjut Keputusan Kontrak</h3>
                  <p className="text-[11px] text-slate-300">
                    {tindakLanjutTarget.nama_lengkap} (NIP: {tindakLanjutTarget.nip})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTindakLanjutTarget(null)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleExecuteTindakLanjut} className="p-5 space-y-4 text-xs">
              {tindakLanjutTarget.hasil && (
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#0173b6]">
                      Rekomendasi Penilai ({tindakLanjutTarget.penilai.nama})
                    </p>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {tindakLanjutTarget.hasil.rekomendasi.detail}
                    </p>
                  </div>
                  <span className="badge badge-sm bg-[#0173b6] text-white border-0 font-mono font-bold">
                    Norma {tindakLanjutTarget.hasil.norma.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Keputusan Final HC / HRD
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <label
                    className={`p-3 rounded-xl border cursor-pointer flex items-center gap-2.5 transition-all ${
                      tindakLanjutKeputusan === "PERPANJANG_KONTRAK"
                        ? "border-[#0173b6] bg-blue-50/50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="keputusan_hrd"
                      checked={tindakLanjutKeputusan === "PERPANJANG_KONTRAK"}
                      onChange={() => setTindakLanjutKeputusan("PERPANJANG_KONTRAK")}
                      className="radio radio-primary radio-xs"
                    />
                    <div>
                      <span className="font-bold text-slate-800 block">
                        Perpanjang Kontrak Kerja (PKWT)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Tanggal berakhir kontrak diperbarui otomatis di data pegawai
                      </span>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border cursor-pointer flex items-center gap-2.5 transition-all ${
                      tindakLanjutKeputusan === "ANGKAT_TETAP"
                        ? "border-emerald-600 bg-emerald-50/50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="keputusan_hrd"
                      checked={tindakLanjutKeputusan === "ANGKAT_TETAP"}
                      onChange={() => setTindakLanjutKeputusan("ANGKAT_TETAP")}
                      className="radio radio-success radio-xs"
                    />
                    <div>
                      <span className="font-bold text-emerald-800 block">
                        Angkat Menjadi Pegawai Tetap (PKWTT)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Status kepegawaian diubah ke Tetap &amp; batas kontrak dihapus
                      </span>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border cursor-pointer flex items-center gap-2.5 transition-all ${
                      tindakLanjutKeputusan === "TIDAK_LANJUT"
                        ? "border-rose-600 bg-rose-50/50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="keputusan_hrd"
                      checked={tindakLanjutKeputusan === "TIDAK_LANJUT"}
                      onChange={() => setTindakLanjutKeputusan("TIDAK_LANJUT")}
                      className="radio radio-error radio-xs"
                    />
                    <div>
                      <span className="font-bold text-rose-700 block">
                        Kontrak Tidak Dilanjutkan (Nonaktif)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Pegawai dinonaktifkan per tanggal habis kontrak
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {tindakLanjutKeputusan === "PERPANJANG_KONTRAK" && (
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                      Durasi Perpanjangan (Tahun)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={tindakLanjutDurasi}
                      onChange={(e) => {
                        const yrs = Math.max(1, Number(e.target.value) || 1);
                        setTindakLanjutDurasi(yrs);
                        setTindakLanjutTanggalBaru(
                          addYearsToDateStr(
                            tindakLanjutTarget.tgl_selesai_kontrak,
                            yrs
                          )
                        );
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                      Tanggal Habis Kontrak Baru
                    </label>
                    <input
                      type="date"
                      required
                      value={tindakLanjutTanggalBaru}
                      onChange={(e) => setTindakLanjutTanggalBaru(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono font-bold text-slate-800"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Catatan Keputusan HC
                </label>
                <textarea
                  rows={2}
                  value={tindakLanjutCatatan}
                  onChange={(e) => setTindakLanjutCatatan(e.target.value)}
                  placeholder="Contoh: Diperpanjang 1 tahun berdasarkan hasil evaluasi kinerja baik..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0173b6] outline-none text-slate-800"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTindakLanjutTarget(null)}
                  className="btn btn-sm btn-ghost text-slate-600 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTindakLanjut}
                  className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl border-0 gap-1.5"
                >
                  {isSubmittingTindakLanjut ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <BadgeCheck size={14} />
                  )}
                  <span>
                    {isSubmittingTindakLanjut
                      ? "Memproses..."
                      : "Terapkan Keputusan"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
