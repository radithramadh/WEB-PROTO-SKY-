import React, { useRef, useState } from 'react';
import { api } from '../../api/client';
import { Download, Maximize2 } from 'lucide-react';
import Modal from '../../components/Modal';

export function formatLetterDate(v) {
  if (!v) return '';
  try {
    const dt = new Date(v + 'T00:00:00');
    return isNaN(dt.getTime())
      ? String(v)
      : dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return String(v);
  }
}

export function DocFieldValue({ value, missingLabel, fallbackText = '' }) {
  const hasValue = value !== undefined && value !== null && String(value).trim() !== '';
  if (hasValue) {
    return <span className="sky-doc-val is-filled">{String(value)}</span>;
  }
  if (fallbackText) {
    return <span>{fallbackText}</span>;
  }
  return <span className="sky-doc-val is-missing">[{missingLabel}]</span>;
}

const todayLong = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

const KOP = (satker) => (
  <div className="lp-kop">
    <div className="k1">KEMENTERIAN AGRARIA DAN TATA RUANG/BADAN PERTANAHAN NASIONAL</div>
    <div className="k2">{satker ? satker.toUpperCase() : '[NAMA SATUAN KERJA PENGUSUL]'}</div>
  </div>
);

const LETTERS = [
  {
    id: 'drh',
    num: '01',
    roman: 'I',
    tabLabel: 'Lampiran I · DRH',
    shortTitle: 'Daftar Riwayat Hidup (DRH)',
    title: 'Lampiran I · Daftar Riwayat Hidup',
    desc: 'Data diri, pendidikan, dan riwayat jabatan.'
  },
  {
    id: 'usulan',
    num: '02',
    roman: 'II',
    tabLabel: 'Lampiran II · Usulan',
    shortTitle: 'Format Usulan & Rekapitulasi',
    title: 'Lampiran II · Usulan & Rekapitulasi',
    desc: 'Daftar pegawai yang diusulkan oleh unit kerja.'
  },
  {
    id: 'ba',
    num: '03',
    roman: 'III',
    tabLabel: 'Lampiran III · Berita Acara',
    shortTitle: 'Berita Acara Rapat Tim Peneliti',
    title: 'Lampiran III · Berita Acara Tim Peneliti',
    desc: 'Hasil rapat dan persetujuan Tim Peneliti kantor.'
  },
  {
    id: 'kedua',
    num: '04',
    roman: 'IV',
    tabLabel: 'Lampiran IV · Penerbitan Kedua',
    shortTitle: 'Permohonan Penerbitan Kedua',
    title: 'Lampiran IV · Permohonan Penerbitan Kedua',
    desc: 'Untuk piagam hilang; sertakan surat Kepolisian.'
  }
];

function getLetterCompletionStats(d, activeLetter) {
  const fieldSets = {
    drh: [
      d.f_nama, d.f_nip, d.f_tempat_lahir, d.f_tgllahir, d.f_jenis_kelamin,
      d.f_pendidikan, d.f_jurusan, d.f_pangkat, d.f_golongan_ruang, d.f_pangkat_tmt,
      d.f_jabatan_terakhir, d.f_jabatan_tmt, d.f_satker, d.f_sk_cpns_tmt,
      d.f_jenis, d.f_keppres_lama, d.f_hukuman_disiplin, d.f_cltn,
    ],
    usulan: [d.f_satker, d.f_nama, d.f_nip, d.f_jenis],
    ba: [d.f_satker, d.f_nama, d.f_nip, d.f_jenis],
    kedua: [d.f_nama, d.f_nip, d.f_satker, d.f_kepres_no, d.f_kepres_thn, d.f_kepres_jenis],
  };
  const values = fieldSets[activeLetter] || fieldSets.drh;
  const filledCount = values.filter((v) => v !== undefined && v !== null && String(v).trim() !== '').length;
  return { filledCount, totalCount: values.length };
}

function LetterDocumentContent({ d, activeLetter }) {
  return (
    <>
      {KOP(d.f_satker)}

      {/* Lampiran I: DRH */}
      {activeLetter === 'drh' && (
        <>
          <p className="lp-title">DAFTAR RIWAYAT HIDUP</p>
          <p className="lp-sub">Lampiran I · Usul Satyalancana Karya Satya Tahun 2026</p>
          <div className="sky-letter-table-scroll">
            <table>
              <tbody>
                <tr><td style={{ width: '38%' }}>Nama Lengkap</td><td><DocFieldValue value={d.f_nama} missingLabel="Nama lengkap" /></td></tr>
                <tr><td>NIP</td><td><DocFieldValue value={d.f_nip} missingLabel="NIP 18 digit" /></td></tr>
                <tr><td>NIP Lama</td><td><DocFieldValue value={d.f_nip_lama} fallbackText="Tidak ada" /></td></tr>
                <tr><td>Tempat, Tanggal Lahir</td><td><DocFieldValue value={d.f_tempat_lahir} missingLabel="Tempat lahir" />, <DocFieldValue value={formatLetterDate(d.f_tgllahir)} missingLabel="Tanggal lahir" /></td></tr>
                <tr><td>Jenis Kelamin</td><td><DocFieldValue value={d.f_jenis_kelamin} missingLabel="Jenis kelamin" /></td></tr>
                <tr><td>Pendidikan Terakhir</td><td><DocFieldValue value={d.f_pendidikan} missingLabel="Pendidikan terakhir" /></td></tr>
                <tr><td>Jurusan</td><td><DocFieldValue value={d.f_jurusan} missingLabel="Jurusan" /></td></tr>
                <tr><td>Pangkat</td><td><DocFieldValue value={d.f_pangkat} missingLabel="Pangkat" /></td></tr>
                <tr><td>Golongan / Ruang</td><td><DocFieldValue value={d.f_golongan_ruang} missingLabel="Golongan ruang" /></td></tr>
                <tr><td>TMT Pangkat / Golongan</td><td><DocFieldValue value={formatLetterDate(d.f_pangkat_tmt)} missingLabel="TMT pangkat" /></td></tr>
                <tr><td>Jabatan Terakhir</td><td><DocFieldValue value={d.f_jabatan_terakhir} missingLabel="Jabatan terakhir" /></td></tr>
                <tr><td>TMT Jabatan Terakhir</td><td><DocFieldValue value={formatLetterDate(d.f_jabatan_tmt)} missingLabel="TMT jabatan" /></td></tr>
                <tr><td>Unit Kerja / Satker</td><td><DocFieldValue value={d.f_satker} missingLabel="Unit kerja" /></td></tr>
                <tr><td>TMT SK CPNS</td><td><DocFieldValue value={formatLetterDate(d.f_sk_cpns_tmt)} missingLabel="TMT SK CPNS" /></td></tr>
                <tr><td>Jenis Usulan Satyalancana</td><td><DocFieldValue value={d.f_jenis ? `${d.f_jenis} Tahun` : ''} missingLabel="Jenis usulan" /></td></tr>
                <tr><td>Tanda Kehormatan Sebelumnya</td><td><DocFieldValue value={d.f_keppres_lama} missingLabel="Tanda kehormatan sebelumnya" /></td></tr>
                <tr><td>Hukuman Disiplin</td><td><DocFieldValue value={d.f_hukuman_disiplin} missingLabel="Riwayat hukuman disiplin" /></td></tr>
                <tr><td>Cuti di Luar Tanggungan Negara</td><td><DocFieldValue value={d.f_cltn} missingLabel="Riwayat CLTN" /></td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Demikian daftar riwayat hidup ini dibuat dengan sebenarnya untuk kelengkapan usul tanda kehormatan Satyalancana Karya Satya.
          </p>
          <div className="lp-sign">
            <div className="lp-sign-block">
              <DocFieldValue value={d.f_satker} fallbackText="Kepala Satuan Kerja" />,
              <div className="gap" />
              <strong><DocFieldValue value={d.f_nama} missingLabel="Nama lengkap" /></strong><br />
              NIP. <DocFieldValue value={d.f_nip} missingLabel="NIP" />
            </div>
          </div>
        </>
      )}

      {/* Lampiran II: Usulan & Rekap */}
      {activeLetter === 'usulan' && (
        <>
          <p className="lp-title">SURAT PENGANTAR USULAN &amp; REKAPITULASI</p>
          <p className="lp-sub">Lampiran II · Usul Satyalancana Karya Satya Tahun 2026</p>
          <p>
            Nomor&nbsp;&nbsp;: .....................<br />
            Perihal&nbsp;: Usul Pemberian Tanda Kehormatan Satyalancana Karya Satya
          </p>
          <p>
            Yth. Sekretaris Jenderal c.q. Kepala Biro Sumber Daya Manusia<br />
            Kementerian ATR/BPN, di Jakarta Selatan
          </p>
          <p>
            Bersama ini kami sampaikan usul pemberian tanda kehormatan Satyalancana Karya Satya bagi pegawai di lingkungan <DocFieldValue value={d.f_satker} missingLabel="Unit kerja" /> sebagai berikut:
          </p>
          <div className="sky-letter-table-scroll">
            <table>
              <thead>
                <tr><th>No.</th><th>Nama</th><th>NIP</th><th>Jenis Usulan</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td>1</td>
                  <td><DocFieldValue value={d.f_nama} missingLabel="Nama lengkap" /></td>
                  <td><DocFieldValue value={d.f_nip} missingLabel="NIP 18 digit" /></td>
                  <td><DocFieldValue value={d.f_jenis ? `${d.f_jenis} Tahun` : ''} missingLabel="Jenis usulan" /></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--sky-ink-muted)', fontFamily: 'var(--sky-font-sans)' }}>
            Baris tambahan diisi admin saat menggabungkan seluruh pengaju dari unit kerja yang sama.
          </p>
          <p>Demikian usulan ini kami sampaikan untuk dapat diproses lebih lanjut.</p>
          <div className="lp-sign">
            <div className="lp-sign-block">
              Jakarta, {todayLong}<br />
              Kepala <DocFieldValue value={d.f_satker} missingLabel="Unit kerja" />,
              <div className="gap" />
              <strong>(.....................)</strong>
            </div>
          </div>
        </>
      )}

      {/* Lampiran III: Berita Acara */}
      {activeLetter === 'ba' && (
        <>
          <p className="lp-title">BERITA ACARA HASIL RAPAT TIM PENELITI</p>
          <p className="lp-sub">Lampiran III · Usul Satyalancana Karya Satya Tahun 2026</p>
          <p>
            Pada hari ini, {todayLong}, Tim Peneliti <DocFieldValue value={d.f_satker} missingLabel="Unit kerja" /> telah mengadakan rapat penelitian berkas usul tanda kehormatan Satyalancana Karya Satya, dan menyatakan bahwa nama berikut telah memenuhi syarat untuk diusulkan:
          </p>
          <div className="sky-letter-table-scroll">
            <table>
              <tbody>
                <tr><td style={{ width: '38%' }}>Nama</td><td><DocFieldValue value={d.f_nama} missingLabel="Nama lengkap" /></td></tr>
                <tr><td>NIP</td><td><DocFieldValue value={d.f_nip} missingLabel="NIP 18 digit" /></td></tr>
                <tr><td>Jenis Usulan</td><td><DocFieldValue value={d.f_jenis ? `${d.f_jenis} Tahun` : ''} missingLabel="Jenis usulan" /></td></tr>
                <tr><td>Hasil Penelitian</td><td>Memenuhi syarat masa kerja dan syarat presensi</td></tr>
              </tbody>
            </table>
          </div>
          <p>Demikian berita acara ini dibuat untuk digunakan sebagaimana mestinya.</p>
          <div className="lp-sign">
            <div className="lp-sign-block">
              Ketua Tim Peneliti,
              <div className="gap" />
              <strong>(.....................)</strong>
            </div>
          </div>
        </>
      )}

      {/* Lampiran IV: Permohonan Kedua */}
      {activeLetter === 'kedua' && (
        <>
          <p className="lp-title">PERMOHONAN PENERBITAN KEDUA</p>
          <p className="lp-sub">Lampiran IV · Piagam Satyalancana Karya Satya Hilang</p>
          <p>
            Yth. Sekretaris Jenderal c.q. Kepala Biro Sumber Daya Manusia<br />
            Kementerian ATR/BPN, di Jakarta Selatan
          </p>
          <p>
            Sehubungan dengan hilangnya piagam Satyalancana Karya Satya atas nama pegawai berikut, dengan ini kami mengajukan permohonan penerbitan kedua:
          </p>
          <div className="sky-letter-table-scroll">
            <table>
              <tbody>
                <tr><td style={{ width: '38%' }}>Nama</td><td><DocFieldValue value={d.f_nama} missingLabel="Nama lengkap" /></td></tr>
                <tr><td>NIP</td><td><DocFieldValue value={d.f_nip} missingLabel="NIP 18 digit" /></td></tr>
                <tr><td>Nomor Keppres Sebelumnya</td><td><DocFieldValue value={d.f_kepres_no} missingLabel="Nomor Keppres" /></td></tr>
                <tr><td>Tahun Penerbitan</td><td><DocFieldValue value={d.f_kepres_thn} missingLabel="Tahun Keppres" /></td></tr>
                <tr><td>Kategori Sebelumnya</td><td><DocFieldValue value={d.f_kepres_jenis ? `${d.f_kepres_jenis} Tahun` : ''} missingLabel="Kategori" /></td></tr>
              </tbody>
            </table>
          </div>
          {d.f_kepres_hilang === 'ya' ? (
            <p>Sebagai kelengkapan, terlampir surat keterangan kehilangan resmi dari Kepolisian.</p>
          ) : (
            <div className="letter-note" style={{ margin: '14px 0' }}>
              Status piagam hilang pada formulir tercatat <strong>Tidak</strong>. Lampiran ini hanya relevan jika piagam sebelumnya dinyatakan hilang.
            </div>
          )}
          <p>Demikian permohonan ini kami sampaikan, atas perhatiannya kami ucapkan terima kasih.</p>
          <div className="lp-sign">
            <div className="lp-sign-block">
              Jakarta, {todayLong}<br />
              Kepala <DocFieldValue value={d.f_satker} missingLabel="Unit kerja" />,
              <div className="gap" />
              <strong>(.....................)</strong>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export default function SuratSection({ formData }) {
  const [activeLetter, setActiveLetter] = useState('drh');
  const [hasSwitchedTab, setHasSwitchedTab] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const tabRefs = useRef([]);

  const d = formData || {};
  const activeMeta = LETTERS.find((item) => item.id === activeLetter) || LETTERS[0];
  const { filledCount, totalCount } = getLetterCompletionStats(d, activeLetter);
  const isComplete = filledCount === totalCount;

  const handleSelectLetter = (id) => {
    if (id !== activeLetter) {
      setHasSwitchedTab(true);
      setActiveLetter(id);
    }
  };

  const handleLetterKeyDown = (event, currentIndex) => {
    const nextIndex = (event.key === 'ArrowRight' || event.key === 'ArrowDown')
      ? (currentIndex + 1) % LETTERS.length
      : (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
        ? (currentIndex - 1 + LETTERS.length) % LETTERS.length
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? LETTERS.length - 1
            : -1;
    if (nextIndex < 0) return;
    event.preventDefault();
    handleSelectLetter(LETTERS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleDownloadPdf = () => {
    const nip = d.f_nip || 'draft';
    const satker = d.f_satker ? d.f_satker.toUpperCase() : '[NAMA SATUAN KERJA PENGUSUL]';

    function fmtVal(v) {
      return !v || String(v).trim() === '' ? '.....................' : String(v);
    }
    function fmtDatePdf(v) {
      if (!v) return '.....................';
      try {
        return new Date(v + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      } catch { return v; }
    }

    const rows = [
      ['Nama Lengkap', fmtVal(d.f_nama)],
      ['NIP', fmtVal(d.f_nip)],
      ['NIP Lama', fmtVal(d.f_nip_lama) === '.....................' ? 'Tidak ada' : fmtVal(d.f_nip_lama)],
      ['Tempat, Tanggal Lahir', `${fmtVal(d.f_tempat_lahir)}, ${fmtDatePdf(d.f_tgllahir)}`],
      ['Jenis Kelamin', fmtVal(d.f_jenis_kelamin)],
      ['Pendidikan Terakhir', fmtVal(d.f_pendidikan)],
      ['Jurusan', fmtVal(d.f_jurusan)],
      ['Pangkat', fmtVal(d.f_pangkat)],
      ['Golongan / Ruang', fmtVal(d.f_golongan_ruang)],
      ['TMT Pangkat / Golongan', fmtDatePdf(d.f_pangkat_tmt)],
      ['Jabatan Terakhir', fmtVal(d.f_jabatan_terakhir)],
      ['TMT Jabatan Terakhir', fmtDatePdf(d.f_jabatan_tmt)],
      ['Unit Kerja / Satker', fmtVal(d.f_satker)],
      ['TMT SK CPNS', fmtDatePdf(d.f_sk_cpns_tmt)],
      ['Jenis Usulan Satyalancana', d.f_jenis ? `${d.f_jenis} Tahun` : '.....................'],
      ['Tanda Kehormatan Sebelumnya', fmtVal(d.f_keppres_lama)],
      ['Hukuman Disiplin', fmtVal(d.f_hukuman_disiplin)],
      ['Cuti di Luar Tanggungan Negara', fmtVal(d.f_cltn)],
    ];

    const tableRows = rows.map(([label, value]) => `
      <tr>
        <td style="width:38%;padding:6px 9px;border:1px solid #B9C0CE;font-weight:500;">${label}</td>
        <td style="padding:6px 9px;border:1px solid #B9C0CE;">${value}</td>
      </tr>`).join('');

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Lampiran I — DRH — ${nip}</title>
  <style>
    @page { size: A4; margin: 2cm 2.5cm; }
    body { font-family: Georgia, 'Times New Roman', serif; font-size: 12.5px; line-height: 1.7; color: #1B2430; margin: 0; }
    .kop { text-align: center; border-bottom: 2.5px solid #1B2430; padding-bottom: 12px; margin-bottom: 20px; }
    .kop .k1 { font-weight: 700; font-size: 13px; letter-spacing: 0.5px; }
    .kop .k2 { font-size: 11.5px; color: #3A4560; margin-top: 2px; }
    .title { text-align: center; font-weight: 700; text-decoration: underline; font-size: 13.5px; margin: 0 0 2px; }
    .sub { text-align: center; font-size: 11px; color: #5A6478; margin: 0 0 18px; font-family: sans-serif; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12.5px; }
    .closing { margin-top: 14px; font-size: 12.5px; }
    .sign { margin-top: 36px; display: flex; justify-content: flex-end; }
    .sign-block { text-align: center; font-size: 12.5px; }
    .gap { height: 56px; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="kop">
    <div class="k1">KEMENTERIAN AGRARIA DAN TATA RUANG/BADAN PERTANAHAN NASIONAL</div>
    <div class="k2">${satker}</div>
  </div>
  <p class="title">DAFTAR RIWAYAT HIDUP</p>
  <p class="sub">Lampiran I — Usul Satyalancana Karya Satya Tahun 2026</p>
  <table>
    <tbody>${tableRows}</tbody>
  </table>
  <p class="closing">Demikian daftar riwayat hidup ini dibuat dengan sebenarnya untuk kelengkapan usul tanda kehormatan Satyalancana Karya Satya.</p>
  <div class="sign">
    <div class="sign-block">
      ${fmtVal(d.f_satker || 'Kepala Satuan Kerja')},
      <div class="gap"></div>
      <strong>${fmtVal(d.f_nama)}</strong><br/>
      NIP. ${fmtVal(d.f_nip)}
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };<\/script>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (!win) {
      const a = document.createElement('a');
      a.href = url;
      a.download = `lampiran-drh-${nip}.html`;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const handleDownloadHtml = (kind) => {
    const filename = `lampiran-${kind}-${d.f_nip || 'draft'}.html`;
    const paperEl = document.getElementById('letterPaperContent');
    const innerHtml = paperEl ? paperEl.innerHTML : '';
    const fullHtml = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Pratinjau Surat Satyalancana</title>
      <style>body{font-family:Georgia,serif; font-size:13.5px; line-height:1.75; color:#1B2430; max-width:680px; margin:40px auto; padding:0 20px;}
      .lp-kop{text-align:center; border-bottom:2px solid #1B2430; padding-bottom:12px; margin-bottom:20px;} .k1{font-weight:700;} .k2{font-size:12px; color:#5A6478; font-family:sans-serif;}
      .lp-title{text-align:center; font-weight:700; text-decoration:underline; margin:0 0 4px;} .lp-sub{text-align:center; font-size:12px; margin:0 0 20px; color:#5A6478; font-family:sans-serif;}
      table{width:100%; border-collapse:collapse; margin:14px 0; font-size:12.8px;} td,th{border:1px solid #B9C0CE; padding:6px 9px; text-align:left;} th{background:#F1EFE9; font-family:sans-serif;}
      .lp-sign{margin-top:36px; display:flex; justify-content:flex-end;} .lp-sign-block{text-align:center; font-size:13px;} .gap{height:56px;}</style></head><body>${innerHtml}</body></html>`;

    api.saveTextFile(filename, fullHtml, 'text/html;charset=utf-8');
  };

  const renderExportButton = () => (
    activeLetter === 'drh' ? (
      <button
        type="button"
        className="sky-btn-pill sky-btn-navy sky-btn-press"
        onClick={handleDownloadPdf}
      >
        <Download size={16} aria-hidden="true" />
        <span>Cetak / simpan PDF Lampiran I</span>
      </button>
    ) : (
      <button
        type="button"
        className="sky-btn-pill sky-btn-navy sky-btn-press"
        onClick={() => handleDownloadHtml(activeLetter)}
      >
        <Download size={16} aria-hidden="true" />
        <span>Unduh versi cetak (.html)</span>
      </button>
    )
  );

  return (
    <section
      id="surat"
      aria-labelledby="surat-section-heading"
      className="sky-surat-section"
    >
      <span id="dokumen" className="form-anchor" aria-hidden="true" />
      <span id="pratinjau" className="form-anchor" aria-hidden="true" />

      <div className="sky-container">
        <div className="sky-surat-head">
          <div>
            <h2 id="surat-section-heading" className="sky-surat-title">
              Panduan kelengkapan dokumen &amp; pratinjau surat
            </h2>
            <p className="sky-surat-lead">
              Seluruh data pegawai diisi melalui satu formulir. Pilih salah satu lampiran di sebelah kiri untuk melihat ketentuannya sekaligus mempratinjau dokumen siap cetak.
            </p>
          </div>
        </div>

        <div className="sky-surat-merged-grid">
          <div
            role="tablist"
            aria-label="Pilihan dokumen lampiran"
            className="sky-a4-compact-rail"
          >
            {LETTERS.map((letter, index) => {
              const selected = activeLetter === letter.id;
              return (
                <button
                  key={letter.id}
                  ref={(el) => { tabRefs.current[index] = el; }}
                  type="button"
                  id={`letter-tab-${letter.id}`}
                  role="tab"
                  aria-selected={selected}
                  aria-controls="letterPreviewPanel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => handleSelectLetter(letter.id)}
                  onKeyDown={(event) => handleLetterKeyDown(event, index)}
                  className="sky-a4-compact-tab sky-btn-press"
                >
                  <div className="sky-a4-compact-row1">
                    <span className="sky-a4-compact-title-wrap">
                      <span className="sky-a4-compact-num">{letter.num}</span>
                      <span className="sky-a4-compact-title">{letter.shortTitle}</span>
                    </span>
                    <span className="sky-a4-compact-pill">{letter.roman}</span>
                  </div>
                  <p className="sky-a4-compact-desc">{letter.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="sky-a4-workbench-card">
            <div className="sky-a4-pane-top">
              <div className="sky-a4-pane-meta">
                <h3 className="sky-a4-pane-sub">{activeMeta.title}</h3>
                <span className={`sky-a4-fill-count sky-num-tabular${isComplete ? ' is-complete' : ''}`}>
                  {filledCount}/{totalCount} data terisi
                </span>
                <span className="sky-a4-sync-badge">
                  <span className="sky-a4-sync-dot" aria-hidden="true" />
                  <span>Sinkron langsung</span>
                </span>
              </div>

              <div className="sky-a4-pane-top-actions">
                <button
                  type="button"
                  className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
                  onClick={() => setModalOpen(true)}
                >
                  <Maximize2 size={16} aria-hidden="true" />
                  <span>Pratinjau penuh</span>
                </button>
                {renderExportButton()}
              </div>
            </div>

            <div
              key={activeLetter}
              role="tabpanel"
              id="letterPreviewPanel"
              aria-labelledby={`letter-tab-${activeLetter}`}
              className={`sky-a4-stage-inner${hasSwitchedTab ? ' sky-panel-settle' : ''}`}
            >
              <p className="sky-a4-draft-note">
                Draf pratinjau otomatis ({activeMeta.title}), belum ditandatangani. Periksa kembali sebelum dicetak.
              </p>

              <div className="letter-paper sky-letter-sheet" id="letterPaperContent">
                <LetterDocumentContent d={d} activeLetter={activeLetter} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${activeMeta.title} · Pratinjau penuh`}
        subtitle="Draf pratinjau dokumen resmi siap cetak. Periksa kembali sebelum mengunduh."
        className="sky-dialog-overlay"
        boxClassName="sky-dialog-box sky-dialog-box--wide"
      >
        <div className="sky-dialog-body">
          <div className="letter-paper sky-letter-sheet">
            <LetterDocumentContent d={d} activeLetter={activeLetter} />
          </div>
        </div>
        <div className="sky-dialog-footer">
          <button
            type="button"
            className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
            onClick={() => setModalOpen(false)}
          >
            Tutup
          </button>
          {renderExportButton()}
        </div>
      </Modal>
    </section>
  );
}
