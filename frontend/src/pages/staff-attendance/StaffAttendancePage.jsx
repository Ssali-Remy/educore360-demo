import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, LogOut, Clock, Users, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { formatDate, formatDateTime, getInitials } from '../../utils/format';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import api from '../../utils/api';

const MOCK_TODAY_LOG = [
  { action: 'CHECK_IN', time: '2025-03-15T07:45:00' },
];

const MOCK_STAFF_LIST = [
  { id: 1, name: 'Mukasa Emmanuel', role: 'TEACHER', campus: 'Kampala Main', checkIn: '07:30', checkOut: '16:45', status: 'PRESENT' },
  { id: 2, name: 'Nakato Florence', role: 'TEACHER', campus: 'Kampala Main', checkIn: '08:15', checkOut: null, status: 'LATE' },
  { id: 3, name: 'Ssebulime Richard', role: 'TEACHER', campus: 'Entebbe Branch', checkIn: null, checkOut: null, status: 'ABSENT' },
  { id: 4, name: 'Auma Christine', role: 'BURSAR', campus: 'Kampala Main', checkIn: '07:55', checkOut: '17:00', status: 'PRESENT' },
  { id: 5, name: 'Okello Peter', role: 'TEACHER', campus: 'Jinja Campus', checkIn: '07:40', checkOut: null, status: 'PRESENT' },
  { id: 6, name: 'Namugga Esther', role: 'TEACHER', campus: 'Kampala Main', checkIn: null, checkOut: null, status: 'ABSENT' },
  { id: 7, name: 'Mugisha Allan', role: 'TEACHER', campus: 'Entebbe Branch', checkIn: '08:05', checkOut: '16:30', status: 'LATE' },
  { id: 8, name: 'Kyeyune David', role: 'TEACHER', campus: 'Kampala Main', checkIn: '07:50', checkOut: null, status: 'PRESENT' },
];

const STATUS_COLORS = {
  PRESENT: 'bg-emerald-100 text-emerald-700',
  LATE: 'bg-amber-100 text-amber-700',
  ABSENT: 'bg-red-100 text-red-700',
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ----- STAFF SELF-SERVICE VIEW -----
function StaffSelfService() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState(null);
  const [processing, setProcessing] = useState(false);
  const { data } = useFetch('/staff-attendance/my-today');

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const log = data?.todayLog || MOCK_TODAY_LOG;
    const lastAction = log[log.length - 1];
    if (lastAction?.action === 'CHECK_IN') {
      setCheckedIn(true);
      setCheckInTime(new Date(lastAction.time));
    }
  }, [data]);

  const handleCheckIn = async () => {
    setProcessing(true);
    try { await api.post('/staff-attendance/check-in'); } catch {}
    setCheckedIn(true);
    setCheckInTime(new Date());
    setProcessing(false);
  };

  const handleCheckOut = async () => {
    setProcessing(true);
    try { await api.post('/staff-attendance/check-out'); } catch {}
    setCheckedIn(false);
    setProcessing(false);
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Current Time */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="bg-[#0F172A] rounded-2xl p-8 text-center text-white">
        <p className="text-sm text-slate-400 uppercase tracking-wider mb-2">{currentTime.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <p className="text-5xl font-bold font-mono tracking-wider">
          {currentTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </p>
        <div className="mt-4">
          {checkedIn ? (
            <div className="flex items-center justify-center gap-2 text-emerald-400">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-sm font-medium">Checked in at {checkInTime?.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          ) : (
            <p className="text-slate-400 text-sm">Not checked in yet</p>
          )}
        </div>
      </motion.div>

      {/* Check In/Out Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <motion.button initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
          onClick={handleCheckIn} disabled={checkedIn || processing}
          className="flex flex-col items-center gap-2 py-6 bg-emerald-500 text-white rounded-2xl font-semibold hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg">
          <LogIn size={28} />
          <span>{processing && !checkedIn ? 'Processing...' : 'Check In'}</span>
        </motion.button>
        <motion.button initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
          onClick={handleCheckOut} disabled={!checkedIn || processing}
          className="flex flex-col items-center gap-2 py-6 bg-red-500 text-white rounded-2xl font-semibold hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg">
          <LogOut size={28} />
          <span>{processing && checkedIn ? 'Processing...' : 'Check Out'}</span>
        </motion.button>
      </div>

      {/* Today's Log */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Clock size={16} className="text-amber-500" />
          <h2 className="font-semibold text-slate-700">Today's Log</h2>
        </div>
        <div className="p-4">
          {(data?.todayLog || MOCK_TODAY_LOG).length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-4">No activity recorded today</p>
          ) : (
            <div className="space-y-2">
              {(data?.todayLog || MOCK_TODAY_LOG).map((entry, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${entry.action === 'CHECK_IN' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                    {entry.action === 'CHECK_IN' ? <LogIn size={14} /> : <LogOut size={14} />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">{entry.action === 'CHECK_IN' ? 'Checked In' : 'Checked Out'}</p>
                    <p className="text-xs text-slate-400">{new Date(entry.time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ----- HEAD TEACHER DASHBOARD -----
function StaffAttendanceDashboard() {
  const { data, loading } = useFetch('/staff-attendance/today');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [calendarStaff, setCalendarStaff] = useState(null);
  const [viewMonth, setViewMonth] = useState(new Date().getMonth());
  const [viewYear, setViewYear] = useState(new Date().getFullYear());

  const staff = data?.staff || MOCK_STAFF_LIST;

  const present = staff.filter(s => s.status === 'PRESENT').length;
  const late = staff.filter(s => s.status === 'LATE').length;
  const absent = staff.filter(s => s.status === 'ABSENT').length;

  const filtered = staff.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleExport = () => {
    const csv = 'Name,Role,Campus,Check In,Check Out,Status\n' +
      staff.map(s => `${s.name},${s.role},${s.campus},${s.checkIn || '-'},${s.checkOut || '-'},${s.status}`).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `staff-attendance-${new Date().toISOString().split('T')[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  // Calendar for per-staff monthly view
  const renderCalendar = () => {
    if (!calendarStaff) return null;
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    // Mock monthly data for the selected staff
    const monthData = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(viewYear, viewMonth, d);
      if (date.getDay() !== 0 && date.getDay() !== 6 && date <= new Date()) {
        const rand = Math.random();
        monthData[d] = rand > 0.85 ? 'ABSENT' : rand > 0.75 ? 'LATE' : 'PRESENT';
      }
    }

    return (
      <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setCalendarStaff(null)}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">{calendarStaff.name} - Monthly View</h3>
            <button onClick={() => setCalendarStaff(null)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 text-sm font-bold">X</button>
          </div>
          <div className="flex items-center justify-between mb-3">
            <button onClick={() => { if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); } else setViewMonth(m => m - 1); }}
              className="p-1.5 hover:bg-slate-100 rounded-lg"><ChevronLeft size={16} /></button>
            <span className="font-semibold text-slate-700">{MONTHS[viewMonth]} {viewYear}</span>
            <button onClick={() => { if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); } else setViewMonth(m => m + 1); }}
              className="p-1.5 hover:bg-slate-100 rounded-lg"><ChevronRight size={16} /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {DAYS_SHORT.map(d => <div key={d} className="text-center text-xs font-semibold text-slate-400 py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (!day) return <div key={`e-${i}`} />;
              const status = monthData[day];
              const isWeekend = (i % 7 === 0) || (i % 7 === 6);
              return (
                <div key={day} className={`aspect-square flex items-center justify-center rounded-lg text-xs font-medium ${
                  isWeekend ? 'text-slate-300' :
                  status === 'PRESENT' ? 'bg-emerald-100 text-emerald-700' :
                  status === 'LATE' ? 'bg-amber-100 text-amber-700' :
                  status === 'ABSENT' ? 'bg-red-100 text-red-700' : 'text-slate-400'
                }`}>
                  {day}
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 mt-4 text-xs justify-center">
            {[['Present', 'bg-emerald-100'], ['Late', 'bg-amber-100'], ['Absent', 'bg-red-100']].map(([label, bg]) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className={`w-3 h-3 rounded ${bg}`} />
                <span className="text-slate-500">{label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Present', value: present, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Late', value: late, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Absent', value: absent, color: 'text-red-600', bg: 'bg-red-50' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
            <p className="text-xs text-slate-400 uppercase tracking-wider">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
            <p className="text-xs text-slate-400 mt-1">of {staff.length} staff</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-40">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search staff..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {['PRESENT', 'LATE', 'ABSENT'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={handleExport}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-700">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Staff Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={8} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Staff', 'Role', 'Campus', 'Check In', 'Check Out', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold">{getInitials(s.name)}</div>
                        <span className="font-medium text-slate-700">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{s.role?.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{s.campus}</td>
                    <td className="px-4 py-3 text-slate-600 font-mono text-xs">{s.checkIn || '-'}</td>
                    <td className="px-4 py-3 text-slate-600 font-mono text-xs">{s.checkOut || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[s.status]}`}>{s.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => setCalendarStaff(s)}
                        className="text-xs text-amber-600 font-medium hover:underline">Monthly View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {calendarStaff && renderCalendar()}
    </div>
  );
}

// ----- MAIN PAGE -----
export default function StaffAttendancePage() {
  const { user } = useAuth();
  const role = user?.role || 'TEACHER';
  const isAdmin = ['HEAD_TEACHER', 'IT_MANAGER', 'DIRECTOR'].includes(role);

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Staff Attendance</h1>
        <p className="text-slate-500 text-sm mt-1">{isAdmin ? 'Monitor staff attendance across all campuses' : 'Check in and check out for the day'}</p>
      </motion.div>

      {isAdmin ? <StaffAttendanceDashboard /> : <StaffSelfService />}
    </div>
  );
}
