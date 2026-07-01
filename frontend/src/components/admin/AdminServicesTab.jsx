import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function AdminServicesTab() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [isActive, setIsActive] = useState(true);

  const fetchServices = async () => {
    try {
      const res = await api.get('/api/admin/services');
      setServices(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleEditClick = (s) => {
    setEditId(s.id);
    setName(s.name);
    setDescription(s.description || '');
    setPrice(s.price);
    setIsActive(s.is_active);
  };

  const handleCancelEdit = () => {
    setEditId(null);
    setName('');
    setDescription('');
    setPrice('');
    setIsActive(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !price) return;
    setLoading(true);
    setError('');
    setSuccess('');
    const payload = { name, description, price: Number(price), is_active: isActive };
    try {
      if (editId) {
        await api.put(`/api/admin/services/${editId}`, payload);
        setSuccess('Cập nhật dịch vụ thành công!');
      } else {
        await api.post('/api/admin/services', payload);
        setSuccess('Thêm dịch vụ thành công!');
      }
      handleCancelEdit();
      fetchServices();
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa dịch vụ này?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/api/admin/services/${id}`);
      setSuccess('Đã xóa dịch vụ.');
      fetchServices();
    } catch (err) {
      setError('Lỗi khi xóa dịch vụ.');
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '30px' }}>
      {/* Form side */}
      <div className="glass-card animate-fade-in" style={{ padding: '24px', height: 'fit-content' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px' }}>
          {editId ? '📝 Cập nhật dịch vụ' : '➕ Thêm dịch vụ mới'}
        </h3>

        {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Tên dịch vụ *</label>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} className="input-field" placeholder="VD: Khám mắt tổng quát" />
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Giá dịch vụ (VNĐ) *</label>
            <input type="number" required value={price} onChange={e => setPrice(e.target.value)} className="input-field" placeholder="VD: 150000" />
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Mô tả chi tiết</label>
            <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} className="input-field" placeholder="Nhập mô tả dịch vụ..." />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input type="checkbox" id="isActive" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
            <label htmlFor="isActive" style={{ fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer' }}>Kích hoạt dịch vụ</label>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            {editId && <button type="button" onClick={handleCancelEdit} style={{ flex: 1, padding: '10px', borderRadius: '8px', background: 'transparent', color: '#fff', border: '1px solid var(--border-glass)', cursor: 'pointer' }}>Hủy</button>}
            <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1.5, padding: '10px' }}>
              {loading ? 'Đang lưu...' : editId ? 'Cập nhật' : 'Thêm mới'}
            </button>
          </div>
        </form>
      </div>

      {/* List side */}
      <div className="glass-card animate-fade-in" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px' }}>📋 Danh sách dịch vụ hiện có</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
          {services.map(s => (
            <div
              key={s.id}
              style={{
                padding: '16px', borderRadius: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-glass)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}
            >
              <div style={{ flex: 1, paddingRight: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <h4 style={{ fontWeight: 700, fontSize: '0.95rem' }}>{s.name}</h4>
                  <span style={{ fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px', background: s.is_active ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)', color: s.is_active ? '#86efac' : '#fca5a5' }}>
                    {s.is_active ? 'Hoạt động' : 'Tắt'}
                  </span>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.3 }}>{s.description || 'Chưa có mô tả.'}</p>
                <strong style={{ fontSize: '0.85rem', color: 'var(--accent-teal)', display: 'block', marginTop: '6px' }}>{s.price.toLocaleString('vi-VN')} đ</strong>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button onClick={() => handleEditClick(s)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-glass)', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', color: 'var(--accent-cyan)', fontSize: '0.75rem' }}>Sửa</button>
                <button onClick={() => handleDelete(s.id)} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', color: 'var(--danger)', fontSize: '0.75rem' }}>Xóa</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
