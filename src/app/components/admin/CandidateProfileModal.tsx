"use client";

import React, { useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileBadge2,
  FileText,
  GraduationCap,
  Heart,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  Paperclip,
  Phone,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { getSafeImageUrl } from "@/app/utils/imageUrl";

interface CandidateProfileModalProps {
  readonly isOpen: boolean;
  readonly isLoading: boolean;
  readonly candidateDetail: any;
  readonly onClose: () => void;
}

type ProfileTab = "identity" | "family" | "history" | "documents";

const DOCUMENT_LABELS: Record<string, string> = {
  pas_foto_url: "Pas Foto",
  cv_url: "CV / Daftar Riwayat Hidup",
  surat_lamaran_url: "Surat Lamaran Kerja",
  scan_ktp_url: "Scan KTP",
  ijazah_url: "Ijazah Terakhir",
  transkrip_url: "Transkrip Nilai",
  kartu_keluarga_url: "Kartu Keluarga",
  str_url: "Surat Tanda Registrasi (STR)",
  paklaring_url: "Paklaring / Surat Pengalaman Kerja",
  btcls_url: "Sertifikat BTCLS",
  hiperkes_url: "Sertifikat Hiperkes",
  acls_url: "Sertifikat ACLS",
  atls_url: "Sertifikat ATLS",
};

function formatDateId(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function calculateAge(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const dob = new Date(dateStr);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export default function CandidateProfileModal({
  isOpen,
  isLoading,
  candidateDetail,
  onClose,
}: CandidateProfileModalProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("identity");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab("identity");
      setCopiedField(null);
    }
  }, [isOpen, candidateDetail?.id]);

  if (!isOpen) return null;

  const handleCopy = (field: string, value?: string | null) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  };

  const age = calculateAge(candidateDetail?.tanggal_lahir);
  const waDigits = String(candidateDetail?.no_whatsapp || "").replace(/[^0-9]/g, "");

  const uploadedDocs = candidateDetail?.documents
    ? Object.entries(candidateDetail.documents).filter(
        ([k, v]) => Boolean(v) && !k.includes("id") && !k.includes("candidate")
      )
    : [];
  const otherDocs: Array<{ id?: string; nama_dokumen?: string; file_url?: string }> =
    Array.isArray(candidateDetail?.otherDocuments) ? candidateDetail.otherDocuments : [];
  const totalDocsCount = uploadedDocs.length + otherDocs.length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-900/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-6xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        {/* Top Navy Header */}
        <div className="px-6 py-4 bg-[#05445e] text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <IdCard size={18} className="text-sky-200" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white leading-snug">
                Berkas Profil Lengkap Pelamar
              </h2>
              <p className="text-xs text-blue-100/80 font-medium">
                Identitas kependudukan, kontak, keluarga, riwayat pendidikan, dan dokumen lamaran
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            title="Tutup Profil"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 bg-[#f8fafc]">
          {isLoading ? (
            <div className="p-20 text-center">
              <Loader2 className="animate-spin text-[#0173b6] mx-auto mb-3" size={34} />
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Memuat Berkas Profil Kandidat...
              </p>
            </div>
          ) : candidateDetail ? (
            <div className="p-5 sm:p-6 space-y-5">
              {/* Hero Ringkasan Kandidat */}
              <div className="bg-gradient-to-br from-[#05445e] via-[#065272] to-[#0173b6] rounded-2xl p-5 sm:p-6 text-white shadow-sm">
                <div className="flex flex-col md:flex-row items-center md:items-start gap-5">
                  {/* Avatar dengan bingkai tebal khas Alice */}
                  <div className="w-24 h-24 rounded-2xl border-[5px] border-white/90 shadow-xl bg-white overflow-hidden relative shrink-0 flex items-center justify-center">
                    {candidateDetail.documents?.pas_foto_url ? (() => {
                      const safePhotoUrl = getSafeImageUrl(
                        candidateDetail.documents.pas_foto_url,
                        "/img/potrait/man.jpg"
                      );
                      return (
                        <a
                          href={safePhotoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block w-full h-full relative group"
                          title="Klik untuk membuka pas foto ukuran penuh"
                        >
                          <img
                            src={safePhotoUrl}
                            alt={`Foto ${candidateDetail.nama}`}
                            onError={(e) => {
                              const img = e.currentTarget as HTMLImageElement;
                              if (!img.src.endsWith("/img/potrait/man.jpg")) {
                                img.src = "/img/potrait/man.jpg";
                              }
                            }}
                            className="w-full h-full object-cover"
                          />
                        </a>
                      );
                    })() : (
                      <User size={40} className="text-slate-300" />
                    )}
                  </div>

                  {/* Identitas Utama & Kredensial */}
                  <div className="flex-1 min-w-0 text-center md:text-left space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1">
                          <span className="badge badge-sm bg-white/15 border-white/20 text-white font-semibold">
                            {candidateDetail.application?.jobTitle || "Pelamar"}
                          </span>
                          <span className="badge badge-sm bg-emerald-400/20 border-emerald-300/30 text-emerald-100 font-semibold">
                            {candidateDetail.application?.status || "SUBMITTED"}
                          </span>
                          {(candidateDetail.application?.sumberInfoLoker ||
                            candidateDetail.sumber_info_loker) && (
                            <span className="badge badge-sm bg-sky-300/20 border-sky-200/30 text-sky-100 font-semibold">
                              Sumber:{" "}
                              {candidateDetail.application?.sumberInfoLoker ||
                                candidateDetail.sumber_info_loker}
                            </span>
                          )}
                        </div>
                        <h3 className="text-2xl font-extrabold tracking-tight text-white">
                          {candidateDetail.nama}
                        </h3>
                      </div>

                      <div className="text-xs text-blue-100/90 font-medium">
                        <span className="block text-[10px] uppercase tracking-wider text-blue-200">
                          Tanggal Melamar
                        </span>
                        <span className="font-mono tabular-nums font-bold text-white">
                          {formatDateId(candidateDetail.application?.appliedAt || candidateDetail.created_at)}
                        </span>
                      </div>
                    </div>

                    {/* Strip Kredensial Penting (NIK, WA, Email, STR) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                      {/* NIK */}
                      <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 text-left">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block">
                            NIK (No. KTP)
                          </span>
                          <span className="font-mono tabular-nums text-xs font-bold text-white truncate block">
                            {candidateDetail.no_ktp || "-"}
                          </span>
                        </div>
                        {candidateDetail.no_ktp && (
                          <button
                            type="button"
                            onClick={() => handleCopy("nik", candidateDetail.no_ktp)}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0 cursor-pointer"
                            title="Salin NIK"
                          >
                            {copiedField === "nik" ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        )}
                      </div>

                      {/* WhatsApp */}
                      <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 text-left">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block">
                            No. WhatsApp / HP
                          </span>
                          {waDigits ? (
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noreferrer"
                              className="font-mono tabular-nums text-xs font-bold text-emerald-200 hover:underline truncate block"
                            >
                              {candidateDetail.no_whatsapp}
                            </a>
                          ) : (
                            <span className="font-mono tabular-nums text-xs font-bold text-white">
                              -
                            </span>
                          )}
                        </div>
                        {candidateDetail.no_whatsapp && (
                          <button
                            type="button"
                            onClick={() => handleCopy("wa", candidateDetail.no_whatsapp)}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0 cursor-pointer"
                            title="Salin No. WhatsApp"
                          >
                            {copiedField === "wa" ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        )}
                      </div>

                      {/* Email */}
                      <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 text-left">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block">
                            Email
                          </span>
                          <a
                            href={`mailto:${candidateDetail.email}`}
                            className="text-xs font-bold text-white hover:underline truncate block"
                            title={candidateDetail.email}
                          >
                            {candidateDetail.email || "-"}
                          </a>
                        </div>
                        {candidateDetail.email && (
                          <button
                            type="button"
                            onClick={() => handleCopy("email", candidateDetail.email)}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0 cursor-pointer"
                            title="Salin Email"
                          >
                            {copiedField === "email" ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        )}
                      </div>

                      {/* No. STR atau Usia */}
                      <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 text-left">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block">
                            {candidateDetail.no_str ? "No. STR (Nakes)" : "Usia / Status"}
                          </span>
                          <span className="font-mono tabular-nums text-xs font-bold text-white truncate block">
                            {candidateDetail.no_str
                              ? candidateDetail.no_str
                              : `${age !== null ? `${age} Thn` : "-"} • ${
                                  candidateDetail.status_pernikahan || "-"
                                }`}
                          </span>
                        </div>
                        {candidateDetail.no_str && (
                          <button
                            type="button"
                            onClick={() => handleCopy("str", candidateDetail.no_str)}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0 cursor-pointer"
                            title="Salin No. STR"
                          >
                            {copiedField === "str" ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* DaisyUI Tabs Navigation */}
              <div
                role="tablist"
                className="tabs tabs-box bg-white border border-slate-200/80 p-1.5 rounded-2xl shadow-2xs flex flex-wrap gap-1"
              >
                <button
                  type="button"
                  role="tab"
                  onClick={() => setActiveTab("identity")}
                  className={`tab rounded-xl text-xs font-bold uppercase tracking-wider gap-2 min-h-[40px] flex-1 transition-all ${
                    activeTab === "identity"
                      ? "tab-active bg-[#0173b6] text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <User size={14} />
                  <span>Identitas Diri</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  onClick={() => setActiveTab("family")}
                  className={`tab rounded-xl text-xs font-bold uppercase tracking-wider gap-2 min-h-[40px] flex-1 transition-all ${
                    activeTab === "family"
                      ? "tab-active bg-[#0173b6] text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Users size={14} />
                  <span>Keluarga</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  onClick={() => setActiveTab("history")}
                  className={`tab rounded-xl text-xs font-bold uppercase tracking-wider gap-2 min-h-[40px] flex-1 transition-all ${
                    activeTab === "history"
                      ? "tab-active bg-[#0173b6] text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <GraduationCap size={14} />
                  <span>Pendidikan &amp; Pengalaman</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  onClick={() => setActiveTab("documents")}
                  className={`tab rounded-xl text-xs font-bold uppercase tracking-wider gap-2 min-h-[40px] flex-1 transition-all ${
                    activeTab === "documents"
                      ? "tab-active bg-[#0173b6] text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Paperclip size={14} />
                  <span>Dokumen ({totalDocsCount})</span>
                </button>
              </div>

              {/* TAB 1: IDENTITAS DIRI */}
              {activeTab === "identity" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                    <div className="card-body p-5 space-y-4">
                      <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
                        <IdCard size={15} className="text-[#0173b6]" />
                        <span>Data Kependudukan &amp; Pribadi</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Nama Lengkap
                          </span>
                          <p className="font-bold text-slate-900 mt-0.5">
                            {candidateDetail.nama || "-"}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            NIK (No. KTP)
                          </span>
                          <p className="font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                            {candidateDetail.no_ktp || "-"}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Tempat, Tanggal Lahir
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5">
                            {candidateDetail.tempat_lahir || "-"},{" "}
                            <span className="font-mono tabular-nums">
                              {formatDateId(candidateDetail.tanggal_lahir)}
                            </span>
                            {age !== null && (
                              <span className="ml-1.5 text-[#0173b6] font-mono tabular-nums">
                                ({age} thn)
                              </span>
                            )}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Status Pernikahan
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5 inline-flex items-center gap-1.5">
                            <Heart size={12} className="text-rose-500" />
                            {candidateDetail.status_pernikahan || "-"}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Agama
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5">
                            {candidateDetail.agama || "-"}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Suku Bangsa
                          </span>
                          <p className="font-semibold text-slate-800 mt-0.5">
                            {candidateDetail.suku_bangsa || "-"}
                          </p>
                        </div>
                        {candidateDetail.no_str && (
                          <div className="sm:col-span-2 p-3 rounded-xl bg-sky-50/70 border border-sky-200/80 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#0173b6] block">
                                Nomor STR (Tenaga Kesehatan)
                              </span>
                              <p className="font-mono tabular-nums font-extrabold text-[#05445e] text-sm mt-0.5">
                                {candidateDetail.no_str}
                              </p>
                            </div>
                            <ShieldCheck size={20} className="text-[#0173b6]" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                    <div className="card-body p-5 space-y-4">
                      <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
                        <MapPin size={15} className="text-emerald-600" />
                        <span>Kontak, Domisili &amp; Pendaftaran</span>
                      </h4>
                      <div className="space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Alamat Email
                            </span>
                            <p className="font-semibold text-slate-800 mt-0.5 break-all">
                              {candidateDetail.email || "-"}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              No. WhatsApp / Telepon
                            </span>
                            <p className="font-mono tabular-nums font-bold text-emerald-700 mt-0.5">
                              {candidateDetail.no_whatsapp || "-"}
                            </p>
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Alamat Domisili Lengkap
                          </span>
                          <div className="mt-1 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-700 leading-relaxed font-medium">
                            {candidateDetail.alamat || "-"}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Sumber Informasi Loker
                            </span>
                            <p className="font-semibold text-slate-800 mt-0.5">
                              {candidateDetail.application?.sumberInfoLoker ||
                                candidateDetail.sumber_info_loker ||
                                "-"}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Posisi Dilamar
                            </span>
                            <p className="font-semibold text-[#0173b6] mt-0.5">
                              {candidateDetail.application?.jobTitle || "-"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: KELUARGA */}
              {activeTab === "family" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Orang Tua */}
                    <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                      <div className="card-body p-5 space-y-3">
                        <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
                          <Users size={15} className="text-[#0173b6]" />
                          <span>Data Orang Tua</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70 space-y-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0173b6]">
                              Ayah
                            </span>
                            <p className="font-bold text-slate-900">
                              {candidateDetail.parents?.nama_ayah || "-"}
                            </p>
                            <p className="text-slate-600">
                              Pekerjaan: {candidateDetail.parents?.pekerjaan_ayah || "-"}
                            </p>
                            <p className="font-mono tabular-nums text-slate-500">
                              HP: {candidateDetail.parents?.nohp_ayah || "-"}
                            </p>
                          </div>
                          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70 space-y-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                              Ibu
                            </span>
                            <p className="font-bold text-slate-900">
                              {candidateDetail.parents?.nama_ibu || "-"}
                            </p>
                            <p className="text-slate-600">
                              Pekerjaan: {candidateDetail.parents?.pekerjaan_ibu || "-"}
                            </p>
                            <p className="font-mono tabular-nums text-slate-500">
                              HP: {candidateDetail.parents?.nohp_ibu || "-"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Pasangan */}
                    <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                      <div className="card-body p-5 space-y-3">
                        <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
                          <Heart size={15} className="text-rose-500" />
                          <span>Data Pasangan (Suami / Istri)</span>
                        </h4>
                        {candidateDetail.spouse ? (
                          <div className="p-4 rounded-xl bg-slate-50/90 border border-slate-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Nama Pasangan
                              </span>
                              <p className="font-bold text-slate-900 mt-0.5">
                                {candidateDetail.spouse.nama || "-"}
                              </p>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                No. HP
                              </span>
                              <p className="font-mono tabular-nums font-semibold text-slate-800 mt-0.5">
                                {candidateDetail.spouse.no_hp || "-"}
                              </p>
                            </div>
                            <div className="sm:col-span-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Tempat, Tanggal Lahir
                              </span>
                              <p className="font-semibold text-slate-700 mt-0.5">
                                {candidateDetail.spouse.tempat_lahir || "-"},{" "}
                                <span className="font-mono tabular-nums">
                                  {formatDateId(candidateDetail.spouse.tanggal_lahir)}
                                </span>
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-400 italic">
                            Tidak ada data pasangan (status{" "}
                            {candidateDetail.status_pernikahan || "Belum Menikah"}).
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Saudara Kandung */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2">
                        <Users size={15} className="text-purple-600" />
                        <span>Saudara Kandung</span>
                      </h4>
                      <span className="badge badge-sm bg-slate-100 text-slate-700 font-mono tabular-nums">
                        {candidateDetail.siblings?.length || 0} Orang
                      </span>
                    </div>
                    {candidateDetail.siblings?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#05445e] text-white uppercase text-[11px] font-semibold">
                            <tr>
                              <th className="px-5 py-3">Nama</th>
                              <th className="px-5 py-3">Hubungan</th>
                              <th className="px-5 py-3">Jenis Kelamin</th>
                              <th className="px-5 py-3">Umur</th>
                              <th className="px-5 py-3">Pekerjaan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {candidateDetail.siblings.map((sib: any, idx: number) => (
                              <tr key={sib.id || idx} className="hover:bg-slate-50/80">
                                <td className="px-5 py-3 font-bold text-slate-800">{sib.nama || "-"}</td>
                                <td className="px-5 py-3 text-slate-600">{sib.hubungan || "-"}</td>
                                <td className="px-5 py-3 text-slate-600">{sib.gender || "-"}</td>
                                <td className="px-5 py-3 font-mono tabular-nums text-slate-700">
                                  {sib.umur ? `${sib.umur} Thn` : "-"}
                                </td>
                                <td className="px-5 py-3 text-slate-600">{sib.pekerjaan || "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="p-6 text-center text-xs text-slate-400 italic">
                        Tidak ada data saudara kandung.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: PENDIDIKAN & PENGALAMAN */}
              {activeTab === "history" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Pendidikan Formal */}
                    <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                      <div className="card-body p-5 space-y-3">
                        <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
                          <GraduationCap size={16} className="text-emerald-600" />
                          <span>Pendidikan Formal</span>
                        </h4>
                        <div className="space-y-3">
                          {candidateDetail.education?.formal?.length > 0 ? (
                            candidateDetail.education.formal.map((edu: any, i: number) => (
                              <div
                                key={edu.id || i}
                                className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/70 space-y-1.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    {edu.tingkat && (
                                      <span className="badge badge-xs bg-emerald-100 text-emerald-800 border-emerald-200 font-bold mr-1.5">
                                        {edu.tingkat}
                                      </span>
                                    )}
                                    <span className="font-bold text-slate-900 text-xs">
                                      {edu.nama_sekolah}
                                    </span>
                                  </div>
                                  {edu.ipk && (
                                    <span className="font-mono tabular-nums text-[11px] font-extrabold px-2 py-0.5 rounded bg-white border border-slate-200 text-[#0173b6] shrink-0">
                                      IPK {edu.ipk}
                                    </span>
                                  )}
                                </div>
                                {edu.jurusan && (
                                  <p className="text-xs font-semibold text-slate-700">
                                    Jurusan: {edu.jurusan}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 font-mono tabular-nums">
                                  <span>
                                    Tahun: {edu.tahun_masuk || "-"} – {edu.tahun_lulus || "-"}
                                  </span>
                                  {edu.nomor_ijazah && (
                                    <span>No. Ijazah: {edu.nomor_ijazah}</span>
                                  )}
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs italic text-slate-400 py-4 text-center">
                              Belum ada data pendidikan formal.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Pendidikan Non-Formal / Pelatihan */}
                    <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                      <div className="card-body p-5 space-y-3">
                        <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
                          <FileBadge2 size={16} className="text-[#0173b6]" />
                          <span>Pelatihan &amp; Kursus (Non-Formal)</span>
                        </h4>
                        <div className="space-y-3">
                          {candidateDetail.education?.nonFormal?.length > 0 ? (
                            candidateDetail.education.nonFormal.map((nf: any, i: number) => (
                              <div
                                key={nf.id || i}
                                className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/70 space-y-1"
                              >
                                <p className="font-bold text-slate-900 text-xs">
                                  {nf.jenis_kursus || "Pelatihan"}
                                </p>
                                <p className="text-xs font-semibold text-[#0173b6]">
                                  {nf.nama_lembaga || "-"}
                                </p>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 font-mono tabular-nums">
                                  <span>
                                    Tahun: {nf.tahun_masuk || "-"} – {nf.tahun_selesai || "-"}
                                  </span>
                                  {nf.nomor_sertifikat && (
                                    <span>No. Sertifikat: {nf.nomor_sertifikat}</span>
                                  )}
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs italic text-slate-400 py-4 text-center">
                              Belum ada data pelatihan / pendidikan non-formal.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Pengalaman Kerja */}
                  <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                    <div className="card-body p-5 space-y-3">
                      <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
                        <Briefcase size={15} className="text-[#0173b6]" />
                        <span>Riwayat Pengalaman Kerja</span>
                      </h4>
                      {candidateDetail.experience?.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {candidateDetail.experience.map((exp: any, i: number) => (
                            <div
                              key={exp.id || i}
                              className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/70 space-y-1.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-bold text-slate-900 text-xs">
                                  {exp.jabatan_terakhir || "-"}
                                </p>
                                <span className="font-mono tabular-nums text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                                  {exp.tahun_mulai || "-"} – {exp.tahun_selesai || "-"}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-[#0173b6] flex items-center gap-1.5">
                                <Building2 size={12} />
                                {exp.nama_instansi || "-"}
                                {exp.lokasi ? ` • ${exp.lokasi}` : ""}
                              </p>
                              {(exp.lama_kerja || exp.alasan_berhenti) && (
                                <p className="text-[11px] text-slate-500">
                                  {exp.lama_kerja ? `Masa kerja: ${exp.lama_kerja}` : ""}
                                  {exp.lama_kerja && exp.alasan_berhenti ? " • " : ""}
                                  {exp.alasan_berhenti ? `Alasan keluar: ${exp.alasan_berhenti}` : ""}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs italic text-slate-400 py-4 text-center">
                          Belum ada riwayat pengalaman kerja (Fresh Graduate).
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: DOKUMEN & BERKAS */}
              {activeTab === "documents" && (
                <div className="space-y-5">
                  <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                    <div className="card-body p-5 space-y-4">
                      <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                        <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2">
                          <FileText size={15} className="text-amber-600" />
                          <span>Dokumen Persyaratan &amp; Sertifikat</span>
                        </h4>
                        <span className="badge badge-sm bg-blue-50 text-[#0173b6] border-blue-200 font-mono tabular-nums font-bold">
                          {uploadedDocs.length} Berkas
                        </span>
                      </div>

                      {uploadedDocs.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {uploadedDocs.map(([key, url]) => {
                            const label =
                              DOCUMENT_LABELS[key] ||
                              key.replace("_url", "").replace(/_/g, " ").toUpperCase();
                            const safeDocUrl = getSafeImageUrl(url as string, "#");
                            return (
                              <a
                                key={key}
                                href={safeDocUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="p-3.5 bg-slate-50 hover:bg-[#0173b6] text-slate-800 hover:text-white border border-slate-200/80 rounded-xl flex items-center justify-between gap-3 transition-all group min-h-[48px]"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-lg bg-white group-hover:bg-white/20 text-[#0173b6] group-hover:text-white flex items-center justify-center shrink-0 border border-slate-200/70 group-hover:border-transparent">
                                    <Download size={14} />
                                  </div>
                                  <span className="text-xs font-bold truncate">{label}</span>
                                </div>
                                <ExternalLink
                                  size={14}
                                  className="shrink-0 text-slate-400 group-hover:text-white"
                                />
                              </a>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs italic text-slate-400 py-6 text-center">
                          Belum ada dokumen persyaratan yang diunggah.
                        </p>
                      )}
                    </div>
                  </div>

                  {otherDocs.length > 0 && (
                    <div className="card bg-white border border-slate-200/80 rounded-2xl shadow-2xs">
                      <div className="card-body p-5 space-y-3">
                        <h4 className="text-xs font-extrabold text-[#05445e] uppercase tracking-wider flex items-center gap-2 pb-2.5 border-b border-slate-100">
                          <Paperclip size={15} className="text-purple-600" />
                          <span>Dokumen Pendukung Lainnya ({otherDocs.length})</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {otherDocs.map((doc, idx) => {
                            const safeOtherUrl = getSafeImageUrl(doc.file_url, "#");
                            return (
                            <a
                              key={doc.id || idx}
                              href={safeOtherUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-3.5 bg-slate-50 hover:bg-[#0173b6] text-slate-800 hover:text-white border border-slate-200/80 rounded-xl flex items-center justify-between gap-3 transition-all group min-h-[48px]"
                            >
                              <span className="text-xs font-bold truncate">
                                {doc.nama_dokumen || `Dokumen Tambahan ${idx + 1}`}
                              </span>
                              <ExternalLink
                                size={14}
                                className="shrink-0 text-slate-400 group-hover:text-white"
                              />
                            </a>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
            Gunakan tombol salin di bagian atas untuk menyalin NIK, No. WhatsApp, atau Email dengan cepat.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-6 py-2.5 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Tutup Profil
          </button>
        </div>
      </div>
    </div>
  );
}
