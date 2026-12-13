import React from 'react';
import { ExternalLink } from 'lucide-react';

export default function PortalLinks() {
  return (
    <section id="portal">
      <div className="container">
        <div className="section-head">
          <h2>Portal integrasi sistem</h2>
          <p>
            Unggah dokumen dan perbarui data melalui portal berikut.
          </p>
        </div>
        <div className="portal-grid">
          <div className="portal-card">
            <h3>Modul Tata Naskah Kepegawaian (Dossier)</h3>
            <p>Unggah berkas pegawai ke Dossier SIMPEG.</p>
            <a
              className="btn btn-gold"
              href="https://simpeg.atrbpn.go.id/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Buka SIMPEG</span>
              <ExternalLink size={15} />
            </a>
          </div>
          <div className="portal-card">
            <h3>Menu Layanan Peremajaan</h3>
            <p>Perbarui data pegawai di SIASN sebelum usulan diteruskan.</p>
            <a
              className="btn btn-outline"
              href="https://siasn-instansi.bkn.go.id/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Buka SIASN</span>
              <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
