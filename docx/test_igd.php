<!doctype html>
<html lang="en">

<head>
  <!-- Required meta tags -->
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
  <link rel="icon" href="<?php echo base_url(); ?>asset/web/img/logo/logo-avisena.png">
  <?php
  if (isset($extraHeadContent)) {
    echo $extraHeadContent;
  }
  ?>
  <script src="https://ajax.googleapis.com/ajax/libs/jquery/3.4.1/jquery.min.js"></script>
  <title>HRD</title>
</head>

<body>
  <style media="screen">
    div.ex1 {
      width: 100%;
      overflow-x: scroll;
    }

    .button {
      background-color: #4CAF50;
      /* Green */
      border: none;
      color: white;
      padding: 16px 32px;
      text-align: center;
      text-decoration: none;
      display: inline-block;
      font-size: 16px;
      margin: 4px 2px;
      transition-duration: 0.4s;
      cursor: pointer;
    }

    .button1 {
      background-color: white;
      color: black;
      border: 2px solid #4CAF50;
    }

    .button1:hover {
      background-color: #4CAF50;
      color: white;
    }
  </style>
  <!-- Navbar -->
  <nav class="navbar navbar-expand-lg navbar-light navbarcolor">
    <div class="container">
      <a class="navbar-brand" href="javascript:void(0)">RSU AVISENA</a>
    </div>
  </nav>
  <!-- End -->

  <!-- Modal -->
  <!-- <div class="modal fade" id="exampleModal" tabindex="-1" role="dialog" aria-labelledby="exampleModalLabel" aria-hidden="true">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h4 class="modal-title" id="exampleModalLabel">Petunjuk pengisian test PAPI</h4>
          <button type="button" class="close" data-dismiss="modal" aria-label="Close">
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
        <div class="modal-body">
          <p>
            Di dalam test ini terdapat 90 pasang pernyataan. Pilihlah satu pernyataan dari pasangan
            pernyataan itu yang anda rasakan paling mendekati gambaran diri anda, atau yang paling
            menunjukan perasaan anda.
          </p>
          <p>
            Kadang-kadang anda merasa bahwa kedua pernyataan itu tidak sesuai benar dengan diri anda, namun
            demikian anda diminta tetap memilih satu pernyataan yang paling menunjukan diri anda.
          </p>
          <p>
            Cara mengerjakan test ini hanya memilih pilihan yang terdapat di
            soal.
            <br>
            Misalnya :<br>
            A. Saya seorang pekerja “keras” ……………………<br>
            B. Saya bukan seorang pemurung ………………
          </p>
          <p>
            Pastikan bahwa anda memilih jawaban anda pada pilihan yang disediakan.
          </p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-dismiss="modal">Close</button>
        </div>
      </div>
    </div>
  </div> -->
  <!-- end -->

  <!-- Form -->
  <div class="container pl-3 pt-5">
    <h2 class="text-center">TEST Perawat IGD</h2>
    <!-- <button data-toggle="modal" data-target="#exampleModal" type="button" class="mx-auto d-block mb-4 btn btn-info">Petunjuk pengisian</button> -->
    <form action="<?= base_url() . "Test/test_igd/".$hehe ?>" method="POST">
      <div class="col-md form-group" style="display:none;">
        <label>Email address</label>
        <input type="text" name="uname" value="<?php echo $hehe; ?>" class="form-control">
      </div>

      <!-- mulai -->
      <div class="container">
        <ol>
          <style>
            li{
              text-align:justify;
              padding-bottom : 10px;
              padding-top : 25px;
            }
          </style>
          <li>Seorang pasien 35 tahun mengalami chocking sehingga tiba-tiba batuk dan sulit bicara saat sedang makan apel serta tampak mulai kesulitan bernapas. Pasien tampak obesitas.Apakah manuver yang tepat dilakukan terhadap pasien?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_a" value="0" required>
            <label class="form-check-label" for="1_a">
              A.	Back Bows
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_b" value="1">
            <label class="form-check-label" for="1_b">
              B.	Chest Trust
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_c" value="0">
            <label class="form-check-label" for="1_c">
              C.	Finger Swab 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_d" value="0">
            <label class="form-check-label" for="1_d">
              D.	Abdominal Trust  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_e" value="0">
            <label class="form-check-label" for="1_e">
              E.	Heimlich Manuver 
            </label>
          </div>
          <li>Seorang laki-laki berusia 25 tahun dilarikan ke IGD karena mengalami overdosis tricyclic antidepresant. Pasien mengalami penurunan kesadaran dengan frekuensi napas 6-10 x/menit. Hasil analisa gas darah pasien adalah pH 7,25; PaCO2 61 mmHg; PaO2 76 mmHg; HCO3- 26 mmHg; SaO2 89%. <br> Apakah interpretasi hasil analisa gas darah yang tepat pada pasien tersebut?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_a" value="0" required>
            <label class="form-check-label" for="2_a">
              A.	Asidosis metabolik tidak terkompensasi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_b" value="1">
            <label class="form-check-label" for="2_b">
              B.	Asidosis respiratorik tidak terkompensasi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_c" value="0">
            <label class="form-check-label" for="2_c">
              C.	Asidosis respiratorik terkompensasi penuh 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_d" value="0">
            <label class="form-check-label" for="2_d">
              D.	Asidosis metabolik terkompensasi sebagian
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_e" value="0">
            <label class="form-check-label" for="2_e">
              E.	Asidosis respiratorik terkompensasi sebagian 
            </label>
          </div>
          <li>Seorang pasien dirawat dengan fraktur tibia terbuka dan luka robek yang mengenai organ hati. Pasien mendapatkan transfusi darah Packed Red Cell sebanyak 3 kantong dengan indikasi syok hemoragic.<br>Apakah kriteria hasil yang diharapkan pada pasien tersebut?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_a" value="0" required>
            <label class="form-check-label" for="3_a">
              A.	Tidak ada dispnea 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_b" value="0">
            <label class="form-check-label" for="3_b">
              B.	Tidak ada reaksi alergi  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_c" value="0">
            <label class="form-check-label" for="3_c">
              C.	Nilai kreatinin meningkat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_d" value="1">
            <label class="form-check-label" for="3_d">
              D.	Saturasi oksigen diatas 95% 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_e" value="0">
            <label class="form-check-label" for="3_e">
              E.	Nilai Hb dalam batas normal 
            </label>
          </div>
          <li>Pasien perempuan berusia 29 tahun, masuk IGD rumah sakit dengan pasien tidak sadar akibat jatuh dari motor, terdapat luka pada sekitar wajah dan bahu serta kepala, kulit tampak sianosis, tidak ada pergerakan dada, nadi sangat lemah. Apakah tindakan awal yang dilakukan pada pasien? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_a" value="0" required>
            <label class="form-check-label" for="4_a">
              A.	Beri minum 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_b" value="0">
            <label class="form-check-label" for="4_b">
              B.	Perbaiki posisi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_c" value="1">
            <label class="form-check-label" for="4_c">
              C.	Periksa jalan napas 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_d" value="0">
            <label class="form-check-label" for="4_d">
              D.	Hentikan perdarahan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_e" value="0">
            <label class="form-check-label" for="4_e">
              E.	Berikan bantuan napas 
            </label>
          </div>
          <li>Tim perawat terlibat dalam proses evakuasi korban di suatu daerah yang mengalami bencana gempa bumi. Perawat melakukan triase pada salah satu korban yang mengalami pneumothorax terbuka.Apa warna kode yang harus dipasang oleh perawat pada kasus di atas? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_a" value="0" required>
            <label class="form-check-label" for="5_a">
              A.	Biru
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_b" value="0">
            <label class="form-check-label" for="5_b">
              B.	Hijau 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_c" value="0">
            <label class="form-check-label" for="5_c">
              C.	Hitam 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_d" value="1">
            <label class="form-check-label" for="5_d">
              D.	Merah 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_e" value="0">
            <label class="form-check-label" for="5_e">
              E.	Kuning  
            </label>
          </div>
          <li>Seorang bayi berusia 10 bulan dibawa ke IGD oleh keluarganya setelah menelan benda kecil yang tidak sengaja terletak di dekat bayi. Bayi tidak dapat mengeluarkan suara, terdengar suara stridor dan terdapat sumbatan jalan napas total. Setelah dilakukan teknik back blow diikuti chest thrust berulang-ulang sebanyak 5 kali namun sumbatan napas tidak teratasi dan bayi terlihat semakin membiru. Perawat bersiap melakukan CPR. Bagaimana rasio kompresi dan ventilasi yang tepat dilakukan perawat? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_a" value="1" required>
            <label class="form-check-label" for="6_a">
              A.	30 : 2 (satu penolong) 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_b" value="0">
            <label class="form-check-label" for="6_b">
              B.	30 : 1 (satu penolong)
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_c" value="0">
            <label class="form-check-label" for="6_c">
              C.	15 : 1 (dua penolong) 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_d" value="0">
            <label class="form-check-label" for="6_d">
              D.	15 : 1 (satu maupun dua penolong) 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_e" value="0">
            <label class="form-check-label" for="6_e">
              E.	30 : 2 (satu maupun dua penolong)
            </label>
          </div>
          <li>Seorang laki-laki berusia 37 tahun dirawat di RSU AVISENA dengan ulkus peptikum. Hasil pengkajian : pasien mengeluh nyeri ulu hati, mual, muntah dengan warna kehitaman. Pasien terpasang selang NGT tampak residu kehitaman pada selang. Saat ini, perawat menginstruksikan pasien untuk puasa. Apakah tujuan utama dari tindakan tersebut ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_a" value="0" required>
            <label class="form-check-label" for="7_a">
              A.	Membersihkan lambung  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_b" value="0">
            <label class="form-check-label" for="7_b">
              B.	Mencegah terjadinya aspirasi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_c" value="0">
            <label class="form-check-label" for="7_c">
              C.	Mencegah terjadinya muntah 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_d" value="1">
            <label class="form-check-label" for="7_d">
              D.	Mengistirahatkan kerja lambung  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_e" value="0">
            <label class="form-check-label" for="7_e">
              E.	Mencegah terjadinya penyumbatan pada usus 
            </label>
          </div>
          <li>Seorang perempuan berusia 38 tahun dirawat di RS dengan CHF. Hasil pengkajian : pasien mengeluh sesak napas dengan frekuensi napas 30 x/menit, tampak megap- megap dan penggunaan otot bantu napas serta saturasi oksigen 85%.Apakah tindakan utama yang tepat dilakukan? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_a" value="0" required>
            <label class="form-check-label" for="8_a">
              A.	Menghubungi dokter jaga 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_b" value="0">
            <label class="form-check-label" for="8_b">
              B.	Memonitor pola napas pasien  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_c" value="1">
            <label class="form-check-label" for="8_c">
              C.	Memberikan bantuan terapi oksigen 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_d" value="0">
            <label class="form-check-label" for="8_d">
              D.	Mengatur pasien pada posisi semifowler 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_e" value="0">
            <label class="form-check-label" for="8_e">
              E.	Melakukan pengecekan analisa gas darah 
            </label>
          </div>
          <li>Pasien Tn. K berusia 54 tahun dirawat di Rumah Sakit A dengan PPOK. Hasil pengkajian : Tn.K sesak napas dengan frekuensi 29 x/menit, tampak adanya otot bantu napas, badan lemas, dan saat ini pasien terpasang oksigen binasal 4 L/menit sejak 4 hari yang lalu. Apakah tindakan yang kurang tepat dilakukan perawat pada Tn.K? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_a" value="0" required>
            <label class="form-check-label" for="9_a">
              A.	Memonitor kelembaban hidung pasien  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_b" value="1">
            <label class="form-check-label" for="9_b">
              B.	Mengganti cairan humidifier setiap 6 jam 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_c" value="0">
            <label class="form-check-label" for="9_c">
              C.	Memperhatikan pemberian konsentrasi oksigen 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_d" value="0">
            <label class="form-check-label" for="9_d">
              D.	Memonitor adanya tanda-tanda keracunan oksigen 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_e" value="0">
            <label class="form-check-label" for="9_e">
              E.	Menganjurkan pasien untuk melembabkan hidung secara berkala 
            </label>
          </div>
          <li>Seorang pasien bernama Ny. L berusia 38 tahun datang ke Poliklinik Bedah dengan keluhan kaki terasa berat, kesemutan dan sering kram pada malam hari. Hasil pengkajian : bengkak dan luka pada ekstremitas bawah, nadi teraba lemah, CRT > 3 detik dan indeks ankle-brachial 0,6. Apakah masalah keperawatan yang tepat?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_a" value="0" required>
            <label class="form-check-label" for="10_a">
              A.	Nyeri akut   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_b" value="1">
            <label class="form-check-label" for="10_b">
              B.	Kelebihan volume cairan  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_c" value="0">
            <label class="form-check-label" for="10_c">
              C.	Gangguan mobilitas fisik 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_d" value="0">
            <label class="form-check-label" for="10_d">
              D.	Gangguan integritas kulit 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_e" value="0">
            <label class="form-check-label" for="10_e">
              E.	Perfusi jaringan perifer tidak efektif 
            </label>
          </div>
          <li>Pasien Ny. A berusia 35 tahun dirawat di RS dengan cedera medulla spinalis. Hasil pengkajian : pasien kesulitan menggerakkan panggul dan ekstremitas bawah, nyeri saat digerakkan, rentang gerak menurun, ekstremitas teraba dingin, TD 110/70 mm/Hg, HR 70 x/menit dan terpasang kateter urine. Apakah diagnosa keperawatan utama yang tepat?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_a" value="0" required>
            <label class="form-check-label" for="11_a">
              A.	Nyeri akut   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_b" value="0">
            <label class="form-check-label" for="11_b">
              B.	Resiko syok 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_c" value="1">
            <label class="form-check-label" for="11_c">
              C.	Gangguan mobilitas fisik 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_d" value="0">
            <label class="form-check-label" for="11_d">
              D.	Gangguan eliminasi urine  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_e" value="0">
            <label class="form-check-label" for="11_e">
              E.	Ketidakefektifan perfusi jaringan perifer
            </label>
          </div>
          <li>Pasien Tn. D berusia 42 tahun dirawat di bangsal bedah dengan seizure disorder setelah mengalami vulnus punctum pada telapak kaki pasien. Perawat akan memberikan injeksi Phenobarbital pada lokasi ventrogluteal.Apakah tindakan yang dilakukan perawat setelah menggunakan handscoon? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_a" value="0" required>
            <label class="form-check-label" for="12_a">
              A.	Menyiapkan obat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_b" value="0">
            <label class="form-check-label" for="12_b">
              B.	Identifikasi pasien  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_c" value="0">
            <label class="form-check-label" for="12_c">
              C.	Memposisikan pasien supinasi  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_d" value="0">
            <label class="form-check-label" for="12_d">
              D.	Menyuntikkan obat dengan sudut 90 derajat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_e" value="1">
            <label class="form-check-label" for="12_e">
              E.	Membersihkan lokasi penyuntikan dengan kapas alkohol 
            </label>
            <li>Seorang anak berusia 3 tahun masuk IGD dengan keluhan demam tinggi, mual, muntah, tidak nafsu makan, badan lemah dan diare dengan frekuensi 2 kali per 24 jam. Hasil pengkajian : suhu tubuh anak 39,4 ̊C, kulit teraba hangat, frekuensi napas 30 x/menit dan frekuensi nadi 105 x/menit. Apakah masalah keperawatan yang tepat?</li>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_a" value="0" required>
            <label class="form-check-label" for="13_a">
              A.	Mual  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_b" value="0">
            <label class="form-check-label" for="13_b">
              B.	Diare 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_c" value="1">
            <label class="form-check-label" for="13_c">
              C.	Hipertermi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_d" value="0">
            <label class="form-check-label" for="13_d">
              D.	Defisit nutrisi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_e" value="0">
            <label class="form-check-label" for="13_e">
              E.	Intoleransi aktivitas 
            </label>
          </div>
          <li>Pasien An. C di rawat di ruang anak dengan DHF, pasien mendapatkan terapi obat amoxan 3 x125 mg. Jika obat di campur dengan larutan aquabidest 4cc. Berapa cc yang harus di berikan kepada pasien dengan menggunakan spuit 3cc?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_a" value="0" required>
            <label class="form-check-label" for="14_a">
              A.	1cc   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_b" value="0">
            <label class="form-check-label" for="14_b">
              B.	2cc 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_c" value="1">
            <label class="form-check-label" for="14_c">
              C.	1⁄2cc 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_d" value="0">
            <label class="form-check-label" for="14_d">
              D. 1	1⁄2cc 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_e" value="0">
            <label class="form-check-label" for="14_e">
              E. 2 1⁄2cc
            </label>
          </div>
          <li>Perawat mengetahui anak berusia 7 tahun tersedak, tetapi saat ini masih sadar dan terjaga. Perawat bergegas untuk melakukan manuver abdominal thrust. Di mana seharusnya perawat menempatkan kedua tangannya? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_a" value="0" required>
            <label class="form-check-label" for="15_a">
              A.	Pusar dan dada    
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_b" value="0">
            <label class="form-check-label" for="15_b">
              B.	Umbilikus dan paha 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_c" value="0">
            <label class="form-check-label" for="15_c">
              C.	Perut bawah dan dada
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_d" value="1">
            <label class="form-check-label" for="15_d">
              D.	Umbilikus dan processus xiphoideus 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_e" value="0">
            <label class="form-check-label" for="15_e">
              E.	Paha (groin) dan processus xiphoideus
            </label>
          </div>
          <li>Seorang wanita berusia 26 tahun, primigravida kehamilan 22 minggu datang ke poliklinik dengan keluhan saat BAK merasa panas, dan gatal di daerah kemaluan. Selain keluhan di atas, pasien beberapa kali mengungkapkan kekhawatiran tentang janinnya akibat gejala yang dirasakannya. Manakah masalah keperawatan utama yang tepat untuk pasien ini?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_a" value="1" required>
            <label class="form-check-label" for="16_a">
              A.	Ansietas     
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_b" value="0">
            <label class="form-check-label" for="16_b">
              B.	Resiko alergi  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_c" value="0">
            <label class="form-check-label" for="16_c">
              C.	Nyeri Akut 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_d" value="0">
            <label class="form-check-label" for="16_d">
              D.	Kerusakan integritas kulit 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_e" value="0">
            <label class="form-check-label" for="16_e">
              E.	Gangguan pola eleminasi urin 
            </label>
          </div>
          <li>Seorang perawat mengumpulkan data dari pasien dengan kehamilan kembar tiga. Pasien memiliki anak berusia 3 tahun yang lahir pada usia gestasi 39 minggu. Manakah dokumentasi perawat terhadap status gravid dan para pada klien tersebut? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_a" value="0" required>
            <label class="form-check-label" for="17_a">
              A.	Gravida I, para I 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_b" value="1">
            <label class="form-check-label" for="17_b">
              B.	Gravida II, para I
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_c" value="0">
            <label class="form-check-label" for="17_c">
              C.	Gravida II, para II 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_d" value="0">
            <label class="form-check-label" for="17_d">
              D.	Gravida III, para II 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_e" value="0">
            <label class="form-check-label" for="17_e">
              E.	Gravida III, para III  
            </label>
          </div>
          <li>Seorang menanyakan kepada perawat mengapa BBL membutuhkan injeksi vitamin K. Manakah pernyataan perawat yang sebaiknya diberikan kepada pasien?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_a" value="0" required>
            <label class="form-check-label" for="18_a">
              A.	“Sudah merupakan prosedur tetap untuk setiap BBL harus diberikan vitamin K”   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_b" value="0">
            <label class="form-check-label" for="18_b">
              B.	“Bayi anda yang baru lahir membutuhkan vitamin K untuk meningkatkan imunitas” 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_c" value="0">
            <label class="form-check-label" for="18_c">
              C.	“Vitamin K akan mencegah bayi anda mengalami penyakit kuning (Jaundice)” 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_d" value="0">
            <label class="form-check-label" for="18_d">
              D.	“BBL memiliki pencernaan yang steril. Vitamin K akan mengkolonisasi bakteri yang diperlukan” 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_e" value="1">
            <label class="form-check-label" for="18_e">
              E.	“BBL mengalami defisiensi vitamin K. Injeksi ini mencegah bayi anda dari perdarahan yang abnormal”.
            </label>
          </div>
          <li>Keluarga pasien yang merupakan keluarga dengan tahap perkembangan keluarga pemula, keluarga berlatar pendidikan tamat SMP. Dari hasil pengkajian, suami mengeluh pusing dan sesak dengan TD 160/100 mmHg, napas 28 x/menit, nadi 120 x/menit, suhu 37 ̊C. Diketahui suami memiliki riwayat merokok dan mengkonsumsi minuman beralkohol. Apakah masalah keperawatan utama pasien tersebut? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_a" value="0" required>
            <label class="form-check-label" for="19_a">
              A.	Nyeri kepala    
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_b" value="0">
            <label class="form-check-label" for="19_b">
              B.	Defisit pengetahuan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_c" value="0">
            <label class="form-check-label" for="19_c">
              C.	Koping tidak efektif  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_d" value="1">
            <label class="form-check-label" for="19_d">
              D.	Pola napas tidak efektif 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_e" value="0">
            <label class="form-check-label" for="19_e">
              E.	Penurunan cardiac output
            </label>
          </div>
          <li>Sebuah keluarga saat dilakukan pengkajian mengatakan jarang makan ikan. Menurut kepercayaan keluarga tersebut jika makan ikan maka akan cacingan. Apa strategi asuhan keperawatan budaya yang tepat untuk mengatasi masalah pasien?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_a" value="1" required>
            <label class="form-check-label" for="20_a">
              A.	Merekontruksi budaya pasien    
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_b" value="0">
            <label class="form-check-label" for="20_b">
              B.	Merujuk ibu ke puskesmas terdekat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_c" value="0">
            <label class="form-check-label" for="20_c">
              C.	Mempertahankan budaya dan anjuran masyarakat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_d" value="0">
            <label class="form-check-label" for="20_d">
              D.	Melakukan negosiasi untuk mengganti sumber protein lain 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_e" value="0">
            <label class="form-check-label" for="20_e">
              E.	Mempengaruhi ibu untuk melanggar anjuran masyarakat yang salah
            </label>
          </div>
          <li>Manakah intervensi keperawatan yang tepat dilakukan pada pasien lanjut usia dengan presbikusis yang mengalami gangguan pendengaran?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_a" value="0" required>
            <label class="form-check-label" for="21_a">
              A.	Bicara lebih pelan    
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_b" value="0">
            <label class="form-check-label" for="21_b">
              B.	Bicara lebih keras
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_c" value="0">
            <label class="form-check-label" for="21_c">
              C.	Gunakan bahasa isyarat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_d" value="0">
            <label class="form-check-label" for="21_d">
              D.	Gunakan nada suara yang tinggi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_e" value="1">
            <label class="form-check-label" for="21_e">
              E.	Gunakan nada suara yang rendah 
            </label>
          </div>
          <li>Suatu kelurahan berada di lingkungan industri yang menghasilkan limbah asap, 30 % masyarakat menderita ISPA, 15 % diantaranya adalah anak-anak. Masyarakat mengatakan tidak mau menggunakan masker karena merasa tidak nyaman. Perawat memberikan pendidikan kesehatan tentang pentingnya penggunaan masker. Apakah strategi intervensi yang dilakukan oleh perawat?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_a" value="0" required>
            <label class="form-check-label" for="22_a">
              A.	Supervisi     
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_b" value="0">
            <label class="form-check-label" for="22_b">
              B.	Advokasi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_c" value="0">
            <label class="form-check-label" for="22_c">
              C.	Kemitraan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_d" value="1">
            <label class="form-check-label" for="22_d">
              D.	Promosi kesehatan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_e" value="0">
            <label class="form-check-label" for="22_e">
              E.	Pemberdayaan masyarakat 
            </label>
          </div>
          <li>Manakah yang termasuk ke dalam sasaran keselamatan pasien?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_a" value="0" required>
            <label class="form-check-label" for="23_a">
              A.	Ketepatan edukasi pasien
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_b" value="0">
            <label class="form-check-label" for="23_b">
              B.	Peningkatan pelayanan efektif
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_c" value="1">
            <label class="form-check-label" for="23_c">
              C.	Kepastian tepat lokasi,tepat pasien,dan tepat prosedur oprasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_d" value="0">
            <label class="form-check-label" for="23_d">
              D.	Pengurangan resiko tinggi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_e" value="0">
            <label class="form-check-label" for="23_e">
              E.	Peninkatan keamanan obat anti nyeri
            </label>
          </div>
          <li>Di bawah ini adalah five moment mencuci tangan,Kecuali</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_a" value="0" required>
            <label class="form-check-label" for="24_a">
              A.	Sebelum kontak dengan pasien
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_b" value="0">
            <label class="form-check-label" for="24_b">
              B.	Sebelum melakukan tindakan aseptic
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_c" value="1">
            <label class="form-check-label" for="24_c">
              C.	Sesudah melakukan tindakan aseptic
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_d" value="0">
            <label class="form-check-label" for="24_d">
              D.	Sesudah terkena cairan tubuh pasien 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_e" value="0">
            <label class="form-check-label" for="24_e">
              E.	Sesudah kontak dengan pasien
            </label>
          </div>
          <li>Apa kepanjangan dari HPK ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_a" value="1" required>
            <label class="form-check-label" for="25_a">
              A.	Hak Pasien dan Keluarga
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_b" value="0">
            <label class="form-check-label" for="25_b">
              B.	Hak Peraturan dan Keluarga
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_c" value="0">
            <label class="form-check-label" for="25_c">
              C.	Hari Pertama Kerja
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_d" value="0">
            <label class="form-check-label" for="25_d">
              D.	Hak Pasien dan Kita
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_e" value="0">
            <label class="form-check-label" for="25_e">
              E.	Hak Perawat dan Keluarga
            </label>
          </div>
          <li>Gelang Identitas warna Ungu adalah gelang untuk menandakan situasi apa?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_a" value="1" required>
            <label class="form-check-label" for="26_a">
              A.	Penolakan dilakukan tindakan resusitasi jantung paru
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_b" value="0">
            <label class="form-check-label" for="26_b">
              B.	Resiko Jatuh
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_c" value="0">
            <label class="form-check-label" for="26_c">
              C.	Resiko Infeksi nasokomial
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_d" value="0">
            <label class="form-check-label" for="26_d">
              D.	Tanda Alergi obat
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_e" value="0">
            <label class="form-check-label" for="26_e">
              E.	Pasien dengan kemotherapi
            </label>
          </div>
          <li>Meminta second opini terhadap pendapat dokter adalah termasuk ke dalam ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_a" value="0" required>
            <label class="form-check-label" for="27_a">
              A.	Kewajiban Pasien
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_b" value="1">
            <label class="form-check-label" for="27_b">
              B.	Hak Pasien dan Keluarga
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_c" value="0">
            <label class="form-check-label" for="27_c">
              C.	Peraturan Rumah Sakit
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_d" value="0">
            <label class="form-check-label" for="27_d">
              D.	Kemauan pasien itu sendiri
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_e" value="0">
            <label class="form-check-label" for="27_e">
              E.	Hak dan Kewajiban Pasien
            </label>
          </div>
          <li>Berapa waktu yang di butuhkan untuk metode cuci tangan menggunakan handrub?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_a" value="0" required>
            <label class="form-check-label" for="28_a">
              A.	60-80 Detik
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_b" value="1">
            <label class="form-check-label" for="28_b">
              B.	20-30 Detik
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_c" value="0">
            <label class="form-check-label" for="28_c">
              C.	10-20 Detik 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_d" value="0">
            <label class="form-check-label" for="28_d">
              D.	15-20 Detik
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_e" value="0">
            <label class="form-check-label" for="28_e">
              E.	50-60 Detik
            </label>
          </div>
          <li>Apa singkatan dari SBAR?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_a" value="1" required>
            <label class="form-check-label" for="29_a">
              A.	Situasi ,Background, Assesment, Recomendasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_b" value="0">
            <label class="form-check-label" for="29_b">
              B.	Subjektif, Background, Assesment, Recommendasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_c" value="0">
            <label class="form-check-label" for="29_c">
              C.	Situasi, Background, Analisa, Recomendasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_d" value="0">
            <label class="form-check-label" for="29_d">
              D.	Subjektif, Background, Assesment, Record
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_e" value="0">
            <label class="form-check-label" for="29_e">
              E.	Situasi,Baca, Assesment, Record
            </label>
          </div>
          <li>Infeksi Silang yang terjadi pada perawat atau pasien saat dilakukan perawatan di rumah sakit di sebut</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_a" value="0" required> 
            <label class="form-check-label" for="30_a">
              A.	Infeksi primer
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_b" value="0">
            <label class="form-check-label" for="30_b">
              B.	Infeksi sekunder
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_c" value="0">
            <label class="form-check-label" for="30_c">
              C.	Infeksi tersier
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_d" value="1">
            <label class="form-check-label" for="30_d">
              D.	Infeksi nasokomial
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_e" value="0">
            <label class="form-check-label" for="30_e">
              E.	Infeksi virus dan bakteri
            </label>
          </div>
        </ol>
      </div>
      <button name="btn" type="submit" value="submit" class="mt-4 mx-auto d-block btn btn-primary">Submit</button>
    </form>
  </div>
  <!-- end -->

  <!-- footer -->
  <div class="container footer">
    <div class="col text-center">
      <p>2020 All Right Reserved by Fall.</p>
    </div>
  </div>
  <!-- end -->

  <!-- Optional JavaScript -->
  <!-- jQuery first, then Popper.js, then Bootstrap JS -->
  <script src="https://code.jquery.com/jquery-3.4.1.slim.min.js" integrity="sha384-J6qa4849blE2+poT4WnyKhv5vZF5SrPo0iEjwBvKU7imGFAV0wwj1yYfoRSJoZ+n" crossorigin="anonymous"></script>
  <script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.0/dist/umd/popper.min.js" integrity="sha384-Q6E9RHvbIyZFJoft+2mJbHaEWldlvI9IOYy5n3zV9zzTtmI3UksdQRVvoxMfooAo" crossorigin="anonymous"></script>
  <script src="https://stackpath.bootstrapcdn.com/bootstrap/4.4.1/js/bootstrap.min.js" integrity="sha384-wfSDF2E50Y2D1uUdj0O3uMBJnjuUD4Ih7YwaYd1iqfktj0Uod8GCExl3Og8ifwB6" crossorigin="anonymous"></script>
</body>

</html>