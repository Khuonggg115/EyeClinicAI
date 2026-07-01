import { useState, useEffect } from 'react';
import api from '../../api/axios';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';

export default function DoctorScheduleTab() {
  const todayStr = new Date().toISOString().split('T')[0];
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekStr = nextWeek.toISOString().split('T')[0];

  const [schedules, setSchedules] = useState([]);
  const [newDate, setNewDate] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [sliderValue, setSliderValue] = useState([480, 1020]); // 08:00 (480m) to 17:00 (1020m)
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(nextWeekStr);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const minutesToTimeStr = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const handleSliderChange = (val) => {
    if (val[1] <= val[0]) {
      return; // Prevent equal or crossed values (end_time must be strictly > start_time)
    }
    setSliderValue(val);
    setStartTime(minutesToTimeStr(val[0]));
    setEndTime(minutesToTimeStr(val[1]));
  };

  const fetchSchedules = async () => {
    try {
      const res = await api.get('/api/doctor/schedules', {
        params: { from_date: fromDate, to_date: toDate }
      });
      setSchedules(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, [fromDate, toDate]);

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    if (!newDate || !startTime || !endTime) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/api/doctor/schedules', {
        work_date: newDate,
        start_time: startTime,
        end_time: endTime
      });
      setSuccess('Đã đăng ký lịch làm việc thành công.');
      setNewDate('');
      setStartTime('08:00');
      setEndTime('17:00');
      setSliderValue([480, 1020]);
      fetchSchedules();
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra khi tạo lịch khám.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestCancel = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn gửi yêu cầu hủy lịch này? Lịch nghỉ sẽ chờ Admin phê duyệt.')) return;
    try {
      await api.post(`/api/doctor/schedules/${id}/request-cancel`);
      alert('Đã gửi yêu cầu hủy lịch làm việc.');
      fetchSchedules();
    } catch (err) {
      alert(err.response?.data?.detail || 'Lỗi khi yêu cầu hủy lịch.');
    }
  };

  const getStatusBadge = (sch) => {
    if (sch.cancel_status === 'APPROVED') {
      return { text: 'Đã hủy', bg: '#fee2e2', color: '#ef4444', border: '1px solid #fecaca' };
    }
    if (sch.cancel_status === 'PENDING') {
      return { text: 'Chờ duyệt hủy', bg: '#fef3c7', color: '#b45309', border: '1px solid #fde68a' };
    }
    if (sch.cancel_status === 'REJECTED') {
      return { text: 'Từ chối hủy', bg: '#f3f4f6', color: '#4b5563', border: '1px solid #e5e7eb' };
    }
    return { text: 'Đang hoạt động', bg: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' };
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '30px', flexWrap: 'wrap' }}>
      {/* Create schedule */}
      <div className="glass-card animate-fade-in" style={{ padding: '24px', height: 'fit-content', background: '#fff', border: '1px solid #cbd5e1', color: '#1e293b' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-blue)' }}>
          ➕ Đăng ký lịch khám mới
        </h3>
        
        {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>⚠️ {error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '16px' }}>✅ {success}</div>}

        <form onSubmit={handleCreateSchedule}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '0.85rem', color: '#475569', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
              Chọn ngày đăng ký *
            </label>
            <input
              type="date"
              min={todayStr}
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="input-field"
              required
              style={{ color: '#1e293b', background: '#fff' }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ fontSize: '0.85rem', color: '#475569', display: 'block', marginBottom: '12px', fontWeight: 600 }}>
              Khung giờ khám: <span style={{ color: 'var(--accent-blue)', fontWeight: 700 }}>{startTime} — {endTime}</span>
            </label>
            <div style={{ padding: '0 10px', marginBottom: '12px' }}>
              <Slider
                range
                min={480}
                max={1020}
                step={30}
                value={sliderValue}
                onChange={handleSliderChange}
                trackStyle={[{ backgroundColor: 'var(--accent-blue)', height: 6 }]}
                handleStyle={[
                  { borderColor: 'var(--accent-blue)', height: 20, width: 20, marginTop: -7, backgroundColor: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.2)', zIndex: 1 },
                  { borderColor: 'var(--accent-blue)', height: 20, width: 20, marginTop: -7, backgroundColor: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.2)', zIndex: 1 }
                ]}
                railStyle={{ backgroundColor: '#e2e8f0', height: 6 }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b' }}>
              <span>08:00</span>
              <span>10:00</span>
              <span>12:00</span>
              <span>14:00</span>
              <span>16:00</span>
              <span>17:00</span>
            </div>
          </div>
          
          <div style={{ padding: '12px', background: '#f0f9ff', borderRadius: '8px', borderLeft: '3px solid var(--accent-blue)', marginBottom: '20px', fontSize: '0.78rem', color: '#0369a1', lineHeight: 1.4, fontWeight: 500 }}>
            💡 Hệ thống tự động chia nhỏ thành các khung khám 30 phút trong khoảng thời gian đã đăng ký.
          </div>

          <button type="submit" disabled={loading || !newDate} className="btn-primary">
            {loading ? 'Đang đăng ký...' : 'Xác nhận đăng ký'}
          </button>
        </form>
      </div>

      {/* Schedule list */}
      <div className="glass-card animate-fade-in" style={{ padding: '24px', background: '#fff', border: '1px solid #cbd5e1', color: '#1e293b' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-blue)' }}>
            📅 Lịch khám đã đăng ký
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input type="date" className="input-field" style={{ width: '130px', padding: '6px', fontSize: '0.8rem' }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>-</span>
            <input type="date" className="input-field" style={{ width: '130px', padding: '6px', fontSize: '0.8rem' }} value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>

        {schedules.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Không tìm thấy lịch khám nào trong khoảng thời gian này.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
            {schedules.map((sch) => {
              const badge = getStatusBadge(sch);
              return (
                <div
                  key={sch.id}
                  style={{
                    padding: '16px',
                    borderRadius: '10px',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <h4 style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b' }}>
                      Ngày khám: {sch.work_date}
                    </h4>
                    <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px' }}>
                      Thời gian hoạt động: {sch.start_time} - {sch.end_time}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: badge.bg,
                        color: badge.color,
                        border: badge.border,
                      }}
                    >
                      {badge.text}
                    </span>
                    {sch.cancel_status === 'NONE' && (
                      <button
                        onClick={() => handleRequestCancel(sch.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: '1px solid #ef4444',
                          background: 'transparent',
                          color: '#ef4444',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => { e.target.style.background = '#fef2f2'; }}
                        onMouseLeave={(e) => { e.target.style.background = 'transparent'; }}
                      >
                        Yêu cầu hủy
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
