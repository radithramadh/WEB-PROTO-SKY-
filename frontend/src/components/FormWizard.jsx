import React, { useState, useEffect, useRef, useMemo } from 'react';
import { api } from '../api/client';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  RotateCcw,
  Save,
  Send,
  Upload,
} from 'lucide-react';
import DRHPreview from './DRHPreview';
import Modal from './Modal';
import ScrollableTabList from './ScrollableTabList';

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
  f_keppres_file: '',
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

const requiresKeppresCopy = (data) => data.f_kepres_hilang === 'ya';
const getRequiredKeys = (data) => [
  ...REQUIRED_KEYS,
  ...(requiresKeppresCopy(data) ? ['f_kepres_no', 'f_kepres_thn', 'f_kepres_jenis', 'f_keppres_file'] : [])
];

const STEPS = [
  { id: 'personal', title: 'Data pribadi & pendidikan', shortTitle: 'Pribadi' },
  { id: 'rank', title: 'Pangkat, golongan & jabatan', shortTitle: 'Pangkat' },
  { id: 'history', title: 'Rekam jejak & piagam sebelumnya', shortTitle: 'Jejak' },
  { id: 'review', title: 'Ringkasan Lampiran I (DRH)', shortTitle: 'Ringkasan' },
  { id: 'success', title: 'Selesai', shortTitle: 'Selesai' }
];
const REVIEW_STATUS_LABELS = { terkirim: 'Terkirim', pending: 'Pending', ditolak: 'Ditolak' };

const fieldErrorProps = (fieldId, errors, extraId) => {
  const describedBy = [extraId, errors[fieldId] ? `${fieldId}-error` : ''].filter(Boolean).join(' ');
  return {
    ...(errors[fieldId] ? { 'aria-invalid': 'true' } : {}),
    ...(describedBy ? { 'aria-describedby': describedBy } : {})
  };
};

function FieldError({ fieldId, errors, children }) {
  return errors[fieldId]
    ? <p id={`${fieldId}-error`} className="sky-field-error">{children}</p>
    : null;
}

function getSavedStep() {
  try {
    const step = Number(localStorage.getItem(`${STORAGE_KEY}-step`));
    return Number.isInteger(step) && step >= 0 && step <= 3 ? step : 0;
  } catch { return 0; }
}

function SkyUploadField({
  id,
  label,
  hint,
  accept = '.pdf',
  value,
  uploadingField,
  errors,
  errorText = 'Unggah berkas dalam format PDF',
  onChange,
}) {
  const inputRef = useRef(null);
  const isUploading = uploadingField === id;
  const hasError = Boolean(errors[id]);
  const hasFile = Boolean(value);
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div
      className={`sky-upload-box${hasError ? ' is-error' : hasFile ? ' is-uploaded' : ''}`}
    >
      <div className="sky-upload-row">
        <div className="sky-upload-info">
          <div className="sky-upload-title">
            {label} <span className="sky-req" aria-hidden="true">*</span>
          </div>
          {hint && (
            <p id={hintId} className="sky-upload-hint">
              {hint}
            </p>
          )}
          {isUploading ? (
            <p className="sky-upload-hint" role="status">Mengunggah berkas…</p>
          ) : hasFile ? (
            <div className="sky-upload-meta">
              <FileText size={16} aria-hidden="true" />
              <span>{value}</span>
            </div>
          ) : null}
        </div>

        <div className="sky-upload-actions">
          <input
            ref={inputRef}
            id={id}
            name={id}
            type="file"
            accept={accept}
            onChange={(e) => {
              onChange(e);
              e.target.value = '';
            }}
            disabled={isUploading}
            className="sky-sr-only"
            tabIndex={-1}
            {...fieldErrorProps(id, errors, hint ? hintId : undefined)}
          />
          <button
            id={`upload-btn-${id}`}
            type="button"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            aria-invalid={hasError ? 'true' : undefined}
            aria-describedby={[hint ? hintId : '', hasError ? errorId : ''].filter(Boolean).join(' ') || undefined}
            className="sky-btn-pill sky-btn-outline-navy sky-btn-outline-navy--invert sky-btn-press"
          >
            <Upload size={15} aria-hidden="true" />
            <span>{isUploading ? 'Mengunggah…' : hasFile ? 'Ganti berkas' : 'Unggah'}</span>
          </button>
        </div>
      </div>

      <FieldError fieldId={id} errors={errors}>{errorText}</FieldError>
    </div>
  );
}

export default function FormWizard({ formData, setFormData, onPreviewFull }) {
  const [currentStep, setCurrentStep] = useState(getSavedStep);
  const [hasSwitchedStep, setHasSwitchedStep] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState('draft');
  const [reviewStatus, setReviewStatus] = useState('terkirim');
  const [reviewNote, setReviewNote] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [saveConfirmed, setSaveConfirmed] = useState(false);
  const [formHint, setFormHint] = useState('');
  const [actionError, setActionError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const saveTimeoutRef = useRef(null);
  const msgTimeoutRef = useRef(null);
  const saveIconTimerRef = useRef(null);
  const stepRef = useRef(null);
  const stepperRef = useRef(null);
  const validationFocusRef = useRef(null);
  const previousStepRef = useRef(currentStep);
  const userInteractedRef = useRef(false);
  const editedFieldsRef = useRef(new Set());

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
          setFormData((prev) => {
            const merged = { ...prev, ...serverRes.data };
            editedFieldsRef.current.forEach((field) => {
              merged[field] = prev[field];
            });
            return merged;
          });
          const savedStatus = serverRes.data.status || 'draft';
          if (!userInteractedRef.current) {
            setSubmissionStatus(savedStatus);
            if (savedStatus === 'submitted') setCurrentStep(4);
          }
          setReviewStatus(serverRes.review_status || 'terkirim');
          setReviewNote(serverRes.review_note || '');
        } else if (savedLocal) {
          setFormData((prev) => {
            const merged = { ...prev, ...savedLocal };
            editedFieldsRef.current.forEach((field) => {
              merged[field] = prev[field];
            });
            return merged;
          });
        }
      })
      .catch(() => {
        if (savedLocal) {
          setFormData((prev) => {
            const merged = { ...prev, ...savedLocal };
            editedFieldsRef.current.forEach((field) => {
              merged[field] = prev[field];
            });
            return merged;
          });
        }
      });
  }, [setFormData]);

  useEffect(() => {
    try {
      if (currentStep <= 3) localStorage.setItem(`${STORAGE_KEY}-step`, String(currentStep));
      else localStorage.setItem(`${STORAGE_KEY}-step`, '4');
    } catch {}
  }, [currentStep]);

  useEffect(() => {
    return () => {
      clearTimeout(saveTimeoutRef.current);
      clearTimeout(msgTimeoutRef.current);
      clearTimeout(saveIconTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (submissionStatus !== 'submitted') return undefined;
    const refreshReviewStatus = () => {
      api.getMySubmission()
        .then((submission) => {
          if (!submission) return;
          setReviewStatus(submission.review_status || 'terkirim');
          setReviewNote(submission.review_note || '');
        })
        .catch(() => {});
    };
    const timer = setInterval(refreshReviewStatus, 15000);
    return () => clearInterval(timer);
  }, [submissionStatus]);

  useEffect(() => {
    const stepChanged = previousStepRef.current !== currentStep;
    previousStepRef.current = currentStep;
    const fieldId = validationFocusRef.current;
    if (fieldId) {
      const field =
        document.getElementById(`upload-btn-${fieldId}`) ||
        document.getElementById(fieldId) ||
        document.querySelector(`[name="${fieldId}"]`);
      if (field) {
        field.focus();
        validationFocusRef.current = null;
      }
    } else if (stepChanged && userInteractedRef.current) {
      const heading = stepRef.current?.querySelector('#form-step-heading');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }, [currentStep, validationErrors]);

  const flashSave = (msg) => {
    setSaveMsg(msg);
    clearTimeout(msgTimeoutRef.current);
    msgTimeoutRef.current = setTimeout(() => setSaveMsg(''), 2400);
  };

  const triggerSaveConfirmed = () => {
    setSaveConfirmed(true);
    clearTimeout(saveIconTimerRef.current);
    saveIconTimerRef.current = setTimeout(() => setSaveConfirmed(false), 1800);
  };

  const syncToServer = (dataToSave) => {
    let savedOnDevice = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
      savedOnDevice = true;
    } catch {}

    clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await api.saveMySubmission(dataToSave, 'draft');
        flashSave('Tersimpan otomatis');
      } catch {
        flashSave(savedOnDevice
          ? 'Tersimpan di perangkat. Sinkronisasi gagal, periksa koneksi.'
          : 'Draf gagal disimpan. Periksa koneksi dan coba lagi.');
      }
    }, 600);
  };

  const handleChange = async (e) => {
    const { id, name, value, type, files } = e.target;
    const fieldId = type === 'radio' ? (name || id) : (id || name);
    userInteractedRef.current = true;
    editedFieldsRef.current.add(fieldId);

    if (type === 'file') {
      const file = files && files[0];
      if (!file) return;
      setSubmissionStatus('draft');
      setUploadingField(fieldId);
      setActionError('');
      try {
        const saved = await api.uploadAttachment(fieldId, file);
        setFormData((prev) => {
          const merged = { ...prev, ...(saved.data || {}) };
          editedFieldsRef.current.forEach((field) => {
            if (field !== fieldId) merged[field] = prev[field];
          });
          return merged;
        });
        setValidationErrors((prev) => {
          if (!prev[fieldId]) return prev;
          const next = { ...prev };
          delete next[fieldId];
          return next;
        });
        flashSave('Berkas terunggah');
      } catch (err) {
        setActionError(err.message || 'Berkas belum dapat diunggah. Periksa koneksi dan ukuran berkas (maks. 10 MB), lalu coba lagi.');
      } finally {
        setUploadingField('');
      }
      return;
    }

    setFormData((prev) => {
      const updated = { ...prev, [fieldId]: value };
      syncToServer(updated);
      return updated;
    });
    setSubmissionStatus('draft');
    if (actionError) setActionError('');

    if (validationErrors[fieldId]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const { progressPct, stepCompletion } = useMemo(() => {
    const requiredKeys = getRequiredKeys(formData);
    const filledCount = requiredKeys.filter((k) => formData[k] && String(formData[k]).trim() !== '').length;
    const pct = Math.round((filledCount / requiredKeys.length) * 100);

    const checkFields = (fields) => fields.every((k) => formData[k] && String(formData[k]).trim() !== '');

    return {
      progressPct: pct,
      stepCompletion: {
        0: checkFields(['f_nama', 'f_tempat_lahir', 'f_tgllahir', 'f_nip', 'f_jenis_kelamin', 'f_pendidikan', 'f_jurusan', 'f_ijazah_file']),
        1: checkFields(['f_pangkat', 'f_golongan_ruang', 'f_pangkat_tmt', 'f_jabatan_terakhir', 'f_jabatan_tmt', 'f_sk_cpns_file', 'f_sk_cpns_tmt', 'f_sk_pangkat_file', 'f_sk_jabatan_file']),
        2: checkFields(['f_keppres_lama', 'f_hukuman_disiplin', 'f_cltn', ...(requiresKeppresCopy(formData) ? ['f_kepres_no', 'f_kepres_thn', 'f_kepres_jenis', 'f_keppres_file'] : [])]),
        3: pct === 100,
        4: submissionStatus === 'submitted'
      }
    };
  }, [formData, submissionStatus]);

  const goToStep = (nextStep) => {
    userInteractedRef.current = true;
    setHasSwitchedStep(true);
    setActionError('');
    setCurrentStep(nextStep);
  };

  const handleStepKeyDown = (event, index) => {
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % 4;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + 4) % 4;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = 3;
    else return;
    event.preventDefault();
    goToStep(next);
    stepperRef.current?.querySelectorAll('[role="tab"]')[next]?.focus();
  };

  const validateStep = (stepIndex) => {
    const stepFields = {
      0: ['f_nama', 'f_tempat_lahir', 'f_tgllahir', 'f_nip', 'f_jenis_kelamin', 'f_pendidikan', 'f_jurusan', 'f_ijazah_file'],
      1: ['f_pangkat', 'f_golongan_ruang', 'f_pangkat_tmt', 'f_jabatan_terakhir', 'f_jabatan_tmt', 'f_sk_cpns_file', 'f_sk_cpns_tmt', 'f_sk_pangkat_file', 'f_sk_jabatan_file'],
      2: ['f_keppres_lama', 'f_hukuman_disiplin', 'f_cltn', ...(requiresKeppresCopy(formData) ? ['f_kepres_no', 'f_kepres_thn', 'f_kepres_jenis', 'f_keppres_file'] : [])],
      3: getRequiredKeys(formData)
    };

    const fieldsToCheck = stepFields[stepIndex] || [];
    const errors = {};

    fieldsToCheck.forEach((field) => {
      if (!formData[field] || String(formData[field]).trim() === '') {
        errors[field] = true;
      }
    });

    setValidationErrors(errors);
    const firstInvalidField = Object.keys(errors)[0];
    if (firstInvalidField) {
      validationFocusRef.current = firstInvalidField;
      const targetStep = Object.entries(stepFields).find(([, keys]) => keys.includes(firstInvalidField))?.[0];
      if (targetStep !== undefined && Number(targetStep) !== currentStep) {
        setHasSwitchedStep(true);
        setCurrentStep(Number(targetStep));
      }
    } else {
      validationFocusRef.current = null;
    }
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      if (currentStep < 3 && !validateStep(currentStep)) {
        setActionError('Lengkapi seluruh kolom dan berkas wajib sebelum melanjutkan ke langkah berikutnya.');
        return;
      }
      goToStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      goToStep(currentStep - 1);
    }
  };

  const handleSaveDraft = async () => {
    userInteractedRef.current = true;
    clearTimeout(saveTimeoutRef.current);
    setSubmissionStatus('draft');
    let savedOnDevice = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
      savedOnDevice = true;
    } catch {}
    try {
      await api.saveMySubmission(formData, 'draft');
      flashSave('Draf tersimpan');
      triggerSaveConfirmed();
    } catch {
      flashSave(savedOnDevice
        ? 'Tersimpan di perangkat. Sinkronisasi gagal, periksa koneksi.'
        : 'Draf gagal disimpan. Periksa koneksi dan coba lagi.');
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    userInteractedRef.current = true;
    if (!validateStep(3)) {
      setActionError('Masih ada kolom atau berkas wajib yang belum dilengkapi. Lengkapi terlebih dahulu sebelum mengirim usulan.');
      return;
    }

    setIsSubmitting(true);
    setActionError('');
    clearTimeout(saveTimeoutRef.current);
    try {
      const submitted = await api.saveMySubmission(formData, 'submitted');
      setSubmissionStatus('submitted');
      setReviewStatus(submitted?.review_status || 'terkirim');
      setReviewNote(submitted?.review_note || '');
      setFormHint('Usulan terkirim ke Admin ATR/BPN.');
      flashSave('Usulan terkirim');
      window.dispatchEvent(new Event('submission:updated'));
      setHasSwitchedStep(true);
      setCurrentStep(4);
    } catch (err) {
      setActionError(err.message || 'Usulan gagal dikirim. Periksa koneksi dan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeReset = async () => {
    if (isResetting) return;
    setIsResetting(true);
    clearTimeout(saveTimeoutRef.current);
    setActionError('');
    try {
      await api.startNewSubmission();
      setFormData({ ...INITIAL_DATA });
      setSubmissionStatus('draft');
      setReviewStatus('terkirim');
      setReviewNote('');
      setFormHint('');
      setValidationErrors({});
      setHasSwitchedStep(true);
      setCurrentStep(0);
      userInteractedRef.current = false;
      editedFieldsRef.current.clear();
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event('submission:updated'));
      setResetDialogOpen(false);
      flashSave('Draf baru dimulai');
    } catch (err) {
      setResetDialogOpen(false);
      setActionError(err.message || 'Draf baru belum dapat dimulai. Periksa koneksi, lalu coba lagi.');
    } finally {
      setIsResetting(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <StepPersonalEducation
            formData={formData}
            onChange={handleChange}
            errors={validationErrors}
            uploadingField={uploadingField}
          />
        );
      case 1:
        return (
          <StepRank
            formData={formData}
            onChange={handleChange}
            errors={validationErrors}
            uploadingField={uploadingField}
          />
        );
      case 2:
        return (
          <StepHistory
            formData={formData}
            onChange={handleChange}
            errors={validationErrors}
            uploadingField={uploadingField}
          />
        );
      case 3:
        return <StepReview formData={formData} progressPct={progressPct} />;
      case 4:
        return (
          <StepSuccess
            formData={formData}
            reviewStatus={reviewStatus}
            reviewNote={reviewNote}
            onResetClick={() => setResetDialogOpen(true)}
            onPreviewFull={onPreviewFull}
          />
        );
      default:
        return null;
    }
  };

  const isLastStep = currentStep === 3;
  const isSuccess = currentStep === 4;
  const currentBadgeClass = submissionStatus === 'submitted' ? ` is-${reviewStatus}` : '';

  return (
    <form
      className="sky-form-root"
      id="pengajuan"
      aria-labelledby="form-launch-heading"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (isLastStep) handleSubmit();
        else if (!isSuccess) handleNext();
      }}
    >
      {/* Merged Folio Header & Dossier Step Tabs */}
      <div className="sky-folio-head">
        <div className="sky-folio-head-top">
          <div>
            <h2 id="form-launch-heading" className="sky-folio-title">
              Formulir usulan Satyalancana
            </h2>
            <p className="sky-folio-lead">
              Isi bertahap dari Data Pribadi, Pangkat &amp; Jabatan, Rekam Jejak, hingga Ringkasan. Draf tersimpan otomatis saat Anda mengisi dan hanya masuk ke Admin setelah dikirim.
            </p>
          </div>

          <div className="sky-progress-box">
            <div className="sky-progress-labels">
              <span className="sky-num-tabular">
                {isSuccess ? 'Usulan dikirim' : `Langkah ${currentStep + 1} dari 4`}
              </span>
              <span className="sky-progress-pct">{progressPct}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Kelengkapan formulir"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              aria-valuetext={`${progressPct}% terisi`}
              className="sky-progress-track"
            >
              <div
                className="sky-progress-fill"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>
        </div>

        {!isSuccess && (
          <div ref={stepperRef} className="sky-folio-tabs-gap">
            <ScrollableTabList aria-label="Langkah formulir usulan">
              {STEPS.slice(0, 4).map((step, idx) => {
                const isActive = idx === currentStep;
                const isCompleted = stepCompletion[idx];
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    id={`form-step-tab-${step.id}`}
                    aria-label={`Langkah ${idx + 1}: ${step.title}${isCompleted ? ' (lengkap)' : ''}`}
                    title={step.title}
                    aria-selected={isActive}
                    aria-current={isActive ? 'step' : undefined}
                    aria-controls="form-step-panel"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => goToStep(idx)}
                    onKeyDown={(event) => handleStepKeyDown(event, idx)}
                    disabled={submissionStatus === 'submitted'}
                    className="sky-tab"
                  >
                    <span className="sky-num-tabular">{idx + 1}.</span>
                    <span>{step.shortTitle}</span>
                    {isCompleted && (
                      <span className="sky-tab-check" aria-hidden="true">
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    )}
                  </button>
                );
              })}
            </ScrollableTabList>
          </div>
        )}
      </div>

      {/* Live Feedback Regions */}
      {(actionError || formHint) && (
        <div className="sky-feedback-wrap">
          <div role="alert" aria-atomic="true">
            {actionError && (
              <div className="sky-alert sky-alert--error">
                <AlertCircle size={17} className="sky-alert-icon" aria-hidden="true" />
                <span>{actionError}</span>
              </div>
            )}
          </div>
          <div role="status" aria-live="polite" aria-atomic="true">
            {formHint && (
              <div className="sky-alert sky-alert--success">
                <CheckCircle2 size={17} className="sky-alert-icon" aria-hidden="true" />
                <span>{formHint}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active Step Panel */}
      <div
        key={currentStep}
        ref={stepRef}
        id="form-step-panel"
        role="tabpanel"
        aria-labelledby={isSuccess ? 'form-step-heading' : `form-step-tab-${STEPS[currentStep].id}`}
        tabIndex={0}
        className={`sky-step-panel${hasSwitchedStep ? ' sky-panel-settle' : ''}`}
      >
        {renderStepContent()}
      </div>

      {/* Frosted Sticky Action Footer */}
      {!isSuccess && (
        <div className="sky-folio-actions">
          <div className="sky-folio-actions-row1">
            <div className="sky-folio-util-group">
              <button
                type="button"
                disabled={currentStep === 0}
                onClick={handlePrev}
                aria-label="Langkah sebelumnya"
                className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span className="sky-btn-label-sm">Sebelumnya</span>
              </button>

              <button
                type="button"
                onClick={handleSaveDraft}
                aria-label="Simpan draf sekarang"
                className="sky-btn-icon sky-btn-press sky-tooltip-trigger"
              >
                <span className="sky-icon-swap-wrap" aria-hidden="true">
                  <span className="sky-icon-swap-item" data-active={!saveConfirmed}>
                    <Save size={16} />
                  </span>
                  <span className="sky-icon-swap-item" data-active={saveConfirmed}>
                    <Check size={16} color="var(--sky-success)" />
                  </span>
                </span>
                <span aria-hidden="true" className="sky-tooltip-bubble">
                  {saveConfirmed ? 'Tersimpan' : 'Simpan draf'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onPreviewFull?.()}
                aria-label="Pratinjau surat Lampiran"
                className="sky-btn-icon sky-btn-press sky-tooltip-trigger"
              >
                <Eye size={16} aria-hidden="true" />
                <span aria-hidden="true" className="sky-tooltip-bubble">
                  Pratinjau surat
                </span>
              </button>
            </div>

            {!isLastStep ? (
              <button
                type="submit"
                className="sky-btn-pill sky-btn-gold sky-btn-primary-lift sky-folio-primary-cta"
              >
                <span>Simpan dan lanjut</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            ) : submissionStatus !== 'submitted' ? (
              <button
                type="submit"
                aria-disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="sky-btn-pill sky-btn-gold sky-btn-primary-lift sky-folio-primary-cta"
              >
                <Send size={16} aria-hidden="true" />
                <span>{isSubmitting ? 'Mengirim…' : 'Kirim usulan'}</span>
              </button>
            ) : null}
          </div>

          <div className="sky-folio-actions-row2">
            <button
              type="button"
              onClick={() => setResetDialogOpen(true)}
              className="sky-btn-pill sky-btn-danger-outline sky-btn-press sky-folio-reset-btn"
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Kosongkan &amp; mulai ulang</span>
            </button>

            <div className="sky-autosave-meta">
              <span className={`sky-status-pill${currentBadgeClass}`}>
                {submissionStatus === 'submitted' ? (
                  <>
                    {reviewStatus === 'terkirim' ? (
                      <Check size={13} aria-hidden="true" />
                    ) : (
                      <Clock size={13} aria-hidden="true" />
                    )}
                    <span>{REVIEW_STATUS_LABELS[reviewStatus] || 'Terkirim'}</span>
                  </>
                ) : (
                  <>
                    <Clock size={13} aria-hidden="true" />
                    <span>Draf</span>
                  </>
                )}
              </span>
              <span aria-live="polite" aria-atomic="true">
                {saveMsg || 'Draf otomatis aktif saat mengetik'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Form Reset */}
      <Modal
        isOpen={resetDialogOpen}
        onClose={() => !isResetting && setResetDialogOpen(false)}
        title="Kosongkan formulir dan mulai ulang?"
        subtitle={
          submissionStatus === 'submitted'
            ? 'Surat usulan yang sudah dikirim tetap tersimpan dengan status verifikasi masing-masing.'
            : 'Seluruh isian draf pada formulir aktif saat ini akan dikosongkan untuk memulai usulan baru.'
        }
        className="sky-dialog-overlay"
        boxClassName="sky-dialog-box sky-dialog-box--sm"
      >
        <div className="sky-dialog-body">
          <div className="sky-alert sky-alert--info">
            <AlertCircle size={17} className="sky-alert-icon" aria-hidden="true" />
            <span>
              Surat usulan yang telah Anda kirim sebelumnya <strong>tetap aman tercatat</strong> pada daftar status surat.
            </span>
          </div>
        </div>
        <div className="sky-dialog-footer">
          <button
            type="button"
            disabled={isResetting}
            onClick={() => setResetDialogOpen(false)}
            className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isResetting}
            onClick={executeReset}
            className="sky-btn-pill sky-btn-danger-solid sky-btn-press"
          >
            {isResetting ? 'Mengosongkan…' : 'Kosongkan draf'}
          </button>
        </div>
      </Modal>
    </form>
  );
}

// Step 1: Personal Data + Education
function StepPersonalEducation({ formData, onChange, errors, uploadingField }) {
  return (
    <div>
      <div className="sky-step-head">
        <h3 id="form-step-heading">Data pribadi &amp; pendidikan</h3>
        <p>Informasi dasar pegawai sesuai KTP/SK dan ijazah terakhir.</p>
      </div>

      <div className="sky-fields-grid">
        <div className="sky-field sky-field--span2">
          <label htmlFor="f_nama" className="sky-label">
            Nama lengkap<span className="sky-req">*</span>
          </label>
          <input
            id="f_nama"
            name="f_nama"
            type="text"
            autoComplete="name"
            maxLength={200}
            placeholder="Contoh: Budi Santoso, S.H."
            value={formData.f_nama || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_nama', errors)}
          />
          <FieldError fieldId="f_nama" errors={errors}>Masukkan nama lengkap beserta gelar</FieldError>
        </div>

        <div className="sky-field">
          <label htmlFor="f_nip" className="sky-label">
            NIP (18 digit)<span className="sky-req">*</span>
          </label>
          <input
            id="f_nip"
            name="f_nip"
            type="text"
            maxLength={18}
            inputMode="numeric"
            placeholder="Contoh: 198903152014021003"
            value={formData.f_nip || ''}
            onChange={onChange}
            className="sky-input sky-num-tabular"
            {...fieldErrorProps('f_nip', errors)}
          />
          <FieldError fieldId="f_nip" errors={errors}>Masukkan 18 digit NIP tanpa spasi</FieldError>
        </div>

        <div className="sky-field">
          <label htmlFor="f_tempat_lahir" className="sky-label">
            Tempat lahir<span className="sky-req">*</span>
          </label>
          <input
            id="f_tempat_lahir"
            name="f_tempat_lahir"
            type="text"
            autoComplete="address-level2"
            maxLength={200}
            placeholder="Contoh: Sleman"
            value={formData.f_tempat_lahir || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_tempat_lahir', errors)}
          />
          <FieldError fieldId="f_tempat_lahir" errors={errors}>Masukkan kota atau kabupaten tempat lahir</FieldError>
        </div>

        <div className="sky-field">
          <label htmlFor="f_tgllahir" className="sky-label">
            Tanggal lahir<span className="sky-req">*</span>
          </label>
          <input
            id="f_tgllahir"
            name="f_tgllahir"
            type="date"
            autoComplete="bday"
            value={formData.f_tgllahir || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_tgllahir', errors)}
          />
          <FieldError fieldId="f_tgllahir" errors={errors}>Pilih tanggal lahir sesuai SK</FieldError>
        </div>

        <div className="sky-field">
          <label htmlFor="f_nip_lama" className="sky-label">
            NIP lama <span className="sky-field-hint">(opsional)</span>
          </label>
          <input
            id="f_nip_lama"
            name="f_nip_lama"
            type="text"
            maxLength={18}
            inputMode="numeric"
            placeholder="Contoh: 010234567"
            value={formData.f_nip_lama || ''}
            onChange={onChange}
            className="sky-input sky-num-tabular"
          />
        </div>

        <fieldset
          className="sky-field sky-radio-fieldset"
          aria-describedby={errors.f_jenis_kelamin ? 'f_jenis_kelamin-error' : undefined}
          aria-invalid={errors.f_jenis_kelamin ? 'true' : undefined}
        >
          <legend className="sky-legend">
            Jenis kelamin<span className="sky-req">*</span>
          </legend>
          <div className="sky-radio-grid">
            {['Pria', 'Wanita'].map((jk) => {
              const checked = formData.f_jenis_kelamin === jk;
              return (
                <label
                  key={jk}
                  className="sky-radio-pill"
                  data-checked={checked ? 'true' : 'false'}
                  data-error={errors.f_jenis_kelamin ? 'true' : 'false'}
                >
                  <input
                    type="radio"
                    id={`f_jenis_kelamin-${jk.toLowerCase()}`}
                    name="f_jenis_kelamin"
                    value={jk}
                    checked={checked}
                    onChange={onChange}
                    {...fieldErrorProps('f_jenis_kelamin', errors)}
                  />
                  <span>{jk}</span>
                </label>
              );
            })}
          </div>
          <FieldError fieldId="f_jenis_kelamin" errors={errors}>Pilih jenis kelamin</FieldError>
        </fieldset>

        <div className="sky-subdivider">
          <span className="sky-subdivider-title">Pendidikan terakhir</span>
        </div>

        <div className="sky-field">
          <label htmlFor="f_pendidikan" className="sky-label">
            Jenjang pendidikan<span className="sky-req">*</span>
          </label>
          <select
            id="f_pendidikan"
            name="f_pendidikan"
            value={formData.f_pendidikan || ''}
            onChange={onChange}
            className="sky-select"
            {...fieldErrorProps('f_pendidikan', errors)}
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
          <FieldError fieldId="f_pendidikan" errors={errors}>Pilih jenjang pendidikan terakhir</FieldError>
        </div>

        <div className="sky-field sky-field--span2">
          <label htmlFor="f_jurusan" className="sky-label">
            Jurusan / Program Studi<span className="sky-req">*</span>
          </label>
          <input
            id="f_jurusan"
            name="f_jurusan"
            type="text"
            maxLength={200}
            placeholder="Contoh: Ilmu Hukum / Manajemen Pertanahan"
            value={formData.f_jurusan || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_jurusan', errors)}
          />
          <FieldError fieldId="f_jurusan" errors={errors}>Masukkan nama jurusan atau program studi</FieldError>
        </div>

        <div className="sky-field sky-field--full">
          <SkyUploadField
            id="f_ijazah_file"
            label="Ijazah terakhir (PDF)"
            hint="Format: PDF, maks. 10 MB."
            accept=".pdf"
            value={formData.f_ijazah_file}
            uploadingField={uploadingField}
            errors={errors}
            errorText="Unggah berkas ijazah terakhir dalam format PDF (maks. 10 MB)"
            onChange={onChange}
          />
        </div>
      </div>
    </div>
  );
}

// Step 2: Rank & Position
function StepRank({ formData, onChange, errors, uploadingField }) {
  return (
    <div>
      <div className="sky-step-head">
        <h3 id="form-step-heading">Pangkat, golongan &amp; jabatan</h3>
        <p>Informasi pangkat, golongan ruang, jabatan terakhir, serta lampiran SK resmi.</p>
      </div>

      <div className="sky-fields-grid">
        <div className="sky-field">
          <label htmlFor="f_pangkat" className="sky-label">
            Pangkat<span className="sky-req">*</span>
          </label>
          <input
            id="f_pangkat"
            name="f_pangkat"
            type="text"
            placeholder="Contoh: Penata Tk. I"
            value={formData.f_pangkat || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_pangkat', errors)}
          />
          <FieldError fieldId="f_pangkat" errors={errors}>Masukkan pangkat terakhir</FieldError>
        </div>

        <div className="sky-field">
          <label htmlFor="f_golongan_ruang" className="sky-label">
            Golongan ruang<span className="sky-req">*</span>
          </label>
          <select
            id="f_golongan_ruang"
            name="f_golongan_ruang"
            value={formData.f_golongan_ruang || ''}
            onChange={onChange}
            className="sky-select"
            {...fieldErrorProps('f_golongan_ruang', errors)}
          >
            <option value="">Pilih golongan</option>
            <option>I/a</option><option>I/b</option><option>I/c</option><option>I/d</option>
            <option>II/a</option><option>II/b</option><option>II/c</option><option>II/d</option>
            <option>III/a</option><option>III/b</option><option>III/c</option><option>III/d</option>
            <option>IV/a</option><option>IV/b</option><option>IV/c</option><option>IV/d</option><option>IV/e</option>
          </select>
          <FieldError fieldId="f_golongan_ruang" errors={errors}>Pilih golongan ruang</FieldError>
        </div>

        <div className="sky-field">
          <label htmlFor="f_pangkat_tmt" className="sky-label">
            TMT pangkat/golongan<span className="sky-req">*</span>
          </label>
          <input
            id="f_pangkat_tmt"
            name="f_pangkat_tmt"
            type="date"
            value={formData.f_pangkat_tmt || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_pangkat_tmt', errors)}
          />
          <FieldError fieldId="f_pangkat_tmt" errors={errors}>Pilih TMT pangkat atau golongan terakhir</FieldError>
        </div>

        <div className="sky-field sky-field--span2">
          <label htmlFor="f_jabatan_terakhir" className="sky-label">
            Nama jabatan terakhir<span className="sky-req">*</span>
          </label>
          <input
            id="f_jabatan_terakhir"
            name="f_jabatan_terakhir"
            type="text"
            placeholder="Contoh: Kepala Seksi Penataan dan Pemberdayaan"
            value={formData.f_jabatan_terakhir || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_jabatan_terakhir', errors)}
          />
          <FieldError fieldId="f_jabatan_terakhir" errors={errors}>Masukkan nama jabatan terakhir</FieldError>
        </div>

        <div className="sky-field">
          <label htmlFor="f_jabatan_tmt" className="sky-label">
            TMT jabatan terakhir<span className="sky-req">*</span>
          </label>
          <input
            id="f_jabatan_tmt"
            name="f_jabatan_tmt"
            type="date"
            value={formData.f_jabatan_tmt || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_jabatan_tmt', errors)}
          />
          <FieldError fieldId="f_jabatan_tmt" errors={errors}>Pilih TMT jabatan terakhir</FieldError>
        </div>

        <div className="sky-field sky-field--span2">
          <label htmlFor="f_satker" className="sky-label">
            Unit Kerja / Satker
          </label>
          <input
            id="f_satker"
            name="f_satker"
            type="text"
            placeholder="Contoh: Kantor Pertanahan Kab. Bogor"
            value={formData.f_satker || ''}
            onChange={onChange}
            className="sky-input"
          />
        </div>

        <div className="sky-field">
          <label htmlFor="f_jenis" className="sky-label">
            Jenis Usulan Satyalancana
          </label>
          <select
            id="f_jenis"
            name="f_jenis"
            value={formData.f_jenis || '10'}
            onChange={onChange}
            className="sky-select"
          >
            <option value="10">10 Tahun</option>
            <option value="20">20 Tahun</option>
            <option value="30">30 Tahun</option>
          </select>
        </div>

        <div className="sky-subdivider">
          <span className="sky-subdivider-title">Berkas SK (wajib PDF)</span>
        </div>

        <div className="sky-field sky-field--span2">
          <SkyUploadField
            id="f_sk_cpns_file"
            label="SK CPNS (PDF)"
            hint="Format: PDF, terbaca jelas."
            accept=".pdf"
            value={formData.f_sk_cpns_file}
            uploadingField={uploadingField}
            errors={errors}
            errorText="Unggah berkas SK CPNS dalam format PDF"
            onChange={onChange}
          />
        </div>

        <div className="sky-field">
          <label htmlFor="f_sk_cpns_tmt" className="sky-label">
            TMT SK CPNS<span className="sky-req">*</span>
          </label>
          <input
            id="f_sk_cpns_tmt"
            name="f_sk_cpns_tmt"
            type="date"
            value={formData.f_sk_cpns_tmt || ''}
            onChange={onChange}
            className="sky-input"
            {...fieldErrorProps('f_sk_cpns_tmt', errors)}
          />
          <FieldError fieldId="f_sk_cpns_tmt" errors={errors}>Pilih TMT SK CPNS</FieldError>
        </div>

        <div className="sky-fields-pair">
          <SkyUploadField
            id="f_sk_pangkat_file"
            label="SK Pangkat Terakhir (PDF)"
            hint="Format: PDF."
            accept=".pdf"
            value={formData.f_sk_pangkat_file}
            uploadingField={uploadingField}
            errors={errors}
            errorText="Unggah berkas SK Pangkat terakhir dalam format PDF"
            onChange={onChange}
          />
          <SkyUploadField
            id="f_sk_jabatan_file"
            label="SK Jabatan Terakhir (PDF)"
            hint="Format: PDF."
            accept=".pdf"
            value={formData.f_sk_jabatan_file}
            uploadingField={uploadingField}
            errors={errors}
            errorText="Unggah berkas SK Jabatan terakhir dalam format PDF"
            onChange={onChange}
          />
        </div>
      </div>
    </div>
  );
}

// Step 3: Career History & Kehormatan
function StepHistory({ formData, onChange, errors, uploadingField }) {
  return (
    <div>
      <div className="sky-step-head">
        <h3 id="form-step-heading">Rekam jejak &amp; piagam sebelumnya</h3>
        <p>Catatan tanda kehormatan sebelumnya, riwayat hukuman disiplin, dan CLTN.</p>
      </div>

      <div className="sky-fields-grid">
        <div className="sky-field sky-field--full">
          <label htmlFor="f_keppres_lama" className="sky-label">
            Tanda kehormatan yang sudah dimiliki<span className="sky-req">*</span>
          </label>
          <textarea
            id="f_keppres_lama"
            name="f_keppres_lama"
            maxLength={1000}
            rows={3}
            placeholder="Contoh: Keppres No. 64/TK/Tahun 2016 (atau Tidak ada)"
            value={formData.f_keppres_lama || ''}
            onChange={onChange}
            className="sky-textarea"
            {...fieldErrorProps('f_keppres_lama', errors)}
          />
          <FieldError fieldId="f_keppres_lama" errors={errors}>Isi riwayat tanda kehormatan sebelumnya, atau tulis Tidak ada</FieldError>
        </div>

        <div className="sky-field sky-field--full">
          <label htmlFor="f_kepres_hilang" className="sky-label">
            Apakah ini permohonan penerbitan kedua karena piagam hilang?
          </label>
          <select
            id="f_kepres_hilang"
            name="f_kepres_hilang"
            value={formData.f_kepres_hilang || 'tidak'}
            onChange={onChange}
            className="sky-select"
          >
            <option value="tidak">Tidak</option>
            <option value="ya">Ya (Permohonan Penerbitan Kedua)</option>
          </select>
        </div>

        {requiresKeppresCopy(formData) && (
          <div className="sky-keppres-panel">
            <div className="sky-field">
              <label htmlFor="f_kepres_no" className="sky-label">
                Nomor Keppres sebelumnya<span className="sky-req">*</span>
              </label>
              <input
                id="f_kepres_no"
                name="f_kepres_no"
                type="text"
                maxLength={1000}
                value={formData.f_kepres_no || ''}
                onChange={onChange}
                placeholder="Contoh: 64/TK/Tahun 2016"
                required
                className="sky-input"
                {...fieldErrorProps('f_kepres_no', errors)}
              />
              <FieldError fieldId="f_kepres_no" errors={errors}>Masukkan nomor Keppres sebelumnya</FieldError>
            </div>

            <div className="sky-field">
              <label htmlFor="f_kepres_thn" className="sky-label">
                Tahun Keppres sebelumnya<span className="sky-req">*</span>
              </label>
              <input
                id="f_kepres_thn"
                name="f_kepres_thn"
                type="number"
                min="1970"
                max="2026"
                value={formData.f_kepres_thn || ''}
                onChange={onChange}
                placeholder="2016"
                required
                className="sky-input sky-num-tabular"
                {...fieldErrorProps('f_kepres_thn', errors)}
              />
              <FieldError fieldId="f_kepres_thn" errors={errors}>Masukkan 4 digit tahun Keppres sebelumnya</FieldError>
            </div>

            <div className="sky-field">
              <label htmlFor="f_kepres_jenis" className="sky-label">
                Kategori tanda kehormatan sebelumnya<span className="sky-req">*</span>
              </label>
              <select
                id="f_kepres_jenis"
                name="f_kepres_jenis"
                value={formData.f_kepres_jenis || ''}
                onChange={onChange}
                required
                className="sky-select"
                {...fieldErrorProps('f_kepres_jenis', errors)}
              >
                <option value="">Pilih kategori</option>
                <option value="10">10 Tahun</option>
                <option value="20">20 Tahun</option>
              </select>
              <FieldError fieldId="f_kepres_jenis" errors={errors}>Pilih kategori tanda kehormatan sebelumnya</FieldError>
            </div>

            <div className="sky-field sky-field--full">
              <SkyUploadField
                id="f_keppres_file"
                label="Salinan Keppres sebelumnya yang telah dilegalisasi"
                hint="Format: PDF, JPG, atau PNG. Wajib untuk permohonan penerbitan kedua karena piagam hilang."
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                value={formData.f_keppres_file}
                uploadingField={uploadingField}
                errors={errors}
                errorText="Unggah salinan Keppres sebelumnya yang telah dilegalisasi (PDF, JPG, atau PNG)"
                onChange={onChange}
              />
            </div>
          </div>
        )}

        <div className="sky-fields-pair">
          <div className="sky-field">
            <label htmlFor="f_hukuman_disiplin" className="sky-label">
              Hukuman disiplin<span className="sky-req">*</span>
            </label>
            <textarea
              id="f_hukuman_disiplin"
              name="f_hukuman_disiplin"
              maxLength={1000}
              rows={3}
              placeholder="Contoh: Tidak ada"
              value={formData.f_hukuman_disiplin || ''}
              onChange={onChange}
              className="sky-textarea"
              {...fieldErrorProps('f_hukuman_disiplin', errors)}
            />
            <FieldError fieldId="f_hukuman_disiplin" errors={errors}>Isi riwayat hukuman disiplin, atau tulis Tidak ada</FieldError>
          </div>

          <div className="sky-field">
            <label htmlFor="f_cltn" className="sky-label">
              Cuti di Luar Tanggungan Negara (CLTN)<span className="sky-req">*</span>
            </label>
            <textarea
              id="f_cltn"
              name="f_cltn"
              maxLength={1000}
              rows={3}
              placeholder="Contoh: Tidak ada"
              value={formData.f_cltn || ''}
              onChange={onChange}
              className="sky-textarea"
              {...fieldErrorProps('f_cltn', errors)}
            />
            <FieldError fieldId="f_cltn" errors={errors}>Isi riwayat CLTN, atau tulis Tidak ada</FieldError>
          </div>
        </div>
      </div>
    </div>
  );
}

// Step 4: Summary & Review
function StepReview({ formData, progressPct }) {
  return (
    <div>
      <div className="sky-step-head">
        <h3 id="form-step-heading">Ringkasan Lampiran I (DRH)</h3>
        <p>Periksa kembali seluruh data Daftar Riwayat Hidup sebelum mengirim usulan ke Admin ATR/BPN.</p>
      </div>

      <div className="sky-review-checklist">
        Kelengkapan data dan lampiran wajib saat ini tercatat <strong className="sky-num-tabular">{progressPct}%</strong>. Pastikan seluruh kolom bertanda wajib dan berkas SK telah terisi benar sebelum menekan tombol <strong>Kirim usulan</strong>.
      </div>

      <div className="sky-review-card">
        <div className="drh-preview-container">
          <DRHPreview formData={formData} />
        </div>
      </div>
    </div>
  );
}

// Step 5: Submission Success / Status View
function StepSuccess({ formData, reviewStatus, reviewNote, onResetClick, onPreviewFull }) {
  return (
    <div className="sky-success-panel">
      <div className="sky-success-badge" aria-hidden="true">
        <CheckCircle2 size={30} />
      </div>

      <h3 id="form-step-heading">
        {reviewStatus === 'ditolak'
          ? 'Usulan perlu perbaikan'
          : reviewStatus === 'pending'
            ? 'Usulan menunggu verifikasi'
            : 'Usulan terkirim'}
      </h3>
      <p>
        Data usulan Satyalancana Karya Satya telah tercatat. Status dapat berubah setelah ditinjau oleh Admin ATR/BPN.
      </p>

      <div
        className={`sky-alert ${
          reviewStatus === 'ditolak'
            ? 'sky-alert--error'
            : reviewStatus === 'pending'
              ? 'sky-alert--info'
              : 'sky-alert--success'
        }`}
        style={{ marginTop: '20px', justifyContent: 'center', textAlign: 'left' }}
        role="status"
        aria-live="polite"
      >
        <div>
          <strong>Status: {REVIEW_STATUS_LABELS[reviewStatus] || 'Terkirim'}</strong>
          {reviewStatus === 'pending' && (
            <span> · Usulan sedang menunggu pemeriksaan admin.</span>
          )}
          {reviewStatus === 'ditolak' && (
            <span> · {reviewNote || 'Periksa kembali kesesuaian berkas SK, lalu mulai usulan baru untuk mengirim perbaikan.'}</span>
          )}
          {reviewStatus === 'terkirim' && reviewNote && (
            <span> · {reviewNote}</span>
          )}
        </div>
      </div>

      <div style={{ marginTop: '18px' }}>
        <span className="sky-status-pill sky-num-tabular">
          Nomor Referensi: <strong>{formData.f_nip || 'DRAFT'}</strong>
        </span>
      </div>

      <div className="sky-success-actions">
        {onPreviewFull && (
          <button
            type="button"
            onClick={onPreviewFull}
            className="sky-btn-pill sky-btn-outline-navy sky-btn-press"
          >
            <Eye size={16} aria-hidden="true" />
            <span>Lihat pratinjau surat</span>
          </button>
        )}
        <button
          type="button"
          onClick={onResetClick}
          className="sky-btn-pill sky-btn-gold sky-btn-primary-lift"
        >
          <RotateCcw size={16} aria-hidden="true" />
          <span>Kosongkan formulir &amp; mulai usulan baru</span>
        </button>
      </div>
    </div>
  );
}
