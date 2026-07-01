import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function AdminPatientTab() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);

  const [form, setForm] = useState({ email: '', full_name: '', phone: '', gender: 'Nam', date_of_birth: '', address: '', medical_history: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadPatients = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/patients');
      setPatients(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
  }, []);

  const handleOpenEdit = (item) => {
    setEditId(item.id);
    setForm({
      email: item.email,
      full_name: item.full_name,
      phone: item.phone || '',
      gender: item.gender || 'Nam',
      date_of_birth: item.date_of_birth ? item.date_of_birth.substring(0, 10) : '',
      address: item.address || '',
      medical_history: item.medical_history || ''
    });
    setError('');
    setSuccess('');
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bệnh nhân này? Toàn bộ lịch hẹn và hồ sơ bệnh án liên quan sẽ bị xóa.')) return;
    try {
      await api.delete(`/api/admin/patients/${id}`);
      setPatients((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xóa bệnh nhân.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await api.put(`/api/admin/patients/${editId}`, form);
      setPatients((prev) => prev.map((p) => (p.id === editId ? res.data : p)));
      setSuccess('Cập nhật thông tin bệnh nhân thành công.');
      setTimeout(() => setShowModal(false), 1000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra.');
    }
  };

  return (
    <div style={{ marginTop: '20px' }}>
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>🏥 Danh sách Bệnh nhân</h3>
      </div>

      {loading ? (
        <p>Đang tải dữ liệu...</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 8px' }}>Mã BN</th>
                <th style={{ padding: '12px 8px' }}>Họ và tên</th>
                <th style={{ padding: '12px 8px' }}>Email</th>
                <th style={{ padding: '12px 8px' }}>Số điện thoại</th>
                <th style={{ padding: '12px 8px' }}>Giới tính</th>
                <th style={{ padding: '12px 8px' }}>Ngày sinh</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>#{p.id}</td>
                  <td style={{ padding: '12px 8px', fontWeight: 600 }}>{p.full_name}</td>
                  <td style={{ padding: '12px 8px' }}>{p.email}</td>
                  <td style={{ padding: '12px 8px' }}>{p.phone || '-'}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--accent-blue)' }}>{p.gender || '-'}</td>
                  <td style={{ padding: '12px 8px' }}>{p.date_of_birth || '-'}</td>
                  <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                    <button onClick={() => handleOpenEdit(p)} style={{ marginRight: '8px', padding: '4px 10px', borderRadius: '6px', border: '1px solid #3b82f6', background: 'transparent', color: '#3b82f6', cursor: 'pointer', fontSize: '0.75rem' }}>Sửa</button>
                    <button onClick={() => handleDelete(p.id)} style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #ef4444', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem' }}>Xóa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '480px', padding: '28px', background: '#fff' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px' }}>📝 Sửa thông tin Bệnh nhân</h3>
            {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>⚠️ {error}</div>}
            {success && <div className="alert alert-success" style={{ marginBottom: '16px' }}>✅ {success}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Họ và tên *</label>
                <input required className="input-field" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Email *</label>
                <input type="email" required className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Số điện thoại *</label>
                <input type="tel" required className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Giới tính *</label>
                  <select className="input-field text-white" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} required>
                    <option value="Nam" className="text-gray-900 bg-white">Nam</option>
                    <option value="Nữ" className="text-gray-900 bg-white">Nữ</option>
                    <option value="Khác" className="text-gray-900 bg-white">Khác</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Ngày sinh *</label>
                  <input type="date" required className="input-field" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Địa chỉ</label>
                <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Tiền sử bệnh lý</label>
                <textarea className="input-field" value={form.medical_history} onChange={(e) => setForm({ ...form, medical_history: e.target.value })} rows={2} />
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '10px', borderRadius: '8px', background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Hủy</button>
                <button type="submit" className="btn-primary" style={{ flex: 1.5, padding: '10px' }}>Lưu</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
