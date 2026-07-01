import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function AdminUsersTab() {
  const [subTab, setSubTab] = useState('doctors'); // doctors | patients
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);

  // Edit states
  const [editUser, setEditUser] = useState(null); // { type: 'doctor'|'patient', data: object }
  const [formData, setFormData] = useState({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      if (subTab === 'doctors') {
        const res = await api.get('/api/admin/doctors');
        setDoctors(res.data || []);
      } else {
        const res = await api.get('/api/admin/patients');
        setPatients(res.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [subTab]);

  const handleEditClick = (type, user) => {
    setEditUser({ type, data: user });
    setFormData({ ...user });
    setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setError('');
    try {
      if (editUser.type === 'doctor') {
        await api.put(`/api/admin/doctors/${editUser.data.id}`, {
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone || null,
          specialty: formData.specialty,
          license_number: formData.license_number,
          is_active: formData.is_active,
        });
      } else {
        await api.put(`/api/admin/patients/${editUser.data.id}`, {
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone || null,
          gender: formData.gender,
          date_of_birth: formData.date_of_birth,
        });
      }
      setEditUser(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Lỗi khi cập nhật thông tin.');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa người dùng này? Hành động này sẽ xóa sạch dữ liệu liên quan.')) return;
    try {
      if (type === 'doctor') {
        await api.delete(`/api/admin/doctors/${id}`);
      } else {
        await api.delete(`/api/admin/patients/${id}`);
      }
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xóa người dùng.');
    }
  };

  const labelStyle = { display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 };
  const actionBtnStyle = { padding: '5px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', border: '1px solid' };

  return (
    <div className="glass-card animate-fade-in" style={{ padding: '24px', position: 'relative' }}>
      {/* Sub-tabs header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>👤 Quản lý danh sách người dùng</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Quản lý thông tin tài khoản bác sĩ và bệnh nhân đã đăng ký trên hệ thống
          </p>
        </div>
        <div className="tab-group" style={{ width: '260px' }}>
          <button onClick={() => setSubTab('doctors')} className={`tab-btn ${subTab === 'doctors' ? 'active' : ''}`}>Bác sĩ</button>
          <button onClick={() => setSubTab('patients')} className={`tab-btn ${subTab === 'patients' ? 'active' : ''}`}>Bệnh nhân</button>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Đang tải dữ liệu...</p>
      ) : subTab === 'doctors' ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 8px' }}>Mã BS</th>
                <th style={{ padding: '12px 8px' }}>Họ và tên</th>
                <th style={{ padding: '12px 8px' }}>Email</th>
                <th style={{ padding: '12px 8px' }}>Số điện thoại</th>
                <th style={{ padding: '12px 8px' }}>Chuyên khoa</th>
                <th style={{ padding: '12px 8px' }}>Số CCHN</th>
                <th style={{ padding: '12px 8px' }}>Trạng thái</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>#{d.id}</td>
                  <td style={{ padding: '12px 8px', fontWeight: 600, color: 'var(--text-primary)' }}>BS. {d.full_name}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{d.email}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{d.phone || '-'}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--accent-cyan)', fontWeight: 500 }}>{d.specialty}</td>
                  <td style={{ padding: '12px 8px', fontFamily: 'monospace' }}>{d.license_number}</td>
                  <td style={{ padding: '12px 8px' }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700,
                      background: d.is_active ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                      color: d.is_active ? '#86efac' : '#fca5a5'
                    }}>{d.is_active ? 'Hoạt động' : 'Chưa kích hoạt'}</span>
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                      <button onClick={() => handleEditClick('doctor', d)} style={{ ...actionBtnStyle, background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', borderColor: 'rgba(6,182,212,0.2)' }}>Sửa</button>
                      <button onClick={() => handleDelete('doctor', d.id)} style={{ ...actionBtnStyle, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.2)' }}>Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-secondary)' }}>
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
                <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>#{p.id}</td>
                  <td style={{ padding: '12px 8px', fontWeight: 600, color: 'var(--text-primary)' }}>{p.full_name}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{p.email}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{p.phone || '-'}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--accent-cyan)' }}>{p.gender || '-'}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{p.date_of_birth || '-'}</td>
                  <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                      <button onClick={() => handleEditClick('patient', p)} style={{ ...actionBtnStyle, background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', borderColor: 'rgba(6,182,212,0.2)' }}>Sửa</button>
                      <button onClick={() => handleDelete('patient', p.id)} style={{ ...actionBtnStyle, background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', borderColor: 'rgba(239,68,68,0.2)' }}>Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal Overlay */}
      {editUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(5, 7, 16, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '480px', padding: '28px', background: '#0a0f1e' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px' }}>
              📝 Cập nhật thông tin {editUser.type === 'doctor' ? 'Bác sĩ' : 'Bệnh nhân'}
            </h3>

            {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>Họ và tên</label>
                <input required className="input-field" value={formData.full_name || ''} onChange={e => setFormData({ ...formData, full_name: e.target.value })} />
              </div>

              <div>
                <label style={labelStyle}>Email</label>
                <input type="email" required className="input-field" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value })} />
              </div>

              <div>
                <label style={labelStyle}>Số điện thoại</label>
                <input type="tel" className="input-field" value={formData.phone || ''} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="VD: 0901234567" />
              </div>

              {editUser.type === 'doctor' ? (
                <>
                  <div>
                    <label style={labelStyle}>Chuyên khoa</label>
                    <input required className="input-field" value={formData.specialty || ''} onChange={e => setFormData({ ...formData, specialty: e.target.value })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Số CCHN</label>
                    <input required className="input-field" value={formData.license_number || ''} onChange={e => setFormData({ ...formData, license_number: e.target.value })} pattern="\d{9,10}" title="Nhập 9-10 chữ số" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                    <input type="checkbox" id="edit-doc-active" checked={!!formData.is_active} onChange={e => setFormData({ ...formData, is_active: e.target.checked })} />
                    <label htmlFor="edit-doc-active" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>Tài khoản hoạt động / Đã duyệt</label>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label style={labelStyle}>Giới tính</label>
                    <select required className="input-field text-white" value={formData.gender || ''} onChange={e => setFormData({ ...formData, gender: e.target.value })}>
                      <option value="Nam" className="text-gray-900 bg-white">Nam</option>
                      <option value="Nữ" className="text-gray-900 bg-white">Nữ</option>
                      <option value="Khác" className="text-gray-900 bg-white">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Ngày sinh</label>
                    <input type="date" required className="input-field" value={formData.date_of_birth || ''} onChange={e => setFormData({ ...formData, date_of_birth: e.target.value })} style={{ colorScheme: 'dark' }} />
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" onClick={() => setEditUser(null)} style={{ flex: 1, padding: '10px', borderRadius: '8px', background: 'transparent', color: '#fff', border: '1px solid var(--border-glass)', cursor: 'pointer', fontSize: '0.85rem' }}>Hủy bỏ</button>
                <button type="submit" disabled={saveLoading} className="btn-primary" style={{ flex: 1.5, padding: '10px', fontSize: '0.85rem' }}>
                  {saveLoading ? '⏳ Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
