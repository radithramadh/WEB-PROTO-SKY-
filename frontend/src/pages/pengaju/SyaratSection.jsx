import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
} from 'lucide-react';
import ScrollableTabList from '../../components/ScrollableTabList';
import { evaluateEligibility } from '../../utils/eligibility';

const TIER_RULES = [
  {
    tier: '10',
    roman: 'X',
    medalVariant: 'bronze',
    medalBadge: 'Medali Perunggu',
    medalSummary: 'Pengabdian sekurang-kurangnya 10 tahun terus-menerus.',
    facts: [
      {
        title: 'Masa kerja & kewarganegaraan',
        detail:
          'Warga Negara Indonesia berstatus PNS aktif dengan masa kerja sekurang-kurangnya 10 tahun secara terus-menerus sejak TMT SK CPNS, setia kepada Pancasila dan UUD 1945, serta berintegritas tinggi.',
      },
      {
        title: 'Disiplin, pidana, dan CLTN',
        detail:
          'Tidak pernah dijatuhi hukuman disiplin tingkat sedang atau berat, tidak pernah dipidana penjara karena tindak pidana kejahatan, serta tidak sedang menjalani Cuti di Luar Tanggungan Negara (CLTN) atau pemeriksaan audit disiplin.',
      },
      {
        title: 'Prestasi kerja & tugas belajar',
        detail:
          'Memiliki penilaian prestasi kerja (SKP) dan disiplin presensi sekurang-kurangnya bernilai Baik dalam 2 tahun terakhir. Masa tugas belajar tetap dihitung selama tidak disertai pemberhentian sementara.',
      },
    ],
  },
  {
    tier: '20',
    roman: 'XX',
    medalVariant: 'silver',
    medalBadge: 'Medali Perak',
    medalSummary: 'Pengabdian sekurang-kurangnya 20 tahun terus-menerus.',
    facts: [
      {
        title: 'Urutan tingkat & masa kerja',
        detail:
          'Masa kerja efektif sekurang-kurangnya 20 tahun sejak TMT SK CPNS tanpa terputus. Dapat diajukan berjenjang setelah menerima Satyalancana X Tahun maupun langsung bila belum pernah menerima tingkat sebelumnya.',
      },
      {
        title: 'Ketentuan CLTN & hukuman disiplin',
        detail:
          'Apabila pernah menjalani CLTN, periode CLTN dikurangkan dari masa kerja efektif. Hukuman disiplin sedang atau berat memutus perhitungan masa kerja sehingga perhitungan diulang setelah selesai menjalani hukuman.',
      },
      {
        title: 'Kelengkapan Keppres sebelumnya',
        detail:
          'Bila telah menerima tingkat X dan piagam dinyatakan hilang, wajib melampirkan salinan Keputusan Presiden (Keppres) sebelumnya yang telah dilegalisasi oleh Biro SDM atau Sekretariat Militer Presiden.',
      },
    ],
  },
  {
    tier: '30',
    roman: 'XXX',
    medalVariant: 'gold',
    medalBadge: 'Medali Emas',
    medalSummary: 'Pengabdian sekurang-kurangnya 30 tahun terus-menerus.',
    facts: [
      {
        title: 'Masa kerja penuh 30 tahun',
        detail:
          'PNS aktif yang telah mengabdi sekurang-kurangnya 30 tahun secara terus-menerus sejak TMT SK CPNS hingga tanggal periode penganugerahan (17 Agustus 2026) dengan rekam jejak keteladanan.',
      },
      {
        title: 'Bebas catatan disiplin & pidana',
        detail:
          'Wajib menyertakan Surat Keterangan Bebas Hukuman Disiplin dari Kepala Satuan Kerja dan verifikasi bebas catatan pidana/audit investigatif dari unit pengawasan internal.',
      },
      {
        title: 'Verifikasi berjenjang & prestasi',
        detail:
          'Penilaian kinerja 2 tahun terakhir minimal Baik, seluruh SK kepegawaian (CPNS, Pangkat, Jabatan) sinkron dengan SIASN BKN, serta diusulkan berjenjang melalui Kanwil menuju Biro SDM.',
      },
    ],
  },
];

export default function SyaratSection({ onApplyEligibility }) {
  const [activeTierIndex, setActiveTierIndex] = useState(0);
  const [hasSwitchedTier, setHasSwitchedTier] = useState(false);
  const tabRefs = useRef([]);

  // Interactive Eligibility Checker state
  const [cpnsTmt, setCpnsTmt] = useState('2009-03-01');
  const [hasDisciplinaryPenalty, setHasDisciplinaryPenalty] = useState(false);
  const [hasCltn, setHasCltn] = useState(false);
  const [cltnYears, setCltnYears] = useState('1');
  const [performanceGood, setPerformanceGood] = useState(true);
  const [result, setResult] = useState(null);
  const [appliedNotice, setAppliedNotice] = useState('');

  const activeRule = TIER_RULES[activeTierIndex];
  const recommendedRule = result?.recommendedTier
    ? TIER_RULES.find((r) => r.tier === result.recommendedTier)
    : null;

  const handleSelectTier = (idx) => {
    if (idx !== activeTierIndex) {
      setHasSwitchedTier(true);
      setActiveTierIndex(idx);
    }
  };

  const handleTabKeyDown = (event, idx) => {
    let nextIdx = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TIER_RULES.length;
    if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TIER_RULES.length) % TIER_RULES.length;
    if (event.key === 'Home') nextIdx = 0;
    if (event.key === 'End') nextIdx = TIER_RULES.length - 1;

    if (nextIdx !== null) {
      event.preventDefault();
      handleSelectTier(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handleCheck = (event) => {
    event.preventDefault();
    setAppliedNotice('');
    const res = evaluateEligibility({
      cpnsTmt,
      referenceDate: '2026-08-17',
      hasDisciplinaryPenalty,
      hasCltn,
      cltnYears: hasCltn ? Number(cltnYears) || 0 : 0,
      performanceGood,
    });
    setResult(res);
    if (res.recommendedTier) {
      const idx = TIER_RULES.findIndex((r) => r.tier === res.recommendedTier);
      if (idx >= 0) handleSelectTier(idx);
    }
  };

  const handleApplyToForm = () => {
    if (!result?.recommendedTier) return;
    onApplyEligibility?.({
      f_jenis: result.recommendedTier,
      f_sk_cpns_tmt: cpnsTmt,
    });
    setAppliedNotice(
      `Jenjang ${result.recommendedTier} Tahun (${result.romanTier}) dan TMT SK CPNS diterapkan ke formulir.`
    );
  };

  return (
    <section
      id="syarat"
      aria-labelledby="syarat-title"
      className="sky-syarat-section"
    >
      <div className="sky-container">
        <div className="sky-syarat-head-row">
          <div>
            <h2 id="syarat-title" className="sky-syarat-title">
              Ketentuan kelayakan dan jenjang masa kerja
            </h2>
            <p className="sky-syarat-lead">
              Pilih tab jenjang untuk meninjau syarat sesuai surat edaran usulan 2026, lalu hitung perkiraan masa kerja efektif Anda di sebelah kanan.
            </p>
          </div>
        </div>

        <div className="sky-syarat-split-grid">
          {/* Medal Contrast Switcher Tabs */}
          <div className="sky-syarat-tabs-wrap">
          <ScrollableTabList aria-label="Pilih jenjang Satyalancana Karya Satya">
            {TIER_RULES.map((item, idx) => {
              const selected = idx === activeTierIndex;
              return (
                <button
                  key={item.tier}
                  ref={(el) => { tabRefs.current[idx] = el; }}
                  type="button"
                  role="tab"
                  id={`syarat-tab-${item.tier}`}
                  aria-label={`${item.tier} Tahun, Tingkat ${item.roman}, ${item.medalBadge}`}
                  aria-selected={selected}
                  aria-controls={`syarat-panel-${item.tier}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => handleSelectTier(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`sky-tab sky-medal-tab sky-medal-tab--${item.medalVariant}`}
                >
                  <span
                    className={`sky-medal-dot sky-medal-dot--${item.medalVariant}`}
                    aria-hidden="true"
                  />
                  <span className="sky-num-tabular">{item.tier} Tahun</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.roman}</span>
                </button>
              );
            })}
          </ScrollableTabList>

          <div
            key={activeRule.tier}
            role="tabpanel"
            id={`syarat-panel-${activeRule.tier}`}
            aria-labelledby={`syarat-tab-${activeRule.tier}`}
            className={`sky-medal-panel${hasSwitchedTier ? ' sky-panel-settle' : ''}`}
          >
            <div className={`sky-medal-banner is-${activeRule.medalVariant}`}>
              <div
                className={`sky-medal-emblem sky-medal-emblem--${activeRule.medalVariant}`}
                aria-hidden="true"
              >
                {activeRule.roman}
              </div>
              <div>
                <span className={`sky-medal-kicker is-${activeRule.medalVariant}`}>
                  <Award size={14} aria-hidden="true" />
                  <span>{activeRule.medalBadge}</span>
                </span>
                <p className="sky-medal-banner-text">{activeRule.medalSummary}</p>
              </div>
            </div>

            <div className="sky-tier-facts-grid">
              {activeRule.facts.map((fact) => (
                <div
                  key={fact.title}
                  className={`sky-tier-fact is-${activeRule.medalVariant}`}
                >
                  <h3>{fact.title}</h3>
                  <p>{fact.detail}</p>
                </div>
              ))}
            </div>
          </div>
          </div>

          {/* Interactive Eligibility Checker */}
          <div id="pemeriksa-kelayakan" className="sky-checker-card">
          <div className="sky-checker-layout">
            <div className="sky-checker-intro">
              <h3>Pemeriksa kelayakan jenjang</h3>
              <p>
                Hitung masa kerja efektif per 17 Agustus 2026 berdasarkan TMT SK CPNS, riwayat disiplin, CLTN, dan penilaian prestasi kerja 2 tahun terakhir.
              </p>
            </div>

            <form onSubmit={handleCheck} className="sky-checker-form">
              <div className="sky-checker-grid">
                <div>
                  <label htmlFor="cek-cpns-tmt" className="sky-label">
                    TMT SK CPNS
                  </label>
                  <input
                    id="cek-cpns-tmt"
                    name="cek_cpns_tmt"
                    type="date"
                    value={cpnsTmt}
                    onChange={(e) => setCpnsTmt(e.target.value)}
                    className="sky-input sky-num-tabular"
                  />
                </div>

                <div>
                  <label htmlFor="cek-kinerja" className="sky-label">
                    SKP &amp; presensi 2 tahun terakhir
                  </label>
                  <select
                    id="cek-kinerja"
                    name="cek_kinerja"
                    value={performanceGood ? 'baik' : 'kurang'}
                    onChange={(e) => setPerformanceGood(e.target.value === 'baik')}
                    className="sky-select"
                  >
                    <option value="baik">Minimal Baik / Sangat Baik</option>
                    <option value="kurang">Di bawah Baik</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cek-hd" className="sky-label">
                    Hukuman disiplin sedang / berat
                  </label>
                  <select
                    id="cek-hd"
                    name="cek_hd"
                    value={hasDisciplinaryPenalty ? 'ya' : 'tidak'}
                    onChange={(e) => setHasDisciplinaryPenalty(e.target.value === 'ya')}
                    className="sky-select"
                  >
                    <option value="tidak">Tidak pernah</option>
                    <option value="ya">Pernah dijatuhi hukuman</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cek-cltn" className="sky-label">
                    Riwayat CLTN
                  </label>
                  <div className="sky-cltn-row">
                    <select
                      id="cek-cltn"
                      name="cek_cltn"
                      value={hasCltn ? 'ya' : 'tidak'}
                      onChange={(e) => setHasCltn(e.target.value === 'ya')}
                      className="sky-select sky-cltn-select"
                    >
                      <option value="tidak">Tidak pernah</option>
                      <option value="ya">Pernah CLTN</option>
                    </select>
                    {hasCltn && (
                      <div className="sky-cltn-years-wrap">
                        <input
                          type="number"
                          min={0.5}
                          max={10}
                          step={0.5}
                          aria-label="Lama CLTN dalam tahun"
                          value={cltnYears}
                          onChange={(e) => setCltnYears(e.target.value)}
                          className="sky-input sky-num-tabular sky-cltn-years-input"
                          placeholder="1"
                        />
                        <span className="sky-cltn-unit">tahun</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="sky-checker-cta-row">
                <button
                  type="submit"
                  className="sky-btn-pill sky-btn-gold sky-btn-primary-lift"
                >
                  Cek jenjang
                </button>
                <span className="sky-checker-note">
                  Perhitungan mengacu pada periode 17 Agustus 2026.
                </span>
              </div>

              <div aria-live="polite" aria-atomic="true" className="sky-checker-live">
                {result ? (
                  <div
                    key={result.eligible ? 'eligible' : 'ineligible'}
                    className={`sky-checker-result sky-checker-result--entered ${result.eligible ? 'is-eligible' : 'is-ineligible'}`}
                  >
                    <div className="sky-checker-result-row">
                      {result.eligible ? (
                        <CheckCircle2
                          size={20}
                          color="var(--sky-success)"
                          style={{ marginTop: '2px', flexShrink: 0 }}
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertCircle
                          size={20}
                          color="var(--sky-error)"
                          style={{ marginTop: '2px', flexShrink: 0 }}
                          aria-hidden="true"
                        />
                      )}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        {recommendedRule && (
                          <div style={{ marginBottom: '8px' }}>
                            <span className={`sky-medal-kicker is-${recommendedRule.medalVariant}`}>
                              <Award size={13} aria-hidden="true" />
                              <span>{recommendedRule.medalBadge} · {recommendedRule.roman}</span>
                            </span>
                          </div>
                        )}

                        <p
                          className={`sky-checker-summary sky-num-tabular ${
                            result.eligible ? 'is-eligible' : 'is-ineligible'
                          }`}
                        >
                          {result.summary}
                        </p>

                        <ul className="sky-checker-reasons sky-num-tabular">
                          {result.reasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>

                        {result.eligible && result.recommendedTier && (
                          <div className="sky-checker-apply-row">
                            <button
                              type="button"
                              onClick={handleApplyToForm}
                              className="sky-btn-pill sky-btn-outline-navy sky-btn-outline-navy--invert sky-btn-press"
                            >
                              <span>Terapkan ke formulir ({result.romanTier})</span>
                              <ArrowRight size={16} aria-hidden="true" />
                            </button>
                            {appliedNotice && (
                              <span className="sky-checker-applied">{appliedNotice}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="sky-checker-result is-idle">
                    <div className="sky-checker-result-row">
                      <Award
                        size={18}
                        color="var(--sky-navy)"
                        style={{ marginTop: '2px', flexShrink: 0 }}
                        aria-hidden="true"
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p className="sky-checker-summary is-idle">
                          Siap menghitung masa kerja efektif
                        </p>
                        <p className="sky-checker-idle-text">
                          Masukkan TMT SK CPNS dan riwayat disiplin di atas, lalu tekan <strong>Cek jenjang</strong> untuk melihat rekomendasi tingkat Satyalancana serta menerapkannya langsung ke formulir.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
