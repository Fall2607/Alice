import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import type { KaryawanKontrakItem } from "@/app/data/penilaianKinerjaData";
import {
  ensureEvaluasiRecords,
  ensureKontrakEvaluasiTables,
} from "@/app/lib/kontrakEvaluasiDb";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface KontrakDbRow {
  readonly id: string;
  readonly nip: string | null;
  readonly nama_lengkap: string;
  readonly profesi: string | null;
  readonly nama_departemen: string | null;
  readonly nama_level: string | null;
  readonly tanggal_masuk: string | null;
  readonly tanggal_habis_kontrak: string;
  readonly sisa_hari: number;
  readonly has_subordinates: boolean;
  readonly atasan_nama: string | null;
  readonly atasan_email: string | null;
  readonly atasan_level: string | null;
  readonly atasan_departemen: string | null;
  readonly evaluasi_id: string | null;
  readonly magic_token: string | null;
  readonly status_penilaian: string | null;
  readonly status_kirim_link: string | null;
  readonly tgl_kirim_link: string | null;
  readonly tgl_dinilai: string | null;
  readonly dinilai_oleh_nama: string | null;
  readonly sumber_penilaian: string | null;
  readonly scores: Record<string, number> | null;
  readonly total_skor: number | null;
  readonly indeks_prestasi: string | number | null;
  readonly norma: string | number | null;
  readonly kategori_norma: string | null;
  readonly rekomendasi_utama: string | null;
  readonly kontrak_tahun: number | null;
  readonly kelebihan: string | null;
  readonly kekurangan: string | null;
  readonly pelatihan: string | null;
  readonly catatan_saran: string | null;
  readonly is_ditindaklanjuti: boolean | null;
  readonly ditindaklanjuti_at: string | null;
  readonly keputusan_hrd: string | null;
  readonly catatan_hrd: string | null;
}

function normalizeLevel(
  namaLevel: string | null
): KaryawanKontrakItem["level"] {
  const levelText = (namaLevel || "").trim();
  if (/spv|supervisor/i.test(levelText)) return "SPV";
  if (/koor/i.test(levelText)) return "Koordinator";
  if (/kanit|kepala unit|kepala ruang/i.test(levelText)) return "Kanit";
  if (/manajer|manager|kabid|direktur/i.test(levelText)) return "Manager";
  return "Staff";
}

function formatRekomendasiDetail(
  tipe: string | null,
  kontrakTahun: number | null
): string {
  switch (tipe) {
    case "KONTRAK":
      return `Perpanjang Kontrak (${kontrakTahun || 1} Tahun)`;
    case "TETAP":
      return "Diangkat Menjadi Karyawan Tetap";
    case "MUTASI":
      return "Direkomendasikan Mutasi Unit Kerja";
    case "PROMOSI":
      return "Direkomendasikan Promosi Jabatan";
    case "DEMOSI":
      return "Direkomendasikan Demosi";
    case "TIDAK_LANJUT":
      return "Tidak Dilanjutkan Kontraknya";
    default:
      return "-";
  }
}

function mapRowToKontrakItem(row: KontrakDbRow): KaryawanKontrakItem {
  const unitName = row.nama_departemen || "-";
  const penilaiJabatan =
    [row.atasan_level, row.atasan_departemen].filter(Boolean).join(" • ") || "-";

  const statusPenilaian: KaryawanKontrakItem["statusPenilaian"] =
    row.status_penilaian === "SELESAI" ? "SELESAI" : "BELUM_DINILAI";

  const statusKirimLink: KaryawanKontrakItem["statusKirimLink"] =
    row.status_kirim_link === "TERKIRIM" ? "TERKIRIM" : "BELUM_DIKIRIM";

  const hasHasil =
    statusPenilaian === "SELESAI" &&
    row.total_skor !== null &&
    row.rekomendasi_utama !== null;

  return {
    id: row.id,
    nip: row.nip || "-",
    nama_lengkap: row.nama_lengkap,
    departemen: unitName,
    unit: unitName,
    jabatan: row.profesi || row.nama_level || "-",
    level: normalizeLevel(row.nama_level),
    hasSubordinates: Boolean(row.has_subordinates),
    tgl_mulai_kontrak: row.tanggal_masuk || "-",
    tgl_selesai_kontrak: row.tanggal_habis_kontrak,
    sisa_hari: Number(row.sisa_hari),
    penilai: {
      nama: row.atasan_nama || "Belum ditentukan",
      jabatan: penilaiJabatan,
      email: row.atasan_email || "",
      level: row.atasan_level || "-",
    },
    statusPenilaian,
    statusKirimLink,
    evaluasiId: row.evaluasi_id || undefined,
    magicLinkToken: row.magic_token || row.id,
    tgl_kirim_link: row.tgl_kirim_link || undefined,
    tgl_dinilai: row.tgl_dinilai || undefined,
    dinilaiOlehNama: row.dinilai_oleh_nama || undefined,
    sumberPenilaian: row.sumber_penilaian || undefined,
    isDitindaklanjuti: Boolean(row.is_ditindaklanjuti),
    ditindaklanjutiAt: row.ditindaklanjuti_at || undefined,
    keputusanHrd: row.keputusan_hrd || undefined,
    catatanHrd: row.catatan_hrd || undefined,
    hasil: hasHasil
      ? {
          totalSkor: Number(row.total_skor),
          indeksPrestasi: Number(row.indeks_prestasi || 0),
          norma: Number(row.norma || 0),
          kategoriNorma: (row.kategori_norma || "BAIK") as
            | "KURANG"
            | "CUKUP"
            | "BAIK"
            | "EXCELENT",
          scores: row.scores || undefined,
          kontrakTahun: row.kontrak_tahun || 1,
          kelebihan: row.kelebihan || undefined,
          kekurangan: row.kekurangan || undefined,
          pelatihan: row.pelatihan || undefined,
          catatanSaran: row.catatan_saran || undefined,
          rekomendasi: {
            tipe: row.rekomendasi_utama as NonNullable<
              KaryawanKontrakItem["hasil"]
            >["rekomendasi"]["tipe"],
            detail: formatRekomendasiDetail(
              row.rekomendasi_utama,
              row.kontrak_tahun
            ),
          },
        }
      : undefined,
  };
}

const BASE_SELECT_QUERY = `
  SELECT
    k.id,
    k.nip,
    k.nama_lengkap,
    k.profesi,
    d.nama_departemen,
    lj.nama_level,
    TO_CHAR(k.tanggal_masuk, 'YYYY-MM-DD') AS tanggal_masuk,
    TO_CHAR(k.tanggal_habis_kontrak, 'YYYY-MM-DD') AS tanggal_habis_kontrak,
    (k.tanggal_habis_kontrak - (NOW() AT TIME ZONE 'Asia/Jakarta')::date)::int AS sisa_hari,
    EXISTS (
      SELECT 1 FROM karyawan sub
      WHERE sub.atasan_id = k.id AND sub.is_active = true
    ) AS has_subordinates,
    atasan.nama_lengkap AS atasan_nama,
    atasan.email AS atasan_email,
    alj.nama_level AS atasan_level,
    ad.nama_departemen AS atasan_departemen,
    ek.id AS evaluasi_id,
    ek.magic_token,
    ek.status_penilaian,
    ek.status_kirim_link,
    ek.tgl_kirim_link::text AS tgl_kirim_link,
    ek.tgl_dinilai::text AS tgl_dinilai,
    ek.dinilai_oleh_nama,
    ek.sumber_penilaian,
    ek.scores,
    ek.total_skor,
    ek.indeks_prestasi,
    ek.norma,
    ek.kategori_norma,
    ek.rekomendasi_utama,
    ek.kontrak_tahun,
    ek.kelebihan,
    ek.kekurangan,
    ek.pelatihan,
    ek.catatan_saran,
    ek.is_ditindaklanjuti,
    ek.ditindaklanjuti_at::text AS ditindaklanjuti_at,
    ek.keputusan_hrd,
    ek.catatan_hrd
  FROM karyawan k
  LEFT JOIN jabatan j ON k.jabatan_id = j.id
  LEFT JOIN departemen d ON j.departemen_id = d.id
  LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
  LEFT JOIN karyawan atasan ON k.atasan_id = atasan.id
  LEFT JOIN jabatan aj ON atasan.jabatan_id = aj.id
  LEFT JOIN departemen ad ON aj.departemen_id = ad.id
  LEFT JOIN level_jabatan alj ON aj.level_jabatan_id = alj.id
  LEFT JOIN evaluasi_kontrak ek
    ON ek.karyawan_id = k.id
   AND ek.tanggal_habis_kontrak = k.tanggal_habis_kontrak
`;

async function hydrateMissingTokens(rows: KontrakDbRow[]): Promise<boolean> {
  const missing = rows
    .filter((r) => !r.magic_token && r.tanggal_habis_kontrak)
    .map((r) => ({
      karyawanId: r.id,
      tanggalHabisKontrak: r.tanggal_habis_kontrak,
    }));

  if (missing.length === 0) return false;
  await ensureEvaluasiRecords(missing);
  return true;
}

export async function GET(request: NextRequest) {
  try {
    await ensureKontrakEvaluasiTables();

    const tokenParam = request.nextUrl.searchParams.get("token");
    const idParam = request.nextUrl.searchParams.get("id");

    // 1. Lookup by Magic Token (or ?id=... for backward compatibility)
    if (tokenParam !== null || idParam !== null) {
      const rawIdentifier = (tokenParam ?? idParam ?? "").trim();
      if (!rawIdentifier) {
        return NextResponse.json(
          { message: "Token atau ID evaluasi wajib diisi." },
          { status: 400 }
        );
      }

      const isUuid = UUID_REGEX.test(rawIdentifier);
      const whereClause = isUuid
        ? `(ek.magic_token = $1 OR k.id = $1::uuid)`
        : `ek.magic_token = $1`;

      const fetchSingle = () =>
        pool.query<KontrakDbRow>(
          `${BASE_SELECT_QUERY}
           WHERE ${whereClause}
             AND k.is_active = true
             AND k.tanggal_keluar IS NULL
             AND k.tanggal_habis_kontrak IS NOT NULL
           LIMIT 1`,
          [rawIdentifier]
        );

      let singleRes = await fetchSingle();

      if (singleRes.rows.length === 0) {
        // Juga cek apakah token pernah dipakai di periode kontrak lama yang sudah diperpanjang
        const historicalRes = await pool.query<KontrakDbRow>(
          `${BASE_SELECT_QUERY.replace(
            "AND ek.tanggal_habis_kontrak = k.tanggal_habis_kontrak",
            ""
          )}
           WHERE ek.magic_token = $1
           LIMIT 1`,
          [rawIdentifier]
        );
        if (historicalRes.rows.length > 0) {
          return NextResponse.json(mapRowToKontrakItem(historicalRes.rows[0]), {
            status: 200,
          });
        }

        return NextResponse.json(
          { message: "Data kontrak pegawai atau tautan evaluasi tidak ditemukan." },
          { status: 404 }
        );
      }

      if (await hydrateMissingTokens(singleRes.rows)) {
        singleRes = await fetchSingle();
      }

      return NextResponse.json(mapRowToKontrakItem(singleRes.rows[0]), {
        status: 200,
      });
    }

    // 2. Scoped Superior / Leader Query
    const superiorParam =
      request.nextUrl.searchParams.get("superior_id") ||
      request.nextUrl.searchParams.get("superiorId");

    if (superiorParam !== null && superiorParam.trim() !== "") {
      const cleanedSuperiorId = superiorParam.trim();
      if (!UUID_REGEX.test(cleanedSuperiorId)) {
        return NextResponse.json(
          { message: "Format ID atasan tidak valid." },
          { status: 400 }
        );
      }

      const fetchScoped = () =>
        pool.query<KontrakDbRow>(
          `WITH RECURSIVE subordinates AS (
             SELECT id FROM karyawan WHERE atasan_id = $1
             UNION
             SELECT k.id FROM karyawan k
             INNER JOIN subordinates s ON s.id = k.atasan_id
           )
           ${BASE_SELECT_QUERY}
           WHERE k.id IN (SELECT id FROM subordinates)
             AND k.is_active = true
             AND k.tanggal_keluar IS NULL
             AND k.tanggal_habis_kontrak IS NOT NULL
             AND k.tanggal_habis_kontrak <= ((NOW() AT TIME ZONE 'Asia/Jakarta')::date + INTERVAL '1 month')::date
           ORDER BY k.tanggal_habis_kontrak ASC, k.nama_lengkap ASC`,
          [cleanedSuperiorId]
        );

      let scopedRes = await fetchScoped();
      if (await hydrateMissingTokens(scopedRes.rows)) {
        scopedRes = await fetchScoped();
      }

      return NextResponse.json(scopedRes.rows.map(mapRowToKontrakItem), {
        status: 200,
      });
    }

    // 3. HC / Admin Full Monitoring Query (<= 1 month ahead + expired)
    const fetchAll = () =>
      pool.query<KontrakDbRow>(
        `${BASE_SELECT_QUERY}
         WHERE k.is_active = true
           AND k.tanggal_keluar IS NULL
           AND k.tanggal_habis_kontrak IS NOT NULL
           AND k.tanggal_habis_kontrak <= ((NOW() AT TIME ZONE 'Asia/Jakarta')::date + INTERVAL '1 month')::date
         ORDER BY k.tanggal_habis_kontrak ASC, k.nama_lengkap ASC`
      );

    let listRes = await fetchAll();
    if (await hydrateMissingTokens(listRes.rows)) {
      listRes = await fetchAll();
    }

    return NextResponse.json(listRes.rows.map(mapRowToKontrakItem), {
      status: 200,
    });
  } catch (error) {
    console.error("GET /api/karyawan/kontrak error:", error);
    return NextResponse.json(
      {
        message: "Gagal memuat data kontrak pegawai.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
