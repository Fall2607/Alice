// File: src/app/api/upload/route.ts
import { NextResponse, NextRequest } from "next/server";

const ALLOWED_FOLDERS = ["surat-sakit", "pelamar", "karyawan"] as const;
type AllowedFolder = (typeof ALLOWED_FOLDERS)[number];

function resolveUploadFolder(rawFolder: string | null): AllowedFolder | "" {
  if (!rawFolder) return "";
  const cleaned = rawFolder.trim().toLowerCase();
  if ((ALLOWED_FOLDERS as readonly string[]).includes(cleaned)) {
    return cleaned as AllowedFolder;
  }
  return "";
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ message: "No file uploaded" }, { status: 400 });
    }

    const queryFolder = req.nextUrl.searchParams.get("folder");
    const formFolder = formData.get("folder");
    const targetFolder = resolveUploadFolder(
      typeof formFolder === "string" ? formFolder : queryFolder
    );

    // URL Storage Server di Proxmox (LXC Ubuntu)
    const baseStorageUrl =
      process.env.STORAGE_SERVER_URL || "http://182.253.37.110:4000/api/upload";
    const apiKey = process.env.STORAGE_API_KEY || "alice-super-secret-key-123";

    const storageUrl = targetFolder
      ? `${baseStorageUrl}${baseStorageUrl.includes("?") ? "&" : "?"}folder=${encodeURIComponent(targetFolder)}`
      : baseStorageUrl;

    // Buat FormData baru dimana field 'folder' diletakkan SEBELUM 'file'
    // agar Multer di Express dapat membaca req.body.folder maupun req.query.folder
    const forwardFormData = new FormData();
    if (targetFolder) {
      forwardFormData.append("folder", targetFolder);
    }
    forwardFormData.append("file", file);

    const response = await fetch(storageUrl, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        ...(targetFolder ? { "x-upload-folder": targetFolder } : {}),
      },
      body: forwardFormData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      console.error("Storage Server Error:", err);
      return NextResponse.json(
        { message: "Gagal meneruskan file ke Storage Server" },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      success: true,
      url: data.url,
      name: data.name,
      folder: data.folder || targetFolder || "root",
    });
  } catch (error) {
    console.error("Upload Route Error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan sistem saat memproses upload" },
      { status: 500 }
    );
  }
}
