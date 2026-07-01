import { useState, useEffect } from 'react';
import api from '../../api/axios';
import DoctorExamineModal from './DoctorExamineModal';

export default function DoctorAgendaTab() {
  const todayStr = new Date().toISOString().split('T')[0];
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekStr = nextWeek.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(nextWeekStr);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedAppt, setSelectedAppt] = useState(null);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  const getApptStatusStyle = (status) => {
    if (status === 'PENDING' || status === 'CONFIRMED') {
      return { label: 'Chờ khám', color: '#2563eb' };
    }
    if (status === 'EXAMINED') {
      return { label: 'Đã khám', color: '#16a34a' };
    }
    if (status === 'CANCELLED') {
      return { label: 'Đã hủy', color: '#dc2626' };
    }
    return { label: status, color: '#64748b' };
  };

  const fetchAppointments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/doctor/appointments', {
        params: { from_date: fromDate, to_date: toDate }
      });
      setAppointments(res.data || []);
    } catch (err) {
      setError('Không thể tải danh sách cuộc hẹn khám.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [fromDate, toDate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Date Select Panel */}
      <div className="glass-card animate-fade-in" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', background: '#fff', border: '1px solid #cbd5e1', color: '#1e293b' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-blue)' }}>📅 Danh sách lịch hẹn khám của bác sĩ</h3>
          <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '4px' }}>
            Xem và xử lý danh sách bệnh nhân đã được xếp phòng khám
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 500 }}>Chọn khoảng thời gian:</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="input-field"
            style={{ width: '150px', padding: '6px 10px', color: '#1e293b', background: '#fff' }}
          />
          <span style={{ fontSize: '0.85rem', color: '#475569' }}>đến</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="input-field"
            style={{ width: '150px', padding: '6px 10px', color: '#1e293b', background: '#fff' }}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">⚠️ {error}</div>}

      {/* Appointments List */}
      {loading ? (
        <p style={{ color: '#64748b' }}>Đang tải danh sách lịch khám...</p>
      ) : appointments.length === 0 ? (
        <div className="glass-card" style={{ padding: '48px 24px', textAlign: 'center', background: '#fff', border: '1px solid #cbd5e1' }}>
          <p style={{ color: '#64748b' }}>Không có lịch hẹn khám nào được xếp phòng trong khoảng thời gian này.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {appointments.map((appt) => {
            const statusStyle = getApptStatusStyle(appt.status);
            return (
              <div
                key={appt.appointment_id}
                className="glass-card animate-fade-in"
                style={{
                  padding: '24px',
                  borderLeft: `4px solid ${statusStyle.color}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '20px',
                  background: '#fff',
                  borderTop: '1px solid #e2e8f0',
                  borderRight: '1px solid #e2e8f0',
                  borderBottom: '1px solid #e2e8f0',
                  color: '#1e293b'
                }}
              >
                <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                  {/* Time slot badge */}
                  <div style={{
                    padding: '10px 16px', borderRadius: '10px', background: '#f0f9ff',
                    border: '1px solid #bae6fd', textAlign: 'center', minWidth: '110px'
                  }}>
                    <strong style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--accent-blue)', display: 'block' }}>{appt.slot_start}</strong>
                    <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block', marginTop: '4px' }}>{formatDate(appt.work_date)}</span>
                  </div>

                  {/* Patient Info */}
                  <div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b' }}>
                      {appt.patient.full_name}
                      <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 400 }}>
                        ({appt.patient.gender}, {appt.patient.age || 'N/A'} tuổi)
                      </span>
                    </h4>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '4px' }}>
                      SĐT: {appt.patient.phone || 'Chưa cung cấp'} | Email: {appt.patient.email}
                    </p>
                    <p style={{ fontSize: '0.82rem', color: '#1e293b', marginTop: '6px', fontWeight: 500 }}>
                      Dịch vụ: <span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>{appt.service_name}</span>
                    </p>
                    {appt.notes && (
                      <div style={{ marginTop: '8px', fontSize: '0.8rem', padding: '6px 12px', background: '#f8fafc', borderRadius: '6px', borderLeft: '2px solid #cbd5e1', color: '#475569' }}>
                        <span style={{ color: '#64748b', fontWeight: 600 }}>Triệu chứng:</span> {appt.notes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Status & Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span style={{
                      padding: '3px 10px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700,
                      background: `${statusStyle.color}15`, color: statusStyle.color, border: `1px solid ${statusStyle.color}35`
                    }}>
                      {statusStyle.label}
                    </span>
                  </div>

                  {appt.status !== 'EXAMINED' && appt.status !== 'CANCELLED' ? (
                    <button
                      onClick={() => setSelectedAppt(appt)}
                      className="btn-primary"
                      style={{ padding: '8px 16px', fontSize: '0.85rem', width: 'auto' }}
                    >
                      🩺 Khám bệnh
                    </button>
                  ) : (
                    <button
                      disabled
                      className="btn-primary"
                      style={{ padding: '8px 16px', fontSize: '0.85rem', width: 'auto', background: '#f1f5f9', color: '#94a3b8', cursor: 'not-allowed', border: '1px solid #e2e8f0', boxShadow: 'none' }}
                    >
                      Đã hoàn thành
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Examine Modal */}
      {selectedAppt && (
        <DoctorExamineModal
          appointment={selectedAppt}
          onClose={() => setSelectedAppt(null)}
          onSuccess={() => {
            setSelectedAppt(null);
            fetchAppointments();
          }}
        />
      )}
    </div>
  );
}
