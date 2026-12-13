import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';

const DEFAULT_DEADLINE = new Date('2026-01-05T23:59:59+07:00');

function formatDate(dateObj) {
  try {
    return dateObj.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta'
    });
  } catch {
    return dateObj.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  }
}

export default function HeroCountdown() {
  const [targetDate, setTargetDate] = useState(DEFAULT_DEADLINE);
  const [timeLeft, setTimeLeft] = useState({ d: 0, h: 0, m: 0, s: 0, expired: false });

  useEffect(() => {
    api.getDeadline()
      .then((res) => {
        if (res && res.deadline) {
          const fetched = new Date(res.deadline);
          if (!isNaN(fetched.getTime())) {
            setTargetDate(fetched);
          }
        }
      })
      .catch(() => {
        // Fallback to default deadline
      });
  }, []);

  useEffect(() => {
    function calculate() {
      const diff = targetDate.getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0, expired: true });
        return;
      }
      setTimeLeft({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
        expired: false
      });
    }

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return (
    <section className="hero" id="hero">
      <div className="container hero-grid">
        <div>
          <p className="eyebrow-plain">Usul Tanda Kehormatan · Tahun 2026</p>
          <h1>Satyalancana Karya Satya</h1>
          <p className="lead">
            Tanda kehormatan bagi PNS ATR/BPN dengan masa pengabdian berkelanjutan 10, 20, atau 30 tahun. Siapkan data usulan dan dokumen di sini.
          </p>
          <div className="hero-ctas">
            <a href="#pengajuan" className="btn btn-gold">
              Mulai formulir pendataan
            </a>
            <a href="#syarat" className="btn btn-outline">
              Lihat syarat masa kerja
            </a>
          </div>
        </div>

        <div className="countdown-card">
          <p className="cd-label">Batas akhir pengiriman berkas fisik &amp; digital</p>
          <p className="cd-date">{formatDate(targetDate)}</p>
          {timeLeft.expired ? (
            <div className="cd-done">Batas waktu pengiriman telah berakhir.</div>
          ) : (
            <div className="cd-row">
              <div className="cd-unit">
                <div className="cd-num">{timeLeft.d}</div>
                <div className="cd-unit-label">Hari</div>
              </div>
              <div className="cd-unit">
                <div className="cd-num">{String(timeLeft.h).padStart(2, '0')}</div>
                <div className="cd-unit-label">Jam</div>
              </div>
              <div className="cd-unit">
                <div className="cd-num">{String(timeLeft.m).padStart(2, '0')}</div>
                <div className="cd-unit-label">Menit</div>
              </div>
              <div className="cd-unit">
                <div className="cd-num">{String(timeLeft.s).padStart(2, '0')}</div>
                <div className="cd-unit-label">Detik</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
