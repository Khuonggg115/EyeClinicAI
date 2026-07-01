import { useNavigate } from 'react-router-dom';
import PatientNavbar from '../../components/PatientNavbar';

export default function PatientAITest() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <PatientNavbar />
      <main style={{ padding: '48px 24px', maxWidth: '720px', margin: '0 auto' }}>
        <div className="glass-card animate-fade-in" style={{ padding: '40px 32px', background: '#fff', border: '1px solid #cbd5e1', color: '#1e293b', textAlign: 'center' }}>
          
          <div style={{ fontSize: '4.5rem', marginBottom: '20px' }}>🔬</div>
          
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '12px', color: 'var(--accent-blue)' }}>
            Dịch vụ Phân tích Võng mạc AI (GradCAM++)
          </h1>
          
          <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '24px' }}>
            Chào mừng bạn đến với hệ thống sàng lọc bệnh võng mạc đái tháo đường bằng trí tuệ nhân tạo. 
            Để đảm bảo chất lượng hình ảnh chụp võng mạc đạt tiêu chuẩn phân tích y khoa, 
            <strong> quy trình chụp ảnh và phân tích AI sẽ được thực hiện trực tiếp bởi bác sĩ</strong> tại phòng khám trong quá trình thăm khám của bạn.
          </p>

          <div style={{ background: '#f0f9ff', padding: '20px', borderRadius: '12px', borderLeft: '4px solid var(--accent-blue)', textAlign: 'left', marginBottom: '32px', fontSize: '0.88rem' }}>
            <h4 style={{ fontWeight: 700, color: '#0369a1', marginBottom: '8px' }}>📋 Các bước thực hiện:</h4>
            <ol style={{ paddingLeft: '18px', color: '#0c4a6e', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <li>Bệnh nhân chọn dịch vụ có tích hợp AI (ví dụ: <strong>Sàng lọc võng mạc AI</strong>) và tiến hành đặt lịch khám.</li>
              <li>Bác sĩ tiếp nhận lịch hẹn, tiến hành chụp ảnh đáy mắt (võng mạc) bằng thiết bị chuyên dụng.</li>
              <li>Bác sĩ gửi ảnh võng mạc lên hệ thống AI để phát hiện tổn thương và hiển thị biểu đồ GradCAM++ khoanh vùng bệnh.</li>
              <li>Kết quả phân tích y khoa và ảnh mô tả được lưu tự động vào lịch sử sức khỏe của bệnh nhân.</li>
            </ol>
          </div>

          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
            <button
              onClick={() => navigate('/patient/ai-history')}
              style={{
                padding: '12px 28px', borderRadius: '10px', fontSize: '0.95rem', fontWeight: 600,
                cursor: 'pointer', transition: 'all 0.3s ease', fontFamily: 'Inter',
                background: 'transparent', color: '#64748b', border: '1px solid #cbd5e1',
              }}
              onMouseEnter={e => { e.target.style.borderColor = 'var(--accent-blue)'; e.target.style.color = 'var(--accent-blue)'; }}
              onMouseLeave={e => { e.target.style.borderColor = '#cbd5e1'; e.target.style.color = '#64748b'; }}
            >
              📋 Xem lịch sử phân tích
            </button>
            
            <button
              onClick={() => navigate('/patient/book')}
              className="btn-primary"
              style={{ width: 'auto', padding: '12px 32px', fontSize: '0.95rem' }}
            >
              📅 Đặt lịch khám ngay
            </button>
          </div>

          <div style={{ padding: '10px', background: '#fffbeb', borderRadius: '6px', borderLeft: '3px solid #d97706', color: '#b45309', fontSize: '0.75rem', fontWeight: 600, marginTop: '32px', textAlign: 'left' }}>
            ⚠️ Lưu ý: Kết quả phân tích AI chỉ mang tính chất tham khảo chuyên môn và phải được kiểm tra lại bởi bác sĩ chuyên khoa mắt trước khi đưa ra quyết định điều trị.
          </div>

        </div>
      </main>
    </div>
  );
}
