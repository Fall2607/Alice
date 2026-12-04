import pool from "@/app/lib/db";

function toJakartaYmd(value: string | Date): string | null {
  if (typeof value === "string") {
    const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function generateDateRange(tanggalMulai: string | Date, tanggalSelesai: string | Date): string[] {
  const startStr = toJakartaYmd(tanggalMulai);
  const endStr = toJakartaYmd(tanggalSelesai);
  if (!startStr || !endStr || endStr < startStr) return [];

  const dates: string[] = [];
  const cur = new Date(`${startStr}T00:00:00Z`);
  const end = new Date(`${endStr}T00:00:00Z`);
  while (cur <= end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

/**
 * Menginjeksi / mem-plot jadwal shift 'Sakit' ke tabel karyawan_shift
 * segera saat karyawan melakukan submit Surat Sakit, sambil menyimpan backup jadwal lama.
 */
export async function injectSakitToShift(options: {
  suratSakitId: string;
  karyawanId: string;
  tanggalMulai: string | Date;
  tanggalSelesai: string | Date;
}): Promise<void> {
  const { suratSakitId, karyawanId, tanggalMulai, tanggalSelesai } = options;

  try {
    // 1. Cari atau buat Master Shift 'Sakit'
    let shiftSakitId: number | null = null;
    const shiftRes = await pool.query(
      `SELECT id FROM shift WHERE LOWER(TRIM(nama_shift)) = 'sakit' LIMIT 1`
    );

    if (shiftRes.rows.length > 0) {
      shiftSakitId = shiftRes.rows[0].id;
    } else {
      const insertShift = await pool.query(`
        INSERT INTO shift (nama_shift, jam_masuk, jam_keluar, is_cross_day)
        VALUES ('Sakit', NULL, NULL, false)
        RETURNING id
      `);
      shiftSakitId = insertShift.rows[0].id;
    }

    // 2. Buat daftar tanggal YYYY-MM-DD
    const dateArray = generateDateRange(tanggalMulai, tanggalSelesai);
    if (dateArray.length === 0 || !shiftSakitId) return;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const placeholders = dateArray.map((_, i) => `$${i + 2}`).join(", ");

      // a. Backup shift lama pada tanggal-tanggal tersebut (jika bukan shift Sakit)
      const oldShiftsRes = await client.query(
        `SELECT LEFT(ks.tanggal::text, 10) AS tanggal, ks.shift_id, ks.assigned_by
         FROM karyawan_shift ks
         JOIN shift s ON ks.shift_id = s.id
         WHERE ks.karyawan_id = $1
           AND LEFT(ks.tanggal::text, 10) IN (${placeholders})
           AND LOWER(TRIM(s.nama_shift)) <> 'sakit'`,
        [karyawanId, ...dateArray]
      );

      if (oldShiftsRes.rows.length > 0 && suratSakitId) {
        await client.query(
          `UPDATE pengajuan_surat_sakit
           SET backup_jadwal = $1
           WHERE id = $2`,
          [JSON.stringify(oldShiftsRes.rows), suratSakitId]
        );
      }

      // b. Hapus jadwal shift lama di tanggal sakit
      await client.query(
        `DELETE FROM karyawan_shift
         WHERE karyawan_id = $1 AND LEFT(tanggal::text, 10) IN (${placeholders})`,
        [karyawanId, ...dateArray]
      );

      // c. Plot jadwal shift 'Sakit' untuk setiap tanggal
      for (const tgl of dateArray) {
        await client.query(
          `INSERT INTO karyawan_shift (karyawan_id, shift_id, tanggal, assigned_by)
           VALUES ($1, $2, $3, NULL)`,
          [karyawanId, shiftSakitId, tgl]
        );
      }

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      console.error("Gagal menginjeksi shift Sakit dalam transaksi:", txErr);
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Error pada injectSakitToShift:", error);
  }
}

/**
 * Mengembalikan jadwal shift semula jika pengajuan Surat Sakit ditolak.
 */
export async function restoreShiftFromSakit(options: {
  karyawanId: string;
  tanggalMulai: string | Date;
  tanggalSelesai: string | Date;
  backupJadwal?: unknown;
}): Promise<void> {
  const { karyawanId, tanggalMulai, tanggalSelesai, backupJadwal } = options;
  const dateArray = generateDateRange(tanggalMulai, tanggalSelesai);
  if (dateArray.length === 0) return;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const placeholders = dateArray.map((_, i) => `$${i + 2}`).join(", ");

    // Hapus shift 'Sakit' pada rentang tanggal tersebut
    await client.query(
      `DELETE FROM karyawan_shift
       WHERE karyawan_id = $1 AND LEFT(tanggal::text, 10) IN (${placeholders})`,
      [karyawanId, ...dateArray]
    );

    // Kembalikan shift awal jika ada di backup_jadwal
    let parsedBackup: Array<{
      tanggal: string;
      shift_id: number;
      assigned_by: string | null;
    }> = [];

    if (typeof backupJadwal === "string" && backupJadwal.trim()) {
      try {
        parsedBackup = JSON.parse(backupJadwal);
      } catch {
        parsedBackup = [];
      }
    } else if (Array.isArray(backupJadwal)) {
      parsedBackup = backupJadwal as Array<{
        tanggal: string;
        shift_id: number;
        assigned_by: string | null;
      }>;
    }

    for (const row of parsedBackup) {
      if (row.tanggal && row.shift_id) {
        await client.query(
          `INSERT INTO karyawan_shift (karyawan_id, shift_id, tanggal, assigned_by)
           VALUES ($1, $2, $3, $4)`,
          [karyawanId, row.shift_id, row.tanggal, row.assigned_by || null]
        );
      }
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Gagal merestore jadwal shift dari Sakit:", error);
  } finally {
    client.release();
  }
}
