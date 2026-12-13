import React from 'react';
import '../styles/palette.css';

/**
 * Floating Label Input Component
 * - Label shrinks up and turns rust orange on focus/filled
 * - Gold border + glow on focus
 * - Light gray fill, 2px border, 14px radius
 */
export function FloatingInput({
  id,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  error,
  disabled = false,
  maxLength,
  inputMode,
  className = '',
}) {
  const hasValue = value && String(value).trim() !== '';
  const isFocused = React.useRef(false);

  const handleFocus = (e) => {
    isFocused.current = true;
    // onFocus?.(e);
  };

  const handleBlur = (e) => {
    isFocused.current = false;
    onBlur?.(e);
  };

  return (
    <div className={`floating-input-wrapper ${hasValue ? 'has-value' : ''} ${isFocused.current ? 'focused' : ''} ${error ? 'has-error' : ''} ${disabled ? 'disabled' : ''} ${className}`}>
      <input
        id={id}
        type={type}
        value={value || ''}
        onChange={onChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder=" "
        required={required}
        disabled={disabled}
        maxLength={maxLength}
        inputMode={inputMode}
        className="floating-input"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <label htmlFor={id} className="floating-label">
        <span>{label}</span>
        {required && <span className="required-asterisk" aria-hidden="true">*</span>}
      </label>
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * Floating Label Select Component
 */
export function FloatingSelect({
  id,
  label,
  value,
  onChange,
  onBlur,
  required = false,
  error,
  disabled = false,
  options = [],
  placeholder = 'Pilih',
  className = '',
}) {
  const hasValue = value && String(value).trim() !== '';

  return (
    <div className={`floating-input-wrapper ${hasValue ? 'has-value' : ''} ${error ? 'has-error' : ''} ${disabled ? 'disabled' : ''} ${className}`}>
      <select
        id={id}
        value={value || ''}
        onChange={onChange}
        onBlur={onBlur}
        required={required}
        disabled={disabled}
        className="floating-input floating-select"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        <option value="" disabled>{placeholder}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <label htmlFor={id} className="floating-label">
        <span>{label}</span>
        {required && <span className="required-asterisk" aria-hidden="true">*</span>}
      </label>
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * Floating Label Textarea Component
 */
export function FloatingTextarea({
  id,
  label,
  value,
  onChange,
  onBlur,
  required = false,
  error,
  disabled = false,
  maxLength = 1000,
  placeholder,
  rows = 3,
  className = '',
}) {
  const hasValue = value && String(value).trim() !== '';

  return (
    <div className={`floating-input-wrapper ${hasValue ? 'has-value' : ''} ${error ? 'has-error' : ''} ${disabled ? 'disabled' : ''} ${className}`}>
      <textarea
        id={id}
        value={value || ''}
        onChange={onChange}
        onBlur={onBlur}
        required={required}
        disabled={disabled}
        maxLength={maxLength}
        placeholder=" "
        rows={rows}
        className="floating-input floating-textarea"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <label htmlFor={id} className="floating-label">
        <span>{label}</span>
        {required && <span className="required-asterisk" aria-hidden="true">*</span>}
      </label>
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * Radio Group Component with styled cards
 */
export function RadioGroup({
  name,
  label,
  value,
  onChange,
  required = false,
  options = [],
  className = '',
}) {
  return (
    <fieldset className={`radio-group ${className}`}>
      <legend className="radio-group-label">
        {label}
        {required && <span className="required-asterisk" aria-hidden="true">*</span>}
      </legend>
      <div className="radio-options">
        {options.map((opt) => (
          <label key={opt.value} className={`radio-card ${value === opt.value ? 'selected' : ''}`}>
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={onChange}
              className="radio-input"
            />
            <span className="radio-card-content">
              <span className="radio-checkmark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <circle cx="12" cy="12" r="10" />
                </svg>
              </span>
              {opt.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * File Upload Area with Drag & Drop
 * - Dashed border, bobbing icon, file list with remove buttons
 */
export function FileUpload({
  id,
  label,
  value,
  onChange,
  accept = '.pdf,.jpg,.jpeg',
  required = false,
  error,
  uploading = false,
  className = '',
}) {
  const [dragActive, setDragActive] = React.useState(false);
  const fileInputRef = React.useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onChange({ target: { id, files: e.dataTransfer.files } });
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      onChange(e);
    }
  };

  const fileName = value || (uploading ? 'Mengunggah...' : 'Belum ada file');

  return (
    <div className={`file-upload-wrapper ${dragActive ? 'drag-active' : ''} ${error ? 'has-error' : ''} ${className}`}>
      <div className="file-upload-label">
        <button
          type="button"
          className={`file-upload-area ${value ? 'has-file' : ''}`}
          aria-describedby={`${id}-hint`}
          aria-label={`${label}. ${value ? 'File terpilih, klik untuk mengganti.' : 'Pilih atau seret file.'}`}
          disabled={uploading}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={handleClick}
        >
          <span className="file-upload-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </span>
          <span className="file-upload-text">
            {uploading ? (
              <>
                <span className="uploading-spinner" aria-hidden="true"></span>
                Mengunggah...
              </>
            ) : value ? (
              'File terpilih — klik untuk ganti'
            ) : (
              'Klik atau seret file ke sini'
            )}
          </span>
          <span id={`${id}-hint`} className="file-upload-hint">
            {accept.includes('.pdf') ? 'PDF' : ''}
            {accept.includes('.jpg') && accept.includes('.pdf') ? ', ' : ''}
            {accept.includes('.jpg') ? 'JPG/PNG' : ''}
            {required ? ' (wajib)' : ''}
          </span>
        </button>
        <input
          ref={fileInputRef}
          id={id}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="file-upload-input"
          aria-label={label}
          disabled={uploading}
        />
        {value && !uploading && (
          <div className="file-selected">
            <span className="file-name">{fileName}</span>
            <button
              type="button"
              className="file-remove-btn"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange({ target: { id, files: [] } });
              }}
              aria-label={`Hapus ${fileName}`}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        )}
      </div>
      {error && (
        <span className="field-error" role="alert">{error}</span>
      )}
    </div>
  );
}

/**
 * Date Input with floating label
 */
export function FloatingDate({
  id,
  label,
  value,
  onChange,
  onBlur,
  required = false,
  error,
  disabled = false,
  className = '',
}) {
  const hasValue = value && String(value).trim() !== '';

  return (
    <div className={`floating-input-wrapper ${hasValue ? 'has-value' : ''} ${error ? 'has-error' : ''} ${disabled ? 'disabled' : ''} ${className}`}>
      <input
        id={id}
        type="date"
        value={value || ''}
        onChange={onChange}
        onBlur={onBlur}
        required={required}
        disabled={disabled}
        className="floating-input"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <label htmlFor={id} className="floating-label">
        <span>{label}</span>
        {required && <span className="required-asterisk" aria-hidden="true">*</span>}
      </label>
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
