"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Clock,
  Send,
  AlertCircle,
  CheckCircle2,
  Calendar,
  History,
  Loader2,
  Timer,
  Users,
  Camera,
  MapPin,
  LogIn,
  LogOut,
  X,
  RefreshCw,
} from "lucide-react";
import Select, { type StylesConfig } from "react-select";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ABSENSI_GEOFENCE,
  formatDistance,
  getCurrentLocation,
  getDistanceFromGeofence,
} from "@/app/lib/geofence";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

interface SelectOption {
  readonly value: string;
  readonly label: string;
}

interface EmployeeOption {
  readonly id: string;
  readonly nama_lengkap: string;
  readonly nip: string | null;
  readonly nama_level: string | null;
}

interface LemburItem {
  readonly id: string;
  readonly karyawan_id: string;
  readonly assigner_id?: string | null;
  readonly tanggal_lembur: string;
  readonly jam_mulai: string;
  readonly jam_selesai: string;
  readonly kegiatan: string;
  readonly tipe_lembur?: "Pengajuan" | "Penugasan" | string;
  readonly status: "Disetujui" | "Pending" | "Ditolak" | string;
  readonly approval_stage?: string;
  readonly nama_karyawan?: string;
  readonly nama_assigner?: string | null;
  readonly checkin_at?: string | null;
  readonly checkin_foto?: string | null;
  readonly checkout_at?: string | null;
  readonly checkout_foto?: string | null;
}

interface LemburFormState {
  readonly tanggal_lembur: string;
  readonly jam_mulai: string;
  readonly jam_selesai: string;
  readonly kegiatan: string;
}

interface LemburTabProps {
  onLemburUpdated?: () => void;
}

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

export default function LemburTab({ onLemburUpdated }: LemburTabProps) {
  const [lemburHistory, setLemburHistory] = useState<readonly LemburItem[]>([]);
  const [totalJamDisetujui, setTotalJamDisetujui] = useState<number>(0);
  const [lemburForm, setLemburForm] = useState<LemburFormState>({
    tanggal_lembur: "",
    jam_mulai: "",
    jam_selesai: "",
    kegiatan: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    readonly type: "error" | "success";
    readonly text: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [selfKaryawanId, setSelfKaryawanId] = useState<string>("");
  const [selfName, setSelfName] = useState<string>("Diri Sendiri");
  const [canAssignSubordinates, setCanAssignSubordinates] = useState(false);
  const [subordinates, setSubordinates] = useState<readonly EmployeeOption[]>([]);
  const [targetKaryawanId, setTargetKaryawanId] = useState<string>("");

  // Modal Absensi Lembur (GPS + Selfie)
  const [absenModal, setAbsenModal] = useState<{
    readonly item: LemburItem;
    readonly type: "checkin" | "checkout";
  } | null>(null);
  const [gpsState, setGpsState] = useState<{
    readonly loading: boolean;
    readonly latitude: number | null;
    readonly longitude: number | null;
    readonly distanceMeters: number | null;
    readonly error: string | null;
  }>({
    loading: false,
    latitude: null,
    longitude: null,
    distanceMeters: null,
    error: null,
  });
  const [capturedPhoto, setCapturedPhoto] = useState<{
    readonly blob: Blob;
    readonly previewUrl: string;
  } | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isSubmittingAbsen, setIsSubmittingAbsen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

  const calculateHours = useCallback((data: readonly LemburItem[], myId: string) => {
    let totalHours = 0;
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    data.forEach((item) => {
      if (item.status === "Disetujui" && (!myId || item.karyawan_id === myId)) {
        const dateObj = new Date(item.tanggal_lembur);
        if (dateObj.getMonth() === currentMonth && dateObj.getFullYear() === currentYear) {
          const start = new Date(item.checkin_at || item.jam_mulai);
          const end = new Date(item.checkout_at || item.jam_selesai);
          const diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
          if (diffHours > 0) totalHours += diffHours;
        }
      }
    });
    setTotalJamDisetujui(Math.round(totalHours * 10) / 10);
  }, []);

  const fetchLembur = useCallback(async () => {
    try {
      const userString = localStorage.getItem("user");
      if (!userString) return;
      const user = JSON.parse(userString);
      if (!user.karyawan_id) return;

      const res = await fetch(
        `${baseUrl}/lembur?karyawan_id=${user.karyawan_id}&include_assigned=true`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data: LemburItem[] = await res.json();
        setLemburHistory(data);
        calculateHours(data, user.karyawan_id);
      }
    } catch (err) {
      console.error("Gagal mengambil data lembur:", err);
    } finally {
      setIsLoading(false);
    }
  }, [baseUrl, calculateHours]);

  const fetchAssignOptions = useCallback(async () => {
    try {
      const userString = localStorage.getItem("user");
      if (!userString) return;
      const user = JSON.parse(userString);
      if (!user.karyawan_id) return;

      setSelfKaryawanId(user.karyawan_id);
      setTargetKaryawanId((prev) => prev || user.karyawan_id);

      const res = await fetch(
        `${baseUrl}/lembur/options?karyawan_id=${user.karyawan_id}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      setSelfName(data.self?.nama_lengkap || user.nama_lengkap || "Diri Sendiri");
      setCanAssignSubordinates(Boolean(data.canAssignSubordinates));
      setSubordinates(Array.isArray(data.subordinates) ? data.subordinates : []);
    } catch (err) {
      console.error("Gagal memuat opsi penugasan lembur:", err);
    }
  }, [baseUrl]);

  useEffect(() => {
    fetchLembur();
    fetchAssignOptions();
  }, [fetchLembur, fetchAssignOptions]);

  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-lembur-form",
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "all" }
      );
      gsap.fromTo(
        ".gsap-lembur-side",
        { opacity: 0, x: 12 },
        { opacity: 1, x: 0, duration: 0.35, ease: "power2.out", delay: 0.1, clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [] }
  );

  const estimatedHours = useMemo(() => {
    if (!lemburForm.jam_mulai || !lemburForm.jam_selesai) return null;
    const [startH, startM] = lemburForm.jam_mulai.split(":").map(Number);
    const [endH, endM] = lemburForm.jam_selesai.split(":").map(Number);
    if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return null;

    const startTotal = startH * 60 + startM;
    let endTotal = endH * 60 + endM;
    const isCrossDay = endTotal <= startTotal;
    if (isCrossDay) endTotal += 24 * 60;

    const diff = endTotal - startTotal;
    const hours = Math.round((diff / 60) * 10) / 10;
    return { hours, isCrossDay };
  }, [lemburForm.jam_mulai, lemburForm.jam_selesai]);

  const handleLemburSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setIsSubmitting(true);

    try {
      const userString = localStorage.getItem("user");
      if (!userString) throw new Error("Sesi tidak ditemukan. Silakan login kembali.");
      const user = JSON.parse(userString);

      const startDT = new Date(`${lemburForm.tanggal_lembur}T${lemburForm.jam_mulai}:00`);
      const endDT = new Date(`${lemburForm.tanggal_lembur}T${lemburForm.jam_selesai}:00`);
      if (endDT <= startDT) {
        endDT.setDate(endDT.getDate() + 1);
      }

      const effectiveTargetId =
        canAssignSubordinates && targetKaryawanId ? targetKaryawanId : user.karyawan_id;

      const res = await fetch(`${baseUrl}/lembur`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          karyawan_id: effectiveTargetId,
          assigner_id: user.karyawan_id,
          tanggal_lembur: lemburForm.tanggal_lembur,
          jam_mulai: startDT.toISOString(),
          jam_selesai: endDT.toISOString(),
          kegiatan: lemburForm.kegiatan,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal menyimpan lembur.");

      setFeedbackMsg({
        type: "success",
        text: data.message || "Permohonan lembur berhasil dikirim.",
      });
      setLemburForm({
        tanggal_lembur: "",
        jam_mulai: "",
        jam_selesai: "",
        kegiatan: "",
      });
      setTargetKaryawanId(user.karyawan_id);

      await fetchLembur();
      if (onLemburUpdated) {
        onLemburUpdated();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setFeedbackMsg({ type: "error", text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const refreshGps = useCallback(async () => {
    setGpsState({
      loading: true,
      latitude: null,
      longitude: null,
      distanceMeters: null,
      error: null,
    });
    try {
      const loc = await getCurrentLocation();
      const dist = getDistanceFromGeofence(loc.latitude, loc.longitude);
      setGpsState({
        loading: false,
        latitude: loc.latitude,
        longitude: loc.longitude,
        distanceMeters: dist,
        error: null,
      });
    } catch (err) {
      setGpsState({
        loading: false,
        latitude: null,
        longitude: null,
        distanceMeters: null,
        error: err instanceof Error ? err.message : "Gagal mendeteksi lokasi GPS.",
      });
    }
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    stopCameraStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError("Izin kamera ditolak atau kamera tidak tersedia.");
    }
  }, [stopCameraStream]);

  const openAbsenModal = (item: LemburItem, type: "checkin" | "checkout") => {
    setCapturedPhoto(null);
    setAbsenModal({ item, type });
    refreshGps();
    startCamera();
  };

  const closeAbsenModal = () => {
    stopCameraStream();
    if (capturedPhoto?.previewUrl) {
      URL.revokeObjectURL(capturedPhoto.previewUrl);
    }
    setCapturedPhoto(null);
    setAbsenModal(null);
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const handleCaptureSelfie = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);
        setCapturedPhoto({ blob, previewUrl });
        stopCameraStream();
      },
      "image/jpeg",
      0.85
    );
  };

  const handleSubmitAbsenLembur = async () => {
    if (!absenModal || !capturedPhoto || gpsState.latitude === null || gpsState.longitude === null) {
      return;
    }

    setIsSubmittingAbsen(true);
    try {
      const formData = new FormData();
      formData.append("folder", "lembur");
      formData.append(
        "file",
        new File([capturedPhoto.blob], `lembur-${absenModal.type}-${Date.now()}.jpg`, {
          type: "image/jpeg",
        })
      );

      const uploadRes = await fetch("/api/upload?folder=lembur", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.url) {
        throw new Error(uploadData.message || "Gagal mengunggah foto selfie.");
      }

      const absenRes = await fetch(`${baseUrl}/lembur/absen`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lembur_id: absenModal.item.id,
          karyawan_id: selfKaryawanId,
          type: absenModal.type,
          latitude: gpsState.latitude,
          longitude: gpsState.longitude,
          foto_url: uploadData.url,
        }),
      });
      const absenData = await absenRes.json();
      if (!absenRes.ok) {
        throw new Error(absenData.message || "Gagal menyimpan absensi lembur.");
      }

      setFeedbackMsg({
        type: "success",
        text: absenData.message || "Absensi lembur berhasil dicatat.",
      });
      closeAbsenModal();
      await fetchLembur();
    } catch (err) {
      setFeedbackMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mencatat absensi lembur.",
      });
    } finally {
      setIsSubmittingAbsen(false);
    }
  };

  const formatTime = (isoString?: string | null) => {
    if (!isoString) return "--:--";
    return new Date(isoString).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isAssigningSubordinate = Boolean(
    canAssignSubordinates &&
      selfKaryawanId &&
      targetKaryawanId &&
      targetKaryawanId !== selfKaryawanId
  );

  const isWithinGeofence =
    gpsState.distanceMeters !== null &&
    gpsState.distanceMeters <= ABSENSI_GEOFENCE.radiusMeters;

  return (
    <div ref={containerRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Formulir Pengajuan / Penugasan Lembur */}
      <div className="lg:col-span-7">
        <div className="gsap-lembur-form bg-white rounded-2xl shadow-xs border border-slate-200/80 p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-primary-dark tracking-tight flex items-center gap-2.5">
              <Timer className="text-primary" size={20} />
              <span>
                {isAssigningSubordinate
                  ? "Penugasan Kerja Lembur Bawahan"
                  : "Pengajuan Kerja Lembur Dinas"}
              </span>
            </h2>
            <p className="text-sm text-slate-500 font-medium mt-1">
              Catat rencana jam lembur dan lakukan check-in/check-out saat pelaksanaan tugas lembur.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleLemburSubmit}>
            {feedbackMsg && (
              <div
                className={`p-4 rounded-xl text-sm font-bold flex items-center gap-3 ${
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

            {/* Selector Penugasan Bawahan untuk Koordinator & Supervisor */}
            {canAssignSubordinates && (
              <fieldset className="fieldset bg-slate-50/80 border border-slate-200 rounded-2xl p-4">
                <legend className="fieldset-legend text-xs font-bold text-slate-700 px-1 flex items-center gap-1.5">
                  <Users size={14} className="text-[#0173b6]" />
                  <span>Ajukan / Tugaskan Lembur Untuk</span>
                </legend>
                <Select<SelectOption, false>
                  instanceId="lembur-target-select"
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
                  onChange={(opt) => setTargetKaryawanId(opt?.value || selfKaryawanId)}
                  styles={selectStyles}
                  isSearchable
                />
              </fieldset>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Calendar size={13} className="text-primary" />
                <span>Tanggal Lembur</span>
              </label>
              <input
                type="date"
                required
                value={lemburForm.tanggal_lembur}
                onChange={(e) =>
                  setLemburForm({ ...lemburForm, tanggal_lembur: e.target.value })
                }
                className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-mono tabular-nums"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700">Jam Mulai</label>
                <input
                  type="time"
                  required
                  value={lemburForm.jam_mulai}
                  onChange={(e) => setLemburForm({ ...lemburForm, jam_mulai: e.target.value })}
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-mono tabular-nums"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700">Jam Selesai</label>
                <input
                  type="time"
                  required
                  value={lemburForm.jam_selesai}
                  onChange={(e) => setLemburForm({ ...lemburForm, jam_selesai: e.target.value })}
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50/80 border border-slate-200/90 rounded-xl font-bold text-slate-800 text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-mono tabular-nums"
                />
              </div>
            </div>

            {estimatedHours !== null && (
              <div className="flex items-center justify-between gap-3 bg-blue-50/70 p-3.5 rounded-xl border border-blue-100 text-xs">
                <div className="flex items-center gap-2 text-primary font-bold">
                  <Clock size={16} />
                  <span>
                    Estimasi Durasi Lembur{estimatedHours.isCrossDay ? " (Lintas Hari)" : ""}:
                  </span>
                </div>
                <span className="font-mono font-bold text-primary text-sm tabular-nums">
                  {estimatedHours.hours} Jam
                </span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">
                Uraian Kegiatan / Tugas Lembur
              </label>
              <textarea
                rows={4}
                required
                value={lemburForm.kegiatan}
                onChange={(e) => setLemburForm({ ...lemburForm, kegiatan: e.target.value })}
                placeholder="Contoh: Rekonsiliasi rekap laporan BPJS / Backup shift operasional..."
                className="w-full px-4 py-3 bg-slate-50/80 border border-slate-200/90 rounded-xl font-medium text-slate-700 text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn w-full min-h-[48px] bg-primary hover:bg-primary-dark disabled:bg-slate-300 text-white rounded-xl font-bold text-sm shadow-xs border-0 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Mengirim Data...</span>
                </>
              ) : (
                <>
                  <Send size={18} />
                  <span>
                    {isAssigningSubordinate
                      ? "Tugaskan Lembur Bawahan"
                      : "Kirim Pengajuan Lembur"}
                  </span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Ringkasan Jam & Riwayat + Absensi Lembur */}
      <div className="gsap-lembur-side lg:col-span-5 space-y-6">
        <div className="rounded-2xl p-6 text-white shadow-xs relative overflow-hidden bg-primary-dark border border-slate-700/50">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-white/10 rounded-xl text-blue-200">
              <Clock size={16} />
            </div>
            <h3 className="text-xs font-bold text-blue-100 uppercase tracking-wider">
              Total Lembur Disetujui (Bulan Ini)
            </h3>
          </div>

          <div className="flex items-baseline gap-2">
            {isLoading ? (
              <div className="h-12 w-20 bg-white/10 rounded animate-pulse" />
            ) : (
              <span className="text-5xl font-bold font-mono leading-none tracking-tight tabular-nums text-white">
                {totalJamDisetujui < 10 ? `0${totalJamDisetujui}` : totalJamDisetujui}
              </span>
            )}
            <span className="text-sm font-bold text-blue-200 uppercase tracking-wider">
              Jam Kerja
            </span>
          </div>

          <p className="text-xs text-blue-100/90 mt-4 font-medium leading-relaxed">
            Akumulasi jam lembur yang telah diverifikasi HC pada bulan berjalan.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 p-6 space-y-4">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <History size={14} className="text-primary" />
            <span>Daftar &amp; Absensi Lembur</span>
          </h3>

          <div className="space-y-3.5 max-h-[540px] overflow-y-auto pr-1">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 bg-slate-50 rounded-xl animate-pulse" />
              ))
            ) : lemburHistory.length === 0 ? (
              <div className="text-center py-10 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                <Clock size={28} className="text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-400">Belum ada riwayat lembur</p>
              </div>
            ) : (
              lemburHistory.map((item) => {
                const isOwnTask = item.karyawan_id === selfKaryawanId;
                const stageLabel =
                  item.status === "Disetujui"
                    ? "Disetujui"
                    : item.status === "Ditolak"
                    ? "Ditolak"
                    : item.approval_stage || "Pending";

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-200/80 hover:border-primary/40 transition-all bg-white space-y-2.5"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="text-xs font-bold text-slate-900 font-mono tabular-nums">
                          {new Date(item.tanggal_lembur).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {item.tipe_lembur || "Pengajuan"}
                          </span>
                          {!isOwnTask && item.nama_karyawan && (
                            <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0173b6] border border-sky-200 text-[10px] font-bold">
                              Untuk: {item.nama_karyawan}
                            </span>
                          )}
                          {isOwnTask && item.nama_assigner && (
                            <span className="px-2 py-0.5 rounded bg-sky-50 text-[#0173b6] border border-sky-200 text-[10px] font-bold">
                              Dari: {item.nama_assigner}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${
                          item.status === "Disetujui"
                            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                            : item.status === "Ditolak"
                            ? "bg-rose-100 text-rose-800 border-rose-200"
                            : "bg-amber-100 text-amber-800 border-amber-200"
                        }`}
                      >
                        {stageLabel}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-primary flex items-center gap-1.5 tabular-nums font-mono">
                      <Clock size={12} />
                      <span>
                        Rencana: {formatTime(item.jam_mulai)} – {formatTime(item.jam_selesai)} WIB
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      &quot;{item.kegiatan}&quot;
                    </p>

                    {/* Status & Tombol Absensi Khusus Lembur */}
                    {isOwnTask && item.status !== "Ditolak" && (
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        {item.checkin_at && item.checkout_at ? (
                          <span className="text-[11px] font-bold text-emerald-700 font-mono tabular-nums inline-flex items-center gap-1">
                            <CheckCircle2 size={13} />
                            Absen: {formatTime(item.checkin_at)} – {formatTime(item.checkout_at)} WIB
                          </span>
                        ) : item.checkin_at ? (
                          <>
                            <span className="text-[11px] font-bold text-[#0173b6] font-mono tabular-nums">
                              Masuk: {formatTime(item.checkin_at)} WIB
                            </span>
                            <button
                              type="button"
                              onClick={() => openAbsenModal(item, "checkout")}
                              className="btn btn-sm min-h-[38px] bg-emerald-600 hover:bg-emerald-700 text-white border-0 rounded-xl text-xs font-bold gap-1.5 active:scale-[0.98]"
                            >
                              <LogOut size={13} />
                              <span>Check-Out Lembur</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="text-[11px] font-semibold text-amber-700">
                              Belum absen lembur
                            </span>
                            <button
                              type="button"
                              onClick={() => openAbsenModal(item, "checkin")}
                              className="btn btn-sm min-h-[38px] bg-[#0173b6] hover:bg-[#05445e] text-white border-0 rounded-xl text-xs font-bold gap-1.5 active:scale-[0.98]"
                            >
                              <LogIn size={13} />
                              <span>Check-In Lembur</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Absensi Khusus Lembur (GPS Geofence + Selfie) */}
      {absenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-[#0173b6]">
                  <Camera size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    {absenModal.type === "checkin" ? "Check-In Lembur" : "Check-Out Lembur"}
                  </h4>
                  <p className="text-[11px] font-mono tabular-nums text-slate-500">
                    {absenModal.item.tanggal_lembur} •{" "}
                    {formatTime(absenModal.item.jam_mulai)}–{formatTime(absenModal.item.jam_selesai)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeAbsenModal}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Status GPS */}
              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  gpsState.error || (gpsState.distanceMeters !== null && !isWithinGeofence)
                    ? "bg-rose-50 border-rose-200 text-rose-700"
                    : isWithinGeofence
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin size={15} className="shrink-0" />
                  <span className="font-bold truncate">
                    {gpsState.loading
                      ? "Mendeteksi lokasi GPS..."
                      : gpsState.error
                      ? gpsState.error
                      : gpsState.distanceMeters !== null
                      ? isWithinGeofence
                        ? `Dalam radius ${ABSENSI_GEOFENCE.name} (${formatDistance(
                            gpsState.distanceMeters
                          )})`
                        : `Di luar radius (${formatDistance(gpsState.distanceMeters)})`
                      : "Lokasi belum terdeteksi"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={refreshGps}
                  className="p-1.5 rounded-lg bg-white/80 hover:bg-white border border-current/20 shrink-0"
                  title="Perbarui Lokasi GPS"
                >
                  <RefreshCw size={13} className={gpsState.loading ? "animate-spin" : ""} />
                </button>
              </div>

              {/* Preview Kamera / Foto Selfie */}
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-4/3 relative flex items-center justify-center">
                {cameraError ? (
                  <p className="text-rose-300 text-center px-4 font-semibold">{cameraError}</p>
                ) : capturedPhoto ? (
                  <img
                    src={capturedPhoto.previewUrl}
                    alt="Selfie Lembur"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {!capturedPhoto ? (
                  <button
                    type="button"
                    disabled={Boolean(cameraError)}
                    onClick={handleCaptureSelfie}
                    className="btn flex-1 min-h-[44px] bg-slate-800 hover:bg-slate-900 text-white border-0 rounded-xl text-xs font-bold gap-2"
                  >
                    <Camera size={15} />
                    <span>Ambil Foto Selfie</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(capturedPhoto.previewUrl);
                        setCapturedPhoto(null);
                        startCamera();
                      }}
                      className="btn min-h-[44px] btn-outline border-slate-200 rounded-xl text-xs font-bold"
                    >
                      Ulangi
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingAbsen || !isWithinGeofence}
                      onClick={handleSubmitAbsenLembur}
                      className="btn flex-1 min-h-[44px] bg-[#0173b6] hover:bg-[#05445e] disabled:bg-slate-300 text-white border-0 rounded-xl text-xs font-bold gap-2"
                    >
                      {isSubmittingAbsen ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          <span>Menyimpan...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={15} />
                          <span>
                            Kirim{" "}
                            {absenModal.type === "checkin" ? "Check-In" : "Check-Out"}
                          </span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
