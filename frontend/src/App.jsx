import React from 'react';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import PengajuPortal from './pages/PengajuPortal';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="role-gate-container">
        <div className="gate-card" style={{ padding: '32px' }}>
          <div className="gate-mark">ATR / BPN</div>
          <p style={{ margin: 0, fontWeight: 600 }}>Memuat sistem portal...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (user.role === 'admin') {
    return <AdminDashboard />;
  }

  return <PengajuPortal />;
}
