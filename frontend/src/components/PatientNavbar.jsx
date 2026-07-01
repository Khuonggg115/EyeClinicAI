import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PatientNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogout = () => { logout(); navigate('/login'); };

  const navLinks = [
    { path: '/patient/dashboard', label: 'Dashboard' },
    { path: '/patient/ai-test', label: 'AI Test' },
    { path: '/patient/ai-history', label: 'Lịch sử AI' },
    { path: '/patient/appointments', label: 'Lịch hẹn' },
    { path: '/patient/medical-records', label: 'Hồ sơ sức khỏe' },
  ];
  const isActive = (path) => location.pathname === path;

  return (
    <nav className="glass-card" style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '12px 32px', borderRadius: 0, borderTop: 'none', borderLeft: 'none', borderRight: 'none',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.5rem' }}>👁️</span>
          <span style={{ fontWeight: 700, fontSize: '1.1rem', background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Eye Clinic AI</span>
          <span style={{ background: 'rgba(34,197,94,0.2)', color: '#86efac', padding: '2px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>BỆNH NHÂN</span>
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          {navLinks.map(link => (
            <Link key={link.path} to={link.path} style={{
              padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 500,
              textDecoration: 'none', transition: 'all 0.3s ease',
              background: isActive(link.path) ? 'rgba(6,182,212,0.15)' : 'transparent',
              color: isActive(link.path) ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              border: isActive(link.path) ? '1px solid rgba(6,182,212,0.3)' : '1px solid transparent',
            }}>{link.label}</Link>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>👤 {user?.fullName}</span>
        <button id="btn-patient-logout" onClick={handleLogout} style={{
          padding: '8px 20px', borderRadius: '8px', border: '1px solid var(--border-glass)',
          background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer',
          fontFamily: 'Inter', fontSize: '0.85rem', fontWeight: 500, transition: 'all 0.3s ease',
        }}
          onMouseEnter={(e) => { e.target.style.borderColor = 'var(--danger)'; e.target.style.color = '#fca5a5'; }}
          onMouseLeave={(e) => { e.target.style.borderColor = 'var(--border-glass)'; e.target.style.color = 'var(--text-secondary)'; }}>
          Đăng xuất
        </button>
      </div>
    </nav>
  );
}
