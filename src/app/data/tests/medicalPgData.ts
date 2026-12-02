// Auto-generated from docx/test_igd.php, docx/test_anak.php, docx/test_kebidanan.php
// Eksklusif untuk posisi Perawat Pelaksana (IGD + Anak = 60 soal, 60 menit) dan Bidan (Kebidanan = 30 soal, 30 menit).

export type PgOptionKey = "A" | "B" | "C" | "D" | "E";

export interface PgQuestionOption {
  readonly key: PgOptionKey;
  readonly text: string;
}

export interface PgQuestionWithKey {
  readonly id: string;
  readonly section: "IGD" | "Anak" | "Kebidanan";
  readonly pertanyaan: string;
  readonly options: readonly PgQuestionOption[];
  readonly correctKey: PgOptionKey;
}

export interface PublicPgQuestion {
  readonly id: string;
  readonly section: "IGD" | "Anak" | "Kebidanan";
  readonly pertanyaan: string;
  readonly options: readonly PgQuestionOption[];
}

export type MedicalPgPackageKey = "perawat_pelaksana" | "bidan";

export interface MedicalPgPackage {
  readonly packageKey: MedicalPgPackageKey;
  readonly title: string;
  readonly subtitle: string;
  readonly durationMinutes: number;
  readonly questions: readonly PgQuestionWithKey[];
}

export const PERAWAT_PELAKSANA_PG_QUESTIONS: readonly PgQuestionWithKey[] = [
  {
    "id": "igd_1",
    "section": "IGD",
    "pertanyaan": "Seorang pasien 35 tahun mengalami chocking sehingga tiba-tiba batuk dan sulit bicara saat sedang makan apel serta tampak mulai kesulitan bernapas. Pasien tampak obesitas.Apakah manuver yang tepat dilakukan terhadap pasien?",
    "options": [
      {
        "key": "A",
        "text": "Back Bows"
      },
      {
        "key": "B",
        "text": "Chest Trust"
      },
      {
        "key": "C",
        "text": "Finger Swab"
      },
      {
        "key": "D",
        "text": "Abdominal Trust"
      },
      {
        "key": "E",
        "text": "Heimlich Manuver"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "igd_2",
    "section": "IGD",
    "pertanyaan": "Seorang laki-laki berusia 25 tahun dilarikan ke IGD karena mengalami overdosis tricyclic antidepresant. Pasien mengalami penurunan kesadaran dengan frekuensi napas 6-10 x/menit. Hasil analisa gas darah pasien adalah pH 7,25; PaCO2 61 mmHg; PaO2 76 mmHg; HCO3- 26 mmHg; SaO2 89%. Apakah interpretasi hasil analisa gas darah yang tepat pada pasien tersebut?",
    "options": [
      {
        "key": "A",
        "text": "Asidosis metabolik tidak terkompensasi"
      },
      {
        "key": "B",
        "text": "Asidosis respiratorik tidak terkompensasi"
      },
      {
        "key": "C",
        "text": "Asidosis respiratorik terkompensasi penuh"
      },
      {
        "key": "D",
        "text": "Asidosis metabolik terkompensasi sebagian"
      },
      {
        "key": "E",
        "text": "Asidosis respiratorik terkompensasi sebagian"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "igd_3",
    "section": "IGD",
    "pertanyaan": "Seorang pasien dirawat dengan fraktur tibia terbuka dan luka robek yang mengenai organ hati. Pasien mendapatkan transfusi darah Packed Red Cell sebanyak 3 kantong dengan indikasi syok hemoragic. Apakah kriteria hasil yang diharapkan pada pasien tersebut?",
    "options": [
      {
        "key": "A",
        "text": "Tidak ada dispnea"
      },
      {
        "key": "B",
        "text": "Tidak ada reaksi alergi"
      },
      {
        "key": "C",
        "text": "Nilai kreatinin meningkat"
      },
      {
        "key": "D",
        "text": "Saturasi oksigen diatas 95%"
      },
      {
        "key": "E",
        "text": "Nilai Hb dalam batas normal"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "igd_4",
    "section": "IGD",
    "pertanyaan": "Pasien perempuan berusia 29 tahun, masuk IGD rumah sakit dengan pasien tidak sadar akibat jatuh dari motor, terdapat luka pada sekitar wajah dan bahu serta kepala, kulit tampak sianosis, tidak ada pergerakan dada, nadi sangat lemah. Apakah tindakan awal yang dilakukan pada pasien?",
    "options": [
      {
        "key": "A",
        "text": "Beri minum"
      },
      {
        "key": "B",
        "text": "Perbaiki posisi"
      },
      {
        "key": "C",
        "text": "Periksa jalan napas"
      },
      {
        "key": "D",
        "text": "Hentikan perdarahan"
      },
      {
        "key": "E",
        "text": "Berikan bantuan napas"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "igd_5",
    "section": "IGD",
    "pertanyaan": "Tim perawat terlibat dalam proses evakuasi korban di suatu daerah yang mengalami bencana gempa bumi. Perawat melakukan triase pada salah satu korban yang mengalami pneumothorax terbuka.Apa warna kode yang harus dipasang oleh perawat pada kasus di atas?",
    "options": [
      {
        "key": "A",
        "text": "Biru"
      },
      {
        "key": "B",
        "text": "Hijau"
      },
      {
        "key": "C",
        "text": "Hitam"
      },
      {
        "key": "D",
        "text": "Merah"
      },
      {
        "key": "E",
        "text": "Kuning"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "igd_6",
    "section": "IGD",
    "pertanyaan": "Seorang bayi berusia 10 bulan dibawa ke IGD oleh keluarganya setelah menelan benda kecil yang tidak sengaja terletak di dekat bayi. Bayi tidak dapat mengeluarkan suara, terdengar suara stridor dan terdapat sumbatan jalan napas total. Setelah dilakukan teknik back blow diikuti chest thrust berulang-ulang sebanyak 5 kali namun sumbatan napas tidak teratasi dan bayi terlihat semakin membiru. Perawat bersiap melakukan CPR. Bagaimana rasio kompresi dan ventilasi yang tepat dilakukan perawat?",
    "options": [
      {
        "key": "A",
        "text": "30 : 2 (satu penolong)"
      },
      {
        "key": "B",
        "text": "30 : 1 (satu penolong)"
      },
      {
        "key": "C",
        "text": "15 : 1 (dua penolong)"
      },
      {
        "key": "D",
        "text": "15 : 1 (satu maupun dua penolong)"
      },
      {
        "key": "E",
        "text": "30 : 2 (satu maupun dua penolong)"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "igd_7",
    "section": "IGD",
    "pertanyaan": "Seorang laki-laki berusia 37 tahun dirawat di RSU AVISENA dengan ulkus peptikum. Hasil pengkajian : pasien mengeluh nyeri ulu hati, mual, muntah dengan warna kehitaman. Pasien terpasang selang NGT tampak residu kehitaman pada selang. Saat ini, perawat menginstruksikan pasien untuk puasa. Apakah tujuan utama dari tindakan tersebut ?",
    "options": [
      {
        "key": "A",
        "text": "Membersihkan lambung"
      },
      {
        "key": "B",
        "text": "Mencegah terjadinya aspirasi"
      },
      {
        "key": "C",
        "text": "Mencegah terjadinya muntah"
      },
      {
        "key": "D",
        "text": "Mengistirahatkan kerja lambung"
      },
      {
        "key": "E",
        "text": "Mencegah terjadinya penyumbatan pada usus"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "igd_8",
    "section": "IGD",
    "pertanyaan": "Seorang perempuan berusia 38 tahun dirawat di RS dengan CHF. Hasil pengkajian : pasien mengeluh sesak napas dengan frekuensi napas 30 x/menit, tampak megap- megap dan penggunaan otot bantu napas serta saturasi oksigen 85%.Apakah tindakan utama yang tepat dilakukan?",
    "options": [
      {
        "key": "A",
        "text": "Menghubungi dokter jaga"
      },
      {
        "key": "B",
        "text": "Memonitor pola napas pasien"
      },
      {
        "key": "C",
        "text": "Memberikan bantuan terapi oksigen"
      },
      {
        "key": "D",
        "text": "Mengatur pasien pada posisi semifowler"
      },
      {
        "key": "E",
        "text": "Melakukan pengecekan analisa gas darah"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "igd_9",
    "section": "IGD",
    "pertanyaan": "Pasien Tn. K berusia 54 tahun dirawat di Rumah Sakit A dengan PPOK. Hasil pengkajian : Tn.K sesak napas dengan frekuensi 29 x/menit, tampak adanya otot bantu napas, badan lemas, dan saat ini pasien terpasang oksigen binasal 4 L/menit sejak 4 hari yang lalu. Apakah tindakan yang kurang tepat dilakukan perawat pada Tn.K?",
    "options": [
      {
        "key": "A",
        "text": "Memonitor kelembaban hidung pasien"
      },
      {
        "key": "B",
        "text": "Mengganti cairan humidifier setiap 6 jam"
      },
      {
        "key": "C",
        "text": "Memperhatikan pemberian konsentrasi oksigen"
      },
      {
        "key": "D",
        "text": "Memonitor adanya tanda-tanda keracunan oksigen"
      },
      {
        "key": "E",
        "text": "Menganjurkan pasien untuk melembabkan hidung secara berkala"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "igd_10",
    "section": "IGD",
    "pertanyaan": "Seorang pasien bernama Ny. L berusia 38 tahun datang ke Poliklinik Bedah dengan keluhan kaki terasa berat, kesemutan dan sering kram pada malam hari. Hasil pengkajian : bengkak dan luka pada ekstremitas bawah, nadi teraba lemah, CRT > 3 detik dan indeks ankle-brachial 0,6. Apakah masalah keperawatan yang tepat?",
    "options": [
      {
        "key": "A",
        "text": "Nyeri akut"
      },
      {
        "key": "B",
        "text": "Kelebihan volume cairan"
      },
      {
        "key": "C",
        "text": "Gangguan mobilitas fisik"
      },
      {
        "key": "D",
        "text": "Gangguan integritas kulit"
      },
      {
        "key": "E",
        "text": "Perfusi jaringan perifer tidak efektif"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "igd_11",
    "section": "IGD",
    "pertanyaan": "Pasien Ny. A berusia 35 tahun dirawat di RS dengan cedera medulla spinalis. Hasil pengkajian : pasien kesulitan menggerakkan panggul dan ekstremitas bawah, nyeri saat digerakkan, rentang gerak menurun, ekstremitas teraba dingin, TD 110/70 mm/Hg, HR 70 x/menit dan terpasang kateter urine. Apakah diagnosa keperawatan utama yang tepat?",
    "options": [
      {
        "key": "A",
        "text": "Nyeri akut"
      },
      {
        "key": "B",
        "text": "Resiko syok"
      },
      {
        "key": "C",
        "text": "Gangguan mobilitas fisik"
      },
      {
        "key": "D",
        "text": "Gangguan eliminasi urine"
      },
      {
        "key": "E",
        "text": "Ketidakefektifan perfusi jaringan perifer"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "igd_12",
    "section": "IGD",
    "pertanyaan": "Pasien Tn. D berusia 42 tahun dirawat di bangsal bedah dengan seizure disorder setelah mengalami vulnus punctum pada telapak kaki pasien. Perawat akan memberikan injeksi Phenobarbital pada lokasi ventrogluteal.Apakah tindakan yang dilakukan perawat setelah menggunakan handscoon?",
    "options": [
      {
        "key": "A",
        "text": "Menyiapkan obat"
      },
      {
        "key": "B",
        "text": "Identifikasi pasien"
      },
      {
        "key": "C",
        "text": "Memposisikan pasien supinasi"
      },
      {
        "key": "D",
        "text": "Menyuntikkan obat dengan sudut 90 derajat"
      },
      {
        "key": "E",
        "text": "Membersihkan lokasi penyuntikan dengan kapas alkohol"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "igd_13",
    "section": "IGD",
    "pertanyaan": "Seorang anak berusia 3 tahun masuk IGD dengan keluhan demam tinggi, mual, muntah, tidak nafsu makan, badan lemah dan diare dengan frekuensi 2 kali per 24 jam. Hasil pengkajian : suhu tubuh anak 39,4 ̊C, kulit teraba hangat, frekuensi napas 30 x/menit dan frekuensi nadi 105 x/menit. Apakah masalah keperawatan yang tepat?",
    "options": [
      {
        "key": "A",
        "text": "Mual"
      },
      {
        "key": "B",
        "text": "Diare"
      },
      {
        "key": "C",
        "text": "Hipertermi"
      },
      {
        "key": "D",
        "text": "Defisit nutrisi"
      },
      {
        "key": "E",
        "text": "Intoleransi aktivitas"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "igd_14",
    "section": "IGD",
    "pertanyaan": "Pasien An. C di rawat di ruang anak dengan DHF, pasien mendapatkan terapi obat amoxan 3 x125 mg. Jika obat di campur dengan larutan aquabidest 4cc. Berapa cc yang harus di berikan kepada pasien dengan menggunakan spuit 3cc?",
    "options": [
      {
        "key": "A",
        "text": "1cc"
      },
      {
        "key": "B",
        "text": "2cc"
      },
      {
        "key": "C",
        "text": "1⁄2cc"
      },
      {
        "key": "D",
        "text": "1 1⁄2cc"
      },
      {
        "key": "E",
        "text": "2 1⁄2cc"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "igd_15",
    "section": "IGD",
    "pertanyaan": "Perawat mengetahui anak berusia 7 tahun tersedak, tetapi saat ini masih sadar dan terjaga. Perawat bergegas untuk melakukan manuver abdominal thrust. Di mana seharusnya perawat menempatkan kedua tangannya?",
    "options": [
      {
        "key": "A",
        "text": "Pusar dan dada"
      },
      {
        "key": "B",
        "text": "Umbilikus dan paha"
      },
      {
        "key": "C",
        "text": "Perut bawah dan dada"
      },
      {
        "key": "D",
        "text": "Umbilikus dan processus xiphoideus"
      },
      {
        "key": "E",
        "text": "Paha (groin) dan processus xiphoideus"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "igd_16",
    "section": "IGD",
    "pertanyaan": "Seorang wanita berusia 26 tahun, primigravida kehamilan 22 minggu datang ke poliklinik dengan keluhan saat BAK merasa panas, dan gatal di daerah kemaluan. Selain keluhan di atas, pasien beberapa kali mengungkapkan kekhawatiran tentang janinnya akibat gejala yang dirasakannya. Manakah masalah keperawatan utama yang tepat untuk pasien ini?",
    "options": [
      {
        "key": "A",
        "text": "Ansietas"
      },
      {
        "key": "B",
        "text": "Resiko alergi"
      },
      {
        "key": "C",
        "text": "Nyeri Akut"
      },
      {
        "key": "D",
        "text": "Kerusakan integritas kulit"
      },
      {
        "key": "E",
        "text": "Gangguan pola eleminasi urin"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "igd_17",
    "section": "IGD",
    "pertanyaan": "Seorang perawat mengumpulkan data dari pasien dengan kehamilan kembar tiga. Pasien memiliki anak berusia 3 tahun yang lahir pada usia gestasi 39 minggu. Manakah dokumentasi perawat terhadap status gravid dan para pada klien tersebut?",
    "options": [
      {
        "key": "A",
        "text": "Gravida I, para I"
      },
      {
        "key": "B",
        "text": "Gravida II, para I"
      },
      {
        "key": "C",
        "text": "Gravida II, para II"
      },
      {
        "key": "D",
        "text": "Gravida III, para II"
      },
      {
        "key": "E",
        "text": "Gravida III, para III"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "igd_18",
    "section": "IGD",
    "pertanyaan": "Seorang menanyakan kepada perawat mengapa BBL membutuhkan injeksi vitamin K. Manakah pernyataan perawat yang sebaiknya diberikan kepada pasien?",
    "options": [
      {
        "key": "A",
        "text": "“Sudah merupakan prosedur tetap untuk setiap BBL harus diberikan vitamin K”"
      },
      {
        "key": "B",
        "text": "“Bayi anda yang baru lahir membutuhkan vitamin K untuk meningkatkan imunitas”"
      },
      {
        "key": "C",
        "text": "“Vitamin K akan mencegah bayi anda mengalami penyakit kuning (Jaundice)”"
      },
      {
        "key": "D",
        "text": "“BBL memiliki pencernaan yang steril. Vitamin K akan mengkolonisasi bakteri yang diperlukan”"
      },
      {
        "key": "E",
        "text": "“BBL mengalami defisiensi vitamin K. Injeksi ini mencegah bayi anda dari perdarahan yang abnormal”."
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "igd_19",
    "section": "IGD",
    "pertanyaan": "Keluarga pasien yang merupakan keluarga dengan tahap perkembangan keluarga pemula, keluarga berlatar pendidikan tamat SMP. Dari hasil pengkajian, suami mengeluh pusing dan sesak dengan TD 160/100 mmHg, napas 28 x/menit, nadi 120 x/menit, suhu 37 ̊C. Diketahui suami memiliki riwayat merokok dan mengkonsumsi minuman beralkohol. Apakah masalah keperawatan utama pasien tersebut?",
    "options": [
      {
        "key": "A",
        "text": "Nyeri kepala"
      },
      {
        "key": "B",
        "text": "Defisit pengetahuan"
      },
      {
        "key": "C",
        "text": "Koping tidak efektif"
      },
      {
        "key": "D",
        "text": "Pola napas tidak efektif"
      },
      {
        "key": "E",
        "text": "Penurunan cardiac output"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "igd_20",
    "section": "IGD",
    "pertanyaan": "Sebuah keluarga saat dilakukan pengkajian mengatakan jarang makan ikan. Menurut kepercayaan keluarga tersebut jika makan ikan maka akan cacingan. Apa strategi asuhan keperawatan budaya yang tepat untuk mengatasi masalah pasien?",
    "options": [
      {
        "key": "A",
        "text": "Merekontruksi budaya pasien"
      },
      {
        "key": "B",
        "text": "Merujuk ibu ke puskesmas terdekat"
      },
      {
        "key": "C",
        "text": "Mempertahankan budaya dan anjuran masyarakat"
      },
      {
        "key": "D",
        "text": "Melakukan negosiasi untuk mengganti sumber protein lain"
      },
      {
        "key": "E",
        "text": "Mempengaruhi ibu untuk melanggar anjuran masyarakat yang salah"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "igd_21",
    "section": "IGD",
    "pertanyaan": "Manakah intervensi keperawatan yang tepat dilakukan pada pasien lanjut usia dengan presbikusis yang mengalami gangguan pendengaran?",
    "options": [
      {
        "key": "A",
        "text": "Bicara lebih pelan"
      },
      {
        "key": "B",
        "text": "Bicara lebih keras"
      },
      {
        "key": "C",
        "text": "Gunakan bahasa isyarat"
      },
      {
        "key": "D",
        "text": "Gunakan nada suara yang tinggi"
      },
      {
        "key": "E",
        "text": "Gunakan nada suara yang rendah"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "igd_22",
    "section": "IGD",
    "pertanyaan": "Suatu kelurahan berada di lingkungan industri yang menghasilkan limbah asap, 30 % masyarakat menderita ISPA, 15 % diantaranya adalah anak-anak. Masyarakat mengatakan tidak mau menggunakan masker karena merasa tidak nyaman. Perawat memberikan pendidikan kesehatan tentang pentingnya penggunaan masker. Apakah strategi intervensi yang dilakukan oleh perawat?",
    "options": [
      {
        "key": "A",
        "text": "Supervisi"
      },
      {
        "key": "B",
        "text": "Advokasi"
      },
      {
        "key": "C",
        "text": "Kemitraan"
      },
      {
        "key": "D",
        "text": "Promosi kesehatan"
      },
      {
        "key": "E",
        "text": "Pemberdayaan masyarakat"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "igd_23",
    "section": "IGD",
    "pertanyaan": "Manakah yang termasuk ke dalam sasaran keselamatan pasien?",
    "options": [
      {
        "key": "A",
        "text": "Ketepatan edukasi pasien"
      },
      {
        "key": "B",
        "text": "Peningkatan pelayanan efektif"
      },
      {
        "key": "C",
        "text": "Kepastian tepat lokasi,tepat pasien,dan tepat prosedur oprasi"
      },
      {
        "key": "D",
        "text": "Pengurangan resiko tinggi"
      },
      {
        "key": "E",
        "text": "Peninkatan keamanan obat anti nyeri"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "igd_24",
    "section": "IGD",
    "pertanyaan": "Di bawah ini adalah five moment mencuci tangan,Kecuali",
    "options": [
      {
        "key": "A",
        "text": "Sebelum kontak dengan pasien"
      },
      {
        "key": "B",
        "text": "Sebelum melakukan tindakan aseptic"
      },
      {
        "key": "C",
        "text": "Sesudah melakukan tindakan aseptic"
      },
      {
        "key": "D",
        "text": "Sesudah terkena cairan tubuh pasien"
      },
      {
        "key": "E",
        "text": "Sesudah kontak dengan pasien"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "igd_25",
    "section": "IGD",
    "pertanyaan": "Apa kepanjangan dari HPK ?",
    "options": [
      {
        "key": "A",
        "text": "Hak Pasien dan Keluarga"
      },
      {
        "key": "B",
        "text": "Hak Peraturan dan Keluarga"
      },
      {
        "key": "C",
        "text": "Hari Pertama Kerja"
      },
      {
        "key": "D",
        "text": "Hak Pasien dan Kita"
      },
      {
        "key": "E",
        "text": "Hak Perawat dan Keluarga"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "igd_26",
    "section": "IGD",
    "pertanyaan": "Gelang Identitas warna Ungu adalah gelang untuk menandakan situasi apa?",
    "options": [
      {
        "key": "A",
        "text": "Penolakan dilakukan tindakan resusitasi jantung paru"
      },
      {
        "key": "B",
        "text": "Resiko Jatuh"
      },
      {
        "key": "C",
        "text": "Resiko Infeksi nasokomial"
      },
      {
        "key": "D",
        "text": "Tanda Alergi obat"
      },
      {
        "key": "E",
        "text": "Pasien dengan kemotherapi"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "igd_27",
    "section": "IGD",
    "pertanyaan": "Meminta second opini terhadap pendapat dokter adalah termasuk ke dalam ?",
    "options": [
      {
        "key": "A",
        "text": "Kewajiban Pasien"
      },
      {
        "key": "B",
        "text": "Hak Pasien dan Keluarga"
      },
      {
        "key": "C",
        "text": "Peraturan Rumah Sakit"
      },
      {
        "key": "D",
        "text": "Kemauan pasien itu sendiri"
      },
      {
        "key": "E",
        "text": "Hak dan Kewajiban Pasien"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "igd_28",
    "section": "IGD",
    "pertanyaan": "Berapa waktu yang di butuhkan untuk metode cuci tangan menggunakan handrub?",
    "options": [
      {
        "key": "A",
        "text": "60-80 Detik"
      },
      {
        "key": "B",
        "text": "20-30 Detik"
      },
      {
        "key": "C",
        "text": "10-20 Detik"
      },
      {
        "key": "D",
        "text": "15-20 Detik"
      },
      {
        "key": "E",
        "text": "50-60 Detik"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "igd_29",
    "section": "IGD",
    "pertanyaan": "Apa singkatan dari SBAR?",
    "options": [
      {
        "key": "A",
        "text": "Situasi ,Background, Assesment, Recomendasi"
      },
      {
        "key": "B",
        "text": "Subjektif, Background, Assesment, Recommendasi"
      },
      {
        "key": "C",
        "text": "Situasi, Background, Analisa, Recomendasi"
      },
      {
        "key": "D",
        "text": "Subjektif, Background, Assesment, Record"
      },
      {
        "key": "E",
        "text": "Situasi,Baca, Assesment, Record"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "igd_30",
    "section": "IGD",
    "pertanyaan": "Infeksi Silang yang terjadi pada perawat atau pasien saat dilakukan perawatan di rumah sakit di sebut",
    "options": [
      {
        "key": "A",
        "text": "Infeksi primer"
      },
      {
        "key": "B",
        "text": "Infeksi sekunder"
      },
      {
        "key": "C",
        "text": "Infeksi tersier"
      },
      {
        "key": "D",
        "text": "Infeksi nasokomial"
      },
      {
        "key": "E",
        "text": "Infeksi virus dan bakteri"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "anak_1",
    "section": "Anak",
    "pertanyaan": "Manakah yang termasuk ke dalam sasaran keselamatan pasien?",
    "options": [
      {
        "key": "A",
        "text": "Ketepatan edukasi pasien"
      },
      {
        "key": "B",
        "text": "Peningkatan pelayanan efektif"
      },
      {
        "key": "C",
        "text": "Kepastian tepat lokasi,tepat pasien,dan tepat prosedur oprasi"
      },
      {
        "key": "D",
        "text": "Pengurangan resiko tinggi"
      },
      {
        "key": "E",
        "text": "Peninkatan keamanan obat anti nyeri"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "anak_2",
    "section": "Anak",
    "pertanyaan": "Di bawah ini adalah five moment mencuci tangan,Kecuali",
    "options": [
      {
        "key": "A",
        "text": "Sebelum kontak dengan pasien"
      },
      {
        "key": "B",
        "text": "Sebelum melakukan tindakan aseptic"
      },
      {
        "key": "C",
        "text": "Sesudah melakukan tindakan aseptic"
      },
      {
        "key": "D",
        "text": "Sesudah terkena cairan tubuh pasien"
      },
      {
        "key": "E",
        "text": "Sesudah kontak dengan pasien"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "anak_3",
    "section": "Anak",
    "pertanyaan": "Apa kepanjangan dari HPK ?",
    "options": [
      {
        "key": "A",
        "text": "Hak Pasien dan Keluarga"
      },
      {
        "key": "B",
        "text": "Hak Peraturan dan Keluarga"
      },
      {
        "key": "C",
        "text": "Hari Pertama Kerja"
      },
      {
        "key": "D",
        "text": "Hak Pasien dan Kita"
      },
      {
        "key": "E",
        "text": "Hak Perawat dan Keluarga"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "anak_4",
    "section": "Anak",
    "pertanyaan": "Gelang Identitas warna Ungu adalah gelang untuk menandakan situasi apa?",
    "options": [
      {
        "key": "A",
        "text": "Penolakan dilakukan tindakan resusitasi jantung paru"
      },
      {
        "key": "B",
        "text": "Resiko Jatuh"
      },
      {
        "key": "C",
        "text": "Resiko Infeksi nasokomial"
      },
      {
        "key": "D",
        "text": "Tanda Alergi obat"
      },
      {
        "key": "E",
        "text": "Pasien dengan kemotherapi"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "anak_5",
    "section": "Anak",
    "pertanyaan": "Meminta second opini terhadap pendapat dokter adalah termasuk ke dalam ?",
    "options": [
      {
        "key": "A",
        "text": "Kewajiban Pasien"
      },
      {
        "key": "B",
        "text": "Hak Pasien dan Keluarga"
      },
      {
        "key": "C",
        "text": "Peraturan Rumah Sakit"
      },
      {
        "key": "D",
        "text": "Kemauan pasien itu sendiri"
      },
      {
        "key": "E",
        "text": "Hak dan Kewajiban Pasien"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "anak_6",
    "section": "Anak",
    "pertanyaan": "Berapa waktu yang di butuhkan untuk metode cuci tangan menggunakan handrub?",
    "options": [
      {
        "key": "A",
        "text": "60-80 Detik"
      },
      {
        "key": "B",
        "text": "20-30 Detik"
      },
      {
        "key": "C",
        "text": "10-20 Detik"
      },
      {
        "key": "D",
        "text": "15-20 Detik"
      },
      {
        "key": "E",
        "text": "50-60 Detik"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "anak_7",
    "section": "Anak",
    "pertanyaan": "Apa singkatan dari SBAR?",
    "options": [
      {
        "key": "A",
        "text": "Situasi ,Background, Assesment, Recomendasi"
      },
      {
        "key": "B",
        "text": "Subjektif, Background, Assesment, Recommendasi"
      },
      {
        "key": "C",
        "text": "Situasi, Background, Analisa, Recomendasi"
      },
      {
        "key": "D",
        "text": "Subjektif, Background, Assesment, Record"
      },
      {
        "key": "E",
        "text": "Situasi,Baca, Assesment, Record"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "anak_8",
    "section": "Anak",
    "pertanyaan": "Infeksi Silang yang terjadi pada perawat atau pasien saat dilakukan perawatan di rumah sakit di sebut",
    "options": [
      {
        "key": "A",
        "text": "Infeksi primer"
      },
      {
        "key": "B",
        "text": "Infeksi sekunder"
      },
      {
        "key": "C",
        "text": "Infeksi tersier"
      },
      {
        "key": "D",
        "text": "Infeksi nasokomial"
      },
      {
        "key": "E",
        "text": "Infeksi virus dan bakteri"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "anak_9",
    "section": "Anak",
    "pertanyaan": "Seorang bayi (7 bulan) dilarikan ke IGD setelah menelan permen yang tidak sengaja dijatuhkan di lantai. Bayi tidak dapat mengeluarkan suara, terdengan suara stridor dan terdapat sumbatan jalan napas total. Setelah dilakukan teknik back blow diikuti chect thrust berulang-ulang sebanyak 5 kali namun sumbatan jalan nafas tidak teratasi dan bayi terlihat semakin membiru. Perawat bersiap melakukan CPR. Berapakah rasio kompresi : ventilasi yang tepat dilakukan perawat tersebut ?",
    "options": [
      {
        "key": "A",
        "text": "30 : 2 (satu penolong)"
      },
      {
        "key": "B",
        "text": "15 : 1 (dua penolong)"
      },
      {
        "key": "C",
        "text": "30 : 2 (satu maupun dua penolong)"
      },
      {
        "key": "D",
        "text": "15 : 1 (satu maupun dua penolong)"
      },
      {
        "key": "E",
        "text": "Salah Semua"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "anak_10",
    "section": "Anak",
    "pertanyaan": "Seorang bayi baru lahir dengan keadaan tubuh kemerahan, ekstremitas pucat, gerakan fleksi, frekuensi nadi 80 x/menit, tidak menangis, menyeringai. Berapa skor APGAR pada kasus bayi diatas ?",
    "options": [
      {
        "key": "A",
        "text": "6"
      },
      {
        "key": "B",
        "text": "5"
      },
      {
        "key": "C",
        "text": "4"
      },
      {
        "key": "D",
        "text": "3"
      },
      {
        "key": "E",
        "text": "2"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "anak_11",
    "section": "Anak",
    "pertanyaan": "Seorang kelompok triase bencana gempa bumi menemukan korban trauma dengan kondisi masih dalam keadaan sadar, pernapasan 22 x/menit dan nadi 97 x/menit. Korban mengeluh nyeri ekstremitas dan tidak dapat menggerakan ekstremitas distal. Korban dicurigai mengalami cedera servikal. Apakah alat mobilisasi yang paling aman digunakan pada korban terebut ?",
    "options": [
      {
        "key": "A",
        "text": "Kendrick Extrication Device (KED)"
      },
      {
        "key": "B",
        "text": "Long spine board"
      },
      {
        "key": "C",
        "text": "Short spine board"
      },
      {
        "key": "D",
        "text": "Basket sretcher"
      },
      {
        "key": "E",
        "text": "Scoop stretcher"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "anak_12",
    "section": "Anak",
    "pertanyaan": "Seorang anak laki-laki berusia 8 tahun dibawa keluarga ke IGD setelah mengalami tenggelam di kolam renang dan henti nafas, orang tua mengetakan bahwa anaknya masih terlihat bernapas dan masih teraba nadi sesaat sebelum sampai ke rumah sakit. Setelah 5 siklus RJP dilakukan evaluasi dan masih belum teraba denyutan nadi karotis. Selanjutnya tim memasang airway definitive dengan ETT dan telah berhasil dilakukan. Apakah tindakan perawat selanjutnya ?",
    "options": [
      {
        "key": "A",
        "text": "Melanjutkan kompresi 100-120 x/menit dan ventilasi 20x/menit"
      },
      {
        "key": "B",
        "text": "Melanjutkan pemberian kompresi dan vensilasi (15:2)"
      },
      {
        "key": "C",
        "text": "Melakukan pemberian kompresi dan ventilasi (30:2)"
      },
      {
        "key": "D",
        "text": "Melanjutkan pemberian ventilasi saja setiap 3 detik"
      },
      {
        "key": "E",
        "text": "Melakukan tindakan defibrilasi 2 joule /kgBB"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "anak_13",
    "section": "Anak",
    "pertanyaan": "Seorang perawat sedang bertugas diruang rawat inap, mendapati seorang pasien berusia 14 tahun tidak ada repon, pasien tidak bernafas, dan tidak teraba nadi. Saat ini perawat akan memulai kompresi dada. Untuk mendapatkan high quality CPR, berapakah kecepatan dan kedalaman kompresi yang harus dilakukan perawat ?",
    "options": [
      {
        "key": "A",
        "text": "120x/menit; 6-8 cm"
      },
      {
        "key": "B",
        "text": "< 120 x/menit; 6-8 cm"
      },
      {
        "key": "C",
        "text": "60-100 x/menit; 2-3 cm"
      },
      {
        "key": "D",
        "text": "80-120 x/menit; 3-5 cm"
      },
      {
        "key": "E",
        "text": "100-120 x/menit; 5-6 cm"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "anak_14",
    "section": "Anak",
    "pertanyaan": "Seorang anak berusia 15 tahun dibawa ayahnya ke IGD. Anak tampak sulit bernafas, sulit bicara, batuk dan terdengar bunyi napas stridor. Ibu pasien menjelaskan kondisi ini terjadi sejak 30 menit yang lalu ketika pasien sedang memakan buah salak. Apakah teknik pembebasan jalan nafas yang tepat dilakukan pada pasien ?",
    "options": [
      {
        "key": "A",
        "text": "Chest trust"
      },
      {
        "key": "B",
        "text": "Sapuan jari"
      },
      {
        "key": "C",
        "text": "Sniffing position"
      },
      {
        "key": "D",
        "text": "Heimlich maneuver"
      },
      {
        "key": "E",
        "text": "Anjurkan pasien untuk muntah"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "anak_15",
    "section": "Anak",
    "pertanyaan": "Seorang perawat pulang dari dinas pagi, mendapati korban kecelakaan angkutan umum dengan 5 orang korban, satu orang laki-laki umur 40 tahun dengan fraktur terbuka pada ekstremitas, seorang perempuan hamil 8 bulan mengalami trauma abdomen dengan perdarahan pervagina, satu orang wanita 17 tahun dengan kondisi tidak sadar, seorang anak laki-laki 5 tahun menangis histeris, dan seorang wanita 80 tahun dengan trauma pada kepala. Pada kejadian di atas, apa tindakan yang bisa dilakukan oleh perawat?",
    "options": [
      {
        "key": "A",
        "text": "Meminta bantuan"
      },
      {
        "key": "B",
        "text": "Melakukan triage sebelum menolong"
      },
      {
        "key": "C",
        "text": "Memindahkan korban ke tempat aman"
      },
      {
        "key": "D",
        "text": "Menolong ibu hamil yang mengalami perdarahan"
      },
      {
        "key": "E",
        "text": "Menolong wanita 80 tahun dengan trauma kepala"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "anak_16",
    "section": "Anak",
    "pertanyaan": "Seorang anak usia 5 tahun masuk rumah sakit dengan kemungkinan diagnosa sindrom nefrotik. Manakah gejala yang sebaiknya diobservasi oleh perawat?",
    "options": [
      {
        "key": "A",
        "text": "Mual"
      },
      {
        "key": "B",
        "text": "Muntah"
      },
      {
        "key": "C",
        "text": "Proteinuria"
      },
      {
        "key": "D",
        "text": "Penurunan serum lipid"
      },
      {
        "key": "E",
        "text": "Kehilangan berat badan"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "anak_17",
    "section": "Anak",
    "pertanyaan": "Seorang perawat diintruksikan untuk merawat anak dengan glomerulonefritis. Perawat melihat riwayat kesehatan anak. Manakah gejala dari glomerulonefritis yang dapat didokumentasikan oleh perawat?",
    "options": [
      {
        "key": "A",
        "text": "Hipotensi"
      },
      {
        "key": "B",
        "text": "Penurunan BJU"
      },
      {
        "key": "C",
        "text": "Urin berwarna kuning"
      },
      {
        "key": "D",
        "text": "Urine berwarna merah kecoklatan"
      },
      {
        "key": "E",
        "text": "Penurunan Blood urea nitrogen (BUN)"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "anak_18",
    "section": "Anak",
    "pertanyaan": "Seorang anak berusia 5 tahun di bawa ke Rumah Sakit dengan kecurigaan Lymphocitic Leukemia (ALL). Pemeriksaan diagnostik manakah yang perlu di ketahui perawat untuk meyakinkan kecurigaan ALL ?",
    "options": [
      {
        "key": "A",
        "text": "Fungsi lumbal"
      },
      {
        "key": "B",
        "text": "Biopsi sumsum tulang"
      },
      {
        "key": "C",
        "text": "Pemeriksaan hitung platelet"
      },
      {
        "key": "D",
        "text": "Pemeriksaan hitung sel darah putih"
      },
      {
        "key": "E",
        "text": "Pemeriksaan hitung sel darah merah"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "anak_19",
    "section": "Anak",
    "pertanyaan": "Seorang perawat ditugaskan untuk merawat 5 orang pasien dan menghabiskan waktunya untuk merawat 1 orang diantaranya yang baru kembali dari kamar bedah. Perawat tidak minta asisten dan tidak memonitor pasien yang lain. Pada siang hari, seorang pasiennya turun dari tempat tidur tanpa bantuan dan jatuh dari tempat tidur, sehingga lengannya patah. Manakah perilaku perawat yang menggambarkan kelalaian dalam bekerja?",
    "options": [
      {
        "key": "A",
        "text": "Tangan pasien yang mengalami patah"
      },
      {
        "key": "B",
        "text": "Membiarkan pasien turun dari tempat tidur"
      },
      {
        "key": "C",
        "text": "Perawat tidak mengecek secara teratur pasien lain"
      },
      {
        "key": "D",
        "text": "Perawat melakukan asuhan keperawatan kepada 4 orang pasien"
      },
      {
        "key": "E",
        "text": "Menghabiskan sebagian besar waktunya merawat seorang paisen yang baru kembali dari kamar bedah"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "anak_20",
    "section": "Anak",
    "pertanyaan": "Perawat di klinik sedang melakukan tinjauan pada catatan medis seorang anak yang baru saja dikunjungi oleh petugas kesehatan dan terdiagnosis dengan suspek stenosis aorta. Manifestasi klinik spesifik yang diharapankan perawat untuk tertulis terkait dengan kelainan adalah?",
    "options": [
      {
        "key": "A",
        "text": "Pucat"
      },
      {
        "key": "B",
        "text": "Hiperaktivitas"
      },
      {
        "key": "C",
        "text": "Kesulitan bernapas"
      },
      {
        "key": "D",
        "text": "Gangguan pencernaan"
      },
      {
        "key": "E",
        "text": "Intoleransi terhadap latihan"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "anak_21",
    "section": "Anak",
    "pertanyaan": "Seorang perawat menanyakan kepada ibu tentang faktor pencetus rasa nyeri yang dialami anaknya dengan penyakit anemia sel sabit. Jika teridentifikasi oleh ibu terkait faktor pencetusnya, manakah identifikasi faktor pencetus yang perlu diedukasi kembali selanjutnya oleh perawat?",
    "options": [
      {
        "key": "A",
        "text": "Stress"
      },
      {
        "key": "B",
        "text": "Infeksi"
      },
      {
        "key": "C",
        "text": "Trauma"
      },
      {
        "key": "D",
        "text": "Hipoksemia"
      },
      {
        "key": "E",
        "text": "Kekurangan cairan"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "anak_22",
    "section": "Anak",
    "pertanyaan": "Seorang perawat sedang merawat anak dengan penyakit invaginasi. Manakah gejala yang sebaiknya perawat perhatikan pada anak tersebut ?",
    "options": [
      {
        "key": "A",
        "text": "Diare"
      },
      {
        "key": "B",
        "text": "Diare bercampur lendir"
      },
      {
        "key": "C",
        "text": "Muntah proyektif yang berlebihan"
      },
      {
        "key": "D",
        "text": "Feses terbentuk panjang seperti pita"
      },
      {
        "key": "E",
        "text": "Adanya darah dan lendir pada feses"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "anak_23",
    "section": "Anak",
    "pertanyaan": "Perawat menganalisis nilai laboratorium dari An. K dengan leukemia yang mendapat kemoterapi. Perawat mencatat bahwa jumlah trombosit 19.500 sel/mm3. Berdasarkan hasil laboratorium ini, apakah intervensi yang harus perawat dokumentasikan dalam rencana perawatan ?",
    "options": [
      {
        "key": "A",
        "text": "Memonitor suhu setiap 4 jam"
      },
      {
        "key": "B",
        "text": "Perhatikan adanya perdarahan"
      },
      {
        "key": "C",
        "text": "Memonitor tanda-tanda infeksi"
      },
      {
        "key": "D",
        "text": "Memulai kewaspadaan isolasi pelindung"
      },
      {
        "key": "E",
        "text": "Mempertahankan mencuci tangan secara sering dan menyeluruh"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "anak_24",
    "section": "Anak",
    "pertanyaan": "Seorang ibu datang ke IGD dengan anaknya 4 tahun dan menyatakan bahwa anaknya jatuh dari tempat tidur, diduga cedera kepala, dan perawat memeriksa status jalan napas anak dan mengkaji anak tanda-tanda dini dan lambat peningkatakan tekenan intrakranial pada anak. Apakah tanda lambat dari peningkatakan tekanan intrakranial ?",
    "options": [
      {
        "key": "A",
        "text": "Mual"
      },
      {
        "key": "B",
        "text": "Iritabilitas"
      },
      {
        "key": "C",
        "text": "Bradikardia"
      },
      {
        "key": "D",
        "text": "Sakit kepala"
      },
      {
        "key": "E",
        "text": "Gangguan visual (diplopia)"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "anak_25",
    "section": "Anak",
    "pertanyaan": "Perawat komunitas mengunjungi sebuah Pesantren. Hasil kunjungan pada bulan Desember 2020 terjadi kasus DBD pada 15% santri, 8 bulan lalu terjadi kasus yang sama pada 20% santri. Hasil pengamatan terdapat genangan air pada pot-pot dan kaleng bekas minuman dan selokan yang tidak tertutup. Apakah tindakan prioritas yang dilakukan perawat komunitas?",
    "options": [
      {
        "key": "A",
        "text": "Melakukan P3M"
      },
      {
        "key": "B",
        "text": "Memberikan kelambu pada warga Pesantren"
      },
      {
        "key": "C",
        "text": "Melakukan fogging terhadap lingkungan Pesantren"
      },
      {
        "key": "D",
        "text": "Bersama sama warga Pesantren membersihkan lingkungan"
      },
      {
        "key": "E",
        "text": "Melindungi warga Pesantren dari gigitan nyamuk dengan mengunakan lotion anti nyamuk"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "anak_26",
    "section": "Anak",
    "pertanyaan": "Seorang anak laki-laki dengan usia 6 tahun dibawa keluarganya ke IGD karena mengeluh sesak nafas, dan tidak nafsu makan. Dari hasil pengkajian didapatkan data : suara terdengar murmur, ekstremitas teraba dingin dengan CRT > 3 detik. Hasil TTV menunjukan RR 27 x/menit, HR 1100 x/menit, T 36,4 ̊C. Keluarga mengatakan bahwa anak mudah lelah dan semakin sesak ketika beraktivitas normal. Apakah diagnosa keperawatan utama pada kasus tersebut?",
    "options": [
      {
        "key": "A",
        "text": "Intoleransi aktivitas"
      },
      {
        "key": "B",
        "text": "Gangguan pola tidur"
      },
      {
        "key": "C",
        "text": "Gangguan pola napas"
      },
      {
        "key": "D",
        "text": "Penurunan curah jantung"
      },
      {
        "key": "E",
        "text": "Gangguan nutrisi kurang dari kebutuhan"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "anak_27",
    "section": "Anak",
    "pertanyaan": "Seorang perawat baru saja memberikan ibuprofen (proris) pada pasien anak dengan suhu 38,7 ̊C. Apa tindakan lain yang harus perawat lakukan?",
    "options": [
      {
        "key": "A",
        "text": "Membatasi cairan dalam 8 jam"
      },
      {
        "key": "B",
        "text": "Observasi suhu setiap 30 menit"
      },
      {
        "key": "C",
        "text": "Menyeka anak dengan air dingin"
      },
      {
        "key": "D",
        "text": "Melepas pakaian tebal dan selimut untuk anak"
      },
      {
        "key": "E",
        "text": "Merencanakan pemberian asam salisilat (aspirin) dalam 4 jam"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "anak_28",
    "section": "Anak",
    "pertanyaan": "Perawat mengkaji TVV bayi berusia 12 bulan dengan infeksi pernapasan dan tercatat bahwa frekuensi pernapasannya 36 x/menit. Berdasarkan data ini, tindakan manakah yang paling tepat?",
    "options": [
      {
        "key": "A",
        "text": "Cek TTV"
      },
      {
        "key": "B",
        "text": "Berikan oksigen"
      },
      {
        "key": "C",
        "text": "Dokumentasikan temuan"
      },
      {
        "key": "D",
        "text": "Kaji ulang pernapasan setiap 15 menit"
      },
      {
        "key": "E",
        "text": "Beritahu dokter yang bertanggung jawab"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "anak_29",
    "section": "Anak",
    "pertanyaan": "Seorang bayi laki-laki berusia 2 bulan,dirawat dirumah sakit dengan labioskizis. Frekuensi nadi 120 x/menit, suhu 36,6 ̊C, BB 4.800 gram. Perawat akan memberikan pemeberian nutrisi. Apakah tindakan keperawatan yang tepat pada kasus tersebut?",
    "options": [
      {
        "key": "A",
        "text": "Pemberian makanan cair"
      },
      {
        "key": "B",
        "text": "Pemberian ASI melalui dot khusus"
      },
      {
        "key": "C",
        "text": "Pemberian penyuluhan tentang nutrisi"
      },
      {
        "key": "D",
        "text": "Atur posisi semifowler saat pemberian ASI"
      },
      {
        "key": "E",
        "text": "Anjurkan ibu menghentikan pemberian ASI"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "anak_30",
    "section": "Anak",
    "pertanyaan": "Pasien An. Z berusia 11 tahun, dibawa oleh keluarganya ke rumah sakit dengan keluhan sering buang air besar dengan konsistensi cair. Hasil pemeriksaan ditemukan turgor kulit jelek, mata cekung, mukosa bibir kering. Tindakan keperawatan mandiri yang dilakukan adalah kaji pemasukan dan pengeluaran cairan secara cermat. Apakah rasional intervensi keperawatan yang dilakukan pada kasus di atas?",
    "options": [
      {
        "key": "A",
        "text": "Memperpaiki ketidakseimbangan cairan/elektrolit"
      },
      {
        "key": "B",
        "text": "Memberikan informasi tentang keseimbangan cairan"
      },
      {
        "key": "C",
        "text": "Menunjukkan kehilangan cairan berlebihan atau dehidrasi"
      },
      {
        "key": "D",
        "text": "Untuk menentukan kebutuhan penggantian dan keefektifan terapi"
      },
      {
        "key": "E",
        "text": "Membantu memulihkan kondisi tubuh dan mengurangi terjadinya dehidrasi"
      }
    ],
    "correctKey": "E"
  }
];

export const BIDAN_PG_QUESTIONS: readonly PgQuestionWithKey[] = [
  {
    "id": "bidan_1",
    "section": "Kebidanan",
    "pertanyaan": "Seorang perempuan berusia 19 tahun dilarikan ke IGD rumah sakit setelah secara tidak sengaja merobek bagian brachial arterinya ketika berusaha melompati sebuah pagar dengan kawat berduri saat mengikuti kegiatan demonstrasi. Apakah cara yang tepat dan cepat dilakukan oleh perawat untuk menghentikan perdarahan pada pasien tersebut ?",
    "options": [
      {
        "key": "A",
        "text": "Pemakaian hemostat (klem)"
      },
      {
        "key": "B",
        "text": "Memberikan terapi platelets agent"
      },
      {
        "key": "C",
        "text": "Memberikan tekanan langsung pada luka"
      },
      {
        "key": "D",
        "text": "Memasang tourniquet pada bagian distal luka"
      },
      {
        "key": "E",
        "text": "Memasang tourniquet pada bagian proxsimal dari sisi luka"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "bidan_2",
    "section": "Kebidanan",
    "pertanyaan": "Seorang perempuan berusia 36 tahun dibawa ke IGD, pasien mengalami perdarahan dibagian abdomen akibat luka tembus dengan pisau masih tertancap di rongga abdomen, kesadaran menurun, GCS 6 TD 90/60 mmHg, frekuensi nafas 34x/menit, frekuensi nadi 122 x/menit. Pasien tersebut mengalami syok hemoragik. Apakah implementasi prioritas pada kasus tersebut ?",
    "options": [
      {
        "key": "A",
        "text": "Mempertahankan tirah baring"
      },
      {
        "key": "B",
        "text": "Memasang infus 2 jalur dengan cepat"
      },
      {
        "key": "C",
        "text": "Mencabut pisau dan menutup lukanya"
      },
      {
        "key": "D",
        "text": "Mempertahankan pisau tetap pada tempatnya"
      },
      {
        "key": "E",
        "text": "Merujuk ke rumah sakit terdekat untuk dioperasi dan transfuse darah"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_3",
    "section": "Kebidanan",
    "pertanyaan": "Seorang anak berusia 8 bulan dibawa orang tuanya ke IGD dengan keluhan tersedak kelereng. Pasien tampak sesak nafas, tidak bisa batuk, sianosis, dan akral teraba dingin. Apakah intervensi utama pada kasus terebut ?",
    "options": [
      {
        "key": "A",
        "text": "Lakukan RJP"
      },
      {
        "key": "B",
        "text": "Lakukan back blow"
      },
      {
        "key": "C",
        "text": "Berikan nafas buatan"
      },
      {
        "key": "D",
        "text": "Lakukan abdominal thrust"
      },
      {
        "key": "E",
        "text": "Lakukan Heimlich maneuver"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_4",
    "section": "Kebidanan",
    "pertanyaan": "Seorang perempuan berusia 30 tahun dirawat di rumah sakit B dengan anemia hemolitik. Hasil pengkajian : pasien mengeluh lemah dan tidak bertenaga , mudah lelah saat melakukan aktivitas. Konjungtiva mata tampak anemis dan Hb 6,8 gr/dl. Pasien mendapatkan terapi tranfusi darah PRC sebanyak 2 unit dalam 24 jam. Hal yang harus diperhatikan dalam prosedur pemberian tranfusi, kecuali?",
    "options": [
      {
        "key": "A",
        "text": "Melakukan double check"
      },
      {
        "key": "B",
        "text": "Memastikan akses intravena paten"
      },
      {
        "key": "C",
        "text": "Melakukan cek tanda-tanda vital sebelum transfusi"
      },
      {
        "key": "D",
        "text": "Melakukan observasi setiap 15 menit selama pemberian"
      },
      {
        "key": "E",
        "text": "Melakukan idenfikasi pasien sebelum pemberiam tranfusi darah"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "bidan_5",
    "section": "Kebidanan",
    "pertanyaan": "Seorang pasien berusia 25 tahun dirawat dengan diagnosis depresi berat. Selama diagnostik, perawatan menemukan pasien telah terjadi gangguan nutrisi berhubungan dengan asupan nutrisi yang tidak adekuat. Intervensi manakah yang perlu dilakukan pertama kali berhubungan dengan keadaan gangguan nutrisi?",
    "options": [
      {
        "key": "A",
        "text": "Lakukan terapi nutrisi parenteral"
      },
      {
        "key": "B",
        "text": "Timbang berat badan pasien tiga kali setiap minggu sebelum sarapan"
      },
      {
        "key": "C",
        "text": "Jelaskan kepada pasien tentang pentingnya menjaga asupan makanan dengan baik"
      },
      {
        "key": "D",
        "text": "Laporkan keadaan status nutrisi pasien kepada psikiater dan lakukan konsultan tentang nutrisi segera mungkin."
      },
      {
        "key": "E",
        "text": "Menganjurkan pasien beberapa makan dalam jumlah kecil dan teratur setiap hari dan jadwalkan interaksi keperawatan singkat setiap saat pemberian makanan."
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "bidan_6",
    "section": "Kebidanan",
    "pertanyaan": "Seorang ibu baru saja melahirkan bayi perempuan 1 menit lalu secara spontan. Hasil pengkajian : bayi menangis lemah, warna kulit kemerahan tetapi pada ekstremitas biru dan frekuensi nadi 102 x/menit. Pernapasan lemah dan irama napas tidak teratur serta gerakan tonus otot lemah. Apakah interpretasi APGAR score pada bayi tersebut?",
    "options": [
      {
        "key": "A",
        "text": "Normal"
      },
      {
        "key": "B",
        "text": "Sianosis"
      },
      {
        "key": "C",
        "text": "Gagal nafas"
      },
      {
        "key": "D",
        "text": "Asfiksia berat"
      },
      {
        "key": "E",
        "text": "Asfiksia sedang"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "bidan_7",
    "section": "Kebidanan",
    "pertanyaan": "Manakah yang termasuk ke dalam sasaran keselamatan pasien?",
    "options": [
      {
        "key": "A",
        "text": "Ketepatan edukasi pasien"
      },
      {
        "key": "B",
        "text": "Peningkatan pelayanan efektif"
      },
      {
        "key": "C",
        "text": "Kepastian tepat lokasi,tepat pasien,dan tepat prosedur oprasi"
      },
      {
        "key": "D",
        "text": "Pengurangan resiko tinggi"
      },
      {
        "key": "E",
        "text": "Peninkatan keamanan obat anti nyeri"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "bidan_8",
    "section": "Kebidanan",
    "pertanyaan": "Di bawah ini adalah five moment mencuci tangan,Kecuali",
    "options": [
      {
        "key": "A",
        "text": "Sebelum kontak dengan pasien"
      },
      {
        "key": "B",
        "text": "Sebelum melakukan tindakan aseptic"
      },
      {
        "key": "C",
        "text": "Sesudah melakukan tindakan aseptic"
      },
      {
        "key": "D",
        "text": "Sesudah terkena cairan tubuh pasien"
      },
      {
        "key": "E",
        "text": "Sesudah kontak dengan pasien"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "bidan_9",
    "section": "Kebidanan",
    "pertanyaan": "Apa kepanjangan dari HPK ?",
    "options": [
      {
        "key": "A",
        "text": "Hak Pasien dan Keluarga"
      },
      {
        "key": "B",
        "text": "Hak Peraturan dan Keluarga"
      },
      {
        "key": "C",
        "text": "Hari Pertama Kerja"
      },
      {
        "key": "D",
        "text": "Hak Pasien dan Kita"
      },
      {
        "key": "E",
        "text": "Hak Perawat dan Keluarga"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "bidan_10",
    "section": "Kebidanan",
    "pertanyaan": "Gelang Identitas warna Ungu adalah gelang untuk menandakan situasi apa?",
    "options": [
      {
        "key": "A",
        "text": "Penolakan dilakukan tindakan resusitasi jantung paru"
      },
      {
        "key": "B",
        "text": "Resiko Jatuh"
      },
      {
        "key": "C",
        "text": "Resiko Infeksi nasokomial"
      },
      {
        "key": "D",
        "text": "Tanda Alergi obat"
      },
      {
        "key": "E",
        "text": "Pasien dengan kemotherapi"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "bidan_11",
    "section": "Kebidanan",
    "pertanyaan": "Meminta second opini terhadap pendapat dokter adalah termasuk ke dalam ?",
    "options": [
      {
        "key": "A",
        "text": "Kewajiban Pasien"
      },
      {
        "key": "B",
        "text": "Hak Pasien dan Keluarga"
      },
      {
        "key": "C",
        "text": "Peraturan Rumah Sakit"
      },
      {
        "key": "D",
        "text": "Kemauan pasien itu sendiri"
      },
      {
        "key": "E",
        "text": "Hak dan Kewajiban Pasien"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_12",
    "section": "Kebidanan",
    "pertanyaan": "Berapa waktu yang di butuhkan untuk metode cuci tangan menggunakan handrub?",
    "options": [
      {
        "key": "A",
        "text": "60-80 Detik"
      },
      {
        "key": "B",
        "text": "20-30 Detik"
      },
      {
        "key": "C",
        "text": "10-20 Detik"
      },
      {
        "key": "D",
        "text": "15-20 Detik"
      },
      {
        "key": "E",
        "text": "50-60 Detik"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_13",
    "section": "Kebidanan",
    "pertanyaan": "Apa singkatan dari SBAR?",
    "options": [
      {
        "key": "A",
        "text": "Situasi ,Background, Assesment, Recomendasi"
      },
      {
        "key": "B",
        "text": "Subjektif, Background, Assesment, Recommendasi"
      },
      {
        "key": "C",
        "text": "Situasi, Background, Analisa, Recomendasi"
      },
      {
        "key": "D",
        "text": "Subjektif, Background, Assesment, Record"
      },
      {
        "key": "E",
        "text": "Situasi,Baca, Assesment, Record"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "bidan_14",
    "section": "Kebidanan",
    "pertanyaan": "Infeksi Silang yang terjadi pada perawat atau pasien saat dilakukan perawatan di rumah sakit di sebut",
    "options": [
      {
        "key": "A",
        "text": "Infeksi primer"
      },
      {
        "key": "B",
        "text": "Infeksi sekunder"
      },
      {
        "key": "C",
        "text": "Infeksi tersier"
      },
      {
        "key": "D",
        "text": "Infeksi nasokomial"
      },
      {
        "key": "E",
        "text": "Infeksi virus dan bakteri"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "bidan_15",
    "section": "Kebidanan",
    "pertanyaan": "15. Seorang bayi (7 bulan) dilarikan ke IGD setelah menelan permen yang tidak sengaja dijatuhkan di lantai. Bayi tidak dapat mengeluarkan suara, terdengan suara stridor dan terdapat sumbatan jalan napas total. Setelah dilakukan teknik back blow diikuti chect thrust berulang-ulang sebanyak 5 kali namun sumbatan jalan nafas tidak teratasi dan bayi terlihat semakin membiru. Perawat bersiap melakukan CPR. Berapakah rasio kompresi : ventilasi yang tepat dilakukan perawat tersebut ?",
    "options": [
      {
        "key": "A",
        "text": "30 : 2 (satu penolong)"
      },
      {
        "key": "B",
        "text": "15 : 1 (dua penolong)"
      },
      {
        "key": "C",
        "text": "30 : 2 (satu maupun dua penolong)"
      },
      {
        "key": "D",
        "text": "15 : 1 (satu maupun dua penolong)"
      },
      {
        "key": "E",
        "text": "Salah Semua"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "bidan_16",
    "section": "Kebidanan",
    "pertanyaan": "Perawat memantau tanda-tanda peningkatan tekanan intrakranial pada bayi usia 4 bulan. Pada palpasi fontanel diketahui fontanel anteriornya lembut dan datar. Berdasarkan temuan tersebut, manakah tindakan perawat yang paling tepat ?",
    "options": [
      {
        "key": "A",
        "text": "Cek tanda-tanda vital."
      },
      {
        "key": "B",
        "text": "Dokumentasikan temuan"
      },
      {
        "key": "C",
        "text": "Tinggikan kepala 90 derajat"
      },
      {
        "key": "D",
        "text": "Tingkatkan asupan cairan per oral"
      },
      {
        "key": "E",
        "text": "Bertahu dokter yang bertanggung jawab"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_17",
    "section": "Kebidanan",
    "pertanyaan": "Bidan memberikan perawatan pada bayi baru lahir yang diduga mengalami anus imperforata atau atresia ani. Perawat memonitor bayi, apa manisfestasi klinis yang berhubungan dengan kelainan ini ?",
    "options": [
      {
        "key": "A",
        "text": "Muntah kehijauan bercampur feses"
      },
      {
        "key": "B",
        "text": "Keluaran konsistensi feses yang seperti jelly"
      },
      {
        "key": "C",
        "text": "Adanya massa berbentuk oval di perut atas saat dilakukan palpasi"
      },
      {
        "key": "D",
        "text": "Teraba massa seperti sosis di daerah abdomen kuadraan kanan atas"
      },
      {
        "key": "E",
        "text": "Kegagalan mengeluarkan mekonium pada 24 jam pertama pasca lahir"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "bidan_18",
    "section": "Kebidanan",
    "pertanyaan": "Seorang pasien bayi berusia 4 hari dirawat di Rumah Sakit Medika dengan Hiperbilirubinemia. Hasil pengkajian : bayi menolak menyusu, kulit dan sklera tampak kuning, kulit teraba dingin, suhu tubuh 36,5 ̊C, frekuensi napas 38 x/menit, frekuensi nadi 120 x/menit, kadar bilirubin > 5 mg/dL. BB 2300 gram dan TB 46 cm. Apakah masalah keperawatan yang tepat?",
    "options": [
      {
        "key": "A",
        "text": "Hipotermia"
      },
      {
        "key": "B",
        "text": "Defisit nutrisi"
      },
      {
        "key": "C",
        "text": "Resiko infeksi"
      },
      {
        "key": "D",
        "text": "Ikterik neonatus"
      },
      {
        "key": "E",
        "text": "Menyusui tidak efektif"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "bidan_19",
    "section": "Kebidanan",
    "pertanyaan": "Seorang pasien bayi berusia 5 hari dirawat di Rumah Sakit dengan BBLR. Hasil pengkajian ; ibu mengatakan bayi rewel dan menangis saat disusui, ASI keluar sedikit, nyeri pada puting dan ibu merasa kelelahan. Frekuensi BAK bayi 5 kali/24 jam. Apakah masalah keperawatan yang tepat?",
    "options": [
      {
        "key": "A",
        "text": "Nyeri Akut"
      },
      {
        "key": "B",
        "text": "Defisit nutrisi"
      },
      {
        "key": "C",
        "text": "Resiko cidera pada ibu"
      },
      {
        "key": "D",
        "text": "Menyusui tidak efektif"
      },
      {
        "key": "E",
        "text": "Resiko cidera pada janin"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "bidan_20",
    "section": "Kebidanan",
    "pertanyaan": "Seorang bayi berusia 2 bulan dibawa oleh ibunya ke Puskesmas untuk mendapatkan imunisasi. Sebelumnya bayi sudah mendapatkan imunisasi BCG dan Polio 1. Apakah jenis imunisasi yang harus didapatkan bayi saat ini?",
    "options": [
      {
        "key": "A",
        "text": "HB0"
      },
      {
        "key": "B",
        "text": "Campak"
      },
      {
        "key": "C",
        "text": "DPT-HB-Hib 1, Polio 2"
      },
      {
        "key": "D",
        "text": "DPT-HB-Hib 2, Polio 3"
      },
      {
        "key": "E",
        "text": "DPT-HB-Hib 3, Polio 4"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "bidan_21",
    "section": "Kebidanan",
    "pertanyaan": "Seorang ibu berusia 29 tahun dengan G2P1A0 hamil 38 minggu. Datang ke poliklinik pada pukul 15.30. Hasil pengkajian : didapatkan TFU 36 cm, ibu mengeluh mulas-mulas namun belum teratur sejak 10 jam yang lalu. Ibu mengatakan mulas-mulas 2-3 kali setiap 10 menit selama 20 detik, ibu juga mengatakan sudah keluar lendir bercampur darah. Saat dilakukan pemeriksaan dalam sudah ada pembukaan 2 cm, serviks tipis dan mendatar, ibu meringis kesakitan. Apakah diagnosa keperawatan utama pada kasus diatas?",
    "options": [
      {
        "key": "A",
        "text": "Cemas berhubungan dengan dimulainya persalinan"
      },
      {
        "key": "B",
        "text": "Nyeri berhubungan dengan peningkatan intensitas kontraksi"
      },
      {
        "key": "C",
        "text": "Resiko infeksi berhubungan dengan adanya pembukaan serviks"
      },
      {
        "key": "D",
        "text": "Defisit volume cairan berhubungan dengan peningkatan output cairan"
      },
      {
        "key": "E",
        "text": "Resiko ketidakseimbangan volume cairan berhubungan dengan pengeluaran pervaginam"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_22",
    "section": "Kebidanan",
    "pertanyaan": "Bidan sedang membantu pasien yang akan dilakukan induksi persalinan pada usia kehamilan 40 minggu. Pasien mengalami kontraksi sedang dan muncul setiap 2 sampai 3 kali dengan durasi kontraksi 60 detik. Denyut jantung janin 122 x/menit selama 1 jam. Apakah tindakan prioritas yang harus dilakukan perawat pada kasus diatas?",
    "options": [
      {
        "key": "A",
        "text": "Meningkatkan jumlah tetes cairan infus"
      },
      {
        "key": "B",
        "text": "Menghentikan infus oksitoksin (pitocin)"
      },
      {
        "key": "C",
        "text": "Memberikan oksigen masker 8 sampai 10 liter"
      },
      {
        "key": "D",
        "text": "Memberitahukan pada perawat yang lain"
      },
      {
        "key": "E",
        "text": "Menghubungi keluarga pasien jika keluarga belum ada di tempat"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_23",
    "section": "Kebidanan",
    "pertanyaan": "Perawat melakukan perawatan pada pasien hari pertama postpartum. Pasien seperti apa yang membutuhkan tindakan keperawatan lanjutan?",
    "options": [
      {
        "key": "A",
        "text": "Suhu tubuh pasien di atas 37,5 ̊C"
      },
      {
        "key": "B",
        "text": "Pasien yang mempunyai rerata nadi 60 x/menit"
      },
      {
        "key": "C",
        "text": "Pasien yang mengalami nyeri sedang postpartum"
      },
      {
        "key": "D",
        "text": "Pasien yang mengeluarkan kolostrum dari kedua payudara"
      },
      {
        "key": "E",
        "text": "Pasien dengan lokea yang masih merah dan berbau menyengat"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "bidan_24",
    "section": "Kebidanan",
    "pertanyaan": "Seorang ibu hamil dengan status obstetri G3P2A0 datang ke poliklinik kandungan. Pada saat dilakukan pengkajian pasien mengatakan Hari terakhir haid tanggal 9 September 2014, ibu haid selama 7 hari, setelah itu perawat melakukan perhitungan taksiran partus dengan menggunakan rumus Naegele. Berdasarkan data diatas, tanggal berapa ibu hamil tersebut diperkirakan partus?",
    "options": [
      {
        "key": "A",
        "text": "9 Juli 2015"
      },
      {
        "key": "B",
        "text": "5 Juli 2015"
      },
      {
        "key": "C",
        "text": "5 Juni 2015"
      },
      {
        "key": "D",
        "text": "9 Juni 2015"
      },
      {
        "key": "E",
        "text": "6 Juni 2015"
      }
    ],
    "correctKey": "D"
  },
  {
    "id": "bidan_25",
    "section": "Kebidanan",
    "pertanyaan": "Bidan sedang memeriksa tanda persalinan pasti dan tidak pasti pada pasien multipara. Bidan dapat menyimpulkan bahwa pasien mengerti tanda persalinan pasti jika pasien menggunakan kalimat yang mana?",
    "options": [
      {
        "key": "A",
        "text": "“Kontraksi akan saya rasakan di daerah perut”"
      },
      {
        "key": "B",
        "text": "“Saya akan merasa mual saat mendekati persalinan”"
      },
      {
        "key": "C",
        "text": "“Saya tidak akan melahirkan sampai bayi saya turun”"
      },
      {
        "key": "D",
        "text": "“Kontraksi saya akan lebih tidak nyeri jika saya berjalan-jalan”"
      },
      {
        "key": "E",
        "text": "“Kontraksi saya akan meningkat baik durasi maupun intensitasnya”"
      }
    ],
    "correctKey": "E"
  },
  {
    "id": "bidan_26",
    "section": "Kebidanan",
    "pertanyaan": "26. Perawat di ruang nifas merawat pasien yang baru saja melahirkan dengan riwayat plasenta privia. Manakah resiko yang muncul terkait plasenta privia yang perlu diperhatikan perawat ketika meninjau rencana keperawatan dan mempersiapkan melakukan pengawasan pada pasien?",
    "options": [
      {
        "key": "A",
        "text": "Infeksi"
      },
      {
        "key": "B",
        "text": "Perdarahan"
      },
      {
        "key": "C",
        "text": "Hipertensi kronis"
      },
      {
        "key": "D",
        "text": "Gagal ginjal akut"
      },
      {
        "key": "E",
        "text": "Disseminated intravascular coagulation (kelainan pembekuan darah intravena)"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_27",
    "section": "Kebidanan",
    "pertanyaan": "27. Methylergonovine (Methergine) resep untuk menangani perdarahan post partum pada ibu. Sebelum pemberian obat tersebut, apa pengkajian keperawatan prioritas paling tepat?",
    "options": [
      {
        "key": "A",
        "text": "Gas darah"
      },
      {
        "key": "B",
        "text": "Jumlah lokea"
      },
      {
        "key": "C",
        "text": "Tekanan darah"
      },
      {
        "key": "D",
        "text": "Kontraksi uterus"
      },
      {
        "key": "E",
        "text": "Refleks tendon bagian dalam"
      }
    ],
    "correctKey": "C"
  },
  {
    "id": "bidan_28",
    "section": "Kebidanan",
    "pertanyaan": "28. Pasien Ny. K berusia 25 tahun sedang menjalani amniosistesis pada usia gestasi 16 minggu untuk menganalisis biokimia dan mendeteksi adanya gangguan kromosom. Manakah intruksi perawat yang pelu ditekankan kepada pasien?",
    "options": [
      {
        "key": "A",
        "text": "Banyak minum air putih sebelum dilakukan pemeriksaan"
      },
      {
        "key": "B",
        "text": "Kandung kemih harus penuh selama dilakukan pemeriksaan"
      },
      {
        "key": "C",
        "text": "Kandung kemih harus kosong selama dilakukan pemeriksaan"
      },
      {
        "key": "D",
        "text": "Pasien akan diberikan RhoGAM karena pasien memiliki Rh positif"
      },
      {
        "key": "E",
        "text": "Tidak makan dan minum apapun 4-6 jam sebelum dilakukan pemeriksaan"
      }
    ],
    "correctKey": "B"
  },
  {
    "id": "bidan_29",
    "section": "Kebidanan",
    "pertanyaan": "29. Seorang perempuan berusia 28 tahun sedang mengalami abruptio plasenta. Perawat melakukan pengkajian perawatan dan menilai tanda-tanda syok. Apakah yang dilakukan pertama kali oleh perawat?",
    "options": [
      {
        "key": "A",
        "text": "Miringkan pasien"
      },
      {
        "key": "B",
        "text": "Monitor nadi pasien"
      },
      {
        "key": "C",
        "text": "Monitor pengeluaran urine"
      },
      {
        "key": "D",
        "text": "Pantau tekanan darah pasien"
      },
      {
        "key": "E",
        "text": "Atur posisi terlentang dengan kepala lebih rendah"
      }
    ],
    "correctKey": "A"
  },
  {
    "id": "bidan_30",
    "section": "Kebidanan",
    "pertanyaan": "30. Seorang ibu berusia 34 tahun, dirawat di rumah sakit yang akan menjalani proses melahirkan secara SC. Pasien telah siap dan dibawa ke ruang bersalin. Perawat sedang melakukan tindakan untuk mempertahankan perfusi darah yang membawa oksigen ke dalam janin. Apakah posisi pasien yang harus diatur oleh perawat?",
    "options": [
      {
        "key": "A",
        "text": "Posisi terlentang"
      },
      {
        "key": "B",
        "text": "Posisi semifowler"
      },
      {
        "key": "C",
        "text": "Posisi terelungkup"
      },
      {
        "key": "D",
        "text": "Posisi trendelenburg"
      },
      {
        "key": "E",
        "text": "Posisi terlentang dengan bantalan di bawah pinggul kanan"
      }
    ],
    "correctKey": "E"
  }
];

export function getMedicalPgPackageByJobName(
  namaJob?: string | null
): MedicalPgPackage | null {
  const normalized = (namaJob || "").trim();
  if (!normalized) return null;

  if (/perawat\s*pelaksana/i.test(normalized)) {
    return {
      packageKey: "perawat_pelaksana",
      title: "Tes Kompetensi PG Perawat Pelaksana",
      subtitle: "Gabungan Keperawatan Gawat Darurat (IGD) & Keperawatan Anak",
      durationMinutes: 60,
      questions: PERAWAT_PELAKSANA_PG_QUESTIONS,
    };
  }

  if (/\bbidan\b/i.test(normalized)) {
    return {
      packageKey: "bidan",
      title: "Tes Kompetensi PG Kebidanan",
      subtitle: "Uji Kompetensi Kebidanan RSU Avisena",
      durationMinutes: 30,
      questions: BIDAN_PG_QUESTIONS,
    };
  }

  return null;
}

export function getMedicalPgPackageByKey(
  packageKey: MedicalPgPackageKey
): MedicalPgPackage {
  if (packageKey === "perawat_pelaksana") {
    return {
      packageKey: "perawat_pelaksana",
      title: "Tes Kompetensi PG Perawat Pelaksana",
      subtitle: "Gabungan Keperawatan Gawat Darurat (IGD) & Keperawatan Anak",
      durationMinutes: 60,
      questions: PERAWAT_PELAKSANA_PG_QUESTIONS,
    };
  }
  return {
    packageKey: "bidan",
    title: "Tes Kompetensi PG Kebidanan",
    subtitle: "Uji Kompetensi Kebidanan RSU Avisena",
    durationMinutes: 30,
    questions: BIDAN_PG_QUESTIONS,
  };
}

export function stripPgAnswerKeys(
  questions: readonly PgQuestionWithKey[]
): PublicPgQuestion[] {
  return questions.map((q) => ({
    id: q.id,
    section: q.section,
    pertanyaan: q.pertanyaan,
    options: q.options,
  }));
}

export interface GradedPgAnswer {
  readonly id: string;
  readonly section: "IGD" | "Anak" | "Kebidanan";
  readonly pertanyaan: string;
  readonly selectedKey: PgOptionKey | null;
  readonly selectedText: string | null;
  readonly correctKey: PgOptionKey;
  readonly correctText: string;
  readonly isCorrect: boolean;
}

export interface PgSectionScore {
  readonly section: string;
  readonly correct: number;
  readonly total: number;
  readonly percentage: number;
}

export interface GradedPgResult {
  readonly totalQuestions: number;
  readonly correctCount: number;
  readonly score: number;
  readonly sectionScores: readonly PgSectionScore[];
  readonly gradedAnswers: readonly GradedPgAnswer[];
}

export function gradePgAnswers(
  questions: readonly PgQuestionWithKey[],
  rawAnswers: Record<string, string>
): GradedPgResult {
  const sectionMap = new Map<string, { correct: number; total: number }>();
  let correctCount = 0;

  const gradedAnswers: GradedPgAnswer[] = questions.map((q) => {
    const rawSelected = (rawAnswers[q.id] || "").trim().toUpperCase();
    const validSelected = (["A", "B", "C", "D", "E"].includes(rawSelected)
      ? rawSelected
      : null) as PgOptionKey | null;
    const isCorrect = validSelected === q.correctKey;

    if (isCorrect) correctCount++;

    const secStats = sectionMap.get(q.section) || { correct: 0, total: 0 };
    secStats.total += 1;
    if (isCorrect) secStats.correct += 1;
    sectionMap.set(q.section, secStats);

    const selectedOpt = validSelected
      ? q.options.find((o) => o.key === validSelected)?.text ?? null
      : null;
    const correctOpt = q.options.find((o) => o.key === q.correctKey)?.text ?? "";

    return {
      id: q.id,
      section: q.section,
      pertanyaan: q.pertanyaan,
      selectedKey: validSelected,
      selectedText: selectedOpt,
      correctKey: q.correctKey,
      correctText: correctOpt,
      isCorrect,
    };
  });

  const totalQuestions = questions.length;
  const score =
    totalQuestions > 0
      ? Number(((correctCount / totalQuestions) * 100).toFixed(2))
      : 0;

  const sectionScores: PgSectionScore[] = Array.from(sectionMap.entries()).map(
    ([section, stat]) => ({
      section,
      correct: stat.correct,
      total: stat.total,
      percentage:
        stat.total > 0
          ? Number(((stat.correct / stat.total) * 100).toFixed(1))
          : 0,
    })
  );

  return {
    totalQuestions,
    correctCount,
    score,
    sectionScores,
    gradedAnswers,
  };
}
