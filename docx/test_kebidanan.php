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
    <h2 class="text-center">TEST Kebidanan</h2>
    <!-- <button data-toggle="modal" data-target="#exampleModal" type="button" class="mx-auto d-block mb-4 btn btn-info">Petunjuk pengisian</button> -->
    <form action="<?= base_url() . "Test/test_kebidanan/".$hehe ?>" method="POST">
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
          <li>Seorang perempuan berusia 19 tahun dilarikan ke IGD rumah sakit setelah secara tidak sengaja merobek bagian brachial arterinya ketika berusaha melompati sebuah pagar dengan kawat berduri saat mengikuti kegiatan demonstrasi. Apakah cara yang tepat dan cepat dilakukan oleh perawat untuk menghentikan perdarahan pada pasien tersebut ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_a" value="0" required>
            <label class="form-check-label" for="1_a">
                A.	Pemakaian hemostat (klem) 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_b" value="0">
            <label class="form-check-label" for="1_b">
                B.	Memberikan terapi platelets agent 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_c" value="1">
            <label class="form-check-label" for="1_c">
                C.	Memberikan tekanan langsung pada luka 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_d" value="0">
            <label class="form-check-label" for="1_d">
                D.	Memasang tourniquet pada bagian distal luka 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_1" id="1_e" value="0">
            <label class="form-check-label" for="1_e">
                E.	Memasang tourniquet pada bagian proxsimal dari sisi luka 
            </label>
          </div>
          <li>Seorang perempuan berusia 36 tahun dibawa ke IGD, pasien mengalami perdarahan dibagian abdomen akibat luka tembus dengan pisau masih tertancap di rongga abdomen, kesadaran menurun, GCS 6 TD 90/60 mmHg, frekuensi nafas 34x/menit, frekuensi nadi 122 x/menit. Pasien tersebut mengalami syok hemoragik. Apakah implementasi prioritas pada kasus tersebut ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_a" value="0" required>
            <label class="form-check-label" for="2_a">
                A.	Mempertahankan tirah baring 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_b" value="1">
            <label class="form-check-label" for="2_b">
                B.	Memasang infus 2 jalur dengan cepat   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_c" value="0">
            <label class="form-check-label" for="2_c">
                C.	Mencabut pisau dan menutup lukanya   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_d" value="0">
            <label class="form-check-label" for="2_d">
                D.	Mempertahankan pisau tetap pada tempatnya  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_2" id="2_e" value="0">
            <label class="form-check-label" for="2_e">
                E.	Merujuk ke rumah sakit terdekat untuk dioperasi dan transfuse darah
            </label>
          </div>
          <li>Seorang anak berusia 8 bulan dibawa orang tuanya ke IGD dengan keluhan tersedak kelereng. Pasien tampak sesak nafas, tidak bisa batuk, sianosis, dan akral teraba dingin.<br>Apakah intervensi utama pada kasus terebut ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_a" value="0" required>
            <label class="form-check-label" for="3_a">
                A.	Lakukan RJP 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_b" value="1">
            <label class="form-check-label" for="3_b">
                B.	Lakukan back blow  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_c" value="0">
            <label class="form-check-label" for="3_c">
                C.	Berikan nafas buatan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_d" value="0">
            <label class="form-check-label" for="3_d">
                D.	Lakukan abdominal thrust  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_3" id="3_e" value="0">
            <label class="form-check-label" for="3_e">
                E.	Lakukan Heimlich maneuver  
            </label>
          </div>
          <li>Seorang perempuan berusia 30 tahun dirawat di rumah sakit B dengan anemia hemolitik. Hasil pengkajian : pasien mengeluh lemah dan tidak bertenaga , mudah lelah saat melakukan aktivitas. Konjungtiva mata tampak anemis dan Hb 6,8 gr/dl. Pasien mendapatkan terapi tranfusi darah PRC sebanyak 2 unit dalam 24 jam. Hal yang harus diperhatikan dalam prosedur pemberian tranfusi, kecuali?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_a" value="0" required>
            <label class="form-check-label" for="4_a">
                A.	Melakukan double check 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_b" value="0">
            <label class="form-check-label" for="4_b">
                B.	Memastikan akses intravena paten
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_c" value="0">
            <label class="form-check-label" for="4_c">
                C.	Melakukan cek tanda-tanda vital sebelum transfusi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_d" value="1">
            <label class="form-check-label" for="4_d">
                D.	Melakukan observasi setiap 15 menit selama pemberian 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_4" id="4_e" value="0">
            <label class="form-check-label" for="4_e">
                E.	Melakukan idenfikasi pasien sebelum pemberiam tranfusi darah
            </label>
          </div>
          <li>Seorang pasien berusia 25 tahun dirawat dengan diagnosis depresi berat. Selama diagnostik, perawatan menemukan pasien telah terjadi gangguan nutrisi berhubungan dengan asupan nutrisi yang tidak adekuat. Intervensi manakah yang perlu dilakukan pertama kali berhubungan dengan keadaan gangguan nutrisi? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_a" value="0" required>
            <label class="form-check-label" for="5_a">
                A.	Lakukan terapi nutrisi parenteral 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_b" value="0">
            <label class="form-check-label" for="5_b">
                B.	Timbang berat badan pasien tiga kali setiap minggu sebelum sarapan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_c" value="0">
            <label class="form-check-label" for="5_c">
                C.	Jelaskan kepada pasien tentang pentingnya menjaga asupan makanan dengan baik 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_d" value="0">
            <label class="form-check-label" for="5_d">
                D.	Laporkan keadaan status nutrisi pasien kepada psikiater dan lakukan konsultan tentang nutrisi segera mungkin. 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_5" id="5_e" value="1">
            <label class="form-check-label" for="5_e">
                E.	Menganjurkan pasien beberapa makan dalam jumlah kecil dan teratur setiap hari dan jadwalkan interaksi keperawatan singkat setiap saat pemberian makanan.
            </label>
          </div>
          <li>Seorang ibu baru saja melahirkan bayi perempuan 1 menit lalu secara spontan. Hasil pengkajian : bayi menangis lemah, warna kulit kemerahan tetapi pada ekstremitas biru dan frekuensi nadi 102 x/menit. Pernapasan lemah dan irama napas tidak teratur serta gerakan tonus otot lemah. <br>Apakah interpretasi APGAR score pada bayi tersebut? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_a" value="0" required>
            <label class="form-check-label" for="6_a">
                A.	Normal 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_b" value="0">
            <label class="form-check-label" for="6_b">
                B.	Sianosis 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_c" value="0">
            <label class="form-check-label" for="6_c">
                C.	Gagal nafas
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_d" value="0">
            <label class="form-check-label" for="6_d">
                D.	Asfiksia berat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_6" id="6_e" value="1">
            <label class="form-check-label" for="6_e">
                E.	Asfiksia sedang
            </label>
          </div>
          <li>Manakah yang termasuk ke dalam sasaran keselamatan pasien?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_a" value="0" required>
            <label class="form-check-label" for="7_a">
                A.	Ketepatan edukasi pasien
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_b" value="0">
            <label class="form-check-label" for="7_b">
                B.	Peningkatan pelayanan efektif
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_c" value="1">
            <label class="form-check-label" for="7_c">
                C.	Kepastian tepat lokasi,tepat pasien,dan tepat prosedur oprasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_d" value="0">
            <label class="form-check-label" for="7_d">
                D.	Pengurangan resiko tinggi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_7" id="7_e" value="0">
            <label class="form-check-label" for="7_e">
                E.	Peninkatan keamanan obat anti nyeri
            </label>
          </div>
          <li>Di bawah ini adalah five moment mencuci tangan,Kecuali</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_a" value="0" required>
            <label class="form-check-label" for="8_a">
                A.	Sebelum kontak dengan pasien
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_b" value="0">
            <label class="form-check-label" for="8_b">
                B.	Sebelum melakukan tindakan aseptic
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_c" value="1">
            <label class="form-check-label" for="8_c">
                C.	Sesudah melakukan tindakan aseptic
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_d" value="0">
            <label class="form-check-label" for="8_d">
                D.	Sesudah terkena cairan tubuh pasien 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_8" id="8_e" value="0">
            <label class="form-check-label" for="8_e">
                E.	Sesudah kontak dengan pasien 
            </label>
          </div>
          <li>Apa kepanjangan dari HPK ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_a" value="1" required>
            <label class="form-check-label" for="9_a">
            A.	Hak Pasien dan Keluarga
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_b" value="0">
            <label class="form-check-label" for="9_b">
            B.	Hak Peraturan dan Keluarga  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_c" value="0">
            <label class="form-check-label" for="9_c">
            C.	Hari Pertama Kerja  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_d" value="0">
            <label class="form-check-label" for="9_d">
            D.	Hak Pasien dan Kita   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_9" id="9_e" value="0">
            <label class="form-check-label" for="9_e">
            E.	Hak Perawat dan Keluarga
            </label>
          </div>
          <li>Gelang Identitas warna Ungu adalah gelang untuk menandakan situasi apa?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_a" value="1" required>
            <label class="form-check-label" for="10_a">
            A.	Penolakan dilakukan tindakan resusitasi jantung paru
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_b" value="0">
            <label class="form-check-label" for="10_b">
            B.	Resiko Jatuh
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_c" value="0">
            <label class="form-check-label" for="10_c">
            C.	Resiko Infeksi nasokomial
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_d" value="0">
            <label class="form-check-label" for="10_d">
            D.	Tanda Alergi obat
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_10" id="10_e" value="0">
            <label class="form-check-label" for="10_e">
            E.	Pasien dengan kemotherapi
            </label>
          </div>
          <li>Meminta second opini terhadap pendapat dokter adalah termasuk ke dalam ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_a" value="0" required>
            <label class="form-check-label" for="11_a">
            A.	Kewajiban Pasien
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_b" value="1">
            <label class="form-check-label" for="11_b">
            B.	Hak Pasien dan Keluarga 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_c" value="0">
            <label class="form-check-label" for="11_c">
            C.	Peraturan Rumah Sakit 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_d" value="0">
            <label class="form-check-label" for="11_d">
            D.	Kemauan pasien itu sendiri 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_11" id="11_e" value="0">
            <label class="form-check-label" for="11_e">
            E.	Hak dan Kewajiban Pasien
            </label>
          </div>
        <li>Berapa waktu yang di butuhkan untuk metode cuci tangan menggunakan handrub?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_a" value="0" required>
            <label class="form-check-label" for="12_a">
            A.	60-80 Detik
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_b" value="1">
            <label class="form-check-label" for="12_b">
            B.	20-30 Detik
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_c" value="0">
            <label class="form-check-label" for="12_c">
            C.	10-20 Detik 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_d" value="0">
            <label class="form-check-label" for="12_d">
            D.	15-20 Detik 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_12" id="12_e" value="0">
            <label class="form-check-label" for="12_e">
            E.	50-60 Detik
            </label>
          </div>
          <li>Apa singkatan dari SBAR?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_a" value="1" required>
            <label class="form-check-label" for="13_a">
                A.	Situasi ,Background, Assesment, Recomendasi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_b" value="0">
            <label class="form-check-label" for="13_b">
                B.	Subjektif, Background, Assesment, Recommendasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_c" value="0">
            <label class="form-check-label" for="13_c">
                C.	Situasi, Background, Analisa, Recomendasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_d" value="0">
            <label class="form-check-label" for="13_d">
                D.	Subjektif, Background, Assesment, Record
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_13" id="13_e" value="0">
            <label class="form-check-label" for="13_e">
                E.	Situasi,Baca, Assesment, Record
            </label>
          </div>
          <li>Infeksi Silang yang terjadi pada perawat atau pasien saat dilakukan perawatan di rumah sakit di sebut</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_a" value="0" required>
            <label class="form-check-label" for="14_a">
            A.	Infeksi primer
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_b" value="0">
            <label class="form-check-label" for="14_b">
            B.	Infeksi sekunder 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_c" value="0">
            <label class="form-check-label" for="14_c">
            C.	Infeksi tersier   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_d" value="0">
            <label class="form-check-label" for="14_d">
            D.	Infeksi nasokomial 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_14" id="14_e" value="0">
            <label class="form-check-label" for="14_e">
            E.	Infeksi virus dan bakteri 
            </label>
          </div>
          <li>15.	Seorang bayi (7 bulan) dilarikan ke IGD setelah menelan permen yang tidak sengaja dijatuhkan di lantai. Bayi tidak dapat mengeluarkan suara, terdengan suara stridor dan terdapat sumbatan jalan napas total. Setelah dilakukan teknik back blow diikuti chect thrust berulang-ulang sebanyak 5 kali namun sumbatan jalan nafas tidak teratasi dan bayi terlihat semakin membiru. Perawat bersiap melakukan CPR. <br>Berapakah rasio kompresi : ventilasi yang tepat dilakukan perawat tersebut ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_a" value="1" required>
            <label class="form-check-label" for="15_a">
            A.	30 : 2 (satu penolong)  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_b" value="0">
            <label class="form-check-label" for="15_b">
            B.	15 : 1 (dua penolong)  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_c" value="0">
            <label class="form-check-label" for="15_c">
            C.	30 : 2 (satu maupun dua penolong)  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_d" value="0">
            <label class="form-check-label" for="15_d">
            D.	15 : 1 (satu maupun dua penolong) 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_15" id="15_e" value="0">
            <label class="form-check-label" for="15_e">
            E.	Salah Semua   
            </label>
          </div>
          <li>Perawat memantau tanda-tanda peningkatan tekanan intrakranial pada bayi usia 4 bulan. Pada palpasi fontanel diketahui fontanel anteriornya lembut dan datar. Berdasarkan temuan tersebut, manakah tindakan perawat yang paling tepat ?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_a" value="0" required>
            <label class="form-check-label" for="16_a">
            A.	Cek tanda-tanda vital. 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_b" value="1">
            <label class="form-check-label" for="16_b">
            B.	Dokumentasikan temuan
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_c" value="0">
            <label class="form-check-label" for="16_c">
            C.	Tinggikan kepala 90 derajat 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_d" value="0">
            <label class="form-check-label" for="16_d">
            D.	Tingkatkan asupan cairan per oral 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_16" id="16_e" value="0">
            <label class="form-check-label" for="16_e">
            E.	Bertahu dokter yang bertanggung jawab 
            </label>
          </div>
          <li>Bidan memberikan perawatan pada bayi baru lahir yang diduga mengalami anus imperforata atau atresia ani. Perawat memonitor bayi, apa manisfestasi klinis yang berhubungan dengan kelainan ini ? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_a" value="0" required>
            <label class="form-check-label" for="17_a">
            A.	Muntah kehijauan bercampur feses 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_b" value="0">
            <label class="form-check-label" for="17_b">
            B.	Keluaran konsistensi feses yang seperti jelly 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_c" value="0">
            <label class="form-check-label" for="17_c">
            C.	Adanya massa berbentuk oval di perut atas saat dilakukan palpasi
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_d" value="0">
            <label class="form-check-label" for="17_d">
            D.	Teraba massa seperti sosis di daerah abdomen kuadraan kanan atas 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_17" id="17_e" value="1">
            <label class="form-check-label" for="17_e">
            E.	Kegagalan mengeluarkan mekonium pada 24 jam pertama pasca lahir
            </label>
          </div>
          <li>Seorang pasien bayi berusia 4 hari dirawat di Rumah Sakit Medika dengan Hiperbilirubinemia. Hasil pengkajian : bayi menolak menyusu, kulit dan sklera tampak kuning, kulit teraba dingin, suhu tubuh 36,5 ̊C, frekuensi napas 38 x/menit, frekuensi nadi 120 x/menit, kadar bilirubin > 5 mg/dL. BB 2300 gram dan TB 46 cm. Apakah masalah keperawatan yang tepat?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_a" value="0" required>
            <label class="form-check-label" for="18_a">
            A.	Hipotermia 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_b" value="0">
            <label class="form-check-label" for="18_b">
            B.	Defisit nutrisi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_c" value="0">
            <label class="form-check-label" for="18_c">
            C.	Resiko infeksi  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_d" value="1">
            <label class="form-check-label" for="18_d">
            D.	Ikterik neonatus
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_18" id="18_e" value="0">
            <label class="form-check-label" for="18_e">
            E.	Menyusui tidak efektif  
            </label>
          </div>
          <li>Seorang pasien bayi berusia 5 hari dirawat di Rumah Sakit dengan BBLR. Hasil pengkajian ; ibu mengatakan bayi rewel dan menangis saat disusui, ASI keluar sedikit, nyeri pada puting dan ibu merasa kelelahan. Frekuensi BAK bayi 5 kali/24 jam. Apakah masalah keperawatan yang tepat?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_a" value="0" required>
            <label class="form-check-label" for="19_a">
            A.	Nyeri Akut 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_b" value="0">
            <label class="form-check-label" for="19_b">
            B.	Defisit nutrisi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_c" value="0">
            <label class="form-check-label" for="19_c">
            C.	Resiko cidera pada ibu  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_d" value="1">
            <label class="form-check-label" for="19_d">
            D.	Menyusui tidak efektif  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_19" id="19_e" value="0">
            <label class="form-check-label" for="19_e">
            E.	Resiko cidera pada janin
            </label>
          </div>
          <li>Seorang bayi berusia 2 bulan dibawa oleh ibunya ke Puskesmas untuk mendapatkan imunisasi. Sebelumnya bayi sudah mendapatkan imunisasi BCG dan Polio 1.<br>Apakah jenis imunisasi yang harus didapatkan bayi saat ini?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_a" value="0" required>
            <label class="form-check-label" for="20_a">
            A.	HB0 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_b" value="0">
            <label class="form-check-label" for="20_b">
            B.	Campak 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_c" value="1">
            <label class="form-check-label" for="20_c">
            C.	DPT-HB-Hib 1, Polio 2   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_d" value="0">
            <label class="form-check-label" for="20_d">
            D.	DPT-HB-Hib 2, Polio 3   
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_20" id="20_e" value="0">
            <label class="form-check-label" for="20_e">
            E.	DPT-HB-Hib 3, Polio 4
            </label>
          </div>
          <li>Seorang ibu berusia 29 tahun dengan G2P1A0 hamil 38 minggu. Datang ke poliklinik pada pukul 15.30. Hasil pengkajian : didapatkan TFU 36 cm, ibu mengeluh mulas-mulas namun belum teratur sejak 10 jam yang lalu. Ibu mengatakan mulas-mulas 2-3 kali setiap 10 menit selama 20 detik, ibu juga mengatakan sudah keluar lendir bercampur darah. Saat dilakukan pemeriksaan dalam sudah ada pembukaan 2 cm, serviks tipis dan mendatar, ibu meringis kesakitan. <br>Apakah diagnosa keperawatan utama pada kasus diatas? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_a" value="0" required>
            <label class="form-check-label" for="21_a">
            A.	Cemas berhubungan dengan dimulainya persalinan
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_b" value="1">
            <label class="form-check-label" for="21_b">
            B.	Nyeri berhubungan dengan peningkatan intensitas kontraksi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_c" value="0">
            <label class="form-check-label" for="21_c">
            C.	Resiko infeksi berhubungan dengan adanya pembukaan serviks
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_d" value="0">
            <label class="form-check-label" for="21_d">
            D.	Defisit volume cairan berhubungan dengan peningkatan output cairan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_21" id="21_e" value="0">
            <label class="form-check-label" for="21_e">
            E.	Resiko ketidakseimbangan volume cairan berhubungan dengan pengeluaran pervaginam 
            </label>
          </div>
          <li>Bidan sedang membantu pasien yang akan dilakukan induksi persalinan pada usia kehamilan 40 minggu. Pasien mengalami kontraksi sedang dan muncul setiap 2 sampai 3 kali dengan durasi kontraksi 60 detik. Denyut jantung janin 122 x/menit selama 1 jam. <br>Apakah tindakan prioritas yang harus dilakukan perawat pada kasus diatas?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_a" value="0" required>
            <label class="form-check-label" for="22_a">
            A.	Meningkatkan jumlah tetes cairan infus 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_b" value="1">
            <label class="form-check-label" for="22_b">
            B.	Menghentikan infus oksitoksin (pitocin) 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_c" value="0">
            <label class="form-check-label" for="22_c">
            C.	Memberikan oksigen masker 8 sampai 10 liter
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_d" value="0">
            <label class="form-check-label" for="22_d">
            D.	Memberitahukan pada perawat yang lain 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_22" id="22_e" value="0">
            <label class="form-check-label" for="22_e">
            E.	Menghubungi keluarga pasien jika keluarga belum ada di tempat 
            </label>
          </div>
          <li>Perawat melakukan perawatan pada pasien hari pertama postpartum. Pasien seperti apa yang membutuhkan tindakan keperawatan lanjutan?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_a" value="0" required>
            <label class="form-check-label" for="23_a">
            A.	Suhu tubuh pasien di atas 37,5 ̊C 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_b" value="0">
            <label class="form-check-label" for="23_b">
            B.	Pasien yang mempunyai rerata nadi 60 x/menit 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_c" value="0">
            <label class="form-check-label" for="23_c">
            C.	Pasien yang mengalami nyeri sedang postpartum
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_d" value="0">
            <label class="form-check-label" for="23_d">
            D.	Pasien yang mengeluarkan kolostrum dari kedua payudara
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_23" id="23_e" value="1">
            <label class="form-check-label" for="23_e">
            E.	Pasien dengan lokea yang masih merah dan berbau menyengat 
            </label>
          </div>
          <li>Seorang ibu hamil dengan status obstetri G3P2A0 datang ke poliklinik kandungan. Pada saat dilakukan pengkajian pasien mengatakan Hari terakhir haid tanggal 9 September 2014, ibu haid selama 7 hari, setelah itu perawat melakukan perhitungan taksiran partus dengan menggunakan rumus Naegele. Berdasarkan data diatas, tanggal berapa ibu hamil tersebut diperkirakan partus? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_a" value="0" required>
            <label class="form-check-label" for="24_a">
            A.	9 Juli 2015 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_b" value="0">
            <label class="form-check-label" for="24_b">
            B.	5 Juli 2015  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_c" value="0">
            <label class="form-check-label" for="24_c">
            C.	5 Juni 2015 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_d" value="1">
            <label class="form-check-label" for="24_d">
            D.	9 Juni 2015  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_24" id="24_e" value="0">
            <label class="form-check-label" for="24_e">
            E.	6 Juni 2015  
            </label>
          </div>
          <li>Bidan sedang memeriksa tanda persalinan pasti dan tidak pasti pada pasien multipara. Bidan dapat menyimpulkan bahwa pasien mengerti tanda persalinan pasti jika pasien menggunakan kalimat yang mana?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_a" value="0" required>
            <label class="form-check-label" for="25_a">
            A.	“Kontraksi akan saya rasakan di daerah perut” 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_b" value="0">
            <label class="form-check-label" for="25_b">
            B.	“Saya akan merasa mual saat mendekati persalinan” 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_c" value="0">
            <label class="form-check-label" for="25_c">
            C.	“Saya tidak akan melahirkan sampai bayi saya turun”  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_d" value="0">
            <label class="form-check-label" for="25_d">
            D.	“Kontraksi saya akan lebih tidak nyeri jika saya berjalan-jalan” 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_25" id="25_e" value="1">
            <label class="form-check-label" for="25_e">
            E.	“Kontraksi saya akan meningkat baik durasi maupun intensitasnya” 
            </label>
          </div>
          <li>26.	Perawat di ruang nifas merawat pasien yang baru saja melahirkan dengan riwayat plasenta privia. Manakah resiko yang muncul terkait plasenta privia yang perlu diperhatikan perawat ketika meninjau rencana keperawatan dan mempersiapkan melakukan pengawasan pada pasien? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_a" value="0" required>
            <label class="form-check-label" for="26_a">
            A.	Infeksi 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_b" value="1">
            <label class="form-check-label" for="26_b">
            B.	Perdarahan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_c" value="0">
            <label class="form-check-label" for="26_c">
            C.	Hipertensi kronis 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_d" value="0">
            <label class="form-check-label" for="26_d">
            D.	Gagal ginjal akut  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_26" id="26_e" value="0">
            <label class="form-check-label" for="26_e">
            E.	Disseminated intravascular coagulation (kelainan pembekuan darah intravena) 
            </label>
          </div>
          <li>27.	Methylergonovine (Methergine) resep untuk menangani perdarahan post partum pada ibu. Sebelum pemberian obat tersebut, apa pengkajian keperawatan prioritas paling tepat? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_a" value="0" required>
            <label class="form-check-label" for="27_a">
            A.	Gas darah 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_b" value="0">
            <label class="form-check-label" for="27_b">
            B.	Jumlah lokea 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_c" value="1">
            <label class="form-check-label" for="27_c">
            C.	Tekanan darah
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_d" value="0">
            <label class="form-check-label" for="27_d">
            D.	Kontraksi uterus  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_27" id="27_e" value="0">
            <label class="form-check-label" for="27_e">
            E.	Refleks tendon bagian dalam  
            </label>
          </div>
          <li>28.	Pasien Ny. K berusia 25 tahun sedang menjalani amniosistesis pada usia gestasi 16 minggu untuk menganalisis biokimia dan mendeteksi adanya gangguan kromosom. Manakah intruksi perawat yang pelu ditekankan kepada pasien? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_a" value="0" required>
            <label class="form-check-label" for="28_a">
            A.	Banyak minum air putih sebelum dilakukan pemeriksaan 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_b" value="1">
            <label class="form-check-label" for="28_b">
            B.	Kandung kemih harus penuh selama dilakukan pemeriksaan
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_c" value="0">
            <label class="form-check-label" for="28_c">
            C.	Kandung kemih harus kosong selama dilakukan pemeriksaan
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_d" value="0">
            <label class="form-check-label" for="28_d">
            D.	Pasien akan diberikan RhoGAM karena pasien memiliki Rh positif 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_28" id="28_e" value="0">
            <label class="form-check-label" for="28_e">
            E.	Tidak makan dan minum apapun 4-6 jam sebelum dilakukan pemeriksaan 
            </label>
          </div>
          <li>29.	Seorang perempuan berusia 28 tahun sedang mengalami abruptio plasenta. Perawat melakukan pengkajian perawatan dan menilai tanda-tanda syok. Apakah yang dilakukan pertama kali oleh perawat? </li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_a" value="1" required>
            <label class="form-check-label" for="29_a">
            A.	Miringkan pasien 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_b" value="0">
            <label class="form-check-label" for="29_b">
            B.	Monitor nadi pasien 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_c" value="0">
            <label class="form-check-label" for="29_c">
            C.	Monitor pengeluaran urine
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_d" value="0">
            <label class="form-check-label" for="29_d">
            D.	Pantau tekanan darah pasien 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_29" id="29_e" value="0">
            <label class="form-check-label" for="29_e">
            E.	Atur posisi terlentang dengan kepala lebih rendah  
            </label>
          </div>
          <li>30.	 Seorang ibu berusia 34 tahun, dirawat di rumah sakit yang akan menjalani proses melahirkan secara SC. Pasien telah siap dan dibawa ke ruang bersalin. Perawat sedang melakukan tindakan untuk mempertahankan perfusi darah yang membawa oksigen ke dalam janin. Apakah posisi pasien yang harus diatur oleh perawat?</li>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_a" value="0" required> 
            <label class="form-check-label" for="30_a">
            A.	Posisi terlentang 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_b" value="0">
            <label class="form-check-label" for="30_b">
            B.	Posisi semifowler  
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_c" value="0">
            <label class="form-check-label" for="30_c">
            C.	Posisi terelungkup 
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_d" value="0">
            <label class="form-check-label" for="30_d">
            D.	Posisi trendelenburg
            </label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="soal_30" id="30_e" value="1">
            <label class="form-check-label" for="30_e">
            E.	Posisi terlentang dengan bantalan di bawah pinggul kanan 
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