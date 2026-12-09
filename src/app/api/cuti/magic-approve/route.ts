import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import crypto from "crypto";
import { sendCutiMagicLink, sendCutiStatusEmail } from "@/app/lib/email";
import { getAllCutiShiftIds, injectCutiToShift } from "../inject-shift";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const action = searchParams.get('action'); // 'APPROVE' or 'REJECT'
    const approverName = searchParams.get('approver') || 'Atasan/HC';

    if (!token || !action) {
      return new NextResponse("Token dan action tidak valid.", { status: 400 });
    }

    // 1. Cari cuti berdasarkan token di pengajuan_cuti
    const cutiRes = await pool.query(`
        SELECT 
          c.*, 
          k.nama_lengkap, 
          k.atasan_id,
          d.nama_departemen,
          r.nama_role,
          lj.nama_level
        FROM pengajuan_cuti c 
        JOIN karyawan k ON c.karyawan_id = k.id 
        LEFT JOIN jabatan j ON k.jabatan_id = j.id
        LEFT JOIN departemen d ON j.departemen_id = d.id
        LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
        LEFT JOIN users u ON (k.user_id = u.id OR k.email = u.email)
        LEFT JOIN roles r ON u.role_id = r.id
        WHERE c.magic_token = $1
    `, [token]);
    
    if (cutiRes.rows.length === 0) {
      return new NextResponse(
        generateHTML("Token Kadaluarsa / Tidak Valid", "Pengajuan cuti ini mungkin sudah diproses atau token tidak ditemukan.", "error"),
        { status: 400, headers: { 'Content-Type': 'text/html' } }
      );
    }

    const cuti = cutiRes.rows[0];

    // Jika cuti sudah berstatus akhir
    if (cuti.status === 'Disetujui' || cuti.status === 'Ditolak' || cuti.status === 'Batal') {
      return new NextResponse(
        generateHTML("Sudah Diproses", "Pengajuan cuti ini sudah diproses sebelumnya.", "info"),
        { status: 400, headers: { 'Content-Type': 'text/html' } }
      );
    }

    let query = '';
    let params: any[] = [];
    const newMagicToken = crypto.randomBytes(32).toString('hex');
    let message = '';
    
    // PENANGANAN KHUSUS UNTUK MENUNGGU PEMBATALAN
    if (cuti.status === 'Menunggu Pembatalan') {
        if (action === 'APPROVE') {
            query = `UPDATE pengajuan_cuti SET status = 'Batal', magic_token = NULL, backup_jadwal = NULL WHERE id = $1 RETURNING *`;
            params = [cuti.id];
            message = `Permohonan pembatalan cuti ${cuti.nama_lengkap} berhasil DISETUJUI. Cuti telah dibatalkan.`;
            
            // Selalu hapus shift Cuti / Cuti Khusus di rentang tanggal cuti yang dibatalkan terlepas ada backup atau tidak
            const cutiShiftIds = await getAllCutiShiftIds();
            if (cutiShiftIds.length > 0) {
                let dateArray = [];
                const datesMatch = cuti.alasan?.match(/\[DATES:\s*([^\]]+)\]/);
                if (datesMatch) {
                    dateArray = datesMatch[1].split(',').map((d: string) => d.trim());
                } else {
                    const start = new Date(cuti.tanggal_mulai);
                    const end = new Date(cuti.tanggal_selesai);
                    let cur = new Date(start);
                    while (cur <= end) {
                        const yyyy = cur.getFullYear();
                        const mm = String(cur.getMonth() + 1).padStart(2, '0');
                        const dd = String(cur.getDate()).padStart(2, '0');
                        dateArray.push(`${yyyy}-${mm}-${dd}`);
                        cur.setDate(cur.getDate() + 1);
                    }
                }
                if (dateArray.length > 0) {
                    const placeholders = dateArray.map((_: any, i: number) => `$${i + 3}`).join(',');
                    await pool.query(
                        `DELETE FROM karyawan_shift WHERE karyawan_id = $1 AND shift_id = ANY($2::int[]) AND LEFT(tanggal::text, 10) IN (${placeholders})`, 
                        [cuti.karyawan_id, cutiShiftIds, ...dateArray]
                    );
                }
            }

            // Restore backup
            const backup = typeof cuti.backup_jadwal === 'string' ? JSON.parse(cuti.backup_jadwal) : cuti.backup_jadwal;
            if (backup && Array.isArray(backup) && backup.length > 0) {
              const dates = backup.map((b: any) => b.tanggal);
              const placeholders = dates.map((_: any, i: number) => `$${i + 2}`).join(',');
              await pool.query(`DELETE FROM karyawan_shift WHERE karyawan_id = $1 AND tanggal IN (${placeholders})`, [cuti.karyawan_id, ...dates]);
              for (const shift of backup) {
                await pool.query(`INSERT INTO karyawan_shift (karyawan_id, shift_id, tanggal, assigned_by) VALUES ($1, $2, $3, $4)`, [cuti.karyawan_id, shift.shift_id, shift.tanggal, shift.assigned_by]);
              }
            }

            // Kembalikan saldo cuti tahunan hanya jika pengajuan awal memotong saldo
            if (cuti.jenis_cuti === 'Tahunan' && cuti.is_potong_saldo !== false) {
                await pool.query(`UPDATE karyawan SET sisa_cuti = sisa_cuti + $1 WHERE id = $2`, [cuti.jumlah_hari, cuti.karyawan_id]);
            }
        } else if (action === 'REJECT') {
            query = `UPDATE pengajuan_cuti SET status = 'Disetujui', magic_token = NULL WHERE id = $1 RETURNING *`;
            params = [cuti.id];
            message = `Permohonan pembatalan cuti ${cuti.nama_lengkap} DITOLAK. Cuti tetap berjalan sesuai jadwal awal.`;
        }
    } else if (action === 'REJECT') {
      let rejectedByStr = `Atasan (${approverName})`;
      if (cuti.status === 'Menunggu SPV') rejectedByStr = `SPV (${approverName})`;
      if (cuti.status === 'Menunggu HC') rejectedByStr = `HC (${approverName})`;

      query = `UPDATE pengajuan_cuti SET status = 'Ditolak', magic_token = NULL, rejected_by = $2 WHERE id = $1 RETURNING *`;
      params = [cuti.id, rejectedByStr];
      message = `Permohonan cuti ${cuti.nama_lengkap} berhasil ditolak.`;
    } else if (action === 'APPROVE') {
      
      const sendEmailToHC = async (tokenHC: string) => {
        const hcRes = await pool.query(`
          SELECT u.email, COALESCE(k.nama_lengkap, u.email) as nama_lengkap
          FROM users u
          LEFT JOIN roles r ON u.role_id = r.id
          LEFT JOIN karyawan k ON k.user_id = u.id OR k.email = u.email
          WHERE u.email = 'friscachoiriatul@gmail.com' OR k.nip = '12001059'
        `);
        for (const hc of hcRes.rows) {
            if (hc.email) {
                try {
                    await sendCutiMagicLink({
                        toEmail: hc.email, approverName: hc.nama_lengkap, karyawanName: cuti.nama_lengkap,
                        tanggalMulai: cuti.tanggal_mulai, tanggalSelesai: cuti.tanggal_selesai,
                        tanggalKembali: cuti.tanggal_kembali, jumlahHari: cuti.jumlah_hari,
                        alasan: cuti.alasan, token: tokenHC
                    });
                } catch (emailErr) { console.error("Gagal mengirim magic link HC:", emailErr); }
            }
        }
      };

      // Deteksi apakah pemohon adalah staf / SPV divisi Human Capital (HC)
      const deptName = (cuti.nama_departemen || "").toUpperCase();
      const roleName = (cuti.nama_role || "").toUpperCase();
      const isApplicantHC =
        deptName.includes("HC") ||
        deptName.includes("HUMAN CAPITAL") ||
        deptName.includes("HRD") ||
        roleName.includes("HRD") ||
        roleName.includes("HC") ||
        roleName.includes("HUMAN CAPITAL");

      if (cuti.status === 'Menunggu Atasan') {
        // Cek level atasan
        const atasanRes = await pool.query(`
          SELECT k.id, k.atasan_id, lj.nama_level, k.nama_lengkap, k.email 
          FROM karyawan k
          LEFT JOIN jabatan j ON k.jabatan_id = j.id
          LEFT JOIN level_jabatan lj ON j.level_jabatan_id = lj.id
          WHERE k.id = $1
        `, [cuti.atasan_id]);
        
        const atasanInfo = atasanRes.rows[0];
        const isSpvOrHigher = ['Supervisor', 'Wakil Direktur', 'Direktur'].includes(atasanInfo?.nama_level);
        
        // Cek apakah SPV (atasannya atasan) punya email
        let spvInfo = null;
        if (!isSpvOrHigher && atasanInfo?.atasan_id) {
           const spvRes = await pool.query(`SELECT email, nama_lengkap FROM karyawan WHERE id = $1`, [atasanInfo.atasan_id]);
           if (spvRes.rows.length > 0 && spvRes.rows[0].email) {
              spvInfo = spvRes.rows[0];
           }
        }

        if (isSpvOrHigher || !spvInfo) {
          if (isApplicantHC) {
            // User HC yang memiliki atasan SPV atau Direksi langsung disetujui tanpa perlu ACC HC ulang
            query = `UPDATE pengajuan_cuti SET status = 'Disetujui', magic_token = NULL, atasan_approved_by_id = $1 WHERE id = $2 RETURNING *`;
            params = [cuti.atasan_id, cuti.id];
            message = `Permohonan cuti ${cuti.nama_lengkap} berhasil DISETUJUI oleh Atasan (Persetujuan Final Divisi HC).`;
          } else {
            // Lanjut ke HC
            query = `UPDATE pengajuan_cuti SET status = 'Menunggu HC', magic_token = $1, atasan_approved_by_id = $2 WHERE id = $3 RETURNING *`;
            params = [newMagicToken, cuti.atasan_id, cuti.id];
            message = `Permohonan cuti ${cuti.nama_lengkap} disetujui oleh Atasan. Diteruskan ke HC.`;
            await sendEmailToHC(newMagicToken);
          }
        } else {
          // Lanjut ke SPV
          query = `UPDATE pengajuan_cuti SET status = 'Menunggu SPV', magic_token = $1, atasan_approved_by_id = $2 WHERE id = $3 RETURNING *`;
          params = [newMagicToken, cuti.atasan_id, cuti.id];
          message = `Permohonan cuti ${cuti.nama_lengkap} disetujui oleh Atasan. Diteruskan ke SPV untuk persetujuan.`;
          
          try {
             await sendCutiMagicLink({
                 toEmail: spvInfo.email, approverName: spvInfo.nama_lengkap, karyawanName: cuti.nama_lengkap,
                 tanggalMulai: cuti.tanggal_mulai, tanggalSelesai: cuti.tanggal_selesai,
                 tanggalKembali: cuti.tanggal_kembali, jumlahHari: cuti.jumlah_hari,
                 alasan: cuti.alasan, token: newMagicToken
             });
          } catch(e) { console.error("Gagal mengirim email ke SPV:", e); }
        }

      } else if (cuti.status === 'Menunggu SPV') {
         // SPV Approve -> Jika HC langsung Disetujui final, jika non-HC naik ke HC
         const spvRes = await pool.query(`SELECT atasan_id FROM karyawan WHERE id = $1`, [cuti.atasan_id]);
         const spvId = spvRes.rows[0]?.atasan_id || null;

         if (isApplicantHC) {
            query = `UPDATE pengajuan_cuti SET status = 'Disetujui', magic_token = NULL, spv_approved_by_id = $1 WHERE id = $2 RETURNING *`;
            params = [spvId, cuti.id];
            message = `Permohonan cuti ${cuti.nama_lengkap} berhasil DISETUJUI oleh SPV (Persetujuan Final Divisi HC).`;
         } else {
            query = `UPDATE pengajuan_cuti SET status = 'Menunggu HC', magic_token = $1, spv_approved_by_id = $2 WHERE id = $3 RETURNING *`;
            params = [newMagicToken, spvId, cuti.id];
            message = `Permohonan cuti ${cuti.nama_lengkap} disetujui oleh SPV. Diteruskan ke HC.`;
            await sendEmailToHC(newMagicToken);
         }

      } else if (cuti.status === 'Menunggu HC') {
        // HC approve -> Disetujui final
        query = `UPDATE pengajuan_cuti SET status = 'Disetujui', magic_token = NULL WHERE id = $1 RETURNING *`;
        params = [cuti.id];
        message = `Permohonan cuti ${cuti.nama_lengkap} berhasil DISETUJUI sepenuhnya.`;
      }
    }

    if (query) {
      const result = await pool.query(query, params);
      const updatedCuti = result.rows[0];

      // POTONG SALDO JIKA DISETUJUI FINAL DAN TAHUNAN
      if (action === 'APPROVE' && updatedCuti?.status === 'Disetujui') {
        // POTONG SALDO JIKA TAHUNAN
        if (cuti.jenis_cuti === 'Tahunan') {
          await pool.query(`UPDATE karyawan SET sisa_cuti = sisa_cuti - $1 WHERE id = $2`, [cuti.jumlah_hari, cuti.karyawan_id]);
        }
        
        // INJECT JADWAL CUTI (TAHUNAN ATAU KHUSUS)
        await injectCutiToShift(cuti.id, cuti.karyawan_id, cuti.tanggal_mulai, cuti.tanggal_selesai, cuti.atasan_id || cuti.karyawan_id, cuti.alasan, cuti.jenis_cuti);
      }

      // KIRIM EMAIL NOTIFIKASI KE KARYAWAN
      if (updatedCuti?.status === 'Disetujui' || updatedCuti?.status === 'Ditolak') {
        (async () => {
          try {
            const pemohonRes = await pool.query(`SELECT email, nama_lengkap, sisa_cuti FROM karyawan WHERE id = $1`, [cuti.karyawan_id]);
            const pemohon = pemohonRes.rows[0];
            if (pemohon?.email) {
              await sendCutiStatusEmail({
                toEmail: pemohon.email,
                karyawanName: pemohon.nama_lengkap,
                status: updatedCuti.status as 'Disetujui' | 'Ditolak',
                alasanCuti: cuti.alasan || cuti.keterangan || '-',
                tanggalMulai: cuti.tanggal_mulai,
                tanggalSelesai: cuti.tanggal_selesai,
                sisaCuti: pemohon.sisa_cuti,
                rejectedBy: updatedCuti.rejected_by
              });
            }
          } catch(e) { console.error("Gagal mengirim email status cuti ke karyawan (magic-link):", e); }
        })();
      }

      return new NextResponse(
        generateHTML("Sukses!", message, "success"),
        { status: 200, headers: { 'Content-Type': 'text/html' } }
      );
    } else {
       return new NextResponse("Tindakan tidak dikenali.", { status: 400 });
    }

  } catch (err: any) {
    console.error("Error magic approve:", err);
    return new NextResponse(
      generateHTML("Terjadi Kesalahan", "Sistem mengalami gangguan: " + err.message, "error"),
      { status: 500, headers: { 'Content-Type': 'text/html' } }
    );
  }
}

function generateHTML(title: string, desc: string, type: 'success'|'error'|'info') {
  let color = "#3b82f6"; // blue
  if (type === 'success') color = "#10b981"; // green
  if (type === 'error') color = "#ef4444"; // red

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
        .card { background: white; padding: 40px; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); text-align: center; max-width: 400px; width: 90%; }
        h1 { color: ${color}; margin-bottom: 10px; font-size: 24px; font-weight: 800; }
        p { color: #64748b; font-size: 14px; line-height: 1.5; margin-bottom: 24px; }
        a { display: inline-block; background-color: #0f172a; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>${title}</h1>
        <p>${desc}</p>
        <a href="/">Kembali ke Alice</a>
      </div>
    </body>
    </html>
  `;
}
