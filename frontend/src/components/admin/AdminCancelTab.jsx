import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function AdminCancelTab() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadSchedules = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/schedules-pending-cancel');
      setSchedules(res.data || []);
    } catch (err) {
      console.error('Lỗi khi tải danh sách yêu cầu nghỉ:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedules();
  }, []);

  const handleApprove = async (id) => {
    if (!window.confirm('Phê duyệt yêu cầu hủy lịch này? Tất cả các lịch đặt của bệnh nhân trong lịch này sẽ tự động bị HỦY và các slot sẽ bị KHÓA.')) return;
    try {
      await api.post(`/api/admin/schedules/${id}/approve-cancel`);
      alert('Đã phê duyệt hủy lịch làm việc.');
      loadSchedules();
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi phê duyệt.');
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Từ chối yêu cầu hủy lịch này? Lịch hẹn vẫn sẽ được giữ nguyên.')) return;
    try {
      await api.post(`/api/admin/schedules/${id}/reject-cancel`);
      alert('Đã từ chối yêu cầu hủy lịch.');
      loadSchedules();
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi từ chối.');
    }
  };

  return (
    <div style={{ marginTop: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>📅 Danh sách yêu cầu nghỉ / Hủy lịch làm việc</h3>
      </div>

      {loading ? (
        <p>Đang tải dữ liệu...</p>
      ) : schedules.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <p>Không có yêu cầu hủy lịch nào đang chờ phê duyệt.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 8px' }}>Mã Lịch</th>
                <th style={{ padding: '12px 8px' }}>Bác sĩ</th>
                <th style={{ padding: '12px 8px' }}>Ngày nghỉ</th>
                <th style={{ padding: '12px 8px' }}>Khung giờ</th>
                <th style={{ padding: '12px 8px' }}>Trạng thái</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>#{s.id}</td>
                  <td style={{ padding: '12px 8px', fontWeight: 600 }}>BS. {s.doctor_name}</td>
                  <td style={{ padding: '12px 8px' }}>{s.work_date}</td>
                  <td style={{ padding: '12px 8px' }}>{s.start_time} - {s.end_time}</td>
                  <td style={{ padding: '12px 8px' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700, background: '#fffbeb', color: '#b45309' }}>
                      {s.cancel_status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                    <button onClick={() => handleApprove(s.id)} style={{ marginRight: '8px', padding: '6px 12px', borderRadius: '6px', background: '#16a34a', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>Duyệt</button>
                    <button onClick={() => handleReject(s.id)} style={{ padding: '6px 12px', borderRadius: '6px', background: '#ef4444', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>Từ chối</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
