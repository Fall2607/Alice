import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import type { KaryawanKontrakItem } from "@/app/data/penilaianKinerjaData";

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

function mapRowToKontrakItem(row: KontrakDbRow): KaryawanKontrakItem {
  const unitName = row.nama_departemen || "-";
  const penilaiJabatan =
    [row.atasan_level, row.atasan_departemen].filter(Boolean).join(" • ") || "-";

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
    statusPenilaian: "BELUM_DIKIRIM",
    magicLinkToken: row.id,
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
    ad.nama_departemen AS atasan_departemen
  FROM karyawan k
  LEFT JOIN jabatan j ON k.jabatan_id = j.id
  LEFT JOIN departemen d ON j.departemen_id = d.id
  LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
  LEFT JOIN karyawan atasan ON k.atasan_id = atasan.id
  LEFT JOIN jabatan aj ON atasan.jabatan_id = aj.id
  LEFT JOIN departemen ad ON aj.departemen_id = ad.id
  LEFT JOIN level_jabatan alj ON aj.level_jabatan_id = alj.id
`;

export async function GET(request: NextRequest) {
  try {
    const idParam = request.nextUrl.searchParams.get("id");

    if (idParam !== null) {
      const cleanedId = idParam.trim();
      if (!UUID_REGEX.test(cleanedId)) {
        return NextResponse.json(
          { message: "Format ID kontrak pegawai tidak valid." },
          { status: 400 }
        );
      }

      const singleRes = await pool.query<KontrakDbRow>(
        `${BASE_SELECT_QUERY}
         WHERE k.id = $1
           AND k.is_active = true
           AND k.tanggal_keluar IS NULL
           AND k.tanggal_habis_kontrak IS NOT NULL
         LIMIT 1`,
        [cleanedId]
      );

      if (singleRes.rows.length === 0) {
        return NextResponse.json(
          { message: "Data kontrak pegawai tidak ditemukan." },
          { status: 404 }
        );
      }

      return NextResponse.json(mapRowToKontrakItem(singleRes.rows[0]), {
        status: 200,
      });
    }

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

      const scopedRes = await pool.query<KontrakDbRow>(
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

      return NextResponse.json(scopedRes.rows.map(mapRowToKontrakItem), {
        status: 200,
      });
    }

    // Rentang monitoring: kontrak yang sudah habis (< hari ini) dan akan habis <= 1 bulan ke depan (WIB)
    const listRes = await pool.query<KontrakDbRow>(
      `${BASE_SELECT_QUERY}
       WHERE k.is_active = true
         AND k.tanggal_keluar IS NULL
         AND k.tanggal_habis_kontrak IS NOT NULL
         AND k.tanggal_habis_kontrak <= ((NOW() AT TIME ZONE 'Asia/Jakarta')::date + INTERVAL '1 month')::date
       ORDER BY k.tanggal_habis_kontrak ASC, k.nama_lengkap ASC`
    );

    const mappedRows = listRes.rows.map(mapRowToKontrakItem);
    return NextResponse.json(mappedRows, { status: 200 });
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
