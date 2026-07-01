import { useState, useEffect } from 'react';
import api from '../../api/axios';

const SEVERITY_LABELS = {
  NONE: 'Không phát hiện (None)',
  LOW: 'Nhẹ (Low DR)',
  MEDIUM: 'Trung bình (Medium DR)',
  HIGH: 'Nặng (High DR)',
  CRITICAL: 'Nguy kịch (Critical/Proliferative DR)',
};

const SEVERITY_COLORS = {
  NONE: '#22c55e',
  LOW: '#3b82f6',
  MEDIUM: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

export default function AdminAnalyticsTab() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await api.get('/api/admin/dashboard');
        setStats(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <p style={{ color: 'var(--text-secondary)' }}>Đang tải phân tích thống kê...</p>;
  if (!stats) return <p style={{ color: 'var(--text-secondary)' }}>Không tải được số liệu phân tích.</p>;

  // Calculate total severity items for percentages
  const dist = stats.dr_distribution || {};
  const totalDiags = Object.values(dist).reduce((a, b) => a + b, 0) || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }} className="animate-fade-in">
      {/* 3 Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
        <div className="glass-card" style={{ padding: '24px', textAlign: 'center' }}>
          <span style={{ fontSize: '2rem' }}>📅</span>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '8px' }}>Tổng số lịch hẹn khám</p>
          <strong style={{ fontSize: '1.8rem', color: 'var(--accent-cyan)', display: 'block', marginTop: '6px' }}>{stats.total_appointments}</strong>
        </div>
        <div className="glass-card" style={{ padding: '24px', textAlign: 'center' }}>
          <span style={{ fontSize: '2rem' }}>💰</span>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '8px' }}>Tổng doanh thu phòng khám</p>
          <strong style={{ fontSize: '1.8rem', color: 'var(--accent-teal)', display: 'block', marginTop: '6px' }}>{stats.total_revenue.toLocaleString('vi-VN')} đ</strong>
        </div>
        <div className="glass-card" style={{ padding: '24px', textAlign: 'center' }}>
          <span style={{ fontSize: '2rem' }}>🔬</span>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '8px' }}>Tổng số ca phân tích AI</p>
          <strong style={{ fontSize: '1.8rem', color: '#a855f7', display: 'block', marginTop: '6px' }}>{stats.total_ai_tests}</strong>
        </div>
      </div>

      {/* Distribution & Recent Activities */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '24px' }}>
        
        {/* DR Severity Chart panel */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '20px' }}>📊 Phân bố mức độ bệnh võng mạc (AI)</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {Object.entries(dist).map(([level, count]) => {
              const color = SEVERITY_COLORS[level] || '#fff';
              const pct = ((count / totalDiags) * 100).toFixed(1);
              return (
                <div key={level}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: color }} />
                      {SEVERITY_LABELS[level] || level}
                    </span>
                    <strong>{count} ca ({pct}%)</strong>
                  </div>
                  <div style={{ height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: color, width: `${pct}%`, borderRadius: '4px' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activities Panel */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '20px' }}>⚡ Hoạt động đặt lịch gần đây</h3>
          {stats.recent_activities?.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Chưa có hoạt động nào được ghi nhận.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {stats.recent_activities?.map((act) => {
                const statusColor = act.status === 'EXAMINED' ? 'var(--success)' : act.status === 'CANCELLED' ? 'var(--danger)' : act.status === 'CONFIRMED' ? 'var(--accent-blue)' : 'var(--warning)';
                return (
                  <div
                    key={act.id}
                    style={{
                      padding: '12px 16px', borderRadius: '8px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-glass)',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem'
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>{act.patient_name}</strong>
                      <span style={{ color: 'var(--text-secondary)' }}> đặt lịch với </span>
                      <strong style={{ color: 'var(--text-primary)' }}>{act.doctor_name}</strong>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '4px' }}>Dịch vụ: {act.service_name} | {act.booked_at}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: '8px', fontSize: '0.68rem', fontWeight: 700,
                        background: `${statusColor}15`, color: statusColor, border: `1px solid ${statusColor}30`
                      }}>{act.status}</span>
                      <strong style={{ display: 'block', fontSize: '0.8rem', color: 'var(--accent-teal)', marginTop: '4px' }}>{act.amount.toLocaleString('vi-VN')} đ</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
