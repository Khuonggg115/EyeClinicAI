import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function StaffCategoryTabs() {
  const [subTab, setSubTab] = useState('specialties'); // specialties | rooms | services | medicines
  const [list, setList] = useState([]);
  const [specialties, setSpecialties] = useState([]); // needed for Service form
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form states
  const [specForm, setSpecForm] = useState({ name: '', description: '' });
  const [roomForm, setRoomForm] = useState({ name: '', location: '', description: '' });
  const [servForm, setServForm] = useState({ name: '', specialty_id: '', description: '', price: '' });
  const [medForm, setMedForm] = useState({ name: '', generic_name: '', unit: 'Viên', category: 'Thuốc nhỏ mắt' });

  // Edit states
  const [editingItem, setEditingItem] = useState(null);
  const [editSpecForm, setEditSpecForm] = useState({ name: '', description: '' });
  const [editRoomForm, setEditRoomForm] = useState({ name: '', location: '', description: '' });
  const [editServForm, setEditServForm] = useState({ name: '', specialty_id: '', description: '', price: '' });
  const [editMedForm, setEditMedForm] = useState({ name: '', generic_name: '', unit: 'Viên', category: 'Thuốc nhỏ mắt' });

  const loadData = async () => {
    setLoading(true);
    try {
      if (subTab === 'specialties') {
        const res = await api.get('/api/staff/specialties');
        setList(res.data || []);
      } else if (subTab === 'rooms') {
        const res = await api.get('/api/staff/rooms');
        setList(res.data || []);
      } else if (subTab === 'services') {
        const [resServ, resSpecs] = await Promise.all([
          api.get('/api/staff/services'),
          api.get('/api/staff/specialties')
        ]);
        setList(resServ.data || []);
        setSpecialties(resSpecs.data || []);
        if (resSpecs.data?.length > 0) {
          setServForm((prev) => ({ ...prev, specialty_id: resSpecs.data?.[0]?.id || '' }));
        }
      } else if (subTab === 'medicines') {
        const res = await api.get('/api/staff/medicines');
        setList(res.data || []);
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || 'Lỗi khi tải dữ liệu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    setShowAddForm(false);
    setEditingItem(null);
  }, [subTab]);

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa mục này?')) return;
    try {
      await api.delete(`/api/staff/${subTab}/${id}`);
      setList((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi xóa.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let payload = {};
      if (subTab === 'specialties') payload = specForm;
      else if (subTab === 'rooms') payload = roomForm;
      else if (subTab === 'services') payload = { ...servForm, price: parseFloat(servForm.price) };
      else if (subTab === 'medicines') payload = medForm;

      const res = await api.post(`/api/staff/${subTab}`, payload);
      setList((prev) => [...prev, res.data]);
      setShowAddForm(false);
      
      // Reset forms
      setSpecForm({ name: '', description: '' });
      setRoomForm({ name: '', location: '', description: '' });
      setServForm({ name: '', specialty_id: specialties?.[0]?.id || '', description: '', price: '' });
      setMedForm({ name: '', generic_name: '', unit: 'Viên', category: 'Thuốc nhỏ mắt' });
      alert('Thêm thành công!');
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi lưu.');
    }
  };

  const handleEditClick = (item) => {
    setEditingItem(item);
    if (subTab === 'specialties') {
      setEditSpecForm({ name: item.name || '', description: item.description || '' });
    } else if (subTab === 'rooms') {
      setEditRoomForm({ name: item.name || '', location: item.location || '', description: item.description || '' });
    } else if (subTab === 'services') {
      setEditServForm({ name: item.name || '', specialty_id: item.specialty_id || '', description: item.description || '', price: item.price || '' });
    } else if (subTab === 'medicines') {
      setEditMedForm({ name: item.name || '', generic_name: item.generic_name || '', unit: item.unit || 'Viên', category: item.category || 'Thuốc nhỏ mắt' });
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    try {
      let payload = {};
      if (subTab === 'specialties') payload = editSpecForm;
      else if (subTab === 'rooms') payload = editRoomForm;
      else if (subTab === 'services') payload = { ...editServForm, price: parseFloat(editServForm.price) };
      else if (subTab === 'medicines') payload = editMedForm;

      const res = await api.put(`/api/staff/${subTab}/${editingItem.id}`, payload);
      
      // Update list dynamically in place
      setList((prev) => prev.map((item) => item.id === editingItem.id ? res.data : item));
      setEditingItem(null);
      alert('Cập nhật thành công!');
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi cập nhật.');
    }
  };

  return (
    <div>
      {/* Category sub-tab buttons */}
      <div className="tab-group" style={{ maxWidth: '640px', marginBottom: '20px' }}>
        <button className={`tab-btn ${subTab === 'specialties' ? 'active' : ''}`} onClick={() => setSubTab('specialties')}>🧪 Chuyên khoa</button>
        <button className={`tab-btn ${subTab === 'rooms' ? 'active' : ''}`} onClick={() => setSubTab('rooms')}>🏢 Phòng khám</button>
        <button className={`tab-btn ${subTab === 'services' ? 'active' : ''}`} onClick={() => setSubTab('services')}>💸 Dịch vụ khám</button>
        <button className={`tab-btn ${subTab === 'medicines' ? 'active' : ''}`} onClick={() => setSubTab('medicines')}>💊 Thuốc</button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>
          {subTab === 'specialties' && '🧪 Danh mục Chuyên khoa'}
          {subTab === 'rooms' && '🏢 Danh mục Phòng khám'}
          {subTab === 'services' && '💸 Danh mục Dịch vụ khám'}
          {subTab === 'medicines' && '💊 Danh mục Thuốc'}
        </h4>
        <button onClick={() => setShowAddForm(!showAddForm)} className="btn-primary" style={{ width: 'auto', padding: '8px 16px', fontSize: '0.85rem' }}>
          {showAddForm ? 'Hủy bỏ' : '+ Thêm mới'}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleSubmit} className="glass-card" style={{ padding: '20px', background: '#f8fafc', marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>➕ Nhập thông tin chi tiết</h4>
          
          {subTab === 'specialties' && (
            <>
              <input required className="input-field" placeholder="Tên chuyên khoa (VD: Võng mạc)" value={specForm.name} onChange={(e) => setSpecForm({ ...specForm, name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              <input className="input-field" placeholder="Mô tả chuyên khoa" value={specForm.description} onChange={(e) => setSpecForm({ ...specForm, description: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
            </>
          )}

          {subTab === 'rooms' && (
            <>
              <input required className="input-field" placeholder="Tên phòng (VD: Phòng 101)" value={roomForm.name} onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              <input required className="input-field" placeholder="Vị trí (VD: Tầng 1)" value={roomForm.location} onChange={(e) => setRoomForm({ ...roomForm, location: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              <input className="input-field" placeholder="Mô tả phòng khám" value={roomForm.description} onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
            </>
          )}

          {subTab === 'services' && (
            <>
              <input required className="input-field" placeholder="Tên dịch vụ (VD: Sàng lọc võng mạc)" value={servForm.name} onChange={(e) => setServForm({ ...servForm, name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              <select className="input-field" value={servForm.specialty_id} onChange={(e) => setServForm({ ...servForm, specialty_id: e.target.value })} required style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>
                {specialties.map((s) => (
                  <option key={s.id} value={s.id} style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>{s.name}</option>
                ))}
              </select>
              <input type="number" step="1000" required className="input-field" placeholder="Giá dịch vụ (VNĐ)" value={servForm.price} onChange={(e) => setServForm({ ...servForm, price: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              <input className="input-field" placeholder="Mô tả dịch vụ" value={servForm.description} onChange={(e) => setServForm({ ...servForm, description: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
            </>
          )}

          {subTab === 'medicines' && (
            <>
              <input required className="input-field" placeholder="Tên thuốc (VD: Tobradex)" value={medForm.name} onChange={(e) => setMedForm({ ...medForm, name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              <input className="input-field" placeholder="Hoạt chất chính (VD: Tobramycin)" value={medForm.generic_name} onChange={(e) => setMedForm({ ...medForm, generic_name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select className="input-field" value={medForm.unit} onChange={(e) => setMedForm({ ...medForm, unit: e.target.value })} style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>
                  {['Viên','Viên nang','Gói','Lọ','Ống','Chai','Tuýp','ml','mg','Miếng dán'].map((u) => (
                    <option key={u} value={u} style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>{u}</option>
                  ))}
                </select>
                <select className="input-field" value={medForm.category} onChange={(e) => setMedForm({ ...medForm, category: e.target.value })} style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>
                  {['Thuốc nhỏ mắt','Thuốc mỡ tra mắt','Kháng sinh','Kháng viêm','Kháng histamine','Vitamin & bổ sung','Thuốc hạ nhãn áp','Thuốc giãn đồng tử','Nước mắt nhân tạo','Thuốc uống','Khác'].map((c) => (
                    <option key={c} value={c} style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>{c}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '10px 20px', fontSize: '0.85rem' }}>Lưu thông tin</button>
        </form>
      )}

      {loading ? (
        <p>Đang tải dữ liệu...</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #cbd5e1', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '10px' }}>ID</th>
                <th style={{ padding: '10px' }}>Tên</th>
                {subTab === 'rooms' && <th style={{ padding: '10px' }}>Vị trí</th>}
                {subTab === 'services' && <th style={{ padding: '10px' }}>Chuyên khoa</th>}
                {subTab === 'services' && <th style={{ padding: '10px' }}>Giá tiền</th>}
                {subTab === 'medicines' && <th style={{ padding: '10px' }}>Đơn vị / Phân loại</th>}
                <th style={{ padding: '10px' }}>Mô tả / Hoạt chất</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {list.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>#{item.id}</td>
                  <td style={{ padding: '10px', fontWeight: 600 }}>{item.name}</td>
                  {subTab === 'rooms' && <td style={{ padding: '10px' }}>{item.location}</td>}
                  {subTab === 'services' && (
                    <td style={{ padding: '10px' }}>
                      {item?.specialty?.name || specialties.find(s => s.id === Number(item?.specialty_id))?.name || 'Không có'}
                    </td>
                  )}
                  {subTab === 'services' && <td style={{ padding: '10px', color: '#16a34a', fontWeight: 600 }}>{item?.price?.toLocaleString('vi-VN') || '0'}đ</td>}
                  {subTab === 'medicines' && (
                    <td style={{ padding: '10px' }}>
                      <p>{item.unit}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--accent-teal)' }}>{item.category}</p>
                    </td>
                  )}
                  <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>
                    {subTab === 'medicines' ? item.generic_name || '-' : item.description || '-'}
                  </td>
                  <td style={{ padding: '10px', textAlign: 'right' }}>
                    <button 
                      onClick={() => handleEditClick(item)} 
                      style={{ 
                        marginRight: '8px', 
                        padding: '4px 10px', 
                        borderRadius: '6px', 
                        border: '1px solid #d97706', 
                        background: 'transparent', 
                        color: '#d97706', 
                        cursor: 'pointer', 
                        fontSize: '0.75rem',
                        fontWeight: 600
                      }}
                      onMouseEnter={(e) => { e.target.style.background = '#fffbeb'; }}
                      onMouseLeave={(e) => { e.target.style.background = 'transparent'; }}
                    >
                      Sửa
                    </button>
                    <button 
                      onClick={() => handleDelete(item.id)} 
                      style={{ 
                        padding: '4px 10px', 
                        borderRadius: '6px', 
                        border: '1px solid #ef4444', 
                        background: 'transparent', 
                        color: '#ef4444', 
                        cursor: 'pointer', 
                        fontSize: '0.75rem',
                        fontWeight: 600
                      }}
                      onMouseEnter={(e) => { e.target.style.background = '#fef2f2'; }}
                      onMouseLeave={(e) => { e.target.style.background = 'transparent'; }}
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999,
          padding: '16px'
        }}>
          <div className="glass-card animate-fade-in" style={{
            width: '100%',
            maxWidth: '500px',
            background: '#ffffff',
            color: '#1e293b',
            padding: '24px',
            border: '1px solid #cbd5e1',
            boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-blue)' }}>
                ✏️ Chỉnh sửa {subTab === 'specialties' && 'Chuyên khoa'}
                {subTab === 'rooms' && 'Phòng khám'}
                {subTab === 'services' && 'Dịch vụ khám'}
                {subTab === 'medicines' && 'Thuốc'}
              </h3>
              <button 
                type="button" 
                onClick={() => setEditingItem(null)} 
                style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {subTab === 'specialties' && (
                <>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Tên chuyên khoa *</label>
                    <input required className="input-field" value={editSpecForm.name} onChange={(e) => setEditSpecForm({ ...editSpecForm, name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Mô tả chuyên khoa</label>
                    <input className="input-field" value={editSpecForm.description} onChange={(e) => setEditSpecForm({ ...editSpecForm, description: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                </>
              )}

              {subTab === 'rooms' && (
                <>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Tên phòng *</label>
                    <input required className="input-field" value={editRoomForm.name} onChange={(e) => setEditRoomForm({ ...editRoomForm, name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Vị trí *</label>
                    <input required className="input-field" value={editRoomForm.location} onChange={(e) => setEditRoomForm({ ...editRoomForm, location: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Mô tả phòng khám</label>
                    <input className="input-field" value={editRoomForm.description} onChange={(e) => setEditRoomForm({ ...editRoomForm, description: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                </>
              )}

              {subTab === 'services' && (
                <>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Tên dịch vụ *</label>
                    <input required className="input-field" value={editServForm.name} onChange={(e) => setEditServForm({ ...editServForm, name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Chuyên khoa *</label>
                    <select className="input-field" value={editServForm.specialty_id} onChange={(e) => setEditServForm({ ...editServForm, specialty_id: e.target.value })} required style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>
                      {specialties.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Giá dịch vụ (VNĐ) *</label>
                    <input type="number" step="1000" required className="input-field" value={editServForm.price} onChange={(e) => setEditServForm({ ...editServForm, price: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Mô tả dịch vụ</label>
                    <input className="input-field" value={editServForm.description} onChange={(e) => setEditServForm({ ...editServForm, description: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                </>
              )}

              {subTab === 'medicines' && (
                <>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Tên thuốc *</label>
                    <input required className="input-field" value={editMedForm.name} onChange={(e) => setEditMedForm({ ...editMedForm, name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Hoạt chất chính</label>
                    <input className="input-field" value={editMedForm.generic_name} onChange={(e) => setEditMedForm({ ...editMedForm, generic_name: e.target.value })} style={{ color: '#1e293b', background: '#fff' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Đơn vị tính</label>
                      <select className="input-field" value={editMedForm.unit} onChange={(e) => setEditMedForm({ ...editMedForm, unit: e.target.value })} style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>
                        {['Viên','Viên nang','Gói','Lọ','Ống','Chai','Tuýp','ml','mg','Miếng dán'].map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Phân loại thuốc</label>
                      <select className="input-field" value={editMedForm.category} onChange={(e) => setEditMedForm({ ...editMedForm, category: e.target.value })} style={{ color: '#1e293b', backgroundColor: '#ffffff' }}>
                        {['Thuốc nhỏ mắt','Thuốc mỡ tra mắt','Kháng sinh','Kháng viêm','Kháng histamine','Vitamin & bổ sung','Thuốc hạ nhãn áp','Thuốc giãn đồng tử','Nước mắt nhân tạo','Thuốc uống','Khác'].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                <button type="button" onClick={() => setEditingItem(null)} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'transparent', color: '#64748b', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 }}>
                  Hủy
                </button>
                <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '8px 24px', fontSize: '0.85rem' }}>
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
