import React, { useState, useEffect, useRef, useMemo } from 'react';
import { api, buildSummaryText } from '../../api/client';
import { Check, Clock, AlertCircle } from 'lucide-react';

const STORAGE_KEY = 'satyalancana-2026-form';

const INITIAL_DATA = {
  f_nama: '',
  f_tempat_lahir: '',
  f_tgllahir: '',
  f_nip: '',
  f_nip_lama: '',
  f_pendidikan: '',
  f_jurusan: '',
  f_pangkat: '',
  f_golongan_ruang: '',
  f_pangkat_tmt: '',
  f_jabatan_terakhir: '',
  f_jabatan_tmt: '',
  f_jenis_kelamin: '',
  f_satker: '',
  f_jenis: '10',
  f_ijazah_file: '',
  f_sk_cpns_file: '',
  f_sk_cpns_tmt: '',
  f_sk_pangkat_file: '',
  f_sk_jabatan_file: '',
  f_keppres_lama: '',
  f_hukuman_disiplin: '',
  f_cltn: '',
  f_kepres_no: '',
  f_kepres_thn: '',
  f_kepres_jenis: '',
  f_kepres_hilang: 'tidak'
};

const REQUIRED_KEYS = [
  'f_nama', 'f_tempat_lahir', 'f_tgllahir', 'f_nip', 'f_pendidikan', 'f_jurusan',
  'f_pangkat', 'f_golongan_ruang', 'f_pangkat_tmt', 'f_jabatan_terakhir', 'f_jabatan_tmt',
  'f_jenis_kelamin', 'f_ijazah_file', 'f_sk_cpns_file', 'f_sk_cpns_tmt',
  'f_sk_pangkat_file', 'f_sk_jabatan_file', 'f_keppres_lama', 'f_hukuman_disiplin', 'f_cltn'
];

export default function FormulirUsulan({ formData, setFormData, onOpenLetter }) {
  const [submissionStatus, setSubmissionStatus] = useState('draft');
  const [saveMsg, setSaveMsg] = useState('');
  const [formHint, setFormHint] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const saveTimeoutRef = useRef(null);

  // Load from local storage or server initially
  useEffect(() => {
    let savedLocal = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) savedLocal = JSON.parse(raw);
    } catch {}

    api.getMySubmission()
      .then((serverRes) => {
        if (serverRes && serverRes.data) {
          setFormData((prev) => ({ ...prev, ...serverRes.data }));
          setSubmissionStatus(serverRes.data.status || 'draft');
        } else if (savedLocal) {
          setFormData((prev) => ({ ...prev, ...savedLocal }));
        }
      })
      .catch(() => {
        if (savedLocal) setFormData((prev) => ({ ...prev, ...savedLocal }));
      });
  }, [setFormData]);

  // Flash save notification
  const flashSave = (msg) => {
    setSaveMsg(msg);
    setTimeout(() => setSaveMsg(''), 2000);
  };

  // Sync to server debounced
  const syncToServer = (dataToSave) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    } catch {}

    clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await api.saveMySubmission(dataToSave, 'draft');
        flashSave('Tersimpan otomatis');
      } catch (err) {
        // Fallback to local save message
        flashSave('Tersimpan di perangkat');
      }
    }, 600);
  };

  const handleChange = async (e) => {
    const { id, name, value, type, files } = e.target;
    const fieldId = id || name;

    let newValue = value;
    if (type === 'file') {
      const file = files && files[0];
      if (!file) return;
      setSubmissionStatus('draft');
      setUploadingField(fieldId);
      try {
        const saved = await api.uploadAttachment(fieldId, file);
        setFormData((prev) => ({ ...prev, ...(saved.data || {}) }));
      } catch (err) {
        alert(err.message || 'Gagal mengunggah file.');
      } finally {
        setUploadingField('');
      }
      return;
    }

    setFormData((prev) => {
      const updated = { ...prev, [fieldId]: newValue };
      syncToServer(updated);
      return updated;
    });
    setSubmissionStatus('draft');
  };

  // Calculate completion percentage
  const { progressPct, cardStatus } = useMemo(() => {
    const filledCount = REQUIRED_KEYS.filter((k) => formData[k] && String(formData[k]).trim() !== '').length;
    const pct = Math.round((filledCount / REQUIRED_KEYS.length) * 100);

    const checkCard = (keys) => keys.every((k) => formData[k] && String(formData[k]).trim() !== '');

    return {
      progressPct: pct,
      cardStatus: {
        pegawai: checkCard(['f_nama', 'f_tempat_lahir', 'f_tgllahir', 'f_nip', 'f_pendidikan', 'f_jurusan']),
        pangkat: checkCard(['f_pangkat', 'f_golongan_ruang', 'f_pangkat_tmt', 'f_jabatan_terakhir', 'f_jabatan_tmt', 'f_jenis_kelamin']),
        lampiran: checkCard(['f_ijazah_file', 'f_sk_cpns_file', 'f_sk_cpns_tmt', 'f_sk_pangkat_file', 'f_sk_jabatan_file']),
        rekamJejak: checkCard(['f_keppres_lama', 'f_hukuman_disiplin', 'f_cltn'])
      }
    };
  }, [formData]);

  const handleSaveDraft = async () => {
    clearTimeout(saveTimeoutRef.current);
    setSubmissionStatus('draft');
    try {
      await api.saveMySubmission(formData, 'draft');
      flashSave('Draf berhasil disimpan');
    } catch {
      flashSave('Tersimpan di perangkat');
    }
  };

  const handleSubmit = async () => {
    const missing = REQUIRED_KEYS.filter((k) => !formData[k] || String(formData[k]).trim() === '');
    if (missing.length > 0) {
      alert(`Mohon lengkapi seluruh isian wajib (${missing.length} data belum terisi) sebelum mengirim ke admin.`);
      const firstMissing = document.getElementById(missing[0]);
      if (firstMissing) firstMissing.focus();
      return;
    }

    setIsSubmitting(true);
    clearTimeout(saveTimeoutRef.current);
    try {
      await api.saveMySubmission(formData, 'submitted');
      setSubmissionStatus('submitted');
      setFormHint('Usulan berhasil dikirim ke Admin ATR/BPN.');
      flashSave('Usulan terkirim!');
    } catch (err) {
      alert(err.message || 'Gagal mengirim usulan. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Kosongkan seluruh isian formulir ini? Tindakan ini tidak dapat dibatalkan.')) {
      return;
    }

    clearTimeout(saveTimeoutRef.current);
    setFormData(INITIAL_DATA);
    setSubmissionStatus('draft');
    setFormHint('');
    try {
      localStorage.removeItem(STORAGE_KEY);
      await api.deleteMySubmission();
    } catch {}
    flashSave('Formulir dikosongkan');
  };

  const handleExportSummary = () => {
    const text = buildSummaryText(formData);
    const filename = `ringkasan-satyalancana-${formData.f_nip || 'draft'}.txt`;
    api.saveTextFile(filename, text);
  };

  return (
    <section id="formulir">
      <div className="container">
        <div className="section-head">
          <h2>Formulir pendataan berkas usulan</h2>
          <p>
            Isi data pegawai dan lampiran. Draf tersimpan otomatis dan mengisi pratinjau surat.
          </p>
        </div>

        <div className="progress-wrap">
          <span className="progress-pct">{progressPct}%</span>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <span className={`status-badge ${submissionStatus}`}>
            {submissionStatus === 'submitted' ? (
              <>
                <Check size={14} /> Terkirim ke admin
              </>
            ) : (
              <>
                <Clock size={14} /> Draf — belum dikirim
              </>
            )}
          </span>
          <span className={`save-msg ${saveMsg ? 'show' : ''}`} aria-live="polite">{saveMsg}</span>
          <div className="progress-note">
            Kelengkapan formulir, bukan status verifikasi.
          </div>
        </div>

        <form id="mainForm" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
          <div className="form-grid-cards">
            {/* Card 1: Data DRH Pegawai */}
            <div className="form-card">
              <div className="form-card-head">
                <h3>Data DRH pegawai yang diusulkan</h3>
                <span className={`status-dot ${cardStatus.pegawai ? 'filled' : ''}`} />
              </div>
              <div className="form-card-body">
                <div className="field">
                  <label htmlFor="f_nama">Nama lengkap *</label>
                  <input
                    id="f_nama"
                    name="f_nama"
                    type="text"
                    autoComplete="name"
                    maxLength={200}
                    placeholder="Nama sesuai KTP"
                    value={formData.f_nama || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_tempat_lahir">Tempat lahir *</label>
                  <input
                    id="f_tempat_lahir"
                    type="text"
                    maxLength={200}
                    placeholder="Kota/kabupaten lahir"
                    value={formData.f_tempat_lahir || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_tgllahir">Tanggal lahir *</label>
                  <input
                    id="f_tgllahir"
                    type="date"
                    value={formData.f_tgllahir || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_nip">NIP (18 digit) *</label>
                  <input
                    id="f_nip"
                    type="text"
                    maxLength={18}
                    inputMode="numeric"
                    placeholder="18 digit NIP"
                    value={formData.f_nip || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_nip_lama">
                    NIP lama <span className="field-note">(jika ada)</span>
                  </label>
                  <input
                    id="f_nip_lama"
                    type="text"
                    maxLength={18}
                    inputMode="numeric"
                    placeholder="NIP lama bila ada"
                    value={formData.f_nip_lama || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_pendidikan">Pendidikan terakhir *</label>
                  <select
                    id="f_pendidikan"
                    value={formData.f_pendidikan || ''}
                    onChange={handleChange}
                  >
                    <option value="">Pilih pendidikan</option>
                    <option>SD</option>
                    <option>SMP</option>
                    <option>SMA</option>
                    <option>D3</option>
                    <option>S1</option>
                    <option>S2</option>
                    <option>S3</option>
                  </select>
                </div>
                <div className="field field-wide">
                  <label htmlFor="f_jurusan">Jurusan *</label>
                  <input
                    id="f_jurusan"
                    type="text"
                    maxLength={200}
                    placeholder="Contoh: Ilmu Hukum / Manajemen"
                    value={formData.f_jurusan || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            {/* Card 2: Pangkat & Jabatan */}
            <div className="form-card">
              <div className="form-card-head">
                <h3>Pangkat, jabatan, dan TMT</h3>
                <span className={`status-dot ${cardStatus.pangkat ? 'filled' : ''}`} />
              </div>
              <div className="form-card-body">
                <div className="field">
                  <label htmlFor="f_pangkat">Pangkat *</label>
                  <input
                    id="f_pangkat"
                    type="text"
                    placeholder="Contoh: Penata Tk. I"
                    value={formData.f_pangkat || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_golongan_ruang">Golongan ruang *</label>
                  <select
                    id="f_golongan_ruang"
                    value={formData.f_golongan_ruang || ''}
                    onChange={handleChange}
                  >
                    <option value="">Pilih golongan</option>
                    <option>I/a</option><option>I/b</option><option>I/c</option><option>I/d</option>
                    <option>II/a</option><option>II/b</option><option>II/c</option><option>II/d</option>
                    <option>III/a</option><option>III/b</option><option>III/c</option><option>III/d</option>
                    <option>IV/a</option><option>IV/b</option><option>IV/c</option><option>IV/d</option><option>IV/e</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="f_pangkat_tmt">TMT pangkat/golongan *</label>
                  <input
                    id="f_pangkat_tmt"
                    type="date"
                    value={formData.f_pangkat_tmt || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_jabatan_terakhir">Nama jabatan terakhir *</label>
                  <input
                    id="f_jabatan_terakhir"
                    type="text"
                    placeholder="Contoh: Kepala Seksi"
                    value={formData.f_jabatan_terakhir || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_jabatan_tmt">TMT jabatan terakhir *</label>
                  <input
                    id="f_jabatan_tmt"
                    type="date"
                    value={formData.f_jabatan_tmt || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label>Jenis kelamin *</label>
                  <div className="choice-group">
                    <label>
                      <input
                        type="radio"
                        name="f_jenis_kelamin"
                        value="Pria"
                        checked={formData.f_jenis_kelamin === 'Pria'}
                        onChange={handleChange}
                      />
                      Pria
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="f_jenis_kelamin"
                        value="Wanita"
                        checked={formData.f_jenis_kelamin === 'Wanita'}
                        onChange={handleChange}
                      />
                      Wanita
                    </label>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="f_satker">Unit Kerja / Satker</label>
                  <input
                    id="f_satker"
                    type="text"
                    placeholder="Contoh: Kantor Pertanahan Kab. Bogor"
                    value={formData.f_satker || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_jenis">Jenis Usulan Satyalancana</label>
                  <select
                    id="f_jenis"
                    value={formData.f_jenis || '10'}
                    onChange={handleChange}
                  >
                    <option value="10">10 Tahun</option>
                    <option value="20">20 Tahun</option>
                    <option value="30">30 Tahun</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Card 3: Lampiran Berkas Pendukung */}
            <div className="form-card">
              <div className="form-card-head">
                <h3>Lampiran berkas pendukung</h3>
                <span className={`status-dot ${cardStatus.lampiran ? 'filled' : ''}`} />
              </div>
              <div className="form-card-body">
                <div className="field field-wide">
                  <label htmlFor="f_ijazah_file">Ijazah terakhir *</label>
                  <div className="file-upload">
                    <input
                      id="f_ijazah_file"
                      type="file"
                      accept=".pdf,.jpg,.jpeg"
                      onChange={handleChange}
                    />
                    <span className={`file-status ${formData.f_ijazah_file ? 'has-file' : ''}`}>
                      {uploadingField === 'f_ijazah_file' ? 'Mengunggah...' : (formData.f_ijazah_file || 'Belum ada file')}
                    </span>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="f_sk_cpns_file">SK CPNS *</label>
                  <div className="file-upload">
                    <input
                      id="f_sk_cpns_file"
                      type="file"
                      accept=".pdf"
                      onChange={handleChange}
                    />
                    <span className={`file-status ${formData.f_sk_cpns_file ? 'has-file' : ''}`}>
                      {uploadingField === 'f_sk_cpns_file' ? 'Mengunggah...' : (formData.f_sk_cpns_file || 'Belum ada file')}
                    </span>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="f_sk_cpns_tmt">TMT SK CPNS *</label>
                  <input
                    id="f_sk_cpns_tmt"
                    type="date"
                    value={formData.f_sk_cpns_tmt || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f_sk_pangkat_file">SK Pangkat Terakhir *</label>
                  <div className="file-upload">
                    <input
                      id="f_sk_pangkat_file"
                      type="file"
                      accept=".pdf"
                      onChange={handleChange}
                    />
                    <span className={`file-status ${formData.f_sk_pangkat_file ? 'has-file' : ''}`}>
                      {uploadingField === 'f_sk_pangkat_file' ? 'Mengunggah...' : (formData.f_sk_pangkat_file || 'Belum ada file')}
                    </span>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="f_sk_jabatan_file">SK Jabatan Terakhir *</label>
                  <div className="file-upload">
                    <input
                      id="f_sk_jabatan_file"
                      type="file"
                      accept=".pdf"
                      onChange={handleChange}
                    />
                    <span className={`file-status ${formData.f_sk_jabatan_file ? 'has-file' : ''}`}>
                      {uploadingField === 'f_sk_jabatan_file' ? 'Mengunggah...' : (formData.f_sk_jabatan_file || 'Belum ada file')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 4: Rekam Jejak */}
            <div className="form-card">
              <div className="form-card-head">
                <h3>Catatan rekam jejak</h3>
                <span className={`status-dot ${cardStatus.rekamJejak ? 'filled' : ''}`} />
              </div>
              <div className="form-card-body">
                <div className="field field-wide">
                  <label htmlFor="f_keppres_lama">Tanda kehormatan yang sudah dimiliki *</label>
                  <textarea
                    id="f_keppres_lama"
                    maxLength={1000}
                    placeholder="Nomor dan tanggal Keppres sebelumnya (atau tulis 'Tidak ada')"
                    value={formData.f_keppres_lama || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field field-wide">
                  <label htmlFor="f_hukuman_disiplin">Hukuman disiplin *</label>
                  <textarea
                    id="f_hukuman_disiplin"
                    maxLength={1000}
                    placeholder="Jenis, nomor, TMT sanksi (atau tulis 'Tidak ada')"
                    value={formData.f_hukuman_disiplin || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="field field-wide">
                  <label htmlFor="f_cltn">Cuti di Luar Tanggungan Negara (CLTN) *</label>
                  <textarea
                    id="f_cltn"
                    maxLength={1000}
                    placeholder="Nomor dan TMT CLTN sampai selesai (atau tulis 'Tidak ada')"
                    value={formData.f_cltn || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Mengirim...' : 'Kirim usulan ke admin'}
            </button>
            <button
              type="button"
              className="btn btn-navy"
              onClick={handleSaveDraft}
            >
              Simpan draf
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleExportSummary}
            >
              Unduh ringkasan (.txt)
            </button>
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={handleReset}
            >
              Kosongkan formulir
            </button>
          </div>

          {formHint && <p id="formHint">{formHint}</p>}
        </form>
      </div>
    </section>
  );
}
