# Panduan RBAC & Registrasi Menu Baru — Alice HRIS

Dokumen ini menjelaskan cara kerja sistem hak akses menu (RBAC) di Alice HRIS serta aturan wajib setiap kali membuat halaman admin baru (`/admin/**`).

---

## 1. Cara Kerja Sistem Permission (RBAC)

1. **Tabel `public.menus`**:
   - Menyimpan seluruh daftar menu navigasi dan sub-menu (`id`, `nama_menu`, `path`, `parent_id`, `icon`, `urutan`, `is_active`).
   - Menu induk pengelompokan menggunakan `path = '#'`.
2. **Tabel `public.role_menu_access`**:
   - Menyimpan matriks izin per role (`role_id`, `menu_id`, `can_view`, `can_create`, `can_edit`, `can_delete`).
3. **Sidebar & AuthGuard (`AuthGuard.tsx` + `GET /api/auth/menu`)**:
   - Saat login / membuka halaman admin, `AuthGuard` mengambil daftar menu aktif berdasarkan `role_id` user dan menyimpannya sementara di `sessionStorage` (`alice_auth_menus`).
   - Pencocokan rute bersifat ketat:
     - `/admin` dicocokkan persis.
     - Rute fungsional lain mengizinkan sub-path (contoh: izin `/admin/pegawai` otomatis mencakup `/admin/pegawai/tambah` dan `/admin/pegawai/edit/[id]`).
     - Rute profil (`/admin/profile`, `/admin/profile/edit`) di-whitelist untuk semua user yang sudah login.
4. **Halaman Pengaturan Hak Akses**:
   - Dikelola di `/admin/role/permissions` (`src/app/(admin)/admin/role/permissions/page.tsx`).

---

## 2. Checklist Wajib Saat Membuat Menu / Page Admin Baru

Setiap kali menambahkan halaman baru di `src/app/(admin)/admin/...`:

1. **Daftarkan ke `public.menus`**:
   - Masukkan baris baru (`nama_menu`, `path`, `parent_id`, `icon`, `urutan`, `is_active = true`), atau melalui halaman `/admin/settings/menus`.
2. **Berikan Izin Default di `public.role_menu_access`**:
   - Minimal berikan akses (`can_view = true`, dst.) untuk role `Admin`, serta role terkait (misal `HRD`, `Koordinator`, `Supervisor`) dan pastikan menu induknya (`parent_id`) juga memiliki `can_view = true`.
3. **Bersihkan Cache Menu Client**:
   - Setelah menyimpan perubahan di `/admin/role/permissions`, `sessionStorage` (`alice_auth_menus` & `alice_auth_role`) otomatis dihapus agar menu langsung tampil saat halaman di-refresh.
