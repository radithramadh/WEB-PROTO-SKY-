import React, { useEffect } from 'react';
import { gsap } from 'gsap';

export default function HeroHeader() {
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const tl = gsap.timeline();
    tl.from('.hero-gradient', { opacity: 0, duration: 1 })
      .from('.hero-globes', { opacity: 0, y: 30, duration: 1 }, 0.2)
      .from('.hero-content', { opacity: 0, y: 20, duration: 0.8 }, 0.3);
  }, []);

  return (
    <header className="hero-wizard">
      <div className="hero-gradient" aria-hidden="true">
        <div className="hero-gradient-fill" />
      </div>

      <div className="hero-globes" aria-hidden="true">
        <div className="globe globe-1" />
        <div className="globe globe-2" />
        <div className="globe globe-3" />
        <div className="globe globe-4" />
      </div>

      <div className="hero-content">
        <div className="hero-logo" aria-hidden="true">
          <div className="gold-ring">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="45" stroke="var(--clr-gold)" strokeWidth="8" fill="none" />
            </svg>
          </div>
        </div>

        <div className="hero-text">
          <h1 className="hero-title">
            Portal Usul Satyalancana Karya Satya
          </h1>
          <p className="hero-subtitle">
            10, 20, dan 30 Tahun — Kementerian Agraria dan Tata Ruang / Badan Pertanahan Nasional
          </p>
        </div>
      </div>
    </header>
  );
}
