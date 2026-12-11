import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import { injectCutiToShift, restoreCutiShiftInTx } from "../inject-shift";

export const dynamic = "force-dynamic";

interface AdjustSaldoPayload {
  readonly mode: "ADJUST_SALDO";
  readonly actor_user_id?: string;
  readonly actor_karyawan_id?: string;
  readonly karyawan_id: string;
  readonly operation: "ADD" | "SUBTRACT" | "SET";
  readonly days: number;
  readonly keterangan: string;
}

interface DirectCutiPayload {
  readonly mode: "DIRECT_CUTI";
  readonly actor_user_id?: string;
  readonly actor_karyawan_id?: string;
  readonly karyawan_id: string;
  readonly jenis_cuti: string;
  readonly selected_dates: readonly string[];
  readonly potong_saldo: boolean;
  readonly keterangan: string;
}

type HcAdjustRequestPayload = AdjustSaldoPayload | DirectCutiPayload;

interface VerifiedActor {
  readonly isAuthorized: boolean;
  readonly karyawanId: string | null;
  readonly actorName: string;
  readonly actorRole: string;
}

async function verifyHcOrAdminActor(
  actorUserId?: string,
  actorKaryawanId?: string
): Promise<VerifiedActor> {
  if (!actorUserId && !actorKaryawanId) {
    return { isAuthorized: false, karyawanId: null, actorName: "", actorRole: "" };
  }

  const res = await pool.query(
    `SELECT
       u.id AS user_id,
       u.email,
       r.nama_role,
       k.id AS karyawan_id,
       k.nama_lengkap,
       d.nama_departemen
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     LEFT JOIN karyawan k ON (k.user_id = u.id OR k.email = u.email)
     LEFT JOIN jabatan j ON k.jabatan_id = j.id
     LEFT JOIN departemen d ON j.departemen_id = d.id
     WHERE ($1::uuid IS NOT NULL AND u.id = $1::uuid)
        OR ($2::uuid IS NOT NULL AND k.id = $2::uuid)
     LIMIT 1`,
    [actorUserId || null, actorKaryawanId || null]
  );

  if (res.rows.length === 0) {
    return { isAuthorized: false, karyawanId: null, actorName: "", actorRole: "" };
  }

  const row = res.rows[0];
  const roleLower = String(row.nama_role || "").toLowerCase();
  const deptLower = String(row.nama_departemen || "").toLowerCase();

  const isAuthorized =
    roleLower === "admin" ||
    roleLower === "superadmin" ||
    roleLower.includes("admin") ||
    roleLower.includes("hrd") ||
    roleLower === "hc" ||
    roleLower === "human capital" ||
    deptLower.includes("human capital") ||
    deptLower.includes("hrd") ||
    deptLower === "hc";

  return {
    isAuthorized,
    karyawanId: row.karyawan_id || actorKaryawanId || null,
    actorName: row.nama_lengkap || row.email || "HC / Admin",
    actorRole: row.nama_role || "HC",
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const karyawanId = searchParams.get("karyawan_id");

    if (!karyawanId) {
      return NextResponse.json(
        { message: "Parameter karyawan_id wajib disertakan." },
        { status: 400 }
      );
    }

    const historyRes = await pool.query(
      `SELECT
         id,
         karyawan_id,
         tipe_aksi,
         perubahan_saldo,
         saldo_sebelum,
         saldo_sesudah,
         cuti_id,
         keterangan,
         created_by_name,
         created_by_role,
         created_at
       FROM riwayat_adjust_cuti
       WHERE karyawan_id = $1
       ORDER BY created_at DESC`,
      [karyawanId]
    );

    return NextResponse.json({ data: historyRes.rows }, { status: 200 });
  } catch (error) {
    console.error("GET /api/cuti/hc-adjust error:", error);
    return NextResponse.json(
      {
        message: "Gagal memuat log penyesuaian saldo cuti.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as HcAdjustRequestPayload;

    const actor = await verifyHcOrAdminActor(body.actor_user_id, body.actor_karyawan_id);
    if (!actor.isAuthorized) {
      return NextResponse.json(
        { message: "Akses ditolak: fitur penyesuaian cuti hanya dapat dilakukan oleh HC atau Admin." },
        { status: 403 }
      );
    }

    if (!body.karyawan_id) {
      return NextResponse.json({ message: "Karyawan wajib dipilih." }, { status: 400 });
    }

    const cleanKeterangan = (body.keterangan || "").trim();
    if (!cleanKeterangan) {
      return NextResponse.json(
        { message: "Catatan / alasan penyesuaian wajib diisi sebagai dasar audit HC." },
        { status: 400 }
      );
    }

    if (body.mode === "ADJUST_SALDO") {
      const daysNum = Number(body.days);
      if (!Number.isInteger(daysNum) || daysNum < 0) {
        return NextResponse.json(
          { message: "Jumlah hari penyesuaian harus berupa angka bulat positif." },
          { status: 400 }
        );
      }
      if ((body.operation === "ADD" || body.operation === "SUBTRACT") && daysNum === 0) {
        return NextResponse.json(
          { message: "Masukkan jumlah hari minimal 1 hari untuk penambahan atau pengurangan saldo." },
          { status: 400 }
        );
      }

      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        const karRes = await client.query(
          `SELECT id, nama_lengkap, COALESCE(sisa_cuti, 0) AS sisa_cuti
           FROM karyawan
           WHERE id = $1
           FOR UPDATE`,
          [body.karyawan_id]
        );

        if (karRes.rows.length === 0) {
          await client.query("ROLLBACK");
          return NextResponse.json({ message: "Data karyawan tidak ditemukan." }, { status: 404 });
        }

        const karyawanRow = karRes.rows[0];
        const saldoSebelum = Number(karyawanRow.sisa_cuti || 0);
        let saldoSesudah = saldoSebelum;
        let tipeAksi = "TAMBAH_SALDO";

        if (body.operation === "ADD") {
          saldoSesudah = saldoSebelum + daysNum;
          tipeAksi = "TAMBAH_SALDO";
        } else if (body.operation === "SUBTRACT") {
          saldoSesudah = saldoSebelum - daysNum;
          tipeAksi = "KURANGI_SALDO";
        } else {
          saldoSesudah = daysNum;
          tipeAksi = "SET_SALDO";
        }

        if (saldoSesudah < 0) {
          await client.query("ROLLBACK");
          return NextResponse.json(
            {
              message: `Gagal mengurangi saldo: sisa saldo cuti saat ini ${saldoSebelum} hari, tidak mencukupi untuk dikurangi ${daysNum} hari.`,
            },
            { status: 400 }
          );
        }

        const perubahanSaldo = saldoSesudah - saldoSebelum;

        await client.query(`UPDATE karyawan SET sisa_cuti = $1 WHERE id = $2`, [
          saldoSesudah,
          body.karyawan_id,
        ]);

        const logRes = await client.query(
          `INSERT INTO riwayat_adjust_cuti (
             karyawan_id, tipe_aksi, perubahan_saldo, saldo_sebelum, saldo_sesudah,
             keterangan, created_by_name, created_by_role
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
          [
            body.karyawan_id,
            tipeAksi,
            perubahanSaldo,
            saldoSebelum,
            saldoSesudah,
            cleanKeterangan,
            actor.actorName,
            actor.actorRole,
          ]
        );

        await client.query("COMMIT");

        return NextResponse.json(
          {
            message: `Saldo cuti ${karyawanRow.nama_lengkap} berhasil disesuaikan dari ${saldoSebelum} hari menjadi ${saldoSesudah} hari.`,
            sisa_cuti: saldoSesudah,
            log: logRes.rows[0],
          },
          { status: 200 }
        );
      } catch (txErr) {
        await client.query("ROLLBACK");
        throw txErr;
      } finally {
        client.release();
      }
    }

    if (body.mode === "DIRECT_CUTI") {
      const uniqueDates = Array.from(
        new Set(
          (body.selected_dates || [])
            .map((d) => String(d).trim())
            .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        )
      ).sort();

      if (uniqueDates.length === 0) {
        return NextResponse.json(
          { message: "Pilih minimal 1 tanggal cuti pada kalender untuk diplot." },
          { status: 400 }
        );
      }

      const jumlahHari = uniqueDates.length;
      const tanggalMulai = uniqueDates[0];
      const tanggalSelesai = uniqueDates[uniqueDates.length - 1];
      const jenisCuti = (body.jenis_cuti || "Tahunan").trim();
      const potongSaldo = Boolean(body.potong_saldo);
      const finalAlasan = `[DATES: ${uniqueDates.join(",")}] [INPUT LANGSUNG HC] ${cleanKeterangan}`;

      const client = await pool.connect();
      let insertedCutiId = "";
      let employeeName = "";
      let finalSaldo = 0;

      try {
        await client.query("BEGIN");

        const karRes = await client.query(
          `SELECT id, nama_lengkap, COALESCE(sisa_cuti, 0) AS sisa_cuti
           FROM karyawan
           WHERE id = $1
           FOR UPDATE`,
          [body.karyawan_id]
        );

        if (karRes.rows.length === 0) {
          await client.query("ROLLBACK");
          return NextResponse.json({ message: "Data karyawan tidak ditemukan." }, { status: 404 });
        }

        const karyawanRow = karRes.rows[0];
        employeeName = karyawanRow.nama_lengkap;
        const saldoSebelum = Number(karyawanRow.sisa_cuti || 0);

        if (potongSaldo && saldoSebelum < jumlahHari) {
          await client.query("ROLLBACK");
          return NextResponse.json(
            {
              message: `Gagal memotong saldo cuti: sisa saldo ${employeeName} hanya ${saldoSebelum} hari, sedangkan durasi cuti yang dipilih ${jumlahHari} hari. Nonaktifkan opsi Potong Saldo atau tambah kuota terlebih dahulu.`,
            },
            { status: 400 }
          );
        }

        const saldoSesudah = potongSaldo ? saldoSebelum - jumlahHari : saldoSebelum;
        finalSaldo = saldoSesudah;

        if (potongSaldo) {
          await client.query(`UPDATE karyawan SET sisa_cuti = $1 WHERE id = $2`, [
            saldoSesudah,
            body.karyawan_id,
          ]);
        }

        const cutiInsertRes = await client.query(
          `INSERT INTO pengajuan_cuti (
             karyawan_id, jenis_cuti, tanggal_mulai, tanggal_selesai, jumlah_hari,
             alasan, status, hc_approved_by_id, approved_by_id, tanggal_pengajuan,
             is_potong_saldo, created_by_hc_name
           ) VALUES ($1, $2, $3, $4, $5, $6, 'Disetujui', $7, $7, CURRENT_DATE, $8, $9)
           RETURNING *`,
          [
            body.karyawan_id,
            jenisCuti,
            tanggalMulai,
            tanggalSelesai,
            jumlahHari,
            finalAlasan,
            actor.karyawanId,
            potongSaldo,
            actor.actorName,
          ]
        );

        const insertedCuti = cutiInsertRes.rows[0];
        insertedCutiId = insertedCuti.id;

        await client.query(
          `INSERT INTO riwayat_adjust_cuti (
             karyawan_id, tipe_aksi, perubahan_saldo, saldo_sebelum, saldo_sesudah,
             cuti_id, keterangan, created_by_name, created_by_role
           ) VALUES ($1, 'INPUT_CUTI_LANGSUNG', $2, $3, $4, $5, $6, $7, $8)`,
          [
            body.karyawan_id,
            potongSaldo ? -jumlahHari : 0,
            saldoSebelum,
            saldoSesudah,
            insertedCutiId,
            `${jenisCuti} (${jumlahHari} hari: ${uniqueDates.join(", ")}) — ${
              potongSaldo ? "Potong Saldo" : "Tanpa Potong Saldo"
            }. ${cleanKeterangan}`,
            actor.actorName,
            actor.actorRole,
          ]
        );

        await client.query("COMMIT");
      } catch (txErr) {
        await client.query("ROLLBACK");
        throw txErr;
      } finally {
        client.release();
      }

      // Injeksi otomatis ke karyawan_shift ('Cuti' atau 'Cuti Khusus') agar Plotting Shift, Absensi, & Rekap langsung sinkron
      await injectCutiToShift(
        insertedCutiId,
        body.karyawan_id,
        tanggalMulai,
        tanggalSelesai,
        actor.karyawanId || body.karyawan_id,
        finalAlasan,
        jenisCuti
      );

      return NextResponse.json(
        {
          message: `Cuti ${jenisCuti} (${jumlahHari} hari) untuk ${employeeName} berhasil disimpan dan langsung terplot pada jadwal kerja serta rekap absensi.`,
          cuti_id: insertedCutiId,
          sisa_cuti: finalSaldo,
        },
        { status: 201 }
      );
    }

    return NextResponse.json({ message: "Mode penyesuaian tidak dikenali." }, { status: 400 });
  } catch (error) {
    console.error("POST /api/cuti/hc-adjust error:", error);
    return NextResponse.json(
      {
        message: "Terjadi kesalahan server saat memproses penyesuaian cuti.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

interface EditDirectCutiPayload {
  readonly cuti_id: string;
  readonly actor_user_id?: string;
  readonly actor_karyawan_id?: string;
  readonly jenis_cuti: string;
  readonly selected_dates: readonly string[];
  readonly potong_saldo: boolean;
  readonly keterangan: string;
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as EditDirectCutiPayload;

    const actor = await verifyHcOrAdminActor(body.actor_user_id, body.actor_karyawan_id);
    if (!actor.isAuthorized) {
      return NextResponse.json(
        { message: "Akses ditolak: hanya HC atau Admin yang dapat mengubah data ini." },
        { status: 403 }
      );
    }

    if (!body.cuti_id) {
      return NextResponse.json({ message: "ID cuti wajib diisi." }, { status: 400 });
    }

    const uniqueDates = Array.from(
      new Set(
        (body.selected_dates || [])
          .map((d) => String(d).trim())
          .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      )
    ).sort();

    if (uniqueDates.length === 0) {
      return NextResponse.json(
        { message: "Pilih minimal 1 tanggal cuti pada kalender." },
        { status: 400 }
      );
    }

    const cleanKeterangan = (body.keterangan || "").trim();
    if (!cleanKeterangan) {
      return NextResponse.json(
        { message: "Catatan / alasan penyesuaian wajib diisi." },
        { status: 400 }
      );
    }

    const jumlahHariBaru = uniqueDates.length;
    const tanggalMulaiBaru = uniqueDates[0];
    const tanggalSelesaiBaru = uniqueDates[uniqueDates.length - 1];
    const jenisCutiBaru = (body.jenis_cuti || "Tahunan").trim();
    const potongSaldoBaru = Boolean(body.potong_saldo);
    const finalAlasan = `[DATES: ${uniqueDates.join(",")}] [INPUT LANGSUNG HC] ${cleanKeterangan}`;

    const client = await pool.connect();
    let karyawanId = "";
    let employeeName = "";
    let finalSaldo = 0;

    try {
      await client.query("BEGIN");

      const cutiRes = await client.query(
        `SELECT * FROM pengajuan_cuti WHERE id = $1 FOR UPDATE`,
        [body.cuti_id]
      );

      if (cutiRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json({ message: "Data cuti tidak ditemukan." }, { status: 404 });
      }

      const oldCuti = cutiRes.rows[0];
      const isDirectHc =
        Boolean(oldCuti.created_by_hc_name) ||
        Boolean(String(oldCuti.alasan || "").includes("[INPUT LANGSUNG HC]"));

      if (!isDirectHc) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { message: "Hanya data cuti hasil Input Langsung HC / Adjust yang dapat diedit dari sini." },
          { status: 400 }
        );
      }

      karyawanId = oldCuti.karyawan_id;

      const karRes = await client.query(
        `SELECT id, nama_lengkap, COALESCE(sisa_cuti, 0) AS sisa_cuti
         FROM karyawan
         WHERE id = $1
         FOR UPDATE`,
        [karyawanId]
      );

      if (karRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json({ message: "Data karyawan tidak ditemukan." }, { status: 404 });
      }

      const karRow = karRes.rows[0];
      employeeName = karRow.nama_lengkap;
      const saldoSebelumEdit = Number(karRow.sisa_cuti || 0);
      const oldRefund = oldCuti.is_potong_saldo === true ? Number(oldCuti.jumlah_hari || 0) : 0;
      const newDeduct = potongSaldoBaru ? jumlahHariBaru : 0;
      const saldoSesudahEdit = saldoSebelumEdit + oldRefund - newDeduct;

      if (saldoSesudahEdit < 0) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          {
            message: `Saldo cuti ${employeeName} tidak mencukupi setelah perubahan (${saldoSebelumEdit + oldRefund} hari tersedia, butuh ${newDeduct} hari).`,
          },
          { status: 400 }
        );
      }

      finalSaldo = saldoSesudahEdit;

      await restoreCutiShiftInTx(client, {
        karyawanId,
        tanggalMulai: oldCuti.tanggal_mulai,
        tanggalSelesai: oldCuti.tanggal_selesai,
        alasan: oldCuti.alasan,
        backupJadwal: oldCuti.backup_jadwal,
      });

      await client.query(`UPDATE karyawan SET sisa_cuti = $1 WHERE id = $2`, [
        saldoSesudahEdit,
        karyawanId,
      ]);

      await client.query(
        `UPDATE pengajuan_cuti
         SET jenis_cuti = $1,
             tanggal_mulai = $2,
             tanggal_selesai = $3,
             jumlah_hari = $4,
             alasan = $5,
             is_potong_saldo = $6,
             backup_jadwal = NULL
         WHERE id = $7`,
        [
          jenisCutiBaru,
          tanggalMulaiBaru,
          tanggalSelesaiBaru,
          jumlahHariBaru,
          finalAlasan,
          potongSaldoBaru,
          body.cuti_id,
        ]
      );

      await client.query(
        `INSERT INTO riwayat_adjust_cuti (
           karyawan_id, tipe_aksi, perubahan_saldo, saldo_sebelum, saldo_sesudah,
           cuti_id, keterangan, created_by_name, created_by_role
         ) VALUES ($1, 'EDIT_INPUT_CUTI', $2, $3, $4, $5, $6, $7, $8)`,
        [
          karyawanId,
          saldoSesudahEdit - saldoSebelumEdit,
          saldoSebelumEdit,
          saldoSesudahEdit,
          body.cuti_id,
          `Edit cuti: ${jenisCutiBaru} (${jumlahHariBaru} hari: ${uniqueDates.join(", ")}) — ${
            potongSaldoBaru ? "Potong Saldo" : "Tanpa Potong Saldo"
          }. ${cleanKeterangan}`,
          actor.actorName,
          actor.actorRole,
        ]
      );

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }

    await injectCutiToShift(
      body.cuti_id,
      karyawanId,
      tanggalMulaiBaru,
      tanggalSelesaiBaru,
      actor.karyawanId || karyawanId,
      finalAlasan,
      jenisCutiBaru
    );

    return NextResponse.json(
      {
        message: `Data cuti ${employeeName} berhasil diperbarui & jadwal shift disinkronkan.`,
        sisa_cuti: finalSaldo,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/cuti/hc-adjust error:", error);
    return NextResponse.json(
      {
        message: "Gagal mengubah data cuti.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      cuti_id?: string;
      actor_user_id?: string;
      actor_karyawan_id?: string;
    };

    const actor = await verifyHcOrAdminActor(body.actor_user_id, body.actor_karyawan_id);
    if (!actor.isAuthorized) {
      return NextResponse.json(
        { message: "Akses ditolak: hanya HC atau Admin yang dapat menghapus data ini." },
        { status: 403 }
      );
    }

    if (!body.cuti_id) {
      return NextResponse.json({ message: "ID cuti wajib diisi." }, { status: 400 });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const cutiRes = await client.query(
        `SELECT * FROM pengajuan_cuti WHERE id = $1 FOR UPDATE`,
        [body.cuti_id]
      );

      if (cutiRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json({ message: "Data cuti tidak ditemukan." }, { status: 404 });
      }

      const cuti = cutiRes.rows[0];
      const isDirectHc =
        Boolean(cuti.created_by_hc_name) ||
        Boolean(String(cuti.alasan || "").includes("[INPUT LANGSUNG HC]"));

      if (!isDirectHc) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { message: "Hanya data cuti hasil Input Langsung HC / Adjust yang dapat dihapus." },
          { status: 400 }
        );
      }

      const karRes = await client.query(
        `SELECT id, nama_lengkap, COALESCE(sisa_cuti, 0) AS sisa_cuti
         FROM karyawan
         WHERE id = $1
         FOR UPDATE`,
        [cuti.karyawan_id]
      );

      if (karRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json({ message: "Data karyawan tidak ditemukan." }, { status: 404 });
      }

      const karRow = karRes.rows[0];
      const saldoSebelum = Number(karRow.sisa_cuti || 0);
      const refundDays = cuti.is_potong_saldo === true ? Number(cuti.jumlah_hari || 0) : 0;
      const saldoSesudah = saldoSebelum + refundDays;

      await restoreCutiShiftInTx(client, {
        karyawanId: cuti.karyawan_id,
        tanggalMulai: cuti.tanggal_mulai,
        tanggalSelesai: cuti.tanggal_selesai,
        alasan: cuti.alasan,
        backupJadwal: cuti.backup_jadwal,
      });

      if (refundDays > 0) {
        await client.query(`UPDATE karyawan SET sisa_cuti = $1 WHERE id = $2`, [
          saldoSesudah,
          cuti.karyawan_id,
        ]);
      }

      await client.query(
        `UPDATE riwayat_adjust_cuti SET cuti_id = NULL WHERE cuti_id = $1`,
        [body.cuti_id]
      );

      await client.query(`DELETE FROM pengajuan_cuti WHERE id = $1`, [body.cuti_id]);

      await client.query(
        `INSERT INTO riwayat_adjust_cuti (
           karyawan_id, tipe_aksi, perubahan_saldo, saldo_sebelum, saldo_sesudah,
           keterangan, created_by_name, created_by_role
         ) VALUES ($1, 'HAPUS_INPUT_CUTI', $2, $3, $4, $5, $6, $7)`,
        [
          cuti.karyawan_id,
          refundDays,
          saldoSebelum,
          saldoSesudah,
          `Hapus cuti ${cuti.jenis_cuti} (${cuti.jumlah_hari} hari). ${
            refundDays > 0 ? `Saldo dikembalikan +${refundDays} hari.` : "Tanpa pengembalian saldo."
          }`,
          actor.actorName,
          actor.actorRole,
        ]
      );

      await client.query("COMMIT");

      return NextResponse.json(
        {
          message: `Cuti ${cuti.jenis_cuti} untuk ${karRow.nama_lengkap} berhasil dihapus dan jadwal shift dikembalikan.`,
          sisa_cuti: saldoSesudah,
        },
        { status: 200 }
      );
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("DELETE /api/cuti/hc-adjust error:", error);
    return NextResponse.json(
      {
        message: "Gagal menghapus data cuti.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
