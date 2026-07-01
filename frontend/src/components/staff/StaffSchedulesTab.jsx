import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function StaffSchedulesTab() {
  const [schedules, setSchedules] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [resSched, resAppt, resRooms] = await Promise.all([
        api.get('/api/staff/schedules-without-room'),
        api.get('/api/staff/appointments'),
        api.get('/api/staff/rooms')
      ]);
      setSchedules(resSched.data || []);
      setAppointments(resAppt.data || []);
      setRooms(resRooms.data || []);
      if (resRooms.data?.length > 0) {
        setSelectedRoomId(resRooms.data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssignRoom = async (e) => {
    e.preventDefault();
    if (!selectedSchedule || !selectedRoomId) return;

    try {
      await api.put(`/api/staff/schedules/${selectedSchedule.id}/assign-room`, {
        room_id: parseInt(selectedRoomId)
      });
      alert('Xếp phòng thành công!');
      setSelectedSchedule(null);
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xếp phòng.');
    }
  };

  const handleConfirmAppointment = async (id) => {
    try {
      await api.put(`/api/staff/appointments/${id}/confirm`);
      alert('Đã xác nhận lịch hẹn thành công.');
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'CONFIRMED' } : a))
      );
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xác nhận lịch hẹn.');
    }
  };

  const handleConfirmPayment = async (id) => {
    try {
      await api.put(`/api/staff/appointments/${id}/payment`);
      alert('Xác nhận thanh toán thành công!');
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, payment_status: 'PAID' } : a))
      );
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xác nhận thanh toán.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', marginTop: '10px' }}>
      {/* Schedules without Room */}
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>📅 Xếp phòng trực cho Bác sĩ</h3>
        {schedules.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Tất cả các ca trực đã được xếp phòng.</p>
        ) : (
          <div style={{ display: 'grid', gap: '12px' }}>
            {schedules.map((s) => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div>
                  <p style={{ fontWeight: 600 }}>BS. {s.doctor_name}</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Ngày khám: {s.work_date} | Ca trực: {s.start_time} - {s.end_time}</p>
                </div>
                <button onClick={() => setSelectedSchedule(s)} className="btn-primary" style={{ width: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}>Xếp phòng</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Appointments */}
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>🔔 Xác nhận Lịch hẹn của Bệnh nhân</h3>
        {appointments.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Chưa có lịch hẹn nào trên hệ thống.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #cbd5e1', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px' }}>Mã lịch</th>
                  <th style={{ padding: '10px' }}>Bệnh nhân</th>
                  <th style={{ padding: '10px' }}>Bác sĩ</th>
                  <th style={{ padding: '10px' }}>Phòng</th>
                  <th style={{ padding: '10px' }}>Dịch vụ</th>
                  <th style={{ padding: '10px' }}>Ngày / Giờ khám</th>
                  <th style={{ padding: '10px' }}>Trạng thái</th>
                  <th style={{ padding: '10px' }}>Thanh toán</th>
                  <th style={{ padding: '10px', textAlign: 'right' }}>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>#{a.id}</td>
                    <td style={{ padding: '10px', fontWeight: 600 }}>{a.patient_name}</td>
                    <td style={{ padding: '10px' }}>BS. {a.doctor_name}</td>
                    <td style={{ padding: '10px', color: 'var(--accent-teal)', fontWeight: 600 }}>{a.room_name || 'Chưa xếp phòng'}</td>
                    <td style={{ padding: '10px' }}>{a.service_name}</td>
                    <td style={{ padding: '10px' }}>
                      <p>{a.work_date}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--accent-blue)' }}>{a.slot_start} - {a.slot_end}</p>
                    </td>
                    <td style={{ padding: '10px' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700,
                        background: a.status === 'CONFIRMED' ? '#f0fdf4' : a.status === 'EXAMINED' ? '#eff6ff' : a.status === 'PENDING' ? '#fffbeb' : '#fef2f2',
                        color: a.status === 'CONFIRMED' ? '#15803d' : a.status === 'EXAMINED' ? '#2563eb' : a.status === 'PENDING' ? '#b45309' : '#b91c1c'
                      }}>
                        {a.status === 'PENDING' ? 'Chờ xác nhận' : a.status === 'CONFIRMED' ? 'Đã xác nhận' : a.status === 'EXAMINED' ? 'Đã khám' : 'Đã hủy'}
                      </span>
                    </td>
                    <td style={{ padding: '10px' }}>
                      {a.status === 'CANCELLED' ? (
                        <span style={{
                          padding: '2px 8px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700,
                          background: '#fef2f2',
                          color: '#b91c1c'
                        }}>
                          Đã hủy
                        </span>
                      ) : a.payment_status === 'PAID' ? (
                        <span style={{
                          padding: '2px 8px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700,
                          background: '#f0fdf4',
                          color: '#15803d'
                        }}>
                          Đã thanh toán
                        </span>
                      ) : (
                        <span style={{
                          padding: '2px 8px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700,
                          background: '#fffbeb',
                          color: '#b45309'
                        }}>
                          Chờ thanh toán
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '10px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        {a.status === 'PENDING' && (
                          <button onClick={() => handleConfirmAppointment(a.id)} className="btn-primary" style={{ width: 'auto', padding: '4px 10px', fontSize: '0.75rem' }}>
                            Xác nhận
                          </button>
                        )}
                        {a.status !== 'CANCELLED' && a.payment_status === 'PENDING' && (
                          <button onClick={() => handleConfirmPayment(a.id)} className="btn-primary" style={{ width: 'auto', padding: '4px 10px', fontSize: '0.75rem', background: 'var(--gradient-hover)' }}>
                            Thu tiền
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assign Room Modal */}
      {selectedSchedule && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '400px', padding: '28px', background: '#fff' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>🏢 Xếp phòng khám</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>Xếp phòng làm việc cho bác sĩ <strong>{selectedSchedule.doctor_name}</strong> vào ngày {selectedSchedule.work_date}.</p>
            
            <form onSubmit={handleAssignRoom} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>Chọn Phòng Khám *</label>
                <select className="input-field" style={{ color: 'var(--text-primary)', backgroundColor: 'rgba(255,255,255,0.05)' }} value={selectedRoomId} onChange={(e) => setSelectedRoomId(e.target.value)} required>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id} className="text-gray-900 bg-white">{r.name} ({r.location})</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button type="button" onClick={() => setSelectedSchedule(null)} style={{ flex: 1, padding: '10px', borderRadius: '8px', background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Hủy</button>
                <button type="submit" className="btn-primary" style={{ flex: 1.5, padding: '10px' }}>Xác nhận</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
