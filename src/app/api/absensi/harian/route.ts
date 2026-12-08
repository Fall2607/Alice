import { NextRequest, NextResponse } from "next/server";
import { calculateAbsensiRekap } from "@/app/lib/absensiRekap";

export const dynamic = "force-dynamic";

export interface DailyEmployeeEntry {
  readonly id: string;
  readonly nama: string;
  readonly jabatan: string;
  readonly status: string;
  readonly jam_masuk: string | null;
  readonly jam_keluar: string | null;
  readonly shift_name: string | null;
}

export interface DailyUnitRow {
  readonly no: number;
  readonly departemenId: string | null;
  readonly unit: string;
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
  readonly employees: readonly DailyEmployeeEntry[];
}

function getTodayJakartaYmd(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");
    const unitParam = searchParams.get("unit");
    const superiorId =
      searchParams.get("superior_id") || searchParams.get("superiorId");

    const targetDate =
      dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
        ? dateParam
        : getTodayJakartaYmd();

    const rekap = await calculateAbsensiRekap({
      startDate: targetDate,
      endDate: targetDate,
      unit: unitParam,
      superiorId,
    });

    const unitMap = new Map<
      string,
      {
        departemenId: string | null;
        unit: string;
        jumlahKaryawan: number;
        totalHadir: number;
        totalTerlambat: number;
        totalAlpha: number;
        totalLibur: number;
        totalCuti: number;
        totalCutiKhusus: number;
        totalIzin: number;
        totalSakit: number;
        employees: DailyEmployeeEntry[];
      }
    >();

    for (const kar of rekap.data) {
      const unitName = (kar.departemen || "Tanpa Unit").trim();
      const key = `${kar.departemenId || "none"}::${unitName.toUpperCase()}`;

      const entry = unitMap.get(key) || {
        departemenId: kar.departemenId || null,
        unit: unitName,
        jumlahKaryawan: 0,
        totalHadir: 0,
        totalTerlambat: 0,
        totalAlpha: 0,
        totalLibur: 0,
        totalCuti: 0,
        totalCutiKhusus: 0,
        totalIzin: 0,
        totalSakit: 0,
        employees: [],
      };

      const daily = kar.harian[targetDate];
      const st = daily?.status || "belum";

      entry.jumlahKaryawan += 1;
      if (st === "hadir") {
        entry.totalHadir += 1;
      } else if (st === "telat") {
        entry.totalHadir += 1;
        entry.totalTerlambat += 1;
      } else if (st === "alpha") {
        entry.totalAlpha += 1;
      } else if (st === "libur") {
        entry.totalLibur += 1;
      } else if (st === "cuti") {
        entry.totalCuti += 1;
      } else if (st === "cuti_khusus") {
        entry.totalCutiKhusus += 1;
      } else if (st === "izin") {
        entry.totalIzin += 1;
      } else if (st === "sakit") {
        entry.totalSakit += 1;
      }

      entry.employees.push({
        id: kar.id,
        nama: kar.nama,
        jabatan: kar.jabatan,
        status: st,
        jam_masuk: daily?.jam_masuk ?? null,
        jam_keluar: daily?.jam_keluar ?? null,
        shift_name: daily?.shift?.nama_shift ?? null,
      });

      unitMap.set(key, entry);
    }

    const sortedUnits = Array.from(unitMap.values()).sort((a, b) =>
      a.unit.localeCompare(b.unit, "id")
    );

    const rows: DailyUnitRow[] = sortedUnits.map((u, idx) => {
      const positiveAttendance =
        u.totalHadir + u.totalCuti + u.totalCutiKhusus + u.totalIzin + u.totalSakit;
      const mandatoryCount = Math.max(0, u.jumlahKaryawan - u.totalLibur);
      const persenKehadiran =
        mandatoryCount > 0
          ? Math.min(
              Number(((positiveAttendance * 100) / mandatoryCount).toFixed(1)),
              100
            )
          : u.totalLibur > 0
          ? 100
          : 0;
      const persenKeterlambatan =
        u.jumlahKaryawan > 0
          ? Number(((u.totalTerlambat * 100) / u.jumlahKaryawan).toFixed(1))
          : 0;
      const persenAlpha =
        u.jumlahKaryawan > 0
          ? Number(((u.totalAlpha * 100) / u.jumlahKaryawan).toFixed(1))
          : 0;

      return {
        no: idx + 1,
        departemenId: u.departemenId,
        unit: u.unit,
        jumlahKaryawan: u.jumlahKaryawan,
        totalHadir: u.totalHadir,
        totalTerlambat: u.totalTerlambat,
        totalTepatWaktu: Math.max(0, u.totalHadir - u.totalTerlambat),
        totalAlpha: u.totalAlpha,
        totalLibur: u.totalLibur,
        totalCuti: u.totalCuti,
        totalCutiKhusus: u.totalCutiKhusus,
        totalIzin: u.totalIzin,
        totalSakit: u.totalSakit,
        persenKehadiran,
        persenKeterlambatan,
        persenAlpha,
        employees: u.employees,
      };
    });

    const totalKaryawan = rows.reduce((s, r) => s + r.jumlahKaryawan, 0);
    const totalHadir = rows.reduce((s, r) => s + r.totalHadir, 0);
    const totalTerlambat = rows.reduce((s, r) => s + r.totalTerlambat, 0);
    const totalTepatWaktu = Math.max(0, totalHadir - totalTerlambat);
    const totalAlpha = rows.reduce((s, r) => s + r.totalAlpha, 0);
    const totalLibur = rows.reduce((s, r) => s + r.totalLibur, 0);
    const totalCuti = rows.reduce((s, r) => s + r.totalCuti, 0);
    const totalCutiKhusus = rows.reduce((s, r) => s + r.totalCutiKhusus, 0);
    const totalIzin = rows.reduce((s, r) => s + r.totalIzin, 0);
    const totalSakit = rows.reduce((s, r) => s + r.totalSakit, 0);

    const mandatoryTotal = Math.max(0, totalKaryawan - totalLibur);
    const positiveTotal = totalHadir + totalCuti + totalCutiKhusus + totalIzin + totalSakit;

    const persenKehadiran =
      mandatoryTotal > 0
        ? Math.min(Number(((positiveTotal * 100) / mandatoryTotal).toFixed(1)), 100)
        : totalLibur > 0
        ? 100
        : 0;
    const persenKeterlambatan =
      totalKaryawan > 0
        ? Number(((totalTerlambat * 100) / totalKaryawan).toFixed(1))
        : 0;
    const persenAlpha =
      totalKaryawan > 0
        ? Number(((totalAlpha * 100) / totalKaryawan).toFixed(1))
        : 0;

    return NextResponse.json({
      date: targetDate,
      rows,
      totals: {
        jumlahKaryawan: totalKaryawan,
        totalHadir,
        totalTerlambat,
        totalTepatWaktu,
        totalAlpha,
        totalLibur,
        totalCuti,
        totalCutiKhusus,
        totalIzin,
        totalSakit,
        persenKehadiran,
        persenKeterlambatan,
        persenAlpha,
      },
      overallChart: [
        { key: "hadir", label: "Hadir", count: totalHadir, color: "#10b981" },
        { key: "cuti", label: "Cuti Tahunan", count: totalCuti, color: "#6366f1" },
        { key: "cuti_khusus", label: "Cuti Khusus", count: totalCutiKhusus, color: "#06b6d4" },
        { key: "izin", label: "Izin", count: totalIzin, color: "#0ea5e9" },
        { key: "sakit", label: "Sakit", count: totalSakit, color: "#14b8a6" },
        { key: "alpha", label: "Alpha", count: totalAlpha, color: "#f43f5e" },
      ],
    });
  } catch (error) {
    console.error("GET /api/absensi/harian error:", error);
    return NextResponse.json(
      {
        message: "Gagal memuat rekapitulasi absensi harian.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
