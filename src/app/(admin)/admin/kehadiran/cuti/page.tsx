"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Briefcase,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Grid,
  Users,
  X,
  Loader2,
  Layers,
  FileText,
  UserCheck,
  CalendarDays,
  FileHeart,
  Stethoscope,
  ExternalLink,
  SlidersHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import Swal from "sweetalert2";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { getSafeImageUrl } from "@/app/utils/imageUrl";
import HcAdjustCutiModal, { type EditingDirectCuti } from "./components/HcAdjustCutiModal";
import { groupByCutiPeriod } from "@/app/lib/cutiPeriodUtils";
import { isCutiKhususType } from "@/app/lib/cutiConstants";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

import SearchableSelect from "@/app/components/admin/SearchableSelect";
import { showSuccessToast, showErrorToast } from "@/app/components/admin/Alert";

interface CutiRecord {
  id: string;
  karyawan_id: string;
  nama_lengkap: string;
  nama_jabatan?: string;
  nama_departemen?: string;
  nama_atasan?: string;
  nama_spv?: string;
  jenis_cuti: string;
  jumlah_hari: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
  status: string;
  alasan?: string;
  keterangan?: string;
  atasan_id?: string;
  spv_id?: string;
  tanggal_pengajuan?: string;
  created_at?: string;
  lampiran_url?: string | null;
  is_potong_saldo?: boolean | null;
  created_by_hc_name?: string | null;
}

interface HcAdjustLogItem {
  readonly id: string;
  readonly tipe_aksi: string;
  readonly perubahan_saldo: number;
  readonly saldo_sebelum: number;
  readonly saldo_sesudah: number;
  readonly keterangan: string;
  readonly created_by_name?: string | null;
  readonly created_by_role?: string | null;
  readonly created_at: string;
}

interface KaryawanCuti {
  id: string;
  nip?: string;
  nama_lengkap: string;
  nama_departemen: string;
  nama_jabatan?: string;
  sisa_cuti?: number;
  cuti_terpakai?: number;
  tanggal_masuk?: string | null;
  tanggal_habis_kontrak?: string | null;
}

interface SuratSakitRecord {
  id: string;
  karyawan_id: string;
  nama_lengkap: string;
  nip?: string;
  nama_jabatan?: string;
  nama_departemen?: string;
  atasan_id?: string;
  nama_atasan?: string;
  jabatan_atasan?: string;
  nama_acc_atasan?: string;
  nama_acc_hc?: string;
  reported_by_id?: string | null;
  nama_pelapor?: string | null;
  delegasi_karyawan_id?: string | null;
  nama_delegasi?: string | null;
  is_delegasi_lembur?: boolean;
  jenis_faskes: string;
  nama_faskes: string;
  nama_dokter: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  tanggal_kembali_kerja?: string | null;
  jumlah_hari: number;
  diagnosa: string;
  file_url: string;
  nama_file?: string;
  ukuran_file?: string;
  status: string;
  tanggal_pengajuan?: string;
  created_at?: string;
  lampiran_url?: string | null;
  is_potong_saldo?: boolean | null;
  created_by_hc_name?: string | null;
}

interface HcAdjustLogItem {
  readonly id: string;
  readonly tipe_aksi: string;
  readonly perubahan_saldo: number;
  readonly saldo_sebelum: number;
  readonly saldo_sesudah: number;
  readonly keterangan: string;
  readonly created_by_name?: string | null;
  readonly created_by_role?: string | null;
  readonly created_at: string;
}

type FormOption = { value: string | number; label: string };

/**
 * Format nama pegawai untuk kalender agar rapi dan tidak berdempetan
 * Contoh: "MUCHAMMAD IRFAN" -> "Muchammad I.", "GINA" -> "Gina"
 */
const formatCalendarName = (name: string): string => {
  if (!name) return "";
  const clean = name.replace(/\(.*?\)/g, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return name;
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
  }
  const first = parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
  const secondInitial = parts[1].charAt(0).toUpperCase();
  return `${first} ${secondInitial}.`;
};

export default function ApprovalCutiPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabContentRef = useRef<HTMLDivElement>(null);

  const [pendingLeaves, setPendingLeaves] = useState<CutiRecord[]>([]);
  const [pendingSuratSakit, setPendingSuratSakit] = useState<SuratSakitRecord[]>([]);
  const [approveSkdModal, setApproveSkdModal] = useState<SuratSakitRecord | null>(null);
  const [skdDelegasiOptions, setSkdDelegasiOptions] = useState<FormOption[]>([]);
  const [selectedSkdDelegasi, setSelectedSkdDelegasi] = useState<FormOption | null>(null);
  const [skdIsLembur, setSkdIsLembur] = useState(false);
  const [skdJamMulai, setSkdJamMulai] = useState("");
  const [skdJamSelesai, setSkdJamSelesai] = useState("");
  const [skdShiftCoverage, setSkdShiftCoverage] = useState<{
    datesWithShift: Array<{
      tanggal: string;
      nama_shift: string;
      jam_masuk: string;
      jam_keluar: string;
    }>;
    datesWithoutShift: string[];
  } | null>(null);
  const [isLoadingSkdModal, setIsLoadingSkdModal] = useState(false);
  const [isSubmittingSkdApprove, setIsSubmittingSkdApprove] = useState(false);
  const [approvedLeaves, setApprovedLeaves] = useState<CutiRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCalendarLoading, setIsCalendarLoading] = useState(false);
  const [userInfo, setUserInfo] = useState<{ id?: string; karyawan_id?: string; role?: string } | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isHCAdminUser, setIsHCAdminUser] = useState(false);
  const [filterPending, setFilterPending] = useState<"All" | "Atasan" | "SPV" | "HC" | "SuratSakit">("All");
  const [activeTab, setActiveTab] = useState<"DASHBOARD" | "HISTORY">("DASHBOARD");

  // History Tab states
  const [karyawans, setKaryawans] = useState<KaryawanCuti[]>([]);
  const [karyawanLoading, setKaryawanLoading] = useState(false);
  const [searchKar, setSearchKar] = useState("");
  const [unitFilter, setUnitFilter] = useState<FormOption | null>({ value: "all", label: "Semua Unit" });
  const [isModalHistoryOpen, setIsModalHistoryOpen] = useState(false);
  const [selectedKaryawan, setSelectedKaryawan] = useState<KaryawanCuti | null>(null);
  const [historyLeaves, setHistoryLeaves] = useState<CutiRecord[]>([]);
  const [historySickLeaves, setHistorySickLeaves] = useState<SuratSakitRecord[]>([]);
  const [historyAdjustLogs, setHistoryAdjustLogs] = useState<HcAdjustLogItem[]>([]);
  const [historyModalTab, setHistoryModalTab] = useState<"CUTI" | "CUTI_KHUSUS" | "SAKIT">("CUTI");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [openHistoryPeriodKey, setOpenHistoryPeriodKey] = useState<string | null>(null);

  const historyCutiTahunan = useMemo(
    () => historyLeaves.filter((c) => !isCutiKhususType(c.jenis_cuti)),
    [historyLeaves]
  );

  const historyCutiKhusus = useMemo(
    () => historyLeaves.filter((c) => isCutiKhususType(c.jenis_cuti)),
    [historyLeaves]
  );

  const historyPeriodGroups = useMemo(() => {
    const activeLeaves =
      historyModalTab === "CUTI_KHUSUS" ? historyCutiKhusus : historyCutiTahunan;
    return groupByCutiPeriod<CutiRecord>({
      employee: selectedKaryawan,
      leaves: activeLeaves,
      getLeaveDate: (c) => c.tanggal_mulai || c.tanggal_pengajuan,
    });
  }, [selectedKaryawan, historyModalTab, historyCutiTahunan, historyCutiKhusus]);

  const historySickPeriodGroups = useMemo(() => {
    return groupByCutiPeriod<SuratSakitRecord>({
      employee: selectedKaryawan,
      leaves: historySickLeaves,
      getLeaveDate: (s) => s.tanggal_mulai || s.tanggal_pengajuan,
    });
  }, [selectedKaryawan, historySickLeaves]);

  useEffect(() => {
    const groups =
      historyModalTab === "SAKIT" ? historySickPeriodGroups : historyPeriodGroups;
    if (groups.length > 0) {
      setOpenHistoryPeriodKey(groups[0].key);
    } else {
      setOpenHistoryPeriodKey(null);
    }
  }, [historyModalTab, historyPeriodGroups, historySickPeriodGroups]);
  const [adjustTargetKaryawan, setAdjustTargetKaryawan] = useState<KaryawanCuti | null>(null);
  const [editingDirectCuti, setEditingDirectCuti] = useState<EditingDirectCuti | null>(null);
  const [deletingCutiId, setDeletingCutiId] = useState<string | null>(null);

  // Modal preview detail cuti kalender
  const [selectedCalendarCuti, setSelectedCalendarCuti] = useState<CutiRecord | null>(null);
  // Modal daftar seluruh cuti pada tanggal tertentu di kalender
  const [selectedDayLeaves, setSelectedDayLeaves] = useState<{
    day: number;
    dateStr: string;
    leaves: CutiRecord[];
  } | null>(null);

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

  const fetchData = async (date: Date) => {
    try {
      setIsLoading(true);
      setIsCalendarLoading(true);

      const userStr = localStorage.getItem("user");
      if (!userStr) return;
      const user = JSON.parse(userStr);
      setUserInfo(user);

      const userRole = (user.role || "").toLowerCase();
      const isHC =
        userRole === "hc" ||
        userRole === "human capital" ||
        userRole.includes("hrd") ||
        userRole === "admin" ||
        userRole === "superadmin" ||
        userRole.includes("admin");
      setIsHCAdminUser(isHC);

      // Fetch Pending Leaves
      let urlPending = "";
      if (isHC) {
        urlPending = `${baseUrl}/cuti?status=Menunggu`;
      } else {
        urlPending = `${baseUrl}/cuti?atasan_id=${user.karyawan_id}&status=Menunggu Atasan,Menunggu SPV`;
      }

      const resPending = await fetch(urlPending, { cache: "no-store" });
      if (resPending.ok) {
        const pendingData = await resPending.json();
        setPendingLeaves(Array.isArray(pendingData) ? pendingData : []);
      }

      // Fetch Pending Surat Sakit (1-Level Atasan Langsung atau HC)
      let urlSuratSakit = "";
      if (isHC) {
        urlSuratSakit = `${baseUrl}/surat-sakit?status=Menunggu`;
      } else if (user.karyawan_id) {
        urlSuratSakit = `${baseUrl}/surat-sakit?atasan_id=${user.karyawan_id}&status=Menunggu Atasan`;
      }
      if (urlSuratSakit) {
        const resSkd = await fetch(urlSuratSakit, { cache: "no-store" });
        if (resSkd.ok) {
          const skdData = await resSkd.json();
          setPendingSuratSakit(Array.isArray(skdData) ? skdData : []);
        }
      }

      // Fetch Calendar Leaves
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      let urlCal = `${baseUrl}/cuti?year=${year}&month=${month}&status=Disetujui,Menunggu Atasan,Menunggu SPV,Menunggu HC`;
      if (!isHC && user.karyawan_id) {
        urlCal += `&atasan_id=${user.karyawan_id}`;
      }

      const resCal = await fetch(urlCal, { cache: "no-store" });
      if (resCal.ok) {
        const calData = await resCal.json();
        setApprovedLeaves(Array.isArray(calData) ? calData : []);
      }
    } catch (err) {
      console.error(err);
      showErrorToast("Gagal memuat data persetujuan cuti.");
    } finally {
      setIsLoading(false);
      setIsCalendarLoading(false);
    }
  };

  useEffect(() => {
    fetchData(currentDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate]);

  const fetchKaryawanList = async (forceRefresh = false) => {
    if (!forceRefresh && karyawans.length > 0) return;
    setKaryawanLoading(true);
    try {
      let fetchUrl = `${baseUrl}/karyawan`;
      if (!isHCAdminUser && userInfo?.karyawan_id) {
        fetchUrl += `?superior_id=${userInfo.karyawan_id}`;
      }
      const res = await fetch(fetchUrl, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setKaryawans(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
      showErrorToast("Gagal memuat daftar saldo cuti karyawan.");
    } finally {
      setKaryawanLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "HISTORY") {
      fetchKaryawanList();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const fetchHistoryLeaves = async (kar: KaryawanCuti) => {
    setSelectedKaryawan(kar);
    setIsModalHistoryOpen(true);
    setHistoryModalTab("CUTI");
    setHistoryLoading(true);
    setHistoryLeaves([]);
    setHistorySickLeaves([]);
    setHistoryAdjustLogs([]);
    try {
      const [res, logRes, sickRes] = await Promise.all([
        fetch(`${baseUrl}/cuti?karyawan_id=${kar.id}&status=Disetujui`, { cache: "no-store" }),
        fetch(`${baseUrl}/cuti/hc-adjust?karyawan_id=${kar.id}`, { cache: "no-store" }),
        fetch(`${baseUrl}/surat-sakit?karyawan_id=${kar.id}`, { cache: "no-store" }),
      ]);
      if (res.ok) {
        const data = await res.json();
        setHistoryLeaves(Array.isArray(data) ? data : []);
      }
      if (logRes.ok) {
        const logJson = await logRes.json();
        setHistoryAdjustLogs(Array.isArray(logJson.data) ? logJson.data : []);
      }
      if (sickRes.ok) {
        const sickData = await sickRes.json();
        setHistorySickLeaves(Array.isArray(sickData) ? sickData : []);
      }
    } catch (e) {
      console.error(e);
      showErrorToast("Gagal memuat riwayat cuti karyawan.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleCurrentMonth = () => {
    setCurrentDate(new Date());
  };

  // Konfirmasi dan proses Approve / Reject via SweetAlert2
  const handleApproveReject = async (cuti: CutiRecord, action: "approve" | "reject") => {
    const isApprove = action === "approve";
    const result = await Swal.fire({
      title: isApprove ? "Setujui Pengajuan Cuti?" : "Tolak Pengajuan Cuti?",
      text: `Apakah Anda yakin ingin ${isApprove ? "menyetujui" : "menolak"} pengajuan cuti atas nama ${cuti.nama_lengkap}?`,
      icon: isApprove ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: isApprove ? "#059669" : "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: isApprove ? "Ya, Setujui" : "Ya, Tolak",
      cancelButtonText: "Batal",
      customClass: {
        popup: "rounded-2xl font-sans",
        confirmButton: "rounded-xl font-bold px-4 py-2 text-xs uppercase tracking-wider",
        cancelButton: "rounded-xl font-bold px-4 py-2 text-xs uppercase tracking-wider",
      },
    });

    if (!result.isConfirmed) return;

    try {
      const userRole = (userInfo?.role || "").toLowerCase();
      const isHC =
        userRole === "hc" ||
        userRole === "human capital" ||
        userRole.includes("hrd") ||
        userRole === "admin" ||
        userRole === "superadmin" ||
        userRole.includes("admin");

      const res = await fetch(`${baseUrl}/cuti/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cuti_id: cuti.id,
          action,
          approver_id: userInfo?.karyawan_id,
          is_hc: isHC,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        showSuccessToast(resData.message || `Pengajuan berhasil di${isApprove ? "setujui" : "tolak"}.`);
        fetchData(currentDate);
      } else {
        showErrorToast(resData.message || "Gagal memproses persetujuan cuti.");
      }
    } catch (err) {
      console.error(err);
      showErrorToast("Terjadi kesalahan jaringan saat memproses tindakan.");
    }
  };

  // Konfirmasi dan proses Approve / Reject Surat Sakit (1 Level Atasan + Diketahui HC)
  const handleApproveRejectSuratSakit = async (
    skd: SuratSakitRecord,
    action: "approve" | "reject"
  ) => {
    const isApprove = action === "approve";
    const isHCStep = skd.status === "Menunggu HC" || skd.status === "Menunggu Verifikasi HC";

    // Jika tahap Atasan Langsung dan belum ada delegasi, buka modal penentuan delegasi + lembur
    if (isApprove && !isHCStep) {
      setApproveSkdModal(skd);
      setSelectedSkdDelegasi(null);
      setSkdIsLembur(false);
      setSkdJamMulai("");
      setSkdJamSelesai("");
      setSkdShiftCoverage(null);
      setIsLoadingSkdModal(true);

      try {
        const res = await fetch(
          `${baseUrl}/surat-sakit/options?karyawan_id=${encodeURIComponent(
            userInfo?.karyawan_id || skd.atasan_id || skd.karyawan_id
          )}&target_karyawan_id=${encodeURIComponent(
            skd.karyawan_id
          )}&tanggal_mulai=${encodeURIComponent(
            skd.tanggal_mulai
          )}&tanggal_selesai=${encodeURIComponent(
            skd.tanggal_selesai
          )}&surat_sakit_id=${encodeURIComponent(skd.id)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          const cands = Array.isArray(data.delegationCandidates)
            ? data.delegationCandidates
            : [];
          setSkdDelegasiOptions(
            cands
              .filter((c: { id: string }) => c.id !== skd.karyawan_id)
              .map((c: { id: string; nama_lengkap: string; nip?: string | null; nama_jabatan?: string | null }) => ({
                value: c.id,
                label: `${c.nama_lengkap}${c.nip ? ` (${c.nip})` : ""}${
                  c.nama_jabatan ? ` — ${c.nama_jabatan}` : ""
                }`,
              }))
          );
          if (data.shiftCoverage) {
            setSkdShiftCoverage(data.shiftCoverage);
          }
        }
      } catch (err) {
        console.error("Gagal memuat opsi delegasi surat sakit:", err);
      } finally {
        setIsLoadingSkdModal(false);
      }
      return;
    }

    const result = await Swal.fire({
      title: isApprove
        ? isHCStep
          ? "Ketahui & Verifikasi Surat Sakit?"
          : "Setujui Surat Sakit Bawahan?"
        : "Tolak Surat Sakit?",
      text: isApprove
        ? `Konfirmasi ${
            isHCStep ? "verifikasi HC" : "persetujuan Atasan Langsung (1 Level)"
          } untuk Surat Sakit atas nama ${skd.nama_lengkap} (${skd.jumlah_hari} hari).`
        : `Tolak pengajuan Surat Sakit atas nama ${skd.nama_lengkap}? Jadwal shift Sakit yang sudah terplot akan dikembalikan ke jadwal semula.`,
      icon: isApprove ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: isApprove ? "#059669" : "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: isApprove ? (isHCStep ? "Ya, Ketahui (HC)" : "Ya, Setujui") : "Ya, Tolak",
      cancelButtonText: "Batal",
      customClass: {
        popup: "rounded-2xl font-sans",
        confirmButton: "rounded-xl font-bold px-4 py-2 text-xs uppercase tracking-wider",
        cancelButton: "rounded-xl font-bold px-4 py-2 text-xs uppercase tracking-wider",
      },
    });

    if (!result.isConfirmed) return;

    try {
      const userRole = (userInfo?.role || "").toLowerCase();
      const isHC =
        userRole === "hc" ||
        userRole === "human capital" ||
        userRole.includes("hrd") ||
        userRole === "admin" ||
        userRole === "superadmin" ||
        userRole.includes("admin");

      const res = await fetch(`${baseUrl}/surat-sakit/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surat_sakit_id: skd.id,
          action,
          approver_id: userInfo?.karyawan_id,
          is_hc: isHC,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        showSuccessToast(
          resData.message || `Surat sakit berhasil di${isApprove ? "setujui" : "tolak"}.`
        );
        fetchData(currentDate);
      } else {
        showErrorToast(resData.message || "Gagal memproses persetujuan surat sakit.");
      }
    } catch (err) {
      console.error(err);
      showErrorToast("Terjadi kesalahan jaringan saat memproses surat sakit.");
    }
  };

  const handleConfirmApproveSkdWithDelegation = async () => {
    if (!approveSkdModal) return;
    if (!selectedSkdDelegasi?.value) {
      showErrorToast("Pilih karyawan delegasi pengganti terlebih dahulu.");
      return;
    }
    if (
      skdIsLembur &&
      skdShiftCoverage &&
      skdShiftCoverage.datesWithoutShift.length > 0 &&
      (!skdJamMulai || !skdJamSelesai)
    ) {
      showErrorToast(
        "Isi jam mulai & selesai lembur manual karena tanggal sakit belum memiliki jadwal shift."
      );
      return;
    }

    setIsSubmittingSkdApprove(true);
    try {
      const userRole = (userInfo?.role || "").toLowerCase();
      const isHC =
        userRole === "hc" ||
        userRole === "human capital" ||
        userRole.includes("hrd") ||
        userRole === "admin" ||
        userRole === "superadmin" ||
        userRole.includes("admin");

      const res = await fetch(`${baseUrl}/surat-sakit/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surat_sakit_id: approveSkdModal.id,
          action: "approve",
          approver_id: userInfo?.karyawan_id,
          is_hc: isHC,
          delegasi_karyawan_id: String(selectedSkdDelegasi.value),
          is_delegasi_lembur: skdIsLembur,
          delegasi_jam_mulai: skdIsLembur ? skdJamMulai || null : null,
          delegasi_jam_selesai: skdIsLembur ? skdJamSelesai || null : null,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        showSuccessToast(resData.message || "Surat sakit berhasil disetujui.");
        setApproveSkdModal(null);
        fetchData(currentDate);
      } else {
        showErrorToast(resData.message || "Gagal menyetujui surat sakit.");
      }
    } catch (err) {
      console.error(err);
      showErrorToast("Terjadi kesalahan jaringan saat menyetujui surat sakit.");
    } finally {
      setIsSubmittingSkdApprove(false);
    }
  };

  // Logika Kalender
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(currentDate.getFullYear(), currentDate.getMonth());
  const firstDay = getFirstDayOfMonth(currentDate.getFullYear(), currentDate.getMonth());

  const monthName = currentDate.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const weekDays = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  const getCutiForDate = (day: number) => {
    const yearStr = currentDate.getFullYear();
    const monthStr = String(currentDate.getMonth() + 1).padStart(2, "0");
    const dayStr = String(day).padStart(2, "0");
    const targetDateStr = `${yearStr}-${monthStr}-${dayStr}`;
    const dateObj = new Date(yearStr, currentDate.getMonth(), day, 0, 0, 0);

    return approvedLeaves.filter((cuti) => {
      const alasan = cuti.alasan || cuti.keterangan || "";
      const datesMatch = alasan.match(/\[DATES:\s*(.*?)\]/);

      if (datesMatch) {
        const datesArr = datesMatch[1].split(",").map((d: string) => d.trim());
        return datesArr.includes(targetDateStr);
      }

      const start = new Date(cuti.tanggal_mulai);
      const end = new Date(cuti.tanggal_selesai);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      return dateObj.getTime() >= start.getTime() && dateObj.getTime() <= end.getTime();
    });
  };

  // Hitung jumlah pengajuan per status (gabungan Cuti & Surat Sakit)
  const countAtasan = useMemo(
    () =>
      pendingLeaves.filter((c) => c.status === "Menunggu Atasan").length +
      pendingSuratSakit.filter((s) => s.status === "Menunggu Atasan").length,
    [pendingLeaves, pendingSuratSakit]
  );
  const countSpv = useMemo(
    () => pendingLeaves.filter((c) => c.status === "Menunggu SPV").length,
    [pendingLeaves]
  );
  const countHc = useMemo(
    () =>
      pendingLeaves.filter((c) => c.status === "Menunggu HC").length +
      pendingSuratSakit.filter(
        (s) => s.status === "Menunggu HC" || s.status === "Menunggu Verifikasi HC"
      ).length,
    [pendingLeaves, pendingSuratSakit]
  );
  const countSuratSakit = pendingSuratSakit.length;
  const totalPendingCount = pendingLeaves.length + pendingSuratSakit.length;

  type UnifiedPendingItem =
    | { readonly kind: "cuti"; readonly sortDate: string; readonly data: CutiRecord }
    | { readonly kind: "surat_sakit"; readonly sortDate: string; readonly data: SuratSakitRecord };

  const displayPendingItems = useMemo(() => {
    const cutiItems: UnifiedPendingItem[] = pendingLeaves.map((c) => ({
      kind: "cuti",
      sortDate: c.created_at || c.tanggal_pengajuan || c.tanggal_mulai || "",
      data: c,
    }));

    const skdItems: UnifiedPendingItem[] = pendingSuratSakit.map((s) => ({
      kind: "surat_sakit",
      sortDate: s.created_at || s.tanggal_pengajuan || s.tanggal_mulai || "",
      data: s,
    }));

    const combined = [...cutiItems, ...skdItems].sort((a, b) =>
      b.sortDate.localeCompare(a.sortDate)
    );

    return combined.filter((item) => {
      if (filterPending === "All") return true;
      if (filterPending === "SuratSakit") return item.kind === "surat_sakit";
      if (filterPending === "Atasan") return item.data.status === "Menunggu Atasan";
      if (filterPending === "SPV") return item.data.status === "Menunggu SPV";
      if (filterPending === "HC") {
        return (
          item.data.status === "Menunggu HC" ||
          item.data.status === "Menunggu Verifikasi HC"
        );
      }
      return true;
    });
  }, [pendingLeaves, pendingSuratSakit, filterPending]);

  // Options unit departemen untuk History
  const unitOptions: FormOption[] = useMemo(() => {
    const units = Array.from(new Set(karyawans.map((k) => k.nama_departemen).filter(Boolean)));
    return [
      { value: "all", label: "Semua Unit" },
      ...units.map((u) => ({ value: u, label: u })),
    ];
  }, [karyawans]);

  const filteredKaryawans = useMemo(() => {
    return karyawans.filter((k) => {
      const matchesUnit =
        !unitFilter || unitFilter.value === "all" || k.nama_departemen === unitFilter.value;
      const matchesSearch =
        !searchKar.trim() ||
        k.nama_lengkap.toLowerCase().includes(searchKar.toLowerCase()) ||
        (k.nip && k.nip.toLowerCase().includes(searchKar.toLowerCase()));
      return matchesUnit && matchesSearch;
    });
  }, [karyawans, unitFilter, searchKar]);

  // GSAP: Entrance animation
  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      tl.from(".cuti-header", {
        y: -12,
        opacity: 0,
        duration: 0.45,
        clearProps: "all",
      })
        .from(
          ".cuti-kpi-card",
          {
            y: 14,
            opacity: 0,
            duration: 0.35,
            stagger: 0.05,
            clearProps: "all",
          },
          "-=0.2"
        )
        .from(
          ".cuti-tab-container",
          {
            y: 12,
            opacity: 0,
            duration: 0.35,
            clearProps: "all",
          },
          "-=0.15"
        );
    },
    { scope: containerRef, dependencies: [] }
  );

  // GSAP: Animasi transisi tab
  useGSAP(
    () => {
      if (!tabContentRef.current) return;
      gsap.fromTo(
        tabContentRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [activeTab] }
  );

  return (
    <div ref={containerRef} className="p-8 font-sans min-h-screen space-y-6">
      {/* LAYER 1: HEADER HALAMAN */}
      <div className="cuti-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1 text-[#0173b6] font-bold uppercase tracking-wider text-xs">
            <Briefcase size={16} />
            <span>Layanan Cuti &amp; Perizinan</span>
          </div>
          <h1 className="text-3xl font-bold text-[#05445e] tracking-tight">
            Persetujuan Izin &amp; Cuti
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1 max-w-2xl">
            Kelola alur persetujuan cuti berjenjang (Atasan, SPV, HC) dan pantau kuota saldo cuti karyawan RSU Avisena.
          </p>
        </div>

        {/* DaisyUI Tabs Box Switcher */}
        <div className="tabs tabs-box bg-slate-100 p-1 rounded-2xl border border-slate-200/80 shrink-0">
          <button
            onClick={() => setActiveTab("DASHBOARD")}
            className={`tab font-bold text-xs rounded-xl transition-all gap-1.5 ${
              activeTab === "DASHBOARD"
                ? "tab-active bg-[#0173b6] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Grid size={15} />
            <span>Kalender &amp; Persetujuan</span>
          </button>
          <button
            onClick={() => setActiveTab("HISTORY")}
            className={`tab font-bold text-xs rounded-xl transition-all gap-1.5 ${
              activeTab === "HISTORY"
                ? "tab-active bg-[#0173b6] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users size={15} />
            <span>Direktori Saldo &amp; Riwayat</span>
          </button>
        </div>
      </div>

      {/* LAYER 2: KPI / SUMMARY RIBBON (4 METRICS) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="cuti-kpi-card bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Menunggu</p>
            <p className="text-2xl font-black text-amber-600 font-mono tabular-nums mt-0.5">
              {totalPendingCount} <span className="text-xs font-semibold text-slate-400 font-sans">Pengajuan</span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Clock size={22} />
          </div>
        </div>

        <div className="cuti-kpi-card bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tunggu Atasan</p>
            <p className="text-2xl font-black text-slate-800 font-mono tabular-nums mt-0.5">
              {countAtasan} <span className="text-xs font-semibold text-slate-400 font-sans">Karyawan</span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0173b6] flex items-center justify-center font-bold">
            <UserCheck size={22} />
          </div>
        </div>

        <div className="cuti-kpi-card bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tunggu SPV / Koord</p>
            <p className="text-2xl font-black text-slate-800 font-mono tabular-nums mt-0.5">
              {countSpv} <span className="text-xs font-semibold text-slate-400 font-sans">Karyawan</span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <Layers size={22} />
          </div>
        </div>

        <div className="cuti-kpi-card bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tunggu HC / HRD</p>
            <p className="text-2xl font-black text-emerald-600 font-mono tabular-nums mt-0.5">
              {countHc} <span className="text-xs font-semibold text-slate-400 font-sans">Karyawan</span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 size={22} />
          </div>
        </div>
      </div>

      {/* LAYER 3, 4, 5: KONTEN UTAMA BERDASARKAN TAB */}
      <div ref={tabContentRef} className="cuti-tab-container space-y-6">
        {activeTab === "DASHBOARD" && (
          <>
            {/* SUB-SECTION 1: KALENDER CUTI KARYAWAN */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
              {/* Calendar Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-xl font-bold text-[#05445e] tracking-tight flex items-center gap-2">
                    <CalendarDays size={20} className="text-[#0173b6]" />
                    <span>Kalender Sebaran Cuti Karyawan</span>
                  </h2>
                  <div className="flex items-center gap-4 mt-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      <strong className="text-emerald-700">Disetujui</strong>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                      <strong className="text-amber-700">Menunggu Verifikasi</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCurrentMonth}
                    className="btn btn-xs btn-ghost text-[11px] font-bold text-slate-600 hover:text-[#0173b6] hover:bg-blue-50 rounded-lg px-2.5"
                  >
                    Bulan Ini
                  </button>
                  <div className="join border border-slate-200 bg-white shadow-2xs rounded-xl p-0.5 items-center">
                    <button
                      onClick={handlePrevMonth}
                      className="join-item btn btn-xs btn-ghost text-slate-500 hover:text-slate-800"
                      title="Bulan Sebelumnya"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span className="join-item px-3 text-xs font-bold text-slate-800 min-w-[130px] text-center font-mono">
                      {monthName}
                    </span>
                    <button
                      onClick={handleNextMonth}
                      className="join-item btn btn-xs btn-ghost text-slate-500 hover:text-slate-800"
                      title="Bulan Berikutnya"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Calendar Grid */}
              {isCalendarLoading ? (
                <div className="h-72 flex flex-col items-center justify-center space-y-2">
                  <Loader2 className="w-8 h-8 text-[#0173b6] animate-spin" />
                  <p className="text-xs font-bold text-slate-500">Memuat data kalender cuti...</p>
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-2">
                  {/* Weekday Headers */}
                  {weekDays.map((day, idx) => (
                    <div
                      key={day}
                      className={`text-center text-xs font-bold uppercase tracking-wider py-1.5 rounded-lg ${
                        idx === 0 || idx === 6
                          ? "text-rose-500 bg-rose-50/50"
                          : "text-slate-500 bg-slate-50"
                      }`}
                    >
                      {day}
                    </div>
                  ))}

                  {/* Empty Days Offset */}
                  {Array.from({ length: firstDay }).map((_, i) => (
                    <div
                      key={`empty-${i}`}
                      className="min-h-[145px] lg:min-h-[160px] p-2 bg-slate-50/40 rounded-2xl border border-slate-100/60 opacity-40"
                    ></div>
                  ))}

                  {/* Days in Month */}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const isToday =
                      new Date().getDate() === day &&
                      new Date().getMonth() === currentDate.getMonth() &&
                      new Date().getFullYear() === currentDate.getFullYear();
                    const cutiHariIni = getCutiForDate(day);
                    const hasMore = cutiHariIni.length > 3;
                    const visibleLeaves = hasMore ? cutiHariIni.slice(0, 2) : cutiHariIni;

                    return (
                      <div
                        key={day}
                        onClick={() => {
                          if (cutiHariIni.length > 0) {
                            const yearStr = currentDate.getFullYear();
                            const monthStr = String(currentDate.getMonth() + 1).padStart(2, "0");
                            const dayStr = String(day).padStart(2, "0");
                            setSelectedDayLeaves({
                              day,
                              dateStr: `${yearStr}-${monthStr}-${dayStr}`,
                              leaves: cutiHariIni,
                            });
                          }
                        }}
                        className={`min-h-[145px] lg:min-h-[160px] p-2.5 rounded-2xl border transition-all flex flex-col justify-between ${
                          isToday
                            ? "bg-blue-50/50 border-[#0173b6] shadow-xs"
                            : "bg-white border-slate-200/80 hover:border-[#0173b6]/50 hover:shadow-xs"
                        } ${cutiHariIni.length > 0 ? "cursor-pointer" : ""}`}
                      >
                        {/* Day Header */}
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`text-xs font-mono tabular-nums font-bold inline-flex items-center justify-center ${
                              isToday
                                ? "w-6 h-6 rounded-full bg-[#0173b6] text-white shadow-2xs"
                                : "text-slate-700"
                            }`}
                          >
                            {day}
                          </span>
                          {cutiHariIni.length > 0 && (
                            <span className="badge badge-sm badge-ghost font-mono tabular-nums text-[10px] font-bold text-slate-500">
                              {cutiHariIni.length} Cuti
                            </span>
                          )}
                        </div>

                        {/* List Cuti Chips */}
                        <div className="flex flex-col gap-1.5 flex-1 justify-start">
                          {visibleLeaves.map((c, idx) => {
                            const isApproved = c.status === "Disetujui";
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedCalendarCuti(c);
                                }}
                                title={`${c.nama_lengkap} - ${c.jenis_cuti} (${c.status.replace("_", " ")})`}
                                className={`w-full py-1 px-2 rounded-xl text-left transition-all active:scale-[0.98] border shadow-2xs flex items-center justify-between gap-1.5 ${
                                  isApproved
                                    ? "bg-emerald-50/80 hover:bg-emerald-100/90 text-emerald-950 border-emerald-200/80"
                                    : "bg-amber-50/80 hover:bg-amber-100/90 text-amber-950 border-amber-200/80"
                                }`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      isApproved ? "bg-emerald-500" : "bg-amber-500"
                                    }`}
                                  />
                                  <span className="font-bold text-[11px] truncate text-slate-800">
                                    {formatCalendarName(c.nama_lengkap)}
                                  </span>
                                </div>
                                <span
                                  className={`text-[9px] font-semibold px-1.5 py-0.5 rounded shrink-0 font-sans ${
                                    isApproved
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-amber-100 text-amber-900"
                                  }`}
                                >
                                  {c.jenis_cuti.replace("Cuti ", "").split(" ")[0]}
                                </span>
                              </button>
                            );
                          })}

                          {/* Tombol Lihat Cuti Lainnya bila > 3 */}
                          {hasMore && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const yearStr = currentDate.getFullYear();
                                const monthStr = String(currentDate.getMonth() + 1).padStart(2, "0");
                                const dayStr = String(day).padStart(2, "0");
                                setSelectedDayLeaves({
                                  day,
                                  dateStr: `${yearStr}-${monthStr}-${dayStr}`,
                                  leaves: cutiHariIni,
                                });
                              }}
                              className="w-full py-1 px-2 rounded-lg text-center font-bold text-[10px] text-[#0173b6] bg-blue-50/80 hover:bg-blue-100 hover:border-blue-200 border border-blue-200/60 transition-all shadow-2xs active:scale-[0.98] mt-auto"
                            >
                              +{cutiHariIni.length - 2} Cuti Lainnya
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* SUB-SECTION 2: DAFTAR MENUNGGU PERSETUJUAN (GABUNGAN CUTI & SURAT SAKIT) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-xl font-bold text-[#05445e] tracking-tight flex items-center gap-2">
                    <Clock size={20} className="text-amber-500" />
                    <span>Antrean Pengajuan Menunggu Tindak Lanjut</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tinjau rincian pengajuan cuti maupun surat sakit (SKD), durasi, lampiran, dan tentukan persetujuan atau penolakan.
                  </p>
                </div>

                {/* Filter Status Pills */}
                {totalPendingCount > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setFilterPending("All")}
                      className={`btn btn-xs rounded-xl font-bold text-[11px] transition-all ${
                        filterPending === "All"
                          ? "bg-slate-800 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Semua [{totalPendingCount}]
                    </button>
                    <button
                      onClick={() => setFilterPending("Atasan")}
                      className={`btn btn-xs rounded-xl font-bold text-[11px] transition-all ${
                        filterPending === "Atasan"
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                      }`}
                    >
                      Tunggu Atasan [{countAtasan}]
                    </button>
                    <button
                      onClick={() => setFilterPending("SPV")}
                      className={`btn btn-xs rounded-xl font-bold text-[11px] transition-all ${
                        filterPending === "SPV"
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                    >
                      Tunggu SPV [{countSpv}]
                    </button>
                    <button
                      onClick={() => setFilterPending("HC")}
                      className={`btn btn-xs rounded-xl font-bold text-[11px] transition-all ${
                        filterPending === "HC"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                      }`}
                    >
                      Tunggu HC [{countHc}]
                    </button>
                    <button
                      onClick={() => setFilterPending("SuratSakit")}
                      className={`btn btn-xs rounded-xl font-bold text-[11px] transition-all gap-1 ${
                        filterPending === "SuratSakit"
                          ? "bg-rose-600 text-white shadow-xs"
                          : "bg-rose-50 text-rose-700 border border-rose-200/80 hover:bg-rose-100"
                      }`}
                    >
                      <FileHeart size={12} />
                      <span>Surat Sakit [{countSuratSakit}]</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Pending List Cards (Cuti & Surat Sakit Terintegrasi) */}
              {isLoading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="w-8 h-8 text-[#0173b6] animate-spin" />
                </div>
              ) : totalPendingCount === 0 ? (
                <div className="text-center py-16 flex flex-col items-center">
                  <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-3 text-emerald-600 border border-emerald-100">
                    <CheckCircle2 size={32} />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">Semua Beres!</h3>
                  <p className="text-slate-500 text-xs mt-0.5 max-w-sm">
                    Tidak ada pengajuan cuti atau surat sakit yang tertunda atau membutuhkan persetujuan Anda saat ini.
                  </p>
                </div>
              ) : displayPendingItems.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-xs font-bold text-slate-400">
                    Tidak ada pengajuan pada filter yang dipilih.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {displayPendingItems.map((item) => {
                    if (item.kind === "surat_sakit") {
                      const skd = item.data;
                      const isSelf = Boolean(
                        userInfo?.karyawan_id && skd.karyawan_id === userInfo.karyawan_id
                      );
                      const isDirectAtasan = Boolean(
                        userInfo?.karyawan_id && skd.atasan_id === userInfo.karyawan_id
                      );
                      const userRoleLower = (userInfo?.role || "").toLowerCase();
                      const isSuperAdmin =
                        userRoleLower === "admin" || userRoleLower === "superadmin";

                      const isHCStep =
                        skd.status === "Menunggu HC" || skd.status === "Menunggu Verifikasi HC";

                      const canApproveSkd =
                        !isSelf &&
                        ((skd.status === "Menunggu Atasan" && (isDirectAtasan || isSuperAdmin)) ||
                          (isHCStep && isHCAdminUser));

                      return (
                        <div
                          key={`skd-${skd.id}`}
                          className="p-5 rounded-2xl border border-rose-200/80 bg-rose-50/10 hover:border-rose-300 shadow-2xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                        >
                          <div className="flex-1 space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="badge badge-sm bg-rose-600 text-white border-0 font-bold text-[10px] uppercase tracking-wider gap-1">
                                <FileHeart size={11} />
                                Surat Sakit (SKD)
                              </span>
                              <span className="badge badge-sm badge-warning font-bold text-[10px] uppercase tracking-wider text-slate-900 border-amber-300">
                                {skd.status}
                              </span>
                              <span className="badge badge-sm bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                                ✓ Shift Sakit Terplot di Absensi
                              </span>
                              {skd.nama_acc_atasan && (
                                <span className="badge badge-sm bg-blue-50 text-[#0173b6] border border-blue-200 font-bold text-[10px]">
                                  ACC Atasan: {skd.nama_acc_atasan}
                                </span>
                              )}
                              {skd.nama_delegasi && (
                                <span className="badge badge-sm bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[10px]">
                                  Delegasi: {skd.nama_delegasi}
                                  {skd.is_delegasi_lembur ? " • Lembur" : ""}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center font-black text-sm shrink-0">
                                {skd.nama_lengkap.charAt(0)}
                              </div>
                              <div>
                                <h3 className="text-base font-bold text-slate-900 leading-snug">
                                  {skd.nama_lengkap}
                                </h3>
                                <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <Briefcase size={13} className="text-slate-400" />
                                  <span>{skd.nama_jabatan || "Karyawan"}</span>
                                  {skd.nama_departemen && <span>• {skd.nama_departemen}</span>}
                                  {skd.nama_atasan && (
                                    <span>
                                      • Atasan (1 Level): <strong>{skd.nama_atasan}</strong>
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70 text-xs">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Faskes &amp; Dokter
                                </p>
                                <p className="text-xs font-bold text-slate-800 mt-0.5 flex items-center gap-1">
                                  <Stethoscope size={12} className="text-[#0173b6] shrink-0" />
                                  <span className="truncate">
                                    {skd.nama_dokter} ({skd.nama_faskes})
                                  </span>
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Durasi Sakit
                                </p>
                                <p className="text-xs font-black text-[#0173b6] font-mono tabular-nums mt-0.5">
                                  {skd.jumlah_hari} Hari
                                </p>
                              </div>
                              <div className="col-span-2">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Tanggal Istirahat &amp; Kembali Kerja
                                </p>
                                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mt-0.5 font-mono tabular-nums">
                                  <CalendarIcon size={13} className="text-[#0173b6]" />
                                  {skd.tanggal_mulai === skd.tanggal_selesai
                                    ? new Date(skd.tanggal_mulai).toLocaleDateString("id-ID")
                                    : `${new Date(skd.tanggal_mulai).toLocaleDateString("id-ID")} s/d ${new Date(skd.tanggal_selesai).toLocaleDateString("id-ID")}`}
                                </p>
                                {skd.tanggal_kembali_kerja && (
                                  <p className="text-[11px] font-bold text-emerald-700 font-mono tabular-nums mt-0.5">
                                    Kembali kerja:{" "}
                                    {new Date(`${skd.tanggal_kembali_kerja}T00:00:00`).toLocaleDateString(
                                      "id-ID"
                                    )}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-100">
                              <div>
                                <span className="text-[10px] font-bold uppercase text-slate-400 mr-1.5">
                                  Diagnosa:
                                </span>
                                <span className="italic">&quot;{skd.diagnosa}&quot;</span>
                              </div>
                              {skd.file_url && (
                                <a
                                  href={getSafeImageUrl(skd.file_url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0173b6] font-bold text-[11px] shrink-0 transition-colors"
                                >
                                  <FileText size={13} />
                                  <span>Lihat Lampiran SKD</span>
                                  <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex lg:flex-col gap-2.5 min-w-[190px] shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                            {canApproveSkd ? (
                              <>
                                <button
                                  onClick={() => handleApproveRejectSuratSakit(skd, "approve")}
                                  className="btn btn-sm flex-1 lg:flex-none min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-all active:scale-[0.98] border-0 text-xs uppercase tracking-wider gap-1.5"
                                >
                                  <CheckCircle2 size={16} />
                                  <span>{isHCStep ? "Ketahui (HC)" : "Setujui"}</span>
                                </button>
                                <button
                                  onClick={() => handleApproveRejectSuratSakit(skd, "reject")}
                                  className="btn btn-sm flex-1 lg:flex-none min-h-[42px] bg-white hover:bg-rose-50 text-rose-600 font-bold rounded-xl border border-rose-200 shadow-2xs transition-all active:scale-[0.98] text-xs uppercase tracking-wider gap-1.5"
                                >
                                  <XCircle size={16} />
                                  <span>Tolak</span>
                                </button>
                              </>
                            ) : (
                              <div className="flex-1 flex flex-col items-center justify-center p-3 bg-slate-50 text-slate-500 rounded-xl border border-slate-200 text-xs font-semibold text-center gap-1">
                                <Clock size={16} className="text-amber-500" />
                                <span className="text-[11px] font-bold">{skd.status}</span>
                                <span className="text-[10px] text-slate-400">
                                  {skd.status === "Menunggu Atasan" && skd.nama_atasan
                                    ? `Menunggu ACC 1-level: ${skd.nama_atasan}`
                                    : "Menunggu diketahui oleh HC"}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    }

                    const cuti = item.data;
                    const isSelf = Boolean(userInfo?.karyawan_id && cuti.karyawan_id === userInfo.karyawan_id);
                    const isDirectAtasan = Boolean(userInfo?.karyawan_id && cuti.atasan_id === userInfo.karyawan_id);
                    const isDirectSPV = Boolean(userInfo?.karyawan_id && cuti.spv_id === userInfo.karyawan_id);
                    const userRoleLower = (userInfo?.role || "").toLowerCase();
                    const isSuperAdmin = userRoleLower === "admin" || userRoleLower === "superadmin";

                    const canApproveThis =
                      !isSelf &&
                      ((cuti.status === "Menunggu HC" && isHCAdminUser) ||
                        (cuti.status === "Menunggu Atasan" && (isDirectAtasan || isSuperAdmin)) ||
                        (cuti.status === "Menunggu SPV" && (isDirectSPV || isSuperAdmin)));

                    return (
                      <div
                        key={`cuti-${cuti.id}`}
                        className="p-5 rounded-2xl border border-slate-200/90 bg-white hover:border-[#0173b6]/40 shadow-2xs hover:shadow-xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                      >
                        <div className="flex-1 space-y-3">
                          {/* Top Badges */}
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="badge badge-sm bg-[#0173b6] text-white border-0 font-bold text-[10px] uppercase tracking-wider">
                              Cuti / Izin
                            </span>
                            <span className="badge badge-sm badge-warning font-bold text-[10px] uppercase tracking-wider text-slate-900 border-amber-300">
                              {cuti.status.replace("_", " ")}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400 font-bold">
                              ID: {cuti.id.substring(0, 8)}
                            </span>
                          </div>

                          {/* Employee Header */}
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0173b6] border border-blue-100 flex items-center justify-center font-black text-sm shrink-0">
                              {cuti.nama_lengkap.charAt(0)}
                            </div>
                            <div>
                              <h3 className="text-base font-bold text-slate-900 leading-snug">
                                {cuti.nama_lengkap}
                              </h3>
                              <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mt-0.5">
                                <Briefcase size={13} className="text-slate-400" />
                                <span>{cuti.nama_jabatan || "Karyawan"}</span>
                                {cuti.nama_departemen && <span>• {cuti.nama_departemen}</span>}
                              </p>
                            </div>
                          </div>

                          {/* Detail Grid */}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70 text-xs">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Jenis Cuti
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                <p className="text-xs font-bold text-slate-800">{cuti.jenis_cuti}</p>
                                {cuti.jenis_cuti && cuti.jenis_cuti !== "Tahunan" && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-violet-50 text-violet-700 border border-violet-200">
                                    Cuti Khusus
                                  </span>
                                )}
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Durasi
                              </p>
                              <p className="text-xs font-black text-[#0173b6] font-mono tabular-nums mt-0.5">
                                {cuti.jumlah_hari} Hari
                              </p>
                            </div>
                            <div className="col-span-2">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Rentang Tanggal
                              </p>
                              <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mt-0.5 font-mono tabular-nums">
                                <CalendarIcon size={13} className="text-[#0173b6]" />
                                {new Date(cuti.tanggal_mulai).toLocaleDateString("id-ID")} s/d{" "}
                                {new Date(cuti.tanggal_selesai).toLocaleDateString("id-ID")}
                              </p>
                            </div>
                          </div>

                          {/* Quoted Reason */}
                          {cuti.alasan && (
                            <div className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-100 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0 mt-0.5">
                                  Alasan:
                                </span>
                                <span className="italic">&quot;{cuti.alasan}&quot;</span>
                              </div>
                              {cuti.lampiran_url && (
                                <a
                                  href={cuti.lampiran_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-bold hover:bg-violet-100 transition-colors shrink-0"
                                >
                                  Lampiran Bukti
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex lg:flex-col gap-2.5 min-w-[190px] shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                          {canApproveThis ? (
                            <>
                              <button
                                onClick={() => handleApproveReject(cuti, "approve")}
                                className="btn btn-sm flex-1 lg:flex-none min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-all active:scale-[0.98] border-0 text-xs uppercase tracking-wider gap-1.5"
                              >
                                <CheckCircle2 size={16} />
                                <span>Setujui</span>
                              </button>
                              <button
                                onClick={() => handleApproveReject(cuti, "reject")}
                                className="btn btn-sm flex-1 lg:flex-none min-h-[42px] bg-white hover:bg-rose-50 text-rose-600 font-bold rounded-xl border border-rose-200 shadow-2xs transition-all active:scale-[0.98] text-xs uppercase tracking-wider gap-1.5"
                              >
                                <XCircle size={16} />
                                <span>Tolak</span>
                              </button>
                            </>
                          ) : isSelf ? (
                            <div className="flex-1 flex flex-col items-center justify-center p-3 bg-blue-50/70 text-[#0173b6] rounded-xl border border-blue-200/80 text-xs font-semibold text-center gap-1">
                              <Clock size={16} className="text-[#0173b6]" />
                              <span className="text-[11px] font-bold">
                                Pengajuan Anda Sendiri
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {cuti.status === "Menunggu Atasan" && cuti.nama_atasan
                                  ? `Menunggu persetujuan atasan: ${cuti.nama_atasan}`
                                  : `Menunggu persetujuan: ${cuti.status.replace("Menunggu ", "")}`}
                              </span>
                            </div>
                          ) : (
                            <div className="flex-1 flex flex-col items-center justify-center p-3 bg-slate-50 text-slate-500 rounded-xl border border-slate-200 text-xs font-semibold text-center gap-1">
                              <Clock size={16} className="text-amber-500" />
                              <span className="text-[11px] font-bold">
                                Tertahan di {cuti.status.replace("Menunggu ", "")}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {cuti.status === "Menunggu Atasan" && cuti.nama_atasan
                                  ? `Menunggu persetujuan ${cuti.nama_atasan}`
                                  : cuti.status === "Menunggu SPV" && cuti.nama_spv
                                  ? `Menunggu persetujuan SPV (${cuti.nama_spv})`
                                  : "Menunggu persetujuan tingkat sebelumnya"}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "HISTORY" && (
          <div className="space-y-6">
            {/* Filter & Pencarian Direktori Karyawan (UI/UX Pro Max + daisyUI) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Filter Kuota &amp; Riwayat Pegawai
                </span>
                <span className="badge badge-sm bg-slate-100 text-slate-700 border-slate-200 font-mono tabular-nums font-bold py-2.5 px-3">
                  {filteredKaryawans.length} / {karyawans.length} Karyawan
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* Search Input */}
                <div className="relative md:col-span-1 lg:col-span-3">
                  <input
                    type="text"
                    placeholder="Cari nama karyawan atau NIP..."
                    value={searchKar}
                    onChange={(e) => setSearchKar(e.target.value)}
                    className="input w-full min-h-[42px] pl-10 pr-9 bg-slate-50/80 border-slate-200/90 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#0173b6] focus:outline-none transition-all placeholder:text-slate-400"
                  />
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={15} />
                  {searchKar && (
                    <button
                      type="button"
                      onClick={() => setSearchKar("")}
                      className="btn btn-xs btn-circle btn-ghost absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      title="Bersihkan pencarian"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Unit Filter */}
                <div className="md:col-span-1 lg:col-span-2">
                  <SearchableSelect
                    options={unitOptions}
                    value={unitFilter}
                    onChange={(opt) => setUnitFilter(opt)}
                    placeholder="Filter Berdasarkan Unit..."
                    isClearable={false}
                  />
                </div>
              </div>
            </div>

            {/* Tabel Saldo & Kuota Karyawan (UI/UX Pro Max Semantic Table + daisyUI Controls) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#05445e] text-white text-xs uppercase tracking-wider font-semibold border-0">
                      <th className="py-4 px-6">Nama Karyawan</th>
                      <th className="py-4 px-6">Unit / Departemen</th>
                      <th className="py-4 px-6 text-center">Sisa Saldo Cuti</th>
                      <th className="py-4 px-6 text-center">Cuti Terpakai</th>
                      <th className="py-4 px-6 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {karyawanLoading ? (
                      <tr>
                        <td colSpan={5} className="py-20 text-center">
                          <Loader2 className="w-8 h-8 text-[#0173b6] animate-spin mx-auto mb-2" />
                          <p className="text-xs font-bold text-slate-500">Memuat saldo cuti pegawai...</p>
                        </td>
                      </tr>
                    ) : filteredKaryawans.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-16 text-center text-slate-400 font-bold">
                          Tidak ditemukan data karyawan sesuai pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredKaryawans.map((k) => {
                        const sisa = Number(k.sisa_cuti || 0);
                        const terpakai = Number(k.cuti_terpakai || 0);
                        return (
                          <tr
                            key={k.id}
                            className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50/80 transition-colors"
                          >
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3.5">
                                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0173b6] border border-blue-100 flex items-center justify-center font-black text-xs shrink-0">
                                  {k.nama_lengkap.charAt(0)}
                                </div>
                                <div>
                                  <p className="font-bold text-slate-800 text-xs">{k.nama_lengkap}</p>
                                  {k.nip && (
                                    <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                                      NIP: {k.nip}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6 font-medium text-slate-600">{k.nama_departemen}</td>
                            <td className="py-4 px-6 text-center">
                              <span
                                className={`inline-flex items-center justify-center min-w-[78px] px-2.5 py-1 text-xs font-semibold rounded-full font-mono tabular-nums ${
                                  sisa > 0
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {sisa} Hari
                              </span>
                            </td>
                            <td className="py-4 px-6 text-center">
                              <span
                                className={`inline-flex items-center justify-center min-w-[78px] px-2.5 py-1 text-xs font-semibold rounded-full font-mono tabular-nums ${
                                  terpakai > 0
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {terpakai} Hari
                              </span>
                            </td>
                            <td className="py-4 px-6 text-center">
                              <div className="inline-flex flex-wrap items-center justify-center gap-2">
                                {isHCAdminUser && (
                                  <button
                                    type="button"
                                    onClick={() => setAdjustTargetKaryawan(k)}
                                    className="btn btn-sm min-h-[36px] bg-[#0173b6] hover:bg-[#05445e] text-white border-0 rounded-xl font-bold text-xs px-3.5 gap-1.5 shadow-2xs active:scale-95 transition-all"
                                    title="Plot cuti langsung atau sesuaikan kuota saldo cuti (HC & Admin)"
                                  >
                                    <SlidersHorizontal size={13} />
                                    <span>Adjust Cuti</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => fetchHistoryLeaves(k)}
                                  className="btn btn-sm min-h-[36px] btn-outline border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-700 rounded-xl font-bold text-xs px-3.5 active:scale-95 transition-all"
                                >
                                  Lihat Riwayat
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL RIWAYAT CUTI PEGAWAI (daisyUI 5 Dialog) */}
      {isModalHistoryOpen && selectedKaryawan && (
        <dialog id="riwayat_cuti_karyawan_modal" className="modal modal-open modal-middle">
          <div className="modal-box max-w-2xl w-full p-0 rounded-2xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden border border-slate-200 bg-white">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#05445e] text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold tracking-tight">
                  Riwayat Cuti &amp; Penyesuaian Saldo
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <p className="text-xs text-blue-200">
                    {selectedKaryawan.nama_lengkap} • {selectedKaryawan.nama_departemen}
                  </p>
                  <span className="badge badge-xs bg-white/15 border-white/25 text-white font-semibold">
                    {selectedKaryawan.tanggal_habis_kontrak
                      ? `Kontrak s/d ${new Date(selectedKaryawan.tanggal_habis_kontrak).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`
                      : "Karyawan Tetap (Periode Tahunan)"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalHistoryOpen(false)}
                className="btn btn-sm btn-circle btn-ghost text-white/80 hover:text-white hover:bg-white/10"
                title="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 bg-slate-50/40 flex-1">
              {historyLoading ? (
                <div className="py-16 flex flex-col items-center justify-center space-y-2">
                  <Loader2 className="w-8 h-8 text-[#0173b6] animate-spin" />
                  <p className="text-xs font-bold text-slate-500">Memuat berkas riwayat pegawai...</p>
                </div>
              ) : (
                <>
                  {/* Pilihan 3 Jenis Riwayat (daisyUI Tabs Box) */}
                  <div
                    role="tablist"
                    className="tabs tabs-box bg-white border border-slate-200/90 p-1 rounded-2xl shadow-2xs flex flex-wrap gap-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      onClick={() => setHistoryModalTab("CUTI")}
                      className={`tab flex-1 min-h-[38px] rounded-xl text-xs font-bold gap-1.5 transition-all ${
                        historyModalTab === "CUTI"
                          ? "tab-active bg-[#0173b6] text-white"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span>Riwayat Cuti</span>
                      <span
                        className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                          historyModalTab === "CUTI"
                            ? "bg-white/25 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {historyCutiTahunan.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      onClick={() => setHistoryModalTab("CUTI_KHUSUS")}
                      className={`tab flex-1 min-h-[38px] rounded-xl text-xs font-bold gap-1.5 transition-all ${
                        historyModalTab === "CUTI_KHUSUS"
                          ? "tab-active bg-[#05445e] text-white"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span>Riwayat Cuti Khusus</span>
                      <span
                        className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                          historyModalTab === "CUTI_KHUSUS"
                            ? "bg-white/25 text-white"
                            : "bg-cyan-50 text-cyan-800"
                        }`}
                      >
                        {historyCutiKhusus.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      onClick={() => setHistoryModalTab("SAKIT")}
                      className={`tab flex-1 min-h-[38px] rounded-xl text-xs font-bold gap-1.5 transition-all ${
                        historyModalTab === "SAKIT"
                          ? "tab-active bg-rose-600 text-white"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span>Riwayat Sakit</span>
                      <span
                        className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                          historyModalTab === "SAKIT"
                            ? "bg-white/25 text-white"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {historySickLeaves.length}
                      </span>
                    </button>
                  </div>

                  {/* TAB: RIWAYAT SAKIT */}
                  {historyModalTab === "SAKIT" ? (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Riwayat Surat Sakit ({historySickLeaves.length})
                      </h4>
                      {historySickPeriodGroups.length === 0 ? (
                        <div className="py-10 text-center text-slate-400 text-xs font-bold bg-white rounded-2xl border border-dashed border-slate-200">
                          Belum ada riwayat surat sakit untuk pegawai ini.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {historySickPeriodGroups.map((period, pIdx) => {
                            const isOpen = openHistoryPeriodKey === period.key;
                            const totalDaysInPeriod = period.leaves.reduce(
                              (acc, item) => acc + (Number(item.jumlah_hari) || 0),
                              0
                            );
                            return (
                              <div
                                key={period.key}
                                className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenHistoryPeriodKey((prev) =>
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
                                        <span className="badge badge-xs bg-rose-50 text-rose-700 border-rose-200 font-bold">
                                          Terbaru
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                                      {period.dateRangeLabel}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2.5 shrink-0">
                                    <span className="badge badge-sm bg-rose-50 text-rose-700 border-rose-200 font-mono tabular-nums font-bold">
                                      {period.leaves.length} Sakit • {totalDaysInPeriod} Hr
                                    </span>
                                    <ChevronDown
                                      size={18}
                                      className={`text-slate-400 transition-transform duration-200 ${
                                        isOpen ? "rotate-180 text-rose-600" : ""
                                      }`}
                                    />
                                  </div>
                                </button>

                                {isOpen && (
                                  <div className="px-5 pb-5 pt-3 space-y-2.5 border-t border-slate-100">
                                    {period.leaves.map((skd) => (
                                      <div
                                        key={skd.id}
                                        className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                                      >
                                        <div className="space-y-1 min-w-0">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <span
                                              className={`badge badge-sm text-[10px] font-bold ${
                                                skd.status === "Disetujui" ||
                                                skd.status === "Diverifikasi"
                                                  ? "badge-success text-white"
                                                  : skd.status?.includes("Menunggu")
                                                  ? "badge-warning text-amber-900"
                                                  : "badge-error text-white"
                                              }`}
                                            >
                                              {skd.status}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                              {skd.jenis_faskes}
                                            </span>
                                          </div>
                                          <p className="text-xs font-bold text-slate-700 font-mono tabular-nums">
                                            {new Date(skd.tanggal_mulai).toLocaleDateString("id-ID")} s/d{" "}
                                            {new Date(skd.tanggal_selesai).toLocaleDateString("id-ID")}
                                          </p>
                                          <p className="text-xs text-slate-600">
                                            {skd.nama_faskes} • dr. {skd.nama_dokter}
                                          </p>
                                          {skd.diagnosa && (
                                            <p className="text-xs text-slate-500 italic">
                                              Diagnosa: &quot;{skd.diagnosa}&quot;
                                            </p>
                                          )}
                                          {skd.file_url && (
                                            <a
                                              href={skd.file_url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0173b6] hover:underline pt-0.5"
                                            >
                                              <ExternalLink size={11} />
                                              <span>Lihat Surat Sakit</span>
                                            </a>
                                          )}
                                        </div>

                                        <div className="px-3.5 py-2 bg-rose-50 border border-rose-100 rounded-xl text-center min-w-[74px] shrink-0">
                                          <p className="text-base font-black text-rose-700 font-mono tabular-nums leading-none">
                                            {skd.jumlah_hari}
                                          </p>
                                          <p className="text-[9px] font-bold text-rose-700 uppercase tracking-wider mt-1">
                                            Hari Sakit
                                          </p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                  <>
                  {/* Bagian 1: Riwayat Cuti Tahunan / Cuti Khusus Disetujui Per Periode */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {historyModalTab === "CUTI_KHUSUS"
                        ? `Riwayat Cuti Khusus Disetujui (${historyCutiKhusus.length})`
                        : `Riwayat Cuti Tahunan Disetujui (${historyCutiTahunan.length})`}
                    </h4>
                    {historyPeriodGroups.length === 0 ? (
                      <div className="py-10 text-center text-slate-400 text-xs font-bold bg-white rounded-2xl border border-dashed border-slate-200">
                        {historyModalTab === "CUTI_KHUSUS"
                          ? "Belum ada riwayat cuti khusus yang disetujui untuk pegawai ini."
                          : "Belum ada riwayat cuti tahunan yang disetujui untuk pegawai ini."}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {historyPeriodGroups.map((period, pIdx) => {
                          const isOpen = openHistoryPeriodKey === period.key;
                          const totalDaysInPeriod = period.leaves.reduce(
                            (acc, item) => acc + (Number(item.jumlah_hari) || 0),
                            0
                          );
                          return (
                            <div
                              key={period.key}
                              className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenHistoryPeriodKey((prev) =>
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
                                  <span className="badge badge-sm bg-blue-50 text-[#0173b6] border-blue-200 font-mono tabular-nums font-bold">
                                    {period.leaves.length} Cuti • {totalDaysInPeriod} Hr
                                  </span>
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
                                  {period.leaves.map((cuti) => {
                                    const cleanReason = (cuti.alasan || "")
                                      .replace(/\[DATES:.*?\]/g, "")
                                      .replace(/\[INPUT LANGSUNG HC\]/g, "")
                                      .trim();
                                    const isDirectHc =
                                      Boolean(cuti.created_by_hc_name) ||
                                      Boolean(cuti.alasan?.includes("[INPUT LANGSUNG HC]"));

                                    return (
                                      <div
                                        key={cuti.id}
                                        className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                                      >
                                        <div className="space-y-1">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="badge badge-sm badge-success text-[10px] font-bold text-white">
                                              {cuti.jenis_cuti}
                                            </span>
                                            {isDirectHc && (
                                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#0173b6] border border-blue-200">
                                                Input Langsung HC
                                              </span>
                                            )}
                                            {cuti.is_potong_saldo === false && (
                                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                Tanpa Potong Saldo
                                              </span>
                                            )}
                                            <span className="text-[11px] font-mono text-slate-400">
                                              ID: {cuti.id.substring(0, 8)}
                                            </span>
                                          </div>
                                          <p className="text-xs font-bold text-slate-700 font-mono tabular-nums">
                                            {new Date(cuti.tanggal_mulai).toLocaleDateString("id-ID")} s/d{" "}
                                            {new Date(cuti.tanggal_selesai).toLocaleDateString("id-ID")}
                                          </p>
                                          {cleanReason && (
                                            <p className="text-xs text-slate-500 italic">
                                              &quot;{cleanReason}&quot;
                                            </p>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          {isDirectHc && isHCAdminUser && (
                                            <div className="flex items-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingDirectCuti({
                                                    id: cuti.id,
                                                    jenis_cuti: cuti.jenis_cuti,
                                                    tanggal_mulai: cuti.tanggal_mulai,
                                                    tanggal_selesai: cuti.tanggal_selesai,
                                                    jumlah_hari: cuti.jumlah_hari,
                                                    alasan: cuti.alasan,
                                                    is_potong_saldo: cuti.is_potong_saldo ?? undefined,
                                                  });
                                                  setIsModalHistoryOpen(false);
                                                  setAdjustTargetKaryawan(selectedKaryawan);
                                                }}
                                                className="btn btn-xs bg-white hover:bg-blue-50 text-[#0173b6] border border-blue-200 rounded-lg font-bold gap-1"
                                                title="Edit Cuti Input HC"
                                              >
                                                <Pencil size={12} />
                                                <span>Edit</span>
                                              </button>
                                              <button
                                                type="button"
                                                disabled={deletingCutiId === cuti.id}
                                                onClick={async () => {
                                                  const confirm = await Swal.fire({
                                                    title: "Hapus Data Cuti HC?",
                                                    html: `<p class="text-sm text-slate-600">Data cuti <b>${cuti.jenis_cuti}</b> (${cuti.jumlah_hari} hari) akan dihapus, jadwal shift akan dikembalikan, ${
                                                      cuti.is_potong_saldo !== false
                                                        ? "dan saldo cuti akan dikembalikan."
                                                        : "tanpa perubahan saldo."
                                                    }</p>`,
                                                    icon: "warning",
                                                    showCancelButton: true,
                                                    confirmButtonText: "Ya, Hapus",
                                                    cancelButtonText: "Batal",
                                                    confirmButtonColor: "#e11d48",
                                                  });
                                                  if (!confirm.isConfirmed) return;

                                                  setDeletingCutiId(cuti.id);
                                                  try {
                                                    const delRes = await fetch(`${baseUrl}/cuti/hc-adjust`, {
                                                      method: "DELETE",
                                                      headers: { "Content-Type": "application/json" },
                                                      body: JSON.stringify({
                                                        cuti_id: cuti.id,
                                                        actor_user_id: userInfo?.id,
                                                        actor_karyawan_id: userInfo?.karyawan_id,
                                                      }),
                                                    });
                                                    const delJson = await delRes.json();
                                                    if (!delRes.ok) {
                                                      showErrorToast(delJson.message || "Gagal menghapus data cuti.");
                                                      return;
                                                    }
                                                    showSuccessToast(delJson.message || "Data cuti berhasil dihapus.");
                                                    await Promise.all([
                                                      fetchHistoryLeaves(selectedKaryawan),
                                                      fetchKaryawanList(true),
                                                      fetchData(currentDate),
                                                    ]);
                                                  } catch (err) {
                                                    console.error(err);
                                                    showErrorToast("Terjadi kesalahan jaringan saat menghapus data cuti.");
                                                  } finally {
                                                    setDeletingCutiId(null);
                                                  }
                                                }}
                                                className="btn btn-xs bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg font-bold gap-1"
                                                title="Hapus Cuti Input HC"
                                              >
                                                {deletingCutiId === cuti.id ? (
                                                  <Loader2 size={12} className="animate-spin" />
                                                ) : (
                                                  <Trash2 size={12} />
                                                )}
                                                <span>Hapus</span>
                                              </button>
                                            </div>
                                          )}

                                          <div className="px-3.5 py-2 bg-blue-50 border border-blue-100 rounded-xl text-center min-w-[74px] shrink-0">
                                            <p className="text-base font-black text-[#0173b6] font-mono tabular-nums leading-none">
                                              {cuti.jumlah_hari}
                                            </p>
                                            <p className="text-[9px] font-bold text-[#0173b6] uppercase tracking-wider mt-1">
                                              Hari Cuti
                                            </p>
                                          </div>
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
                    )}
                  </div>

                  {/* Bagian 2: Log Audit Penyesuaian Saldo & Input HC (Terpisah di Bawah, Khusus Tab Riwayat Cuti) */}
                  {historyModalTab === "CUTI" && historyAdjustLogs.length > 0 && (
                    <div className="space-y-2.5 pt-4 border-t border-slate-200/80">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Log Penyesuaian Saldo &amp; Input HC ({historyAdjustLogs.length})
                      </h4>
                      <div className="grid gap-2.5">
                        {historyAdjustLogs.map((log) => {
                          const isPositive = log.perubahan_saldo > 0;
                          const isNegative = log.perubahan_saldo < 0;
                          return (
                            <div
                              key={log.id}
                              className="p-3.5 bg-white border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                                    {log.tipe_aksi.replace(/_/g, " ")}
                                  </span>
                                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                                    {new Date(log.created_at).toLocaleString("id-ID", {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                  {log.created_by_name && (
                                    <span className="text-[11px] font-semibold text-slate-500">
                                      oleh {log.created_by_name}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-700 leading-relaxed">
                                  {log.keterangan}
                                </p>
                              </div>

                              <div className="shrink-0 text-right font-mono tabular-nums">
                                <span
                                  className={`inline-block px-2.5 py-1 rounded-lg text-xs font-black border ${
                                    isPositive
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : isNegative
                                      ? "bg-amber-50 text-amber-800 border-amber-200"
                                      : "bg-slate-50 text-slate-600 border-slate-200"
                                  }`}
                                >
                                  {isPositive
                                    ? `+${log.perubahan_saldo} Hr`
                                    : `${log.perubahan_saldo} Hr`}
                                </span>
                                <p className="text-[10px] text-slate-400 mt-1">
                                  {log.saldo_sebelum} → <strong className="text-slate-700">{log.saldo_sesudah} Hr</strong>
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  </>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="modal-action mt-0 px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setIsModalHistoryOpen(false)}
                className="btn btn-sm min-h-[38px] btn-ghost text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl px-5"
              >
                Tutup
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop bg-slate-900/55 backdrop-blur-xs">
            <button type="button" onClick={() => setIsModalHistoryOpen(false)}>
              close
            </button>
          </form>
        </dialog>
      )}

      {/* MODAL PREVIEW DETAIL CUTI KALENDER */}
      {selectedCalendarCuti && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span
                  className={`badge badge-sm font-bold text-[10px] uppercase tracking-wider ${
                    selectedCalendarCuti.status === "Disetujui"
                      ? "badge-success text-white"
                      : "badge-warning text-slate-900"
                  }`}
                >
                  {selectedCalendarCuti.status.replace("_", " ")}
                </span>
                <span className="text-[11px] font-mono text-slate-400 font-bold">
                  ID: {selectedCalendarCuti.id.substring(0, 8)}
                </span>
              </div>
              <button
                onClick={() => setSelectedCalendarCuti(null)}
                className="btn btn-xs btn-circle btn-ghost text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#05445e]">
                {selectedCalendarCuti.nama_lengkap}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedCalendarCuti.nama_jabatan || "Karyawan"} •{" "}
                {selectedCalendarCuti.nama_departemen || "Unit"}
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Jenis Cuti:</span>
                <span className="font-bold text-slate-800">{selectedCalendarCuti.jenis_cuti}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Durasi:</span>
                <span className="font-bold text-[#0173b6] font-mono tabular-nums">
                  {selectedCalendarCuti.jumlah_hari} Hari
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Rentang:</span>
                <span className="font-bold text-slate-800 font-mono tabular-nums">
                  {new Date(selectedCalendarCuti.tanggal_mulai).toLocaleDateString("id-ID")} s/d{" "}
                  {new Date(selectedCalendarCuti.tanggal_selesai).toLocaleDateString("id-ID")}
                </span>
              </div>
              {selectedCalendarCuti.alasan && (
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block mb-0.5">
                    Alasan:
                  </span>
                  <p className="italic text-slate-700">&quot;{selectedCalendarCuti.alasan}&quot;</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedCalendarCuti(null)}
                className="btn btn-sm btn-ghost text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl px-4"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DAFTAR CUTI HARIAN PADA TANGGAL TERTENTU */}
      {selectedDayLeaves && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0173b6] border border-blue-100 flex items-center justify-center font-bold">
                  <CalendarDays size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#05445e]">
                    Daftar Pegawai Cuti
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {new Date(selectedDayLeaves.dateStr).toLocaleDateString("id-ID", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDayLeaves(null)}
                className="btn btn-xs btn-circle btn-ghost text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            {/* Sub-header Counter */}
            <div className="px-5 py-2.5 bg-slate-100/60 border-b border-slate-200/80 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">Total Pegawai Izin / Cuti</span>
              <span className="badge badge-sm badge-neutral font-mono tabular-nums text-xs font-bold">
                {selectedDayLeaves.leaves.length} Karyawan
              </span>
            </div>

            {/* Body: List of leaves */}
            <div className="p-5 overflow-y-auto space-y-3 bg-slate-50/30 flex-1 custom-scrollbar">
              {selectedDayLeaves.leaves.map((cuti) => {
                const isApproved = cuti.status === "Disetujui";
                return (
                  <div
                    key={cuti.id}
                    className="p-3.5 bg-white border border-slate-200/90 rounded-xl shadow-2xs space-y-2.5 hover:border-[#0173b6]/40 transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0173b6] border border-blue-100 flex items-center justify-center font-bold text-xs shrink-0">
                          {cuti.nama_lengkap.charAt(0)}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-tight">
                            {cuti.nama_lengkap}
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {cuti.nama_jabatan || "Karyawan"} {cuti.nama_departemen && `• ${cuti.nama_departemen}`}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`badge badge-sm font-bold text-[10px] uppercase tracking-wider shrink-0 ${
                          isApproved ? "badge-success text-white" : "badge-warning text-slate-900"
                        }`}
                      >
                        {cuti.status.replace("_", " ")}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[11px]">
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase font-bold block">
                          Jenis Cuti:
                        </span>
                        <span className="font-semibold text-slate-800">{cuti.jenis_cuti}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase font-bold block">
                          Durasi:
                        </span>
                        <span className="font-bold text-[#0173b6] font-mono tabular-nums">
                          {cuti.jumlah_hari} Hari
                        </span>
                      </div>
                    </div>

                    {cuti.alasan && (
                      <p className="text-xs text-slate-600 italic bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                        &quot;{cuti.alasan}&quot;
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex justify-end">
              <button
                onClick={() => setSelectedDayLeaves(null)}
                className="btn btn-sm btn-ghost text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl px-5"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PERSETUJUAN SURAT SAKIT + DELEGASI & LEMBUR */}
      {approveSkdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0173b6] border border-blue-100 flex items-center justify-center">
                  <UserCheck size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                    Setujui Surat Sakit &amp; Tentukan Delegasi
                  </h3>
                  <p className="text-xs text-slate-500">
                    {approveSkdModal.nama_lengkap} •{" "}
                    <span className="font-mono tabular-nums">
                      {approveSkdModal.jumlah_hari} Hari
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApproveSkdModal(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Arahkan Delegasi Pengganti Kepada{" "}
                  <span className="text-rose-500">*</span>
                </label>
                {isLoadingSkdModal ? (
                  <div className="flex items-center gap-2 text-slate-500 py-2">
                    <Loader2 size={14} className="animate-spin text-[#0173b6]" />
                    <span>Memuat daftar rekan unit...</span>
                  </div>
                ) : (
                  <SearchableSelect
                    options={skdDelegasiOptions}
                    value={selectedSkdDelegasi}
                    onChange={(opt) => setSelectedSkdDelegasi(opt)}
                    placeholder="Pilih karyawan pengganti..."
                    isClearable={false}
                  />
                )}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700">
                  Jadikan Lembur atau Tidak?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSkdIsLembur(false)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-bold transition-all active:scale-[0.98] ${
                      !skdIsLembur
                        ? "bg-slate-800 text-white border-slate-800"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    Bukan Lembur
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkdIsLembur(true)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-bold transition-all active:scale-[0.98] ${
                      skdIsLembur
                        ? "bg-[#0173b6] text-white border-[#0173b6]"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-sky-50"
                    }`}
                  >
                    Jadikan Lembur (Masuk Ajuan)
                  </button>
                </div>
              </div>

              {skdIsLembur && skdShiftCoverage && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  {skdShiftCoverage.datesWithShift.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-emerald-700">
                        Jadwal shift asal terdeteksi (otomatis menjadi jam lembur):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {skdShiftCoverage.datesWithShift.map((s) => (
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

                  {skdShiftCoverage.datesWithoutShift.length > 0 && (
                    <div className="space-y-2">
                      <p className="font-bold text-amber-700">
                        Tanggal tanpa jadwal shift ({skdShiftCoverage.datesWithoutShift.join(", ")}). Isi jam lembur manual:
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-600">
                            Jam Mulai
                          </label>
                          <input
                            type="time"
                            value={skdJamMulai}
                            onChange={(e) => setSkdJamMulai(e.target.value)}
                            className="w-full px-3 py-2 min-h-[42px] bg-white border border-slate-200 rounded-xl font-mono tabular-nums font-bold text-slate-800"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-600">
                            Jam Selesai
                          </label>
                          <input
                            type="time"
                            value={skdJamSelesai}
                            onChange={(e) => setSkdJamSelesai(e.target.value)}
                            className="w-full px-3 py-2 min-h-[42px] bg-white border border-slate-200 rounded-xl font-mono tabular-nums font-bold text-slate-800"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSubmittingSkdApprove}
                onClick={() => setApproveSkdModal(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmittingSkdApprove || isLoadingSkdModal || !selectedSkdDelegasi}
                onClick={handleConfirmApproveSkdWithDelegation}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold inline-flex items-center gap-2 transition-all active:scale-[0.98]"
              >
                {isSubmittingSkdApprove ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    <span>Setujui &amp; Tetapkan Delegasi</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {isHCAdminUser && (
        <HcAdjustCutiModal
          isOpen={Boolean(adjustTargetKaryawan)}
          karyawan={adjustTargetKaryawan}
          editingCuti={editingDirectCuti}
          actorUserId={userInfo?.id}
          actorKaryawanId={userInfo?.karyawan_id}
          onClose={() => {
            const wasEditing = Boolean(editingDirectCuti);
            setAdjustTargetKaryawan(null);
            setEditingDirectCuti(null);
            if (wasEditing && selectedKaryawan) {
              setIsModalHistoryOpen(true);
            }
          }}
          onSuccess={() => {
            const wasEditing = Boolean(editingDirectCuti);
            setEditingDirectCuti(null);
            fetchKaryawanList(true);
            fetchData(currentDate);
            if (wasEditing && selectedKaryawan) {
              fetchHistoryLeaves(selectedKaryawan);
            }
          }}
        />
      )}
    </div>
  );
}
