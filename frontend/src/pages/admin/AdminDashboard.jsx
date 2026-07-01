import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';

import AdminStaffTab from '../../components/admin/AdminStaffTab';
import AdminDoctorTab from '../../components/admin/AdminDoctorTab';
import AdminCancelTab from '../../components/admin/AdminCancelTab';
import AdminPatientTab from '../../components/admin/AdminPatientTab';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('staff'); // staff | doctor | patient | stats
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const loadStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/dashboard');
      setStats(res.data);
    } catch (err) {
      console.error('Lỗi khi tải thống kê:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Navbar */}
      <nav className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 32px', borderRadius: 0, borderTop: 'none', borderLeft: 'none', borderRight: 'none', background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.5rem' }}>👁️</span>
          <span style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--accent-blue)' }}>Eye Clinic AI</span>
          <span style={{ background: '#fee2e2', color: '#ef4444', padding: '2px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700 }}>ADMIN</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 500 }}>👤 {user?.fullName}</span>
          <button onClick={handleLogout} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#64748b', cursor: 'pointer', fontWeight: 500 }}>
            Đăng xuất
          </button>
        </div>
      </nav>

      {/* Main Grid */}
      <main style={{ padding: '30px', maxWidth: '1200px', margin: '0 auto' }}>
        {/* Banner */}
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Xin chào, Admin 👋</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Bảng điều khiển quản trị hệ thống</p>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
            <div className="glass-card" style={{ padding: '20px', background: '#fff' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600 }}>TỔNG LỊCH HẸN</p>
              <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-blue)', marginTop: '4px' }}>{stats.total_appointments}</h3>
            </div>
            <div className="glass-card" style={{ padding: '20px', background: '#fff' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600 }}>BỆNH NHÂN</p>
              <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-teal)', marginTop: '4px' }}>{stats.total_patients}</h3>
            </div>
            <div className="glass-card" style={{ padding: '20px', background: '#fff' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600 }}>BÁC SĨ</p>
              <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-cyan)', marginTop: '4px' }}>{stats.total_doctors}</h3>
            </div>
            <div className="glass-card" style={{ padding: '20px', background: '#fff' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600 }}>DOANH THU ƯỚC TÍNH</p>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>{stats.total_revenue.toLocaleString('vi-VN')}đ</h3>
            </div>
          </div>
        )}

        {/* Tab Group */}
        <div className="tab-group" style={{ maxWidth: '640px', marginBottom: '24px' }}>
          <button className={`tab-btn ${activeTab === 'staff' ? 'active' : ''}`} onClick={() => setActiveTab('staff')}>👥 Nhân viên</button>
          <button className={`tab-btn ${activeTab === 'doctor' ? 'active' : ''}`} onClick={() => setActiveTab('doctor')}>🩺 Bác sĩ</button>
          <button className={`tab-btn ${activeTab === 'cancel' ? 'active' : ''}`} onClick={() => setActiveTab('cancel')}>📅 Duyệt nghỉ</button>
          <button className={`tab-btn ${activeTab === 'patient' ? 'active' : ''}`} onClick={() => setActiveTab('patient')}>🏥 Bệnh nhân</button>
        </div>

        {/* Tab Content */}
        <div className="glass-card animate-fade-in" style={{ padding: '24px', background: '#fff' }}>
          {activeTab === 'staff' && <AdminStaffTab />}
          {activeTab === 'doctor' && <AdminDoctorTab />}
          {activeTab === 'cancel' && <AdminCancelTab />}
          {activeTab === 'patient' && <AdminPatientTab />}
        </div>
      </main>
    </div>
  );
}
