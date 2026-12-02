"use client";

import React, { useEffect, useState, useMemo } from "react";
import QRCode from "qrcode";
import {
  QrCode,
  Download,
  Copy,
  Check,
  ExternalLink,
  X,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { showSuccessToast, showErrorToast } from "@/app/components/admin/Alert";

export interface JobQrTarget {
  readonly id: string;
  readonly title: string;
  readonly category?: string | null;
  readonly unit?: string | null;
  readonly status?: string | null;
}

interface JobQrModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly job: JobQrTarget | null;
}

function sanitizeFilename(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

export default function JobQrModal({ isOpen, onClose, job }: JobQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const publicUrl = useMemo(() => {
    if (!job || typeof window === "undefined") return "";
    return `${window.location.origin}/karir/${job.id}`;
  }, [job]);

  useEffect(() => {
    if (!isOpen || !publicUrl) return;
    let isCancelled = false;

    const generateQr = async () => {
      setIsGenerating(true);
      try {
        const dataUrl = await QRCode.toDataURL(publicUrl, {
          width: 800,
          margin: 2,
          errorCorrectionLevel: "H",
          color: {
            dark: "#05445e",
            light: "#ffffff",
          },
        });
        if (!isCancelled) {
          setQrDataUrl(dataUrl);
        }
      } catch (err) {
        console.error("Gagal membuat QR Code:", err);
        if (!isCancelled) {
          showErrorToast("Gagal menghasilkan QR Code lowongan.");
        }
      } finally {
        if (!isCancelled) {
          setIsGenerating(false);
        }
      }
    };

    generateQr();
    return () => {
      isCancelled = true;
    };
  }, [isOpen, publicUrl]);

  if (!isOpen || !job) return null;

  const handleCopyLink = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setIsCopied(true);
      showSuccessToast("Link lowongan berhasil disalin.");
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      showErrorToast("Gagal menyalin link ke clipboard.");
    }
  };

  const handleDownloadPlainQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `qr-lowongan-${sanitizeFilename(job.title || job.id)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showSuccessToast("QR Code PNG berhasil diunduh.");
  };

  const handleDownloadPosterCard = async () => {
    if (!qrDataUrl) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 1120;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Background
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Header Navy Hospital
      ctx.fillStyle = "#05445e";
      ctx.fillRect(0, 0, canvas.width, 210);

      // Accent stripe
      ctx.fillStyle = "#0173b6";
      ctx.fillRect(0, 200, canvas.width, 10);

      // Brand header text
      ctx.fillStyle = "#93c5fd";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("RSU AVISENA CIMAHI • REKRUTMEN RESMI", canvas.width / 2, 72);

      // Job Title
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px sans-serif";
      const titleLines = wrapCanvasText(ctx, job.title, 780).slice(0, 2);
      const titleStartY = titleLines.length > 1 ? 124 : 142;
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, canvas.width / 2, titleStartY + idx * 48);
      });

      // White QR card container
      const cardX = 110;
      const cardY = 260;
      const cardW = 680;
      const cardH = 680;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 32);
      ctx.fill();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Draw QR image inside card
      const qrImg = new window.Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("Gagal memuat gambar QR"));
        qrImg.src = qrDataUrl;
      });
      ctx.drawImage(qrImg, 170, 300, 560, 560);

      // Unit / category text below QR inside card
      const subLabel = [job.category, job.unit].filter(Boolean).join(" • ");
      if (subLabel) {
        ctx.fillStyle = "#0173b6";
        ctx.font = "bold 24px sans-serif";
        ctx.fillText(subLabel, canvas.width / 2, 902);
      }

      // Scan instruction footer
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText("Scan QR Code untuk melamar posisi ini", canvas.width / 2, 1005);

      ctx.fillStyle = "#64748b";
      ctx.font = "20px monospace";
      const shortUrl = publicUrl.length > 58 ? `${publicUrl.slice(0, 55)}...` : publicUrl;
      ctx.fillText(shortUrl, canvas.width / 2, 1052);

      const posterUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = posterUrl;
      link.download = `poster-qr-${sanitizeFilename(job.title || job.id)}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showSuccessToast("Poster QR Lowongan siap sebar berhasil diunduh.");
    } catch (err) {
      console.error("Gagal membuat poster QR:", err);
      showErrorToast("Gagal membuat gambar poster QR.");
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
        {/* Header Navy */}
        <div className="px-6 py-4 bg-primary-dark text-white flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
              <QrCode size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-white">
                QR Code Sebaran Lowongan
              </h2>
              <p className="text-[11px] text-blue-100/80 font-medium truncate max-w-[260px]">
                {job.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Tutup Modal QR"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {job.status && job.status !== "Published" && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
              Status lowongan saat ini <strong>{job.status}</strong>. Pastikan status diubah menjadi{" "}
              <strong>Published</strong> agar pelamar dapat mengakses formulir lamaran.
            </div>
          )}

          {/* QR Preview Box */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 flex flex-col items-center text-center space-y-3">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs w-56 h-56 flex items-center justify-center">
              {isGenerating || !qrDataUrl ? (
                <Loader2 className="animate-spin text-[#0173b6]" size={32} />
              ) : (
                <img
                  src={qrDataUrl}
                  alt={`QR Code ${job.title}`}
                  className="w-full h-full object-contain"
                />
              )}
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-slate-800">{job.title}</p>
              {(job.category || job.unit) && (
                <p className="text-[11px] font-semibold text-[#0173b6]">
                  {[job.category, job.unit].filter(Boolean).join(" • ")}
                </p>
              )}
            </div>
          </div>

          {/* Direct Link Box */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Link Langsung Lowongan
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-mono text-slate-700 truncate focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 min-h-[36px]"
              >
                {isCopied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{isCopied ? "Disalin" : "Salin"}</span>
              </button>
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shrink-0 min-h-[36px] flex items-center justify-center"
                title="Buka Link Lowongan"
              >
                <ExternalLink size={14} />
              </a>
            </div>
          </div>

          {/* Download Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadPlainQr}
              disabled={!qrDataUrl || isGenerating}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0173b6] hover:bg-[#05445e] text-white font-bold text-xs transition-all active:scale-[0.98] disabled:opacity-50 min-h-[44px]"
            >
              <Download size={15} />
              <span>Download QR (PNG)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPosterCard}
              disabled={!qrDataUrl || isGenerating}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all active:scale-[0.98] disabled:opacity-50 min-h-[44px]"
            >
              <ImageIcon size={15} />
              <span>Download Poster QR</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
