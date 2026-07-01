import { useState, useEffect } from 'react';
import api from '../../api/axios';
import PatientNavbar from '../../components/PatientNavbar';

export default function PatientMedicalRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        setLoading(true);
        const res = await api.get('/api/patient/medical-records');
        setRecords(res.data || []);
      } catch (err) {
        setError('Không thể tải hồ sơ sức khỏe.');
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <PatientNavbar />
      <main style={{ padding: '48px 24px', maxWidth: '750px', margin: '0 auto' }}>
        <div className="animate-fade-in">
          
          <div style={{ marginBottom: '32px' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px', color: '#1e293b' }}>📁 Hồ sơ sức khỏe</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Bệnh án và đơn thuốc điều trị của bạn tại phòng khám
            </p>
          </div>

          {error && <div className="alert alert-error" style={{ marginBottom: '20px' }}>⚠️ {error}</div>}

          {loading ? (
            <p style={{ color: 'var(--text-secondary)' }}>Đang tải hồ sơ bệnh án...</p>
          ) : records.length === 0 ? (
            <div className="glass-card" style={{ padding: '48px 24px', textAlign: 'center', background: '#fff', border: '1px solid #cbd5e1' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 600 }}>Không tìm thấy hồ sơ bệnh án nào.</p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                ⚠️ <strong>Lưu ý:</strong> Bạn chỉ có thể xem hồ sơ bệnh án và đơn thuốc của các ca khám đã hoàn thành thanh toán phí dịch vụ. Vui lòng thanh toán tại quầy tiếp đón để xem chi tiết.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className="glass-card"
                  style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', background: '#fff', border: '1px solid #cbd5e1', color: '#1e293b' }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 500 }}>Mã bệnh án: #{rec.id}</span>
                      <h3 style={{ fontSize: '1rem', fontWeight: 800, marginTop: '2px', color: 'var(--accent-blue)' }}>Bác sĩ chẩn đoán: BS. {rec.doctor_name}</h3>
                      {rec.specialty_name && <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Chuyên khoa: {rec.specialty_name}</span>}
                    </div>
                    <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Ngày khám: {rec.examined_at}</span>
                  </div>

                  {/* Body details */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.88rem' }}>
                    <div>
                      <span style={{ color: '#475569', fontWeight: 700 }}>Triệu chứng chính: </span>
                      <p style={{ color: '#1e293b', marginTop: '4px', background: '#f8fafc', padding: '10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>{rec.chief_complaint}</p>
                    </div>
                    <div>
                      <span style={{ color: '#475569', fontWeight: 700 }}>Chẩn đoán y khoa: </span>
                      <p style={{ marginTop: '4px', fontWeight: 700, background: '#f0f9ff', padding: '10px', borderRadius: '6px', border: '1px solid #bae6fd', color: '#0369a1' }}>{rec.diagnosis}</p>
                    </div>
                    <div>
                      <span style={{ color: '#475569', fontWeight: 700 }}>Kế hoạch điều trị / Phác đồ: </span>
                      <p style={{ color: '#1e293b', marginTop: '4px', lineHeight: 1.5, background: '#f8fafc', padding: '10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>{rec.treatment_plan}</p>
                    </div>
                    {rec.doctor_notes && (
                      <div>
                        <span style={{ color: '#475569', fontWeight: 700 }}>Ghi chú của bác sĩ: </span>
                        <p style={{ color: '#475569', marginTop: '4px', fontStyle: 'italic', background: '#f8fafc', padding: '10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>{rec.doctor_notes}</p>
                      </div>
                    )}
                  </div>

                  {/* Prescriptions */}
                  {rec.prescriptions && rec.prescriptions.length > 0 && (
                    <div style={{ marginTop: '12px', borderTop: '1px solid #cbd5e1', paddingTop: '16px' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '8px', color: 'var(--accent-blue)' }}>💊 Đơn thuốc đính kèm:</h4>
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid #cbd5e1', color: '#64748b' }}>
                              <th style={{ padding: '8px 4px' }}>Tên thuốc</th>
                              <th style={{ padding: '8px 4px' }}>Liều lượng</th>
                              <th style={{ padding: '8px 4px' }}>Tần suất</th>
                              <th style={{ padding: '8px 4px' }}>Thời gian</th>
                              <th style={{ padding: '8px 4px' }}>Cách dùng</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rec.prescriptions.map((rx, idx) => (
                              <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '10px 4px', fontWeight: 600, color: '#1e293b' }}>{rx.medicine_name} <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 400 }}>({rx.generic_name})</span></td>
                                <td style={{ padding: '10px 4px' }}>{rx.dosage} ({rx.unit})</td>
                                <td style={{ padding: '10px 4px' }}>{rx.frequency}</td>
                                <td style={{ padding: '10px 4px' }}>{rx.duration_days} ngày</td>
                                <td style={{ padding: '10px 4px', color: '#64748b' }}>{rx.instructions || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
