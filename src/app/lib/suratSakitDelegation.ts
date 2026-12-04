import type { PoolClient } from "pg";

export interface ResolvedOvertimeSlot {
  readonly tanggal: string;
  readonly startTimestamp: string;
  readonly endTimestamp: string;
  readonly shiftName: string | null;
}

interface BackupShiftRow {
  readonly tanggal: string;
  readonly shift_id: number;
}

export function generateSuratSakitDateRange(
  tanggalMulai: string | Date,
  tanggalSelesai: string | Date
): string[] {
  const dates: string[] = [];
  const start =
    typeof tanggalMulai === "string"
      ? new Date(`${tanggalMulai.slice(0, 10)}T00:00:00`)
      : new Date(tanggalMulai);
  const end =
    typeof tanggalSelesai === "string"
      ? new Date(`${tanggalSelesai.slice(0, 10)}T00:00:00`)
      : new Date(tanggalSelesai);

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return dates;

  const cur = new Date(start);
  while (cur <= end) {
    const yyyy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, "0");
    const dd = String(cur.getDate()).padStart(2, "0");
    dates.push(`${yyyy}-${mm}-${dd}`);
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

function addOneDay(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function normalizeTime(rawTime: string): string {
  const trimmed = rawTime.trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00`;
  return trimmed;
}

function buildTimestamps(
  tanggal: string,
  jamMulai: string,
  jamSelesai: string,
  isCrossDay: boolean
): { startTimestamp: string; endTimestamp: string } {
  const startNorm = normalizeTime(jamMulai);
  const endNorm = normalizeTime(jamSelesai);
  const cross = isCrossDay || endNorm <= startNorm;
  const endDate = cross ? addOneDay(tanggal) : tanggal;

  return {
    startTimestamp: `${tanggal} ${startNorm}`,
    endTimestamp: `${endDate} ${endNorm}`,
  };
}

/**
 * Mengambil jam kerja lembur pengganti berdasarkan jadwal shift karyawan yang sakit
 * (dari karyawan_shift atau backup_jadwal), dengan fallback jam manual bila tidak ada shift.
 */
export async function resolveShiftSlotsForSickEmployee(options: {
  readonly client: PoolClient;
  readonly karyawanId: string;
  readonly tanggalMulai: string | Date;
  readonly tanggalSelesai: string | Date;
  readonly backupJadwal?: unknown;
  readonly fallbackJamMulai?: string | null;
  readonly fallbackJamSelesai?: string | null;
}): Promise<{
  readonly slots: readonly ResolvedOvertimeSlot[];
  readonly missingDates: readonly string[];
}> {
  const {
    client,
    karyawanId,
    tanggalMulai,
    tanggalSelesai,
    backupJadwal,
    fallbackJamMulai,
    fallbackJamSelesai,
  } = options;

  const dateArray = generateSuratSakitDateRange(tanggalMulai, tanggalSelesai);
  if (dateArray.length === 0) {
    return { slots: [], missingDates: [] };
  }

  const shiftByDate = new Map<
    string,
    {
      readonly nama_shift: string;
      readonly jam_masuk: string;
      readonly jam_keluar: string;
      readonly is_cross_day: boolean;
    }
  >();

  // 1. Cek dari backup_jadwal jika tersedia (mis. saat approval setelah injectSakitToShift)
  let parsedBackup: BackupShiftRow[] = [];
  if (Array.isArray(backupJadwal)) {
    parsedBackup = backupJadwal as BackupShiftRow[];
  } else if (typeof backupJadwal === "string" && backupJadwal.trim()) {
    try {
      const parsed = JSON.parse(backupJadwal);
      if (Array.isArray(parsed)) parsedBackup = parsed;
    } catch {
      parsedBackup = [];
    }
  }

  if (parsedBackup.length > 0) {
    const shiftIds = Array.from(
      new Set(parsedBackup.map((b) => Number(b.shift_id)).filter((id) => !isNaN(id)))
    );
    if (shiftIds.length > 0) {
      const shiftMetaRes = await client.query(
        `SELECT id, nama_shift, jam_masuk::text AS jam_masuk, jam_keluar::text AS jam_keluar, COALESCE(is_cross_day, false) AS is_cross_day
         FROM shift
         WHERE id = ANY($1::int[])`,
        [shiftIds]
      );
      const metaMap = new Map<number, (typeof shiftMetaRes.rows)[number]>();
      for (const row of shiftMetaRes.rows) {
        metaMap.set(Number(row.id), row);
      }

      for (const b of parsedBackup) {
        const meta = metaMap.get(Number(b.shift_id));
        if (meta && meta.jam_masuk && meta.jam_keluar) {
          shiftByDate.set(b.tanggal, {
            nama_shift: meta.nama_shift,
            jam_masuk: meta.jam_masuk,
            jam_keluar: meta.jam_keluar,
            is_cross_day: Boolean(meta.is_cross_day),
          });
        }
      }
    }
  }

  // 2. Cek dari karyawan_shift aktif (mis. saat Koor/SPV melapor sebelum injectSakitToShift)
  const placeholders = dateArray.map((_, i) => `$${i + 2}`).join(", ");
  const activeShiftRes = await client.query(
    `SELECT
      LEFT(ks.tanggal::text, 10) AS tanggal,
      s.nama_shift,
      s.jam_masuk::text AS jam_masuk,
      s.jam_keluar::text AS jam_keluar,
      COALESCE(s.is_cross_day, false) AS is_cross_day
     FROM karyawan_shift ks
     JOIN shift s ON ks.shift_id = s.id
     WHERE ks.karyawan_id = $1
       AND LEFT(ks.tanggal::text, 10) IN (${placeholders})
       AND LOWER(TRIM(s.nama_shift)) <> 'sakit'
       AND s.jam_masuk IS NOT NULL
       AND s.jam_keluar IS NOT NULL`,
    [karyawanId, ...dateArray]
  );

  for (const row of activeShiftRes.rows) {
    if (!shiftByDate.has(row.tanggal)) {
      shiftByDate.set(row.tanggal, {
        nama_shift: row.nama_shift,
        jam_masuk: row.jam_masuk,
        jam_keluar: row.jam_keluar,
        is_cross_day: Boolean(row.is_cross_day),
      });
    }
  }

  const hasFallback = Boolean(
    fallbackJamMulai &&
      fallbackJamMulai.trim() &&
      fallbackJamSelesai &&
      fallbackJamSelesai.trim()
  );

  const slots: ResolvedOvertimeSlot[] = [];
  const missingDates: string[] = [];

  for (const tgl of dateArray) {
    const shift = shiftByDate.get(tgl);
    if (shift) {
      const { startTimestamp, endTimestamp } = buildTimestamps(
        tgl,
        shift.jam_masuk,
        shift.jam_keluar,
        shift.is_cross_day
      );
      slots.push({
        tanggal: tgl,
        startTimestamp,
        endTimestamp,
        shiftName: shift.nama_shift,
      });
    } else if (hasFallback) {
      const { startTimestamp, endTimestamp } = buildTimestamps(
        tgl,
        fallbackJamMulai!,
        fallbackJamSelesai!,
        false
      );
      slots.push({
        tanggal: tgl,
        startTimestamp,
        endTimestamp,
        shiftName: null,
      });
    } else {
      missingDates.push(tgl);
    }
  }

  return { slots, missingDates };
}

/**
 * Memasukkan jadwal pengganti sakit ke tabel pengajuan_lembur dengan tipe 'Penugasan' dan status 'Pending'.
 */
export async function createDelegasiOvertimeEntries(options: {
  readonly client: PoolClient;
  readonly delegasiKaryawanId: string;
  readonly sickEmployeeName: string;
  readonly assignerId: string | null;
  readonly slots: readonly ResolvedOvertimeSlot[];
}): Promise<number> {
  const { client, delegasiKaryawanId, sickEmployeeName, assignerId, slots } = options;

  let insertedCount = 0;
  for (const slot of slots) {
    const shiftLabel = slot.shiftName ? ` — Shift ${slot.shiftName}` : "";
    const kegiatan = `Delegasi menggantikan ${sickEmployeeName} (Sakit)${shiftLabel}`;

    await client.query(
      `INSERT INTO pengajuan_lembur
        (karyawan_id, tanggal_pengajuan, tanggal_lembur, jam_mulai, jam_selesai, kegiatan, tipe_lembur, status, approval_stage, assigner_id, atasan_approved_by_id, atasan_approved_at)
       VALUES ($1, CURRENT_DATE, $2, $3::timestamp, $4::timestamp, $5, 'Penugasan', 'Pending', 'Menunggu HC', $6, $6, CASE WHEN $6::uuid IS NOT NULL THEN NOW() ELSE NULL END)`,
      [
        delegasiKaryawanId,
        slot.tanggal,
        slot.startTimestamp,
        slot.endTimestamp,
        kegiatan,
        assignerId,
      ]
    );
    insertedCount++;
  }

  return insertedCount;
}
