import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import PatientNavbar from '../../components/PatientNavbar';

const SEVERITY_COLORS = {
  NONE: '#16a34a',
  LOW: '#2563eb',
  MEDIUM: '#d97706',
  HIGH: '#ea580c',
  CRITICAL: '#dc2626',
};

function formatDate(dateStr) {
  try {
    return new Date(dateStr).toLocaleString('vi-VN', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

export default function PatientAIHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        const res = await api.get('/api/ai/history');
        setHistory(res.data || []);
      } catch (err) {
        setError(err.response?.data?.detail || 'Không thể tải lịch sử phân tích.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <PatientNavbar />
      <main style={{ padding: '48px 24px', maxWidth: '1000px', margin: '0 auto' }}>
        <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: selectedItem ? '1.2fr 1fr' : '1fr', gap: '30px', transition: 'all 0.3s ease' }}>
          
          {/* History List Side */}
          <div>
            <div style={{ marginBottom: '32px' }}>
              <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px', color: '#1e293b' }}>📋 Lịch sử phân tích AI</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                Danh sách kết quả chụp võng mạc của bạn
              </p>
            </div>

            {error && <div className="alert alert-error" style={{ marginBottom: '20px' }}>⚠️ {error}</div>}

            {loading ? (
              <p style={{ color: 'var(--text-secondary)' }}>Đang tải lịch sử...</p>
            ) : history.length === 0 ? (
              <div className="glass-card" style={{ padding: '48px 24px', textAlign: 'center', background: '#fff', border: '1px solid #cbd5e1' }}>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 600 }}>Không tìm thấy lịch sử phân tích AI.</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.5, marginBottom: '20px' }}>
                  ⚠️ <strong>Lưu ý:</strong> Bạn chỉ có thể xem lịch sử chẩn đoán AI của các ca khám đã hoàn thành thanh toán. Vui lòng hoàn tất thanh toán để xem kết quả AI.
                </p>
                <Link to="/patient/appointments" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block', width: 'auto' }}>📅 Xem lịch hẹn khám</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {history.map((item) => {
                  const isSelected = selectedItem?.session_id === item.session_id;
                  const color = SEVERITY_COLORS[item.severity_level] || '#64748b';

                  return (
                    <div
                      key={item.session_id}
                      className="glass-card animate-fade-in"
                      onClick={() => setSelectedItem(item)}
                      style={{
                        padding: '20px', cursor: 'pointer', transition: 'all 0.2s ease',
                        borderLeft: `4px solid ${color}`,
                        background: isSelected ? '#f0f9ff' : '#fff',
                        borderColor: isSelected ? 'var(--accent-blue)' : '#cbd5e1',
                        borderTop: '1px solid #e2e8f0',
                        borderRight: '1px solid #e2e8f0',
                        borderBottom: '1px solid #e2e8f0',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>{formatDate(item.submitted_at)}</p>
                          <h4 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#1e293b' }}>{item.condition_name}</h4>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{
                            display: 'inline-block', padding: '3px 10px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700,
                            background: `${color}15`, color: color, border: `1px solid ${color}35`, marginBottom: '6px'
                          }}>{item.severity_level}</span>
                          <p style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1e293b' }}>{(item.confidence_score * 100).toFixed(1)}%</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details Pane Side */}
          {selectedItem && (
            <div className="glass-card animate-fade-in" style={{ padding: '24px', height: 'fit-content', position: 'sticky', top: '24px', background: '#fff', border: '1px solid #cbd5e1', color: '#1e293b' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '12px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Chi tiết phiên khám AI</h3>
                <button
                  onClick={() => setSelectedItem(null)}
                  style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '1.2rem' }}
                >✕</button>
              </div>

              {/* Images side-by-side */}
              <div style={{ display: 'grid', gridTemplateColumns: selectedItem.gradcam_image ? '1fr 1fr' : '1fr', gap: '12px', marginBottom: '20px' }}>
                <div>
                  <img
                    src={`${API_URL}${selectedItem.image_url}`}
                    alt="Ảnh gốc võng mạc"
                    style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#000' }}
                  />
                  <p style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'center', marginTop: '4px', fontWeight: 500 }}>Ảnh gốc</p>
                </div>
                {selectedItem.gradcam_image && (
                  <div>
                    <img
                      src={selectedItem.gradcam_image}
                      alt="GradCAM++ Heatmap"
                      style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#000' }}
                    />
                    <p style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'center', marginTop: '4px', fontWeight: 500 }}>Vùng AI phát hiện</p>
                  </div>
                )}
              </div>

              {/* Info */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Chẩn đoán:</span>
                  <span style={{ fontWeight: 700 }}>{selectedItem.condition_name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Độ tin cậy:</span>
                  <span style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>{(selectedItem.confidence_score * 100).toFixed(1)}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Mức độ:</span>
                  <span style={{
                    padding: '2px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700,
                    color: SEVERITY_COLORS[selectedItem.severity_level] || '#64748b',
                    background: `${SEVERITY_COLORS[selectedItem.severity_level]}22`
                  }}>{selectedItem.severity_level}</span>
                </div>

                {/* Recommendation */}
                {selectedItem.recommendation && (
                  <div style={{ padding: '12px', borderRadius: '8px', background: '#f0f9ff', borderLeft: '3px solid var(--accent-blue)' }}>
                    <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-blue)', marginBottom: '4px' }}>💡 Khuyến nghị y tế:</p>
                    <p style={{ fontSize: '0.82rem', color: '#0369a1', lineHeight: 1.4 }}>{selectedItem.recommendation}</p>
                  </div>
                )}

                {/* Probabilities distribution */}
                {selectedItem.all_probabilities && (
                  <div style={{ marginTop: '16px', borderTop: '1px solid #cbd5e1', paddingTop: '16px' }}>
                    <h4 style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '10px' }}>Phân bố xác suất các lớp:</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {Object.entries(selectedItem.all_probabilities).map(([clsName, prob]) => {
                        const pct = (prob * 100).toFixed(1);
                        const isPredict = clsName === selectedItem.condition_name || selectedItem.condition_name.includes(clsName);
                        return (
                          <div key={clsName} style={{ fontSize: '0.78rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                              <span style={{ fontWeight: isPredict ? 700 : 400, color: isPredict ? 'var(--accent-blue)' : '#475569' }}>{clsName}</span>
                              <span style={{ fontWeight: 600 }}>{pct}%</span>
                            </div>
                            <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                              <div style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: isPredict ? 'var(--accent-blue)' : '#94a3b8',
                                borderRadius: '4px'
                              }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div style={{ padding: '10px', background: '#fffbeb', borderRadius: '6px', borderLeft: '3px solid #d97706', color: '#b45309', fontSize: '0.75rem', fontWeight: 600, marginTop: '16px' }}>
                  ⚠️ Kết quả phân tích AI chỉ mang tính chất tham khảo y khoa.
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
