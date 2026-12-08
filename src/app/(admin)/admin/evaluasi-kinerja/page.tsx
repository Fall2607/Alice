"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

import type { KaryawanKontrakItem } from "@/app/data/penilaianKinerjaData";
import FormPenilaianKinerjaView, {
  FormAssessmentData,
} from "@/app/components/admin/FormPenilaianKinerjaView";
import SearchableSelect from "@/app/components/admin/SearchableSelect";
import Pagination from "@/app/components/admin/Pagination";
import { showSuccessToast, showErrorToast } from "@/app/components/admin/Alert";
import {
  ClipboardCheck,
  Search,
  CheckCircle2,
  Clock,
  X,
  AlertTriangle,
  RotateCcw,
  Loader2,
  Pencil,
  Eye,
  BadgeCheck,
  Users,
  FileSignature,
} from "lucide-react";

type FormOption = { value: string; label: string };

const STATUS_OPTIONS: FormOption[] = [
  { value: "all", label: "Semua Status" },
  { value: "BELUM_DINILAI", label: "Belum Dilakukan Penilaian" },
  { value: "SELESAI", label: "Sudah Dinilai" },
  { value: "DITINDAKLANJUTI", label: "Sudah Ditindaklanjuti HC" },
];

const URGENCY_OPTIONS: FormOption[] = [
  { value: "all", label: "Semua Masa Kontrak" },
  { value: "EXPIRED", label: "Sudah Lewat Kontrak" },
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

const getInitials = (name: string): string => {
  if (!name) return "??";
  const parts = name.trim().split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function EvaluasiKinerjaTimPage() {
  const [karyawanList, setKaryawanList] = useState<readonly KaryawanKontrakItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<FormOption | null>(null);
  const [selectedUrgency, setSelectedUrgency] = useState<FormOption | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [activeKaryawanForm, setActiveKaryawanForm] =
    useState<KaryawanKontrakItem | null>(null);
  const [isFormReadOnly, setIsFormReadOnly] = useState(false);
  const [isSavingForm, setIsSavingForm] = useState(false);

  const [currentUserInfo, setCurrentUserInfo] = useState<{
    karyawanId: string;
    name: string;
    role: string;
  }>({ karyawanId: "", name: "", role: "" });

  const containerRef = useRef<HTMLDivElement>(null);

  const loadEvaluasiTim = async (showSpinner = true) => {
    if (showSpinner) setIsLoading(true);
    setLoadError(null);
    try {
      let karyawanId = "";
      let userName = "";
      let userRole = "";
      try {
        const userStr = localStorage.getItem("user");
        if (userStr) {
          const parsedUser = JSON.parse(userStr) as {
            role?: string;
            karyawan_id?: string;
            name?: string;
          };
          karyawanId = parsedUser?.karyawan_id || "";
          userName = parsedUser?.name || "";
          userRole = parsedUser?.role || "";
        }
      } catch {
        karyawanId = "";
      }

      setCurrentUserInfo({ karyawanId, name: userName, role: userRole });

      const roleLower = userRole.toLowerCase();
      const isTopAdmin = roleLower === "admin" || roleLower === "superadmin";

      if (!karyawanId && !isTopAdmin) {
        setKaryawanList([]);
        return;
      }

      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
      const url = karyawanId
        ? `${apiBase}/karyawan/kontrak?superior_id=${encodeURIComponent(karyawanId)}`
        : `${apiBase}/karyawan/kontrak`;

      const res = await fetch(url, { cache: "no-store" });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || "Gagal memuat daftar evaluasi kinerja tim.");
      }
      setKaryawanList(Array.isArray(payload) ? payload : []);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memuat daftar evaluasi kinerja tim.";
      setLoadError(msg);
      showErrorToast(msg);
    } finally {
      if (showSpinner) setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEvaluasiTim(true);
  }, []);

  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      tl.from(".eval-header", {
        y: -14,
        opacity: 0,
        duration: 0.4,
        clearProps: "all",
      })
        .from(
          ".eval-kpi-card",
          {
            y: 12,
            opacity: 0,
            duration: 0.35,
            stagger: 0.05,
            clearProps: "all",
          },
          "-=0.2"
        )
        .from(
          ".eval-table-card",
          {
            y: 14,
            opacity: 0,
            duration: 0.4,
            clearProps: "all",
          },
          "-=0.2"
        );
    },
    { scope: containerRef }
  );

  const stats = useMemo(() => {
    const total = karyawanList.length;
    const belumDinilai = karyawanList.filter(
      (k) => k.statusPenilaian === "BELUM_DINILAI"
    ).length;
    const sudahDinilai = karyawanList.filter(
      (k) => k.statusPenilaian === "SELESAI"
    ).length;
    return { total, belumDinilai, sudahDinilai };
  }, [karyawanList]);

  const sortedAndFilteredList = useMemo(() => {
    return karyawanList
      .filter((k) => {
        const term = searchTerm.toLowerCase();
        const searchMatch =
          k.nama_lengkap.toLowerCase().includes(term) ||
          k.nip.toLowerCase().includes(term) ||
          k.unit.toLowerCase().includes(term) ||
          k.jabatan.toLowerCase().includes(term);

        if (!searchMatch) return false;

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
  }, [karyawanList, searchTerm, selectedStatus, selectedUrgency]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedStatus, selectedUrgency]);

  const itemOffset = (currentPage - 1) * itemsPerPage;
  const currentItems = sortedAndFilteredList.slice(itemOffset, itemOffset + itemsPerPage);
  const totalPages = Math.ceil(sortedAndFilteredList.length / itemsPerPage);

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
          dinilaiOlehNama: currentUserInfo.name || activeKaryawanForm.penilai.nama,
          isHCAdmin: false,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || "Gagal menyimpan hasil evaluasi.");
      }

      showSuccessToast(
        `Evaluasi kinerja ${activeKaryawanForm.nama_lengkap} berhasil disimpan.`
      );
      setActiveKaryawanForm(null);
      setIsFormReadOnly(false);
      await loadEvaluasiTim(false);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menyimpan hasil evaluasi."
      );
    } finally {
      setIsSavingForm(false);
    }
  };

  const hasActiveFilters = Boolean(
    searchTerm ||
      (selectedStatus && selectedStatus.value !== "all") ||
      (selectedUrgency && selectedUrgency.value !== "all")
  );

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedStatus(null);
    setSelectedUrgency(null);
  };

  return (
    <div ref={containerRef} className="p-6 sm:p-8 font-sans min-h-screen space-y-6">
      {/* Header */}
      <div className="eval-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-3 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1 text-[#0173b6] font-bold uppercase tracking-wider text-xs">
            <ClipboardCheck size={15} />
            <span>Penilaian Pimpinan Unit</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#05445e] tracking-tight">
            Evaluasi Kinerja Tim
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Daftar anggota tim di bawah koordinasi Anda yang memasuki masa evaluasi akhir kontrak (≤ 1 bulan).
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="eval-kpi-card bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Staf Masuk Evaluasi
            </p>
            <p className="text-2xl font-black text-slate-800 font-mono tabular-nums mt-0.5">
              {stats.total}{" "}
              <span className="text-xs font-semibold text-slate-400 font-sans">Pegawai</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0173b6] flex items-center justify-center">
            <Users size={20} />
          </div>
        </div>

        <div className="eval-kpi-card bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
              Belum Dinilai
            </p>
            <p className="text-2xl font-black text-amber-600 font-mono tabular-nums mt-0.5">
              {stats.belumDinilai}{" "}
              <span className="text-xs font-semibold text-amber-400 font-sans">Pegawai</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock size={20} />
          </div>
        </div>

        <div className="eval-kpi-card bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              Sudah Dinilai
            </p>
            <p className="text-2xl font-black text-emerald-600 font-mono tabular-nums mt-0.5">
              {stats.sudahDinilai}{" "}
              <span className="text-xs font-semibold text-emerald-500 font-sans">Pegawai</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={20} />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Filter &amp; Pencarian Staf Unit
          </span>
          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0173b6] hover:underline"
            >
              <RotateCcw size={13} />
              <span>Reset Filter</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <input
              type="text"
              placeholder="Cari NIP, nama pegawai, atau unit kerja..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2.5 bg-slate-50/80 border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#0173b6] focus:ring-2 focus:ring-[#0173b6]/20 outline-none transition-all"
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

          <div>
            <SearchableSelect
              options={STATUS_OPTIONS}
              value={selectedStatus}
              onChange={(val) => setSelectedStatus(val as FormOption | null)}
              placeholder="Semua Status"
            />
          </div>

          <div>
            <SearchableSelect
              options={URGENCY_OPTIONS}
              value={selectedUrgency}
              onChange={(val) => setSelectedUrgency(val as FormOption | null)}
              placeholder="Semua Masa Kontrak"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="eval-table-card bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#05445e] text-white uppercase tracking-wider font-semibold">
                <th className="py-3.5 px-6">Pegawai &amp; Unit</th>
                <th className="py-3.5 px-6">Jabatan &amp; Level</th>
                <th className="py-3.5 px-6">Akhir Kontrak</th>
                <th className="py-3.5 px-6 text-center">Status Penilaian</th>
                <th className="py-3.5 px-6 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-400">
                    <Loader2 size={28} className="animate-spin mx-auto mb-2 text-[#0173b6]" />
                    <p className="text-xs font-semibold">Memuat daftar evaluasi kinerja tim...</p>
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-rose-600 font-semibold">
                    {loadError}
                  </td>
                </tr>
              ) : currentItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-400">
                    <CheckCircle2 size={32} className="mx-auto mb-2 text-emerald-500 opacity-75" />
                    <p className="text-sm font-bold text-slate-700">
                      Tidak Ada Staf yang Memerlukan Evaluasi
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Saat ini belum ada anggota tim Anda dengan kontrak berakhir dalam 1 bulan ke depan.
                    </p>
                  </td>
                </tr>
              ) : (
                currentItems.map((employee) => {
                  const isExpired = employee.sisa_hari < 0;
                  const isToday = employee.sisa_hari === 0;

                  return (
                    <tr key={employee.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0173b6] border border-blue-100 font-black flex items-center justify-center text-xs shrink-0">
                            {getInitials(employee.nama_lengkap)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm leading-snug">
                              {employee.nama_lengkap}
                            </p>
                            <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                              NIP: {employee.nip} &bull; {employee.unit}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">{employee.jabatan}</p>
                        <span className="badge badge-sm bg-blue-50 text-[#0173b6] border-blue-200 font-bold uppercase text-[9px] mt-1">
                          {employee.level}
                        </span>
                      </td>

                      <td className="px-6 py-4 font-mono tabular-nums">
                        {isExpired ? (
                          <span className="badge badge-error badge-sm text-white font-bold gap-1">
                            <AlertTriangle size={11} />
                            Lewat {Math.abs(employee.sisa_hari)} Hari
                          </span>
                        ) : isToday ? (
                          <span className="badge badge-error badge-sm text-white font-bold gap-1">
                            <AlertTriangle size={11} />
                            Habis Hari Ini
                          </span>
                        ) : (
                          <span className="badge badge-warning badge-sm text-slate-900 font-bold">
                            {employee.sisa_hari} Hari Lagi
                          </span>
                        )}
                        <p className="text-[11px] text-slate-500 mt-1">
                          s/d {formatTanggalKontrak(employee.tgl_selesai_kontrak)}
                        </p>
                      </td>

                      <td className="px-6 py-4 text-center">
                        {employee.statusPenilaian === "SELESAI" && employee.hasil ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <span
                              className={`badge badge-sm font-bold text-white ${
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
                            <span className="text-[10px] text-slate-500 font-mono">
                              Rekomendasi: <strong>{employee.hasil.rekomendasi.tipe}</strong>
                            </span>
                            {employee.isDitindaklanjuti ? (
                              <span className="badge badge-xs bg-emerald-100 text-emerald-800 border-0 font-bold text-[9px] gap-1">
                                <BadgeCheck size={10} />
                                Diproses HC ({employee.keputusanHrd})
                              </span>
                            ) : (
                              <span className="text-[10px] text-amber-700 font-semibold">
                                Menunggu Review HC (Masih bisa diedit)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="badge badge-warning badge-sm text-slate-900 font-bold gap-1">
                            <Clock size={12} />
                            Belum Dinilai
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-center">
                        {employee.statusPenilaian === "SELESAI" ? (
                          !employee.isDitindaklanjuti ? (
                            <button
                              type="button"
                              onClick={() => {
                                setIsFormReadOnly(false);
                                setActiveKaryawanForm(employee);
                              }}
                              className="btn btn-outline border-slate-300 hover:border-[#0173b6] hover:bg-[#0173b6] hover:text-white text-slate-700 btn-xs gap-1 font-bold uppercase tracking-wider rounded-lg"
                            >
                              <Pencil size={12} />
                              <span>Edit Nilai</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setIsFormReadOnly(true);
                                setActiveKaryawanForm(employee);
                              }}
                              className="btn btn-ghost btn-xs gap-1 font-bold uppercase tracking-wider rounded-lg text-slate-600"
                            >
                              <Eye size={13} />
                              <span>Lihat Nilai</span>
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setIsFormReadOnly(false);
                              setActiveKaryawanForm(employee);
                            }}
                            className="btn btn-primary btn-xs gap-1 font-bold uppercase tracking-wider rounded-lg shadow-2xs"
                          >
                            <FileSignature size={13} />
                            <span>Form Nilai</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Modal Form Penilaian */}
      {activeKaryawanForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl w-full max-w-6xl h-[94vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 bg-[#05445e] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <ClipboardCheck size={18} className="text-white" />
                <div>
                  <h2 className="text-sm font-bold truncate">
                    Evaluasi Kinerja: {activeKaryawanForm.nama_lengkap}
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    {activeKaryawanForm.jabatan} &bull; {activeKaryawanForm.unit}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveKaryawanForm(null);
                  setIsFormReadOnly(false);
                }}
                className="text-slate-300 hover:text-white p-1"
              >
                <X size={18} />
              </button>
            </div>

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
    </div>
  );
}
