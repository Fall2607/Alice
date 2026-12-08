// Path: src/app/data/penilaianKinerjaData.ts

export interface IndikatorPenilaian {
  id: string;
  aspekNo: number;
  aspekNama: string;
  nama: string;
  keterangan?: string;
  bobot: number;
  isManagerial?: boolean;
}

export interface KaryawanKontrakItem {
  id: string;
  nip: string;
  nama_lengkap: string;
  gelar_depan?: string;
  gelar_belakang?: string;
  departemen: string;
  unit: string;
  jabatan: string;
  level: "Staff" | "Koordinator" | "SPV" | "Kanit" | "Manager";
  hasSubordinates: boolean; // Jika true, mengisi Aspek 10 (Managerial)
  tgl_mulai_kontrak: string;
  tgl_selesai_kontrak: string;
  sisa_hari: number;
  
  // Hierarki Penilai:
  // Staff dinilai Koordinator
  // Koordinator dinilai SPV
  // SPV dinilai Direktur / Manager
  penilai: {
    nama: string;
    jabatan: string;
    email: string;
    level: string;
  };

  // Status evaluasi & pengiriman link
  statusPenilaian: "BELUM_DINILAI" | "SELESAI";
  statusKirimLink?: "BELUM_DIKIRIM" | "TERKIRIM";
  evaluasiId?: string;
  magicLinkToken: string;
  tgl_kirim_link?: string;
  tgl_dinilai?: string;
  dinilaiOlehNama?: string;
  sumberPenilaian?: string;
  isDitindaklanjuti?: boolean;
  ditindaklanjutiAt?: string;
  keputusanHrd?: string;
  catatanHrd?: string;

  // Hasil penilaian jika sudah selesai
  hasil?: {
    totalSkor: number;
    indeksPrestasi: number;
    norma: number;
    kategoriNorma: "KURANG" | "CUKUP" | "BAIK" | "EXCELENT";
    scores?: Record<string, number>;
    kontrakTahun?: number;
    kelebihan?: string;
    kekurangan?: string;
    pelatihan?: string;
    catatanSaran?: string;
    rekomendasi: {
      tipe: "KONTRAK" | "TETAP" | "MUTASI" | "PROMOSI" | "DEMOSI" | "TIDAK_LANJUT";
      detail: string;
    };
  };
}

// 10 Aspek & Indikator Penilaian Kinerja Karyawan Resmi RSU Avisena
// Form Penilaian/ HRD/XI/ REV.1
export const INDIKATOR_PENILAIAN_LIST: IndikatorPenilaian[] = [
  // 1. Prestasi Kerja
  {
    id: "pk_1",
    aspekNo: 1,
    aspekNama: "Prestasi Kerja",
    nama: "Kualitas Kerja",
    keterangan: "Tingkat ketelitian, kerapihan, dan kesesuaian hasil kerja terhadap standar SOP.",
    bobot: 5,
  },
  {
    id: "pk_2",
    aspekNo: 1,
    aspekNama: "Prestasi Kerja",
    nama: "Kuantitas Kerja",
    keterangan: "Volume atau jumlah hasil kerja yang diselesaikan sesuai target beban kerja.",
    bobot: 3,
  },
  {
    id: "pk_3",
    aspekNo: 1,
    aspekNama: "Prestasi Kerja",
    nama: "Kecepatan Kerja",
    keterangan: "Ketepatan waktu dan efisiensi durasi penyelesaian tugas kerja harian.",
    bobot: 3,
  },
  {
    id: "pk_4",
    aspekNo: 1,
    aspekNama: "Prestasi Kerja",
    nama: "Inisiatif",
    keterangan: "Kemauan proaktif memulai tindakan tanpa harus menunggu instruksi berulang.",
    bobot: 4,
  },
  {
    id: "pk_5",
    aspekNo: 1,
    aspekNama: "Prestasi Kerja",
    nama: "Penguasaan Bidang Pekerjaan",
    keterangan: "Keahlian teknis, pemahaman tugas pokok, dan keterampilan spesifik unit kerja.",
    bobot: 5,
  },

  // 2. Sikap Kerja
  {
    id: "sk_1",
    aspekNo: 2,
    aspekNama: "Sikap Kerja",
    nama: "SMART (Senyum, Sapa, Salam, Menarik, Antusias, Responsif, Terima Kasih)",
    keterangan: "Penerapan budaya pelayanan ramah dan etika komunikasi kepada pasien & rekan kerja.",
    bobot: 4,
  },

  // 3. Kejujuran
  {
    id: "kj_1",
    aspekNo: 3,
    aspekNama: "Kejujuran",
    nama: "Kejujuran & Integritas Kerja",
    keterangan: "Kejujuran dalam pelaporan, transparansi kerja, dan menjaga kepercayaan instansi.",
    bobot: 5,
  },

  // 4. Kerjasama & Koordinasi
  {
    id: "kk_1",
    aspekNo: 4,
    aspekNama: "Kerjasama & Koordinasi",
    nama: "Komunikasi",
    keterangan: "Kemampuan berkoordinasi, menyampaikan pesan jelas, dan bekerja sama dalam tim.",
    bobot: 4,
  },

  // 5. Kematangan/Kedewasaan
  {
    id: "km_1",
    aspekNo: 5,
    aspekNama: "Kematangan/Kedewasaan",
    nama: "Pendekatan Terhadap Masalah / Obyektifitas",
    keterangan: "Sikap tenang, tidak emosional, dan objektif dalam mencari jalan keluar kendala kerja.",
    bobot: 4,
  },

  // 6. Disiplin
  {
    id: "ds_1",
    aspekNo: 6,
    aspekNama: "Disiplin",
    nama: "Teguran Lisan & Surat Peringatan",
    keterangan: "Kepatuhan terhadap tata tertib rumah sakit, rekam jejak teguran/peringatan.",
    bobot: 4,
  },

  // 7. Kehadiran
  {
    id: "kh_1",
    aspekNo: 7,
    aspekNama: "Kehadiran",
    nama: "Keterlambatan",
    keterangan: "Disiplin jam kedatangan dan kepatuhan waktu pergantian shift.",
    bobot: 3,
  },
  {
    id: "kh_2",
    aspekNo: 7,
    aspekNama: "Kehadiran",
    nama: "Kehandalan",
    keterangan: "Tingkat absensi, pemenuhan jadwal tugas, dan ketersediaan saat dibutuhkan.",
    bobot: 3,
  },

  // 8. Loyalitas
  {
    id: "ly_1",
    aspekNo: 8,
    aspekNama: "Loyalitas",
    nama: "Loyalitas & Dedikasi",
    keterangan: "Komitmen terhadap visi misi rumah sakit dan kesediaan mendukung target bersama.",
    bobot: 5,
  },

  // 9. Inovasi/Kreatifitas
  {
    id: "in_1",
    aspekNo: 9,
    aspekNama: "Inovasi/Kreatifitas",
    nama: "Ide/Gagasan Baru, Kemampuan Berinisiatif, Mandiri Tanpa Pengawasan",
    keterangan: "Kemampuan memberikan usulan perbaikan alur kerja dan mandiri memecahkan masalah.",
    bobot: 4,
  },

  // 10. Kemampuan Managerial (Khusus Level Kanit ke atas yang memiliki bawahan)
  {
    id: "mg_1",
    aspekNo: 10,
    aspekNama: "Kemampuan Managerial",
    nama: "Perencanaan",
    keterangan: "Kemampuan merancang rencana kerja, alokasi sumber daya, dan mitigasi kendala unit.",
    bobot: 4,
    isManagerial: true,
  },
  {
    id: "mg_2",
    aspekNo: 10,
    aspekNama: "Kemampuan Managerial",
    nama: "Kontrol",
    keterangan: "Pengawasan berkala terhadap proses kerja bawahan dan kepatuhan standar pelayanan.",
    bobot: 4,
    isManagerial: true,
  },
  {
    id: "mg_3",
    aspekNo: 10,
    aspekNama: "Kemampuan Managerial",
    nama: "Kepemimpinan",
    keterangan: "Kemampuan memotivasi tim, ketegasan mengambil keputusan, dan menjadi teladan.",
    bobot: 4,
    isManagerial: true,
  },
  {
    id: "mg_4",
    aspekNo: 10,
    aspekNama: "Kemampuan Managerial",
    nama: "Bimbingan & Arahan",
    keterangan: "Membimbing staf bawahan, melakukan transfer ilmu, dan memfasilitasi solusi kerja.",
    bobot: 4,
    isManagerial: true,
  },
];

// Tabel Klasifikasi Norma Resmi
export function getKategoriNorma(normaScore: number): "KURANG" | "CUKUP" | "BAIK" | "EXCELENT" {
  if (normaScore >= 3.50) return "EXCELENT";
  if (normaScore >= 2.76) return "BAIK";
  if (normaScore >= 2.00) return "CUKUP";
  return "KURANG";
}

export function getNormaColorBadge(kategori: "KURANG" | "CUKUP" | "BAIK" | "EXCELENT") {
  switch (kategori) {
    case "EXCELENT":
      return "bg-emerald-100 text-emerald-800 border-emerald-300";
    case "BAIK":
      return "bg-blue-100 text-blue-800 border-blue-300";
    case "CUKUP":
      return "bg-amber-100 text-amber-800 border-amber-300";
    case "KURANG":
      return "bg-rose-100 text-rose-800 border-rose-300";
  }
}
