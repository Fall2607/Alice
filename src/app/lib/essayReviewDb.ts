import pool from "@/app/lib/db";

let ensuredPromise: Promise<void> | null = null;

export async function ensureEssayReviewColumns(): Promise<void> {
  if (!ensuredPromise) {
    ensuredPromise = (async () => {
      await pool.query(`
        ALTER TABLE public.essay_test_results
          ADD COLUMN IF NOT EXISTS koor_score NUMERIC(5,2),
          ADD COLUMN IF NOT EXISTS koor_decision VARCHAR(20),
          ADD COLUMN IF NOT EXISTS koor_notes TEXT,
          ADD COLUMN IF NOT EXISTS koor_question_notes JSONB,
          ADD COLUMN IF NOT EXISTS koor_reviewed_by_karyawan_id UUID,
          ADD COLUMN IF NOT EXISTS koor_reviewed_by_name VARCHAR(200),
          ADD COLUMN IF NOT EXISTS koor_reviewed_at TIMESTAMP,
          ADD COLUMN IF NOT EXISTS spv_score NUMERIC(5,2),
          ADD COLUMN IF NOT EXISTS spv_decision VARCHAR(20),
          ADD COLUMN IF NOT EXISTS spv_notes TEXT,
          ADD COLUMN IF NOT EXISTS spv_question_notes JSONB,
          ADD COLUMN IF NOT EXISTS spv_reviewed_by_karyawan_id UUID,
          ADD COLUMN IF NOT EXISTS spv_reviewed_by_name VARCHAR(200),
          ADD COLUMN IF NOT EXISTS spv_reviewed_at TIMESTAMP;
      `);
    })().catch((err) => {
      ensuredPromise = null;
      throw err;
    });
  }
  return ensuredPromise;
}

export type EssayReviewerLayer = "KOOR" | "SPV";

export function detectDefaultReviewerLayer(roleName?: string | null): EssayReviewerLayer {
  const lower = (roleName || "").toLowerCase();
  if (
    lower.includes("supervisor") ||
    lower.includes("spv") ||
    lower.includes("direktur") ||
    lower.includes("wadir") ||
    lower.includes("manager") ||
    lower.includes("manajer") ||
    lower.includes("kabid")
  ) {
    return "SPV";
  }
  return "KOOR";
}
