import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { calculateAbsensiRekap, getCutOffPeriodDates } from "@/app/lib/absensiRekap";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month"); // YYYY-MM
    const unitParam = searchParams.get("unit"); // departemen_id or 'all'
    const superiorId = searchParams.get("superior_id") || searchParams.get("superiorId");
    const personalId = searchParams.get("personal_id") || searchParams.get("personalId");

    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    const todayDateStr = today.toISOString().split("T")[0];

    // Tentukan rentang cut-off (26 s/d 25)
    let startDate: string;
    let endDate: string;

    if (monthParam) {
      const [yStr, mStr] = monthParam.split("-");
      const yNum = parseInt(yStr, 10);
      const mNum = parseInt(mStr, 10);
      const pad2 = (n: number) => String(n).padStart(2, "0");

      const startCutOff = new Date(yNum, mNum - 2, 26);
      const endCutOff = new Date(yNum, mNum - 1, 25);
      startDate = `${startCutOff.getFullYear()}-${pad2(startCutOff.getMonth() + 1)}-${pad2(startCutOff.getDate())}`;
      endDate = `${endCutOff.getFullYear()}-${pad2(endCutOff.getMonth() + 1)}-${pad2(endCutOff.getDate())}`;
    } else {
      const cutOff = getCutOffPeriodDates(today);
      startDate = cutOff.startDateStr;
      endDate = cutOff.endDateStr;
    }

    // 1. Hitung agregasi rekap presensi cut-off dengan formula terstandarisasi:
    // ((Tepat Waktu + Terlambat + Cuti + Izin) * 100) / (Total Hari Evaluasi s/d Hari Ini - Libur)
    const rekapResult = await calculateAbsensiRekap({
      startDate,
      endDate,
      unit: unitParam,
      superiorId,
    });

    const { summary, data: karyawanData, dates } = rekapResult;
    const totalKaryawan = summary.totalKaryawan;

    // Hitung personalRekap jika personalId dikirim (untuk tampilan staf mandiri di dashboard awal login)
    let personalRekap = null;
    if (personalId) {
      let foundPersonal = karyawanData.find((k) => k.id === personalId);
      if (!foundPersonal) {
        const allRekap = await calculateAbsensiRekap({
          startDate,
          endDate,
        });
        foundPersonal = allRekap.data.find((k) => k.id === personalId);
      }
      if (foundPersonal) {
        const hadirPlusCutiIzinSakit =
          foundPersonal.rekap.hadir +
          foundPersonal.rekap.cuti +
          foundPersonal.rekap.cutiKhusus +
          foundPersonal.rekap.izin +
          foundPersonal.rekap.sakit;
        const hariWajibNonLibur = hadirPlusCutiIzinSakit + foundPersonal.rekap.alpha;
        personalRekap = {
          hadir: foundPersonal.rekap.hadir,
          tepatWaktu: Math.max(0, foundPersonal.rekap.hadir - foundPersonal.rekap.telat),
          telat: foundPersonal.rekap.telat,
          alpha: foundPersonal.rekap.alpha,
          libur: foundPersonal.rekap.libur,
          cuti: foundPersonal.rekap.cuti,
          cutiKhusus: foundPersonal.rekap.cutiKhusus,
          izin: foundPersonal.rekap.izin,
          sakit: foundPersonal.rekap.sakit,
          hariWajibNonLibur,
          kehadiranRate: foundPersonal.rates.kehadiranFisik,
          cutiRate: foundPersonal.rates.cutiRate,
          cutiKhususRate: foundPersonal.rates.cutiKhususRate,
          izinRate: foundPersonal.rates.izinRate,
          sakitRate: foundPersonal.rates.sakitRate,
        };
      }
    }

    if (totalKaryawan === 0) {
      return NextResponse.json({
        totalKaryawan: 0,
        totalPria: 0,
        totalWanita: 0,
        hadirHariIni: 0,
        tepatWaktuHariIni: 0,
        terlambatHariIni: 0,
        cutiHariIni: 0,
        cutiKhususHariIni: 0,
        izinHariIni: 0,
        sakitHariIni: 0,
        liburHariIni: 0,
        alphaHariIni: 0,
        kehadiranHariIniRate: 0,
        kehadiranBulanIni: 0,
        cutiRateBulanIni: 0,
        cutiKhususRateBulanIni: 0,
        izinRateBulanIni: 0,
        sakitRateBulanIni: 0,
        totalDinasAktif: 0,
        totalTepatWaktuCutOff: 0,
        totalTelatCutOff: 0,
        totalHadirCutOff: 0,
        totalAlphaCutOff: 0,
        totalCutiCutOff: 0,
        totalCutiKhususCutOff: 0,
        totalIzinCutOff: 0,
        totalSakitCutOff: 0,
        totalLiburCutOff: 0,
        personalRekap,
        cutOffStart: startDate,
        cutOffEnd: endDate,
      });
    }

    // 2. Stats Real-time Hari Ini menggunakan standar klasifikasi yang sama
    let hadirHariIni = 0;
    let terlambatHariIni = 0;
    let cutiHariIni = 0;
    let cutiKhususHariIni = 0;
    let izinHariIni = 0;
    let sakitHariIni = 0;
    let liburHariIni = 0;
    let alphaHariIni = 0;

    if (dates.includes(todayDateStr)) {
      for (const kar of karyawanData) {
        const st = kar.harian[todayDateStr]?.status;
        if (st === "hadir") {
          hadirHariIni++;
        } else if (st === "telat") {
          hadirHariIni++;
          terlambatHariIni++;
        } else if (st === "cuti") {
          cutiHariIni++;
        } else if (st === "cuti_khusus") {
          cutiKhususHariIni++;
        } else if (st === "izin") {
          izinHariIni++;
        } else if (st === "sakit") {
          sakitHariIni++;
        } else if (st === "libur") {
          liburHariIni++;
        } else if (st === "alpha") {
          alphaHariIni++;
        }
      }
    } else {
      // Jika bulan cut-off yang dipilih bukan periode hari ini, evaluasi status hari ini secara terpisah
      const todayRekap = await calculateAbsensiRekap({
        startDate: todayDateStr,
        endDate: todayDateStr,
        unit: unitParam,
        superiorId,
      });
      hadirHariIni = todayRekap.summary.totalHadir;
      terlambatHariIni = todayRekap.summary.totalTelat;
      cutiHariIni = todayRekap.summary.totalCuti;
      cutiKhususHariIni = todayRekap.summary.totalCutiKhusus;
      izinHariIni = todayRekap.summary.totalIzin;
      sakitHariIni = todayRekap.summary.totalSakit;
      liburHariIni = todayRekap.summary.totalLibur;
      alphaHariIni = todayRekap.summary.totalAlpha;
    }

    const tepatWaktuHariIni = Math.max(0, hadirHariIni - terlambatHariIni);
    // Rumus Harian: ((Tepat Waktu + Terlambat + Cuti Tahunan + Cuti Khusus + Izin + Sakit) * 100) / (Total Karyawan - Libur Hari Ini)
    const wajibHadirHariIni = Math.max(0, totalKaryawan - liburHariIni);
    const hadirPlusCutiIzinSakitHariIni =
      hadirHariIni + cutiHariIni + cutiKhususHariIni + izinHariIni + sakitHariIni;
    const kehadiranHariIniRate =
      wajibHadirHariIni > 0
        ? Math.min(Number(((hadirPlusCutiIzinSakitHariIni * 100) / wajibHadirHariIni).toFixed(1)), 100)
        : 100;

    const totalTepatWaktuCutOff = Math.max(0, summary.totalHadir - summary.totalTelat);

    const karyawanIds = karyawanData.map((k) => k.id);
    let totalPria = 0;
    let totalWanita = 0;
    if (karyawanIds.length > 0) {
      const genderRes = await pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE LOWER(TRIM(jenis_kelamin)) IN ('laki-laki', 'pria', 'l')) AS pria,
           COUNT(*) FILTER (WHERE LOWER(TRIM(jenis_kelamin)) IN ('perempuan', 'wanita', 'p')) AS wanita
         FROM karyawan
         WHERE id = ANY($1::uuid[])`,
        [karyawanIds]
      );
      totalPria = Number(genderRes.rows[0]?.pria || 0);
      totalWanita = Number(genderRes.rows[0]?.wanita || 0);
    }

    return NextResponse.json({
      totalKaryawan,
      totalPria,
      totalWanita,
      hadirHariIni,
      tepatWaktuHariIni,
      terlambatHariIni,
      cutiHariIni,
      cutiKhususHariIni,
      izinHariIni,
      sakitHariIni,
      liburHariIni,
      alphaHariIni,
      kehadiranHariIniRate,
      // Persentase Kehadiran Periode Cut-Off: ((Tepat Waktu + Terlambat + Cuti Tahunan + Cuti Khusus + Izin + Sakit) * 100) / (Total Hari Evaluasi - Libur)
      kehadiranBulanIni: summary.kehadiranRate,
      cutiRateBulanIni: summary.cutiRate,
      cutiKhususRateBulanIni: summary.cutiKhususRate,
      izinRateBulanIni: summary.izinRate,
      sakitRateBulanIni: summary.sakitRate,
      totalDinasAktif: summary.totalJadwalTerencana,
      totalHadirCutOff: summary.totalHadir,
      totalTepatWaktuCutOff,
      totalTelatCutOff: summary.totalTelat,
      totalAlphaCutOff: summary.totalAlpha,
      totalCutiCutOff: summary.totalCuti,
      totalCutiKhususCutOff: summary.totalCutiKhusus,
      totalIzinCutOff: summary.totalIzin,
      totalSakitCutOff: summary.totalSakit,
      totalLiburCutOff: summary.totalLibur,
      personalRekap,
      cutOffStart: startDate,
      cutOffEnd: endDate,
    });
  } catch (err: any) {
    console.error("Error fetching dashboard absensi:", err);
    return NextResponse.json({ message: "Internal server error", error: err.message }, { status: 500 });
  }
}
