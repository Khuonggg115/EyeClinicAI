import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function AdminStaffTab() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [form, setForm] = useState({ email: '', password: '', full_name: '', phone: '', is_active: true });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadStaff = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/staff');
      setStaff(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleOpenAdd = () => {
    setEditId(null);
    setForm({ email: '', password: '', full_name: '', phone: '', is_active: true });
    setError('');
    setSuccess('');
    setShowModal(true);
  };

  const handleOpenEdit = (item) => {
    setEditId(item.id);
    setForm({ email: item.email, password: '', full_name: item.full_name, phone: item.phone || '', is_active: item.is_active });
    setError('');
    setSuccess('');
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) return;
    try {
      await api.delete(`/api/admin/staff/${id}`);
      setStaff((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xóa nhân viên.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editId) {
        const res = await api.put(`/api/admin/staff/${editId}`, {
          full_name: form.full_name,
          email: form.email,
          phone: form.phone || null,
          is_active: form.is_active
        });
        setStaff((prev) => prev.map((item) => (item.id === editId ? res.data : item)));
        setSuccess('Cập nhật nhân viên thành công.');
      } else {
        const res = await api.post('/api/admin/staff', form);
        setStaff((prev) => [...prev, res.data]);
        setSuccess('Thêm nhân viên mới thành công.');
      }
      setTimeout(() => setShowModal(false), 1000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra.');
    }
  };

  return (
    <div style={{ marginTop: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>👤 Danh sách Nhân viên y tế</h3>
        <button onClick={handleOpenAdd} className="btn-primary" style={{ width: 'auto', padding: '8px 16px', fontSize: '0.85rem' }}>+ Thêm Nhân viên</button>
      </div>

      {loading ? (
        <p>Đang tải dữ liệu...</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 8px' }}>Mã NV</th>
                <th style={{ padding: '12px 8px' }}>Họ và tên</th>
                <th style={{ padding: '12px 8px' }}>Email</th>
                <th style={{ padding: '12px 8px' }}>Số điện thoại</th>
                <th style={{ padding: '12px 8px' }}>Trạng thái</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>#{s.id}</td>
                  <td style={{ padding: '12px 8px', fontWeight: 600 }}>{s.full_name}</td>
                  <td style={{ padding: '12px 8px' }}>{s.email}</td>
                  <td style={{ padding: '12px 8px' }}>{s.phone || '-'}</td>
                  <td style={{ padding: '12px 8px' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700, background: s.is_active ? '#f0fdf4' : '#fef2f2', color: s.is_active ? '#15803d' : '#b91c1c' }}>
                      {s.is_active ? 'Hoạt động' : 'Khoá'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                    <button onClick={() => handleOpenEdit(s)} style={{ marginRight: '8px', padding: '4px 10px', borderRadius: '6px', border: '1px solid #3b82f6', background: 'transparent', color: '#3b82f6', cursor: 'pointer', fontSize: '0.75rem' }}>Sửa</button>
                    <button onClick={() => handleDelete(s.id)} style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #ef4444', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem' }}>Xóa</button>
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
          <div className="glass-card" style={{ width: '100%', maxWidth: '440px', padding: '28px', background: '#fff' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px' }}>
              {editId ? '📝 Sửa nhân viên' : '➕ Thêm nhân viên mới'}
            </h3>
            {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>⚠️ {error}</div>}
            {success && <div className="alert alert-success" style={{ marginBottom: '16px' }}>✅ {success}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Họ và tên *</label>
                <input required className="input-field" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Email *</label>
                <input type="email" required className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              {!editId && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Mật khẩu tạm *</label>
                  <input type="password" required className="input-field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </div>
              )}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Số điện thoại</label>
                <input type="tel" className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              {editId && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                  <input type="checkbox" id="staff-active" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  <label htmlFor="staff-active" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>Tài khoản hoạt động</label>
                </div>
              )}
              <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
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
