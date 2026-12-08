import pool from "@/app/lib/db";
import { isCutiKhususType } from "@/app/lib/cutiConstants";

export async function resolveTargetCutiShiftId(jenisCuti?: string | null): Promise<number> {
  const targetShiftName = isCutiKhususType(jenisCuti) ? "Cuti Khusus" : "Cuti";
  const shiftRes = await pool.query(
    `SELECT id FROM shift WHERE LOWER(TRIM(nama_shift)) = LOWER($1) LIMIT 1`,
    [targetShiftName]
  );

  if (shiftRes.rows.length > 0) {
    return Number(shiftRes.rows[0].id);
  }

  const insertShift = await pool.query(
    `INSERT INTO shift (nama_shift, jam_masuk, jam_keluar, is_cross_day)
     VALUES ($1, NULL, NULL, false)
     RETURNING id`,
    [targetShiftName]
  );
  return Number(insertShift.rows[0].id);
}

export async function getAllCutiShiftIds(): Promise<number[]> {
  const res = await pool.query(
    `SELECT id FROM shift WHERE LOWER(TRIM(nama_shift)) IN ('cuti', 'cuti khusus')`
  );
  return res.rows.map((r) => Number(r.id));
}

export async function injectCutiToShift(
  cuti_id: string,
  karyawan_id: string,
  tanggal_mulai: string | Date,
  tanggal_selesai: string | Date,
  approver_id: string,
  alasan?: string,
  jenis_cuti?: string | null
) {
  try {
    const shiftCutiId = await resolveTargetCutiShiftId(jenis_cuti);

    let dateArray: string[] = [];
    const datesMatch = alasan?.match(/\[DATES:\s*([^\]]+)\]/);
    if (datesMatch) {
      dateArray = datesMatch[1].split(",").map((d) => d.trim());
    } else {
      const startDate = new Date(tanggal_mulai);
      const endDate = new Date(tanggal_selesai);
      const currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        const yyyy = currentDate.getFullYear();
        const mm = String(currentDate.getMonth() + 1).padStart(2, "0");
        const dd = String(currentDate.getDate()).padStart(2, "0");
        dateArray.push(`${yyyy}-${mm}-${dd}`);
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }

    if (dateArray.length > 0) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const placeholders = dateArray.map((_, i) => `$${i + 2}`).join(",");

        const oldShiftsRes = await client.query(
          `SELECT LEFT(tanggal::text, 10) AS tanggal, shift_id, assigned_by
           FROM karyawan_shift
           WHERE karyawan_id = $1 AND LEFT(tanggal::text, 10) IN (${placeholders})`,
          [karyawan_id, ...dateArray]
        );

        if (oldShiftsRes.rows.length > 0 && cuti_id) {
          await client.query(
            `UPDATE pengajuan_cuti
             SET backup_jadwal = $1
             WHERE id = $2`,
            [JSON.stringify(oldShiftsRes.rows), cuti_id]
          );
        }

        await client.query(
          `DELETE FROM karyawan_shift WHERE karyawan_id = $1 AND LEFT(tanggal::text, 10) IN (${placeholders})`,
          [karyawan_id, ...dateArray]
        );

        for (const tgl of dateArray) {
          await client.query(
            `INSERT INTO karyawan_shift (karyawan_id, shift_id, tanggal, assigned_by)
             VALUES ($1, $2, $3, NULL)`,
            [karyawan_id, shiftCutiId, tgl]
          );
        }

        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        console.error("Gagal melakukan injeksi shift cuti dalam transaksi:", err);
      } finally {
        client.release();
      }
    }
  } catch (error) {
    console.error("Error pada helper injectCutiToShift:", error);
  }
}
