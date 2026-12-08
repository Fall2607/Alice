import crypto from "crypto";
import pool from "@/app/lib/db";

let schemaPromise: Promise<void> | null = null;

export function generateEvaluasiMagicToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export async function ensureKontrakEvaluasiTables(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS evaluasi_kontrak (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          karyawan_id UUID NOT NULL REFERENCES karyawan(id) ON DELETE CASCADE,
          tanggal_habis_kontrak DATE NOT NULL,
          magic_token VARCHAR(128) UNIQUE NOT NULL,
          status_penilaian VARCHAR(30) NOT NULL DEFAULT 'BELUM_DINILAI',
          status_kirim_link VARCHAR(30) NOT NULL DEFAULT 'BELUM_DIKIRIM',
          tgl_kirim_link TIMESTAMP,
          tgl_dinilai TIMESTAMP,
          dinilai_oleh_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
          dinilai_oleh_nama VARCHAR(200),
          sumber_penilaian VARCHAR(30),
          scores JSONB,
          total_skor INT,
          indeks_prestasi NUMERIC(6,2),
          norma NUMERIC(6,2),
          kategori_norma VARCHAR(30),
          rekomendasi_utama VARCHAR(40),
          kontrak_tahun INT DEFAULT 1,
          kelebihan TEXT,
          kekurangan TEXT,
          pelatihan TEXT,
          catatan_saran TEXT,
          is_ditindaklanjuti BOOLEAN NOT NULL DEFAULT FALSE,
          ditindaklanjuti_oleh_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
          ditindaklanjuti_at TIMESTAMP,
          keputusan_hrd VARCHAR(50),
          catatan_hrd TEXT,
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
          UNIQUE (karyawan_id, tanggal_habis_kontrak)
        );

        CREATE INDEX IF NOT EXISTS idx_evaluasi_kontrak_token
          ON evaluasi_kontrak(magic_token);
        CREATE INDEX IF NOT EXISTS idx_evaluasi_kontrak_karyawan
          ON evaluasi_kontrak(karyawan_id, tanggal_habis_kontrak);

        CREATE TABLE IF NOT EXISTS riwayat_kontrak (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          karyawan_id UUID NOT NULL REFERENCES karyawan(id) ON DELETE CASCADE,
          evaluasi_id UUID REFERENCES evaluasi_kontrak(id) ON DELETE SET NULL,
          jenis_keputusan VARCHAR(50) NOT NULL,
          tanggal_kontrak_lama DATE,
          tanggal_kontrak_baru DATE,
          durasi_tahun NUMERIC(4,1),
          catatan TEXT,
          diproses_oleh_id UUID REFERENCES karyawan(id) ON DELETE SET NULL,
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_riwayat_kontrak_karyawan
          ON riwayat_kontrak(karyawan_id, created_at DESC);
      `);
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }

  return schemaPromise;
}

export async function ensureEvaluasiRecords(
  items: ReadonlyArray<{ karyawanId: string; tanggalHabisKontrak: string }>
): Promise<void> {
  if (items.length === 0) return;

  const karyawanIds: string[] = [];
  const tanggalList: string[] = [];
  const tokens: string[] = [];

  for (const item of items) {
    karyawanIds.push(item.karyawanId);
    tanggalList.push(item.tanggalHabisKontrak);
    tokens.push(generateEvaluasiMagicToken());
  }

  await pool.query(
    `INSERT INTO evaluasi_kontrak (karyawan_id, tanggal_habis_kontrak, magic_token)
     SELECT * FROM UNNEST($1::uuid[], $2::date[], $3::varchar[])
     ON CONFLICT (karyawan_id, tanggal_habis_kontrak) DO NOTHING`,
    [karyawanIds, tanggalList, tokens]
  );
}
