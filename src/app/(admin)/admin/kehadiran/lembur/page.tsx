"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  Clock,
  FileSpreadsheet,
  Filter,
  Loader2,
  Search,
  Timer,
  X,
  XCircle,
} from "lucide-react";
import ExcelJS from "exceljs";
import Swal from "sweetalert2";
import SearchableSelect from "@/app/components/admin/SearchableSelect";
import { showErrorToast, showSuccessToast } from "@/app/components/admin/Alert";
import { getSafeImageUrl } from "@/app/utils/imageUrl";

interface LemburRecord {
  readonly id: string;
  readonly tanggal_pengajuan: string;
  readonly tanggal_lembur: string;
  readonly jam_mulai: string;
  readonly jam_selesai: string;
  readonly kegiatan: string;
  readonly tipe_lembur: "Pengajuan" | "Penugasan" | string;
  readonly status: "Pending" | "Disetujui" | "Ditolak" | string;
  readonly approval_stage?: string;
  readonly karyawan_id: string;
  readonly atasan_id?: string | null;
  readonly nama_karyawan?: string;
  readonly nip_karyawan?: string | null;
  readonly nama_departemen?: string | null;
  readonly nama_level?: string | null;
  readonly nama_atasan?: string | null;
  readonly nama_assigner?: string | null;
  readonly nama_acc_atasan?: string | null;
  readonly nama_acc_hc?: string | null;
  readonly rejected_by?: string | null;
  readonly checkin_at?: string | null;
  readonly checkin_foto?: string | null;
  readonly checkout_at?: string | null;
  readonly checkout_foto?: string | null;
}

type FormOption = { value: string | number; label: string };

function getDefaultCutoffMonth(): string {
  const now = new Date();
  const d = now.getDate();
  const target = new Date(now.getFullYear(), d >= 26 ? now.getMonth() + 1 : now.getMonth(), 1);
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}`;
}

function formatTime(iso?: string | null): string {
  if (!iso) return "--:--";
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function calcDurationHours(startIso?: string | null, endIso?: string | null): number {
  if (!startIso || !endIso) return 0;
  const diff = (new Date(endIso).getTime() - new Date(startIso).getTime()) / (1000 * 60 * 60);
  return diff > 0 ? Math.round(diff * 10) / 10 : 0;
}

export default function ApprovalRekapLemburPage() {
  const [records, setRecords] = useState<readonly LemburRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(getDefaultCutoffMonth);
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<FormOption>({
    value: "Semua",
    label: "Semua Tahap",
  });
  const [unitFilter, setUnitFilter] = useState<FormOption>({
    value: "Semua",
    label: "Semua Unit",
  });
  const [userInfo, setUserInfo] = useState<{
    karyawan_id?: string;
    role?: string;
  } | null>(null);
  const [isHCAdmin, setIsHCAdmin] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<{
    readonly nama: string;
    readonly checkinFoto?: string | null;
    readonly checkoutFoto?: string | null;
  } | null>(null);

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

  const fetchLemburList = useCallback(async () => {
    setIsLoading(true);
    try {
      const userString = localStorage.getItem("user");
      const user = userString ? JSON.parse(userString) : null;
      setUserInfo(user);

      const roleLower = (user?.role || "").toLowerCase();
      const deptLower = (user?.nama_departemen || "").toLowerCase();
      const hc =
        roleLower === "admin" ||
        roleLower === "superadmin" ||
        roleLower === "hc" ||
        roleLower === "human capital" ||
        roleLower.includes("hrd") ||
        deptLower.includes("hc") ||
        deptLower.includes("human capital");
      setIsHCAdmin(hc);

      const params = new URLSearchParams();
      params.set("month", selectedMonth);
      if (!hc && user?.karyawan_id) {
        params.set("atasan_id", user.karyawan_id);
      }

      const res = await fetch(`${baseUrl}/lembur?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data: LemburRecord[] = await res.json();
        setRecords(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Gagal memuat data lembur:", err);
      showErrorToast("Gagal memuat data pengajuan lembur.");
    } finally {
      setIsLoading(false);
    }
  }, [baseUrl, selectedMonth]);

  useEffect(() => {
    fetchLemburList();
  }, [fetchLemburList]);

  const unitOptions = useMemo<FormOption[]>(() => {
    const depts = Array.from(
      new Set(records.map((r) => r.nama_departemen).filter((d): d is string => Boolean(d)))
    ).sort();
    return [
      { value: "Semua", label: "Semua Unit" },
      ...depts.map((d) => ({ value: d, label: d })),
    ];
  }, [records]);

  const stageOptions: FormOption[] = [
    { value: "Semua", label: "Semua Tahap" },
    { value: "Menunggu Atasan", label: "Menunggu Atasan" },
    { value: "Menunggu HC", label: "Menunggu HC" },
    { value: "Disetujui", label: "Disetujui" },
    { value: "Ditolak", label: "Ditolak" },
  ];

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      const stage = item.approval_stage || item.status;
      if (stageFilter.value !== "Semua" && stage !== stageFilter.value) {
        return false;
      }
      if (
        unitFilter.value !== "Semua" &&
        (item.nama_departemen || "") !== unitFilter.value
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.nama_karyawan || ""} ${item.nip_karyawan || ""} ${
          item.kegiatan || ""
        } ${item.nama_departemen || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, searchQuery, stageFilter, unitFilter]);

  const summary = useMemo(() => {
    let menungguAtasan = 0;
    let menungguHC = 0;
    let disetujui = 0;
    let totalJamDisetujui = 0;

    for (const r of filteredRecords) {
      const stage = r.approval_stage || r.status;
      if (stage === "Menunggu Atasan") menungguAtasan++;
      else if (stage === "Menunggu HC") menungguHC++;
      else if (r.status === "Disetujui" || stage === "Disetujui") {
        disetujui++;
        const jam = r.checkin_at && r.checkout_at
          ? calcDurationHours(r.checkin_at, r.checkout_at)
          : calcDurationHours(r.jam_mulai, r.jam_selesai);
        totalJamDisetujui += jam;
      }
    }

    return {
      total: filteredRecords.length,
      menungguAtasan,
      menungguHC,
      disetujui,
      totalJamDisetujui: Math.round(totalJamDisetujui * 10) / 10,
    };
  }, [filteredRecords]);

  const handleApproveReject = async (
    item: LemburRecord,
    action: "approve" | "reject"
  ) => {
    const isApprove = action === "approve";
    const stage = item.approval_stage || "Menunggu Atasan";

    const result = await Swal.fire({
      title: isApprove
        ? stage === "Menunggu HC"
          ? "Verifikasi & Setujui Lembur (HC)?"
          : "Setujui Pengajuan Lembur?"
        : "Tolak Pengajuan Lembur?",
      text: isApprove
        ? `Konfirmasi persetujuan lembur atas nama ${item.nama_karyawan || "Pegawai"} pada ${item.tanggal_lembur}.`
        : `Tolak lembur atas nama ${item.nama_karyawan || "Pegawai"} pada ${item.tanggal_lembur}?`,
      icon: isApprove ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: isApprove ? "#059669" : "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: isApprove ? "Ya, Setujui" : "Ya, Tolak",
      cancelButtonText: "Batal",
    });

    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`${baseUrl}/lembur/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lembur_id: item.id,
          action,
          approver_id: userInfo?.karyawan_id,
          is_hc: isHCAdmin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showErrorToast(data.message || "Gagal memproses pengajuan lembur.");
        return;
      }
      showSuccessToast(data.message || "Status lembur berhasil diperbarui.");
      fetchLemburList();
    } catch (err) {
      console.error(err);
      showErrorToast("Terjadi kesalahan jaringan saat memproses lembur.");
    }
  };

  const handleExportExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Rekap Lembur");

    sheet.columns = [
      { header: "NIP", key: "nip", width: 14 },
      { header: "Nama Pegawai", key: "nama", width: 28 },
      { header: "Unit", key: "unit", width: 24 },
      { header: "Tipe", key: "tipe", width: 14 },
      { header: "Tanggal Lembur", key: "tanggal", width: 16 },
      { header: "Jam Rencana", key: "rencana", width: 18 },
      { header: "Jam Aktual Absen", key: "aktual", width: 18 },
      { header: "Durasi (Jam)", key: "durasi", width: 14 },
      { header: "Status", key: "status", width: 18 },
      { header: "Kegiatan", key: "kegiatan", width: 40 },
    ];

    filteredRecords.forEach((r) => {
      const hasActual = Boolean(r.checkin_at && r.checkout_at);
      const durasi = hasActual
        ? calcDurationHours(r.checkin_at, r.checkout_at)
        : calcDurationHours(r.jam_mulai, r.jam_selesai);

      sheet.addRow({
        nip: r.nip_karyawan || "-",
        nama: r.nama_karyawan || "-",
        unit: r.nama_departemen || "-",
        tipe: r.tipe_lembur,
        tanggal: r.tanggal_lembur,
        rencana: `${formatTime(r.jam_mulai)} - ${formatTime(r.jam_selesai)}`,
        aktual: hasActual
          ? `${formatTime(r.checkin_at)} - ${formatTime(r.checkout_at)}`
          : "Belum lengkap",
        durasi,
        status: r.approval_stage || r.status,
        kegiatan: r.kegiatan,
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Rekap_Lembur_${selectedMonth}.xlsx`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 sm:p-8 min-h-screen space-y-6 bg-slate-50/40">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <Link
            href="/admin/kehadiran/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0173b6] hover:underline mb-2"
          >
            <ChevronLeft size={14} />
            <span>Kembali ke Dashboard Kehadiran</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#05445e] tracking-tight flex items-center gap-2.5">
            <Timer className="text-[#0173b6]" size={26} />
            <span>Persetujuan &amp; Rekap Kerja Lembur</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Validasi absensi lembur, persetujuan atasan 1 level, dan rekapitulasi periode cut-off tanggal 26–25.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          disabled={filteredRecords.length === 0}
          className="btn min-h-[44px] bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white border-0 rounded-xl text-xs font-bold gap-2 self-start lg:self-center active:scale-95 transition-all"
        >
          <FileSpreadsheet size={16} />
          <span>Export Excel Rekap</span>
        </button>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Data
          </p>
          <p className="font-mono tabular-nums text-2xl font-black text-slate-900 mt-1">
            {summary.total}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
            Menunggu Atasan
          </p>
          <p className="font-mono tabular-nums text-2xl font-black text-amber-700 mt-1">
            {summary.menungguAtasan}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0173b6]">
            Menunggu HC
          </p>
          <p className="font-mono tabular-nums text-2xl font-black text-[#0173b6] mt-1">
            {summary.menungguHC}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
            Disetujui
          </p>
          <p className="font-mono tabular-nums text-2xl font-black text-emerald-700 mt-1">
            {summary.disetujui}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-[#05445e] p-4 rounded-2xl text-white shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
            Total Jam Disetujui
          </p>
          <p className="font-mono tabular-nums text-2xl font-black mt-1">
            {summary.totalJamDisetujui} Jam
          </p>
        </div>
      </div>

      {/* Toolbar Filter 5 Kolom */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-center">
        <div className="relative lg:col-span-2">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pegawai, NIP, atau kegiatan..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#0173b6] outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={14} className="text-slate-400 shrink-0" />
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full px-3 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono tabular-nums text-slate-800 outline-none focus:border-[#0173b6]"
          />
        </div>

        <SearchableSelect
          options={stageOptions}
          value={stageFilter}
          onChange={(opt) => opt && setStageFilter(opt)}
          placeholder="Filter Tahap..."
          isClearable={false}
        />

        <SearchableSelect
          options={unitOptions}
          value={unitFilter}
          onChange={(opt) => opt && setUnitFilter(opt)}
          placeholder="Filter Unit..."
          isClearable={false}
        />
      </div>

      {/* Tabel Data Lembur */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#05445e] text-white text-xs font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Pegawai &amp; Unit</th>
                <th className="px-6 py-4">Tipe &amp; Tugas</th>
                <th className="px-6 py-4">Tanggal &amp; Jam Rencana</th>
                <th className="px-6 py-4">Absensi Lembur (Aktual)</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <Loader2 size={22} className="animate-spin mx-auto text-[#0173b6] mb-2" />
                    Memuat data pengajuan lembur...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 font-semibold">
                    Tidak ada data lembur pada periode dan filter ini.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => {
                  const stage = item.approval_stage || item.status;
                  const roleLower = (userInfo?.role || "").toLowerCase();
                  const isSuperAdmin =
                    roleLower === "admin" || roleLower === "superadmin";
                  const isDirectAtasan = Boolean(
                    userInfo?.karyawan_id && item.atasan_id === userInfo.karyawan_id
                  );

                  const canApprove =
                    item.status === "Pending" &&
                    ((stage === "Menunggu Atasan" && (isDirectAtasan || isSuperAdmin)) ||
                      (stage === "Menunggu HC" && isHCAdmin));

                  const plannedHours = calcDurationHours(item.jam_mulai, item.jam_selesai);
                  const actualHours = calcDurationHours(item.checkin_at, item.checkout_at);

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition-colors align-top"
                    >
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900">
                          {item.nama_karyawan || "-"}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-slate-500 mt-0.5">
                          {item.nip_karyawan || "-"} • {item.nama_departemen || "-"}
                        </p>
                      </td>

                      <td className="px-6 py-4 max-w-xs">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.tipe_lembur === "Penugasan"
                                ? "bg-sky-100 text-[#0173b6]"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {item.tipe_lembur}
                          </span>
                          {item.nama_assigner && (
                            <span className="text-[10px] text-slate-500 font-semibold">
                              oleh {item.nama_assigner}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-700 line-clamp-2">{item.kegiatan}</p>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap font-mono tabular-nums">
                        <p className="font-bold text-slate-900">{item.tanggal_lembur}</p>
                        <p className="text-slate-600 mt-0.5">
                          {formatTime(item.jam_mulai)} – {formatTime(item.jam_selesai)} WIB (
                          {plannedHours}j)
                        </p>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {item.checkin_at || item.checkout_at ? (
                          <div className="space-y-1">
                            <p className="font-mono tabular-nums font-bold text-emerald-700">
                              {formatTime(item.checkin_at)} – {formatTime(item.checkout_at)} WIB
                              {actualHours > 0 ? ` (${actualHours}j)` : ""}
                            </p>
                            {(item.checkin_foto || item.checkout_foto) && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPhotoPreview({
                                    nama: item.nama_karyawan || "Pegawai",
                                    checkinFoto: item.checkin_foto,
                                    checkoutFoto: item.checkout_foto,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0173b6] hover:underline"
                              >
                                <Camera size={12} />
                                <span>Lihat Foto Absen</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-400 font-semibold">
                            <Clock size={12} />
                            Belum absen
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            item.status === "Disetujui"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.status === "Ditolak"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {stage}
                        </span>
                        {item.nama_acc_atasan && (
                          <p className="text-[10px] text-slate-500 mt-1">
                            ACC: {item.nama_acc_atasan}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        {canApprove ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleApproveReject(item, "approve")}
                              className="btn btn-sm min-h-[36px] bg-emerald-600 hover:bg-emerald-700 text-white border-0 rounded-xl text-xs font-bold gap-1 active:scale-95"
                            >
                              <CheckCircle2 size={14} />
                              <span>Setujui</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveReject(item, "reject")}
                              className="btn btn-sm min-h-[36px] btn-outline border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold gap-1 active:scale-95"
                            >
                              <XCircle size={14} />
                              <span>Tolak</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-semibold">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Pratinjau Foto Absensi Lembur */}
      {photoPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                Bukti Foto Absensi Lembur — {photoPreview.nama}
              </h3>
              <button
                type="button"
                onClick={() => setPhotoPreview(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-700">Foto Check-In</p>
                {photoPreview.checkinFoto ? (
                  <img
                    src={getSafeImageUrl(photoPreview.checkinFoto)}
                    alt="Check-in Lembur"
                    className="w-full aspect-4/3 object-cover rounded-xl border border-slate-200"
                  />
                ) : (
                  <div className="aspect-4/3 rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    Tidak ada foto
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-700">Foto Check-Out</p>
                {photoPreview.checkoutFoto ? (
                  <img
                    src={getSafeImageUrl(photoPreview.checkoutFoto)}
                    alt="Check-out Lembur"
                    className="w-full aspect-4/3 object-cover rounded-xl border border-slate-200"
                  />
                ) : (
                  <div className="aspect-4/3 rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    Belum check-out
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
