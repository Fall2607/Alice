import pool from "@/app/lib/db";

let ensuredPromise: Promise<void> | null = null;

export const STAGE_INVITATION_RESPONSE = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  DECLINED: "DECLINED",
} as const;

export type StageInvitationResponse =
  (typeof STAGE_INVITATION_RESPONSE)[keyof typeof STAGE_INVITATION_RESPONSE];

export interface StageInvitationRecord {
  id: string;
  candidate_id: string;
  job_opening_id: string;
  stage: "INTERVIEW_AWAL" | "TEST_PRAKTEK" | "INTERVIEW_LANJUTAN" | "MCU";
  mode: "OFFLINE" | "ONLINE";
  scheduled_date: string;
  scheduled_time: string;
  meeting_link: string | null;
  token: string;
  response: StageInvitationResponse;
  responded_at: string | null;
  link_email_sent_at: string | null;
}

export async function ensureStageInvitationsTable(): Promise<void> {
  if (!ensuredPromise) {
    ensuredPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS public.recruitment_stage_invitations (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          candidate_id UUID NOT NULL,
          job_opening_id UUID NOT NULL,
          stage VARCHAR(32) NOT NULL,
          mode VARCHAR(16) NOT NULL,
          scheduled_date DATE NOT NULL,
          scheduled_time VARCHAR(16) NOT NULL,
          meeting_link TEXT,
          token UUID NOT NULL UNIQUE,
          response VARCHAR(16) NOT NULL DEFAULT 'PENDING',
          responded_at TIMESTAMP,
          link_email_sent_at TIMESTAMP,
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_rsi_candidate_job
          ON public.recruitment_stage_invitations (candidate_id, job_opening_id, created_at DESC);
      `);
    })().catch((err) => {
      ensuredPromise = null;
      throw err;
    });
  }
  return ensuredPromise;
}
