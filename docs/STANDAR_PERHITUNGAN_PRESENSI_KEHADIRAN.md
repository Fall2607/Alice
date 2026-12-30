# Standar Perhitungan Presensi & Rekapitulasi Kehadiran — Alice HRIS (RSU Avisena)

Dokumen ini mendefinisikan aturan bisnis, variasi cuti (Tahunan & Cuti Khusus), formula matematis, klasifikasi status kehadiran harian, serta arsitektur *Single Source of Truth* untuk seluruh perhitungan presensi kehadiran pegawai pada sistem **Alice HRIS RSU Avisena**.

---

## 1. Arsitektur *Single Source of Truth*

Seluruh perhitungan presensi dan persentase kehadiran terpusat pada satu modul kalkulasi utama agar angka yang tampil di seluruh halaman **100% konsisten dan tidak pernah berselisih**:

- **Core Calculation Engine**: `src/app/lib/absensiRekap.ts` (`calculateAbsensiRekap`)
- **Konstanta & Pemetaan Jenis Cuti**: `src/app/lib/cutiConstants.ts` (`CUTI_TYPE_CONFIGS`, `isCutiKhususType`)
- **Injeksi Jadwal Shift Cuti**: `src/app/api/cuti/inject-shift.ts` (otomatis memetakan `Cuti` untuk Cuti Tahunan dan `Cuti Khusus` untuk seluruh variasi Cuti Khusus)
- **Endpoint API Pengguna**:
  1. `GET /api/absensi/rekap` — Melayani halaman **Rekapitulasi Kehadiran Bulanan** (`/admin/kehadiran/rekap`).
  2. `GET /api/absensi/harian` — Melayani halaman **Rekap Absensi Harian per Unit** (`/admin/kehadiran/harian`).
  3. `GET /api/absensi/dashboard` — Melayani **Dashboard Utama Awal Login** (`/admin` untuk HC Admin, Leader/Atasan, maupun Staf Mandiri) serta **Dashboard Kehadiran** (`/admin/kehadiran/dashboard`).

---

## 2. Aturan Periode Cut-Off Baku (26 – 25)

1. **Siklus Bulanan Cut-Off**:
   - Setiap periode evaluasi kehadiran bulanan RSU Avisena dimulai dari **tanggal 26 bulan sebelumnya** hingga **tanggal 25 bulan berjalan/terpilih** (Zona Waktu: `Asia/Jakarta` / WIB).
2. **Penentuan Periode Aktif Otomatis (`getCutOffPeriod`)**:
   - **Jika tanggal hari ini `< 26`** (misal: 15 November 2026):
     - *Bulan Berjalan (26–25)*: `26 Oktober 2026` s/d `25 November 2026`.
     - *Bulan Lalu (26–25)*: `26 September 2026` s/d `25 Oktober 2026`.
   - **Jika tanggal hari ini `>= 26`** (misal: 27 November 2026):
     - *Bulan Berjalan (26–25)*: `26 November 2026` s/d `25 Desember 2026`.
     - *Bulan Lalu (26–25)*: `26 Oktober 2026` s/d `25 November 2026`.
3. **Batas Evaluasi Hari Berjalan (`dateStr <= todayStr`)**:
   - Perhitungan akumulasi hari kerja dan Alpha hanya mengevaluasi tanggal yang **telah berjalan hingga hari ini (`tanggal <= hari ini`)**.
   - Tanggal masa depan (`tanggal > hari ini`) yang belum memiliki plot Cuti/Cuti Khusus/Sakit/Izin/Libur diberi status `"belum"` (*Belum Waktunya*) dan **tidak dimasukkan ke dalam penyebut** agar persentase kehadiran di awal periode cut-off tidak turun karena hari esok yang belum dijalani.

---

## 3. Kategori Cuti Tahunan vs Cuti Khusus (`My Activity`)

Sistem memisahkan hak cuti pegawai menjadi dua kelompok besar yang terintegrasi dari form pengajuan mandiri (`/admin/my-activity`), persetujuan berjenjang (`Atasan -> SPV -> HC`), hingga injeksi otomatis ke tabel `karyawan_shift` dan papan **Plotting Shift** (`/admin/jadwal-kerja/plotting`):

### 3.1. Cuti Tahunan (`Tahunan`)
- Maksimal **4 hari kerja** dalam satu kali pengajuan mandiri.
- **Memotong** saldo kuota cuti tahunan (`karyawan.sisa_cuti`) saat berstatus `Disetujui`.
- Menginjeksi Master Shift **`Cuti`** ke jadwal pegawai dan tampil pada kolom **Cuti** di Plotting Shift.

### 3.2. Cuti Khusus (`cuti_khusus`)
- **Tidak memotong** saldo kuota cuti tahunan (`karyawan.sisa_cuti`).
- **Tersinkronisasi dengan Plotting Shift & Jadwal Kerja**: Saat pegawai memilih tanggal mulai di kalender, sistem otomatis memilih sejumlah hari kerja efektif sesuai hak jenis cutinya dan **melewati hari Libur/Off jadwal pegawai** (contoh: jika mengambil Cuti Pernikahan 3 hari mulai hari Jumat sedangkan Sabtu & Minggu pada plotting shift/jadwal tetapnya adalah Libur, maka sisa 2 hari cuti otomatis dialihkan ke hari Senin dan Selasa).
- Tersedia kolom upload **Lampiran Bukti Pendukung (Opsional)** (`pengajuan_cuti.lampiran_url`).
- Saat berstatus `Disetujui`, sistem menginjeksi Master Shift **`Cuti Khusus`** hanya pada tanggal-tanggal efektif terpilih ke jadwal pegawai dan menampilkannya pada kolom tersendiri **Cuti Khusus** di Plotting Shift.
- Daftar variasi **Cuti Khusus** resmi RSU Avisena:

| No | Jenis Cuti Khusus | Kuota Hari Efektif | Keterangan Cakupan |
| :-: | :--- | :-: | :--- |
| 1 | **Cuti Pernikahan** | 3 Hari | Pernikahan karyawan yang bersangkutan |
| 2 | **Cuti Pernikahan Anak** | 2 Hari | Pernikahan anak kandung/sah karyawan |
| 3 | **Cuti Meninggal Keluarga Inti** | 2 Hari | Istri, suami, anak, orang tua, atau mertua meninggal dunia |
| 4 | **Cuti Meninggal Saudara Kandung** | 1 Hari | Saudara kandung seibu dan/atau seayah meninggal dunia |
| 5 | **Cuti Meninggal Orang Serumah** | 1 Hari | Orang yang tinggal serumah dengan karyawan meninggal dunia |
| 6 | **Cuti Musibah Kebakaran** | 2 Hari | Musibah kebakaran tempat tinggal karyawan |
| 7 | **Cuti Istri Melahirkan** | 2 Hari | Mendampingi istri sah melahirkan |
| 8 | **Cuti Khitanan Anak** | 2 Hari | Acara khitanan anak karyawan |
| 9 | **Cuti Pembaptisan Anak** | 2 Hari | Acara pembaptisan anak karyawan |

---

## 4. Klasifikasi Status Kehadiran Harian

Untuk setiap pegawai aktif (`is_active = true AND tanggal_keluar IS NULL`) dan setiap tanggal dalam rentang evaluasi:

1. **Cuti Khusus (`cuti_khusus`)**:
   - Pegawai memiliki plot jadwal/shift yang mengandung kata `"cuti khusus"`. Diakui sebagai kehadiran positif (*excused*) dan dipisahkan dari Cuti Tahunan.
2. **Cuti Tahunan (`cuti`)**:
   - Pegawai memiliki plot jadwal/shift yang mengandung kata `"cuti"` (selain `"cuti khusus"`). Diakui sebagai kehadiran positif (*excused*).
3. **Sakit (`sakit`)**:
   - Pegawai memiliki plot jadwal/shift yang mengandung kata `"sakit"` (otomatis terplot saat pengajuan Surat Sakit). Diakui sebagai kehadiran positif (*excused*).
4. **Izin (`izin`)**:
   - Pegawai memiliki plot jadwal/shift yang mengandung kata `"izin"` (selain `"sakit"`). Diakui sebagai kehadiran positif (*excused*).
5. **Hadir Tepat Waktu (`hadir`)**:
   - Terdapat catatan check-in pada tabel `absensi` di tanggal tersebut dengan `is_late = false`.
6. **Hadir Terlambat (`telat`)**:
   - Terdapat catatan check-in pada tabel `absensi` di tanggal tersebut dengan `is_late = true`.
   - *Catatan:* Dalam variabel agregat `totalHadir`, nilai `totalHadir` merupakan gabungan **`Hadir Tepat Waktu + Hadir Terlambat`**, sedangkan `totalTepatWaktu = totalHadir - totalTelat`.
7. **Libur / Day Off (`libur`)**:
   - Pegawai memiliki plot shift yang mengandung kata `"libur"`, `"off"`, `"lepas"`, atau shift tanpa `jam_masuk` (selain Cuti, Cuti Khusus, Izin, dan Sakit); **ATAU**
   - Pegawai memiliki **Jadwal Tetap (*Non-Shift*)** yang terdaftar di `jadwal_kerja_detail` pada hari Sabtu/Minggu (`isWeekend`) dan tidak sedang dijadwalkan piket Sabtu.
8. **Alpha / Tanpa Keterangan (`alpha`)**:
   - Berlaku pada tanggal yang sudah berjalan (`tanggal <= hari ini`) apabila pegawai tidak sedang Cuti Tahunan, tidak Cuti Khusus, tidak Izin/Sakit, tidak Libur resmi, dan tidak memiliki log presensi hadir:
     - **Kasus 1 (Terplotting Shift tetapi Tidak Hadir)**: Pegawai memiliki jadwal shift aktif pada hari tersebut namun tidak melakukan presensi.
     - **Kasus 2 (Tidak Terplotting Shift / `!adaShift`)**: Pegawai yang **belum/tidak terplotting jadwal shiftnya** pada tanggal `<= hari ini` dan tidak hadir **wajib dihitung sebagai Alpha** (`"Belum Diplot (Alpha)"`).

---

## 5. Formula Matematis Persentase Kehadiran

### 5.1. Rumus Harian (1 Hari / Real-Time Hari Ini & Rekap Harian per Unit)
Digunakan pada **Rekap Absensi Harian (`/admin/kehadiran/harian`)** dan kartu *Hadir Hari Ini* di **Dashboard Kehadiran (`/admin/kehadiran/dashboard`)**:

$$\text{Persentase Kehadiran Hari Ini (\%)} = \frac{(\text{Hadir Tepat Waktu} + \text{Hadir Terlambat} + \text{Cuti Tahunan} + \text{Cuti Khusus} + \text{Izin} + \text{Sakit}) \times 100}{\text{Total Karyawan} - \text{Pegawai Libur / Day Off Hari Ini}}$$

### 5.2. Rumus Periode Cut-Off / Multi-Hari (Per Individu & Rata-Rata RS/Unit)
Digunakan pada **Rekapitulasi Kehadiran Bulanan (`/admin/kehadiran/rekap`)**, **Dashboard Utama Awal Login (`/admin`)**, dan **Gauge Kedisiplinan Bulanan (`/admin/kehadiran/dashboard`)** untuk seluruh hari yang telah dievaluasi (`tanggal <= hari ini`):

$$\text{Persentase Kehadiran (\%)} = \frac{(\text{Hadir Tepat Waktu} + \text{Hadir Terlambat} + \text{Cuti Tahunan} + \text{Cuti Khusus} + \text{Izin} + \text{Sakit}) \times 100}{\text{Total Hari Evaluasi} - \text{Total Hari Libur / Day Off}}$$

- **Pembilang (Kehadiran Positif)**:
  $$\text{Pembilang} = \text{Hadir Tepat Waktu} + \text{Hadir Terlambat} + \text{Cuti Tahunan} + \text{Cuti Khusus} + \text{Izin} + \text{Sakit}$$
- **Penyebut (Total Hari Kerja Wajib Non-Libur)**:
  $$\text{Penyebut} = \text{Total Hari Evaluasi} - \text{Libur / Day Off} = \text{Pembilang} + \text{Alpha}$$

### 5.3. Rumus Persentase per Kategori (Cuti Tahunan, Cuti Khusus, Izin, Sakit)

$$\text{Persentase Cuti Tahunan (\%)} = \frac{\text{Total Hari Cuti Tahunan} \times 100}{\text{Total Hari Evaluasi} - \text{Total Hari Libur / Day Off}}$$

$$\text{Persentase Cuti Khusus (\%)} = \frac{\text{Total Hari Cuti Khusus} \times 100}{\text{Total Hari Evaluasi} - \text{Total Hari Libur / Day Off}}$$

$$\text{Persentase Izin (\%)} = \frac{\text{Total Hari Izin} \times 100}{\text{Total Hari Evaluasi} - \text{Total Hari Libur / Day Off}}$$

$$\text{Persentase Sakit (\%)} = \frac{\text{Total Hari Sakit} \times 100}{\text{Total Hari Evaluasi} - \text{Total Hari Libur / Day Off}}$$

---

## 6. Standar Tampilan Kartu KPI & Kolom Tabel di Seluruh Modul

1. **Rekapitulasi Kehadiran Bulanan (`/admin/kehadiran/rekap`)**:
   - Menampilkan **Grid 2 Baris × 4 Kartu (8 Card Sejajar)** dengan angka `font-mono tabular-nums`:
     - *Baris 1*: `Total Karyawan`, `Rata-Rata Kehadiran (%)`, `Tepat Waktu vs Telat`, `Total Alpha & Izin`.
     - *Baris 2*: `Cuti Tahunan`, **`Cuti Khusus`**, `Pegawai Sakit`, `Pegawai Libur`.
   - Tabel Eksekutif, Heatmap Matriks, Modal Detail Harian, dan Ekspor Excel masing-masing menampilkan kolom/indikator terpisah untuk **Cuti Tahunan** (`Indigo`) dan **Cuti Khusus** (`Cyan`).
2. **Rekap Absensi Harian (`/admin/kehadiran/harian`)**:
   - Menampilkan **Grid 2 Baris** (`4 Kartu Utama` + `5 Kartu Status: Cuti Tahunan, Cuti Khusus, Izin, Sakit, Libur`), irisan Donut Chart **Cuti Khusus**, kolom tabel unit **Cuti Khusus**, filter daftar pegawai **Cuti Khusus**, dan kolom **Cuti Khusus** pada file Ekspor Excel Harian.
3. **Dashboard Kehadiran (`/admin/kehadiran/dashboard`) & Dashboard Utama (`/admin`)**:
   - Menampilkan kartu KPI tersendiri untuk **Cuti Khusus** (harian & akumulasi cut-off 26–25) serta segmen progress bar kehadiran harian.
4. **Plotting Shift Karyawan (`/admin/jadwal-kerja/plotting`)**:
   - Menampilkan **8 Kolom Kategori Shift**: `Pagi`, `Middle`, `Siang`, `Malam`, `Libur`, `Cuti`, **`Cuti Khusus`** (read-only otomatis dari persetujuan cuti khusus), dan `Sakit` (read-only otomatis dari surat sakit).
