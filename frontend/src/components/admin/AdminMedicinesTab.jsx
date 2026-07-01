import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function AdminMedicinesTab() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [unit, setUnit] = useState('Viên');
  const [category, setCategory] = useState('Thuốc nhỏ mắt');
  const [isActive, setIsActive] = useState(true);

  const fetchMedicines = async () => {
    try {
      const res = await api.get('/api/admin/medicines');
      setMedicines(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  const handleEditClick = (m) => {
    setEditId(m.id);
    setName(m.name);
    setGenericName(m.generic_name || '');
    setUnit(m.unit || 'Viên');
    setCategory(m.category || 'Thuốc nhỏ mắt');
    setIsActive(m.is_active);
  };

  const handleCancelEdit = () => {
    setEditId(null);
    setName('');
    setGenericName('');
    setUnit('Viên');
    setCategory('Thuốc nhỏ mắt');
    setIsActive(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !unit || !category) return;
    setLoading(true);
    setError('');
    setSuccess('');
    const payload = { name, generic_name: genericName, unit, category, is_active: isActive };
    try {
      if (editId) {
        await api.put(`/api/admin/medicines/${editId}`, payload);
        setSuccess('Cập nhật thuốc thành công!');
      } else {
        await api.post('/api/admin/medicines', payload);
        setSuccess('Thêm thuốc mới thành công!');
      }
      handleCancelEdit();
      fetchMedicines();
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa loại thuốc này?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/api/admin/medicines/${id}`);
      setSuccess('Đã xóa thuốc.');
      fetchMedicines();
    } catch (err) {
      setError('Lỗi khi xóa thuốc.');
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '30px' }}>
      {/* Form side */}
      <div className="glass-card animate-fade-in" style={{ padding: '24px', height: 'fit-content' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px' }}>
          {editId ? '📝 Cập nhật thông tin thuốc' : '➕ Thêm loại thuốc mới'}
        </h3>

        {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Tên thương mại *</label>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} className="input-field" placeholder="VD: Cravit 0.5%" />
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Tên hoạt chất (không bắt buộc)</label>
            <input type="text" value={genericName} onChange={e => setGenericName(e.target.value)} className="input-field" placeholder="VD: Levofloxacin" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Đơn vị tính *</label>
              <select value={unit} onChange={e => setUnit(e.target.value)} className="input-field text-white">
                <option value="Viên" className="text-gray-900 bg-white">Viên</option>
                <option value="Viên nang" className="text-gray-900 bg-white">Viên nang</option>
                <option value="Gói" className="text-gray-900 bg-white">Gói</option>
                <option value="Lọ" className="text-gray-900 bg-white">Lọ</option>
                <option value="Ống" className="text-gray-900 bg-white">Ống</option>
                <option value="Chai" className="text-gray-900 bg-white">Chai</option>
                <option value="Tuýp" className="text-gray-900 bg-white">Tuýp</option>
                <option value="ml" className="text-gray-900 bg-white">ml</option>
                <option value="mg" className="text-gray-900 bg-white">mg</option>
                <option value="Miếng dán" className="text-gray-900 bg-white">Miếng dán</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Phân loại thuốc *</label>
              <select value={category} onChange={e => setCategory(e.target.value)} className="input-field text-white">
                <option value="Thuốc nhỏ mắt" className="text-gray-900 bg-white">Thuốc nhỏ mắt</option>
                <option value="Thuốc mỡ tra mắt" className="text-gray-900 bg-white">Thuốc mỡ tra mắt</option>
                <option value="Kháng sinh" className="text-gray-900 bg-white">Kháng sinh</option>
                <option value="Kháng viêm" className="text-gray-900 bg-white">Kháng viêm</option>
                <option value="Kháng histamine" className="text-gray-900 bg-white">Kháng histamine</option>
                <option value="Vitamin & bổ sung" className="text-gray-900 bg-white">Vitamin & bổ sung</option>
                <option value="Thuốc hạ nhãn áp" className="text-gray-900 bg-white">Thuốc hạ nhãn áp</option>
                <option value="Thuốc giãn đồng tử" className="text-gray-900 bg-white">Thuốc giãn đồng tử</option>
                <option value="Nước mắt nhân tạo" className="text-gray-900 bg-white">Nước mắt nhân tạo</option>
                <option value="Thuốc uống" className="text-gray-900 bg-white">Thuốc uống</option>
                <option value="Khác" className="text-gray-900 bg-white">Khác</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input type="checkbox" id="medActive" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
            <label htmlFor="medActive" style={{ fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer' }}>Đang quản lý sử dụng</label>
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
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px' }}>📋 Danh mục thuốc hiện có</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
          {medicines.map(m => (
            <div
              key={m.id}
              style={{
                padding: '16px', borderRadius: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-glass)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}
            >
              <div style={{ flex: 1, paddingRight: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <h4 style={{ fontWeight: 700, fontSize: '0.95rem' }}>{m.name}</h4>
                  <span style={{ fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', background: m.is_active ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)', color: m.is_active ? '#86efac' : '#fca5a5' }}>
                    {m.is_active ? 'Khả dụng' : 'Khóa'}
                  </span>
                </div>
                {m.generic_name && <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Hoạt chất: {m.generic_name}</p>}
                <p style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)' }}>Phân loại: {m.category} | ĐVT: {m.unit}</p>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button onClick={() => handleEditClick(m)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-glass)', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', color: 'var(--accent-cyan)', fontSize: '0.75rem' }}>Sửa</button>
                <button onClick={() => handleDelete(m.id)} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', color: 'var(--danger)', fontSize: '0.75rem' }}>Xóa</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
