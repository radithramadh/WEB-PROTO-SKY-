import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Login({ onLoginSuccess }) {
  const { login } = useAuth();
  const [account, setAccount] = useState('demo-login-aisyah');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const identity = account === 'admin' || account === 'pengaju'
        ? account
        : { userId: account };
      const user = await login(identity);
      if (onLoginSuccess) {
        onLoginSuccess(user);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Gagal masuk. Pastikan server backend sedang aktif.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="role-gate-container">
      <div className="gate-card">
        <div className="gate-mark">ATR / BPN</div>
        <h1>Usul Satyalancana Karya Satya 2026</h1>
        <p>Pilih akun pengaju contoh untuk melihat status surat, atau masuk sebagai admin untuk meninjau usulan.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="loginAccount">Pilih akun</label>
          <select
            id="loginAccount"
            name="loginAccount"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            disabled={submitting}
          >
            <option value="demo-login-aisyah">Aisyah Putri · Terkirim</option>
            <option value="demo-login-budi">Budi Santoso · Pending, 2 surat</option>
            <option value="demo-login-citra">Citra Lestari · Ditolak</option>
            <option value="pengaju">Pengaju umum</option>
            <option value="admin">Admin (Biro SDM ATR/BPN)</option>
          </select>

          {errorMsg && (
            <div className="login-error" role="alert">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-gold"
            disabled={submitting}
            style={{ width: '100%', marginTop: '8px' }}
          >
            {submitting ? 'Memeriksa...' : 'Masuk →'}
          </button>
        </form>

        <p className="gate-fine">
          Akun bernama adalah akun contoh untuk pratinjau status usulan.
        </p>
      </div>
    </div>
  );
}
