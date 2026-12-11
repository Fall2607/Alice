"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Select, { type StylesConfig } from "react-select";
import { CUTI_TYPE_CONFIGS, getCutiTypeConfig, isCutiKhususType } from "@/app/lib/cutiConstants";
import { showErrorToast, showSuccessToast } from "@/app/components/admin/Alert";

export interface TargetKaryawanAdjust {
  readonly id: string;
  readonly nip?: string;
  readonly nama_lengkap: string;
  readonly nama_departemen: string;
  readonly nama_jabatan?: string;
  readonly sisa_cuti?: number;
  readonly cuti_terpakai?: number;
}

interface CutiOptionItem {
  readonly value: string;
  readonly label: string;
  readonly category: "tahunan" | "khusus";
}

interface DayScheduleInfo {
  readonly isLibur: boolean;
  readonly shiftLabel: string | null;
}

export interface EditingDirectCuti {
  readonly id: string;
  readonly jenis_cuti: string;
  readonly tanggal_mulai: string;
  readonly tanggal_selesai: string;
  readonly jumlah_hari: number;
  readonly alasan?: string;
  readonly is_potong_saldo?: boolean;
}

interface HcAdjustCutiModalProps {
  readonly isOpen: boolean;
  readonly karyawan: TargetKaryawanAdjust | null;
  readonly editingCuti?: EditingDirectCuti | null;
  readonly actorUserId?: string;
  readonly actorKaryawanId?: string;
  readonly onClose: () => void;
  readonly onSuccess: () => void;
}

const CUTI_OPTIONS: readonly CutiOptionItem[] = CUTI_TYPE_CONFIGS.map((cfg) => ({
  value: cfg.value,
  label: cfg.label,
  category: cfg.category,
}));

function formatDateKey(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getNextMonthPeriod(period: string): string {
  const [yStr, mStr] = period.split("-");
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10);
  if (m >= 12) return `${y + 1}-01`;
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}

function formatShortShiftLabel(namaShift?: string | null): string | null {
  if (!namaShift) return null;
  const lower = namaShift.toLowerCase();
  if (lower.includes("libur") || lower.includes("off") || lower.includes("lepas")) return "Libur";
  if (lower.includes("cuti khusus")) return "Cuti Khusus";
  if (lower.includes("cuti")) return "Cuti";
  if (lower.includes("sakit")) return "Sakit";
  if (lower.includes("pagi")) return "Pagi";
  if (lower.includes("middle")) return "Middle";
  if (lower.includes("siang")) return "Siang";
  if (lower.includes("malam")) return "Malam";
  if (lower.includes("8-4")) return "08–16";
  if (lower.includes("8-5")) return "08–17";
  if (lower.includes("7-4")) return "07–16";
  return namaShift.length > 9 ? `${namaShift.slice(0, 8)}…` : namaShift;
}

const selectStyles: StylesConfig<CutiOptionItem, false> = {
  control: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused ? "#ffffff" : "#f8fafc",
    borderColor: state.isFocused ? "#0173b6" : "#cbd5e1",
    boxShadow: state.isFocused ? "0 0 0 2px rgba(1, 115, 182, 0.15)" : "none",
    minHeight: "44px",
    padding: "2px 8px",
    borderRadius: "0.75rem",
    cursor: "pointer",
    fontSize: "0.8125rem",
    fontWeight: 600,
    color: "#0f172a",
  }),
  menu: (base) => ({
    ...base,
    zIndex: 60,
    borderRadius: "0.875rem",
    overflow: "hidden",
    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.12)",
    border: "1px solid #e2e8f0",
    padding: "6px",
  }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isSelected ? "#0173b6" : state.isFocused ? "#f0f7fc" : "#ffffff",
    color: state.isSelected ? "#ffffff" : "#1e293b",
    fontWeight: state.isSelected ? 700 : 600,
    borderRadius: "0.5rem",
    cursor: "pointer",
    padding: "9px 12px",
    fontSize: "0.8125rem",
  }),
};

export default function HcAdjustCutiModal({
  isOpen,
  karyawan,
  editingCuti = null,
  actorUserId,
  actorKaryawanId,
  onClose,
  onSuccess,
}: HcAdjustCutiModalProps) {
  const isEditMode = Boolean(editingCuti);
  const [activeMode, setActiveMode] = useState<"DIRECT_CUTI" | "ADJUST_SALDO">("DIRECT_CUTI");

  // State Tab 1: Input & Plot Cuti Langsung
  const [jenisCuti, setJenisCuti] = useState<string>("Tahunan");
  const [potongSaldo, setPotongSaldo] = useState<boolean>(true);
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => {
    const now = new Date();
    const target =
      now.getDate() >= 26 ? new Date(now.getFullYear(), now.getMonth() + 1, 1) : now;
    return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}`;
  });
  const [selectedDates, setSelectedDates] = useState<readonly Date[]>([]);
  const [directReason, setDirectReason] = useState<string>("");
  const [scheduleMap, setScheduleMap] = useState<Record<string, DayScheduleInfo>>({});
  const [isFixedSchedule, setIsFixedSchedule] = useState<boolean>(false);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState<boolean>(false);

  // State Tab 2: Adjust Kuota Saldo (+/-)
  const [operation, setOperation] = useState<"ADD" | "SUBTRACT" | "SET">("ADD");
  const [adjustDays, setAdjustDays] = useState<number>(1);
  const [adjustReason, setAdjustReason] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveMode("DIRECT_CUTI");
    setOperation("ADD");
    setAdjustDays(1);
    setAdjustReason("");

    if (editingCuti) {
      setJenisCuti(editingCuti.jenis_cuti || "Tahunan");
      setPotongSaldo(editingCuti.is_potong_saldo !== false);
      const cleanedReason = (editingCuti.alasan || "")
        .replace(/\[DATES:.*?\]/g, "")
        .replace(/\[INPUT LANGSUNG HC\]/g, "")
        .trim();
      setDirectReason(cleanedReason);

      const parsedDates: Date[] = [];
      const datesMatch = editingCuti.alasan?.match(/\[DATES:\s*([^\]]+)\]/);
      if (datesMatch) {
        for (const ds of datesMatch[1].split(",").map((s) => s.trim()).filter(Boolean)) {
          const [yy, mm, dd] = ds.split("-").map(Number);
          if (yy && mm && dd) parsedDates.push(new Date(yy, mm - 1, dd));
        }
      } else if (editingCuti.tanggal_mulai && editingCuti.tanggal_selesai) {
        const start = new Date(editingCuti.tanggal_mulai);
        const end = new Date(editingCuti.tanggal_selesai);
        const cur = new Date(start);
        while (cur <= end) {
          parsedDates.push(new Date(cur));
          cur.setDate(cur.getDate() + 1);
        }
      }
      setSelectedDates(parsedDates);

      if (parsedDates.length > 0) {
        const first = parsedDates[0];
        const target =
          first.getDate() >= 26
            ? new Date(first.getFullYear(), first.getMonth() + 1, 1)
            : first;
        setSelectedPeriod(
          `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}`
        );
      }
    } else {
      setJenisCuti("Tahunan");
      setPotongSaldo(true);
      setSelectedDates([]);
      setDirectReason("");
    }
  }, [isOpen, karyawan?.id, editingCuti]);

  const periodDates = useMemo(() => {
    if (!selectedPeriod) return [];
    const [yearStr, monthStr] = selectedPeriod.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10) - 1;
    const startDate = new Date(year, month - 1, 26);
    const endDate = new Date(year, month, 25);

    const dates: Date[] = [];
    const cur = new Date(startDate);
    while (cur <= endDate) {
      dates.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    return dates;
  }, [selectedPeriod]);

  const isDateScheduledOff = useCallback(
    (date: Date): boolean => {
      const key = formatDateKey(date);
      const info = scheduleMap[key];
      if (info !== undefined) {
        return info.isLibur;
      }
      if (isFixedSchedule) {
        const dow = date.getDay();
        return dow === 0 || dow === 6;
      }
      return false;
    },
    [scheduleMap, isFixedSchedule]
  );

  useEffect(() => {
    if (!isOpen || !karyawan?.id || !selectedPeriod) return;
    let cancelled = false;

    const loadEmployeeSchedule = async () => {
      try {
        setIsLoadingSchedule(true);
        const nextPeriod = getNextMonthPeriod(selectedPeriod);
        const [currRes, nextRes] = await Promise.all([
          fetch(`/api/karyawan/${karyawan.id}/jadwal-bulanan?month=${selectedPeriod}`, {
            cache: "no-store",
          }),
          fetch(`/api/karyawan/${karyawan.id}/jadwal-bulanan?month=${nextPeriod}`, {
            cache: "no-store",
          }),
        ]);

        const merged: Record<string, DayScheduleInfo> = {};
        let fixedFlag = false;

        for (const res of [currRes, nextRes]) {
          if (res.ok) {
            const json = await res.json();
            if (json.tipe_jadwal && json.tipe_jadwal !== "SHIFT" && json.has_default_schedule) {
              fixedFlag = true;
            }
            if (Array.isArray(json.schedule)) {
              for (const item of json.schedule) {
                const rawName: string | null = item.shift?.nama_shift ?? null;
                const isLibur = Boolean(item.is_libur);
                merged[item.date] = {
                  isLibur,
                  shiftLabel: isLibur ? "Libur" : formatShortShiftLabel(rawName),
                };
              }
            }
          }
        }

        if (!cancelled) {
          setScheduleMap(merged);
          setIsFixedSchedule(fixedFlag);
        }
      } catch (err) {
        console.error("Gagal memuat jadwal pegawai di modal HC:", err);
      } finally {
        if (!cancelled) {
          setIsLoadingSchedule(false);
        }
      }
    };

    loadEmployeeSchedule();
    return () => {
      cancelled = true;
    };
  }, [isOpen, karyawan?.id, selectedPeriod]);

  if (!isOpen || !karyawan) return null;

  const currentSaldo = Number(karyawan.sisa_cuti || 0);
  const activeCutiCfg = getCutiTypeConfig(jenisCuti);
  const isKhusus = isCutiKhususType(jenisCuti);

  const toggleDate = (date: Date) => {
    const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (isDateScheduledOff(normalized)) return;

    const exists = selectedDates.some(
      (d) =>
        d.getFullYear() === normalized.getFullYear() &&
        d.getMonth() === normalized.getMonth() &&
        d.getDate() === normalized.getDate()
    );

    if (exists) {
      setSelectedDates(
        selectedDates.filter(
          (d) =>
            !(
              d.getFullYear() === normalized.getFullYear() &&
              d.getMonth() === normalized.getMonth() &&
              d.getDate() === normalized.getDate()
            )
        )
      );
      return;
    }

    if (isKhusus && activeCutiCfg.quotaCalendarDays && selectedDates.length === 0) {
      const autoDates: Date[] = [];
      let cursor = new Date(normalized);
      let safety = 0;
      while (autoDates.length < activeCutiCfg.quotaCalendarDays && safety < 35) {
        if (!isDateScheduledOff(cursor)) {
          autoDates.push(new Date(cursor));
        }
        cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
        safety++;
      }
      setSelectedDates(autoDates);
      return;
    }

    setSelectedDates([...selectedDates, normalized].sort((a, b) => a.getTime() - b.getTime()));
  };

  const projectedDirectSaldo = potongSaldo
    ? currentSaldo - selectedDates.length
    : currentSaldo;

  const projectedAdjustSaldo =
    operation === "ADD"
      ? currentSaldo + adjustDays
      : operation === "SUBTRACT"
      ? currentSaldo - adjustDays
      : adjustDays;

  const handleSubmitDirectCuti = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDates.length === 0) {
      showErrorToast("Pilih minimal 1 tanggal kerja pada kalender untuk diplot cuti.");
      return;
    }
    if (!directReason.trim()) {
      showErrorToast("Isi keterangan / dasar input cuti oleh HC.");
      return;
    }
    const oldRefund =
      editingCuti && editingCuti.is_potong_saldo !== false
        ? Number(editingCuti.jumlah_hari || 0)
        : 0;
    const effectiveProjectedSaldo = currentSaldo + oldRefund - (potongSaldo ? selectedDates.length : 0);

    if (potongSaldo && effectiveProjectedSaldo < 0) {
      showErrorToast(
        `Sisa saldo cuti (${currentSaldo + oldRefund} hari) tidak mencukupi untuk dipotong ${selectedDates.length} hari.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/cuti/hc-adjust", {
        method: editingCuti ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingCuti
            ? {
                cuti_id: editingCuti.id,
                actor_user_id: actorUserId,
                actor_karyawan_id: actorKaryawanId,
                jenis_cuti: jenisCuti,
                selected_dates: selectedDates.map((d) => formatDateKey(d)),
                potong_saldo: potongSaldo,
                keterangan: directReason.trim(),
              }
            : {
                mode: "DIRECT_CUTI",
                actor_user_id: actorUserId,
                actor_karyawan_id: actorKaryawanId,
                karyawan_id: karyawan.id,
                jenis_cuti: jenisCuti,
                selected_dates: selectedDates.map((d) => formatDateKey(d)),
                potong_saldo: potongSaldo,
                keterangan: directReason.trim(),
              }
        ),
      });
      const json = await res.json();
      if (!res.ok) {
        showErrorToast(json.message || "Gagal menyimpan plot cuti langsung.");
        return;
      }
      showSuccessToast(
        json.message ||
          (editingCuti
            ? "Data cuti berhasil diperbarui & jadwal shift disinkronkan."
            : "Cuti langsung berhasil disimpan & terplot.")
      );
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      showErrorToast("Terjadi kesalahan jaringan saat menyimpan cuti langsung.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitAdjustSaldo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustReason.trim()) {
      showErrorToast("Isi catatan / dasar penyesuaian saldo cuti (misal: kompensasi lembur).");
      return;
    }
    if (projectedAdjustSaldo < 0) {
      showErrorToast("Saldo akhir cuti tidak boleh bernilai negatif.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/cuti/hc-adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "ADJUST_SALDO",
          actor_user_id: actorUserId,
          actor_karyawan_id: actorKaryawanId,
          karyawan_id: karyawan.id,
          operation,
          days: adjustDays,
          keterangan: adjustReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showErrorToast(json.message || "Gagal menyesuaikan saldo cuti.");
        return;
      }
      showSuccessToast(json.message || "Saldo kuota cuti berhasil disesuaikan.");
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      showErrorToast("Terjadi kesalahan jaringan saat menyesuaikan saldo cuti.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const deltaAdjust = projectedAdjustSaldo - currentSaldo;

  return (
    <dialog id="hc_adjust_cuti_modal" className="modal modal-open modal-middle">
      <div className="modal-box max-w-2xl w-full p-0 rounded-2xl border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden bg-white">
        {/* Executive Header (#05445e) */}
        <div className="px-6 py-4 bg-[#05445e] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-sm bg-white/15 border-white/20 text-sky-200 font-bold uppercase tracking-wider text-[10px]">
                {isEditMode ? "Edit Input Cuti — HC & Admin" : "Adjust Cuti — HC & Admin"}
              </span>
              {karyawan.nip && (
                <span className="text-[11px] font-mono tabular-nums text-blue-200">
                  NIP: {karyawan.nip}
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold tracking-tight truncate mt-1">
              {karyawan.nama_lengkap}
            </h3>
            <p className="text-xs text-blue-200/90 truncate">{karyawan.nama_departemen}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-right">
              <p className="text-[9px] font-bold uppercase tracking-wider text-blue-200">
                Sisa Saldo
              </p>
              <p className="text-base font-black font-mono tabular-nums text-white leading-tight">
                {currentSaldo} <span className="text-[10px] font-sans font-semibold">Hari</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-circle btn-ghost text-white/80 hover:text-white hover:bg-white/10"
              title="Tutup Modal"
              aria-label="Tutup"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* daisyUI 5 Tabs Box (2 Tab Terpadu dalam 1 Modal Adjust Cuti) */}
        {!isEditMode && (
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 shrink-0">
            <div role="tablist" className="tabs tabs-box bg-slate-200/70 p-1 rounded-xl grid grid-cols-2">
            <button
              type="button"
              role="tab"
              onClick={() => setActiveMode("DIRECT_CUTI")}
              className={`tab min-h-[40px] rounded-lg text-xs font-bold gap-2 transition-all ${
                activeMode === "DIRECT_CUTI"
                  ? "tab-active bg-[#0173b6]! text-white! shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CalendarPlus size={15} />
              <span>Plot Cuti Langsung</span>
            </button>

            <button
              type="button"
              role="tab"
              onClick={() => setActiveMode("ADJUST_SALDO")}
              className={`tab min-h-[40px] rounded-lg text-xs font-bold gap-2 transition-all ${
                activeMode === "ADJUST_SALDO"
                  ? "tab-active bg-[#0173b6]! text-white! shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <SlidersHorizontal size={15} />
              <span>Adjust Kuota Saldo (+/-)</span>
            </button>
          </div>
          </div>
        )}

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeMode === "DIRECT_CUTI" ? (
            <form id="hc-direct-cuti-form" onSubmit={handleSubmitDirectCuti} className="space-y-5">
              {/* Info Alert */}
              <div role="alert" className="alert bg-sky-50/80 border border-sky-200 text-slate-700 rounded-xl py-3 px-4 text-xs flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-[#0173b6] shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  Input langsung oleh HC/Admin otomatis berstatus <strong>Disetujui</strong> tanpa antrean persetujuan atasan, serta langsung terplot sebagai shift{" "}
                  <strong>{isKhusus ? "Cuti Khusus" : "Cuti"}</strong> di Plotting Shift &amp; Rekap Kehadiran.
                </span>
              </div>

              {/* Fieldset: Jenis Cuti */}
              <fieldset className="fieldset">
                <legend className="fieldset-legend text-xs font-bold text-slate-800 pb-1">
                  Jenis Cuti &amp; Kategori Plot Shift <span className="text-rose-500">*</span>
                </legend>
                <Select
                  options={CUTI_OPTIONS}
                  value={CUTI_OPTIONS.find((o) => o.value === jenisCuti) || CUTI_OPTIONS[0]}
                  onChange={(opt) => {
                    const nextVal = opt ? opt.value : "Tahunan";
                    setJenisCuti(nextVal);
                    setPotongSaldo(!isCutiKhususType(nextVal));
                  }}
                  formatOptionLabel={(opt) => (
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate">{opt.label}</span>
                      <span
                        className={`badge badge-sm font-bold uppercase text-[10px] shrink-0 ${
                          opt.category === "khusus"
                            ? "bg-cyan-100 text-cyan-800 border-cyan-200"
                            : "bg-blue-100 text-[#0173b6] border-blue-200"
                        }`}
                      >
                        {opt.category === "khusus" ? "Plot: Cuti Khusus" : "Plot: Cuti"}
                      </span>
                    </div>
                  )}
                  styles={selectStyles}
                  isSearchable={false}
                />
              </fieldset>

              {/* Fieldset: Pemotongan Saldo */}
              <fieldset className="fieldset">
                <legend className="fieldset-legend text-xs font-bold text-slate-800 pb-1">
                  Pengaturan Pemotongan Saldo Cuti <span className="text-rose-500">*</span>
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPotongSaldo(true)}
                    className={`p-3.5 rounded-xl border text-left transition-all active:scale-[0.98] ${
                      potongSaldo
                        ? "bg-amber-50/80 border-amber-400 ring-2 ring-amber-400/20"
                        : "bg-white border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Potong Saldo Cuti
                      </span>
                      <span className="badge badge-xs bg-amber-100 text-amber-800 border-amber-300 font-mono tabular-nums font-bold">
                        -{selectedDates.length} Hr
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Sisa saldo menjadi{" "}
                      <strong className="font-mono tabular-nums text-slate-800">
                        {currentSaldo - selectedDates.length} Hari
                      </strong>
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPotongSaldo(false)}
                    className={`p-3.5 rounded-xl border text-left transition-all active:scale-[0.98] ${
                      !potongSaldo
                        ? "bg-emerald-50/80 border-emerald-400 ring-2 ring-emerald-400/20"
                        : "bg-white border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Tanpa Potong Saldo
                      </span>
                      <span className="badge badge-xs bg-emerald-100 text-emerald-800 border-emerald-300 font-mono tabular-nums font-bold">
                        0 Hr
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Kompensasi lembur / cuti khusus (tetap{" "}
                      <strong className="font-mono tabular-nums text-emerald-700">
                        {currentSaldo} Hari
                      </strong>
                      )
                    </p>
                  </button>
                </div>
              </fieldset>

              {/* Kalender Shift Pegawai */}
              <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200/90 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Calendar size={14} className="text-[#0173b6]" />
                      <span>Pilih Tanggal Cuti pada Jadwal Pegawai</span>
                      {isLoadingSchedule && (
                        <Loader2 size={13} className="animate-spin text-[#0173b6]" />
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Periode Cut-Off 26–25 • Bebas memilih jumlah hari tanpa batas 4 hari.
                    </p>
                  </div>
                  <input
                    type="month"
                    value={selectedPeriod}
                    onChange={(e) => setSelectedPeriod(e.target.value)}
                    className="input input-sm bg-white border-slate-300 rounded-xl text-xs font-bold text-slate-800 w-full sm:w-auto min-h-[38px]"
                  />
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((day, idx) => (
                    <div
                      key={day}
                      className={`text-center text-[10px] font-bold py-1 uppercase tracking-wider ${
                        idx === 0 || idx === 6 ? "text-rose-600" : "text-slate-600"
                      }`}
                    >
                      {day}
                    </div>
                  ))}
                  {[
                    ...Array(periodDates.length > 0 ? periodDates[0].getDay() : 0).fill(null),
                    ...periodDates,
                  ].map((date: Date | null, idx: number) => {
                    if (!date) return <div key={`empty-hc-${idx}`} className="h-13" />;
                    const dateKey = formatDateKey(date);
                    const orderIdx = selectedDates.findIndex(
                      (d) => formatDateKey(d) === dateKey
                    );
                    const isSelected = orderIdx !== -1;
                    const isOffDay = isDateScheduledOff(date);
                    const shiftLabel = scheduleMap[dateKey]?.shiftLabel ?? null;

                    return (
                      <button
                        key={dateKey}
                        type="button"
                        disabled={isOffDay && !isSelected}
                        onClick={() => toggleDate(date)}
                        title={
                          isOffDay
                            ? `${dateKey} — Hari Libur Jadwal`
                            : `${dateKey} — ${shiftLabel || "Hari Kerja"}`
                        }
                        className={`h-13 px-1 py-1.5 rounded-xl border flex flex-col items-center justify-between transition-all ${
                          isSelected
                            ? isKhusus
                              ? "bg-[#05445e] text-white border-[#05445e] shadow-xs"
                              : "bg-[#0173b6] text-white border-[#0173b6] shadow-xs"
                            : isOffDay
                            ? "bg-slate-100 text-slate-400 border-dashed border-slate-300 cursor-not-allowed"
                            : "bg-white text-slate-800 border-slate-200/90 hover:bg-sky-50 hover:border-[#0173b6]/60 active:scale-95 cursor-pointer"
                        }`}
                      >
                        <span className="text-xs font-bold font-mono tabular-nums leading-none">
                          {date.getDate()}
                        </span>
                        {isSelected ? (
                          <span className="text-[8px] font-bold px-1 py-0.5 rounded bg-white/20 text-white font-mono leading-none">
                            #{orderIdx + 1}
                          </span>
                        ) : isOffDay ? (
                          <span className="text-[8px] font-bold uppercase text-slate-400 leading-none">
                            Libur
                          </span>
                        ) : (
                          <span className="text-[8px] font-semibold text-[#0173b6] truncate max-w-full leading-none">
                            {shiftLabel || "Dinas"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedDates.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {selectedDates.map((d) => {
                        const k = formatDateKey(d);
                        return (
                          <span
                            key={k}
                            className="badge bg-white border-blue-200 text-[#05445e] font-mono tabular-nums font-bold text-[11px] py-2.5 px-2.5 gap-1.5 rounded-lg"
                          >
                            {d.toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                            })}
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedDates(
                                  selectedDates.filter((x) => formatDateKey(x) !== k)
                                )
                              }
                              className="text-slate-400 hover:text-rose-600"
                              title="Hapus tanggal"
                            >
                              <X size={11} />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDates([])}
                      className="btn btn-xs btn-ghost text-rose-600 hover:bg-rose-50 font-bold rounded-lg"
                    >
                      Reset ({selectedDates.length} Hari)
                    </button>
                  </div>
                )}
              </div>

              {potongSaldo && projectedDirectSaldo < 0 && (
                <div role="alert" className="alert bg-rose-50 border border-rose-200 text-rose-700 rounded-xl py-2.5 px-3.5 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>
                    Saldo cuti pegawai ({currentSaldo} hari) kurang dari {selectedDates.length} hari terpilih. Pilih &quot;Tanpa Potong Saldo&quot; atau tambah saldo di tab sebelah.
                  </span>
                </div>
              )}

              {/* Fieldset: Catatan HC */}
              <fieldset className="fieldset">
                <legend className="fieldset-legend text-xs font-bold text-slate-800 pb-1">
                  Catatan / Keterangan HC <span className="text-rose-500">*</span>
                </legend>
                <textarea
                  rows={2}
                  required
                  value={directReason}
                  onChange={(e) => setDirectReason(e.target.value)}
                  placeholder="Contoh: Kompensasi lembur sebelum sistem aktif / Input langsung HC karena pegawai tidak mengajukan via sistem..."
                  className="textarea w-full bg-slate-50/80 border-slate-200/90 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-[#0173b6] focus:outline-none resize-none"
                />
              </fieldset>
            </form>
          ) : (
            <form id="hc-adjust-saldo-form" onSubmit={handleSubmitAdjustSaldo} className="space-y-5">
              {/* Fieldset: Operasi Saldo */}
              <fieldset className="fieldset">
                <legend className="fieldset-legend text-xs font-bold text-slate-800 pb-1">
                  Jenis Penyesuaian Kuota Saldo <span className="text-rose-500">*</span>
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOperation("ADD");
                      if (adjustDays === 0) setAdjustDays(1);
                    }}
                    className={`p-3.5 rounded-xl border text-center transition-all active:scale-95 ${
                      operation === "ADD"
                        ? "bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-bold">+ Tambah Saldo</p>
                    <p className="text-[10px] opacity-80 mt-0.5">Tabungan Lembur / Ekstra</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOperation("SUBTRACT");
                      if (adjustDays === 0) setAdjustDays(1);
                    }}
                    className={`p-3.5 rounded-xl border text-center transition-all active:scale-95 ${
                      operation === "SUBTRACT"
                        ? "bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-bold">- Kurangi Saldo</p>
                    <p className="text-[10px] opacity-80 mt-0.5">Koreksi Pemotongan</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOperation("SET");
                      setAdjustDays(currentSaldo);
                    }}
                    className={`p-3.5 rounded-xl border text-center transition-all active:scale-95 ${
                      operation === "SET"
                        ? "bg-blue-50 border-[#0173b6] text-[#05445e] ring-2 ring-[#0173b6]/20"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-bold">= Set Saldo Baru</p>
                    <p className="text-[10px] opacity-80 mt-0.5">Tetapkan Angka Akhir</p>
                  </button>
                </div>
              </fieldset>

              {/* Fieldset: daisyUI Join Stepper */}
              <fieldset className="fieldset">
                <legend className="fieldset-legend text-xs font-bold text-slate-800 pb-1">
                  {operation === "SET" ? "Nilai Saldo Baru (Hari)" : "Jumlah Hari Penyesuaian"}
                </legend>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="join border border-slate-200 rounded-xl bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setAdjustDays((prev) => Math.max(0, prev - 1))}
                      className="btn btn-sm join-item bg-white hover:bg-slate-100 border-0 text-slate-700 min-h-[38px] px-3"
                      title="Kurangi 1 hari"
                    >
                      <Minus size={15} />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={365}
                      value={adjustDays}
                      onChange={(e) =>
                        setAdjustDays(Math.max(0, parseInt(e.target.value || "0", 10)))
                      }
                      className="input input-sm join-item w-20 text-center font-mono tabular-nums text-base font-black text-slate-900 bg-transparent border-0 focus:outline-none min-h-[38px]"
                    />
                    <button
                      type="button"
                      onClick={() => setAdjustDays((prev) => prev + 1)}
                      className="btn btn-sm join-item bg-white hover:bg-slate-100 border-0 text-slate-700 min-h-[38px] px-3"
                      title="Tambah 1 hari"
                    >
                      <Plus size={15} />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[1, 2, 3, 5, 12].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAdjustDays(preset)}
                        className={`btn btn-xs rounded-lg font-mono tabular-nums font-bold min-h-[32px] px-2.5 ${
                          adjustDays === preset
                            ? "bg-[#0173b6] text-white border-[#0173b6]"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {operation === "ADD"
                          ? `+${preset}`
                          : operation === "SUBTRACT"
                          ? `-${preset}`
                          : preset}{" "}
                        Hr
                      </button>
                    ))}
                  </div>
                </div>
              </fieldset>

              {/* daisyUI Stats Block: Preview Saldo */}
              <div className="stats stats-horizontal w-full bg-slate-50 border border-slate-200 rounded-2xl shadow-2xs">
                <div className="stat py-3 px-4 place-items-center">
                  <div className="stat-title text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Saldo Sebelum
                  </div>
                  <div className="stat-value text-xl font-black font-mono tabular-nums text-slate-700">
                    {currentSaldo} Hr
                  </div>
                </div>

                <div className="stat py-3 px-4 place-items-center">
                  <div className="stat-title text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Perubahan
                  </div>
                  <div
                    className={`stat-value text-xl font-black font-mono tabular-nums ${
                      deltaAdjust > 0
                        ? "text-emerald-600"
                        : deltaAdjust < 0
                        ? "text-rose-600"
                        : "text-slate-600"
                    }`}
                  >
                    {deltaAdjust >= 0 ? `+${deltaAdjust}` : deltaAdjust} Hr
                  </div>
                </div>

                <div className="stat py-3 px-4 place-items-center">
                  <div className="stat-title text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Saldo Sesudah
                  </div>
                  <div
                    className={`stat-value text-xl font-black font-mono tabular-nums ${
                      projectedAdjustSaldo < 0 ? "text-rose-600" : "text-[#0173b6]"
                    }`}
                  >
                    {projectedAdjustSaldo} Hr
                  </div>
                </div>
              </div>

              {/* Fieldset: Catatan Audit */}
              <fieldset className="fieldset">
                <legend className="fieldset-legend text-xs font-bold text-slate-800 pb-1">
                  Catatan / Dasar Penyesuaian Saldo <span className="text-rose-500">*</span>
                </legend>
                <textarea
                  rows={3}
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Contoh: Tambahan 3 hari kuota dari akumulasi lembur karyawan sebelum sistem Alice aktif..."
                  className="textarea w-full bg-slate-50/80 border-slate-200/90 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-[#0173b6] focus:outline-none resize-none"
                />
              </fieldset>
            </form>
          )}
        </div>

        {/* daisyUI Modal Action Footer */}
        <div className="modal-action mt-0 px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn btn-ghost min-h-[44px] px-4 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
          >
            Batal
          </button>

          {activeMode === "DIRECT_CUTI" ? (
            <button
              type="submit"
              form="hc-direct-cuti-form"
              disabled={
                isSubmitting ||
                selectedDates.length === 0 ||
                !directReason.trim() ||
                (potongSaldo && projectedDirectSaldo < 0)
              }
              className="btn min-h-[44px] px-5 rounded-xl bg-[#0173b6] hover:bg-[#05445e] border-0 text-white text-xs font-bold uppercase tracking-wider shadow-xs active:scale-95 transition-all gap-2 disabled:bg-slate-300"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Menyimpan &amp; Plotting...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  <span>Simpan &amp; Plot Cuti ({selectedDates.length} Hari)</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="submit"
              form="hc-adjust-saldo-form"
              disabled={
                isSubmitting ||
                !adjustReason.trim() ||
                projectedAdjustSaldo < 0 ||
                ((operation === "ADD" || operation === "SUBTRACT") && adjustDays <= 0)
              }
              className="btn min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-0 text-white text-xs font-bold uppercase tracking-wider shadow-xs active:scale-95 transition-all gap-2 disabled:bg-slate-300"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Menyimpan Saldo...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  <span>Simpan Penyesuaian Saldo</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* daisyUI Backdrop Click-Outside to Close */}
      <form method="dialog" className="modal-backdrop bg-slate-900/55 backdrop-blur-xs">
        <button type="button" onClick={onClose}>
          close
        </button>
      </form>
    </dialog>
  );
}
