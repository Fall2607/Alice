import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";

export const dynamic = "force-dynamic";

interface EmployeeOption {
  readonly id: string;
  readonly nama_lengkap: string;
  readonly nip: string | null;
  readonly nama_level: string | null;
  readonly nama_jabatan: string | null;
  readonly nama_departemen: string | null;
}

function generateDateRange(tanggalMulai: string, tanggalSelesai: string): string[] {
  const dates: string[] = [];
  const start = new Date(`${tanggalMulai}T00:00:00`);
  const end = new Date(`${tanggalSelesai}T00:00:00`);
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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const karyawanId = searchParams.get("karyawan_id");
    const targetKaryawanId = searchParams.get("target_karyawan_id");
    const tanggalMulai = searchParams.get("tanggal_mulai");
    const tanggalSelesai = searchParams.get("tanggal_selesai");
    const suratSakitId = searchParams.get("surat_sakit_id");

    if (!karyawanId) {
      return NextResponse.json(
        { message: "Parameter karyawan_id wajib diisi." },
        { status: 400 }
      );
    }

    const selfRes = await pool.query(
      `SELECT
        k.id,
        k.nama_lengkap,
        k.nip,
        j.departemen_id,
        d.nama_departemen,
        lj.nama_level AS nama_jabatan,
        lj.nama_level
       FROM karyawan k
       LEFT JOIN jabatan j ON k.jabatan_id = j.id
       LEFT JOIN departemen d ON j.departemen_id = d.id
       LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
       WHERE k.id = $1
       LIMIT 1`,
      [karyawanId]
    );

    if (selfRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Data karyawan tidak ditemukan." },
        { status: 404 }
      );
    }

    const selfRow = selfRes.rows[0];
    const levelLower = (selfRow.nama_level || "").toLowerCase();

    const isWadirOrDirektur =
      levelLower.includes("direktur") || levelLower.includes("wadir");
    const isSupervisor =
      !isWadirOrDirektur &&
      (levelLower.includes("supervisor") || levelLower.includes("spv"));
    const isKoordinator =
      !isWadirOrDirektur &&
      (levelLower.includes("koordinator") || levelLower.includes("koor"));

    const canReportSubordinates = isSupervisor || isKoordinator;
    const roleScope: "supervisor" | "koordinator" | "self" = isSupervisor
      ? "supervisor"
      : isKoordinator
      ? "koordinator"
      : "self";

    let subordinates: EmployeeOption[] = [];
    let delegationCandidates: EmployeeOption[] = [];

    if (isKoordinator) {
      const subRes = await pool.query(
        `SELECT
          k.id,
          k.nama_lengkap,
          k.nip,
          lj.nama_level,
          lj.nama_level AS nama_jabatan,
          d.nama_departemen
         FROM karyawan k
         LEFT JOIN jabatan j ON k.jabatan_id = j.id
         LEFT JOIN departemen d ON j.departemen_id = d.id
         LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
         WHERE k.atasan_id = $1
           AND k.id <> $1
         ORDER BY k.nama_lengkap ASC`,
        [karyawanId]
      );
      subordinates = subRes.rows;
    } else if (isSupervisor) {
      const subRes = await pool.query(
        `WITH RECURSIVE subordinates AS (
          SELECT id FROM karyawan WHERE atasan_id = $1
          UNION
          SELECT k.id FROM karyawan k
          INNER JOIN subordinates s ON s.id = k.atasan_id
        ),
        delegated_karyawan AS (
          SELECT k.id FROM karyawan k
          INNER JOIN jabatan j ON k.jabatan_id = j.id
          INNER JOIN schedule_delegations sd ON j.departemen_id = sd.departemen_id
          WHERE sd.karyawan_id = $1
        )
        SELECT DISTINCT
          k.id,
          k.nama_lengkap,
          k.nip,
          lj.nama_level,
          lj.nama_level AS nama_jabatan,
          d.nama_departemen
        FROM karyawan k
        LEFT JOIN jabatan j ON k.jabatan_id = j.id
        LEFT JOIN departemen d ON j.departemen_id = d.id
        LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
        WHERE k.id IN (
          SELECT id FROM subordinates
          UNION
          SELECT id FROM delegated_karyawan
        )
          AND k.id <> $1
        ORDER BY k.nama_lengkap ASC`,
        [karyawanId]
      );
      subordinates = subRes.rows;
    }

    if (canReportSubordinates || suratSakitId) {
      const candRes = await pool.query(
        `SELECT DISTINCT
          k.id,
          k.nama_lengkap,
          k.nip,
          lj.nama_level,
          lj.nama_level AS nama_jabatan,
          d.nama_departemen
         FROM karyawan k
         LEFT JOIN jabatan j ON k.jabatan_id = j.id
         LEFT JOIN departemen d ON j.departemen_id = d.id
         LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
         WHERE (
           ($1::uuid IS NOT NULL AND j.departemen_id = $1)
           OR k.id = ANY($2::uuid[])
         )
         ORDER BY k.nama_lengkap ASC`,
        [
          selfRow.departemen_id || null,
          subordinates.map((s) => s.id),
        ]
      );
      delegationCandidates = candRes.rows;
    }

    let shiftCoverage: {
      datesWithShift: Array<{
        tanggal: string;
        nama_shift: string;
        jam_masuk: string;
        jam_keluar: string;
        is_cross_day: boolean;
      }>;
      datesWithoutShift: string[];
    } | null = null;

    if (targetKaryawanId && tanggalMulai && tanggalSelesai) {
      const dateArray = generateDateRange(tanggalMulai, tanggalSelesai);
      if (dateArray.length > 0) {
        const placeholders = dateArray.map((_, i) => `$${i + 2}`).join(", ");
        const shiftRes = await pool.query(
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
             AND s.jam_masuk IS NOT NULL
             AND s.jam_keluar IS NOT NULL`,
          [targetKaryawanId, ...dateArray]
        );

        const shiftMap = new Map<
          string,
          {
            tanggal: string;
            nama_shift: string;
            jam_masuk: string;
            jam_keluar: string;
            is_cross_day: boolean;
          }
        >();

        if (suratSakitId) {
          const skdBackupRes = await pool.query(
            `SELECT backup_jadwal FROM pengajuan_surat_sakit WHERE id = $1 LIMIT 1`,
            [suratSakitId]
          );
          const rawBackup = skdBackupRes.rows[0]?.backup_jadwal;
          const backupRows = Array.isArray(rawBackup) ? rawBackup : [];
          const shiftIds = Array.from(
            new Set(
              backupRows
                .map((b: { shift_id?: number }) => Number(b.shift_id))
                .filter((id: number) => !isNaN(id))
            )
          );
          if (shiftIds.length > 0) {
            const metaRes = await pool.query(
              `SELECT id, nama_shift, jam_masuk::text AS jam_masuk, jam_keluar::text AS jam_keluar, COALESCE(is_cross_day, false) AS is_cross_day
               FROM shift WHERE id = ANY($1::int[])`,
              [shiftIds]
            );
            const metaMap = new Map<number, (typeof metaRes.rows)[number]>();
            for (const row of metaRes.rows) metaMap.set(Number(row.id), row);
            for (const b of backupRows as Array<{ tanggal: string; shift_id: number }>) {
              const meta = metaMap.get(Number(b.shift_id));
              if (meta && meta.jam_masuk && meta.jam_keluar) {
                shiftMap.set(b.tanggal, {
                  tanggal: b.tanggal,
                  nama_shift: meta.nama_shift,
                  jam_masuk: meta.jam_masuk,
                  jam_keluar: meta.jam_keluar,
                  is_cross_day: Boolean(meta.is_cross_day),
                });
              }
            }
          }
        }

        for (const row of shiftRes.rows) {
          if (!shiftMap.has(row.tanggal)) {
            shiftMap.set(row.tanggal, row);
          }
        }

        const datesWithShift = dateArray
          .map((d) => shiftMap.get(d))
          .filter((item): item is NonNullable<typeof item> => Boolean(item));
        const datesWithoutShift = dateArray.filter((d) => !shiftMap.has(d));

        shiftCoverage = {
          datesWithShift,
          datesWithoutShift,
        };
      }
    }

    return NextResponse.json({
      self: {
        id: selfRow.id,
        nama_lengkap: selfRow.nama_lengkap,
        nip: selfRow.nip,
        nama_level: selfRow.nama_level,
        nama_jabatan: selfRow.nama_jabatan,
        nama_departemen: selfRow.nama_departemen,
      },
      roleScope,
      canReportSubordinates,
      subordinates,
      delegationCandidates,
      shiftCoverage,
    });
  } catch (error) {
    console.error("GET /api/surat-sakit/options error:", error);
    return NextResponse.json(
      {
        message: "Gagal memuat opsi pelaporan surat sakit.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
