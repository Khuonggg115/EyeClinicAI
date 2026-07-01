import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DoctorAgendaTab from '../../components/doctor/DoctorAgendaTab';
import DoctorScheduleTab from '../../components/doctor/DoctorScheduleTab';

export default function DoctorDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('agenda'); // agenda | schedule

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Navigation Bar */}
      <nav className="glass-card" style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '12px 32px', borderRadius: 0, borderTop: 'none', borderLeft: 'none', borderRight: 'none',
        background: '#fff'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.5rem' }}>👁️</span>
            <span style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--accent-blue)' }}>Eye Clinic AI</span>
            <span style={{ background: '#e0f2fe', color: 'var(--accent-blue)', padding: '2px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700 }}>BÁC SĨ</span>
          </div>
          {/* Tabs Navigation */}
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              onClick={() => setActiveTab('agenda')}
              style={{
                padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600,
                border: 'none', cursor: 'pointer', transition: 'all 0.3s ease', fontFamily: 'Inter',
                background: activeTab === 'agenda' ? '#e0f2fe' : 'transparent',
                color: activeTab === 'agenda' ? 'var(--accent-blue)' : '#64748b',
              }}
            >
              📅 Lịch khám trong ngày
            </button>
            <button
              onClick={() => setActiveTab('schedule')}
              style={{
                padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600,
                border: 'none', cursor: 'pointer', transition: 'all 0.3s ease', fontFamily: 'Inter',
                background: activeTab === 'schedule' ? '#e0f2fe' : 'transparent',
                color: activeTab === 'schedule' ? 'var(--accent-blue)' : '#64748b',
              }}
            >
              ⚙️ Lịch làm việc & Giờ khám
            </button>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 500 }}>🩺 BS. {user?.fullName}</span>
          <button id="btn-doctor-logout" onClick={handleLogout} style={{
            padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1',
            background: '#fff', color: '#64748b', cursor: 'pointer',
            fontFamily: 'Inter', fontSize: '0.85rem', fontWeight: 500, transition: 'all 0.3s ease',
          }}>
            Đăng xuất
          </button>
        </div>
      </nav>

      {/* Main Panel Content */}
      <main style={{ padding: '40px 24px', maxWidth: '1200px', margin: '0 auto' }}>
        {activeTab === 'agenda' && <DoctorAgendaTab />}
        {activeTab === 'schedule' && <DoctorScheduleTab />}
      </main>
    </div>
  );
}
