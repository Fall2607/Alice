import pool from "@/app/lib/db";

let isLemburInitialized = false;

export async function ensureLemburColumns(): Promise<void> {
  if (isLemburInitialized) return;

  await pool.query(`
    ALTER TABLE pengajuan_lembur
      ADD COLUMN IF NOT EXISTS approval_stage VARCHAR(50) NOT NULL DEFAULT 'Menunggu Atasan',
      ADD COLUMN IF NOT EXISTS atasan_approved_by_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS atasan_approved_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS hc_approved_by_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS hc_approved_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS rejected_by VARCHAR(150),
      ADD COLUMN IF NOT EXISTS catatan_approval TEXT,
      ADD COLUMN IF NOT EXISTS checkin_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS checkin_lat DOUBLE PRECISION,
      ADD COLUMN IF NOT EXISTS checkin_lng DOUBLE PRECISION,
      ADD COLUMN IF NOT EXISTS checkin_foto TEXT,
      ADD COLUMN IF NOT EXISTS checkout_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS checkout_lat DOUBLE PRECISION,
      ADD COLUMN IF NOT EXISTS checkout_lng DOUBLE PRECISION,
      ADD COLUMN IF NOT EXISTS checkout_foto TEXT;

    UPDATE pengajuan_lembur
    SET approval_stage = CASE
      WHEN status = 'Disetujui' THEN 'Disetujui'
      WHEN status = 'Ditolak' THEN 'Ditolak'
      WHEN tipe_lembur = 'Penugasan' THEN 'Menunggu HC'
      ELSE 'Menunggu Atasan'
    END
    WHERE approval_stage = 'Menunggu Atasan'
      AND (status IN ('Disetujui', 'Ditolak') OR tipe_lembur = 'Penugasan');
  `);

  isLemburInitialized = true;
}

export function getCutoffPeriodRange(monthYear: string): {
  readonly startStr: string;
  readonly endStr: string;
} {
  const [yStr, mStr] = monthYear.split("-");
  const year = parseInt(yStr, 10);
  const month = parseInt(mStr, 10);
  const pad2 = (n: number) => String(n).padStart(2, "0");

  const startDate = new Date(year, month - 2, 26);
  const endDate = new Date(year, month - 1, 25);

  return {
    startStr: `${startDate.getFullYear()}-${pad2(startDate.getMonth() + 1)}-${pad2(
      startDate.getDate()
    )}`,
    endStr: `${endDate.getFullYear()}-${pad2(endDate.getMonth() + 1)}-${pad2(
      endDate.getDate()
    )}`,
  };
}
