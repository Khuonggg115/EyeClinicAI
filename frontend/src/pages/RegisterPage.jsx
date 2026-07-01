import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    date_of_birth: '',
    gender: 'Nam',
    address: '',
    medical_history: ''
  });

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.password.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/auth/register/patient', form);
      setSuccess('Đăng ký thành công! Chuyển hướng đến trang đăng nhập...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Đã xảy ra lỗi. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const labelStyle = { display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-primary)', position: 'relative', overflow: 'hidden', padding: '40px 16px',
    }}>
      {/* Orbs */}
      <div style={{ position: 'absolute', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)', top: '-100px', left: '-100px', animation: 'float 6s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)', bottom: '-80px', right: '-80px', animation: 'float 8s ease-in-out infinite reverse' }} />

      <div className="glass-card animate-fade-in" style={{
        width: '100%', maxWidth: '480px', padding: '40px 36px', position: 'relative', zIndex: 1,
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '2.8rem', marginBottom: '8px' }}>👁️</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Đăng ký tài khoản</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>Dành riêng cho Bệnh nhân</p>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>⚠️ {error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '16px' }}>✅ {success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={labelStyle}>Họ và tên *</label>
            <input className="input-field" placeholder="Nguyễn Văn A" value={form.full_name} onChange={(e) => handleChange('full_name', e.target.value)} required />
          </div>
          <div>
            <label style={labelStyle}>📧 Email *</label>
            <input type="email" className="input-field" placeholder="email@example.com" value={form.email} onChange={(e) => handleChange('email', e.target.value)} required />
          </div>
          <div>
            <label style={labelStyle}>🔒 Mật khẩu *</label>
            <input type="password" className="input-field" placeholder="Tối thiểu 8 ký tự" value={form.password} onChange={(e) => handleChange('password', e.target.value)} required />
          </div>
          <div>
            <label style={labelStyle}>📱 Số điện thoại *</label>
            <input type="tel" className="input-field" placeholder="0901234567" value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} required />
          </div>
          <div>
            <label style={labelStyle}>🎂 Ngày sinh *</label>
            <input type="date" className="input-field" value={form.date_of_birth} onChange={(e) => handleChange('date_of_birth', e.target.value)} required style={{ colorScheme: 'dark' }} />
          </div>
          <div>
            <label style={labelStyle}>⚧ Giới tính *</label>
            <select className="input-field text-white" value={form.gender} onChange={(e) => handleChange('gender', e.target.value)} required>
              <option value="Nam" className="text-gray-900 bg-white">Nam</option>
              <option value="Nữ" className="text-gray-900 bg-white">Nữ</option>
              <option value="Khác" className="text-gray-900 bg-white">Khác</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>🏠 Địa chỉ</label>
            <input className="input-field" placeholder="Số 12 Ba Đình, Hà Nội" value={form.address} onChange={(e) => handleChange('address', e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>📜 Tiền sử bệnh lý</label>
            <textarea className="input-field" placeholder="Tiểu đường, cận thị..." value={form.medical_history} onChange={(e) => handleChange('medical_history', e.target.value)} rows={2} />
          </div>

          <button id="register-submit" type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '8px' }}>
            {loading ? '⏳ Đang xử lý...' : 'Đăng ký'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" style={{ color: 'var(--accent-cyan)', textDecoration: 'none', fontWeight: 600 }}>Đăng nhập</Link>
        </p>
      </div>
    </div>
  );
}
