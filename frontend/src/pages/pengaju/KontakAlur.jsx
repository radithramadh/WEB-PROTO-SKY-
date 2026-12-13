import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, FolderTree, MapPin } from 'lucide-react';

const VERIFICATION_STAGES = [
  {
    step: '01',
    unit: 'Kantor Pertanahan / Satker',
    detail: 'Verifikasi kelengkapan SK CPNS, SK Pangkat, SK Jabatan, dan Surat Bebas Hukuman Disiplin tingkat satuan kerja.',
  },
  {
    step: '02',
    unit: 'Kantor Wilayah BPN Provinsi',
    detail: 'Rekapitulasi usulan per jenjang (X, XX, XXX), penyusunan Berita Acara Penelitian, dan penerbitan Surat Pengantar.',
  },
  {
    step: '03',
    unit: 'Biro SDM Kementerian ATR/BPN',
    detail: 'Validasi final, pencocokan SIASN & Sekretariat Militer Presiden, serta penerusan usulan penetapan Keppres.',
  },
];

function sanitizeSegment(value, fallback) {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

function buildFolderSlug(formData = {}) {
  const satker = sanitizeSegment(formData.f_satker, 'Satker_Pengusul');
  const jenis = sanitizeSegment(formData.f_jenis || '10', '10');
  const nip = sanitizeSegment(formData.f_nip, 'NIP_Pegawai');
  const nama = sanitizeSegment(formData.f_nama, 'Nama_Pegawai');
  return `${satker}/Satyalancana_${jenis}_Tahun/${nip}_${nama}`;
}

export default function KontakAlur({ formData = {} }) {
  const folderName = buildFolderSlug(formData);
  const includeKeppres = formData.f_kepres_hilang === 'ya' || formData.f_keppres_lama === 'pernah';
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyFolder = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(folderName);
      } else {
        const ta = document.createElement('textarea');
        ta.value = folderName;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors gracefully
    }
  };

  return (
    <section
      id="kontak"
      aria-labelledby="pengiriman-title"
      className="sky-pengiriman-section sky-surface-dark"
    >
      <span id="pengiriman" className="form-anchor" aria-hidden="true" />
      <div className="sky-container">
        <div className="sky-pengiriman-head">
          <h2 id="pengiriman-title" className="sky-pengiriman-title">
            Struktur arsip dan jalur verifikasi berjenjang
          </h2>
          <p className="sky-pengiriman-lead">
            Setelah mengirim usulan melalui portal ini, simpan salinan arsip sesuai struktur folder berikut untuk pengiriman berkas fisik maupun kolektif ke Kantor Wilayah dan Biro SDM.
          </p>
        </div>

        <div className="sky-dark-grid">
          <div className="sky-dark-card">
            <div className="sky-dark-card-head">
              <div className="sky-dark-card-kicker">
                <FolderTree size={16} aria-hidden="true" />
                <span>Penamaan folder arsip digital</span>
              </div>

              <button
                type="button"
                onClick={handleCopyFolder}
                className="sky-copy-btn sky-btn-press"
              >
                <span className="sky-icon-swap-wrap" aria-hidden="true">
                  <span className="sky-icon-swap-item" data-active={!copied}>
                    <Copy size={14} />
                  </span>
                  <span className="sky-icon-swap-item" data-active={copied}>
                    <Check size={14} color="var(--sky-gold)" />
                  </span>
                </span>
                <span>{copied ? 'Tersalin' : 'Salin nama folder'}</span>
              </button>
              <span role="status" aria-live="polite" className="sky-sr-only">
                {copied ? 'Nama folder disalin' : ''}
              </span>
            </div>

            <pre className="sky-folder-pre" aria-label="Contoh struktur folder arsip digital">
{`${folderName}/
├── 01_Lampiran_I_DRH.pdf
├── 02_Ijazah_Terakhir.pdf
├── 03_SK_CPNS.pdf
├── 04_SK_Pangkat_Terakhir.pdf
├── 05_SK_Jabatan_Terakhir.pdf${
  includeKeppres ? '\n└── 06_Salinan_Keppres_Legalisasi.pdf' : ''
}`}
            </pre>
          </div>

          <div className="sky-dark-card">
            <div className="sky-dark-card-kicker">
              <MapPin size={16} aria-hidden="true" />
              <span>Alamat tujuan pengiriman resmi</span>
            </div>

            <dl className="sky-address-list">
              <div className="sky-address-item">
                <dt className="sky-address-dt">
                  Pengiriman fisik (surat pengantar &amp; DRH bertanda tangan)
                </dt>
                <dd className="sky-address-dd">
                  Sekretaris Jenderal c.q. Kepala Biro Sumber Daya Manusia, Kementerian ATR/BPN — Jl. Sisingamangaraja No. 2, Kebayoran Baru, Jakarta Selatan 12110.
                </dd>
              </div>
              <div className="sky-address-item">
                <dt className="sky-address-dt">
                  Salinan digital &amp; koordinasi surat
                </dt>
                <dd className="sky-address-dd">
                  Dikirim langsung melalui tombol <strong>Kirim usulan</strong> pada portal ini dan arsip kolektif dapat diteruskan ke <strong>kinerja.atrbpn@gmail.com</strong> sesuai struktur folder.
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="sky-route-wrap">
          <h3 className="sky-route-title">Alur verifikasi 3 tahap</h3>

          <ol className="sky-route-list">
            <div aria-hidden="true" className="sky-route-line-desktop" />
            <div aria-hidden="true" className="sky-route-line-mobile" />
            {VERIFICATION_STAGES.map((stage) => (
              <li key={stage.step} className="sky-route-item">
                <span aria-hidden="true" className="sky-route-node">
                  {stage.step}
                </span>
                <div className="sky-route-unit">{stage.unit}</div>
                <p className="sky-route-detail">{stage.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
