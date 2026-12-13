/**
 * Summary — builds the plain-text ringkasan from a submission's field data.
 * Used by: pengaju/formulir (the "Unduh ringkasan" button) and
 * admin (the expandable "Detail" row in the submissions table).
 */
window.Summary = (function(){
  function build(d){
    d = d || {};
    var lines = [];
    lines.push('RINGKASAN PENDATAAN USUL SATYALANCANA KARYA SATYA 2026');
    lines.push('Dokumen ini adalah ringkasan data isian, bukan formulir resmi.');
    lines.push('');
    lines.push('== Data Pegawai ==');
    lines.push('Nama: ' + (d.f_nama || '-'));
    lines.push('Tempat, tanggal lahir: ' + (d.f_tempat_lahir || '-') + ', ' + (d.f_tgllahir || '-'));
    lines.push('NIP: ' + (d.f_nip || '-'));
    lines.push('NIP lama: ' + (d.f_nip_lama || '-'));
    lines.push('Jenis kelamin: ' + (d.f_jenis_kelamin || '-'));
    lines.push('Pendidikan terakhir: ' + (d.f_pendidikan || '-') + (d.f_jurusan ? ' — ' + d.f_jurusan : ''));
    lines.push('Ijazah terakhir: ' + (d.f_ijazah_file || '-'));
    lines.push('');
    lines.push('== Pangkat, Jabatan & Lampiran ==');
    lines.push('Pangkat: ' + (d.f_pangkat || '-'));
    lines.push('Golongan/Ruang: ' + (d.f_golongan_ruang || '-'));
    lines.push('TMT pangkat/golongan: ' + (d.f_pangkat_tmt || '-'));
    lines.push('SK Pangkat: ' + (d.f_sk_pangkat_file || '-'));
    lines.push('SK CPNS: ' + (d.f_sk_cpns_file || '-'));
    lines.push('TMT SK CPNS: ' + (d.f_sk_cpns_tmt || '-'));
    lines.push('Jabatan terakhir: ' + (d.f_jabatan_terakhir || '-'));
    lines.push('TMT jabatan terakhir: ' + (d.f_jabatan_tmt || '-'));
    lines.push('SK Jabatan: ' + (d.f_sk_jabatan_file || '-'));
    lines.push('');
    lines.push('== Catatan Rekam Jejak ==');
    lines.push('Tanda kehormatan sebelumnya: ' + (d.f_keppres_lama || '-'));
    lines.push('Hukuman disiplin: ' + (d.f_hukuman_disiplin || '-'));
    lines.push('CLTN: ' + (d.f_cltn || '-'));
    lines.push('');
    lines.push('Dibuat otomatis dari formulir pendataan pada ' + new Date().toLocaleString('id-ID'));
    return lines.join('\n');
  }
  return { build: build };
})();
