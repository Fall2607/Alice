import { NextResponse } from "next/server";
import pool from "@/app/lib/db";

export const dynamic = "force-dynamic";

function extractFilenameFromUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) return null;
  try {
    const clean = rawUrl.trim();
    // Hanya ambil file yang masih berada langsung di /uploads/<filename> (belum di subfolder)
    const match = clean.match(/\/uploads\/([^/]+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

export async function POST() {
  const client = await pool.connect();
  try {
    const karyawanFilesSet = new Set<string>();
    const pelamarFilesSet = new Set<string>();

    // 1. Kumpulkan semua file milik Karyawan dari database
    const empPhotoRes = await client.query(
      `SELECT pas_foto_url FROM karyawan WHERE pas_foto_url IS NOT NULL`
    );
    empPhotoRes.rows.forEach((r) => {
      const fn = extractFilenameFromUrl(r.pas_foto_url);
      if (fn) karyawanFilesSet.add(fn);
    });

    const empDocsRes = await client.query(`
      SELECT cv_url, pas_foto_url, scan_ktp_url, ijazah_url, transkrip_url, kartu_keluarga_url, str_url, paklaring_url
      FROM karyawan_documents
    `).catch(() => ({ rows: [] as Record<string, unknown>[] }));

    empDocsRes.rows.forEach((row) => {
      Object.values(row).forEach((val) => {
        const fn = extractFilenameFromUrl(val);
        if (fn) karyawanFilesSet.add(fn);
      });
    });

    const empOtherRes = await client.query(`
      SELECT file_url FROM karyawan_other_documents WHERE file_url IS NOT NULL
    `).catch(() => ({ rows: [] as Record<string, unknown>[] }));

    empOtherRes.rows.forEach((r) => {
      const fn = extractFilenameFromUrl(r.file_url);
      if (fn) karyawanFilesSet.add(fn);
    });

    // 2. Kumpulkan semua file milik Pelamar (Candidates) dari database
    const candDocsRes = await client.query(`
      SELECT cv_url, pas_foto_url, scan_ktp_url, ijazah_url, transkrip_url, kartu_keluarga_url, str_url, paklaring_url,
             btcls_url, hiperkes_url, acls_url, atls_url
      FROM candidate_documents
    `).catch(() => ({ rows: [] as Record<string, unknown>[] }));

    candDocsRes.rows.forEach((row) => {
      Object.values(row).forEach((val) => {
        const fn = extractFilenameFromUrl(val);
        if (fn) pelamarFilesSet.add(fn);
      });
    });

    const candOtherRes = await client.query(`
      SELECT file_url FROM candidate_other_documents WHERE file_url IS NOT NULL
    `).catch(() => ({ rows: [] as Record<string, unknown>[] }));

    candOtherRes.rows.forEach((r) => {
      const fn = extractFilenameFromUrl(r.file_url);
      if (fn) pelamarFilesSet.add(fn);
    });

    // 3. Kirim daftar nama file ke Storage Server Proxmox (/api/organize) untuk dirapikan
    const baseStorageUrl =
      process.env.STORAGE_SERVER_URL || "http://182.253.37.110:4000/api/upload";
    const organizeUrl = baseStorageUrl.replace(/\/api\/upload.*$/, "/api/organize");
    const apiKey = process.env.STORAGE_API_KEY || "alice-super-secret-key-123";

    const proxmoxRes = await fetch(organizeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        karyawanFiles: Array.from(karyawanFilesSet),
        pelamarFiles: Array.from(pelamarFilesSet),
      }),
    });

    if (!proxmoxRes.ok) {
      const errText = await proxmoxRes.text();
      return NextResponse.json(
        {
          success: false,
          message: "Gagal menghubungi endpoint /api/organize di Proxmox. Pastikan server.js di Proxmox sudah diperbarui.",
          detail: errText,
        },
        { status: proxmoxRes.status }
      );
    }

    const proxmoxResult = await proxmoxRes.json();

    // 4. Update URL di Database PostgreSQL agar mengarah ke /uploads/karyawan/ dan /uploads/pelamar/
    await client.query("BEGIN");

    await client.query(`
      UPDATE karyawan
      SET pas_foto_url = REGEXP_REPLACE(pas_foto_url, '/uploads/([^/]+)$', '/uploads/karyawan/\\1')
      WHERE pas_foto_url ~ '/uploads/[^/]+$'
    `);

    const docCols = [
      "cv_url",
      "pas_foto_url",
      "scan_ktp_url",
      "ijazah_url",
      "transkrip_url",
      "kartu_keluarga_url",
      "str_url",
      "paklaring_url",
      "btcls_url",
      "hiperkes_url",
      "acls_url",
      "atls_url",
    ];

    for (const col of docCols) {
      await client.query(`
        UPDATE karyawan_documents
        SET ${col} = REGEXP_REPLACE(${col}, '/uploads/([^/]+)$', '/uploads/karyawan/\\1')
        WHERE ${col} ~ '/uploads/[^/]+$'
      `).catch(() => null);

      await client.query(`
        UPDATE candidate_documents
        SET ${col} = REGEXP_REPLACE(${col}, '/uploads/([^/]+)$', '/uploads/pelamar/\\1')
        WHERE ${col} ~ '/uploads/[^/]+$'
      `).catch(() => null);
    }

    await client.query(`
      UPDATE karyawan_other_documents
      SET file_url = REGEXP_REPLACE(file_url, '/uploads/([^/]+)$', '/uploads/karyawan/\\1')
      WHERE file_url ~ '/uploads/[^/]+$'
    `).catch(() => null);

    await client.query(`
      UPDATE candidate_other_documents
      SET file_url = REGEXP_REPLACE(file_url, '/uploads/([^/]+)$', '/uploads/pelamar/\\1')
      WHERE file_url ~ '/uploads/[^/]+$'
    `).catch(() => null);

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Pemisahan berkas karyawan & pelamar di Proxmox dan pembaruan URL database berhasil.",
      totalIdentifiedInDb: {
        karyawan: karyawanFilesSet.size,
        pelamar: pelamarFilesSet.size,
      },
      proxmoxResult,
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    console.error("Organize Upload Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat merapikan berkas.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
