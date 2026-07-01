import { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function StaffRoomAvailability() {
  const todayStr = new Date().toISOString().split('T')[0];
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekStr = nextWeek.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(nextWeekStr);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadRoomAvailability = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/staff/room-availability', {
        params: { from_date: fromDate, to_date: toDate }
      });
      setRooms(res.data || []);
    } catch (err) {
      console.error('Lỗi khi tải lịch sử phòng trống:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoomAvailability();
  }, [fromDate, toDate]);

  // Generate list of dates in range
  const getDatesInRange = (start, end) => {
    const dates = [];
    let curr = new Date(start);
    const last = new Date(end);
    let count = 0;
    while (curr <= last && count < 15) { // Limit to 15 days max for display
      dates.push(curr.toISOString().split('T')[0]);
      curr.setDate(curr.getDate() + 1);
      count++;
    }
    return dates;
  };

  const dates = getDatesInRange(fromDate, toDate);

  const formatDateVN = (dateStr) => {
    const d = new Date(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  return (
    <div style={{ marginTop: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>🏢 Trực quan Trạng thái Phòng khám</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input type="date" className="input-field" style={{ width: '160px', colorScheme: 'dark', padding: '8px' }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <span style={{ color: 'var(--text-secondary)' }}>đến</span>
          <input type="date" className="input-field" style={{ width: '160px', colorScheme: 'dark', padding: '8px' }} value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <p>Đang tải dữ liệu phòng...</p>
      ) : (
        <div style={{ overflowX: 'auto', border: '1px solid #cbd5e1', borderRadius: '10px', background: '#fff' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'center' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                <th style={{ padding: '16px', textLeft: 'left', minWidth: '150px' }}>Phòng</th>
                {dates.map((d) => (
                  <th key={d} style={{ padding: '16px', minWidth: '100px' }}>
                    <p style={{ fontWeight: 600 }}>{formatDateVN(d)}</p>
                    <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{d}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => (
                <tr key={room.room_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '16px', textAlign: 'left', borderRight: '1px solid #cbd5e1' }}>
                    <p style={{ fontWeight: 600 }}>{room.room_name}</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{room.location}</p>
                  </td>
                  {dates.map((dateStr) => {
                    const roomSchedules = room.schedules.filter(s => s.date === dateStr);
                    const isBusy = roomSchedules.length > 0;
                    return (
                      <td key={dateStr} style={{
                        padding: '12px',
                        background: isBusy ? 'rgba(239, 68, 68, 0.05)' : 'rgba(34, 197, 94, 0.05)',
                        borderRight: '1px solid #f1f5f9',
                        verticalAlign: 'middle'
                      }}>
                        {isBusy ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {roomSchedules.map((s, idx) => (
                              <div key={idx} style={{
                                padding: '4px 6px',
                                borderRadius: '6px',
                                background: 'rgba(239, 68, 68, 0.1)',
                                border: '1px solid rgba(239, 68, 68, 0.2)',
                                color: '#b91c1c',
                                fontSize: '0.75rem',
                                textAlign: 'left'
                              }}>
                                <p style={{ fontWeight: 600 }}>BS. {s.doctor_name}</p>
                                <p style={{ fontSize: '0.65rem' }}>{s.start_time}-{s.end_time}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: '#16a34a', fontWeight: 600, fontSize: '0.75rem' }}>Trống</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
