import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import StaffSchedulesTab from '../../components/staff/StaffSchedulesTab';
import StaffCategoryTabs from '../../components/staff/StaffCategoryTabs';
import StaffRoomAvailability from '../../components/staff/StaffRoomAvailability';

export default function StaffDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('schedules'); // schedules | rooms | categories
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Navbar */}
      <nav className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 32px', borderRadius: 0, borderTop: 'none', borderLeft: 'none', borderRight: 'none', background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.5rem' }}>👁️</span>
          <span style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--accent-blue)' }}>Eye Clinic AI</span>
          <span style={{ background: '#e0f2fe', color: 'var(--accent-blue)', padding: '2px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700 }}>STAFF</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 500 }}>👤 {user?.fullName}</span>
          <button onClick={handleLogout} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#64748b', cursor: 'pointer', fontWeight: 500 }}>
            Đăng xuất
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main style={{ padding: '30px', maxWidth: '1200px', margin: '0 auto' }}>
        {/* Banner */}
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Xin chào, Nhân viên y tế 👋</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Quản lý phòng khám, lịch hẹn và danh mục nghiệp vụ</p>
        </div>

        {/* Tab Group */}
        <div className="tab-group" style={{ maxWidth: '540px', marginBottom: '24px' }}>
          <button className={`tab-btn ${activeTab === 'schedules' ? 'active' : ''}`} onClick={() => setActiveTab('schedules')}>📅 Lịch & Phòng trực</button>
          <button className={`tab-btn ${activeTab === 'rooms' ? 'active' : ''}`} onClick={() => setActiveTab('rooms')}>🏢 Trực quan phòng</button>
          <button className={`tab-btn ${activeTab === 'categories' ? 'active' : ''}`} onClick={() => setActiveTab('categories')}>🗂️ Quản lý danh mục</button>
        </div>

        {/* Tab Content */}
        <div className="glass-card animate-fade-in" style={{ padding: '24px', background: '#fff' }}>
          {activeTab === 'schedules' && <StaffSchedulesTab />}
          {activeTab === 'rooms' && <StaffRoomAvailability />}
          {activeTab === 'categories' && <StaffCategoryTabs />}
        </div>
      </main>
    </div>
  );
}
