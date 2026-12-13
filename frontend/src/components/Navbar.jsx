import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowLeftRight, Menu, X } from 'lucide-react';

export default function Navbar({ onSwitchRole }) {
  const { logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const menuToggleRef = useRef(null);

  useEffect(() => {
    const sectionIds = ['hero', 'syarat', 'pengajuan', 'surat', 'portal', 'kontak'];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    if (!sections.length || !('IntersectionObserver' in window)) return undefined;

    const header = document.querySelector('header.site');
    const observer = new IntersectionObserver((entries) => {
      const visibleSections = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visibleSections[0]) setActiveSection(visibleSections[0].target.id);
    }, {
      rootMargin: `-${header?.getBoundingClientRect().height || 56}px 0px -55% 0px`,
      threshold: [0, 0.15, 0.35, 0.6]
    });

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuToggleRef.current?.focus();
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const handleLogout = async () => {
    await logout();
    if (onSwitchRole) onSwitchRole();
  };

  return (
    <header className="site">
      <div className="site-inner">
        <a href="#hero" className="brand" aria-current={activeSection === 'hero' ? 'location' : undefined}>
          <div className="brand-mark">ATR</div>
          <div className="brand-text">
            <div className="k1">Kementerian ATR/BPN</div>
          </div>
        </a>

        <nav className="top" aria-label="Navigasi utama">
          <a href="#syarat" aria-current={activeSection === 'syarat' ? 'location' : undefined}>Syarat</a>
          <a href="#pengajuan" aria-current={activeSection === 'pengajuan' ? 'location' : undefined}>Formulir</a>
          <a href="#surat" aria-current={activeSection === 'surat' ? 'location' : undefined}>Dokumen &amp; surat</a>
          <a href="#portal" aria-current={activeSection === 'portal' ? 'location' : undefined}>Portal integrasi</a>
          <a href="#kontak" aria-current={activeSection === 'kontak' ? 'location' : undefined}>Pengiriman</a>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="switch-role"
            onClick={handleLogout}
            title="Ganti peran atau keluar"
          >
            <ArrowLeftRight size={14} aria-hidden="true" />
            <span>Ganti peran</span>
          </button>
          <a href="#pengajuan" className="header-form-cta" onClick={() => setMenuOpen(false)}>Isi formulir</a>
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            ref={menuToggleRef}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
      <nav
        className={`mobile-menu${menuOpen ? ' open' : ''}`}
        id="mobile-navigation"
        aria-label="Navigasi utama"
        aria-hidden={!menuOpen}
      >
        <a href="#syarat" aria-current={activeSection === 'syarat' ? 'location' : undefined} onClick={() => setMenuOpen(false)}>Syarat</a>
        <a href="#pengajuan" aria-current={activeSection === 'pengajuan' ? 'location' : undefined} onClick={() => setMenuOpen(false)}>Formulir</a>
        <a href="#surat" aria-current={activeSection === 'surat' ? 'location' : undefined} onClick={() => setMenuOpen(false)}>Dokumen &amp; surat</a>
        <a href="#portal" aria-current={activeSection === 'portal' ? 'location' : undefined} onClick={() => setMenuOpen(false)}>Portal integrasi</a>
        <a href="#kontak" aria-current={activeSection === 'kontak' ? 'location' : undefined} onClick={() => setMenuOpen(false)}>Pengiriman</a>
        <button type="button" className="mobile-switch-role" onClick={handleLogout}>
          <ArrowLeftRight size={16} />
          <span>Ganti peran</span>
        </button>
      </nav>
    </header>
  );
}
