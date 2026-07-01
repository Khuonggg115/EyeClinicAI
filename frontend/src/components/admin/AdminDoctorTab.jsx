import { useState, useEffect } from 'react';
import api from '../../api/axios';

const styles = {
  cell: { padding: '12px 8px' },
  header: { borderBottom: '1px solid #e2e8f0', color: 'var(--text-secondary)' },
  row: { borderBottom: '1px solid #f1f5f9' },
  btnApprove: { padding: '6px 12px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 },
  btnReject: { padding: '6px 12px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 },
  btnEdit: { marginRight: '8px', padding: '4px 10px', borderRadius: '6px', border: '1px solid #3b82f6', background: 'transparent', color: '#3b82f6', cursor: 'pointer', fontSize: '0.75rem' },
  btnDelete: { padding: '4px 10px', borderRadius: '6px', border: '1px solid #ef4444', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem' }
};

export default function AdminDoctorTab() {
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ email: '', password: '', full_name: '', phone: '', specialty_id: '', is_verified: true });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [resDocs, resSpecs] = await Promise.all([
        api.get('/api/admin/doctors'),
        api.get('/api/staff/specialties')
      ]);
      setDoctors(resDocs.data || []);
      setSpecialties(resSpecs.data || []);
      if (resSpecs.data?.length > 0) {
        setForm((prev) => ({ ...prev, specialty_id: resSpecs.data[0].id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleOpenAdd = () => {
    setEditId(null);
    setForm({ email: '', password: '', full_name: '', phone: '', specialty_id: specialties[0]?.id || '', is_verified: true, license_number: '', issued_date: '', expires_date: '', license_image: null });
    setError(''); setSuccess(''); setShowModal(true);
  };

  const handleOpenEdit = (item) => {
    setEditId(item.id);
    setForm({ email: item.email, password: '', full_name: item.full_name, phone: item.phone || '', specialty_id: item.specialty_id || '', is_verified: true, license_number: '', issued_date: '', expires_date: '', license_image: null });
    setError(''); setSuccess(''); setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bác sĩ này? Tất cả lịch hẹn và hồ sơ bệnh án liên quan sẽ bị xóa.')) return;
    try {
      await api.delete(`/api/admin/doctors/${id}`);
      setDoctors((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xóa bác sĩ.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    
    if (!editId) {
      const licNum = (form.license_number || '').trim();
      if (licNum.length < 6 || licNum.length > 12 || !/^\d+$/.test(licNum)) {
        setError('Số chứng chỉ phải gồm 6-12 chữ số.');
        return;
      }
    }

    try {
      if (editId) {
        const res = await api.put(`/api/admin/doctors/${editId}`, {
          full_name: form.full_name, email: form.email, phone: form.phone || null, specialty_id: parseInt(form.specialty_id), is_verified: form.is_verified
        });
        setDoctors((prev) => prev.map((d) => (d.id === editId ? { ...d, ...res.data, specialty_name: specialties.find(s => s.id === res.data.specialty_id)?.name } : d)));
        setSuccess('Cập nhật bác sĩ thành công.');
      } else {
        const formData = new FormData();
        formData.append('email', form.email);
        formData.append('password', form.password);
        formData.append('full_name', form.full_name);
        formData.append('phone', form.phone || '');
        formData.append('specialty_id', form.specialty_id);
        formData.append('license_number', (form.license_number || '').trim());
        formData.append('issued_date', form.issued_date);
        formData.append('expires_date', form.expires_date);
        if (form.license_image) formData.append('license_image', form.license_image);
        else { setError('Vui lòng tải lên ảnh chứng chỉ hành nghề.'); return; }

        const res = await api.post('/api/admin/create-doctor', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        setDoctors((prev) => [...prev, { ...res.data, specialty_name: specialties.find(s => s.id === res.data.specialty_id)?.name }]);
        setSuccess('Thêm bác sĩ mới thành công.');
      }
      setTimeout(() => setShowModal(false), 1000);
    } catch (err) {
      console.error("[SUBMIT ERROR]", err);
      const errMsg = err.response?.data?.detail;
      if (typeof errMsg === 'string') setError(errMsg);
      else if (Array.isArray(errMsg)) setError(errMsg.map(e => e.msg || JSON.stringify(e)).join(', '));
      else if (typeof errMsg === 'object' && errMsg !== null) setError(JSON.stringify(errMsg));
      else setError(err.response?.data?.message || err.message || 'Có lỗi xảy ra.');
    }
  };

  return (
    <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '30px' }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>🩺 Danh sách Bác sĩ</h3>
          <button onClick={handleOpenAdd} className="btn-primary" style={{ width: 'auto', padding: '8px 16px', fontSize: '0.85rem' }}>+ Thêm Bác sĩ</button>
        </div>

        {loading ? <p>Đang tải dữ liệu...</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
              <thead>
                <tr style={styles.header}>
                  <th style={styles.cell}>Mã BS</th>
                  <th style={styles.cell}>Họ và tên</th>
                  <th style={styles.cell}>Email</th>
                  <th style={styles.cell}>Số điện thoại</th>
                  <th style={styles.cell}>Chuyên khoa</th>
                  <th style={{ ...styles.cell, textAlign: 'right' }}>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((d) => (
                  <tr key={d.id} style={styles.row}>
                    <td style={{ ...styles.cell, color: 'var(--text-secondary)' }}>#{d.id}</td>
                    <td style={{ ...styles.cell, fontWeight: 600 }}>BS. {d.full_name}</td>
                    <td style={styles.cell}>{d.email}</td>
                    <td style={styles.cell}>{d.phone || '-'}</td>
                    <td style={{ ...styles.cell, color: 'var(--accent-teal)', fontWeight: 500 }}>{d.specialty_name}</td>
                    <td style={{ ...styles.cell, textAlign: 'right' }}>
                      <button onClick={() => handleOpenEdit(d)} style={styles.btnEdit}>Sửa</button>
                      <button onClick={() => handleDelete(d.id)} style={styles.btnDelete}>Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '440px', padding: '28px', background: '#fff', color: '#1e293b' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px' }}>{editId ? '📝 Sửa bác sĩ' : '➕ Thêm bác sĩ mới'}</h3>
            {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>⚠️ {error}</div>}
            {success && <div className="alert alert-success" style={{ marginBottom: '16px' }}>✅ {success}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Họ và tên *</label>
                <input required className="input-field" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Email *</label>
                <input type="email" required className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              </div>
              {!editId && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Mật khẩu tạm *</label>
                  <input type="password" required className="input-field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                </div>
              )}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Số điện thoại</label>
                <input type="tel" className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Chuyên khoa *</label>
                <select className="input-field" style={{ color: '#1e293b', backgroundColor: '#ffffff' }} value={form.specialty_id} onChange={(e) => setForm({ ...form, specialty_id: e.target.value })} required>
                  {specialties.map((s) => (
                    <option key={s.id} value={s.id} style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>{s.name}</option>
                  ))}
                </select>
              </div>
              {!editId && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Số chứng chỉ hành nghề *</label>
                    <input required className="input-field" placeholder="6-12 chữ số" value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Ngày cấp *</label>
                      <input type="date" required className="input-field" style={{ colorScheme: 'light', color: '#1e293b', background: '#fff' }} value={form.issued_date} onChange={(e) => setForm({ ...form, issued_date: e.target.value })} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Ngày hết hạn *</label>
                      <input type="date" required className="input-field" style={{ colorScheme: 'light', color: '#1e293b', background: '#fff' }} value={form.expires_date} onChange={(e) => setForm({ ...form, expires_date: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>Ảnh chứng chỉ hành nghề *</label>
                    <input type="file" required className="input-field" accept="image/*" onChange={(e) => setForm({ ...form, license_image: e.target.files[0] })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                </>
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
