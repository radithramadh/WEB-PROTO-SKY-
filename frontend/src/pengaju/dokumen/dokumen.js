/** dokumen — renders the four lampiran guide cards into #docGrid. */
(function(){
  var docs = [
    {title:'Daftar Riwayat Hidup (DRH)', desc:'Memuat data diri, pendidikan, dan riwayat jabatan pegawai yang diusulkan.'},
    {title:'Format Usulan & Rekapitulasi', desc:'Rekap seluruh nama pegawai yang diusulkan dari satu unit kerja dalam satu format.'},
    {title:'Berita Acara Rapat Tim Peneliti', desc:'Bukti bahwa usulan telah dibahas dan disetujui oleh Tim Peneliti di tingkat kantor.'},
    {title:'Permohonan Penerbitan Kedua', desc:'Digunakan hanya jika piagam sebelumnya hilang; wajib disertai surat kehilangan dari Kepolisian.'}
  ];
  var grid = document.getElementById('docGrid');
  docs.forEach(function(d){
    var card = document.createElement('div');
    card.className = 'doc-card';
    card.innerHTML = '<h3>'+d.title+'</h3><p>'+d.desc+'</p>';
    grid.appendChild(card);
  });
})();
