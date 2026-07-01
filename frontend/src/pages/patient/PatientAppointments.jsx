import { useState, useEffect } from 'react';
import api from '../../api/axios';
import PatientNavbar from '../../components/PatientNavbar';

const STATUS_COLORS = {
  PENDING: '#d97706',
  CONFIRMED: '#2563eb',
  EXAMINED: '#16a34a',
  CANCELLED: '#dc2626',
};

const STATUS_LABELS = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  EXAMINED: 'Đã khám',
  CANCELLED: 'Đã hủy',
};

export default function PatientAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        setLoading(true);
        const res = await api.get('/api/patient/appointments');
        setAppointments(res.data || []);
      } catch (err) {
        setError('Không thể tải danh sách lịch hẹn.');
      } finally {
        setLoading(false);
      }
    };
    fetchAppointments();
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <PatientNavbar />
      <main style={{ padding: '48px 24px', maxWidth: '720px', margin: '0 auto' }}>
        <div className="animate-fade-in">
          
          <div style={{ marginBottom: '32px' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px', color: '#1e293b' }}>📅 Lịch hẹn của tôi</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Quản lý danh sách lịch khám mắt của bạn
            </p>
          </div>

          {error && <div className="alert alert-error" style={{ marginBottom: '20px' }}>⚠️ {error}</div>}

          {loading ? (
            <p style={{ color: 'var(--text-secondary)' }}>Đang tải lịch hẹn...</p>
          ) : appointments.length === 0 ? (
            <div className="glass-card" style={{ padding: '48px 24px', textAlign: 'center', background: '#fff', border: '1px solid #cbd5e1' }}>
              <p style={{ color: 'var(--text-secondary)' }}>Bạn chưa có lịch hẹn khám nào.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {appointments.map((appt) => {
                const color = STATUS_COLORS[appt.status] || '#64748b';
                return (
                  <div
                    key={appt.id}
                    className="glass-card"
                    style={{
                      padding: '24px', borderLeft: `4px solid ${color}`,
                      display: 'flex', flexDirection: 'column', gap: '16px',
                      background: '#fff', borderTop: '1px solid #cbd5e1',
                      borderRight: '1px solid #cbd5e1', borderBottom: '1px solid #cbd5e1',
                      color: '#1e293b'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 500 }}>Mã lịch hẹn: #{appt.id}</span>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '4px', color: 'var(--accent-blue)' }}>{appt.service_name}</h3>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <span style={{
                          padding: '4px 12px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700,
                          background: `${color}15`, color: color, border: `1px solid ${color}35`
                        }}>
                          {STATUS_LABELS[appt.status] || appt.status}
                        </span>
                        {appt.status !== 'CANCELLED' && (
                          <span style={{
                            padding: '4px 12px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700,
                            background: appt.payment_status === 'PAID' ? '#f0fdf4' : '#fffbeb',
                            color: appt.payment_status === 'PAID' ? '#16a34a' : '#b45309',
                            border: appt.payment_status === 'PAID' ? '1px solid #bbf7d0' : '1px solid #fde68a'
                          }}>
                            {appt.payment_status === 'PAID' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                          </span>
                        )}
                      </div>
                    </div>

                    {appt.status === 'CANCELLED' && appt.cancelled_reason && (
                      <div className="alert alert-error" style={{ fontSize: '0.85rem', marginBottom: '8px' }}>
                        ⚠️ Lịch hẹn này đã bị hủy. Lý do: {appt.cancelled_reason}
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.88rem', background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div>
                        <p style={{ color: '#64748b', marginBottom: '4px', fontWeight: 500 }}>Bác sĩ khám:</p>
                        <strong style={{ color: '#1e293b' }}>BS. {appt.doctor_name}</strong>
                        {appt.specialty_name && <span style={{ fontSize: '0.78rem', color: 'var(--accent-blue)', display: 'block', marginTop: '2px', fontWeight: 600 }}>({appt.specialty_name})</span>}
                      </div>
                      <div>
                        <p style={{ color: '#64748b', marginBottom: '4px', fontWeight: 500 }}>Thời gian:</p>
                        <strong style={{ color: '#1e293b' }}>{appt.slot_start} | Ngày {appt.work_date}</strong>
                        <span style={{ fontSize: '0.78rem', color: '#16a34a', display: 'block', marginTop: '2px', fontWeight: 600 }}>Chi phí: {appt.price ? appt.price.toLocaleString('vi-VN') : '0'} đ</span>
                      </div>
                    </div>

                    {appt.notes && (
                      <div style={{ fontSize: '0.85rem', color: '#475569' }}>
                        <span style={{ color: '#64748b', fontWeight: 600 }}>Ghi chú triệu chứng: </span>
                        <span>{appt.notes}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
