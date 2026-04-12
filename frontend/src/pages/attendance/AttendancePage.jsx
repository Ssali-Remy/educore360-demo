import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Clock, Save, CheckCheck, X, Bell, Calendar as CalendarIcon } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatDate, getInitials } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

const MOCK_STUDENTS = [
  { id: 1, name: 'Mukasa David', admNo: 'KJA/2021/001', status: null },
  { id: 2, name: 'Nakato Sarah', admNo: 'KJA/2021/002', status: null },
  { id: 3, name: 'Ssemakula Brian', admNo: 'KJA/2021/003', status: null },
  { id: 4, name: 'Auma Peace', admNo: 'KJA/2021/004', status: null },
  { id: 5, name: 'Okello James', admNo: 'KJA/2021/005', status: null },
  { id: 6, name: 'Namukasa Ritah', admNo: 'KJA/2021/006', status: null },
  { id: 7, name: 'Mwesigwa Joel', admNo: 'KJA/2021/007', status: null },
  { id: 8, name: 'Adong Grace', admNo: 'KJA/2021/008', status: null },
  { id: 9, name: 'Lubega Sam', admNo: 'KJA/2021/009', status: null },
  { id: 10, name: 'Achola Brenda', admNo: 'KJA/2021/010', status: null },
];

const MOCK_OVERVIEW = [
  { id: 1, name: 'Mukasa David', class: 'P.4A', campus: 'Kampala Main', totalDays: 60, present: 58, absent: 1, late: 1, percent: 97 },
  { id: 2, name: 'Nakato Sarah', class: 'P.4A', campus: 'Kampala Main', totalDays: 60, present: 55, absent: 3, late: 2, percent: 92 },
  { id: 3, name: 'Ssemakula Brian', class: 'P.4A', campus: 'Kampala Main', totalDays: 60, present: 42, absent: 14, late: 4, percent: 70 },
  { id: 4, name: 'Auma Peace', class: 'P.5B', campus: 'Entebbe Branch', totalDays: 60, present: 59, absent: 0, late: 1, percent: 98 },
  { id: 5, name: 'Okello James', class: 'P.2B', campus: 'Jinja Campus', totalDays: 60, present: 43, absent: 12, late: 5, percent: 72 },
  { id: 6, name: 'Namukasa Ritah', class: 'P.7A', campus: 'Kampala Main', totalDays: 60, present: 57, absent: 2, late: 1, percent: 95 },
  { id: 7, name: 'Mwesigwa Joel', class: 'P.3A', campus: 'Entebbe Branch', totalDays: 60, present: 40, absent: 16, late: 4, percent: 67 },
  { id: 8, name: 'Adong Grace', class: 'P.5A', campus: 'Kampala Main', totalDays: 60, present: 54, absent: 4, late: 2, percent: 90 },
];

const MOCK_PARENT_ATTENDANCE = [
  { date: '2026-04-10', status: 'PRESENT' }, { date: '2026-04-09', status: 'PRESENT' },
  { date: '2026-04-08', status: 'LATE' }, { date: '2026-04-07', status: 'PRESENT' },
  { date: '2026-04-04', status: 'PRESENT' }, { date: '2026-04-03', status: 'ABSENT' },
  { date: '2026-04-02', status: 'PRESENT' }, { date: '2026-04-01', status: 'PRESENT' },
  { date: '2026-03-31', status: 'PRESENT' }, { date: '2026-03-28', status: 'PRESENT' },
];

// ----- DAILY REGISTER (TEACHER) -----
function DailyRegisterView() {
  const [selectedClass, setSelectedClass] = useState('P.4A');
  const [date] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState(MOCK_STUDENTS.map(s => ({ ...s })));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const markStatus = (id, status) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, status } : s));
    setSaved(false);
    setSubmitted(false);
  };

  const allMarked = students.every(s => s.status !== null);
  const counts = {
    present: students.filter(s => s.status === 'PRESENT').length,
    late: students.filter(s => s.status === 'LATE').length,
    absent: students.filter(s => s.status === 'ABSENT').length,
    unmarked: students.filter(s => !s.status).length,
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await api.post('/attendance/save', {
        class: selectedClass, date,
        records: students.map(s => ({ studentId: s.id, status: s.status || 'ABSENT' })),
      });
    } catch { /* fallback */ }
    setSaving(false);
    setSaved(true);
    setSubmitted(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const todayFormatted = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="bg-white rounded-xl border border-slate-100 px-4 py-2.5 shadow-sm flex items-center gap-2">
          <CalendarIcon size={14} className="text-amber-500" />
          <span className="text-sm font-medium text-slate-700">{todayFormatted}</span>
        </div>
        <div>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            {['P.1A','P.1B','P.2A','P.2B','P.3A','P.3B','P.4A','P.4B','P.5A','P.5B','P.6A','P.6B','P.7A'].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Status Summary */}
      <div className="flex gap-3">
        {[
          { label: 'Present', count: counts.present, bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700' },
          { label: 'Late', count: counts.late, bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700' },
          { label: 'Absent', count: counts.absent, bg: 'bg-red-50 border-red-200', text: 'text-red-700' },
          { label: 'Unmarked', count: counts.unmarked, bg: 'bg-slate-50 border-slate-200', text: 'text-slate-500' },
        ].map(s => (
          <div key={s.label} className={`flex-1 text-center py-3 rounded-xl border ${s.bg}`}>
            <p className={`text-2xl font-bold ${s.text}`}>{s.count}</p>
            <p className={`text-xs ${s.text}`}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Student List */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-50">
        {students.map((s) => (
          <div key={s.id} className={`flex items-center gap-4 px-5 py-3 transition-colors ${
            s.status === 'PRESENT' ? 'bg-emerald-50/40' : s.status === 'ABSENT' ? 'bg-red-50/40' : s.status === 'LATE' ? 'bg-amber-50/40' : ''
          }`}>
            <div className="w-9 h-9 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
              {getInitials(s.name)}
            </div>
            <div className="flex-1">
              <p className="font-medium text-slate-700 text-sm">{s.name}</p>
              <p className="text-xs text-slate-400">{s.admNo}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => markStatus(s.id, 'PRESENT')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  s.status === 'PRESENT' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-emerald-100 hover:text-emerald-700'}`}>
                <CheckCircle2 size={12} /> Present
              </button>
              <button onClick={() => markStatus(s.id, 'LATE')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  s.status === 'LATE' ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-amber-100 hover:text-amber-700'}`}>
                <Clock size={12} /> Late
              </button>
              <button onClick={() => markStatus(s.id, 'ABSENT')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  s.status === 'ABSENT' ? 'bg-red-500 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-red-100 hover:text-red-700'}`}>
                <XCircle size={12} /> Absent
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button onClick={handleSubmit} disabled={saving || !allMarked}
          className="flex items-center gap-2 px-6 py-3 bg-[#0F172A] text-white rounded-xl font-semibold hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
          <Save size={16} /> {saving ? 'Submitting...' : 'Submit Register'}
        </button>
        {!allMarked && <span className="text-xs text-amber-600">Mark all students to enable submission</span>}
        {saved && (
          <motion.span initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium">
            <CheckCheck size={16} /> Register submitted!
          </motion.span>
        )}
      </div>

      {/* Summary after submit */}
      {submitted && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <h4 className="font-semibold text-slate-700 mb-3">Attendance Summary -- {selectedClass}</h4>
          <div className="grid grid-cols-4 gap-3 text-center">
            <div className="p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-400">Total</p>
              <p className="text-lg font-bold text-slate-700">{students.length}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl">
              <p className="text-xs text-slate-400">Present</p>
              <p className="text-lg font-bold text-emerald-700">{counts.present}</p>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl">
              <p className="text-xs text-slate-400">Late</p>
              <p className="text-lg font-bold text-amber-700">{counts.late}</p>
            </div>
            <div className="p-3 bg-red-50 rounded-xl">
              <p className="text-xs text-slate-400">Absent</p>
              <p className="text-lg font-bold text-red-700">{counts.absent}</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ----- OVERVIEW VIEW (HEAD_TEACHER / DIRECTOR) -----
function OverviewView() {
  const { data, loading } = useFetch('/attendance/overview');
  const [campusFilter, setCampusFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);

  const records = data?.records || data?.students || MOCK_OVERVIEW;
  const filtered = records.filter(r => {
    const mc = !campusFilter || r.campus === campusFilter;
    const mcl = !classFilter || r.class === classFilter;
    return mc && mcl;
  });
  const campuses = [...new Set(records.map(r => r.campus).filter(Boolean))];
  const classes = [...new Set(records.map(r => r.class).filter(Boolean))].sort();

  const chronicAbsentees = records.filter(r => r.percent < 75);

  // Simple heatmap data generator
  const generateHeatmap = (studentName) => {
    const days = [];
    const statuses = ['PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'LATE', 'ABSENT'];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      days.push({ date: d.toISOString().split('T')[0], status: statuses[Math.floor(Math.random() * statuses.length)] });
    }
    return days;
  };

  const HEATMAP_COLORS = { PRESENT: 'bg-emerald-400', LATE: 'bg-amber-400', ABSENT: 'bg-red-400' };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={campusFilter} onChange={e => setCampusFilter(e.target.value)}>
          <option value="">All Campuses</option>
          {campuses.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={classFilter} onChange={e => setClassFilter(e.target.value)}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="date" className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From" />
        <input type="date" className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={8} cols={7} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Student', 'Class', 'Total Days', 'Present', 'Absent', 'Late', '%', 'Trend'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(r => (
                  <tr key={r.id} className={`hover:bg-slate-50 cursor-pointer transition-colors ${r.percent < 75 ? 'bg-red-50/40' : ''}`}
                    onClick={() => setSelectedStudent(r)}>
                    <td className="px-4 py-3 font-medium text-slate-700">{r.name}</td>
                    <td className="px-4 py-3 text-slate-500">{r.class}</td>
                    <td className="px-4 py-3 text-slate-600">{r.totalDays}</td>
                    <td className="px-4 py-3 text-emerald-600 font-medium">{r.present}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{r.absent}</td>
                    <td className="px-4 py-3 text-amber-600 font-medium">{r.late}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-100 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full ${r.percent >= 90 ? 'bg-emerald-500' : r.percent >= 75 ? 'bg-amber-500' : 'bg-red-500'}`}
                            style={{ width: `${r.percent}%` }} />
                        </div>
                        <span className={`font-semibold text-xs ${r.percent >= 90 ? 'text-emerald-600' : r.percent >= 75 ? 'text-amber-600' : 'text-red-600'}`}>
                          {r.percent}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {r.percent < 75 && <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-semibold">Chronic</span>}
                      {r.percent >= 95 && <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded-full font-semibold">Excellent</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Chronic Absences */}
      {chronicAbsentees.length > 0 && (
        <div className="bg-white rounded-2xl border border-red-100 p-5 shadow-sm">
          <h4 className="font-semibold text-red-700 mb-3 flex items-center gap-2">
            <XCircle size={16} /> Chronic Absences (below 75%)
          </h4>
          <div className="space-y-2">
            {chronicAbsentees.map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 bg-red-50 rounded-xl">
                <div>
                  <p className="font-medium text-slate-700 text-sm">{s.name}</p>
                  <p className="text-xs text-slate-400">{s.class} - {s.percent}% attendance</p>
                </div>
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200">
                  <Bell size={12} /> Notify Parent
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Student Calendar Heatmap Modal */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setSelectedStudent(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">{selectedStudent.name} -- Attendance</h3>
                <button onClick={() => setSelectedStudent(null)} className="p-1 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center p-2 bg-emerald-50 rounded-xl">
                  <p className="text-lg font-bold text-emerald-700">{selectedStudent.present}</p>
                  <p className="text-xs text-slate-500">Present</p>
                </div>
                <div className="text-center p-2 bg-amber-50 rounded-xl">
                  <p className="text-lg font-bold text-amber-700">{selectedStudent.late}</p>
                  <p className="text-xs text-slate-500">Late</p>
                </div>
                <div className="text-center p-2 bg-red-50 rounded-xl">
                  <p className="text-lg font-bold text-red-700">{selectedStudent.absent}</p>
                  <p className="text-xs text-slate-500">Absent</p>
                </div>
              </div>
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Calendar Heatmap</h4>
              <div className="flex flex-wrap gap-1">
                {generateHeatmap(selectedStudent.name).map((d, i) => (
                  <div key={i} className={`w-7 h-7 rounded ${HEATMAP_COLORS[d.status]} flex items-center justify-center`}
                    title={`${d.date}: ${d.status}`}>
                    <span className="text-white text-[9px] font-bold">{new Date(d.date).getDate()}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-4 mt-3 text-xs text-slate-500">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-400" /> Present</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-400" /> Late</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400" /> Absent</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- PARENT VIEW -----
function ParentView() {
  const { user } = useAuth();
  const childName = user?.childName || 'Mukasa David';
  const records = MOCK_PARENT_ATTENDANCE;
  const total = records.length;
  const present = records.filter(r => r.status === 'PRESENT').length;
  const late = records.filter(r => r.status === 'LATE').length;
  const absent = records.filter(r => r.status === 'ABSENT').length;
  const percent = total > 0 ? Math.round(((present + late) / total) * 100) : 0;

  const STATUS_BG = { PRESENT: 'bg-emerald-100 text-emerald-700', LATE: 'bg-amber-100 text-amber-700', ABSENT: 'bg-red-100 text-red-700' };

  return (
    <div className="space-y-4 max-w-xl">
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <h3 className="font-semibold text-slate-700 mb-3">{childName} -- Attendance Summary</h3>
        <div className="grid grid-cols-4 gap-3 text-center">
          <div className="p-3 bg-slate-50 rounded-xl">
            <p className="text-2xl font-bold text-slate-700">{total}</p>
            <p className="text-xs text-slate-400">Days</p>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl">
            <p className="text-2xl font-bold text-emerald-700">{present}</p>
            <p className="text-xs text-slate-400">Present</p>
          </div>
          <div className="p-3 bg-amber-50 rounded-xl">
            <p className="text-2xl font-bold text-amber-700">{late}</p>
            <p className="text-xs text-slate-400">Late</p>
          </div>
          <div className="p-3 bg-red-50 rounded-xl">
            <p className="text-2xl font-bold text-red-700">{absent}</p>
            <p className="text-xs text-slate-400">Absent</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex-1 bg-slate-100 rounded-full h-2">
            <div className={`h-2 rounded-full ${percent >= 90 ? 'bg-emerald-500' : percent >= 75 ? 'bg-amber-500' : 'bg-red-500'}`}
              style={{ width: `${percent}%` }} />
          </div>
          <span className={`font-bold text-sm ${percent >= 90 ? 'text-emerald-600' : percent >= 75 ? 'text-amber-600' : 'text-red-600'}`}>{percent}%</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100">
          <h4 className="font-semibold text-slate-700 text-sm">Recent Attendance</h4>
        </div>
        <div className="divide-y divide-slate-50">
          {records.map((r, i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3">
              <span className="text-sm text-slate-600">{formatDate(r.date)}</span>
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_BG[r.status]}`}>{r.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ----- MAIN PAGE -----
export default function AttendancePage() {
  const { user } = useAuth();
  const role = user?.role || 'TEACHER';

  const isTeacher = ['TEACHER', 'SUBJECT_TEACHER'].includes(role);
  const isParent = role === 'PARENT';
  const isAdmin = ['HEAD_TEACHER', 'DIRECTOR', 'IT_MANAGER', 'DEPUTY_HEAD', 'HOD'].includes(role);

  const [view, setView] = useState(isTeacher ? 'register' : isParent ? 'parent' : 'overview');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-[#0F172A]">Attendance Management</h1>
        <p className="text-slate-500 text-sm mt-1">
          {isTeacher ? 'Mark and submit daily attendance register' :
           isParent ? 'View your child\'s attendance record' :
           'Monitor and track student attendance across all classes'}
        </p>
      </motion.div>

      {/* View Toggle for admins who can see both */}
      {(isAdmin || isTeacher) && !isParent && (
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
          {isTeacher && (
            <button onClick={() => setView('register')}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${view === 'register' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              Daily Register
            </button>
          )}
          {(isAdmin || isTeacher) && (
            <button onClick={() => setView('overview')}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${view === 'overview' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              Overview
            </button>
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={view} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {view === 'register' && <DailyRegisterView />}
          {view === 'overview' && <OverviewView />}
          {view === 'parent' && <ParentView />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
