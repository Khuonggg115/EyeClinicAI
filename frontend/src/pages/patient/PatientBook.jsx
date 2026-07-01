import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import PatientNavbar from '../../components/PatientNavbar';

export default function PatientBook() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Specialty, 2: Service, 3: Doctor, 4: Date & Slot, 5: Confirm
  const [specialties, setSpecialties] = useState([]);
  const [services, setServices] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);

  const [selectedSpecialty, setSelectedSpecialty] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSpecs = async () => {
      try {
        const res = await api.get('/api/patient/specialties');
        setSpecialties(res.data || []);
      } catch (err) {
        setError('Không thể tải danh sách chuyên khoa.');
      }
    };
    fetchSpecs();
  }, []);

  const handleSelectSpecialty = async (spec) => {
    setSelectedSpecialty(spec);
    setSelectedService(null);
    setSelectedDoctor(null);
    setSelectedSlot(null);
    setError('');
    setLoading(true);
    try {
      const [resServ, resDoc] = await Promise.all([
        api.get(`/api/patient/services?specialty_id=${spec.id}`),
        api.get(`/api/patient/doctors?specialty_id=${spec.id}`)
      ]);
      setServices(resServ.data || []);
      setDoctors(resDoc.data || []);
      setStep(2);
    } catch (err) {
      setError('Lỗi khi tải dữ liệu chuyên khoa.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      const fetchSlots = async () => {
        try {
          const res = await api.get(`/api/patient/slots?doctor_id=${selectedDoctor.id}&date_str=${selectedDate}`);
          setSlots(res.data || []);
        } catch (err) {
          setError('Không thể tải danh sách khung giờ trống.');
        }
      };
      fetchSlots();
    }
  }, [selectedDoctor, selectedDate]);

  const handleBook = async () => {
    setLoading(true);
    setError('');
    try {
      await api.post('/api/patient/appointments/book', {
        doctor_id: selectedDoctor.id,
        service_id: selectedService.id,
        time_slot_id: selectedSlot.id,
        notes: notes || null
      });
      navigate('/patient/appointments');
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra khi đặt lịch.');
    } finally {
      setLoading(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <PatientNavbar />
      <main style={{ padding: '48px 24px', maxWidth: '720px', margin: '0 auto' }}>
        <div className="glass-card animate-fade-in" style={{ padding: '32px', background: '#fff', border: '1px solid #cbd5e1', color: '#1e293b' }}>
          
          {/* Progress Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px', borderBottom: '1px solid #cbd5e1', paddingBottom: '16px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-blue)' }}>Đặt lịch khám bệnh</h2>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Bước {step} / 5</span>
          </div>

          {error && <div className="alert alert-error" style={{ marginBottom: '20px' }}>⚠️ {error}</div>}

          {/* STEP 1: Specialty */}
          {step === 1 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>Bước 1: Chọn Chuyên Khoa</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                {specialties.map(spec => (
                  <div
                    key={spec.id}
                    onClick={() => handleSelectSpecialty(spec)}
                    style={{
                      padding: '20px', borderRadius: '10px', cursor: 'pointer', transition: 'all 0.2s ease',
                      background: '#f8fafc', border: '1px solid #cbd5e1', textAlign: 'center'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-blue)'; e.currentTarget.style.background = '#f0f9ff'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#f8fafc'; }}
                  >
                    <span style={{ fontSize: '2rem' }}>🏥</span>
                    <h4 style={{ fontWeight: 700, marginTop: '8px', color: '#1e293b' }}>{spec.name}</h4>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>{spec.description || 'Hỗ trợ tư vấn và khám chuyên khoa.'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: Service */}
          {step === 2 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>Bước 2: Chọn dịch vụ khám ({selectedSpecialty?.name})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                {services.map(s => (
                  <div
                    key={s.id}
                    onClick={() => setSelectedService(s)}
                    style={{
                      padding: '16px 20px', borderRadius: '10px', cursor: 'pointer', transition: 'all 0.2s ease',
                      background: selectedService?.id === s.id ? '#f0f9ff' : '#f8fafc',
                      border: selectedService?.id === s.id ? '2px solid var(--accent-blue)' : '1px solid #cbd5e1',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: '6px' }}>
                      <span style={{ color: '#1e293b' }}>{s.name}</span>
                      <span style={{ color: '#16a34a' }}>{s.price.toLocaleString('vi-VN')}đ</span>
                    </div>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>{s.description}</p>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setStep(1)} style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Quay lại</button>
                <button disabled={!selectedService} onClick={() => setStep(3)} className="btn-primary" style={{ flex: 1.5 }}>Tiếp tục</button>
              </div>
            </div>
          )}

          {/* STEP 3: Doctor */}
          {step === 3 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>Bước 3: Chọn bác sĩ khám</h3>
              {doctors.length === 0 ? (
                <p style={{ color: '#dc2626', marginBottom: '24px', fontSize: '0.9rem' }}>Hiện chưa có bác sĩ nào thuộc chuyên khoa này hoạt động.</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                  {doctors.map(d => (
                    <div
                      key={d.id}
                      onClick={() => setSelectedDoctor(d)}
                      style={{
                        padding: '16px', borderRadius: '10px', cursor: 'pointer', transition: 'all 0.2s ease',
                        background: selectedDoctor?.id === d.id ? '#f0f9ff' : '#f8fafc',
                        border: selectedDoctor?.id === d.id ? '2px solid var(--accent-blue)' : '1px solid #cbd5e1',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '2.2rem', marginBottom: '8px' }}>🩺</div>
                      <h4 style={{ fontWeight: 700, marginBottom: '4px', color: '#1e293b' }}>BS. {d.full_name}</h4>
                      <p style={{ fontSize: '0.78rem', color: '#64748b', minHeight: '36px', lineHeight: 1.3 }}>{d.bio || 'Bác sĩ chuyên khoa.'}</p>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setStep(2)} style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Quay lại</button>
                <button disabled={!selectedDoctor} onClick={() => setStep(4)} className="btn-primary" style={{ flex: 1.5 }}>Tiếp tục</button>
              </div>
            </div>
          )}

          {/* STEP 4: Date & Slot */}
          {step === 4 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Bước 4: Chọn ngày & giờ khám</h3>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '0.8rem', color: '#475569', display: 'block', marginBottom: '6px', fontWeight: 600 }}>Chọn ngày khám:</label>
                <input
                  type="date"
                  min={todayStr}
                  value={selectedDate}
                  onChange={(e) => { setSelectedDate(e.target.value); setSelectedSlot(null); }}
                  className="input-field"
                  style={{ color: '#1e293b', background: '#fff' }}
                />
              </div>

              {selectedDate && (
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ fontSize: '0.8rem', color: '#475569', display: 'block', marginBottom: '8px', fontWeight: 600 }}>Khung giờ trống:</label>
                  {slots.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: '#d97706' }}>Không có lịch khám trống vào ngày này hoặc bác sĩ không hoạt động.</p>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                      {slots.map(s => {
                        const isDisabled = s.status !== 'AVAILABLE';
                        const isSel = selectedSlot?.id === s.id;
                        return (
                          <button
                            key={s.id}
                            disabled={isDisabled}
                            onClick={() => setSelectedSlot(s)}
                            style={{
                              padding: '10px 4px', borderRadius: '8px', border: '1px solid',
                              cursor: isDisabled ? 'not-allowed' : 'pointer',
                              borderColor: isSel ? 'var(--accent-blue)' : !isDisabled ? '#cbd5e1' : 'transparent',
                              background: isSel ? '#e0f2fe' : !isDisabled ? '#fff' : '#f1f5f9',
                              color: isSel ? 'var(--accent-blue)' : !isDisabled ? '#1e293b' : '#94a3b8',
                              fontSize: '0.8rem', fontWeight: 600, transition: 'all 0.2s ease',
                            }}
                          >
                            {s.slot_start}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setStep(3)} style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Quay lại</button>
                <button disabled={!selectedSlot} onClick={() => setStep(5)} className="btn-primary" style={{ flex: 1.5 }}>Tiếp tục</button>
              </div>
            </div>
          )}

          {/* STEP 5: Confirm */}
          {step === 5 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>Bước 5: Xác nhận thông tin</h3>
              <div style={{ padding: '16px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #cbd5e1', marginBottom: '20px', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}><span style={{ color: '#64748b' }}>Chuyên khoa:</span><strong>{selectedSpecialty.name}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}><span style={{ color: '#64748b' }}>Dịch vụ:</span><strong>{selectedService.name}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}><span style={{ color: '#64748b' }}>Bác sĩ khám:</span><strong>BS. {selectedDoctor.full_name}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}><span style={{ color: '#64748b' }}>Thời gian khám:</span><strong>{selectedSlot.slot_start} | Ngày {selectedDate}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #cbd5e1', paddingTop: '10px' }}><span style={{ color: '#64748b', fontWeight: 700 }}>Tổng chi phí:</span><strong style={{ color: '#16a34a', fontSize: '1.05rem' }}>{selectedService.price.toLocaleString('vi-VN')} đ</strong></div>
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ fontSize: '0.8rem', color: '#475569', display: 'block', marginBottom: '6px', fontWeight: 600 }}>Ghi chú triệu chứng:</label>
                <textarea rows={3} placeholder="VD: Mắt mờ đột ngột, nhìn nhòe, mỏi mắt..." value={notes} onChange={(e) => setNotes(e.target.value)} className="input-field" style={{ resize: 'none', color: '#1e293b', background: '#fff' }} />
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={() => setStep(4)} style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Quay lại</button>
                <button disabled={loading} onClick={handleBook} className="btn-primary" style={{ flex: 1.5 }}>{loading ? 'Đang đặt lịch...' : 'Xác nhận & Đặt ngay'}</button>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
