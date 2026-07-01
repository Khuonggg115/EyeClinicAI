import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function AdminApprovalsTab() {
  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fetchPending = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/admin/pending-doctors');
      setPendingDoctors(res.data || []);
    } catch (err) {
      setError('Không thể tải danh sách bác sĩ đang chờ duyệt.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (id) => {
    setError('');
    setMessage('');
    try {
      await api.post(`/api/admin/doctors/${id}/approve`);
      setMessage('Đã duyệt bác sĩ thành công!');
      fetchPending();
    } catch (err) {
      setError('Lỗi phê duyệt bác sĩ.');
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Bạn có chắc muốn từ chối và xóa tài khoản bác sĩ này?')) return;
    setError('');
    setMessage('');
    try {
      await api.post(`/api/admin/doctors/${id}/reject`);
      setMessage('Đã xóa yêu cầu đăng ký.');
      fetchPending();
    } catch (err) {
      setError('Lỗi từ chối đăng ký.');
    }
  };

  return (
    <div className="glass-card animate-fade-in" style={{ padding: '24px' }}>
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>📋 Danh sách bác sĩ chờ phê duyệt</h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Xem và duyệt tài khoản đăng ký mới của bác sĩ chuyên khoa
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}
      {message && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{message}</div>}

      {loading ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Đang tải danh sách...</p>
      ) : pendingDoctors.length === 0 ? (
        <div style={{ padding: '32px', textAlign: 'center', background: 'rgba(255,255,255,0.01)', borderRadius: '10px', border: '1px dashed var(--border-glass)' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Không có yêu cầu phê duyệt nào.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 8px' }}>Họ và tên</th>
                <th style={{ padding: '12px 8px' }}>Email</th>
                <th style={{ padding: '12px 8px' }}>Số điện thoại</th>
                <th style={{ padding: '12px 8px' }}>Chuyên khoa</th>
                <th style={{ padding: '12px 8px' }}>Số CCHN</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {pendingDoctors.map((doc) => (
                <tr key={doc.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <td style={{ padding: '14px 8px', fontWeight: 600, color: 'var(--text-primary)' }}>BS. {doc.full_name}</td>
                  <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>{doc.email}</td>
                  <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>{doc.phone || '-'}</td>
                  <td style={{ padding: '14px 8px', color: 'var(--accent-cyan)', fontWeight: 500 }}>{doc.specialty}</td>
                  <td style={{ padding: '14px 8px', color: 'var(--text-primary)', fontFamily: 'monospace' }}>{doc.license_number}</td>
                  <td style={{ padding: '14px 8px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                      <button
                        onClick={() => handleApprove(doc.id)}
                        className="btn-primary"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', width: 'auto', background: 'var(--success)', height: '32px' }}
                      >
                        Duyệt
                      </button>
                      <button
                        onClick={() => handleReject(doc.id)}
                        className="btn-primary"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', width: 'auto', background: 'var(--danger)', height: '32px' }}
                      >
                        Từ chối
                      </button>
                    </div>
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
