import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function DoctorExamineModal({ appointment, onClose, onSuccess }) {
  const [medicines, setMedicines] = useState([]);
  const [chiefComplaint, setChiefComplaint] = useState(appointment.notes || '');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [prescriptions, setPrescriptions] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // AI test states
  const [aiResult, setAiResult] = useState(appointment.latest_ai_result || null);
  const [aiFile, setAiFile] = useState(null);
  const [aiPreview, setAiPreview] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  useEffect(() => {
    const fetchMeds = async () => {
      try {
        const res = await api.get('/api/doctor/medicines');
        setMedicines(res.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchMeds();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setAiError('Kích thước ảnh tối đa là 10MB.');
        return;
      }
      if (!file.type.match('image/jpeg') && !file.type.match('image/png')) {
        setAiError('Chỉ chấp nhận ảnh định dạng JPG hoặc PNG.');
        return;
      }
      setAiFile(file);
      setAiPreview(URL.createObjectURL(file));
      setAiError('');
    }
  };

  const handleAiTest = async (e) => {
    e.preventDefault();
    if (!aiFile) return;
    setAiLoading(true);
    setAiError('');
    try {
      const formData = new FormData();
      formData.append('appointment_id', appointment.appointment_id);
      formData.append('file', aiFile);
      const res = await api.post('/api/ai/test', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setAiResult(res.data);
      setAiFile(null);
      setAiPreview(null);
    } catch (err) {
      setAiError(err.response?.data?.detail || 'Lỗi khi phân tích ảnh.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddMedicine = () => {
    setPrescriptions([...prescriptions, { medicine_id: '', dosage: '1 viên', frequency: '2 lần/ngày', duration_days: 7, instructions: 'Uống sau ăn' }]);
  };

  const handleRemoveMedicine = (idx) => {
    setPrescriptions(prescriptions.filter((_, i) => i !== idx));
  };

  const handlePrescriptionChange = (idx, field, value) => {
    const list = [...prescriptions];
    list[idx][field] = value;
    setPrescriptions(list);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!diagnosis || !chiefComplaint) {
      setError('Vui lòng điền triệu chứng chính và chẩn đoán bệnh.');
      return;
    }
    for (const rx of prescriptions) {
      if (!rx.medicine_id) {
        setError('Vui lòng chọn thuốc cho tất cả các dòng kê đơn.');
        return;
      }
    }
    setLoading(true);
    setError('');
    try {
      await api.post(`/api/doctor/appointments/${appointment.appointment_id}/examine`, {
        chief_complaint: chiefComplaint,
        diagnosis,
        treatment_plan: treatmentPlan,
        doctor_notes: doctorNotes,
        prescriptions: prescriptions.map(p => ({
          ...p,
          medicine_id: Number(p.medicine_id),
          duration_days: Number(p.duration_days)
        }))
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra khi lưu bệnh án.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
      <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '1100px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', background: '#fff', overflow: 'hidden', color: '#1e293b', border: '1px solid #cbd5e1' }}>
        
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-blue)' }}>🩺 Khám bệnh nhân: {appointment.patient.full_name}</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Tuổi: {appointment.patient.age || 'N/A'} | Giới tính: {appointment.patient.gender} | Tiền sử: {appointment.patient.medical_history || 'Không có'}</p>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#64748b', fontSize: '1.3rem', cursor: 'pointer' }}>✕</button>
        </div>

        {/* Content body split */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', overflowY: 'auto', flex: 1 }}>
          
          {/* Column 1: AI Prediction & GradCAM */}
          <div style={{ padding: '24px', borderRight: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px', color: '#334155' }}>
              🔬 Phân tích võng mạc bằng AI
            </h4>
            
            <div style={{ padding: '12px', background: '#fffbeb', borderRadius: '8px', borderLeft: '3px solid #d97706', color: '#b45309', fontSize: '0.78rem', fontWeight: 600, marginBottom: '20px' }}>
              ⚠️ Kết quả phân tích AI (chỉ mang tính tham khảo)
            </div>

            {aiError && <div className="alert alert-error" style={{ marginBottom: '16px' }}>⚠️ {aiError}</div>}

            {aiResult ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: aiResult.gradcam_image ? '1fr 1fr' : '1fr', gap: '12px' }}>
                  <div>
                    <img src={aiResult.image_url.startsWith('data:') ? aiResult.image_url : `${API_URL}${aiResult.image_url}`} alt="Retina" style={{ width: '100%', height: '170px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                    <p style={{ fontSize: '0.72rem', color: '#64748b', textAlign: 'center', marginTop: '4px', fontWeight: 500 }}>Ảnh gốc võng mạc</p>
                  </div>
                  {aiResult.gradcam_image && (
                    <div>
                      <img src={aiResult.gradcam_image} alt="GradCAM" style={{ width: '100%', height: '170px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                      <p style={{ fontSize: '0.72rem', color: '#64748b', textAlign: 'center', marginTop: '4px', fontWeight: 500 }}>Ảnh GradCAM++ (Vùng phát hiện bệnh)</p>
                    </div>
                  )}
                </div>

                <div style={{ padding: '16px', borderRadius: '10px', background: '#fff', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><span style={{ color: '#64748b' }}>Chẩn đoán AI:</span><strong style={{ color: '#1e293b' }}>{aiResult.condition_name}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><span style={{ color: '#64748b' }}>Độ tin cậy:</span><strong style={{ color: 'var(--accent-blue)' }}>{(aiResult.confidence_score * 100).toFixed(1)}%</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><span style={{ color: '#64748b' }}>Mức độ:</span>
                    <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700, 
                      background: aiResult.severity_level === 'NONE' ? '#f0fdf4' : aiResult.severity_level === 'LOW' ? '#eff6ff' : aiResult.severity_level === 'MEDIUM' ? '#fffbeb' : aiResult.severity_level === 'HIGH' ? '#ffedd5' : '#fef2f2',
                      color: aiResult.severity_level === 'NONE' ? '#16a34a' : aiResult.severity_level === 'LOW' ? '#2563eb' : aiResult.severity_level === 'MEDIUM' ? '#d97706' : aiResult.severity_level === 'HIGH' ? '#ea580c' : '#dc2626'
                    }}>
                      {aiResult.severity_level}
                    </span>
                  </div>
                  {aiResult.recommendation && <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: '8px', marginTop: '8px', fontSize: '0.78rem', color: '#475569', lineHeight: 1.4 }}><strong>Khuyến nghị AI:</strong> {aiResult.recommendation}</div>}
                </div>
                
                <button type="button" onClick={() => { setAiResult(null); setAiFile(null); setAiPreview(null); }} className="btn-primary" style={{ width: 'auto', alignSelf: 'flex-end', background: 'transparent', border: '1px solid #cbd5e1', color: '#64748b', padding: '6px 12px', fontSize: '0.8rem' }}>Chụp lại ảnh khác</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {aiLoading ? (
                  <div style={{ padding: '48px 24px', textAlign: 'center', background: '#fff', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
                    <div style={{ width: '100%', height: '4px', background: '#e2e8f0', borderRadius: '2px', overflow: 'hidden', marginBottom: '12px' }}>
                      <div className="animate-pulse" style={{ width: '70%', height: '100%', background: 'var(--accent-blue)', borderRadius: '2px' }} />
                    </div>
                    <p style={{ color: '#475569', fontSize: '0.9rem', fontWeight: 500 }}>AI đang phân tích ảnh võng mạc...</p>
                  </div>
                ) : (
                  <div style={{ padding: '24px', textAlign: 'center', background: '#fff', borderRadius: '10px', border: '2px dashed #cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '2.5rem' }}>📷</span>
                    <p style={{ color: '#475569', fontSize: '0.85rem', fontWeight: 500 }}>Tải lên ảnh võng mạc của bệnh nhân (JPG/PNG, tối đa 10MB)</p>
                    <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} id="examine-ai-upload" />
                    <label htmlFor="examine-ai-upload" className="btn-primary" style={{ width: 'auto', padding: '8px 16px', fontSize: '0.82rem', cursor: 'pointer', background: '#e0f2fe', color: 'var(--accent-blue)', border: '1px solid #bae6fd' }}>Chọn file ảnh</label>
                    
                    {aiPreview && (
                      <div style={{ marginTop: '12px', width: '100%', maxWidth: '240px' }}>
                        <img src={aiPreview} alt="Preview" style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                        <button type="button" onClick={handleAiTest} className="btn-primary" style={{ marginTop: '8px', padding: '8px', fontSize: '0.82rem' }}>⚡ Bắt đầu phân tích AI</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Column 2: Diagnosis and Prescriptions Form */}
          <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', borderLeft: 'none' }}>
            {error && <div className="alert alert-error">⚠️ {error}</div>}

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: 600 }}>Triệu chứng chính *</label>
              <textarea rows={2} required value={chiefComplaint} onChange={e => setChiefComplaint(e.target.value)} className="input-field" placeholder="VD: Mắt mờ, nhìn hình biến dạng..." style={{ color: '#1e293b', background: '#fff' }} />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: 600 }}>Chẩn đoán của bác sĩ *</label>
              <input type="text" required value={diagnosis} onChange={e => setDiagnosis(e.target.value)} className="input-field" placeholder="VD: Đục thủy tinh thể, Thoái hóa hoàng điểm..." style={{ color: '#1e293b', background: '#fff' }} />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: 600 }}>Phác đồ / Kế hoạch điều trị</label>
              <textarea rows={2} value={treatmentPlan} onChange={e => setTreatmentPlan(e.target.value)} className="input-field" placeholder="VD: Nhỏ mắt hàng ngày, theo dõi tái khám sau 1 tháng..." style={{ color: '#1e293b', background: '#fff' }} />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: 600 }}>Ghi chú thêm</label>
              <textarea rows={1} value={doctorNotes} onChange={e => setDoctorNotes(e.target.value)} className="input-field" placeholder="Ghi chú thêm..." style={{ color: '#1e293b', background: '#fff' }} />
            </div>

            {/* Prescriptions Grid */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-blue)' }}>💊 Kê đơn thuốc</span>
                <button type="button" onClick={handleAddMedicine} style={{ padding: '4px 10px', fontSize: '0.75rem', borderRadius: '6px', cursor: 'pointer', background: '#e0f2fe', color: 'var(--accent-blue)', border: '1px solid #bae6fd' }}>+ Thêm thuốc</button>
              </div>

              {prescriptions.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', background: '#f8fafc', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  {prescriptions.map((rx, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1.2fr 0.7fr 0.5fr', gap: '6px', alignItems: 'center' }}>
                      <select required value={rx.medicine_id} onChange={e => handlePrescriptionChange(idx, 'medicine_id', e.target.value)} className="input-field text-gray-900 bg-white" style={{ padding: '6px 8px', fontSize: '0.75rem', color: '#1e293b', background: '#fff' }}>
                        <option value="" className="text-gray-900 bg-white">-- Thuốc --</option>
                        {medicines.map(m => (
                          <option key={m.id} value={m.id} className="text-gray-900 bg-white">{m.name} ({m.generic_name})</option>
                        ))}
                      </select>
                      <input type="text" placeholder="Liều lượng" value={rx.dosage} onChange={e => handlePrescriptionChange(idx, 'dosage', e.target.value)} className="input-field" style={{ padding: '6px 8px', fontSize: '0.75rem', color: '#1e293b', background: '#fff' }} />
                      <input type="text" placeholder="Tần suất" value={rx.frequency} onChange={e => handlePrescriptionChange(idx, 'frequency', e.target.value)} className="input-field" style={{ padding: '6px 8px', fontSize: '0.75rem', color: '#1e293b', background: '#fff' }} />
                      <input type="number" min={1} placeholder="Ngày" value={rx.duration_days} onChange={e => handlePrescriptionChange(idx, 'duration_days', e.target.value)} className="input-field" style={{ padding: '6px 8px', fontSize: '0.75rem', color: '#1e293b', background: '#fff' }} />
                      <button type="button" onClick={() => handleRemoveMedicine(idx)} style={{ background: 'transparent', border: 'none', color: '#ef4444', fontSize: '1rem', cursor: 'pointer', textAlign: 'center' }}>🗑️</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Form actions */}
            <div style={{ display: 'flex', gap: '12px', marginTop: 'auto', paddingTop: '12px' }}>
              <button type="button" onClick={onClose} style={{ flex: 1, padding: '10px', borderRadius: '8px', background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1', cursor: 'pointer', fontSize: '0.85rem' }}>Hủy bỏ</button>
              <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1.5, padding: '10px', fontSize: '0.85rem' }}>{loading ? 'Đang lưu...' : 'Lưu kết quả khám'}</button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
}
