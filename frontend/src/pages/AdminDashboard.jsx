import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { api, getJenisUsulan } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { tierToRoman } from '../utils/eligibility';
import {
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';

const ADMIN_FIELDS = [
  { name: 'f_nama', label: 'Nama lengkap', required: true },
  { name: 'f_tempat_lahir', label: 'Tempat lahir', required: true },
  { name: 'f_tgllahir', label: 'Tanggal lahir', type: 'date', required: true },
  { name: 'f_nip', label: 'NIP', maxLength: 18, required: true },
  { name: 'f_nip_lama', label: 'NIP lama' },
  { name: 'f_jenis_kelamin', label: 'Jenis kelamin', type: 'select', options: ['Pria', 'Wanita'], required: true },
  { name: 'f_pendidikan', label: 'Pendidikan', type: 'select', options: ['SD', 'SMP', 'SMA', 'D3', 'S1', 'S2', 'S3'], required: true },
  { name: 'f_jurusan', label: 'Jurusan', required: true },
  { name: 'f_satker', label: 'Satuan kerja' },
  { name: 'f_jenis', label: 'Jenis usulan', type: 'select', options: ['10', '20', '30'], required: true },
  { name: 'f_pangkat', label: 'Pangkat', required: true },
  { name: 'f_golongan_ruang', label: 'Golongan / ruang', required: true },
  { name: 'f_pangkat_tmt', label: 'TMT pangkat', type: 'date', required: true },
  { name: 'f_jabatan_terakhir', label: 'Jabatan terakhir', required: true },
  { name: 'f_jabatan_tmt', label: 'TMT jabatan', type: 'date', required: true },
  { name: 'f_keppres_lama', label: 'Tanda kehormatan sebelumnya', type: 'textarea', required: true },
  { name: 'f_hukuman_disiplin', label: 'Hukuman disiplin', type: 'textarea', required: true },
  { name: 'f_cltn', label: 'Cuti di luar tanggungan negara (CLTN)', type: 'textarea', required: true },
  { name: 'f_kepres_no', label: 'Nomor Keppres sebelumnya' },
  { name: 'f_kepres_thn', label: 'Tahun Keppres', maxLength: 4 },
  { name: 'f_kepres_jenis', label: 'Kategori sebelumnya', type: 'select', options: ['', '10', '20'] },
  { name: 'f_kepres_hilang', label: 'Piagam hilang', type: 'select', options: ['tidak', 'ya'] }
];

const ADMIN_ATTACHMENTS = [
  { name: 'f_ijazah_file', label: 'Ijazah terakhir' },
  { name: 'f_sk_cpns_file', label: 'SK CPNS' },
  { name: 'f_sk_pangkat_file', label: 'SK Pangkat terakhir' },
  { name: 'f_sk_jabatan_file', label: 'SK Jabatan terakhir' },
  { name: 'f_keppres_file', label: 'Salinan Keppres sebelumnya yang dilegalisasi' }
];

const REVIEW_STATUS_LABELS = {
  terkirim: 'Terkirim',
  pending: 'Pending',
  ditolak: 'Ditolak'
};
const getReviewStatus = (item) => REVIEW_STATUS_LABELS[item.review_status] ? item.review_status : 'terkirim';

const TIER_MEDAL_VARIANT = {
  '10': 'bronze',
  '20': 'silver',
  '30': 'gold',
};

const requiresKeppresCopy = (values) => values.f_kepres_hilang === 'ya';
const toLocalDateTimeInput = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function csvEscape(v) {
  if (v === undefined || v === null) return '';
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export default function AdminDashboard({ onSwitchRole }) {
  const { logout } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterJenis, setFilterJenis] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [openDetailId, setOpenDetailId] = useState(null);
  const [refreshSeconds, setRefreshSeconds] = useState(5);
  const [refreshPaused, setRefreshPaused] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [editor, setEditor] = useState(null);
  const [editorError, setEditorError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [savingReviewId, setSavingReviewId] = useState(null);
  const [deadline, setDeadline] = useState('');
  const [deadlineInput, setDeadlineInput] = useState('');
  const [savingDeadline, setSavingDeadline] = useState(false);
  const [deadlineFeedback, setDeadlineFeedback] = useState({ type: '', text: '' });
  const [selectedSubmissionIds, setSelectedSubmissionIds] = useState([]);
  const [toolbarAnnouncement, setToolbarAnnouncement] = useState('');

  const fetchSubmissions = useCallback(async () => {
    try {
      const data = await api.getAllSubmissions();
      if (Array.isArray(data)) {
        setSubmissions(data);
        setErrorMsg('');
        setLastRefreshed(new Date());
      }
    } catch (err) {
      if (err.status === 403) {
        setErrorMsg('Akses ditolak: Akun Anda tidak memiliki hak akses administrator.');
      } else {
        setErrorMsg('Tidak dapat memuat daftar usulan. Pastikan API backend berjalan.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api.getDeadline()
      .then((res) => {
        if (res && res.deadline) {
          setDeadline(res.deadline);
          setDeadlineInput(toLocalDateTimeInput(res.deadline));
        }
      })
      .catch(() => {
        // ignore - fallback to empty
      });
  }, []);

  const handleSaveDeadline = async (event) => {
    if (event) event.preventDefault();
    if (!deadlineInput) return;
    setSavingDeadline(true);
    setDeadlineFeedback({ type: '', text: '' });
    try {
      const iso = new Date(deadlineInput).toISOString();
      const res = await api.setDeadline(iso);
      setDeadline(res.deadline);
      setDeadlineFeedback({ type: 'ok', text: 'Batas waktu berhasil diperbarui' });
    } catch (e) {
      setDeadlineFeedback({ type: 'err', text: e.message || 'Gagal memperbarui deadline' });
    } finally {
      setSavingDeadline(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
    if (refreshPaused) return undefined;
    const timer = setInterval(fetchSubmissions, refreshSeconds * 1000);
    return () => clearInterval(timer);
  }, [fetchSubmissions, refreshPaused, refreshSeconds]);

  const handleLogout = async () => {
    await logout();
    if (onSwitchRole) onSwitchRole();
  };

  const stats = useMemo(() => {
    const total = submissions.length;
    const c10 = submissions.filter((s) => getJenisUsulan(s.data) === '10').length;
    const c20 = submissions.filter((s) => getJenisUsulan(s.data) === '20').length;
    const c30 = submissions.filter((s) => getJenisUsulan(s.data) === '30').length;
    const sent = submissions.filter((s) => getReviewStatus(s) === 'terkirim').length;
    const pending = submissions.filter((s) => getReviewStatus(s) === 'pending').length;
    const rejected = submissions.filter((s) => getReviewStatus(s) === 'ditolak').length;
    return { total, c10, c20, c30, sent, pending, rejected };
  }, [submissions]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((item) => {
      const d = item.data || {};
      if (filterJenis && getJenisUsulan(d) !== filterJenis) return false;
      if (filterStatus && getReviewStatus(item) !== filterStatus) return false;
      if (q) {
        const hay = `${d.f_nama || ''} ${d.f_nip || ''} ${d.f_tempat_lahir || ''} ${d.f_jabatan_terakhir || ''} ${d.f_satker || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, searchQuery, filterJenis, filterStatus]);

  const handleExportCsv = () => {
    const header = ['Nama', 'NIP', 'Jabatan Terakhir', 'Golongan Ruang', 'Unit Kerja', 'Status', 'Catatan Review', 'Diperbarui'];
    const lines = [header.map(csvEscape).join(',')];

    submissions.forEach((item) => {
      const d = item.data || {};
      lines.push([
        d.f_nama || '',
        d.f_nip || '',
        d.f_jabatan_terakhir || '',
        d.f_golongan_ruang || '',
        d.f_satker || '',
        REVIEW_STATUS_LABELS[getReviewStatus(item)],
        item.review_note || '',
        item.updated_at ? new Date(item.updated_at).toLocaleString('id-ID') : ''
      ].map(csvEscape).join(','));
    });

    api.exportAudit('submissions', 'csv').catch(() => {});
    api.saveTextFile('daftar-pengaju-satyalancana-2026.csv', lines.join('\n'), 'text/csv;charset=utf-8');
    setToolbarAnnouncement(`Berhasil mengekspor ${submissions.length} usulan ke CSV.`);
  };

  const toggleLampiranSubmission = (id) => {
    setSelectedSubmissionIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id]);
  };

  const handleGenerateLampiran2 = () => {
    const selected = submissions.filter((item) => selectedSubmissionIds.includes(item.id));
    if (!selected.length) return;

    const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
    const rows = selected.map((item, index) => {
      const d = item.data || {};
      const pangkatJabatan = [d.f_pangkat, d.f_jabatan_terakhir || d.f_jabatan].filter(Boolean).join(' / ');
      const previousHonor = [d.f_keppres_lama, d.f_kepres_no, d.f_kepres_thn]
        .filter(Boolean).join(' — ');
      const proposedHonor = getJenisUsulan(d) ? `Satyalancana Karya Satya ${getJenisUsulan(d)} Tahun` : '';
      return `<tr><td>${index + 1}.</td><td>${escapeHtml(d.f_nama)}<br>NIP ${escapeHtml(d.f_nip)}</td><td>${escapeHtml(pangkatJabatan)}</td><td>${escapeHtml(previousHonor || '-')}</td><td>${escapeHtml(proposedHonor)}</td></tr>`;
    }).join('');
    const satker = [...new Set(selected.map((item) => item.data?.f_satker).filter(Boolean))];
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Lampiran II Usulan</title>
      <style>
        @page{size:A4 portrait;margin:15mm 12mm}
        *{box-sizing:border-box}
        body{font-family:"Times New Roman",serif;font-size:10pt;color:#111;margin:0}
        h1,p{text-align:center}
        h1{font-size:11pt;line-height:1.25;margin:10px 0}
        .reference{font-size:9pt;line-height:1.3;margin:0 0 14px}
        table{width:100%;border-collapse:collapse;table-layout:fixed;margin:12px 0}
        th,td{border:1px solid #111;padding:5px 4px;vertical-align:top;overflow-wrap:anywhere;word-break:normal}
        th{text-align:center;font-size:8pt;line-height:1.2}
        td{font-size:8.5pt;line-height:1.25}
        th:nth-child(1),td:nth-child(1){width:7%;text-align:center}
        th:nth-child(2),td:nth-child(2){width:23%}
        th:nth-child(3),td:nth-child(3){width:23%}
        th:nth-child(4),td:nth-child(4){width:27%}
        th:nth-child(5),td:nth-child(5){width:20%}
        .signature{margin:24px 0 0 auto;width:48%;text-align:center;line-height:1.35;font-size:9pt}
        .space{height:55px}
        @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
      </style></head><body>
      <p><strong>Lampiran II Surat Menteri Agraria dan Tata Ruang/<br>Kepala Badan Pertanahan Nasional</strong><br>Nomor: ..................... &nbsp;&nbsp; Tanggal: .....................</p>
      <h1>CONTOH FORMAT USULAN PENERIMA TANDA KEHORMATAN SATYALANCANA KARYA SATYA TAHUN 2026</h1>
      <table><thead><tr><th>Nomor Urut</th><th>Nama/NIP</th><th>Pangkat/Jabatan</th><th>Nomor dan Tahun Keppres Tanda Kehormatan Satyalancana Karya Satya sebelumnya</th><th>Tanda Kehormatan yang Diusulkan</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="signature">(tempat), (tanggal bulan tahun)<br><br>Sekretaris Direktorat Jenderal/Sekretaris Inspektorat Jenderal/Sekretaris Badan Pengembangan Sumber Daya Manusia/Ketua STPN/Kepala Kantor Wilayah BPN ${escapeHtml(satker.join(', ') || 'Provinsi...')}<div class="space"></div>...(tanda tangan dan stempel)<br><br>(nama lengkap)<br>NIP ...</div>
      <script>window.onload=()=>window.print();<\/script></body></html>`;
    const win = window.open('', 'lampiran-ii-print', 'popup,width=850,height=1100');
    if (!win) {
      window.alert('Popup diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    api.exportAudit('lampiran2', 'pdf').catch(() => {});
  };

  const handleSaveSubmission = async ({ payload, files }) => {
    setSaving(true);
    setEditorError('');
    try {
      const wasEdit = Boolean(editor.id);
      if (wasEdit) await api.updateSubmission(editor.id, payload, files);
      else await api.createSubmission(payload, files);
      setEditor(null);
      await fetchSubmissions();
      setToolbarAnnouncement(
        wasEdit
          ? `Data usulan ${payload.f_nama || ''} berhasil diperbarui.`
          : `Usulan baru atas nama ${payload.f_nama || ''} berhasil ditambahkan.`
      );
    } catch (err) {
      const fields = err.details?.fields;
      setEditorError(fields ? fields.join(', ') : (err.message || 'Gagal menyimpan usulan.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReviewStatus = async (item, reviewStatus, reviewNote) => {
    setSavingReviewId(item.id);
    setErrorMsg('');
    try {
      const updated = await api.updateReviewStatus(item.id, reviewStatus, reviewNote);
      setSubmissions((current) => current.map((row) => row.id === item.id ? updated : row));
      setToolbarAnnouncement(
        `Status usulan ${item.data?.f_nama || ''} diperbarui menjadi ${REVIEW_STATUS_LABELS[reviewStatus] || reviewStatus}.`
      );
    } catch (err) {
      throw new Error(err.message || 'Gagal memperbarui status review.');
    } finally {
      setSavingReviewId(null);
    }
  };

  const executeDeleteSubmission = async () => {
    if (!deleteTarget || deletingId) return;
    const item = deleteTarget;
    setDeletingId(item.id);
    setErrorMsg('');
    try {
      await api.deleteSubmission(item.id);
      setSubmissions((current) => current.filter((submission) => submission.id !== item.id));
      setSelectedSubmissionIds((current) => current.filter((selectedId) => selectedId !== item.id));
      setOpenDetailId((current) => current === item.id ? null : current);
      setToolbarAnnouncement(`Usulan ${item.data?.f_nama || ''} telah dihapus.`);
      setDeleteTarget(null);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menghapus usulan.');
      setDeleteTarget(null);
    } finally {
      setDeletingId(null);
    }
  };

  const toggleDetail = (id) => {
    setOpenDetailId((prev) => (prev === id ? null : id));
  };

  const allFilteredSelected =
    filteredRows.length > 0 && filteredRows.every((r) => selectedSubmissionIds.includes(r.id));

  const formattedDeadline = deadline
    ? new Date(deadline).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div id="admin-top" className="sky-admin-page">
      {/* Top Utility Header */}
      <header className="sky-admin-topbar sky-surface-dark">
        <div className="sky-container sky-admin-topbar-inner">
          <div className="sky-admin-brand">
            <span className="sky-admin-brand-mark" aria-hidden="true">ATR</span>
            <span>Satyalancana ATR/BPN</span>
          </div>

          <span className="sky-admin-topbar-center">Panel Verifikasi Biro SDM</span>

          <button
            type="button"
            className="sky-admin-switch-btn sky-btn-press"
            onClick={handleLogout}
          >
            <ArrowLeftRight size={14} aria-hidden="true" />
            <span>Ganti peran</span>
          </button>
        </div>
      </header>

      {/* Navy Hero Band + KPIs */}
      <section className="sky-admin-hero sky-surface-dark" aria-label="Ringkasan usulan">
        <div className="sky-container">
          <div className="sky-admin-hero-top">
            <div>
              <p className="sky-admin-eyebrow">
                Biro Sumber Daya Manusia — Kementerian ATR/BPN
              </p>
              <h1 className="sky-admin-title">Panel Verifikasi Usulan 2026</h1>
              <p className="sky-admin-subtitle">
                Menampilkan usulan final yang siap ditinjau admin. Draf privat pengaju tetap terisolasi hingga dikirim resmi.
              </p>
            </div>

            <dl className="sky-admin-kpis">
              <div className="sky-admin-kpi">
                <dt>Usulan Final</dt>
                <dd>{stats.total}</dd>
              </div>
              <div className="sky-admin-kpi">
                <dt>Terkirim</dt>
                <dd className="is-sent">{stats.sent}</dd>
              </div>
              <div className="sky-admin-kpi">
                <dt>Pending</dt>
                <dd className="is-pending">{stats.pending}</dd>
              </div>
              <div className="sky-admin-kpi">
                <dt>Ditolak</dt>
                <dd className="is-rejected">{stats.rejected}</dd>
              </div>
            </dl>
          </div>

          <div className="sky-admin-tier-strip" aria-label="Jumlah usulan berdasarkan masa kerja">
            <span className="sky-admin-tier-label">Ringkasan jenjang:</span>
            {[
              ['10', 'Usulan 10 Tahun (X)', stats.c10, 'bronze'],
              ['20', 'Usulan 20 Tahun (XX)', stats.c20, 'silver'],
              ['30', 'Usulan 30 Tahun (XXX)', stats.c30, 'gold'],
            ].map(([val, label, count, variant]) => {
              const pressed = filterJenis === val;
              return (
                <button
                  key={val}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => setFilterJenis((prev) => (prev === val ? '' : val))}
                  className="sky-admin-tier-chip sky-btn-press"
                >
                  <span className={`sky-medal-dot sky-medal-dot--${variant}`} aria-hidden="true" />
                  <span>{label}:</span>
                  <strong className="sky-num-tabular">{count}</strong>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Operational Configuration Strip: Deadline + Auto-Refresh Polling */}
      <section className="sky-admin-ops">
        <div className="sky-container sky-admin-ops-grid">
          <form onSubmit={handleSaveDeadline} className="sky-admin-ops-block" aria-labelledby="deadline-heading">
            <div className="sky-admin-ops-head">
              <div className="sky-admin-ops-title">
                <CalendarClock size={16} color="var(--sky-gold-text)" aria-hidden="true" />
                <span id="deadline-heading">Batas waktu pengiriman aktif:</span>
                {deadline && (
                  <time dateTime={deadline} className="sky-num-tabular">
                    {formattedDeadline}
                  </time>
                )}
              </div>
            </div>
            <p className="sky-admin-ops-sub">
              Perbarui tenggat pengiriman yang ditampilkan kepada seluruh pengaju.
            </p>

            <div className="sky-admin-ops-row">
              <label htmlFor="admin-deadline" className="sky-sr-only">
                Tanggal dan waktu tenggat
              </label>
              <input
                id="admin-deadline"
                type="datetime-local"
                value={deadlineInput}
                onChange={(e) => setDeadlineInput(e.target.value)}
                className="sky-input sky-num-tabular sky-admin-deadline-input"
              />
              <button
                type="submit"
                disabled={savingDeadline}
                className="sky-btn-pill sky-btn-outline-navy sky-btn-outline-navy--invert sky-btn-press"
              >
                {savingDeadline ? 'Menyimpan…' : 'Simpan tenggat'}
              </button>
            </div>

            {deadlineFeedback.text && (
              <p
                role="status"
                aria-live="polite"
                className={`sky-admin-feedback ${deadlineFeedback.type === 'ok' ? 'is-ok' : 'is-err'}`}
              >
                {deadlineFeedback.text}
              </p>
            )}
          </form>

          <div
            className="sky-admin-ops-block sky-admin-ops-block--right"
            aria-label="Pengaturan pembaruan otomatis"
          >
            <div className="sky-admin-ops-head">
              <span className="sky-admin-ops-title">Pembaruan daftar otomatis</span>
              <span className="sky-admin-ops-sub sky-num-tabular" aria-live="polite">
                {refreshPaused
                  ? 'Dijeda'
                  : lastRefreshed
                    ? `Diperbarui ${lastRefreshed.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
                    : 'Memuat'}
              </span>
            </div>

            <div className="sky-admin-ops-row">
              <label htmlFor="refreshInterval" className="sky-sr-only">
                Interval penyegaran otomatis
              </label>
              <select
                id="refreshInterval"
                value={refreshSeconds}
                onChange={(event) => setRefreshSeconds(Number(event.target.value))}
                aria-label="Interval penyegaran otomatis"
                className="sky-select sky-num-tabular sky-admin-poll-select"
              >
                <option value={5}>Setiap 5 dtk</option>
                <option value={15}>Setiap 15 dtk</option>
                <option value={30}>Setiap 30 dtk</option>
                <option value={60}>Setiap 60 dtk</option>
              </select>

              <button
                type="button"
                onClick={() => setRefreshPaused((paused) => !paused)}
                className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
                aria-label={refreshPaused ? 'Lanjutkan pembaruan otomatis' : 'Jeda pembaruan otomatis'}
              >
                {refreshPaused ? (
                  <>
                    <Play size={14} aria-hidden="true" />
                    <span>Lanjutkan</span>
                  </>
                ) : (
                  <>
                    <Pause size={14} aria-hidden="true" />
                    <span>Jeda</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={fetchSubmissions}
                title="Segarkan sekarang"
                aria-label="Segarkan sekarang"
                className="sky-btn-icon sky-btn-press"
              >
                <RefreshCw size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace */}
      <main className="sky-admin-main">
        <div className="sky-container">
          <div className="sky-admin-tabbar">
            <div className="sky-admin-tablist" role="tablist" aria-label="Tampilan daftar usulan">
              <button
                type="button"
                role="tab"
                aria-selected="true"
                className="sky-admin-dossier-tab"
              >
                Daftar Usulan ({stats.total})
              </button>
            </div>
            <span id="admin-list-heading" className="sky-admin-count-note sky-num-tabular">
              {filteredRows.length} usulan ditampilkan
            </span>
          </div>

          <div aria-live="polite" className="sky-sr-only">
            {toolbarAnnouncement}
          </div>

          {/* Toolbar */}
          <div className="sky-admin-toolbar">
            <div className="sky-admin-filter-chips" role="group" aria-label="Filter status review">
              {[
                ['', `Semua (${stats.total})`],
                ['terkirim', `Terkirim (${stats.sent})`],
                ['pending', `Pending (${stats.pending})`],
                ['ditolak', `Ditolak (${stats.rejected})`],
              ].map(([val, label]) => (
                <button
                  key={val || 'all'}
                  type="button"
                  onClick={() => setFilterStatus(val)}
                  aria-pressed={filterStatus === val}
                  className={`sky-admin-filter-btn sky-btn-press${filterStatus === val ? ' is-active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="sky-admin-action-btns">
              <button
                type="button"
                onClick={handleGenerateLampiran2}
                disabled={!selectedSubmissionIds.length}
                className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
              >
                <FileText size={15} aria-hidden="true" />
                <span>Generate Lampiran II ({selectedSubmissionIds.length})</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
              >
                <Download size={15} aria-hidden="true" />
                <span>Unduh spreadsheet</span>
              </button>

              <button
                type="button"
                onClick={() => { setEditor({}); setEditorError(''); }}
                className="sky-btn-pill sky-btn-gold sky-btn-primary-lift"
              >
                <Plus size={16} aria-hidden="true" />
                <span>Tambah usulan</span>
              </button>
            </div>
          </div>

          {/* Search & Tier Select */}
          <div className="sky-admin-search-row">
            <div className="sky-admin-search-wrap">
              <Search size={16} className="sky-admin-search-icon" aria-hidden="true" />
              <input
                type="search"
                name="search"
                aria-label="Cari nama, NIP, atau jabatan"
                placeholder="Cari nama, NIP, jabatan, atau satuan kerja..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoComplete="off"
                className="sky-input sky-admin-search-input"
              />
            </div>

            <div>
              <label htmlFor="admin-tier-filter" className="sky-sr-only">
                Filter berdasarkan jenis usulan
              </label>
              <select
                id="admin-tier-filter"
                name="filterJenis"
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value)}
                aria-label="Filter berdasarkan jenis usulan"
                className="sky-select"
              >
                <option value="">Semua jenis usulan</option>
                <option value="10">10 Tahun — Tingkat X</option>
                <option value="20">20 Tahun — Tingkat XX</option>
                <option value="30">30 Tahun — Tingkat XXX</option>
              </select>
            </div>
          </div>

          {errorMsg && (
            <div className="sky-alert sky-alert--error" role="alert" style={{ marginTop: '20px' }}>
              <span>{errorMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="sky-admin-empty-card" role="status">
              <p>Memuat data pengajuan…</p>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="sky-admin-empty-card" role="status">
              <h3>
                {searchQuery || filterJenis || filterStatus
                  ? 'Tidak ada usulan yang cocok dengan filter saat ini'
                  : 'Belum ada data pengajuan usulan'}
              </h3>
              <p>
                {searchQuery || filterJenis || filterStatus
                  ? 'Ubah kata kunci pencarian atau atur ulang filter status dan jenjang untuk melihat seluruh daftar.'
                  : 'Usulan final yang dikirim oleh pengaju akan muncul otomatis di tabel ini.'}
              </p>
              {(searchQuery || filterJenis || filterStatus) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterJenis('');
                    setFilterStatus('');
                  }}
                  style={{ marginTop: '18px' }}
                  className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
                >
                  Atur ulang filter
                </button>
              )}
            </div>
          ) : (
            <div
              className="sky-admin-table-wrap"
              role="region"
              aria-label="Daftar usulan, geser mendatar untuk melihat semua kolom"
              tabIndex={0}
            >
              <table className="sky-admin-table">
                <thead>
                  <tr>
                    <th style={{ width: '44px', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        className="sky-admin-checkbox"
                        aria-label="Pilih semua usulan"
                        checked={allFilteredSelected}
                        onChange={(e) =>
                          e.target.checked
                            ? setSelectedSubmissionIds(filteredRows.map((r) => r.id))
                            : setSelectedSubmissionIds([])
                        }
                      />
                    </th>
                    <th>Pegawai &amp; NIP</th>
                    <th>Satuan Kerja &amp; Jabatan</th>
                    <th>Jenjang</th>
                    <th>Status</th>
                    <th>Diperbarui</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((item) => {
                    const d = item.data || {};
                    const reviewStatus = getReviewStatus(item);
                    const jenisUsulan = getJenisUsulan(d);
                    const medalVariant = TIER_MEDAL_VARIANT[jenisUsulan] || 'bronze';
                    const isExpanded = openDetailId === item.id;
                    const updatedText = item.updated_at
                      ? new Date(item.updated_at).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : '-';

                    return (
                      <React.Fragment key={item.id}>
                        <tr className={`sky-admin-row${isExpanded ? ' is-expanded' : ''}`}>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              className="sky-admin-checkbox"
                              checked={selectedSubmissionIds.includes(item.id)}
                              onChange={() => toggleLampiranSubmission(item.id)}
                              aria-label={`Pilih usulan ${d.f_nama || ''}`}
                            />
                          </td>
                          <td>
                            <div className="sky-admin-person-name">{d.f_nama || '(Belum diisi)'}</div>
                            <div className="sky-admin-person-meta">
                              <span className="sky-num-tabular">{d.f_nip || '-'}</span>
                              {item.is_demo && (
                                <span className="sky-admin-demo-tag">Data contoh</span>
                              )}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{d.f_satker || '-'}</div>
                            <div className="sky-admin-person-meta">
                              <span>{d.f_jabatan_terakhir || '-'}</span>
                              {d.f_golongan_ruang && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{d.f_golongan_ruang}</span>
                                </>
                              )}
                            </div>
                          </td>
                          <td>
                            {jenisUsulan ? (
                              <span className="sky-admin-tier-cell">
                                <span
                                  className={`sky-medal-dot sky-medal-dot--${medalVariant}`}
                                  aria-hidden="true"
                                />
                                <span>{jenisUsulan} Thn ({tierToRoman(jenisUsulan)})</span>
                              </span>
                            ) : (
                              <span>-</span>
                            )}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span className={`sky-status-badge sky-status-badge--${reviewStatus}`}>
                              {reviewStatus === 'terkirim' && <CheckCircle2 size={15} aria-hidden="true" />}
                              {reviewStatus === 'pending' && <Clock size={15} aria-hidden="true" />}
                              {reviewStatus === 'ditolak' && <XCircle size={15} aria-hidden="true" />}
                              <span>{REVIEW_STATUS_LABELS[reviewStatus]}</span>
                            </span>
                          </td>
                          <td className="sky-num-tabular" style={{ whiteSpace: 'nowrap', fontSize: '13px', color: 'var(--sky-ink-muted)' }}>
                            {updatedText}
                          </td>
                          <td>
                            <div className="sky-admin-row-actions">
                              <button
                                type="button"
                                className="sky-admin-detail-btn sky-btn-press"
                                aria-expanded={isExpanded}
                                aria-controls={`submission-detail-${item.id}`}
                                onClick={() => toggleDetail(item.id)}
                              >
                                <span>{isExpanded ? 'Tutup' : 'Detail'}</span>
                                {isExpanded ? (
                                  <ChevronUp size={15} aria-hidden="true" />
                                ) : (
                                  <ChevronDown size={15} aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                className="sky-admin-icon-btn sky-btn-press"
                                title="Edit usulan"
                                aria-label={`Edit usulan ${d.f_nama || ''}`}
                                onClick={() => { setEditor(item); setEditorError(''); }}
                              >
                                <Pencil size={15} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="sky-admin-icon-btn is-danger sky-btn-press"
                                title="Hapus usulan"
                                aria-label={`Hapus usulan ${d.f_nama || ''}`}
                                disabled={deletingId === item.id}
                                onClick={() => setDeleteTarget(item)}
                              >
                                <Trash2 size={15} aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="sky-admin-detail-row" id={`submission-detail-${item.id}`}>
                            <td colSpan={7}>
                              <div className="sky-admin-detail-grid">
                                <div className="sky-admin-detail-sections">
                                  <DetailSection
                                    title="Data Pegawai"
                                    items={[
                                      ['Nama lengkap', d.f_nama],
                                      ['NIP', d.f_nip],
                                      ['Tempat, tanggal lahir', [d.f_tempat_lahir, d.f_tgllahir].filter(Boolean).join(', ')],
                                      ['Jenis kelamin', d.f_jenis_kelamin],
                                      ['Pendidikan', [d.f_pendidikan, d.f_jurusan].filter(Boolean).join(' - ')],
                                      ['Unit kerja / Satker', d.f_satker],
                                      ['Jenis usulan', jenisUsulan ? `${jenisUsulan} Tahun (${tierToRoman(jenisUsulan)})` : 'Belum dipilih']
                                    ]}
                                  />

                                  <DetailSection
                                    title="Pangkat, Jabatan & Rekam Jejak"
                                    items={[
                                      ['Pangkat', d.f_pangkat],
                                      ['Golongan / Ruang', d.f_golongan_ruang],
                                      ['TMT Pangkat', d.f_pangkat_tmt],
                                      ['Jabatan terakhir', d.f_jabatan_terakhir],
                                      ['TMT Jabatan', d.f_jabatan_tmt],
                                      ['TMT SK CPNS', d.f_sk_cpns_tmt],
                                      ['Tanda kehormatan sebelumnya', d.f_keppres_lama],
                                      ['Hukuman disiplin', d.f_hukuman_disiplin],
                                      ['CLTN', d.f_cltn]
                                    ]}
                                  />

                                  <div>
                                    <h4 className="sky-admin-detail-heading">
                                      Berkas Lampiran ({item.attachments ? item.attachments.length : 0})
                                    </h4>
                                    {item.attachments && item.attachments.length > 0 ? (
                                      <ul className="sky-admin-att-list">
                                        {item.attachments.map((attachment) => (
                                          <li className="sky-admin-att-item" key={attachment.field}>
                                            <div className="sky-admin-att-copy">
                                              <FileText size={16} color="var(--sky-navy)" aria-hidden="true" />
                                              <div style={{ minWidth: 0 }}>
                                                <div className="sky-admin-att-name">{attachment.label}</div>
                                                <div className="sky-admin-att-file">{attachment.name}</div>
                                              </div>
                                            </div>
                                            {attachment.url && (
                                              <a
                                                className="sky-admin-att-link"
                                                href={attachment.url}
                                                target="_blank"
                                                rel="noreferrer"
                                              >
                                                Lihat
                                              </a>
                                            )}
                                          </li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <p className="sky-admin-ops-sub" style={{ marginTop: '6px' }}>
                                        Belum ada berkas diunggah.
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <ReviewStatusPanel
                                  item={item}
                                  saving={savingReviewId === item.id}
                                  deleting={deletingId === item.id}
                                  onSave={(status, note) => handleSaveReviewStatus(item, status, note)}
                                  onEdit={() => { setEditor(item); setEditorError(''); }}
                                  onDelete={() => setDeleteTarget(item)}
                                />
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Add / Edit Submission Modal */}
      <Modal
        isOpen={Boolean(editor)}
        onClose={() => { if (!saving) setEditor(null); }}
        title={editor?.id ? 'Edit usulan final' : 'Tambah usulan final'}
        subtitle="Data yang disimpan langsung tercatat pada daftar verifikasi final Biro SDM."
        className="sky-dialog-overlay"
        boxClassName="sky-dialog-box sky-dialog-box--wide"
      >
        {editor && (
          <AdminSubmissionForm
            key={editor.id || 'new-submission'}
            submission={editor.id ? editor : null}
            error={editorError}
            saving={saving}
            onCancel={() => setEditor(null)}
            onSave={handleSaveSubmission}
          />
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => { if (!deletingId) setDeleteTarget(null); }}
        title="Hapus usulan final?"
        subtitle={
          deleteTarget
            ? `${deleteTarget.data?.f_nama || 'Usulan ini'} (NIP ${deleteTarget.data?.f_nip || '-'})`
            : ''
        }
        className="sky-dialog-overlay"
        boxClassName="sky-dialog-box sky-dialog-box--sm"
      >
        <div className="sky-dialog-body">
          <div className="sky-alert sky-alert--error">
            <span>
              Tindakan ini menghapus berkas usulan final dari daftar admin dan tidak dapat dibatalkan.
            </span>
          </div>
        </div>
        <div className="sky-dialog-footer">
          <button
            type="button"
            disabled={Boolean(deletingId)}
            onClick={() => setDeleteTarget(null)}
            className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={Boolean(deletingId)}
            onClick={executeDeleteSubmission}
            className="sky-btn-pill sky-btn-danger-solid sky-btn-press"
          >
            {deletingId ? 'Menghapus…' : 'Hapus usulan'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function AdminSubmissionForm({ submission, error, saving, onCancel, onSave }) {
  const [values, setValues] = useState(() => Object.fromEntries(
    ADMIN_FIELDS.map(({ name }) => [
      name,
      submission?.data?.[name] || (name === 'f_jenis' ? '10' : name === 'f_kepres_hilang' ? 'tidak' : '')
    ])
  ));
  const [files, setFiles] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave({ payload: values, files });
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
      <div className="sky-dialog-body">
        <div className="sky-admin-form-grid">
          {ADMIN_FIELDS.map((field) => {
            const isRequired =
              field.required ||
              (requiresKeppresCopy(values) && ['f_kepres_no', 'f_kepres_thn', 'f_kepres_jenis'].includes(field.name));
            const inputId = `admin-form-${field.name}`;
            const isFull = field.type === 'textarea';
            return (
              <div className={`sky-field${isFull ? ' sky-field--full' : ''}`} key={field.name}>
                <label htmlFor={inputId} className="sky-label">
                  {field.label}
                  {isRequired && <span className="sky-req">*</span>}
                </label>
                {field.type === 'select' ? (
                  <select
                    id={inputId}
                    name={field.name}
                    required={isRequired}
                    value={values[field.name]}
                    onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                    className="sky-select"
                  >
                    <option value="">Pilih</option>
                    {field.options.filter(Boolean).map((option) => (
                      <option value={option} key={option}>
                        {field.name === 'f_jenis' || field.name === 'f_kepres_jenis' ? `${option} Tahun` : option}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea
                    id={inputId}
                    name={field.name}
                    rows={2}
                    required={isRequired}
                    value={values[field.name]}
                    onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                    className="sky-textarea"
                  />
                ) : (
                  <input
                    id={inputId}
                    name={field.name}
                    type={field.type || 'text'}
                    inputMode={field.name === 'f_nip' ? 'numeric' : undefined}
                    maxLength={field.maxLength}
                    required={isRequired}
                    value={values[field.name]}
                    onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                    className={`sky-input${field.name === 'f_nip' ? ' sky-num-tabular' : ''}`}
                  />
                )}
              </div>
            );
          })}

          {ADMIN_ATTACHMENTS.filter((attachment) => attachment.name !== 'f_keppres_file' || requiresKeppresCopy(values)).map((attachment) => {
            const reqAttachment =
              attachment.name !== 'f_keppres_file'
                ? !submission
                : (!submission && requiresKeppresCopy(values)) ||
                  (submission && requiresKeppresCopy(values) && !submission.attachments?.some((file) => file.field === attachment.name));
            const fileId = `admin-file-${attachment.name}`;
            return (
              <div className="sky-field sky-admin-file-box" key={attachment.name}>
                <label htmlFor={fileId} className="sky-label" style={{ marginBottom: 0 }}>
                  {attachment.label}
                  {reqAttachment && <span className="sky-req">*</span>}
                </label>
                {submission?.data?.[attachment.name] && (
                  <span className="sky-field-hint" style={{ marginTop: 0 }}>
                    Berkas saat ini: <strong>{submission.data[attachment.name]}</strong>
                  </span>
                )}
                <input
                  id={fileId}
                  name={attachment.name}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  required={reqAttachment}
                  onChange={(event) => setFiles((current) => ({ ...current, [attachment.name]: event.target.files?.[0] || null }))}
                  style={{ fontSize: '13px' }}
                />
              </div>
            );
          })}
        </div>

        {error && (
          <p className="sky-alert sky-alert--error" role="alert" style={{ marginTop: '16px' }}>
            {error}
          </p>
        )}
      </div>

      <div className="sky-dialog-footer">
        <button
          type="button"
          className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
          onClick={onCancel}
          disabled={saving}
        >
          Batal
        </button>
        <button
          type="submit"
          className="sky-btn-pill sky-btn-gold sky-btn-primary-lift"
          disabled={saving}
        >
          {saving ? 'Menyimpan…' : submission ? 'Simpan perubahan' : 'Buat usulan final'}
        </button>
      </div>
    </form>
  );
}

function ReviewStatusPanel({ item, saving, deleting, onSave, onEdit, onDelete }) {
  const [reviewStatus, setReviewStatus] = React.useState(getReviewStatus(item));
  const [reviewNote, setReviewNote] = React.useState(item.review_note || '');
  const [error, setError] = React.useState('');
  const [savedMessage, setSavedMessage] = React.useState('');

  React.useEffect(() => {
    setReviewStatus(getReviewStatus(item));
    setReviewNote(item.review_note || '');
  }, [item.review_status, item.review_note]);

  const submit = async (event) => {
    event.preventDefault();
    setSavedMessage('');
    if (reviewStatus === 'ditolak' && !reviewNote.trim()) {
      setError('Alasan penolakan wajib diisi.');
      return;
    }
    setError('');
    try {
      await onSave(reviewStatus, reviewStatus === 'terkirim' ? '' : reviewNote.trim());
      setSavedMessage('Status tersimpan. Pengaju dapat melihat pembaruan ini.');
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  return (
    <form className="sky-admin-review-card" onSubmit={submit} noValidate>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <h3 className="sky-admin-detail-heading" style={{ fontSize: '19px' }}>
          Keputusan Verifikasi Admin
        </h3>
        <span className={`sky-status-badge sky-status-badge--${getReviewStatus(item)}`}>
          {REVIEW_STATUS_LABELS[getReviewStatus(item)]}
        </span>
      </div>

      <div>
        <label htmlFor={`review-status-${item.id}`} className="sky-label">
          Ubah status review
        </label>
        <select
          id={`review-status-${item.id}`}
          name={`review_status_${item.id}`}
          value={reviewStatus}
          onChange={(event) => { setReviewStatus(event.target.value); setSavedMessage(''); }}
          className="sky-select"
        >
          {Object.entries(REVIEW_STATUS_LABELS).map(([value, label]) => (
            <option value={value} key={value}>{label}</option>
          ))}
        </select>
      </div>

      {reviewStatus !== 'terkirim' && (
        <div>
          <label htmlFor={`review-note-${item.id}`} className="sky-label">
            {reviewStatus === 'ditolak' ? 'Alasan penolakan' : 'Catatan review (opsional)'}
            {reviewStatus === 'ditolak' && <span className="sky-req">*</span>}
          </label>
          <textarea
            id={`review-note-${item.id}`}
            name={`review_note_${item.id}`}
            rows={3}
            maxLength={1000}
            required={reviewStatus === 'ditolak'}
            value={reviewNote}
            onChange={(event) => { setReviewNote(event.target.value); setSavedMessage(''); }}
            placeholder="Tuliskan catatan verifikasi atau alasan penolakan yang akan terlihat oleh pengaju..."
            className="sky-textarea"
          />
        </div>
      )}

      {error && (
        <p className="sky-admin-feedback is-err" role="alert">{error}</p>
      )}
      {savedMessage && (
        <p className="sky-admin-feedback is-ok" role="status">{savedMessage}</p>
      )}

      <div className="sky-admin-review-actions">
        <button
          type="submit"
          disabled={saving}
          className="sky-btn-pill sky-btn-gold sky-btn-primary-lift"
        >
          {saving ? 'Menyimpan…' : 'Simpan status'}
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
        >
          <Pencil size={14} aria-hidden="true" />
          <span>Ubah data</span>
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          className="sky-btn-pill sky-btn-danger-outline sky-btn-press"
        >
          <Trash2 size={14} aria-hidden="true" />
          <span>Hapus</span>
        </button>
      </div>
    </form>
  );
}

function DetailSection({ title, items }) {
  return (
    <div>
      <h4 className="sky-admin-detail-heading">{title}</h4>
      <dl className="sky-admin-dl">
        {items.map(([label, value]) => (
          <div className="sky-admin-dl-item" key={label}>
            <dt>{label}</dt>
            <dd>{value || '-'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
