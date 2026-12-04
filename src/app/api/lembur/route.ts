import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import {
  ensureLemburColumns,
  getCutoffPeriodRange,
} from "@/app/lib/lemburService";

export const dynamic = "force-dynamic";

// GET /api/lembur
export async function GET(request: NextRequest) {
  try {
    await ensureLemburColumns();

    const { searchParams } = new URL(request.url);
    const karyawanId = searchParams.get("karyawan_id");
    const includeAssigned =
      searchParams.get("include_assigned") === "true" ||
      searchParams.get("include_assigned") === "1";
    const atasanId = searchParams.get("atasan_id");
    const status = searchParams.get("status");
    const stage = searchParams.get("stage");
    const month = searchParams.get("month");

    let query = `
      SELECT
        pl.id,
        TO_CHAR(pl.tanggal_pengajuan, 'YYYY-MM-DD') AS tanggal_pengajuan,
        TO_CHAR(pl.tanggal_lembur, 'YYYY-MM-DD') AS tanggal_lembur,
        pl.jam_mulai,
        pl.jam_selesai,
        pl.kegiatan,
        pl.tipe_lembur,
        pl.status,
        pl.approval_stage,
        pl.karyawan_id,
        pl.assigner_id,
        pl.approved_by_id,
        pl.atasan_approved_by_id,
        pl.atasan_approved_at,
        pl.hc_approved_by_id,
        pl.hc_approved_at,
        pl.rejected_by,
        pl.catatan_approval,
        pl.checkin_at,
        pl.checkin_lat,
        pl.checkin_lng,
        pl.checkin_foto,
        pl.checkout_at,
        pl.checkout_lat,
        pl.checkout_lng,
        pl.checkout_foto,
        k.nama_lengkap AS nama_karyawan,
        k.nip AS nip_karyawan,
        k.atasan_id,
        atasan.nama_lengkap AS nama_atasan,
        a.nama_lengkap AS nama_approver,
        asg.nama_lengkap AS nama_assigner,
        acc_atasan.nama_lengkap AS nama_acc_atasan,
        acc_hc.nama_lengkap AS nama_acc_hc,
        d.nama_departemen,
        lj.nama_level
      FROM pengajuan_lembur pl
      LEFT JOIN karyawan k ON pl.karyawan_id = k.id
      LEFT JOIN karyawan atasan ON k.atasan_id = atasan.id
      LEFT JOIN karyawan a ON pl.approved_by_id = a.id
      LEFT JOIN karyawan asg ON pl.assigner_id = asg.id
      LEFT JOIN karyawan acc_atasan ON pl.atasan_approved_by_id = acc_atasan.id
      LEFT JOIN karyawan acc_hc ON pl.hc_approved_by_id = acc_hc.id
      LEFT JOIN jabatan j ON k.jabatan_id = j.id
      LEFT JOIN departemen d ON j.departemen_id = d.id
      LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (karyawanId) {
      params.push(karyawanId);
      if (includeAssigned) {
        query += ` AND (pl.karyawan_id = $${params.length} OR pl.assigner_id = $${params.length})`;
      } else {
        query += ` AND pl.karyawan_id = $${params.length}`;
      }
    }

    if (atasanId) {
      params.push(atasanId);
      query += ` AND k.atasan_id = $${params.length}`;
    }

    if (status && status !== "Semua") {
      params.push(status);
      query += ` AND pl.status::text = $${params.length}`;
    }

    if (stage && stage !== "Semua") {
      params.push(stage);
      query += ` AND pl.approval_stage = $${params.length}`;
    }

    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const { startStr, endStr } = getCutoffPeriodRange(month);
      params.push(startStr, endStr);
      query += ` AND pl.tanggal_lembur >= $${params.length - 1}::date AND pl.tanggal_lembur <= $${params.length}::date`;
    }

    query += ` ORDER BY pl.tanggal_lembur DESC, pl.tanggal_pengajuan DESC, pl.jam_mulai DESC`;

    const result = await pool.query(query, params);
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Error fetching lembur:", error);
    return NextResponse.json(
      {
        message: "Gagal mengambil data lembur",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

// POST /api/lembur
// Mengirim pengajuan lembur mandiri ('Pengajuan') atau penugasan bawahan oleh Koor/SPV ('Penugasan')
export async function POST(request: NextRequest) {
  try {
    await ensureLemburColumns();

    const body = await request.json();
    const {
      karyawan_id,
      assigner_id,
      tanggal_lembur,
      jam_mulai,
      jam_selesai,
      kegiatan,
    } = body;

    if (!karyawan_id || !tanggal_lembur || !jam_mulai || !jam_selesai || !kegiatan) {
      return NextResponse.json(
        {
          message:
            "Semua field (karyawan_id, tanggal_lembur, jam_mulai, jam_selesai, kegiatan) wajib diisi.",
        },
        { status: 400 }
      );
    }

    const start = new Date(jam_mulai);
    const end = new Date(jam_selesai);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      return NextResponse.json(
        { message: "Jam selesai harus lebih besar dari jam mulai." },
        { status: 400 }
      );
    }

    const targetRes = await pool.query(
      `SELECT id, atasan_id FROM karyawan WHERE id = $1 LIMIT 1`,
      [karyawan_id]
    );
    if (targetRes.rows.length === 0) {
      return NextResponse.json(
        { message: "Data karyawan tidak ditemukan." },
        { status: 404 }
      );
    }

    const targetAtasanId: string | null = targetRes.rows[0].atasan_id;
    const effectiveAssignerId: string | null =
      assigner_id && assigner_id !== karyawan_id ? assigner_id : null;
    const isAssignment = Boolean(effectiveAssignerId);

    if (isAssignment && effectiveAssignerId) {
      const reporterRes = await pool.query(
        `SELECT lj.nama_level
         FROM karyawan k
         LEFT JOIN jabatan j ON k.jabatan_id = j.id
         LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
         WHERE k.id = $1
         LIMIT 1`,
        [effectiveAssignerId]
      );
      const levelLower = (reporterRes.rows[0]?.nama_level || "").toLowerCase();
      const isWadirOrDirektur =
        levelLower.includes("direktur") || levelLower.includes("wadir");
      const isSupervisor =
        !isWadirOrDirektur &&
        (levelLower.includes("supervisor") || levelLower.includes("spv"));
      const isKoordinator =
        !isWadirOrDirektur &&
        (levelLower.includes("koordinator") || levelLower.includes("koor"));

      if (!isSupervisor && !isKoordinator) {
        return NextResponse.json(
          {
            message:
              "Hanya Koordinator atau Supervisor yang dapat menugaskan lembur untuk bawahan.",
          },
          { status: 403 }
        );
      }

      if (isKoordinator && targetAtasanId !== effectiveAssignerId) {
        return NextResponse.json(
          {
            message:
              "Koordinator hanya dapat menugaskan lembur untuk staff bawahan langsung.",
          },
          { status: 403 }
        );
      }

      if (isSupervisor) {
        const hierarchyCheck = await pool.query(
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
          SELECT 1 FROM (
            SELECT id FROM subordinates UNION SELECT id FROM delegated_karyawan
          ) sub WHERE sub.id = $2 LIMIT 1`,
          [effectiveAssignerId, karyawan_id]
        );
        if (hierarchyCheck.rows.length === 0) {
          return NextResponse.json(
            {
              message:
                "Karyawan yang dipilih tidak berada di bawah hierarki Supervisor Anda.",
            },
            { status: 403 }
          );
        }
      }
    }

    const tipeLembur = isAssignment ? "Penugasan" : "Pengajuan";
    const approvalStage = isAssignment
      ? "Menunggu HC"
      : targetAtasanId
      ? "Menunggu Atasan"
      : "Menunggu HC";

    const insertRes = await pool.query(
      `INSERT INTO pengajuan_lembur (
        karyawan_id,
        assigner_id,
        tanggal_pengajuan,
        tanggal_lembur,
        jam_mulai,
        jam_selesai,
        kegiatan,
        tipe_lembur,
        status,
        approval_stage,
        atasan_approved_by_id,
        atasan_approved_at
      )
      VALUES (
        $1, $2, CURRENT_DATE, $3, $4, $5, $6,
        $7::tipe_lembur_enum, 'Pending'::status_approval_enum, $8,
        $9, CASE WHEN $9::uuid IS NOT NULL THEN NOW() ELSE NULL END
      )
      RETURNING *`,
      [
        karyawan_id,
        effectiveAssignerId,
        tanggal_lembur,
        jam_mulai,
        jam_selesai,
        kegiatan,
        tipeLembur,
        approvalStage,
        isAssignment ? effectiveAssignerId : null,
      ]
    );

    return NextResponse.json(
      {
        message: isAssignment
          ? "Penugasan lembur bawahan berhasil dibuat."
          : "Pengajuan lembur berhasil dibuat.",
        data: insertRes.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating lembur:", error);
    return NextResponse.json(
      {
        message: "Gagal mengajukan lembur",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
