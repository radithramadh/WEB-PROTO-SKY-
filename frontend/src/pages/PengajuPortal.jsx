import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, FileText, Inbox, XCircle } from 'lucide-react';
import AnimatedSection from '../components/AnimatedSection';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroCountdown from './pengaju/HeroCountdown';
import SyaratSection from './pengaju/SyaratSection';
import FormWizard from '../components/FormWizard';
import SuratSection from './pengaju/SuratSection';
import PortalLinks from './pengaju/PortalLinks';
import KontakAlur from './pengaju/KontakAlur';
import { api, getJenisUsulan } from '../api/client';
import { scrollToSection } from '../utils/scrollToSection';

const REVIEW_STATUS_LABELS = { terkirim: 'Terkirim', pending: 'Pending', ditolak: 'Ditolak' };
const FOLIO_VIEWS = ['formulir', 'status'];

function normalizeReviewStatus(status) {
  return REVIEW_STATUS_LABELS[status] ? status : 'terkirim';
}

function getFolioStatusSummary(submissions) {
  if (!submissions.length) return null;
  let rejectedCount = 0;
  let pendingCount = 0;

  for (const item of submissions) {
    const status = normalizeReviewStatus(item.review_status);
    if (status === 'ditolak') rejectedCount += 1;
    else if (status === 'pending') pendingCount += 1;
  }

  if (rejectedCount > 0) {
    return {
      dotTone: 'ditolak',
      pillTone: 'ditolak',
      label: `${rejectedCount} perlu perbaikan · Lihat status`,
    };
  }
  if (pendingCount > 0) {
    return {
      dotTone: 'pending',
      pillTone: 'pending',
      label: `${pendingCount} menunggu verifikasi · Lihat status`,
    };
  }
  return {
    dotTone: null,
    pillTone: 'terkirim',
    label: `${submissions.length} surat terkirim · Lihat status`,
  };
}

export default function PengajuPortal({ onSwitchRole }) {
  const [formData, setFormData] = useState({});
  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(true);
  const [submissionsError, setSubmissionsError] = useState('');
  const [submissionsRefreshKey, setSubmissionsRefreshKey] = useState(0);
  const [activeFolioView, setActiveFolioView] = useState('formulir');
  const [hasSwitchedFolioView, setHasSwitchedFolioView] = useState(false);
  const folioTabRefs = useRef({});

  useEffect(() => {
    const root = document.documentElement;
    const header = document.querySelector('header.site');
    const syncHeaderHeight = () => {
      if (header) root.style.setProperty('--portal-header-height', `${header.getBoundingClientRect().height}px`);
    };
    syncHeaderHeight();
    const observer = header ? new ResizeObserver(syncHeaderHeight) : null;
    if (observer) observer.observe(header);

    return () => {
      observer?.disconnect();
      root.style.removeProperty('--portal-header-height');
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      api.getMySubmissions()
        .then((rows) => {
          if (!mounted) return;
          if (Array.isArray(rows)) setSubmissions(rows);
          setSubmissionsError('');
        })
        .catch(() => {
          if (mounted) setSubmissionsError('Status surat belum dapat dimuat. Periksa koneksi, lalu coba lagi.');
        })
        .finally(() => { if (mounted) setSubmissionsLoading(false); });
    };
    refresh();
    const interval = setInterval(refresh, 15000);
    window.addEventListener('submission:updated', refresh);
    return () => {
      mounted = false;
      clearInterval(interval);
      window.removeEventListener('submission:updated', refresh);
    };
  }, [submissionsRefreshKey]);

  useEffect(() => {
    if (activeFolioView === 'formulir' && hasSwitchedFolioView) {
      const frame = requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [activeFolioView, hasSwitchedFolioView]);

  useEffect(() => {
    const handleHashNavigation = (event) => {
      const link = event.target.closest?.('a[href="#pengajuan"]');
      if (!link) return;
      setHasSwitchedFolioView(true);
      setActiveFolioView('formulir');
    };
    document.addEventListener('click', handleHashNavigation);
    return () => document.removeEventListener('click', handleHashNavigation);
  }, []);

  const selectFolioView = (nextView, shouldFocus = false) => {
    if (nextView === activeFolioView && !shouldFocus) return;
    setHasSwitchedFolioView(true);
    setActiveFolioView(nextView);
    if (shouldFocus) {
      requestAnimationFrame(() => folioTabRefs.current[nextView]?.focus());
    }
  };

  const handleFolioTabKeyDown = (event) => {
    const idx = FOLIO_VIEWS.indexOf(activeFolioView);
    if (idx === -1) return;

    let nextView = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextView = FOLIO_VIEWS[(idx + 1) % FOLIO_VIEWS.length];
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextView = FOLIO_VIEWS[(idx - 1 + FOLIO_VIEWS.length) % FOLIO_VIEWS.length];
    } else if (event.key === 'Home') {
      nextView = FOLIO_VIEWS[0];
    } else if (event.key === 'End') {
      nextView = FOLIO_VIEWS[FOLIO_VIEWS.length - 1];
    }

    if (nextView) {
      event.preventDefault();
      selectFolioView(nextView, true);
    }
  };

  const handleApplyEligibility = ({ f_jenis, f_sk_cpns_tmt }) => {
    const updated = { ...formData, f_jenis, f_sk_cpns_tmt };
    setFormData((prev) => ({ ...prev, f_jenis, f_sk_cpns_tmt }));
    try {
      localStorage.setItem('satyalancana-2026-form', JSON.stringify(updated));
    } catch {}
    api.saveMySubmission(updated, 'draft').catch(() => {});
    setActiveFolioView('formulir');
    scrollToSection('formulir');
  };

  const handleRetrySubmissions = () => {
    setSubmissionsLoading(true);
    setSubmissionsRefreshKey((key) => key + 1);
  };

  const statusSummary = getFolioStatusSummary(submissions);

  return (
    <div className="pengaju-page">
      <a className="skip-link" href="#main-content">Lewati ke konten</a>
      <Navbar onSwitchRole={onSwitchRole} />
      <main id="main-content" tabIndex={-1}>
        <AnimatedSection className="portal-panel-wrap">
          <HeroCountdown />
        </AnimatedSection>
        <AnimatedSection className="portal-panel-wrap sky-panel-wrap">
          <SyaratSection onApplyEligibility={handleApplyEligibility} />
        </AnimatedSection>
        <AnimatedSection className="portal-panel-wrap sky-panel-wrap">
          <section
            id="formulir"
            aria-labelledby={activeFolioView === 'formulir' ? 'form-launch-heading' : 'submission-status-heading'}
            className="sky-form-section"
          >
            <div className="sky-container">
              <div className="sky-folio">
                <div className="sky-folio-mode-bar">
                  <div
                    className="sky-folio-mode-tabs"
                    role="tablist"
                    aria-label="Pilih tampilan formulir atau status usulan"
                    onKeyDown={handleFolioTabKeyDown}
                  >
                    <button
                      ref={(el) => { folioTabRefs.current.formulir = el; }}
                      type="button"
                      role="tab"
                      id="folio-tab-formulir"
                      aria-selected={activeFolioView === 'formulir'}
                      aria-controls="folio-panel-formulir"
                      tabIndex={activeFolioView === 'formulir' ? 0 : -1}
                      className="sky-folio-mode-tab sky-btn-press"
                      onClick={() => selectFolioView('formulir')}
                    >
                      <FileText size={16} aria-hidden="true" />
                      <span>Formulir usulan</span>
                    </button>

                    <button
                      ref={(el) => { folioTabRefs.current.status = el; }}
                      type="button"
                      role="tab"
                      id="folio-tab-status"
                      aria-selected={activeFolioView === 'status'}
                      aria-controls="folio-panel-status"
                      tabIndex={activeFolioView === 'status' ? 0 : -1}
                      className="sky-folio-mode-tab sky-btn-press"
                      onClick={() => selectFolioView('status')}
                    >
                      <Inbox size={16} aria-hidden="true" />
                      <span>Status surat terkirim</span>
                      <span className="sky-folio-mode-count sky-num-tabular">
                        {submissions.length}
                      </span>
                      {statusSummary?.dotTone && (
                        <span
                          className={`sky-folio-mode-dot is-${statusSummary.dotTone}`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>

                  <div className="sky-folio-mode-meta">
                    {activeFolioView === 'formulir' ? (
                      statusSummary ? (
                        <button
                          type="button"
                          className={`sky-folio-status-pill is-${statusSummary.pillTone} sky-btn-press`}
                          onClick={() => selectFolioView('status')}
                        >
                          <span className={`sky-folio-pill-dot is-${statusSummary.pillTone}`} aria-hidden="true" />
                          <span>{statusSummary.label}</span>
                        </button>
                      ) : submissionsError ? (
                        <button
                          type="button"
                          className="sky-folio-status-pill is-ditolak sky-btn-press"
                          onClick={() => selectFolioView('status')}
                        >
                          <span className="sky-folio-pill-dot is-ditolak" aria-hidden="true" />
                          <span>Status gagal dimuat · Periksa</span>
                        </button>
                      ) : (
                        <span className="sky-status-meta">
                          {submissionsLoading ? 'Memeriksa status surat…' : 'Belum ada surat terkirim'}
                        </span>
                      )
                    ) : (
                      <span className="sky-status-meta sky-num-tabular">
                        {submissions.length} surat · diperbarui otomatis
                      </span>
                    )}
                  </div>
                </div>

                <div
                  id="folio-panel-formulir"
                  role="tabpanel"
                  aria-labelledby="folio-tab-formulir"
                  hidden={activeFolioView !== 'formulir'}
                  className={hasSwitchedFolioView && activeFolioView === 'formulir' ? 'sky-panel-settle' : undefined}
                >
                  <FormWizard
                    formData={formData}
                    setFormData={setFormData}
                    onPreviewFull={() => scrollToSection('pratinjau')}
                  />
                </div>

                <div
                  id="folio-panel-status"
                  role="tabpanel"
                  aria-labelledby="folio-tab-status"
                  hidden={activeFolioView !== 'status'}
                  className={hasSwitchedFolioView && activeFolioView === 'status' ? 'sky-panel-settle' : undefined}
                >
                  <SubmissionStatusPanel
                    submissions={submissions}
                    loading={submissionsLoading}
                    loadError={submissionsError}
                    onRetry={handleRetrySubmissions}
                    onBackToForm={() => selectFolioView('formulir', true)}
                  />
                </div>
              </div>
            </div>
          </section>
        </AnimatedSection>
        <AnimatedSection className="portal-panel-wrap sky-panel-wrap">
          <SuratSection formData={formData} />
        </AnimatedSection>
        <AnimatedSection className="portal-panel-wrap">
          <PortalLinks />
        </AnimatedSection>
        <AnimatedSection className="portal-panel-wrap sky-panel-wrap">
          <KontakAlur formData={formData} />
        </AnimatedSection>
      </main>
      <Footer />
    </div>
  );
}

function SubmissionStatusPanel({ submissions, loading, loadError, onRetry, onBackToForm }) {
  return (
    <section className="sky-status-panel" aria-labelledby="submission-status-heading">
      <div className="sky-status-panel-head">
        <div>
          <h2 id="submission-status-heading" className="sky-folio-title">
            Status surat yang sudah dikirim
          </h2>
          <p className="sky-folio-lead">
            Pantau status pemeriksaan dan catatan verifikasi dari Admin ATR/BPN untuk setiap usulan yang telah Anda kirim.
          </p>
        </div>
      </div>

      {loading && !submissions.length ? (
        <p className="sky-status-feedback-strip is-panel" role="status">
          Memuat status surat…
        </p>
      ) : loadError && !submissions.length ? (
        <div className="sky-status-feedback-strip is-panel is-error" role="alert">
          <span>{loadError}</span>
          <button
            type="button"
            className="sky-retry-btn sky-btn-press"
            onClick={onRetry}
          >
            Coba lagi
          </button>
        </div>
      ) : !submissions.length ? (
        <div className="sky-status-empty-box">
          <h3>Belum ada surat usulan yang dikirim</h3>
          <p>
            Draf pengisian Anda tersimpan privat di formulir dan baru muncul di daftar ini setelah Anda menekan tombol Kirim usulan ke admin.
          </p>
          <button
            type="button"
            className="sky-btn-pill sky-btn-navy sky-btn-press"
            onClick={onBackToForm}
          >
            <span>Buka formulir usulan</span>
          </button>
        </div>
      ) : (
        <>
          {loadError && (
            <div className="sky-status-inline-error" role="status">
              <span>{loadError}</span>
              <button
                type="button"
                className="sky-retry-btn sky-btn-press"
                onClick={onRetry}
              >
                Coba lagi
              </button>
            </div>
          )}
          <ul className="sky-status-list">
            {submissions.map((submission) => {
              const data = submission.data || {};
              const status = normalizeReviewStatus(submission.review_status);
              const jenis = getJenisUsulan(data);
              return (
                <li key={submission.id} className="sky-status-item">
                  <div className="sky-status-row">
                    <div className="sky-status-copy">
                      <div className="sky-status-title-line">
                        <span className="sky-status-name">{data.f_nama || 'Nama belum tersedia'}</span>
                        <span aria-hidden="true" className="sky-status-dot">·</span>
                        <span className="sky-status-nip">NIP {data.f_nip || '-'}</span>
                      </div>
                      <div className="sky-status-sub">
                        {jenis ? `Satyalancana Karya Satya ${jenis} Tahun` : 'Usulan Satyalancana Karya Satya'}
                        {submission.id ? ` · ID ${submission.id}` : ''}
                      </div>
                      <small className="sky-status-guidance">
                        {status === 'pending'
                          ? 'Usulan sedang menunggu pemeriksaan admin.'
                          : status === 'ditolak'
                            ? 'Tinjau catatan admin untuk mengetahui bagian yang perlu diperbaiki.'
                            : 'Usulan sudah dikirim ke Admin ATR/BPN.'}
                      </small>
                    </div>

                    <span className={`sky-status-badge sky-status-badge--${status}`}>
                      {status === 'terkirim' && <CheckCircle2 size={16} aria-hidden="true" />}
                      {status === 'pending' && <Clock size={16} aria-hidden="true" />}
                      {status === 'ditolak' && <XCircle size={16} aria-hidden="true" />}
                      <span>{REVIEW_STATUS_LABELS[status]}</span>
                    </span>
                  </div>
                  {submission.review_note && (
                    <p className={`sky-status-note${status === 'ditolak' ? ' is-rejected' : ''}`}>
                      <strong>Catatan verifikasi:</strong> {submission.review_note}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {submissions.length > 0 && (
        <div className="sky-status-panel-foot">
          <button
            type="button"
            className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
            onClick={onBackToForm}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Kembali ke formulir usulan</span>
          </button>
        </div>
      )}
    </section>
  );
}
