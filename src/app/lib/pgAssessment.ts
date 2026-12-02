import { Pool, PoolClient } from "pg";
import pool from "@/app/lib/db";
import {
  getMedicalPgPackageByJobName,
  type MedicalPgPackage,
  type MedicalPgPackageKey,
} from "@/app/data/tests/medicalPgData";

type Queryable = Pool | PoolClient;

export interface ActivePgBundleInfo {
  readonly packageKey: MedicalPgPackageKey;
  readonly title: string;
  readonly subtitle: string;
  readonly durasiMenit: number;
  readonly questionCount: number;
}

let isPgTableInitialized = false;

export async function ensurePgTestResultsTable(db: Queryable = pool): Promise<void> {
  if (isPgTableInitialized) return;

  await db.query(`
    CREATE TABLE IF NOT EXISTS public.pg_test_results (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      assessment_id UUID NOT NULL UNIQUE,
      package_key VARCHAR(50) NOT NULL,
      package_title VARCHAR(255) NOT NULL,
      total_questions INT NOT NULL,
      correct_count INT NOT NULL,
      score NUMERIC(5,2) NOT NULL,
      section_scores JSONB,
      answers JSONB NOT NULL,
      time_spent_seconds INT NOT NULL DEFAULT 0,
      started_at TIMESTAMPTZ,
      submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_pg_test_results_assessment_id
      ON public.pg_test_results(assessment_id);
  `);

  isPgTableInitialized = true;
}

/**
 * Menentukan paket Tes PG eksklusif (Perawat Pelaksana / Bidan) berdasarkan job_opening_id.
 */
export async function getActivePgPackageForOpening(
  jobOpeningId: string | null | undefined,
  db: Queryable = pool
): Promise<{ config: ActivePgBundleInfo; pkg: MedicalPgPackage } | null> {
  if (!jobOpeningId) return null;

  const res = await db.query(
    `SELECT j.nama_job
     FROM public.job_openings jo
     INNER JOIN public.job j ON j.id = jo.job_id
     WHERE jo.id = $1
     LIMIT 1`,
    [jobOpeningId]
  );

  if (res.rows.length === 0) return null;

  const pkg = getMedicalPgPackageByJobName(res.rows[0].nama_job);
  if (!pkg) return null;

  return {
    pkg,
    config: {
      packageKey: pkg.packageKey,
      title: pkg.title,
      subtitle: pkg.subtitle,
      durasiMenit: pkg.durationMinutes,
      questionCount: pkg.questions.length,
    },
  };
}
