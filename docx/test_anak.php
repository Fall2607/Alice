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
    <h2 class="text-center">TEST Perawat Anak</h2>
    <!-- <button data-toggle="modal" data-target="#exampleModal" type="button" class="mx-auto d-block mb-4 btn btn-info">Petunjuk pengisian</button> -->
    <form action="<?= base_url() . "Test/test_anak/".$hehe ?>" method="POST">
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
          <li>Manakah yang termasuk ke dalam sasaran keselamatan pasien?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_a" value="0" required>
            <label class="form-check-label" for="1_a">
                A.	Ketepatan edukasi pasien
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_b" value="0">
            <label class="form-check-label" for="1_b">
                B.	Peningkatan pelayanan efektif
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_c" value="0">
            <label class="form-check-label" for="1_c">
                C.	Kepastian tepat lokasi,tepat pasien,dan tepat prosedur oprasi  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_d" value="0">
            <label class="form-check-label" for="1_d">
                D.	Pengurangan resiko tinggi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_e" value="1">
            <label class="form-check-label" for="1_e">
                E.	Peninkatan keamanan obat anti nyeri  
            </label>
          </div>
          <li>Di bawah ini adalah five moment mencuci tangan,Kecuali</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_a" value="1" required>
            <label class="form-check-label" for="2_a">
                A.	Sebelum kontak dengan pasien  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_b" value="0">
            <label class="form-check-label" for="2_b">
                B.	Sebelum melakukan tindakan aseptic  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_c" value="0">
            <label class="form-check-label" for="2_c">
                C.	Sesudah melakukan tindakan aseptic  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_d" value="0">
            <label class="form-check-label" for="2_d">
                D.	Sesudah terkena cairan tubuh pasien 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_e" value="0">
            <label class="form-check-label" for="2_e">
                E.	Sesudah kontak dengan pasien  
            </label>
          </div>
          <li>Apa kepanjangan dari HPK ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_a" value="1" required>
            <label class="form-check-label" for="3_a">
                A.	Hak Pasien dan Keluarga  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_b" value="0">
            <label class="form-check-label" for="3_b">
                B.	Hak Peraturan dan Keluarga 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_c" value="0">
            <label class="form-check-label" for="3_c">
                C.	Hari Pertama Kerja
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_d" value="0">
            <label class="form-check-label" for="3_d">
                D.	Hak Pasien dan Kita 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_e" value="0">
            <label class="form-check-label" for="3_e">
                E.	Hak Perawat dan Keluarga 
            </label>
          </div>
          <li>Gelang Identitas warna Ungu adalah gelang untuk menandakan situasi apa?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_a" value="0" required>
            <label class="form-check-label" for="4_a">
                A.	Penolakan dilakukan tindakan resusitasi jantung paru  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_b" value="0">
            <label class="form-check-label" for="4_b">
                B.	Resiko Jatuh
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_c" value="0">
            <label class="form-check-label" for="4_c">
                C.	Resiko Infeksi nasokomial 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_d" value="0">
            <label class="form-check-label" for="4_d">
                D.	Tanda Alergi obat
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_e" value="1">
            <label class="form-check-label" for="4_e">
                E.	Pasien dengan kemotherapi 
            </label>
          </div>
          <li>Meminta second opini terhadap pendapat dokter adalah termasuk ke dalam ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_a" value="0" required>
            <label class="form-check-label" for="5_a">
                A.	Kewajiban Pasien 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_b" value="0">
            <label class="form-check-label" for="5_b">
                B.	Hak Pasien dan Keluarga 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_c" value="0">
            <label class="form-check-label" for="5_c">
                C.	Peraturan Rumah Sakit 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_d" value="0">
            <label class="form-check-label" for="5_d">
                D.	Kemauan pasien itu sendiri
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_e" value="1">
            <label class="form-check-label" for="5_e">
                E.	Hak dan Kewajiban Pasien 
            </label>
          </div>
          <li>Berapa waktu yang di butuhkan untuk metode cuci tangan menggunakan handrub?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_a" value="0" required>
            <label class="form-check-label" for="6_a">
                A.	60-80 Detik
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_b" value="0">
            <label class="form-check-label" for="6_b">
                B.	20-30 Detik
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_c" value="0">
            <label class="form-check-label" for="6_c">
                C.	10-20 Detik 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_d" value="1">
            <label class="form-check-label" for="6_d">
                D.	15-20 Detik
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_e" value="0">
            <label class="form-check-label" for="6_e">
                E.	50-60 Detik
            </label>
          </div>
          <li>Apa singkatan dari SBAR?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_a" value="1" required>
            <label class="form-check-label" for="7_a">
                A.	Situasi ,Background, Assesment, Recomendasi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_b" value="0">
            <label class="form-check-label" for="7_b">
                B.	Subjektif, Background, Assesment, Recommendasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_c" value="0">
            <label class="form-check-label" for="7_c">
                C.	Situasi, Background, Analisa, Recomendasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_d" value="0">
            <label class="form-check-label" for="7_d">
                D.	Subjektif, Background, Assesment, Record
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_e" value="0">
            <label class="form-check-label" for="7_e">
                E.	Situasi,Baca, Assesment, Record
            </label>
          </div>
          <li>Infeksi Silang yang terjadi pada perawat atau pasien saat dilakukan perawatan di rumah sakit di sebut</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_a" value="0" required>
            <label class="form-check-label" for="8_a">
                A.	Infeksi primer  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_b" value="1">
            <label class="form-check-label" for="8_b">
                B.	Infeksi sekunder
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_c" value="0">
            <label class="form-check-label" for="8_c">
                C.	Infeksi tersier
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_d" value="0">
            <label class="form-check-label" for="8_d">
                D.	Infeksi nasokomial 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_e" value="0">
            <label class="form-check-label" for="8_e">
                E.	Infeksi virus dan bakteri  
            </label>
          </div>
          <li>Seorang bayi (7 bulan) dilarikan ke IGD setelah menelan permen yang tidak sengaja dijatuhkan di lantai. Bayi tidak dapat mengeluarkan suara, terdengan suara stridor dan terdapat sumbatan jalan napas total. Setelah dilakukan teknik back blow diikuti chect thrust berulang-ulang sebanyak 5 kali namun sumbatan jalan nafas tidak teratasi dan bayi terlihat semakin membiru. Perawat bersiap melakukan CPR. <br>Berapakah rasio kompresi : ventilasi yang tepat dilakukan perawat tersebut ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_a" value="0" required>
            <label class="form-check-label" for="9_a">
                A.	30 : 2 (satu penolong) 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_b" value="0">
            <label class="form-check-label" for="9_b">
                B.	15 : 1 (dua penolong)  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_c" value="0">
            <label class="form-check-label" for="9_c">
                C.	30 : 2 (satu maupun dua penolong)  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_d" value="0">
            <label class="form-check-label" for="9_d">
                D.	15 : 1 (satu maupun dua penolong)   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_e" value="1">
            <label class="form-check-label" for="9_e">
                E.	Salah Semua  
            </label>
          </div>
          <li>Seorang bayi baru lahir dengan keadaan tubuh kemerahan, ekstremitas pucat, gerakan fleksi, frekuensi nadi 80 x/menit, tidak menangis, menyeringai. Berapa skor APGAR pada kasus bayi diatas ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_a" value="1" required>
            <label class="form-check-label" for="10_a">
                A.	6    
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_b" value="0">
            <label class="form-check-label" for="10_b">
                B.	5   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_c" value="0">
            <label class="form-check-label" for="10_c">
                C.	4  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_d" value="0">
            <label class="form-check-label" for="10_d">
                D.	3
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_e" value="0">
            <label class="form-check-label" for="10_e">
                E.	2   
            </label>
          </div>
          <li>Seorang kelompok triase bencana gempa bumi menemukan korban trauma dengan kondisi masih dalam keadaan sadar, pernapasan 22 x/menit dan nadi 97 x/menit. Korban mengeluh nyeri ekstremitas dan tidak dapat menggerakan ekstremitas distal. Korban dicurigai mengalami cedera servikal. <br>Apakah alat mobilisasi yang paling aman digunakan pada korban terebut ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_a" value="0" required>
            <label class="form-check-label" for="11_a">
                A.	Kendrick Extrication Device (KED) 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_b" value="0">
            <label class="form-check-label" for="11_b">
                B.	Long spine board 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_c" value="0">
            <label class="form-check-label" for="11_c">
                C.	Short spine board   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_d" value="1">
            <label class="form-check-label" for="11_d">
                D.	Basket sretcher   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_e" value="0">
            <label class="form-check-label" for="11_e">
                E.	Scoop stretcher  
            </label>
          </div>
          <li>Seorang anak laki-laki berusia 8 tahun dibawa keluarga ke IGD setelah mengalami tenggelam di kolam renang dan henti nafas, orang tua mengetakan bahwa anaknya masih terlihat bernapas dan masih teraba nadi sesaat sebelum sampai ke rumah sakit. Setelah 5 siklus RJP dilakukan evaluasi dan masih belum teraba denyutan nadi karotis. Selanjutnya tim memasang airway definitive dengan ETT dan telah berhasil dilakukan. <br>Apakah tindakan perawat selanjutnya ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_a" value="0" required>
            <label class="form-check-label" for="12_a">
                A.	Melanjutkan kompresi 100-120 x/menit dan ventilasi 20x/menit
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_b" value="0">
            <label class="form-check-label" for="12_b">
                B.	Melanjutkan pemberian kompresi dan vensilasi (15:2)
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_c" value="1">
            <label class="form-check-label" for="12_c">
                C.	Melakukan pemberian kompresi dan ventilasi (30:2)
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_d" value="0">
            <label class="form-check-label" for="12_d">
                D.	Melanjutkan pemberian ventilasi saja setiap 3 detik 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_e" value="0">
            <label class="form-check-label" for="12_e">
                E.	Melakukan tindakan defibrilasi 2 joule /kgBB 
            </label>
          </div>
        <li>Seorang perawat sedang bertugas diruang rawat inap, mendapati seorang pasien berusia 14 tahun tidak ada repon, pasien tidak bernafas, dan tidak teraba nadi. Saat ini perawat akan memulai kompresi dada.<br>Untuk mendapatkan high quality CPR, berapakah kecepatan dan kedalaman kompresi yang harus dilakukan perawat ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_a" value="0" required>
            <label class="form-check-label" for="13_a">
                A.	120x/menit; 6-8 cm 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_b" value="0">
            <label class="form-check-label" for="13_b">
                B.	< 120 x/menit; 6-8 cm
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_c" value="1">
            <label class="form-check-label" for="13_c">
                C.	60-100 x/menit; 2-3 cm
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_d" value="0">
            <label class="form-check-label" for="13_d">
                D.	80-120 x/menit; 3-5 cm 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_e" value="0">
            <label class="form-check-label" for="13_e">
                E.	100-120 x/menit; 5-6 cm
            </label>
          </div>
          <li>Seorang anak berusia 15 tahun dibawa ayahnya ke IGD. Anak tampak sulit bernafas, sulit bicara, batuk dan terdengar bunyi napas stridor. Ibu pasien menjelaskan kondisi ini terjadi sejak 30 menit yang lalu ketika pasien sedang memakan buah salak. Apakah teknik pembebasan jalan nafas yang tepat dilakukan pada pasien ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_a" value="0" required>
            <label class="form-check-label" for="14_a">
                A.	Chest trust     
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_b" value="0">
            <label class="form-check-label" for="14_b">
                B.	Sapuan jari 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_c" value="0">
            <label class="form-check-label" for="14_c">
                C.	Sniffing position   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_d" value="0">
            <label class="form-check-label" for="14_d">
                D.	Heimlich maneuver 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_e" value="1">
            <label class="form-check-label" for="14_e">
                E.	Anjurkan pasien untuk muntah 
            </label>
          </div>
          <li>Seorang perawat pulang dari dinas pagi, mendapati korban kecelakaan angkutan umum dengan 5 orang korban, satu orang laki-laki umur 40 tahun dengan fraktur terbuka pada ekstremitas, seorang perempuan hamil 8 bulan mengalami trauma abdomen dengan perdarahan pervagina, satu orang wanita 17 tahun dengan kondisi tidak sadar, seorang anak laki-laki 5 tahun menangis histeris, dan seorang wanita 80 tahun dengan trauma pada kepala. Pada kejadian di atas, apa tindakan yang bisa dilakukan oleh perawat? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_a" value="0" required>
            <label class="form-check-label" for="15_a">
                A.	Meminta bantuan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_b" value="1">
            <label class="form-check-label" for="15_b">
                B.	Melakukan triage sebelum menolong 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_c" value="0">
            <label class="form-check-label" for="15_c">
                C.	Memindahkan korban ke tempat aman  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_d" value="0">
            <label class="form-check-label" for="15_d">
                D.	Menolong ibu hamil yang mengalami perdarahan  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_e" value="0">
            <label class="form-check-label" for="15_e">
                E.	Menolong wanita 80 tahun dengan trauma kepala  
            </label>
          </div>
          <li>Seorang anak usia 5 tahun masuk rumah sakit dengan kemungkinan diagnosa sindrom nefrotik. Manakah gejala yang sebaiknya diobservasi oleh perawat? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_a" value="0" required>
            <label class="form-check-label" for="16_a">
                A.	Mual 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_b" value="1">
            <label class="form-check-label" for="16_b">
                B.	Muntah 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_c" value="0">
            <label class="form-check-label" for="16_c">
                C.	Proteinuria 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_d" value="0">
            <label class="form-check-label" for="16_d">
                D.	Penurunan serum lipid  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_e" value="0">
            <label class="form-check-label" for="16_e">
                E.	Kehilangan berat badan   
            </label>
          </div>
          <li>Seorang perawat diintruksikan untuk merawat anak dengan glomerulonefritis. Perawat melihat riwayat kesehatan anak. Manakah gejala dari glomerulonefritis yang dapat didokumentasikan oleh perawat?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_a" value="0" required>
            <label class="form-check-label" for="17_a">
                A.	Hipotensi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_b" value="0">
            <label class="form-check-label" for="17_b">
                B.	Penurunan BJU 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_c" value="0">
            <label class="form-check-label" for="17_c">
                C.	Urin berwarna kuning  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_d" value="1">
            <label class="form-check-label" for="17_d">
                D.	Urine berwarna merah kecoklatan  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_e" value="0">
            <label class="form-check-label" for="17_e">
                E.	Penurunan Blood urea nitrogen (BUN)
            </label>
          </div>
          <li>Seorang anak berusia 5 tahun di bawa ke Rumah Sakit dengan kecurigaan Lymphocitic Leukemia (ALL). Pemeriksaan diagnostik manakah yang perlu di ketahui perawat untuk meyakinkan kecurigaan ALL ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_a" value="0" required>
            <label class="form-check-label" for="18_a">
                A.	Fungsi lumbal 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_b" value="0">
            <label class="form-check-label" for="18_b">
                B.	Biopsi sumsum tulang  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_c" value="1">
            <label class="form-check-label" for="18_c">
                C.	Pemeriksaan hitung platelet  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_d" value="0">
            <label class="form-check-label" for="18_d">
                D.	Pemeriksaan hitung sel darah putih 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_e" value="0">
            <label class="form-check-label" for="18_e">
                E.	Pemeriksaan hitung sel darah merah 
            </label>
          </div>
          <li>Seorang perawat ditugaskan untuk merawat 5 orang pasien dan menghabiskan waktunya untuk merawat 1 orang diantaranya yang baru kembali dari kamar bedah. Perawat tidak minta asisten dan tidak memonitor pasien yang lain. Pada siang hari, seorang pasiennya turun dari tempat tidur tanpa bantuan dan jatuh dari tempat tidur, sehingga lengannya patah. Manakah perilaku perawat yang menggambarkan kelalaian dalam bekerja?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_a" value="1" required>
            <label class="form-check-label" for="19_a">
                A.	Tangan pasien yang mengalami patah 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_b" value="0">
            <label class="form-check-label" for="19_b">
                B.	Membiarkan pasien turun dari tempat tidur 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_c" value="0">
            <label class="form-check-label" for="19_c">
                C.	Perawat tidak mengecek secara teratur pasien lain 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_d" value="0">
            <label class="form-check-label" for="19_d">
                D.	Perawat melakukan asuhan keperawatan kepada 4 orang pasien 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_e" value="0">
            <label class="form-check-label" for="19_e">
                E.	Menghabiskan sebagian besar waktunya merawat seorang paisen yang baru kembali dari kamar bedah 
            </label>
          </div>
          <li>Perawat di klinik sedang melakukan tinjauan pada catatan medis seorang anak yang baru saja dikunjungi oleh petugas kesehatan dan terdiagnosis dengan suspek stenosis aorta. Manifestasi klinik spesifik yang diharapankan perawat untuk tertulis terkait dengan kelainan adalah? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_a" value="0" required>
            <label class="form-check-label" for="20_a">
                A.	Pucat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_b" value="0">
            <label class="form-check-label" for="20_b">
                B.	Hiperaktivitas   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_c" value="0">
            <label class="form-check-label" for="20_c">
                C.	Kesulitan bernapas  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_d" value="1">
            <label class="form-check-label" for="20_d">
                D.	Gangguan pencernaan  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_e" value="0">
            <label class="form-check-label" for="20_e">
                E.	Intoleransi terhadap latihan 
            </label>
          </div>
          <li>Seorang perawat menanyakan kepada ibu tentang faktor pencetus rasa nyeri yang dialami anaknya dengan penyakit anemia sel sabit. Jika teridentifikasi oleh ibu terkait faktor pencetusnya, manakah identifikasi faktor pencetus yang perlu diedukasi kembali selanjutnya oleh perawat? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_a" value="0" required>
            <label class="form-check-label" for="21_a">
                A.	Stress 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_b" value="0">
            <label class="form-check-label" for="21_b">
                B.	Infeksi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_c" value="1">
            <label class="form-check-label" for="21_c">
                C.	Trauma 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_d" value="0">
            <label class="form-check-label" for="21_d">
                D.	Hipoksemia
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_e" value="0">
            <label class="form-check-label" for="21_e">
                E.	Kekurangan cairan  
            </label>
          </div>
          <li>Seorang perawat sedang merawat anak dengan penyakit invaginasi. Manakah gejala yang sebaiknya perawat perhatikan pada anak tersebut ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_a" value="0" required>
            <label class="form-check-label" for="22_a">
                A.	Diare      
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_b" value="0">
            <label class="form-check-label" for="22_b">
                B.	Diare bercampur lendir  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_c" value="1">
            <label class="form-check-label" for="22_c">
                C.	Muntah proyektif yang berlebihan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_d" value="0">
            <label class="form-check-label" for="22_d">
                D.	Feses terbentuk panjang seperti pita
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_e" value="0">
            <label class="form-check-label" for="22_e">
                E.	Adanya darah dan lendir pada feses
            </label>
          </div>
          <li>Perawat menganalisis nilai laboratorium dari An. K dengan leukemia yang mendapat kemoterapi. Perawat mencatat bahwa jumlah trombosit 19.500 sel/mm3. Berdasarkan hasil laboratorium ini, apakah intervensi yang harus perawat dokumentasikan dalam rencana perawatan ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_a" value="1" required>
            <label class="form-check-label" for="23_a">
                A.	Memonitor suhu setiap 4 jam 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_b" value="0">
            <label class="form-check-label" for="23_b">
                B.	Perhatikan adanya perdarahan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_c" value="0">
            <label class="form-check-label" for="23_c">
                C.	Memonitor tanda-tanda infeksi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_d" value="0">
            <label class="form-check-label" for="23_d">
                D.	Memulai kewaspadaan isolasi pelindung 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_e" value="0">
            <label class="form-check-label" for="23_e">
                E.	Mempertahankan mencuci tangan secara sering dan menyeluruh 
            </label>
          </div>
          <li>Seorang ibu datang ke IGD dengan anaknya 4 tahun dan menyatakan bahwa anaknya jatuh dari tempat tidur, diduga cedera kepala, dan perawat memeriksa status jalan napas anak dan mengkaji anak tanda-tanda dini dan lambat peningkatakan tekenan intrakranial pada anak. <br>Apakah tanda lambat dari peningkatakan tekanan intrakranial ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_a" value="1" required>
            <label class="form-check-label" for="24_a">
                A.	Mual 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_b" value="0">
            <label class="form-check-label" for="24_b">
                B.	Iritabilitas 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_c" value="0">
            <label class="form-check-label" for="24_c">
                C.	Bradikardia
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_d" value="0">
            <label class="form-check-label" for="24_d">
                D.	Sakit kepala 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_e" value="0">
            <label class="form-check-label" for="24_e">
                E.	Gangguan visual (diplopia) 
            </label>
          </div>
          <li>Perawat komunitas mengunjungi sebuah Pesantren. Hasil kunjungan pada bulan Desember 2020 terjadi kasus DBD pada 15% santri, 8 bulan lalu terjadi kasus yang sama pada 20% santri. Hasil pengamatan terdapat genangan air pada pot-pot dan kaleng bekas minuman dan selokan yang tidak tertutup. Apakah tindakan prioritas yang dilakukan perawat komunitas? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_a" value="0" required>
            <label class="form-check-label" for="25_a">
                A.	Melakukan P3M 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_b" value="1">
            <label class="form-check-label" for="25_b">
                B.	Memberikan kelambu pada warga Pesantren 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_c" value="0">
            <label class="form-check-label" for="25_c">
                C.	Melakukan fogging terhadap lingkungan Pesantren 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_d" value="0">
            <label class="form-check-label" for="25_d">
                D.	Bersama sama warga Pesantren membersihkan lingkungan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_e" value="0">
            <label class="form-check-label" for="25_e">
                E.	Melindungi warga Pesantren dari gigitan nyamuk dengan mengunakan lotion anti nyamuk 
            </label>
          </div>
          <li>Seorang anak laki-laki dengan usia 6 tahun dibawa keluarganya ke IGD karena mengeluh sesak nafas, dan tidak nafsu makan. Dari hasil pengkajian didapatkan data : suara terdengar murmur, ekstremitas teraba dingin dengan CRT > 3 detik. Hasil TTV menunjukan RR 27 x/menit, HR 1100 x/menit, T 36,4 ̊C. Keluarga mengatakan bahwa anak mudah lelah dan semakin sesak ketika beraktivitas normal. <br>Apakah diagnosa keperawatan utama pada kasus tersebut? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_a" value="0" required>
            <label class="form-check-label" for="26_a">
                A.	Intoleransi aktivitas 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_b" value="1">
            <label class="form-check-label" for="26_b">
                B.	Gangguan pola tidur 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_c" value="0">
            <label class="form-check-label" for="26_c">
                C.	Gangguan pola napas 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_d" value="0">
            <label class="form-check-label" for="26_d">
                D.	Penurunan curah jantung 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_e" value="0">
            <label class="form-check-label" for="26_e">
                E.	Gangguan nutrisi kurang dari kebutuhan 
            </label>
          </div>
          <li>Seorang perawat baru saja memberikan ibuprofen (proris) pada pasien anak dengan suhu 38,7 ̊C. Apa tindakan lain yang harus perawat lakukan? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_a" value="1" required>
            <label class="form-check-label" for="27_a">
                A.	Membatasi cairan dalam 8 jam 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_b" value="0">
            <label class="form-check-label" for="27_b">
                B.	Observasi suhu setiap 30 menit 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_c" value="0">
            <label class="form-check-label" for="27_c">
                C.	Menyeka anak dengan air dingin
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_d" value="0">
            <label class="form-check-label" for="27_d">
                D.	Melepas pakaian tebal dan selimut untuk anak 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_e" value="0">
            <label class="form-check-label" for="27_e">
                E.	Merencanakan pemberian asam salisilat (aspirin) dalam 4 jam 
            </label>
          </div>
          <li>Perawat mengkaji TVV bayi berusia 12 bulan dengan infeksi pernapasan dan tercatat bahwa frekuensi pernapasannya 36 x/menit. <br>Berdasarkan data ini, tindakan manakah yang paling tepat?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_a" value="0" required>
            <label class="form-check-label" for="28_a">
                A.	Cek TTV 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_b" value="0">
            <label class="form-check-label" for="28_b">
                B.	Berikan oksigen 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_c" value="0">
            <label class="form-check-label" for="28_c">
                C.	Dokumentasikan temuan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_d" value="1">
            <label class="form-check-label" for="28_d">
                D.	Kaji ulang pernapasan setiap 15 menit 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_e" value="0">
            <label class="form-check-label" for="28_e">
                E.	Beritahu dokter yang bertanggung jawab 
            </label>
          </div>
          <li>Seorang bayi laki-laki berusia 2 bulan,dirawat dirumah sakit dengan labioskizis. Frekuensi nadi 120 x/menit, suhu 36,6 ̊C, BB 4.800 gram. Perawat akan memberikan pemeberian nutrisi.<br>Apakah tindakan keperawatan yang tepat pada kasus tersebut? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_a" value="0" required>
            <label class="form-check-label" for="29_a">
                A.	Pemberian makanan cair 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_b" value="0">
            <label class="form-check-label" for="29_b">
                B.	Pemberian ASI melalui dot khusus 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_c" value="0">
            <label class="form-check-label" for="29_c">
                C.	Pemberian penyuluhan tentang nutrisi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_d" value="1">
            <label class="form-check-label" for="29_d">
                D.	Atur posisi semifowler saat pemberian ASI 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_e" value="0">
            <label class="form-check-label" for="29_e">
                E.	Anjurkan ibu menghentikan pemberian ASI 
            </label>
          </div>
          <li>Pasien An. Z berusia 11 tahun, dibawa oleh keluarganya ke rumah sakit dengan keluhan sering buang air besar dengan konsistensi cair. Hasil pemeriksaan ditemukan turgor kulit jelek, mata cekung, mukosa bibir kering. Tindakan keperawatan mandiri yang dilakukan adalah kaji pemasukan dan pengeluaran cairan secara cermat. <br>Apakah rasional intervensi keperawatan yang dilakukan pada kasus di atas?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_a" value="0" required> 
            <label class="form-check-label" for="30_a">
                A.	Memperpaiki ketidakseimbangan cairan/elektrolit 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_b" value="0">
            <label class="form-check-label" for="30_b">
                B.	Memberikan informasi tentang keseimbangan cairan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_c" value="0">
            <label class="form-check-label" for="30_c">
                C.	Menunjukkan kehilangan cairan berlebihan atau dehidrasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_d" value="0">
            <label class="form-check-label" for="30_d">
                D.	Untuk menentukan kebutuhan penggantian dan keefektifan terapi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_e" value="1">
            <label class="form-check-label" for="30_e">
                E.	Membantu memulihkan kondisi tubuh dan mengurangi terjadinya dehidrasi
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