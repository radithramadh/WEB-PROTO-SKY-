import React from 'react';

const DOCS = [
  {
    title: 'Daftar Riwayat Hidup (DRH)',
    desc: 'Data diri, pendidikan, dan riwayat jabatan.'
  },
  {
    title: 'Format Usulan & Rekapitulasi',
    desc: 'Daftar pegawai yang diusulkan oleh unit kerja.'
  },
  {
    title: 'Berita Acara Rapat Tim Peneliti',
    desc: 'Hasil rapat dan persetujuan Tim Peneliti kantor.'
  },
  {
    title: 'Permohonan Penerbitan Kedua',
    desc: 'Untuk piagam hilang; lampirkan surat kehilangan dari Kepolisian.'
  }
];

export default function DokumenGuide() {
  return (
    <section className="alt" id="dokumen">
      <div className="container">
        <div className="section-head">
          <h2>Panduan kelengkapan dokumen</h2>
          <p>
            Siapkan dokumen berikut. Seluruh data pegawai diisi melalui satu formulir.
          </p>
        </div>
        <div className="doc-grid">
          {DOCS.map((doc) => (
            <div className="doc-card" key={doc.title}>
              <h3>{doc.title}</h3>
              <p>{doc.desc}</p>
            </div>
          ))}
        </div>
        <div className="doc-actions">
          <a href="#pengajuan" className="btn btn-gold">Mulai isi formulir</a>
        </div>
      </div>
    </section>
  );
}
