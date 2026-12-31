"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import ExcelJS from "exceljs";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Download,
  Loader2,
  Palmtree,
  PieChart,
  Search,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import SearchableSelect from "@/app/components/admin/SearchableSelect";
import { showErrorToast, showSuccessToast } from "@/app/components/admin/Alert";
import type {
  DailyEmployeeEntry,
  DailyUnitRow,
} from "@/app/api/absensi/harian/route";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

interface OverallChartSegment {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly color: string;
}

interface DailyRecapResponse {
  readonly date: string;
  readonly rows: readonly DailyUnitRow[];
  readonly totals: {
    readonly jumlahKaryawan: number;
    readonly totalHadir: number;
    readonly totalTerlambat: number;
    readonly totalTepatWaktu: number;
    readonly totalAlpha: number;
    readonly totalLibur: number;
    readonly totalCuti: number;
    readonly totalCutiKhusus: number;
    readonly totalIzin: number;
    readonly totalSakit: number;
    readonly persenKehadiran: number;
    readonly persenKeterlambatan: number;
    readonly persenAlpha: number;
  };
  readonly overallChart: readonly OverallChartSegment[];
}

function getTodayJakartaYmd(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function shiftYmd(ymd: string, deltaDays: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  if (isNaN(d.getTime())) return ymd;
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

function formatTanggalIndonesia(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00`);
  if (isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "hadir":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "telat":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "cuti":
      return "bg-indigo-100 text-indigo-800 border-indigo-200";
    case "cuti_khusus":
      return "bg-cyan-100 text-cyan-800 border-cyan-200";
    case "izin":
      return "bg-sky-100 text-sky-800 border-sky-200";
    case "sakit":
      return "bg-teal-100 text-teal-800 border-teal-200";
    case "alpha":
      return "bg-rose-100 text-rose-800 border-rose-200";
    case "libur":
      return "bg-slate-100 text-slate-600 border-slate-200";
    default:
      return "bg-slate-100 text-slate-500 border-slate-200";
  }
}

type FormOption = { value: string | number; label: string };

export default function RekapHarianPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  const [selectedDate, setSelectedDate] = useState<string>(getTodayJakartaYmd);
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<FormOption>({
    value: "all",
    label: "Semua Unit / Departemen",
  });
  const [inlineEmpStatusFilter, setInlineEmpStatusFilter] = useState<string>("all");
  const [data, setData] = useState<DailyRecapResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);
  const [selectedUnitModal, setSelectedUnitModal] = useState<DailyUnitRow | null>(null);
  const [employeeStatusFilter, setEmployeeStatusFilter] = useState<string>("all");
  const [statusModalKey, setStatusModalKey] = useState<
    "cuti" | "cuti_khusus" | "izin" | "sakit" | null
  >(null);
  const [statusModalSearch, setStatusModalSearch] = useState("");

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

  const fetchDailyRecap = useCallback(async () => {
    setIsLoading(true);
    try {
      let superiorParam = "";
      const userStr = localStorage.getItem("user");
      if (userStr) {
        const user = JSON.parse(userStr);
        const role = (user.role || "").toLowerCase();
        if (role === "spv" || role === "supervisor" || role === "koordinator") {
          superiorParam = `&superiorId=${encodeURIComponent(user.karyawan_id || "")}`;
        }
      }

      const res = await fetch(
        `${baseUrl}/absensi/harian?date=${encodeURIComponent(selectedDate)}${superiorParam}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("Gagal memuat rekap harian.");
      const json: DailyRecapResponse = await res.json();
      setData(json);
    } catch (err) {
      console.error(err);
      showErrorToast("Gagal memuat data rekapitulasi absensi harian.");
    } finally {
      setIsLoading(false);
    }
  }, [baseUrl, selectedDate]);

  useEffect(() => {
    fetchDailyRecap();
  }, [fetchDailyRecap]);

  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-daily-header",
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "all" }
      );
      gsap.fromTo(
        ".gsap-daily-kpi",
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.32, stagger: 0.05, ease: "power2.out", clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [] }
  );

  useGSAP(
    () => {
      if (isLoading || !data) return;
      gsap.fromTo(
        ".gsap-daily-row",
        { opacity: 0, x: -6 },
        { opacity: 1, x: 0, duration: 0.2, stagger: 0.015, ease: "power2.out", clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [isLoading, selectedDate] }
  );

  const unitDropdownOptions = useMemo<FormOption[]>(() => {
    const base: FormOption[] = [{ value: "all", label: "Semua Unit / Departemen" }];
    if (!data?.rows) return base;
    return [
      ...base,
      ...data.rows.map((r) => ({
        value: r.unit,
        label: `${r.unit} (${r.jumlahKaryawan} Pegawai)`,
      })),
    ];
  }, [data]);

  const filteredRows = useMemo(() => {
    if (!data?.rows) return [];
    if (selectedUnitFilter.value === "all") return data.rows;
    return data.rows.filter((r) => r.unit === selectedUnitFilter.value);
  }, [data, selectedUnitFilter]);

  const activeUnitRow = useMemo(
    () =>
      selectedUnitFilter.value !== "all" && filteredRows.length === 1
        ? filteredRows[0]
        : null,
    [selectedUnitFilter, filteredRows]
  );

  const inlineFilteredEmployees = useMemo<readonly DailyEmployeeEntry[]>(() => {
    if (!activeUnitRow) return [];
    if (inlineEmpStatusFilter === "all") return activeUnitRow.employees;
    return activeUnitRow.employees.filter((e) => e.status === inlineEmpStatusFilter);
  }, [activeUnitRow, inlineEmpStatusFilter]);

  const displayTotals = useMemo(() => {
    if (!data) return null;
    if (selectedUnitFilter.value === "all") return data.totals;
    if (activeUnitRow) {
      return {
        jumlahKaryawan: activeUnitRow.jumlahKaryawan,
        totalHadir: activeUnitRow.totalHadir,
        totalTerlambat: activeUnitRow.totalTerlambat,
        totalTepatWaktu: activeUnitRow.totalTepatWaktu,
        totalAlpha: activeUnitRow.totalAlpha,
        totalLibur: activeUnitRow.totalLibur,
        totalCuti: activeUnitRow.totalCuti,
        totalCutiKhusus: activeUnitRow.totalCutiKhusus,
        totalIzin: activeUnitRow.totalIzin,
        totalSakit: activeUnitRow.totalSakit,
        persenKehadiran: activeUnitRow.persenKehadiran,
        persenKeterlambatan: activeUnitRow.persenKeterlambatan,
        persenAlpha: activeUnitRow.persenAlpha,
      };
    }
    return data.totals;
  }, [data, selectedUnitFilter, activeUnitRow]);

  const sortedHighestAttendance = useMemo(() => {
    return [...filteredRows].sort((a, b) => b.persenKehadiran - a.persenKehadiran);
  }, [filteredRows]);

  const sortedAlphaUnits = useMemo(() => {
    return [...filteredRows].sort((a, b) => b.persenAlpha - a.persenAlpha);
  }, [filteredRows]);

  // Kalkulasi Donut SVG (Overall Hadir, Cuti Tahunan, Cuti Khusus, Izin, Sakit, Alpha)
  const donutSegments = useMemo(() => {
    const segments: readonly OverallChartSegment[] = displayTotals
      ? [
          { key: "hadir", label: "Hadir", count: displayTotals.totalHadir, color: "#10b981" },
          { key: "cuti", label: "Cuti Tahunan", count: displayTotals.totalCuti, color: "#6366f1" },
          { key: "cuti_khusus", label: "Cuti Khusus", count: displayTotals.totalCutiKhusus, color: "#06b6d4" },
          { key: "izin", label: "Izin", count: displayTotals.totalIzin, color: "#0ea5e9" },
          { key: "sakit", label: "Sakit", count: displayTotals.totalSakit, color: "#14b8a6" },
          { key: "alpha", label: "Alpha", count: displayTotals.totalAlpha, color: "#f43f5e" },
        ]
      : data?.overallChart || [];
    const totalNonLibur = segments.reduce((acc, s) => acc + s.count, 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;

    let cumulativeOffset = 0;
    const arcs = segments.map((seg) => {
      const pct = totalNonLibur > 0 ? (seg.count / totalNonLibur) * 100 : 0;
      const dashLen = totalNonLibur > 0 ? (seg.count / totalNonLibur) * circumference : 0;
      const arc = {
        ...seg,
        pct: Number(pct.toFixed(1)),
        dashArray: `${dashLen} ${circumference}`,
        dashOffset: -cumulativeOffset,
      };
      cumulativeOffset += dashLen;
      return arc;
    });

    return { totalNonLibur, circumference, radius, arcs };
  }, [data, displayTotals]);

  const handleExportExcel = async () => {
    if (!data || data.rows.length === 0) return;

    const wb = new ExcelJS.Workbook();
    const sheetTitle = new Date(`${data.date}T00:00:00`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const ws = wb.addWorksheet(sheetTitle);

    // Banner Judul A1:N2
    ws.mergeCells("A1:N2");
    const banner = ws.getCell("A1");
    banner.value = `PERIODE ${formatTanggalIndonesia(data.date).toUpperCase()}`;
    banner.font = { bold: true, size: 13, color: { argb: "FFFFFFFF" } };
    banner.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF05445E" },
    };
    banner.alignment = { horizontal: "center", vertical: "middle" };

    const headers = [
      "No",
      "Unit/Departemen",
      "Jumlah Karyawan",
      "Total Hadir",
      "Total Terlambat",
      "Total Alpa",
      "Libur",
      "Cuti Tahunan",
      "Cuti Khusus",
      "Total Izin",
      "Total Sakit",
      "% Kehadiran",
      "% Keterlambatan",
      "% Alpa",
    ];
    const headerRow = ws.getRow(3);
    headers.forEach((h, i) => {
      const cell = headerRow.getCell(i + 1);
      cell.value = h;
      cell.font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF0173B6" },
      };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = {
        top: { style: "thin", color: { argb: "FFCBD5E1" } },
        bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
        left: { style: "thin", color: { argb: "FFCBD5E1" } },
        right: { style: "thin", color: { argb: "FFCBD5E1" } },
      };
    });
    headerRow.height = 28;

    const startDataRow = 4;
    data.rows.forEach((row, idx) => {
      const rNum = startDataRow + idx;
      const excelRow = ws.getRow(rNum);
      excelRow.getCell(1).value = row.no;
      excelRow.getCell(2).value = row.unit;
      excelRow.getCell(3).value = row.jumlahKaryawan;
      excelRow.getCell(4).value = row.totalHadir;
      excelRow.getCell(5).value = row.totalTerlambat;
      excelRow.getCell(6).value = row.totalAlpha;
      excelRow.getCell(7).value = row.totalLibur;
      excelRow.getCell(8).value = row.totalCuti;
      excelRow.getCell(9).value = row.totalCutiKhusus;
      excelRow.getCell(10).value = row.totalIzin;
      excelRow.getCell(11).value = row.totalSakit;

      // Formula persentase konsisten dengan Google Sheet & Alice HRIS
      excelRow.getCell(12).value = {
        formula: `IF((C${rNum}-G${rNum})>0, MIN((D${rNum}+H${rNum}+I${rNum}+J${rNum}+K${rNum})/(C${rNum}-G${rNum}), 1), 1)`,
        result: row.persenKehadiran / 100,
      };
      excelRow.getCell(13).value = {
        formula: `IF(C${rNum}>0, E${rNum}/C${rNum}, 0)`,
        result: row.persenKeterlambatan / 100,
      };
      excelRow.getCell(14).value = {
        formula: `IF(C${rNum}>0, F${rNum}/C${rNum}, 0)`,
        result: row.persenAlpha / 100,
      };

      for (let c = 1; c <= 14; c++) {
        const cell = excelRow.getCell(c);
        cell.font = { size: 10 };
        cell.alignment = { horizontal: c === 2 ? "left" : "center", vertical: "middle" };
        cell.border = {
          top: { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
        if (c >= 12) cell.numFmt = "0.0%";
      }
    });

    const endDataRow = startDataRow + data.rows.length - 1;
    const totalRowNum = endDataRow + 1;
    const totalRow = ws.getRow(totalRowNum);
    totalRow.getCell(2).value = "TOTAL KARYAWAN";
    for (let c = 3; c <= 11; c++) {
      const colLetter = String.fromCharCode(64 + c);
      totalRow.getCell(c).value = {
        formula: `SUM(${colLetter}${startDataRow}:${colLetter}${endDataRow})`,
      };
    }
    totalRow.getCell(12).value = {
      formula: `IF((C${totalRowNum}-G${totalRowNum})>0, MIN((D${totalRowNum}+H${totalRowNum}+I${totalRowNum}+J${totalRowNum}+K${totalRowNum})/(C${totalRowNum}-G${totalRowNum}), 1), 1)`,
      result: data.totals.persenKehadiran / 100,
    };
    totalRow.getCell(13).value = {
      formula: `IF(C${totalRowNum}>0, E${totalRowNum}/C${totalRowNum}, 0)`,
      result: data.totals.persenKeterlambatan / 100,
    };
    totalRow.getCell(14).value = {
      formula: `IF(C${totalRowNum}>0, F${totalRowNum}/C${totalRowNum}, 0)`,
      result: data.totals.persenAlpha / 100,
    };

    for (let c = 1; c <= 14; c++) {
      const cell = totalRow.getCell(c);
      cell.font = { bold: true, size: 10 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF1F5F9" },
      };
      cell.alignment = { horizontal: c === 2 ? "left" : "center", vertical: "middle" };
      if (c >= 12) cell.numFmt = "0.0%";
    }

    // Ringkasan Status (P2:Q9)
    ws.getCell("P2").value = "Status";
    ws.getCell("Q2").value = "Jumlah";
    ["P2", "Q2"].forEach((addr) => {
      const cell = ws.getCell(addr);
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF05445E" } };
      cell.alignment = { horizontal: "center", vertical: "middle" };
    });

    const statusSummaryRows = [
      { label: "Hadir", formula: `D${totalRowNum}`, val: data.totals.totalHadir },
      { label: "Cuti Tahunan", formula: `H${totalRowNum}`, val: data.totals.totalCuti },
      { label: "Cuti Khusus", formula: `I${totalRowNum}`, val: data.totals.totalCutiKhusus },
      { label: "Izin", formula: `J${totalRowNum}`, val: data.totals.totalIzin },
      { label: "Sakit", formula: `K${totalRowNum}`, val: data.totals.totalSakit },
      { label: "Alpa", formula: `F${totalRowNum}`, val: data.totals.totalAlpha },
      { label: "Libur", formula: `G${totalRowNum}`, val: data.totals.totalLibur },
    ];
    statusSummaryRows.forEach((s, i) => {
      const r = 3 + i;
      ws.getCell(`P${r}`).value = s.label;
      ws.getCell(`Q${r}`).value = { formula: s.formula, result: s.val };
      ws.getCell(`P${r}`).font = { bold: true, size: 10 };
      ws.getCell(`Q${r}`).font = { bold: true, size: 10 };
      ws.getCell(`Q${r}`).alignment = { horizontal: "center" };
    });

    ws.columns = [
      { width: 6 },
      { width: 26 },
      { width: 16 },
      { width: 13 },
      { width: 15 },
      { width: 13 },
      { width: 11 },
      { width: 14 },
      { width: 14 },
      { width: 12 },
      { width: 12 },
      { width: 14 },
      { width: 16 },
      { width: 12 },
      { width: 4 },
      { width: 16 },
      { width: 14 },
    ];

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Rekap_Absen_Harian_${data.date}.xlsx`;
    link.click();
    URL.revokeObjectURL(url);
    showSuccessToast(`File Rekap_Absen_Harian_${data.date}.xlsx berhasil diunduh.`);
  };

  const modalEmployees = useMemo<readonly DailyEmployeeEntry[]>(() => {
    if (!selectedUnitModal) return [];
    if (employeeStatusFilter === "all") return selectedUnitModal.employees;
    return selectedUnitModal.employees.filter((e) => e.status === employeeStatusFilter);
  }, [selectedUnitModal, employeeStatusFilter]);

  const totals = displayTotals;

  return (
    <div ref={containerRef} className="p-6 sm:p-8 font-sans min-h-screen bg-slate-50/50 space-y-6">
      {/* LAYER 1: HEADER HALAMAN */}
      <div className="gsap-daily-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1 text-[#0173b6] font-bold uppercase tracking-wider text-xs">
            <BarChart3 size={15} />
            <span>Monitoring Harian per Unit / Departemen</span>
          </div>
          <h1 className="text-3xl font-bold text-[#05445e] tracking-tight">
            Rekap Absensi Harian
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Ringkasan kehadiran harian per unit kerja beserta grafik proporsi Hadir, Cuti, Izin, Sakit, dan Alpha.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          disabled={isLoading || !data || data.rows.length === 0}
          className="btn btn-sm min-h-[42px] bg-[#0173b6] hover:bg-[#005f98] text-white font-bold px-4 rounded-xl shadow-xs transition-all active:scale-[0.98] border-0 disabled:bg-slate-200 disabled:text-slate-400 gap-2 self-start md:self-center"
        >
          <Download size={15} />
          <span>Export Excel</span>
        </button>
      </div>

      {/* LAYER 2: FILTER TANGGAL & PENCARIAN UNIT */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setSelectedDate((prev) => shiftYmd(prev, -1))}
              className="btn btn-sm btn-ghost min-h-[36px] px-2.5 rounded-lg text-slate-600"
              title="Hari Sebelumnya"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-2 px-2">
              <Calendar size={14} className="text-[#0173b6]" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="bg-transparent font-mono tabular-nums font-bold text-xs sm:text-sm text-slate-800 outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setSelectedDate((prev) => shiftYmd(prev, 1))}
              className="btn btn-sm btn-ghost min-h-[36px] px-2.5 rounded-lg text-slate-600"
              title="Hari Berikutnya"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate(getTodayJakartaYmd())}
            className="btn btn-sm min-h-[40px] btn-outline border-sky-200 text-[#0173b6] hover:bg-sky-50 rounded-xl font-bold text-xs"
          >
            Hari Ini
          </button>

          <span className="text-xs font-bold text-slate-600 px-1 hidden sm:inline">
            {formatTanggalIndonesia(selectedDate)}
          </span>
        </div>

        <div className="w-full lg:w-80">
          <SearchableSelect
            options={unitDropdownOptions}
            value={selectedUnitFilter}
            onChange={(opt) => {
              if (opt) {
                setSelectedUnitFilter(opt);
                setInlineEmpStatusFilter("all");
              }
            }}
            placeholder="Pilih Unit / Departemen..."
            isClearable={false}
          />
        </div>
      </div>

      {/* LAYER 3: KPI SUMMARY RIBBON (4 Card Utama gaya Rekap Bulanan + 5 Card Status) */}
      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* CARD 1: TOTAL KARYAWAN */}
          <div className="gsap-daily-kpi bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Karyawan
              </p>
              <p className="text-2xl font-black text-slate-800 font-mono tabular-nums mt-0.5">
                {totals?.jumlahKaryawan ?? 0}{" "}
                <span className="text-xs font-semibold text-slate-400 font-sans">Pegawai</span>
              </p>
              <p className="text-[10px] font-mono tabular-nums text-slate-400 font-semibold mt-0.5">
                {totals?.totalHadir ?? 0} Hadir • {filteredRows.length} Unit
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0173b6] flex items-center justify-center shrink-0">
              <Users size={22} />
            </div>
          </div>

          {/* CARD 2: % KEHADIRAN HARIAN */}
          <div className="gsap-daily-kpi bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  % Kehadiran Harian
                </p>
                <span className="badge badge-xs badge-success text-[9px] font-bold text-white">Rate</span>
              </div>
              <p className="text-2xl font-black text-emerald-600 font-mono tabular-nums mt-0.5">
                {totals?.persenKehadiran ?? 0}%
              </p>
              <p className="text-[10px] font-mono tabular-nums text-slate-400 font-semibold mt-0.5">
                {(totals?.totalHadir ?? 0) +
                  (totals?.totalCuti ?? 0) +
                  (totals?.totalCutiKhusus ?? 0) +
                  (totals?.totalIzin ?? 0) +
                  (totals?.totalSakit ?? 0)}{" "}
                / {Math.max(0, (totals?.jumlahKaryawan ?? 0) - (totals?.totalLibur ?? 0))} Pegawai Wajib
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CalendarDays size={22} />
            </div>
          </div>

          {/* CARD 3: PERBANDINGAN USER TEPAT WAKTU VS TERLAMBAT (Seragam dengan Rekap Bulanan) */}
          {(() => {
            const totalHadir = totals?.totalHadir ?? 0;
            const tepatWaktu = totals?.totalTepatWaktu ?? 0;
            const terlambat = totals?.totalTerlambat ?? 0;
            const tepatPct = totalHadir > 0 ? Math.round((tepatWaktu / totalHadir) * 100) : 0;
            const telatPct = totalHadir > 0 ? 100 - tepatPct : 0;
            return (
              <div className="gsap-daily-kpi bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Tepat Waktu vs Telat
                  </p>
                  <Clock size={14} className="text-slate-400 shrink-0" />
                </div>

                <div className="grid grid-cols-2 gap-2 my-1.5 items-center">
                  <div className="bg-emerald-50/70 border border-emerald-200/60 rounded-xl px-2.5 py-1.5">
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-base font-black text-emerald-600 font-mono tabular-nums leading-none">
                        {tepatWaktu}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-emerald-700">User</span>
                    </div>
                    <p className="text-[10px] font-mono tabular-nums text-emerald-700/80 font-semibold mt-0.5 truncate">
                      {tepatPct}% Tepat
                    </p>
                  </div>

                  <div className="bg-amber-50/70 border border-amber-200/60 rounded-xl px-2.5 py-1.5">
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-base font-black text-amber-600 font-mono tabular-nums leading-none">
                        {terlambat}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-amber-700">User</span>
                    </div>
                    <p className="text-[10px] font-mono tabular-nums text-amber-700/80 font-semibold mt-0.5 truncate">
                      {telatPct}% Telat
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden flex">
                    <div
                      style={{ width: `${tepatPct}%` }}
                      className="bg-emerald-500 h-full transition-all duration-500"
                      title={`Tepat Waktu: ${tepatPct}%`}
                    />
                    <div
                      style={{ width: `${telatPct}%` }}
                      className="bg-amber-400 h-full transition-all duration-500"
                      title={`Terlambat: ${telatPct}%`}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* CARD 4: TOTAL ALPHA */}
          <div className="gsap-daily-kpi bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Alpha
              </p>
              <p className="text-2xl font-black text-rose-600 font-mono tabular-nums mt-0.5">
                {totals?.totalAlpha ?? 0}{" "}
                <span className="text-xs font-semibold text-slate-400 font-sans">Pegawai</span>
              </p>
              <p className="text-[10px] font-mono tabular-nums text-slate-400 font-semibold mt-0.5">
                {totals?.persenAlpha ?? 0}% dari total pegawai
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle size={22} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setStatusModalSearch("");
              setStatusModalKey("cuti");
            }}
            className="gsap-daily-kpi text-left w-full bg-white border border-slate-200/90 hover:border-indigo-300 hover:shadow-sm hover:-translate-y-0.5 active:scale-[0.99] rounded-2xl p-4 shadow-2xs flex items-center justify-between transition-all cursor-pointer"
            title="Klik untuk melihat daftar pegawai Cuti Tahunan hari ini"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Cuti Tahunan
              </p>
              <p className="text-xl font-black text-indigo-600 font-mono tabular-nums mt-0.5">
                {totals?.totalCuti ?? 0}{" "}
                <span className="text-xs font-sans font-semibold text-slate-400">Pegawai</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Palmtree size={20} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusModalSearch("");
              setStatusModalKey("cuti_khusus");
            }}
            className="gsap-daily-kpi text-left w-full bg-white border border-cyan-200/90 hover:border-cyan-400 hover:shadow-sm hover:-translate-y-0.5 active:scale-[0.99] rounded-2xl p-4 shadow-2xs flex items-center justify-between transition-all cursor-pointer"
            title="Klik untuk melihat daftar pegawai Cuti Khusus hari ini"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">
                Cuti Khusus
              </p>
              <p className="text-xl font-black text-cyan-700 font-mono tabular-nums mt-0.5">
                {totals?.totalCutiKhusus ?? 0}{" "}
                <span className="text-xs font-sans font-semibold text-slate-400">Pegawai</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
              <Calendar size={20} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusModalSearch("");
              setStatusModalKey("izin");
            }}
            className="gsap-daily-kpi text-left w-full bg-white border border-slate-200/90 hover:border-sky-300 hover:shadow-sm hover:-translate-y-0.5 active:scale-[0.99] rounded-2xl p-4 shadow-2xs flex items-center justify-between transition-all cursor-pointer"
            title="Klik untuk melihat daftar pegawai Izin hari ini"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Izin
              </p>
              <p className="text-xl font-black text-sky-600 font-mono tabular-nums mt-0.5">
                {totals?.totalIzin ?? 0}{" "}
                <span className="text-xs font-sans font-semibold text-slate-400">Pegawai</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Users size={20} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusModalSearch("");
              setStatusModalKey("sakit");
            }}
            className="gsap-daily-kpi text-left w-full bg-white border border-slate-200/90 hover:border-teal-300 hover:shadow-sm hover:-translate-y-0.5 active:scale-[0.99] rounded-2xl p-4 shadow-2xs flex items-center justify-between transition-all cursor-pointer"
            title="Klik untuk melihat daftar pegawai Sakit hari ini"
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sakit
              </p>
              <p className="text-xl font-black text-teal-600 font-mono tabular-nums mt-0.5">
                {totals?.totalSakit ?? 0}{" "}
                <span className="text-xs font-sans font-semibold text-slate-400">Pegawai</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <Stethoscope size={20} />
            </div>
          </button>

          <div className="gsap-daily-kpi col-span-2 sm:col-span-1 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Libur / Off
              </p>
              <p className="text-xl font-black text-slate-600 font-mono tabular-nums mt-0.5">
                {totals?.totalLibur ?? 0}{" "}
                <span className="text-xs font-sans font-semibold text-slate-400">Pegawai</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <Coffee size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* LAYER 4: GRAFIK (PIE OVERALL + BAR % KEHADIRAN + BAR % ALPHA/TELAT) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Chart 1: Pie/Donut Chart Overall (Hadir, Cuti, Izin, Sakit, Alpha) */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black text-[#05445e] uppercase tracking-tight flex items-center gap-2">
                <PieChart size={16} className="text-[#0173b6]" />
                <span>Overall Kehadiran</span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                {totals?.jumlahKaryawan ?? 0} Karyawan • {formatTanggalIndonesia(selectedDate)}
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="h-56 flex items-center justify-center">
              <Loader2 size={24} className="animate-spin text-[#0173b6]" />
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
              <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r={donutSegments.radius}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="22"
                  />
                  {donutSegments.arcs.map((arc) => (
                    <circle
                      key={arc.key}
                      cx="70"
                      cy="70"
                      r={donutSegments.radius}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={hoveredSegment === arc.key ? "26" : "22"}
                      strokeDasharray={arc.dashArray}
                      strokeDashoffset={arc.dashOffset}
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setHoveredSegment(arc.key)}
                      onMouseLeave={() => setHoveredSegment(null)}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-2xl font-black text-slate-900 font-mono tabular-nums leading-none">
                    {donutSegments.totalNonLibur}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                    Wajib Dinas
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2">
                {donutSegments.arcs.map((arc) => (
                  <div
                    key={arc.key}
                    onMouseEnter={() => setHoveredSegment(arc.key)}
                    onMouseLeave={() => setHoveredSegment(null)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer ${
                      hoveredSegment === arc.key
                        ? "bg-slate-50 border-slate-300 shadow-2xs"
                        : "border-slate-100 hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: arc.color }}
                      />
                      <span className="font-bold text-slate-800">{arc.label}</span>
                    </div>
                    <div className="flex items-center gap-2.5 font-mono tabular-nums">
                      <span className="font-black text-slate-900">{arc.count}</span>
                      <span className="text-[11px] font-semibold text-slate-500 w-12 text-right">
                        {arc.pct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Chart 2: Bar Chart % Kehadiran per Unit */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black text-[#05445e] uppercase tracking-tight flex items-center gap-2">
                <BarChart3 size={16} className="text-emerald-600" />
                <span>Persentase Kehadiran per Unit (Tertinggi)</span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Rumus: (Hadir + Cuti Tahunan + Cuti Khusus + Izin + Sakit) / (Jumlah Karyawan - Libur)
              </p>
            </div>
            <span className="badge badge-sm bg-emerald-50 text-emerald-700 border-emerald-200 font-bold">
              {sortedHighestAttendance.length} Unit
            </span>
          </div>

          {isLoading ? (
            <div className="h-56 flex items-center justify-center">
              <Loader2 size={24} className="animate-spin text-[#0173b6]" />
            </div>
          ) : sortedHighestAttendance.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-12">Belum ada data unit.</p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-2">
              {sortedHighestAttendance.map((unit) => (
                <div key={unit.unit} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 truncate max-w-[60%]">
                      {unit.unit}
                    </span>
                    <span className="font-mono tabular-nums font-black text-emerald-700">
                      {unit.persenKehadiran}%{" "}
                      <span className="text-[10px] font-semibold text-slate-400">
                        ({unit.totalHadir + unit.totalCuti + unit.totalCutiKhusus + unit.totalIzin + unit.totalSakit}/
                        {Math.max(0, unit.jumlahKaryawan - unit.totalLibur)})
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        unit.persenKehadiran >= 85
                          ? "bg-emerald-500"
                          : unit.persenKehadiran >= 60
                          ? "bg-amber-400"
                          : "bg-rose-500"
                      }`}
                      style={{ width: `${Math.min(unit.persenKehadiran, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chart 3: Bar Chart % Alpha & % Keterlambatan per Unit */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-black text-[#05445e] uppercase tracking-tight">
              Rasio Alpha &amp; Keterlambatan per Unit
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Diurutkan dari persentase Alpha tertinggi per unit kerja.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 text-rose-700">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />% Alpha
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />% Keterlambatan
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 max-h-72 overflow-y-auto pr-1">
          {sortedAlphaUnits.map((unit) => (
            <div
              key={unit.unit}
              className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 truncate">{unit.unit}</span>
                <span className="font-mono tabular-nums text-[11px] font-bold text-slate-500">
                  {unit.jumlahKaryawan} org
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
                <span className="w-16 text-rose-700 font-bold">
                  Alpha {unit.persenAlpha}%
                </span>
                <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-500 rounded-full"
                    style={{ width: `${Math.min(unit.persenAlpha, 100)}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
                <span className="w-16 text-amber-700 font-bold">
                  Telat {unit.persenKeterlambatan}%
                </span>
                <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: `${Math.min(unit.persenKeterlambatan, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* LAYER 5: TABEL REKAP HARIAN PER UNIT (FORMAT SPREADSHEET 30 NOV 2026) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-bold text-[#05445e]">
            Tabel Rekapitulasi per Unit / Departemen
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            Klik baris unit untuk melihat detail pegawai
          </span>
        </div>

        {/* DAFTAR PEGAWAI UNIT TERPILIH (MUNCUL OTOMATIS SAAT FILTER UNIT DIPILIH) */}
        {activeUnitRow && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden mb-4">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#05445e] uppercase tracking-tight">
                  Daftar Karyawan — {activeUnitRow.unit}
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  {activeUnitRow.jumlahKaryawan} Pegawai • {formatTanggalIndonesia(selectedDate)}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "all", label: "Semua" },
                  { key: "hadir", label: "Hadir" },
                  { key: "telat", label: "Telat" },
                  { key: "cuti", label: "Cuti Tahunan" },
                  { key: "cuti_khusus", label: "Cuti Khusus" },
                  { key: "izin", label: "Izin" },
                  { key: "sakit", label: "Sakit" },
                  { key: "alpha", label: "Alpha" },
                  { key: "libur", label: "Libur" },
                ].map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setInlineEmpStatusFilter(st.key)}
                    className={`btn btn-xs rounded-lg font-bold ${
                      inlineEmpStatusFilter === st.key
                        ? "bg-[#0173b6] text-white border-[#0173b6]"
                        : "btn-ghost text-slate-600"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#05445e] text-white text-[11px] font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4 text-center w-14">No</th>
                    <th className="py-3 px-4">Nama Karyawan</th>
                    <th className="py-3 px-4">Jadwal Shift</th>
                    <th className="py-3 px-4 text-center">Jam Masuk</th>
                    <th className="py-3 px-4 text-center">Jam Pulang</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {inlineFilteredEmployees.map((emp, idx) => (
                    <tr key={emp.id} className="hover:bg-sky-50/40 transition-colors">
                      <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-500 font-bold">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{emp.nama}</p>
                        <p className="text-[11px] text-slate-400">{emp.jabatan}</p>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">
                        {emp.shift_name || "-"}
                      </td>
                      <td className="py-3 px-4 text-center font-mono tabular-nums font-bold text-slate-800">
                        {emp.jam_masuk || "-"}
                      </td>
                      <td className="py-3 px-4 text-center font-mono tabular-nums font-bold text-slate-800">
                        {emp.jam_keluar || "-"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${getStatusBadgeClass(
                            emp.status
                          )}`}
                        >
                          {emp.status === "cuti_khusus" ? "cuti khusus" : emp.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {inlineFilteredEmployees.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 font-semibold">
                        Tidak ada karyawan pada filter status ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#05445e] text-white text-[11px] font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-4 text-center">No</th>
                  <th className="py-3.5 px-4">Unit / Departemen</th>
                  <th className="py-3.5 px-3 text-center">Jml Karyawan</th>
                  <th className="py-3.5 px-3 text-center">Total Hadir</th>
                  <th className="py-3.5 px-3 text-center">Terlambat</th>
                  <th className="py-3.5 px-3 text-center">Alpha</th>
                  <th className="py-3.5 px-3 text-center">Libur</th>
                  <th className="py-3.5 px-3 text-center">Cuti</th>
                  <th className="py-3.5 px-3 text-center">Cuti Khusus</th>
                  <th className="py-3.5 px-3 text-center">Izin</th>
                  <th className="py-3.5 px-3 text-center">Sakit</th>
                  <th className="py-3.5 px-3 text-center">% Kehadiran</th>
                  <th className="py-3.5 px-3 text-center">% Telat</th>
                  <th className="py-3.5 px-3 text-center">% Alpha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {isLoading ? (
                  <tr>
                    <td colSpan={14} className="py-12 text-center text-slate-500">
                      <Loader2 size={22} className="animate-spin mx-auto text-[#0173b6] mb-2" />
                      Menghitung data presensi harian...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="py-12 text-center text-slate-400 font-semibold">
                      Tidak ada data unit pada tanggal ini.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr
                      key={row.unit}
                      onClick={() => {
                        setEmployeeStatusFilter("all");
                        setSelectedUnitModal(row);
                      }}
                      className="gsap-daily-row hover:bg-sky-50/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-500 font-bold">
                        {row.no}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {row.unit}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-slate-800">
                        {row.jumlahKaryawan}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-emerald-700">
                        {row.totalHadir}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-amber-700">
                        {row.totalTerlambat}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-rose-700">
                        {row.totalAlpha}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-600">
                        {row.totalLibur}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-indigo-700">
                        {row.totalCuti}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-cyan-700">
                        {row.totalCutiKhusus}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-sky-700">
                        {row.totalIzin}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-teal-700">
                        {row.totalSakit}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-black text-emerald-700">
                        {row.persenKehadiran}%
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-amber-700 font-semibold">
                        {row.persenKeterlambatan}%
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-rose-700 font-semibold">
                        {row.persenAlpha}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {totals && filteredRows.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 border-t-2 border-slate-300 text-xs font-black text-slate-900 font-mono tabular-nums">
                    <td className="py-3.5 px-4" />
                    <td className="py-3.5 px-4 font-sans uppercase tracking-wider">
                      Total Karyawan
                    </td>
                    <td className="py-3.5 px-3 text-center">{totals.jumlahKaryawan}</td>
                    <td className="py-3.5 px-3 text-center text-emerald-700">
                      {totals.totalHadir}
                    </td>
                    <td className="py-3.5 px-3 text-center text-amber-700">
                      {totals.totalTerlambat}
                    </td>
                    <td className="py-3.5 px-3 text-center text-rose-700">
                      {totals.totalAlpha}
                    </td>
                    <td className="py-3.5 px-3 text-center">{totals.totalLibur}</td>
                    <td className="py-3.5 px-3 text-center text-indigo-700">
                      {totals.totalCuti}
                    </td>
                    <td className="py-3.5 px-3 text-center text-cyan-700">
                      {totals.totalCutiKhusus}
                    </td>
                    <td className="py-3.5 px-3 text-center text-sky-700">
                      {totals.totalIzin}
                    </td>
                    <td className="py-3.5 px-3 text-center text-teal-700">
                      {totals.totalSakit}
                    </td>
                    <td className="py-3.5 px-3 text-center text-emerald-700">
                      {totals.persenKehadiran}%
                    </td>
                    <td className="py-3.5 px-3 text-center text-amber-700">
                      {totals.persenKeterlambatan}%
                    </td>
                    <td className="py-3.5 px-3 text-center text-rose-700">
                      {totals.persenAlpha}%
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>

      {/* MODAL DETAIL PEGAWAI UNIT */}
      {selectedUnitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
            <div className="px-6 py-4 bg-[#05445e] text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-black tracking-tight">
                  Detail Kehadiran — {selectedUnitModal.unit}
                </h3>
                <p className="text-xs text-blue-200 font-mono tabular-nums mt-0.5">
                  {formatTanggalIndonesia(selectedDate)} •{" "}
                  {selectedUnitModal.jumlahKaryawan} Pegawai
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUnitModal(null)}
                className="p-2 rounded-xl hover:bg-white/10 text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5 shrink-0">
              {[
                { key: "all", label: "Semua" },
                { key: "hadir", label: "Hadir" },
                { key: "telat", label: "Telat" },
                { key: "cuti", label: "Cuti Tahunan" },
                { key: "cuti_khusus", label: "Cuti Khusus" },
                { key: "izin", label: "Izin" },
                { key: "sakit", label: "Sakit" },
                { key: "alpha", label: "Alpha" },
                { key: "libur", label: "Libur" },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setEmployeeStatusFilter(st.key)}
                  className={`btn btn-xs rounded-lg font-bold ${
                    employeeStatusFilter === st.key
                      ? "bg-[#0173b6] text-white border-[#0173b6]"
                      : "btn-ghost text-slate-600"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Pegawai</th>
                    <th className="py-2.5 px-3">Shift</th>
                    <th className="py-2.5 px-3 text-center">Masuk</th>
                    <th className="py-2.5 px-3 text-center">Pulang</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {modalEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-slate-900">{emp.nama}</p>
                        <p className="text-[11px] text-slate-400">{emp.jabatan}</p>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-700">
                        {emp.shift_name || "-"}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-slate-800">
                        {emp.jam_masuk || "-"}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-slate-800">
                        {emp.jam_keluar || "-"}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${getStatusBadgeClass(
                            emp.status
                          )}`}
                        >
                          {emp.status === "cuti_khusus" ? "cuti khusus" : emp.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {modalEmployees.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Tidak ada pegawai pada filter status ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DAFTAR PEGAWAI BERDASARKAN CARD STATUS HARIAN (Cuti Tahunan, Cuti Khusus, Izin, Sakit) */}
      {statusModalKey && (() => {
        const titleMap: Record<"cuti" | "cuti_khusus" | "izin" | "sakit", string> = {
          cuti: "Cuti Tahunan",
          cuti_khusus: "Cuti Khusus",
          izin: "Izin",
          sakit: "Sakit",
        };
        const titleLabel = titleMap[statusModalKey];
        const queryLower = statusModalSearch.trim().toLowerCase();

        const rows = filteredRows.flatMap((unitRow) =>
          unitRow.employees
            .filter((emp) => emp.status === statusModalKey)
            .filter(
              (emp) =>
                !queryLower ||
                emp.nama.toLowerCase().includes(queryLower) ||
                emp.jabatan.toLowerCase().includes(queryLower) ||
                unitRow.unit.toLowerCase().includes(queryLower)
            )
            .map((emp) => ({ ...emp, unit: unitRow.unit }))
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
              <div className="sticky top-0 bg-[#05445e] text-white px-6 py-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold leading-snug">
                    Daftar Pegawai {titleLabel}
                  </h3>
                  <p className="text-xs text-sky-100 mt-0.5 font-mono tabular-nums">
                    {formatTanggalIndonesia(selectedDate)} • {rows.length} Pegawai
                    {selectedUnitFilter.value !== "all" ? ` • ${selectedUnitFilter.value}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusModalKey(null)}
                  className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="px-6 py-3.5 border-b border-slate-100 bg-slate-50/70">
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={statusModalSearch}
                    onChange={(e) => setStatusModalSearch(e.target.value)}
                    placeholder="Cari nama, jabatan, atau unit..."
                    className="w-full h-[38px] pl-9 pr-8 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0173b6]/20 focus:border-[#0173b6]"
                  />
                  {statusModalSearch && (
                    <button
                      type="button"
                      onClick={() => setStatusModalSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-y-auto flex-1">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 sticky top-0">
                    <tr>
                      <th className="py-3 px-5">Pegawai</th>
                      <th className="py-3 px-4">Unit / Departemen</th>
                      <th className="py-3 px-4">Shift</th>
                      <th className="py-3 px-5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((emp) => (
                      <tr key={`${emp.unit}-${emp.id}`} className="hover:bg-slate-50/80">
                        <td className="py-3 px-5">
                          <p className="font-bold text-slate-900">{emp.nama}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{emp.jabatan}</p>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          {emp.unit}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-600">
                          {emp.shift_name || "-"}
                        </td>
                        <td className="py-3 px-5 text-center">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${getStatusBadgeClass(
                              emp.status
                            )}`}
                          >
                            {titleLabel}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {rows.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-slate-400">
                          Tidak ada pegawai dengan status {titleLabel} pada tanggal ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStatusModalKey(null)}
                  className="btn btn-sm bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl px-5 font-bold text-xs"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
