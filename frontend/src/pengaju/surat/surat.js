/**
 * surat — the "form ke surat" replace demo: reads window.Formulir.collect()
 * and substitutes the values into four letter templates (Lampiran I-IV).
 * Depends on: shared/capabilities.js, pengaju/formulir/formulir.js (load first).
 */
(function(){
  function esc(v){
    return (v === undefined || v === null || v === '') ? '.....................' : String(v);
  }
  function fmtDate(v){
    if(!v) return '.....................';
    try{
      var dt = new Date(v + 'T00:00:00');
      return dt.toLocaleDateString('id-ID', {day:'numeric', month:'long', year:'numeric'});
    }catch(e){ return v; }
  }
  var todayLong = new Date().toLocaleDateString('id-ID', {day:'numeric', month:'long', year:'numeric'});
  var KOP = '<div class="lp-kop"><div class="k1">KEMENTERIAN AGRARIA DAN TATA RUANG/BADAN PERTANAHAN NASIONAL</div><div class="k2">[Nama Satuan Kerja Pengusul]</div></div>';

  var letterBuilders = {
    drh: function(d){
      return KOP +
        '<p class="lp-title">DAFTAR RIWAYAT HIDUP</p>' +
        '<p class="lp-sub">Lampiran I: Usul Satyalancana Karya Satya Tahun 2026</p>' +
        '<table>' +
          '<tr><td style="width:38%;">Nama Lengkap</td><td>' + esc(d.f_nama) + '</td></tr>' +
          '<tr><td>NIP</td><td>' + esc(d.f_nip) + '</td></tr>' +
          '<tr><td>Tempat, Tanggal Lahir</td><td>' + fmtDate(d.f_tgllahir) + '</td></tr>' +
          '<tr><td>Unit Kerja</td><td>' + esc(d.f_satker) + '</td></tr>' +
          '<tr><td>Golongan / Ruang</td><td>' + esc(d.f_golongan) + '</td></tr>' +
          '<tr><td>Jabatan</td><td>' + esc(d.f_jabatan) + '</td></tr>' +
          '<tr><td>Jenis Usulan Satyalancana</td><td>' + (d.f_jenis ? d.f_jenis + ' Tahun' : esc(null)) + '</td></tr>' +
        '</table>' +
        '<p>Demikian daftar riwayat hidup ini dibuat dengan sebenarnya untuk kelengkapan usul tanda kehormatan Satyalancana Karya Satya.</p>' +
        '<div class="lp-sign"><div class="lp-sign-block">' + esc(d.f_satker || 'Kepala Satuan Kerja') + ',<div class="gap"></div><strong>' + esc(d.f_nama) + '</strong><br>NIP. ' + esc(d.f_nip) + '</div></div>';
    },
    usulan: function(d){
      return KOP +
        '<p class="lp-title">SURAT PENGANTAR USULAN &amp; REKAPITULASI</p>' +
        '<p class="lp-sub">Lampiran II: Usul Satyalancana Karya Satya Tahun 2026</p>' +
        '<p>Nomor&nbsp;&nbsp;: .....................<br>Perihal&nbsp;: Usul Pemberian Tanda Kehormatan Satyalancana Karya Satya</p>' +
        '<p>Yth. Sekretaris Jenderal c.q. Kepala Biro Sumber Daya Manusia<br>Kementerian ATR/BPN, di Jakarta Selatan</p>' +
        '<p>Bersama ini kami sampaikan usul pemberian tanda kehormatan Satyalancana Karya Satya bagi pegawai di lingkungan ' + esc(d.f_satker) + ' sebagai berikut:</p>' +
        '<table>' +
          '<tr><th>No.</th><th>Nama</th><th>NIP</th><th>Jenis Usulan</th></tr>' +
          '<tr><td>1</td><td>' + esc(d.f_nama) + '</td><td>' + esc(d.f_nip) + '</td><td>' + (d.f_jenis ? d.f_jenis + ' Tahun' : esc(null)) + '</td></tr>' +
        '</table>' +
        '<p style="font-size:13px; color:#536074; font-family:IBM Plex Sans, sans-serif;">Baris tambahan diisi admin saat menggabungkan seluruh pengaju dari unit kerja yang sama.</p>' +
        '<p>Demikian usulan ini kami sampaikan untuk dapat diproses lebih lanjut.</p>' +
        '<div class="lp-sign"><div class="lp-sign-block">Jakarta, ' + todayLong + '<br>Kepala ' + esc(d.f_satker) + ',<div class="gap"></div><strong>(.....................)</strong></div></div>';
    },
    ba: function(d){
      return KOP +
        '<p class="lp-title">BERITA ACARA HASIL RAPAT TIM PENELITI</p>' +
        '<p class="lp-sub">Lampiran III: Usul Satyalancana Karya Satya Tahun 2026</p>' +
        '<p>Pada hari ini, ' + todayLong + ', Tim Peneliti ' + esc(d.f_satker) + ' telah mengadakan rapat penelitian berkas usul tanda kehormatan Satyalancana Karya Satya, dan menyatakan bahwa nama berikut telah memenuhi syarat untuk diusulkan:</p>' +
        '<table>' +
          '<tr><td style="width:38%;">Nama</td><td>' + esc(d.f_nama) + '</td></tr>' +
          '<tr><td>NIP</td><td>' + esc(d.f_nip) + '</td></tr>' +
          '<tr><td>Jenis Usulan</td><td>' + (d.f_jenis ? d.f_jenis + ' Tahun' : esc(null)) + '</td></tr>' +
          '<tr><td>Hasil Penelitian</td><td>Memenuhi syarat masa kerja dan syarat presensi</td></tr>' +
        '</table>' +
        '<p>Demikian berita acara ini dibuat untuk digunakan sebagaimana mestinya.</p>' +
        '<div class="lp-sign"><div class="lp-sign-block">Ketua Tim Peneliti,<div class="gap"></div><strong>(.....................)</strong></div></div>';
    },
    kedua: function(d){
      var hilang = d.f_kepres_hilang === 'ya';
      return KOP +
        '<p class="lp-title">PERMOHONAN PENERBITAN KEDUA</p>' +
        '<p class="lp-sub">Lampiran IV: Piagam Satyalancana Karya Satya Hilang</p>' +
        '<p>Yth. Sekretaris Jenderal c.q. Kepala Biro Sumber Daya Manusia<br>Kementerian ATR/BPN, di Jakarta Selatan</p>' +
        '<p>Sehubungan dengan hilangnya piagam Satyalancana Karya Satya atas nama pegawai berikut, dengan ini kami mengajukan permohonan penerbitan kedua:</p>' +
        '<table>' +
          '<tr><td style="width:38%;">Nama</td><td>' + esc(d.f_nama) + '</td></tr>' +
          '<tr><td>NIP</td><td>' + esc(d.f_nip) + '</td></tr>' +
          '<tr><td>Nomor Keppres Sebelumnya</td><td>' + esc(d.f_kepres_no) + '</td></tr>' +
          '<tr><td>Tahun Penerbitan</td><td>' + esc(d.f_kepres_thn) + '</td></tr>' +
          '<tr><td>Kategori Sebelumnya</td><td>' + (d.f_kepres_jenis ? d.f_kepres_jenis + ' Tahun' : esc(null)) + '</td></tr>' +
        '</table>' +
        (hilang
          ? '<p>Sebagai kelengkapan, terlampir surat keterangan kehilangan dari Kepolisian.</p>'
          : '<div class="letter-note" style="margin:14px 0;">Isian "Piagam hilang" pada formulir masih <strong>Tidak</strong>. Lampiran ini hanya relevan bila kondisi tersebut diubah menjadi <strong>Ya</strong>.</div>') +
        '<p>Demikian permohonan ini kami sampaikan, atas perhatiannya kami ucapkan terima kasih.</p>' +
        '<div class="lp-sign"><div class="lp-sign-block">Jakarta, ' + todayLong + '<br>Kepala ' + esc(d.f_satker) + ',<div class="gap"></div><strong>(.....................)</strong></div></div>';
    }
  };
  var letterTitles = { drh:'Pratinjau: Lampiran I (DRH)', usulan:'Pratinjau: Lampiran II (Usulan & Rekap)', ba:'Pratinjau: Lampiran III (Berita Acara)', kedua:'Pratinjau: Lampiran IV (Permohonan Kedua)' };
  var currentLetterKind = 'drh';
  var letterTabs = Array.prototype.slice.call(document.querySelectorAll('[data-letter]'));
  var letterPaper = document.getElementById('letterPaper');
  var letterContent = document.getElementById('letterPaperContent');
  var letterTabList = document.querySelector('.letter-options');

  function syncLetterTabOrientation(){
    letterTabList.setAttribute('aria-orientation', window.matchMedia('(max-width: 860px)').matches ? 'horizontal' : 'vertical');
  }

  function renderLetter(){
    if(!letterContent || !currentLetterKind) return;
    letterContent.innerHTML = letterBuilders[currentLetterKind](window.Formulir.collect());
    letterPaper.setAttribute('aria-labelledby', 'letter-tab-' + currentLetterKind);
  }
  function selectLetter(tab, focus){
    currentLetterKind = tab.dataset.letter;
    letterTabs.forEach(function(item){
      var selected = item === tab;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-selected', selected ? 'true' : 'false');
      item.tabIndex = selected ? 0 : -1;
    });
    if(focus) tab.focus();
    renderLetter();
  }
  letterTabs.forEach(function(tab, index){
    tab.addEventListener('click', function(){ selectLetter(tab, false); });
    tab.addEventListener('keydown', function(event){
      var vertical = letterTabList.getAttribute('aria-orientation') === 'vertical';
      var nextIndex = event.key === 'ArrowRight' || (vertical && event.key === 'ArrowDown')
        ? (index + 1) % letterTabs.length
        : event.key === 'ArrowLeft' || (vertical && event.key === 'ArrowUp')
        ? (index - 1 + letterTabs.length) % letterTabs.length
        : event.key === 'Home'
        ? 0
        : event.key === 'End'
        ? letterTabs.length - 1
        : -1;
      if(nextIndex < 0) return;
      event.preventDefault();
      selectLetter(letterTabs[nextIndex], true);
    });
  });
  syncLetterTabOrientation();
  window.addEventListener('resize', syncLetterTabOrientation);
  document.getElementById('formulir').addEventListener('input', renderLetter);
  document.getElementById('formulir').addEventListener('change', renderLetter);
  renderLetter();

  document.getElementById('letterDownload').addEventListener('click', function(){
    if(!currentLetterKind) return;
    var d = window.Formulir.collect();
    var body = letterBuilders[currentLetterKind](d);
    var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>' + letterTitles[currentLetterKind] + '</title>' +
      '<style>body{font-family:Georgia,serif; font-size:13.5px; line-height:1.75; color:#1B2430; max-width:680px; margin:40px auto; padding:0 20px;} ' +
      '.lp-kop{text-align:center; border-bottom:2px solid #1B2430; padding-bottom:12px; margin-bottom:20px;} .k1{font-weight:700;} .k2{font-size:12px; color:#5A6478; font-family:"IBM Plex Sans",sans-serif;} ' +
      '.lp-title{text-align:center; font-weight:700; text-decoration:underline; margin:0 0 4px;} .lp-sub{text-align:center; font-size:12px; margin:0 0 20px; color:#5A6478; font-family:"IBM Plex Sans",sans-serif;} ' +
      'table{width:100%; border-collapse:collapse; margin:14px 0; font-size:12.8px;} td,th{border:1px solid #B9C0CE; padding:6px 9px; text-align:left;} th{background:#F1EFE9; font-family:"IBM Plex Sans",sans-serif;} ' +
      '.lp-sign{margin-top:36px; display:flex; justify-content:flex-end;} .lp-sign-block{text-align:center; font-size:13px;} .gap{height:56px;}</style></head><body>' + body + '</body></html>';
    var filename = currentLetterKind === 'drh'
      ? 'lampiran-drh-' + (d.f_nip || 'draft') + '.docx'
      : 'lampiran-' + currentLetterKind + '-' + (d.f_nip || 'draft') + '.html';
    window.Cap.saveTextFile(filename, html, this);
  });
})();
