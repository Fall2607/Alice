import pool from "@/app/lib/db";

let ensuredPromise: Promise<void> | null = null;

export async function ensureInterviewAwalColumns(): Promise<void> {
  if (!ensuredPromise) {
    ensuredPromise = (async () => {
      await pool.query(`
        ALTER TABLE public.application_status
          ADD COLUMN IF NOT EXISTS interview_awal_mode VARCHAR(20),
          ADD COLUMN IF NOT EXISTS interview_awal_date DATE,
          ADD COLUMN IF NOT EXISTS interview_awal_time VARCHAR(20),
          ADD COLUMN IF NOT EXISTS interview_awal_link TEXT,
          ADD COLUMN IF NOT EXISTS interview_awal_sent_at TIMESTAMP;
      `);
    })().catch((err) => {
      ensuredPromise = null;
      throw err;
    });
  }
  return ensuredPromise;
}
