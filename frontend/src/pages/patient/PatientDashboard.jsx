import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PatientNavbar from '../../components/PatientNavbar';

const cards = [
  {
    id: 'card-ai-test',
    icon: '🔬',
    title: 'Phân tích AI',
    description: 'Upload ảnh võng mạc để AI phân tích bệnh Diabetic Retinopathy',
    button: 'Bắt đầu phân tích',
    to: '/patient/ai-test',
    accentColor: 'var(--accent-cyan)',
    glowColor: 'rgba(6,182,212,0.25)',
    enabled: true,
  },
  {
    id: 'card-ai-history',
    icon: '📋',
    title: 'Lịch sử phân tích',
    description: 'Xem lại các kết quả phân tích AI trước đó',
    button: 'Xem lịch sử',
    to: '/patient/ai-history',
    accentColor: 'var(--accent-teal)',
    glowColor: 'rgba(20,184,166,0.25)',
    enabled: true,
  },
  {
    id: 'card-appointment',
    icon: '📅',
    title: 'Đặt lịch khám',
    description: 'Đặt lịch khám với bác sĩ chuyên khoa mắt',
    to: '/patient/book',
    enabled: true,
    accentColor: '#6366f1',
    glowColor: 'rgba(99,102,241,0.15)',
  },
  {
    id: 'card-health-record',
    icon: '📁',
    title: 'Hồ sơ sức khỏe',
    description: 'Xem hồ sơ khám bệnh và kết quả điều trị',
    to: '/patient/medical-records',
    enabled: true,
    accentColor: '#a855f7',
    glowColor: 'rgba(168,85,247,0.15)',
  },
];

export default function PatientDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <PatientNavbar />
      <main style={{ padding: '48px 32px', maxWidth: '900px', margin: '0 auto' }}>
        <div className="animate-fade-in">
          <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px' }}>
            Xin chào, {user?.fullName} 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '40px' }}>
            Bảng điều khiển bệnh nhân
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '20px',
          }}>
            {cards.map((card) => (
              <div
                key={card.id}
                id={card.id}
                className="glass-card"
                style={{
                  padding: '32px 28px', display: 'flex', flexDirection: 'column',
                  transition: 'all 0.3s ease', cursor: card.enabled ? 'pointer' : 'default',
                  opacity: card.enabled ? 1 : 0.5,
                  position: 'relative', overflow: 'hidden',
                }}
                onClick={() => card.enabled && card.to && navigate(card.to)}
                onMouseEnter={(e) => {
                  if (!card.enabled) return;
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = `0 8px 32px ${card.glowColor}`;
                  e.currentTarget.style.borderColor = `${card.accentColor}44`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.borderColor = '';
                }}
              >
                {/* Badge */}
                {card.badge && (
                  <span style={{
                    position: 'absolute', top: '16px', right: '16px',
                    padding: '3px 12px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 600,
                    background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)',
                    border: '1px solid var(--border-glass)',
                  }}>
                    {card.badge}
                  </span>
                )}

                <div style={{ fontSize: '2.8rem', marginBottom: '16px' }}>{card.icon}</div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                  {card.title}
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.5, marginBottom: '24px', flex: 1 }}>
                  {card.description}
                </p>

                {card.enabled && card.button && (
                  <button
                    id={`btn-${card.id}`}
                    className="btn-primary"
                    style={{ fontSize: '0.9rem', padding: '11px 20px' }}
                    onClick={(e) => { e.stopPropagation(); navigate(card.to); }}
                  >
                    {card.button}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
