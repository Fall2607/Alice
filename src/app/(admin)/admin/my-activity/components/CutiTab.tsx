"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  CalendarDays,
  Send,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Users,
  Edit,
  XCircle,
  Loader2,
  Clock,
  UserCheck,
  History,
  Paperclip,
  Upload,
  Trash2,
  ExternalLink,
  Layers,
  X,
  ChevronDown,
} from "lucide-react";
import Select, { type StylesConfig } from "react-select";
import Swal from "sweetalert2";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  CUTI_TYPE_CONFIGS,
  getCutiTypeConfig,
  isCutiKhususType,
} from "@/app/lib/cutiConstants";
import {
  groupByCutiPeriod,
  type EmployeePeriodMeta,
} from "@/app/lib/cutiPeriodUtils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

interface LeaveHistoryItem {
  readonly id: string;
  readonly type: string;
  readonly range: string;
  readonly tanggal_mulai: string;
  readonly tanggal_selesai: string;
  readonly status: string;
  readonly alasan: string;
  readonly jumlah_hari: number;
  readonly rejected_by?: string | null;
  readonly lampiran_url?: string | null;
}

interface PeerEmployee {
  readonly id: string;
  readonly nama_lengkap: string;
  readonly nama_level?: string | null;
  readonly departemen_id?: string | null;
}

interface RawCutiApiItem {
  readonly id: string;
  readonly jenis_cuti?: string | null;
  readonly tanggal_mulai: string;
  readonly tanggal_selesai: string;
  readonly status: string;
  readonly alasan?: string | null;
  readonly keterangan?: string | null;
  readonly jumlah_hari?: number | null;
  readonly rejected_by?: string | null;
  readonly lampiran_url?: string | null;
}

interface CutiOptionItem {
  readonly value: string;
  readonly label: string;
  readonly category?: "tahunan" | "khusus";
  readonly quotaCalendarDays?: number | null;
}

const CATEGORY_OPTIONS: readonly CutiOptionItem[] = CUTI_TYPE_CONFIGS.map((cfg) => ({
  value: cfg.value,
  label: cfg.label,
  category: cfg.category,
  quotaCalendarDays: cfg.quotaCalendarDays,
}));

interface DayScheduleInfo {
  readonly isLibur: boolean;
  readonly shiftLabel: string | null;
}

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

const parseLeaveReason = (rawReason?: string | null) => {
  if (!rawReason) return { cleanReason: "-", delegasi: null };
  const delegasiMatch = rawReason.match(/\[DELEGASI:\s*(.*?)\]/);
  const delegasi = delegasiMatch ? delegasiMatch[1].trim() : null;
  const cleanReason = rawReason
    .replace(/\[DATES:.*?\]/g, "")
    .replace(/\[DELEGASI:.*?\]/g, "")
    .trim();
  return { cleanReason: cleanReason || "-", delegasi };
};

export default function CutiTab() {
  const [leaveBalance, setLeaveBalance] = useState<number>(0);
  const [employeePeriodMeta, setEmployeePeriodMeta] = useState<EmployeePeriodMeta | null>(null);
  const [leaveHistory, setLeaveHistory] = useState<readonly LeaveHistoryItem[]>([]);
  const [delegationPeers, setDelegationPeers] = useState<readonly PeerEmployee[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [isAllHistoryModalOpen, setIsAllHistoryModalOpen] = useState(false);
  const [openMyActivityPeriodKey, setOpenMyActivityPeriodKey] = useState<string | null>(null);

  const myActivityPeriodGroups = useMemo(() => {
    return groupByCutiPeriod({
      employee: employeePeriodMeta,
      leaves: leaveHistory,
      getLeaveDate: (c) => c.tanggal_mulai,
    });
  }, [employeePeriodMeta, leaveHistory]);

  useEffect(() => {
    if (isAllHistoryModalOpen && myActivityPeriodGroups.length > 0) {
      setOpenMyActivityPeriodKey(myActivityPeriodGroups[0].key);
    }
  }, [isAllHistoryModalOpen, myActivityPeriodGroups]);

  const [leaveForm, setLeaveForm] = useState({
    tanggal_kembali: "",
    alasan: "",
    kategori: "Tahunan",
    delegasi: "",
  });

  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [rescheduleData, setRescheduleData] = useState<LeaveHistoryItem | null>(null);

  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const [selectedDates, setSelectedDates] = useState<readonly Date[]>([]);
  const [scheduleMap, setScheduleMap] = useState<Record<string, DayScheduleInfo>>({});
  const [isFixedSchedule, setIsFixedSchedule] = useState<boolean>(false);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState<boolean>(false);
  const [lampiranFile, setLampiranFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    readonly type: "error" | "success";
    readonly text: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
  const jumlahHari = selectedDates.length;

  const periodDates = useMemo(() => {
    if (!selectedPeriod) return [];
    const [yearStr, monthStr] = selectedPeriod.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10) - 1;
    // Cut-off standar Alice HRIS: 26 bulan lalu s/d 25 bulan terpilih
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

  const activeCutiConfig = useMemo(() => {
    const activeType =
      isRescheduleModalOpen && rescheduleData ? rescheduleData.type : leaveForm.kategori;
    return getCutiTypeConfig(activeType);
  }, [isRescheduleModalOpen, rescheduleData, leaveForm.kategori]);

  const isKhususSelected = activeCutiConfig.category === "khusus";
  const maxAllowedDays = activeCutiConfig.quotaCalendarDays ?? 4;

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
    let cancelled = false;
    const loadMonthlySchedule = async () => {
      try {
        const userString = localStorage.getItem("user");
        if (!userString || !selectedPeriod) return;
        const user = JSON.parse(userString);
        if (!user.karyawan_id) return;

        setIsLoadingSchedule(true);
        const nextPeriod = getNextMonthPeriod(selectedPeriod);
        const [currRes, nextRes] = await Promise.all([
          fetch(`${baseUrl}/karyawan/${user.karyawan_id}/jadwal-bulanan?month=${selectedPeriod}`, {
            cache: "no-store",
          }),
          fetch(`${baseUrl}/karyawan/${user.karyawan_id}/jadwal-bulanan?month=${nextPeriod}`, {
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
        console.error("Gagal memuat plotting shift kalender cuti:", err);
      } finally {
        if (!cancelled) {
          setIsLoadingSchedule(false);
        }
      }
    };

    loadMonthlySchedule();
    return () => {
      cancelled = true;
    };
  }, [baseUrl, selectedPeriod]);

  const toggleDate = (date: Date) => {
    const normalizedClicked = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (isDateScheduledOff(normalizedClicked)) {
      setFeedbackMsg({
        type: "error",
        text: "Tanggal tersebut adalah hari Libur pada jadwal kerja Anda. Silakan pilih tanggal hari kerja aktif.",
      });
      return;
    }

    if (activeCutiConfig.category === "khusus" && activeCutiConfig.quotaCalendarDays) {
      const isSameStart =
        selectedDates.length > 0 &&
        selectedDates[0].getFullYear() === normalizedClicked.getFullYear() &&
        selectedDates[0].getMonth() === normalizedClicked.getMonth() &&
        selectedDates[0].getDate() === normalizedClicked.getDate();

      if (isSameStart) {
        setSelectedDates([]);
      } else {
        const effectiveDates: Date[] = [];
        let cursor = new Date(normalizedClicked);
        let safetyCounter = 0;
        while (
          effectiveDates.length < activeCutiConfig.quotaCalendarDays &&
          safetyCounter < 35
        ) {
          if (!isDateScheduledOff(cursor)) {
            effectiveDates.push(new Date(cursor));
          }
          cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
          safetyCounter++;
        }
        setSelectedDates(effectiveDates);
      }
      setFeedbackMsg(null);
      return;
    }

    const isSelected = selectedDates.some(
      (d) =>
        d.getFullYear() === normalizedClicked.getFullYear() &&
        d.getMonth() === normalizedClicked.getMonth() &&
        d.getDate() === normalizedClicked.getDate()
    );
    if (isSelected) {
      setSelectedDates(
        selectedDates.filter(
          (d) =>
            !(
              d.getFullYear() === normalizedClicked.getFullYear() &&
              d.getMonth() === normalizedClicked.getMonth() &&
              d.getDate() === normalizedClicked.getDate()
            )
        )
      );
    } else {
      if (selectedDates.length >= 4) {
        setFeedbackMsg({
          type: "error",
          text: "Maksimal 4 hari cuti tahunan dalam satu pengajuan.",
        });
        return;
      }
      setSelectedDates(
        [...selectedDates, normalizedClicked].sort((a, b) => a.getTime() - b.getTime())
      );
    }
    setFeedbackMsg(null);
  };

  const fetchCutiData = useCallback(async () => {
    try {
      const userString = localStorage.getItem("user");
      if (!userString) return;
      const user = JSON.parse(userString);
      if (!user.karyawan_id) return;

      const karyawanRes = await fetch(`${baseUrl}/karyawan/${user.karyawan_id}`);
      if (karyawanRes.ok) {
        const kData = await karyawanRes.json();
        setLeaveBalance(kData.sisa_cuti !== undefined ? kData.sisa_cuti : 0);
        setEmployeePeriodMeta({
          tanggal_masuk: kData.tanggal_masuk ?? null,
          tanggal_habis_kontrak: kData.tanggal_habis_kontrak ?? null,
        });

        const combinedPeers: PeerEmployee[] = [];
        if (kData.departemen_id) {
          const peersRes = await fetch(
            `${baseUrl}/karyawan?departemen_id=${kData.departemen_id}`
          );
          if (peersRes.ok) {
            combinedPeers.push(...(await peersRes.json()));
          }
        }

        const subRes = await fetch(`${baseUrl}/karyawan?superior_id=${user.karyawan_id}`);
        if (subRes.ok) {
          combinedPeers.push(...(await subRes.json()));
        }

        const uniquePeers = Array.from(
          new Map(combinedPeers.map((item) => [item.id, item])).values()
        );
        setDelegationPeers(uniquePeers.filter((p) => p.id !== user.karyawan_id));
      }

      const cutiRes = await fetch(`${baseUrl}/cuti?karyawan_id=${user.karyawan_id}`, {
        cache: "no-store",
      });
      if (cutiRes.ok) {
        const cutiData: RawCutiApiItem[] = await cutiRes.json();
        const mapped: LeaveHistoryItem[] = cutiData.map((c) => ({
          id: c.id,
          type: c.jenis_cuti || "Cuti Tahunan",
          range: `${new Date(c.tanggal_mulai).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })} - ${new Date(c.tanggal_selesai).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}`,
          tanggal_mulai: c.tanggal_mulai,
          tanggal_selesai: c.tanggal_selesai,
          status: c.status,
          alasan: c.alasan || c.keterangan || "-",
          jumlah_hari: c.jumlah_hari || 1,
          rejected_by: c.rejected_by,
          lampiran_url: c.lampiran_url || null,
        }));
        setLeaveHistory(mapped);
      }
    } catch (err) {
      console.error("Gagal memuat data cuti:", err);
    } finally {
      setIsLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    fetchCutiData();
  }, [fetchCutiData]);

  // Run entrance animation ONCE on initial mount with clearProps
  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-cuti-form",
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "all" }
      );

      gsap.fromTo(
        ".gsap-cuti-side",
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [] }
  );

  const checkHariH = (tanggal_mulai: string): boolean => {
    const tm = new Date(tanggal_mulai);
    tm.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today <= tm;
  };

  const handleCancelCuti = async (cuti: LeaveHistoryItem) => {
    if (!checkHariH(cuti.tanggal_mulai)) {
      Swal.fire("Gagal", "Pembatalan cuti maksimal diajukan sebelum hari pelaksanaan.", "error");
      return;
    }

    const res = await Swal.fire({
      title: "Batalkan Cuti?",
      text: "Permohonan pembatalan akan dikirimkan kepada atasan Anda untuk disetujui.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#0173b6",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Batalkan",
      cancelButtonText: "Batal",
    });

    if (!res.isConfirmed) return;

    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) return;
      const user = JSON.parse(userStr);

      const response = await fetch("/api/cuti/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cuti_id: cuti.id, karyawan_id: user.karyawan_id }),
      });

      if (response.ok) {
        Swal.fire("Berhasil", "Permohonan pembatalan cuti berhasil dikirim.", "success").then(() => {
          fetchCutiData();
        });
      } else {
        const err = await response.json();
        Swal.fire("Gagal", err.message || "Gagal membatalkan cuti.", "error");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openRescheduleModal = (cuti: LeaveHistoryItem) => {
    if (!checkHariH(cuti.tanggal_mulai)) {
      Swal.fire("Gagal", "Ganti tanggal hanya dapat dilakukan sebelum hari pelaksanaan.", "error");
      return;
    }
    setRescheduleData(cuti);
    setIsRescheduleModalOpen(true);

    let prevDates: Date[] = [];
    const reasonText = cuti.alasan || "";
    const datesMatch = reasonText.match(/\[DATES:\s*(.*?)\]/);
    if (datesMatch) {
      const datesArr = datesMatch[1].split(",").map((d: string) => d.trim());
      prevDates = datesArr.map((d: string) => new Date(`${d}T00:00:00`));
    } else {
      const startDate = new Date(cuti.tanggal_mulai);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(cuti.tanggal_selesai);
      endDate.setHours(0, 0, 0, 0);
      const cur = new Date(startDate);
      while (cur <= endDate) {
        prevDates.push(new Date(cur));
        cur.setDate(cur.getDate() + 1);
      }
    }

    setSelectedDates(prevDates);
    if (prevDates.length > 0) {
      const firstDate = prevDates[0];
      setSelectedPeriod(
        `${firstDate.getFullYear()}-${String(firstDate.getMonth() + 1).padStart(2, "0")}`
      );
    }

    const { cleanReason } = parseLeaveReason(cuti.alasan);
    setLeaveForm((prev) => ({
      ...prev,
      alasan: cleanReason,
    }));
  };

  const handleRescheduleSubmit = async () => {
    if (!rescheduleData || selectedDates.length === 0) {
      Swal.fire("Error", "Pilih tanggal cuti pengganti pada kalender periodik.", "error");
      return;
    }
    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) return;
      const user = JSON.parse(userStr);

      const formatDates = selectedDates.map((d) => {
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        const dd = String(d.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
      });

      const newAlasan = `${leaveForm.alasan.replace(/\[DATES:.*\]/, "").trim()} [DATES: ${formatDates.join(", ")}]`;

      const res = await fetch("/api/cuti/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cuti_id: rescheduleData.id,
          karyawan_id: user.karyawan_id,
          tanggal_mulai: formatDates[0],
          tanggal_selesai: formatDates[formatDates.length - 1],
          tanggal_kembali: leaveForm.tanggal_kembali || null,
          jumlah_hari: selectedDates.length,
          alasan: newAlasan,
        }),
      });

      if (res.ok) {
        Swal.fire("Berhasil", "Jadwal cuti berhasil diubah.", "success").then(() => {
          setIsRescheduleModalOpen(false);
          fetchCutiData();
        });
      } else {
        const err = await res.json();
        Swal.fire("Gagal", err.message || "Gagal mengubah jadwal cuti.", "error");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCutiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setIsSubmitting(true);

    if (selectedDates.length === 0) {
      setFeedbackMsg({
        type: "error",
        text: "Silakan pilih minimal 1 hari cuti pada kalender periodik.",
      });
      setIsSubmitting(false);
      return;
    }

    if (jumlahHari > maxAllowedDays) {
      setFeedbackMsg({
        type: "error",
        text: `Pengajuan ${activeCutiConfig.shortLabel} maksimal ${maxAllowedDays} hari.`,
      });
      setIsSubmitting(false);
      return;
    }

    if (leaveForm.kategori === "Tahunan" && jumlahHari > leaveBalance) {
      setFeedbackMsg({
        type: "error",
        text: `Sisa kuota cuti tahunan tidak mencukupi (${leaveBalance} hari tersisa).`,
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const userString = localStorage.getItem("user");
      if (!userString) throw new Error("Sesi tidak ditemukan. Silakan login kembali.");
      const user = JSON.parse(userString);

      let uploadedLampiranUrl: string | null = null;
      if (isKhususSelected && lampiranFile) {
        const uploadFormData = new FormData();
        uploadFormData.append("folder", "karyawan");
        uploadFormData.append("file", lampiranFile);
        const uploadRes = await fetch("/api/upload?folder=karyawan", {
          method: "POST",
          body: uploadFormData,
        });
        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok || !uploadJson.url) {
          throw new Error(uploadJson.message || "Gagal mengunggah file lampiran bukti cuti khusus.");
        }
        uploadedLampiranUrl = uploadJson.url;
      }

      const formatYMD = (date: Date) => {
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        const dd = String(date.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
      };

      const earliestDate = selectedDates[0];
      const latestDate = selectedDates[selectedDates.length - 1];
      const dateStrings = selectedDates.map((d) => formatYMD(d)).join(",");
      let finalAlasan = `[DATES: ${dateStrings}] ${leaveForm.alasan}`;
      if (leaveForm.delegasi) {
        finalAlasan += `\n[DELEGASI: ${leaveForm.delegasi}]`;
      }

      const payload = {
        karyawan_id: user.karyawan_id,
        jenis_cuti: leaveForm.kategori,
        tanggal_mulai: formatYMD(earliestDate),
        tanggal_selesai: formatYMD(latestDate),
        tanggal_kembali: leaveForm.tanggal_kembali || null,
        jumlah_hari: jumlahHari,
        keterangan: finalAlasan,
        lampiran_url: uploadedLampiranUrl,
      };

      const res = await fetch(`${baseUrl}/cuti`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal mengajukan cuti.");

      Swal.fire({
        title: "Berhasil Diajukan!",
        text: "Permohonan cuti telah diteruskan kepada atasan untuk proses persetujuan.",
        icon: "success",
        confirmButtonColor: "#0173b6",
      });

      setFeedbackMsg({ type: "success", text: "Pengajuan cuti berhasil dikirim." });
      setLeaveForm({ tanggal_kembali: "", alasan: "", kategori: "Tahunan", delegasi: "" });
      setSelectedDates([]);
      setLampiranFile(null);

      fetchCutiData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      Swal.fire("Gagal", msg, "error");
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const customSelectStyles: StylesConfig<CutiOptionItem, false> = {
    control: (base, state) => ({
      ...base,
      backgroundColor: state.isFocused ? "#ffffff" : "#f8fafc",
      borderColor: state.isFocused ? "#0173b6" : "#cbd5e1",
      boxShadow: state.isFocused ? "0 0 0 2px rgba(1, 115, 182, 0.15)" : "none",
      padding: "3px 6px",
      borderRadius: "0.75rem",
      cursor: "pointer",
      fontSize: "0.8125rem",
      fontWeight: 600,
      color: "#0f172a",
      transition: "all 0.2s ease",
      "&:hover": {
        borderColor: "#0173b6",
      },
    }),
    menu: (base) => ({
      ...base,
      zIndex: 50,
      borderRadius: "0.875rem",
      overflow: "hidden",
      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1)",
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
      padding: "8px 12px",
      fontSize: "0.8125rem",
      transition: "background-color 0.15s ease",
    }),
    singleValue: (base) => ({
      ...base,
      color: "#0f172a",
      fontWeight: 600,
    }),
  };

  const delegationOptions = useMemo<readonly CutiOptionItem[]>(
    () =>
      delegationPeers.map((peer) => ({
        value: peer.nama_lengkap,
        label: `${peer.nama_lengkap}${peer.nama_level ? ` (${peer.nama_level})` : ""}`,
      })),
    [delegationPeers]
  );

  const filteredHistory = useMemo(() => {
    if (statusFilter === "Semua") return leaveHistory;
    if (statusFilter === "Menunggu") {
      return leaveHistory.filter((item) => item.status?.includes("Menunggu"));
    }
    if (statusFilter === "Disetujui") {
      return leaveHistory.filter((item) => item.status === "Disetujui");
    }
    if (statusFilter === "Batal") {
      return leaveHistory.filter(
        (item) => item.status === "Ditolak" || item.status === "Batal"
      );
    }
    return leaveHistory;
  }, [leaveHistory, statusFilter]);

  return (
    <div ref={containerRef} className="space-y-6">
      {/* Grid 2-Kolom: Formulir di Kiri (8 Kolom) & Panel Sisa Cuti + Riwayat di Kanan (4 Kolom - Seragam dengan Tab Presensi) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sisi Kiri: Formulir Pengajuan Cuti (8 Kolom) */}
        <div className="lg:col-span-8">
          <div className="gsap-cuti-form bg-white rounded-2xl shadow-xs border border-slate-200/90 p-6 sm:p-7 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                  <CalendarDays className="text-primary" size={22} />
                  <span>Formulir Pengajuan Cuti Tahunan &amp; Cuti Khusus</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                  Pilih jenis cuti (Tahunan atau Cuti Khusus) dan tentukan tanggal rencana cuti pada kalender periodik cut-off (26 s/d 25).
                </p>
              </div>

            <form className="space-y-5" onSubmit={handleCutiSubmit}>
              {feedbackMsg && (
                <div
                  className={`p-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-3 ${
                    feedbackMsg.type === "error"
                      ? "bg-rose-50 text-rose-800 border border-rose-300"
                      : "bg-emerald-50 text-emerald-800 border border-emerald-300"
                  }`}
                >
                  {feedbackMsg.type === "error" ? (
                    <AlertCircle size={18} className="shrink-0 text-rose-600" />
                  ) : (
                    <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                  )}
                  <span>{feedbackMsg.text}</span>
                </div>
              )}

              {/* Dropdown Kategori Cuti */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  Jenis Cuti <span className="text-rose-500">*</span>
                </label>
                <div className="relative z-30">
                  <Select
                    options={CATEGORY_OPTIONS}
                    value={CATEGORY_OPTIONS.find((c) => c.value === leaveForm.kategori) || null}
                    onChange={(selected) => {
                      setLeaveForm({ ...leaveForm, kategori: selected ? selected.value : "Tahunan" });
                      setSelectedDates([]);
                      setLampiranFile(null);
                      setFeedbackMsg(null);
                    }}
                    formatOptionLabel={(opt) => (
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{opt.label}</span>
                        <span
                          className={`shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            opt.category === "khusus"
                              ? "bg-cyan-50 text-cyan-800 border-cyan-200"
                              : "bg-blue-50 text-[#0173b6] border-blue-200"
                          }`}
                        >
                          {opt.category === "khusus" ? "Cuti Khusus" : "Tahunan"}
                        </span>
                      </div>
                    )}
                    styles={customSelectStyles}
                    isSearchable={false}
                  />
                </div>
              </div>

              {isKhususSelected && (
                <div className="p-3.5 rounded-xl bg-cyan-50/70 border border-cyan-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#05445e] text-white">
                        Kategori: Cuti Khusus
                      </span>
                      <span className="text-[11px] font-bold text-[#05445e] font-mono tabular-nums">
                        Hak {activeCutiConfig.quotaCalendarDays} Hari Efektif
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-medium leading-relaxed">
                      {activeCutiConfig.description} Klik tanggal mulai pada kalender; hari <strong>Libur</strong> pada plotting shift Anda akan dilewati otomatis ke hari kerja berikutnya.
                    </p>
                  </div>
                </div>
              )}

              {/* Kalender Periodik Cut-Off (26 - 25) Tersinkronisasi Plotting Shift */}
              <div className="p-4 sm:p-5 bg-slate-50/90 rounded-2xl border border-slate-200/90 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Calendar size={15} className="text-[#0173b6]" />
                      <span>
                        {isKhususSelected
                          ? `Pilih Tanggal Mulai (${activeCutiConfig.quotaCalendarDays} Hari Sesuai Jadwal Kerja)`
                          : "Kalender Periodik Cut-Off (26 s/d 25)"}
                      </span>
                      {isLoadingSchedule && (
                        <Loader2 size={13} className="animate-spin text-[#0173b6] ml-1" />
                      )}
                    </label>
                    <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-500 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-white border border-slate-300" />
                        Hari Kerja
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-slate-200/80 border border-dashed border-slate-300" />
                        Libur Jadwal (Dilewati)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className={`w-2.5 h-2.5 rounded-sm ${
                            isKhususSelected ? "bg-[#05445e]" : "bg-[#0173b6]"
                          }`}
                        />
                        Tanggal Cuti Terpilih
                      </span>
                    </div>
                  </div>
                  <input
                    type="month"
                    value={selectedPeriod}
                    onChange={(e) => {
                      setSelectedPeriod(e.target.value);
                      setSelectedDates([]);
                    }}
                    className="bg-white border border-slate-300 text-slate-900 py-1.5 px-3 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shadow-2xs self-start sm:self-center"
                  />
                </div>

                {/* Kalender Grid dengan jarak antar sel tegas (tidak berdempetan) */}
                <div className="grid grid-cols-7 gap-2 sm:gap-2.5">
                  {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((day, idx) => (
                    <div
                      key={day}
                      className={`text-center text-[11px] font-bold py-1 uppercase tracking-wider ${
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
                    if (!date) return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
                    const selectedOrderIdx = selectedDates.findIndex(
                      (d) =>
                        d.getFullYear() === date.getFullYear() &&
                        d.getMonth() === date.getMonth() &&
                        d.getDate() === date.getDate()
                    );
                    const isSelected = selectedOrderIdx !== -1;
                    const dateKey = formatDateKey(date);
                    const daySchedule = scheduleMap[dateKey];
                    const isOffDay = isDateScheduledOff(date);
                    const shiftBadge = daySchedule?.shiftLabel ?? null;
                    const isToday = date.toDateString() === new Date().toDateString();

                    return (
                      <button
                        key={dateKey}
                        type="button"
                        disabled={isOffDay && !isSelected}
                        onClick={() => toggleDate(date)}
                        title={
                          isOffDay
                            ? `${dateKey} — Hari Libur Jadwal Kerja`
                            : shiftBadge
                            ? `${dateKey} — Shift ${shiftBadge}`
                            : dateKey
                        }
                        className={`h-14 sm:h-16 px-1.5 py-1.5 rounded-xl border flex flex-col items-center justify-between transition-colors ${
                          isSelected
                            ? isKhususSelected
                              ? "bg-[#05445e] text-white border-[#05445e] shadow-xs ring-2 ring-[#0173b6]/25"
                              : "bg-[#0173b6] text-white border-[#0173b6] shadow-xs ring-2 ring-[#0173b6]/20"
                            : isOffDay
                            ? "bg-slate-100/90 text-slate-400 border-dashed border-slate-300/80 cursor-not-allowed"
                            : "bg-white text-slate-800 border-slate-200/90 hover:bg-sky-50/70 hover:border-[#0173b6]/60 active:scale-[0.98] cursor-pointer"
                        } ${isToday && !isSelected && !isOffDay ? "ring-2 ring-[#0173b6]/35 border-[#0173b6]" : ""}`}
                      >
                        <span
                          className={`text-xs sm:text-sm font-bold font-mono tabular-nums leading-none mt-0.5 ${
                            isSelected
                              ? "text-white"
                              : isOffDay
                              ? "text-slate-400"
                              : isToday
                              ? "text-[#0173b6]"
                              : "text-slate-800"
                          }`}
                        >
                          {date.getDate()}
                        </span>

                        {isSelected ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/20 text-white font-mono tabular-nums leading-none truncate max-w-full">
                            Hari {selectedOrderIdx + 1}
                          </span>
                        ) : isOffDay ? (
                          <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-500 leading-none">
                            Libur
                          </span>
                        ) : shiftBadge ? (
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-[#0173b6] leading-none truncate max-w-full">
                            {shiftBadge}
                          </span>
                        ) : (
                          <span className="text-[9px] text-slate-300 font-medium leading-none">
                            Dinas
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Info Durasi Cuti & Daftar Chip Tanggal Efektif */}
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border ${
                  isKhususSelected
                    ? "bg-cyan-50/60 border-cyan-200"
                    : "bg-blue-50/80 border-blue-200"
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={`text-xs font-bold uppercase tracking-wider ${
                        isKhususSelected ? "text-[#05445e]" : "text-primary"
                      }`}
                    >
                      {isKhususSelected
                        ? "Rincian Tanggal Cuti Khusus"
                        : "Durasi Hari Cuti Terpilih"}
                    </p>
                  </div>

                  {selectedDates.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {selectedDates.map((d, i) => (
                        <span
                          key={formatDateKey(d)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono tabular-nums border bg-white ${
                            isKhususSelected
                              ? "text-[#05445e] border-cyan-200"
                              : "text-[#0173b6] border-blue-200"
                          }`}
                        >
                          <span className="text-[9px] uppercase text-slate-400">#{i + 1}</span>
                          {d.toLocaleDateString("id-ID", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 font-medium">
                      {isKhususSelected
                        ? `Otomatis memilih ${activeCutiConfig.quotaCalendarDays} hari kerja efektif sesuai plotting shift & tidak memotong saldo cuti tahunan.`
                        : "Batas maksimal permohonan cuti tahunan adalah 4 hari kerja."}
                    </p>
                  )}
                </div>
                <div
                  className={`bg-white px-4 py-2 rounded-xl border shadow-2xs text-center shrink-0 self-start sm:self-center ${
                    isKhususSelected ? "border-cyan-200" : "border-blue-200"
                  }`}
                >
                  <span
                    className={`text-2xl font-bold font-mono leading-none tabular-nums ${
                      jumlahHari > maxAllowedDays
                        ? "text-rose-600"
                        : isKhususSelected
                        ? "text-[#05445e]"
                        : "text-primary"
                    }`}
                  >
                    {jumlahHari}
                  </span>
                  <span className="text-[11px] font-bold text-slate-600 ml-1 uppercase">
                    Hari
                  </span>
                </div>
              </div>

              {/* Upload Lampiran Bukti Pendukung (Opsional untuk Cuti Khusus) */}
              {isKhususSelected && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Paperclip size={14} className="text-[#0173b6]" />
                    <span>Lampiran Bukti Pendukung (Opsional)</span>
                  </label>
                  <div className="p-3.5 bg-slate-50/80 border border-slate-200/90 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      {lampiranFile ? (
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                          <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                          <span className="truncate">{lampiranFile.name}</span>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 font-medium">
                          Unggah bukti seperti undangan pernikahan, surat kematian, atau surat keterangan lahir/khitan/baptis (PDF/JPG/PNG, maks 2MB).
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      {lampiranFile ? (
                        <button
                          type="button"
                          onClick={() => setLampiranFile(null)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition-colors"
                        >
                          <Trash2 size={13} />
                          <span>Hapus</span>
                        </button>
                      ) : (
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-[#0173b6] text-slate-700 hover:text-[#0173b6] text-xs font-bold shadow-2xs transition-colors">
                          <Upload size={13} />
                          <span>Pilih Berkas</span>
                          <input
                            type="file"
                            accept=".pdf,image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0] || null;
                              if (file && file.size > 2 * 1024 * 1024) {
                                Swal.fire("Ukuran Terlalu Besar", "Maksimal ukuran lampiran 2MB.", "warning");
                                return;
                              }
                              setLampiranFile(file);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Tanggal Kembali Bekerja */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  Tanggal Kembali Bekerja (Opsional)
                </label>
                <input
                  type="date"
                  value={leaveForm.tanggal_kembali}
                  min={
                    selectedDates.length > 0
                      ? new Date(selectedDates[selectedDates.length - 1].getTime() + 86400000)
                          .toISOString()
                          .split("T")[0]
                      : ""
                  }
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, tanggal_kembali: e.target.value })
                  }
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all shadow-2xs"
                />
                <p className="text-[11px] text-slate-500 font-medium">
                  Isi jika terdapat hari libur atau jadwal off sebelum tanggal dinas berikutnya.
                </p>
              </div>

              {/* Dropdown Delegasi dengan react-select */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Users size={14} className="text-primary" />
                  <span>Delegasi Pekerjaan (Opsional)</span>
                </label>
                <div className="relative z-20">
                  <Select
                    options={delegationOptions}
                    value={
                      delegationOptions.find((opt) => opt.value === leaveForm.delegasi) || null
                    }
                    onChange={(selected) =>
                      setLeaveForm({
                        ...leaveForm,
                        delegasi: selected ? selected.value : "",
                      })
                    }
                    isClearable
                    placeholder="-- Pilih Rekan Satu Unit Kerja --"
                    noOptionsMessage={() => "Tidak ada rekan satu unit"}
                    styles={customSelectStyles}
                  />
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  Rekan kerja yang akan mengampu penanganan tugas selama masa cuti Anda.
                </p>
              </div>

              {/* Alasan Lengkap */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  Uraian Alasan Cuti <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={leaveForm.alasan}
                  onChange={(e) => setLeaveForm({ ...leaveForm, alasan: e.target.value })}
                  placeholder="Tuliskan keterangan detail keperluan cuti Anda..."
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl font-medium text-slate-900 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none shadow-2xs"
                />
              </div>

              {/* Tombol Submit */}
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  jumlahHari <= 0 ||
                  jumlahHari > maxAllowedDays ||
                  (leaveForm.kategori === "Tahunan" && jumlahHari > leaveBalance)
                }
                className="w-full flex items-center justify-center gap-3 bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition-all shadow-xs active:scale-[0.98] text-xs uppercase tracking-wider disabled:opacity-50 min-h-[44px]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Memproses Permohonan...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    <span>
                      {isKhususSelected ? "Ajukan Permohonan Cuti Khusus" : "Ajukan Permohonan Cuti"}
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Sisi Kanan: Panel Sisa Cuti & Riwayat Pengajuan Cuti (4 Kolom - Seukuran & Seragam dengan Tab Presensi) */}
        <div className="gsap-cuti-side lg:col-span-4 space-y-6">
          {/* Navy Hospital Sisa Kuota Cuti Panel (Identik dengan Panel Ringkasan Bulan Ini) */}
          <div className="rounded-2xl p-6 text-white shadow-xs relative overflow-hidden bg-primary-dark border border-slate-700/50">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-white/10 rounded-xl text-blue-200">
                  <CalendarDays size={16} />
                </div>
                <h3 className="text-xs font-bold text-blue-100 uppercase tracking-wider">
                  Sisa Kuota Cuti
                </h3>
              </div>
              <span className="text-[11px] font-mono font-semibold text-blue-200/80">
                Tahun {new Date().getFullYear()}
              </span>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-end border-b border-white/10 pb-3">
                <div>
                  <p className="text-xs font-semibold text-blue-200">Hak Cuti Tahunan</p>
                  <p className="text-[10px] text-blue-300/70">Maks. 4 hari kerja/pengajuan</p>
                </div>
                {isLoading ? (
                  <div className="h-8 w-16 bg-white/10 rounded animate-pulse" />
                ) : (
                  <span className="text-3xl font-bold font-mono leading-none tabular-nums text-white">
                    {leaveBalance < 10 ? `0${leaveBalance}` : leaveBalance}{" "}
                    <span className="text-xs text-blue-200 font-semibold">HARI</span>
                  </span>
                )}
              </div>

              <div className="flex justify-between items-center pt-1 text-xs text-blue-100/90 font-medium">
                <span>Status Kuota</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300 font-bold text-[11px] font-mono tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {leaveBalance > 0 ? "Tersedia Aktif" : "Habis Terpakai"}
                </span>
              </div>
            </div>
          </div>

          {/* Riwayat Pengajuan Cuti (Format Ringkas, Rapi & Lengkap di Sisi Kanan) */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <History size={16} className="text-primary" />
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Riwayat Pengajuan Cuti
                </h3>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono tabular-nums bg-slate-100 text-slate-700 border border-slate-200">
                  {filteredHistory.length}
                </span>
              </div>

              {/* Status Filter Tabs Ringkas dengan Count */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10px]">
                {[
                  { id: "Semua", label: "Semua" },
                  { id: "Menunggu", label: "Menunggu" },
                  { id: "Disetujui", label: "Disetujui" },
                  { id: "Batal", label: "Batal" },
                ].map((tab) => {
                  const count =
                    tab.id === "Semua"
                      ? leaveHistory.length
                      : tab.id === "Menunggu"
                      ? leaveHistory.filter((i) => i.status?.includes("Menunggu")).length
                      : tab.id === "Disetujui"
                      ? leaveHistory.filter((i) => i.status === "Disetujui").length
                      : leaveHistory.filter((i) => i.status === "Ditolak" || i.status === "Batal").length;

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-2 py-1 rounded-md font-bold transition-all flex items-center gap-1 ${
                        statusFilter === tab.id
                          ? "bg-white text-primary shadow-2xs font-bold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-[9px] font-mono tabular-nums px-1 rounded ${
                          statusFilter === tab.id
                            ? "bg-blue-50 text-primary"
                            : "text-slate-500"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* List Riwayat Cuti (4 Terbaru) */}
            <div className="space-y-2.5">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-20 bg-slate-50 rounded-xl animate-pulse" />
                ))
              ) : filteredHistory.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <CalendarDays size={28} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-500">
                    Tidak ada riwayat cuti pada kategori ini
                  </p>
                </div>
              ) : (
                filteredHistory.slice(0, 4).map((item) => {
                  const { cleanReason, delegasi } = parseLeaveReason(item.alasan);
                  const canEdit =
                    item.status !== "Ditolak" &&
                    item.status !== "Batal" &&
                    item.status !== "Menunggu Pembatalan" &&
                    checkHariH(item.tanggal_mulai);

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-slate-200/90 hover:border-primary/50 hover:shadow-xs transition-all bg-white space-y-2"
                    >
                      {/* Baris Atas: Jenis Cuti, Durasi, & Status Badge */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {item.type}
                          </span>
                          {isCutiKhususType(item.type) && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-cyan-50 text-cyan-800 border border-cyan-200">
                              Khusus
                            </span>
                          )}
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono tabular-nums bg-blue-50 text-primary border border-blue-200">
                            {item.jumlah_hari} Hari
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            item.status === "Disetujui"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : item.status?.includes("Menunggu")
                              ? "bg-amber-50 text-amber-800 border-amber-300"
                              : "bg-rose-50 text-rose-800 border-rose-300"
                          }`}
                        >
                          {item.status === "Disetujui" ? (
                            <CheckCircle2 size={11} className="text-emerald-600 shrink-0" />
                          ) : item.status?.includes("Menunggu") ? (
                            <Clock size={11} className="text-amber-600 shrink-0" />
                          ) : (
                            <XCircle size={11} className="text-rose-600 shrink-0" />
                          )}
                          <span>{item.status || "Menunggu"}</span>
                        </span>
                      </div>

                      {/* Baris Tanggal & Delegasi */}
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-800 font-semibold font-mono tabular-nums">
                          <Calendar size={13} className="text-primary shrink-0" />
                          <span>{item.range}</span>
                        </div>

                        {delegasi && (
                          <div className="text-[11px] text-slate-600 flex items-center gap-1 font-medium bg-slate-50 px-2 py-0.5 rounded border border-slate-200/80">
                            <UserCheck size={11} className="text-primary shrink-0" />
                            <span>Delegasi: <strong className="text-slate-800">{delegasi}</strong></span>
                          </div>
                        )}
                      </div>

                      {/* Baris Alasan & Aksi Ganti Jadwal / Batal */}
                      <div className="flex items-end justify-between gap-3 pt-1 border-t border-slate-100">
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="text-[11px] text-slate-600 bg-slate-50/80 px-2.5 py-1.5 rounded-lg border border-slate-200/70 line-clamp-2 leading-relaxed italic">
                            <span className="not-italic font-semibold text-slate-700">Keperluan: </span>
                            &quot;{cleanReason}&quot;
                          </p>
                          {item.lampiran_url && (
                            <a
                              href={item.lampiran_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0173b6] hover:underline"
                            >
                              <ExternalLink size={11} />
                              <span>Lihat Lampiran Bukti</span>
                            </a>
                          )}
                        </div>

                        {canEdit && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openRescheduleModal(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold transition-all shadow-2xs active:scale-[0.98] min-h-[30px]"
                              title="Ganti Tanggal Jadwal Cuti"
                            >
                              <Edit size={11} />
                              <span>Ganti</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelCuti(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-xs font-bold transition-all shadow-2xs active:scale-[0.98] min-h-[30px]"
                              title="Batalkan Pengajuan Cuti"
                            >
                              <XCircle size={11} />
                              <span>Batal</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {leaveHistory.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAllHistoryModalOpen(true)}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-[#0173b6] text-[#05445e] hover:text-white border border-slate-200/90 hover:border-[#0173b6] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
                >
                  <Layers size={15} />
                  <span>Lihat Semua Riwayat Per Periode ({leaveHistory.length})</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Lihat Semua Riwayat Cuti (Accordion Per Periode Kontrak / Tahunan) */}
      {isAllHistoryModalOpen && (
        <dialog className="modal modal-open modal-middle">
          <div className="modal-box max-w-3xl w-full p-0 rounded-2xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden border border-slate-200 bg-white">
            <div className="px-6 py-4 bg-[#05445e] text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight">
                  Seluruh Riwayat Pengajuan Cuti
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="badge badge-xs bg-white/15 border-white/25 text-white font-semibold">
                    {employeePeriodMeta?.tanggal_habis_kontrak
                      ? `Periode Kontrak (s/d ${new Date(employeePeriodMeta.tanggal_habis_kontrak).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })})`
                      : "Karyawan Tetap (Periode Tahunan)"}
                  </span>
                  <span className="text-xs text-blue-200 font-mono tabular-nums">
                    Total {leaveHistory.length} Pengajuan
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAllHistoryModalOpen(false)}
                className="btn btn-sm btn-circle btn-ghost text-white/80 hover:text-white hover:bg-white/10"
                title="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-3 bg-slate-50/40 flex-1">
              {myActivityPeriodGroups.map((period, pIdx) => {
                const isOpen = openMyActivityPeriodKey === period.key;
                const approvedDays = period.leaves
                  .filter((l) => l.status === "Disetujui")
                  .reduce((acc, l) => acc + (Number(l.jumlah_hari) || 0), 0);

                return (
                  <div
                    key={period.key}
                    className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMyActivityPeriodKey((prev) =>
                          prev === period.key ? null : period.key
                        )
                      }
                      className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-[#05445e]">
                            {period.title}
                          </span>
                          {pIdx === 0 && (
                            <span className="badge badge-xs bg-sky-50 text-[#0173b6] border-sky-200 font-bold">
                              Terbaru
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                          {period.dateRangeLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <span className="badge badge-sm bg-blue-50 text-[#0173b6] border-blue-200 font-mono tabular-nums font-bold">
                            {period.leaves.length} Pengajuan
                          </span>
                          <span className="badge badge-sm bg-emerald-50 text-emerald-700 border-emerald-200 font-mono tabular-nums font-bold">
                            {approvedDays} Hr Disetujui
                          </span>
                        </div>
                        <ChevronDown
                          size={18}
                          className={`text-slate-400 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-[#0173b6]" : ""
                          }`}
                        />
                      </div>
                    </button>

                    {isOpen && (
                    <div className="px-5 pb-5 pt-3 space-y-2.5 border-t border-slate-100">
                      {period.leaves.map((item) => {
                        const { cleanReason, delegasi } = parseLeaveReason(item.alasan);
                        const canEdit =
                          item.status !== "Ditolak" &&
                          item.status !== "Batal" &&
                          item.status !== "Menunggu Pembatalan" &&
                          checkHariH(item.tanggal_mulai);

                        return (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                <span className="text-xs font-bold text-slate-900 truncate">
                                  {item.type}
                                </span>
                                {isCutiKhususType(item.type) && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-cyan-50 text-cyan-800 border border-cyan-200">
                                    Khusus
                                  </span>
                                )}
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono tabular-nums bg-blue-50 text-primary border border-blue-200">
                                  {item.jumlah_hari} Hari
                                </span>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                  item.status === "Disetujui"
                                    ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                                    : item.status?.includes("Menunggu")
                                    ? "bg-amber-50 text-amber-800 border-amber-300"
                                    : "bg-rose-50 text-rose-800 border-rose-300"
                                }`}
                              >
                                {item.status || "Menunggu"}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-1.5 text-slate-800 font-semibold font-mono tabular-nums">
                                <Calendar size={13} className="text-primary shrink-0" />
                                <span>{item.range}</span>
                              </div>
                              {delegasi && (
                                <span className="text-[11px] text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                                  Delegasi: <strong className="text-slate-800">{delegasi}</strong>
                                </span>
                              )}
                            </div>

                            <div className="flex items-end justify-between gap-3 pt-1 border-t border-slate-200/70">
                              <div className="flex-1 min-w-0 space-y-1">
                                <p className="text-[11px] text-slate-600 italic">
                                  <span className="not-italic font-semibold text-slate-700">Keperluan: </span>
                                  &quot;{cleanReason}&quot;
                                </p>
                                {item.lampiran_url && (
                                  <a
                                    href={item.lampiran_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0173b6] hover:underline"
                                  >
                                    <ExternalLink size={11} />
                                    <span>Lihat Lampiran Bukti</span>
                                  </a>
                                )}
                              </div>
                              {canEdit && (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsAllHistoryModalOpen(false);
                                      openRescheduleModal(item);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold min-h-[30px]"
                                  >
                                    <Edit size={11} />
                                    <span>Ganti</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsAllHistoryModalOpen(false);
                                      handleCancelCuti(item);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-xs font-bold min-h-[30px]"
                                  >
                                    <XCircle size={11} />
                                    <span>Batal</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="modal-action mt-0 px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsAllHistoryModalOpen(false)}
                className="btn btn-sm min-h-[40px] px-5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop bg-slate-900/55 backdrop-blur-xs">
            <button type="button" onClick={() => setIsAllHistoryModalOpen(false)}>
              close
            </button>
          </form>
        </dialog>
      )}

      {/* Modal Reschedule (Standard Admin Modal) */}
      {isRescheduleModalOpen && rescheduleData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col border border-slate-200">
            {/* Header Modal #05445e */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-primary-dark text-white">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit className="text-blue-200" size={16} />
                <span>Ganti Tanggal Jadwal Cuti</span>
              </h3>
              <button
                onClick={() => setIsRescheduleModalOpen(false)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Tutup"
              >
                <XCircle size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    Kalender Periodik (26 s/d 25)
                  </span>
                  <input
                    type="month"
                    value={selectedPeriod}
                    onChange={(e) => {
                      setSelectedPeriod(e.target.value);
                      setSelectedDates([]);
                    }}
                    className="bg-white border border-slate-300 text-slate-900 py-1 px-2.5 rounded-lg text-xs font-bold"
                  />
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((day, idx) => (
                    <div
                      key={day}
                      className={`text-center text-[10px] font-bold py-1 uppercase ${
                        idx === 0 || idx === 6 ? "text-rose-600 font-bold" : "text-slate-600"
                      }`}
                    >
                      {day}
                    </div>
                  ))}
                  {[
                    ...Array(periodDates.length > 0 ? periodDates[0].getDay() : 0).fill(null),
                    ...periodDates,
                  ].map((date: Date | null, idx: number) => {
                    if (!date) return <div key={`empty-res-${idx}`} className="h-12" />;
                    const isSelected = selectedDates.some(
                      (d) =>
                        d.getFullYear() === date.getFullYear() &&
                        d.getMonth() === date.getMonth() &&
                        d.getDate() === date.getDate()
                    );
                    const isOffDay = isDateScheduledOff(date);

                    return (
                      <button
                        key={formatDateKey(date)}
                        type="button"
                        disabled={isOffDay && !isSelected}
                        onClick={() => toggleDate(date)}
                        className={`h-12 px-1 py-1 rounded-xl border font-bold flex flex-col items-center justify-between text-xs transition-colors ${
                          isSelected
                            ? isKhususSelected
                              ? "bg-[#05445e] text-white border-[#05445e] shadow-xs"
                              : "bg-[#0173b6] text-white border-[#0173b6] shadow-xs"
                            : isOffDay
                            ? "bg-slate-100 text-slate-400 border-dashed border-slate-300 cursor-not-allowed"
                            : "bg-white text-slate-900 hover:bg-sky-50 border-slate-200/90 hover:border-[#0173b6]"
                        }`}
                      >
                        <span className="font-mono tabular-nums leading-none mt-0.5">{date.getDate()}</span>
                        {isOffDay && !isSelected && (
                          <span className="text-[8px] uppercase font-bold text-slate-400 leading-none">
                            Libur
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">Alasan Perubahan</label>
                <textarea
                  rows={3}
                  value={leaveForm.alasan}
                  onChange={(e) => setLeaveForm({ ...leaveForm, alasan: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none text-xs sm:text-sm font-medium resize-none shadow-2xs"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsRescheduleModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-xl transition-colors min-h-[38px]"
              >
                Batal
              </button>
              <button
                onClick={handleRescheduleSubmit}
                disabled={selectedDates.length === 0}
                className="px-5 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition-all shadow-xs uppercase tracking-wider text-xs disabled:opacity-50 min-h-[44px]"
              >
                Simpan Perubahan Tanggal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
