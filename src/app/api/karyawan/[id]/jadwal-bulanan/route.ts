import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const karyawanId = id;
        const { searchParams } = new URL(request.url);
        const monthParam = searchParams.get('month'); // YYYY-MM
        
        if (!monthParam) {
            return NextResponse.json({ message: "Parameter month (YYYY-MM) wajib diisi." }, { status: 400 });
        }

        const [yearStr, monthStr] = monthParam.split("-");
        const year = parseInt(yearStr);
        const month = parseInt(monthStr); // 1-12

        // Ambil data dasar karyawan beserta tipe jadwal kerja
        const karRes = await pool.query(`
            SELECT k.id, k.jadwal_kerja_id, jk.tipe as tipe_jadwal, jk.nama_jadwal, lj.nama_level as jabatan 
            FROM karyawan k
            LEFT JOIN jadwal_kerja jk ON k.jadwal_kerja_id = jk.id
            LEFT JOIN jabatan j ON k.jabatan_id = j.id
            LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
            WHERE k.id = $1
        `, [karyawanId]);

        if (karRes.rows.length === 0) {
            return NextResponse.json({ message: "Karyawan tidak ditemukan." }, { status: 404 });
        }

        const karyawan = karRes.rows[0];
        let isSpvOrKoor = false;
        if (karyawan.jabatan) {
            const jab = karyawan.jabatan.toLowerCase();
            if (jab.includes('supervisor') || jab.includes('koordinator') || jab.includes('manajer') || jab.includes('manager') || jab.includes('direktur')) {
                isSpvOrKoor = true;
            }
        }

        // Ambil jadwal default (jadwal_kerja_detail) jika ada
        const defaultShifts: Record<number, any> = {};
        if (karyawan.jadwal_kerja_id) {
            const jkdRes = await pool.query(`
                SELECT jkd.hari, s.id as shift_id, s.nama_shift, s.jam_masuk, s.jam_keluar
                FROM jadwal_kerja_detail jkd
                JOIN shift s ON jkd.shift_id = s.id
                WHERE jkd.jadwal_kerja_id = $1
            `, [karyawan.jadwal_kerja_id]);
            for (const row of jkdRes.rows) {
                defaultShifts[row.hari] = row; // hari 1-7 di db, dimana 1=Senin.. but Javascript getDay() is 0=Minggu, 1=Senin
            }
        }

        const pad2 = (n: number) => String(n).padStart(2, '0');
        const startDate = new Date(year, month - 2, 26);
        const endDate = new Date(year, month - 1, 25);
        const extendedEndDate = new Date(endDate.getTime());
        extendedEndDate.setDate(extendedEndDate.getDate() + 6);
        const startStr = `${startDate.getFullYear()}-${pad2(startDate.getMonth() + 1)}-${pad2(startDate.getDate())}`;
        const extendedEndStr = `${extendedEndDate.getFullYear()}-${pad2(extendedEndDate.getMonth() + 1)}-${pad2(extendedEndDate.getDate())}`;

        // Ambil karyawan_shift (override) untuk periode cut-off (+6 hari buffer untuk cek piket Sabtu)
        const overrideRes = await pool.query(`
            SELECT ks.tanggal, s.id as shift_id, s.nama_shift, s.jam_masuk, s.jam_keluar
            FROM karyawan_shift ks
            JOIN shift s ON ks.shift_id = s.id
            WHERE ks.karyawan_id = $1 AND LEFT(ks.tanggal::text, 10) >= $2 AND LEFT(ks.tanggal::text, 10) <= $3
        `, [karyawanId, startStr, extendedEndStr]);
        
        const overrides: Record<string, any[]> = {};
        for (const row of overrideRes.rows) {
            const tgl = row.tanggal instanceof Date
                ? `${row.tanggal.getFullYear()}-${pad2(row.tanggal.getMonth() + 1)}-${pad2(row.tanggal.getDate())}`
                : String(row.tanggal).slice(0, 10);
            if (!overrides[tgl]) overrides[tgl] = [];
            overrides[tgl].push(row);
        }

        const schedule = [];

        // Fetch shift 8-4 just in case
        let shift84Res = await pool.query(`SELECT id as shift_id, nama_shift, jam_masuk, jam_keluar FROM shift WHERE nama_shift LIKE '%8-4 (Senin-Jumat)%' LIMIT 1`);
        const shift84 = shift84Res.rows.length > 0 ? shift84Res.rows[0] : null;

        const curDate = new Date(startDate.getTime());
        while (curDate <= endDate) {
            const curY = curDate.getFullYear();
            const curM = curDate.getMonth();
            const curD = curDate.getDate();
            const dateStr = `${curY}-${pad2(curM + 1)}-${pad2(curD)}`;
            const jsDayOfWeek = curDate.getDay(); // 0 (Sun) - 6 (Sat)
            const dbDayOfWeek = jsDayOfWeek === 0 ? 7 : jsDayOfWeek; // DB hari: 1=Senin, 7=Minggu (asumsi standar)

            let finalShifts: any[] = [];

            // 1. Cek Override (karyawan_shift)
            if (overrides[dateStr] && overrides[dateStr].length > 0) {
                finalShifts = overrides[dateStr];
            } else if (defaultShifts[dbDayOfWeek]) {
                // 2. Cek Default (Mapping JS day to DB day. Karena tabel jadwal_kerja_detail hari = 1 (senin), 2 (selasa)... maka dbDayOfWeek cocok)
                finalShifts = [defaultShifts[dbDayOfWeek]];
            }

            // 3. Logika Piket (Hanya untuk Senin-Jumat jika default-nya 8-5)
            if (jsDayOfWeek >= 1 && jsDayOfWeek <= 5 && finalShifts.length === 1 && finalShifts[0].nama_shift.includes('8-5') && shift84) {
                const daysToSaturday = 6 - jsDayOfWeek;
                const saturdayDate = new Date(curY, curM, curD + daysToSaturday);
                const satDateStr = `${saturdayDate.getFullYear()}-${pad2(saturdayDate.getMonth() + 1)}-${pad2(saturdayDate.getDate())}`;
                
                // Apakah ada piket sabtu kerja aktif (bukan Libur/Off dan bukan Cuti)?
                const satOverrides = overrides[satDateStr] || [];
                const hasActiveSaturdayPiket = satOverrides.some((s) => {
                    const name = (s.nama_shift || '').toLowerCase();
                    const isOffOrLeave =
                        name.includes('libur') ||
                        name.includes('off') ||
                        name.includes('lepas') ||
                        name.includes('cuti') ||
                        name.includes('izin') ||
                        !s.jam_masuk;
                    return !isOffOrLeave;
                });

                if (hasActiveSaturdayPiket) {
                    finalShifts = [shift84];
                }
            }

            const formattedShifts = finalShifts.map(s => ({
                id: s.shift_id,
                nama_shift: s.nama_shift,
                jam_masuk: s.jam_masuk,
                jam_keluar: s.jam_keluar,
            }));

            const hasDefaultSchedule = Object.keys(defaultShifts).length > 0;
            const isFixedSchedule = karyawan.tipe_jadwal !== 'SHIFT' && hasDefaultSchedule;

            let isLibur = false;
            if (formattedShifts.length > 0) {
                isLibur = formattedShifts.every((s) => {
                    const nm = (s.nama_shift || '').toLowerCase();
                    if (nm.includes('cuti') || nm.includes('izin') || nm.includes('sakit')) {
                        return false;
                    }
                    return nm.includes('libur') || nm.includes('off') || nm.includes('lepas') || !s.jam_masuk;
                });
            } else if (isFixedSchedule) {
                // Jadwal tetap (misal 8-5 Senin-Jumat atau 8-4 Senin-Sabtu): hari tanpa jadwal default & tanpa override adalah Libur
                isLibur = true;
            }

            schedule.push({
                date: dateStr,
                dayOfWeek: jsDayOfWeek,
                is_libur: isLibur,
                shift: formattedShifts.length > 0 ? formattedShifts[0] : null,
                shifts: formattedShifts
            });

            curDate.setDate(curDate.getDate() + 1);
        }

        return NextResponse.json({
            tipe_jadwal: karyawan.tipe_jadwal || null,
            nama_jadwal: karyawan.nama_jadwal || null,
            has_default_schedule: Object.keys(defaultShifts).length > 0,
            schedule,
        });

    } catch (err: any) {
        console.error("Error fetching jadwal bulanan:", err);
        return NextResponse.json({ message: "Terjadi kesalahan internal server.", error: err.message }, { status: 500 });
    }
}
