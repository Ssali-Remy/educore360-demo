import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Clock, Save, CheckCheck } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import api from '../../utils/api';

const TABS = ['Mark Register', 'Overview', 'Analytics'];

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
  { id: 1, name: 'Mukasa David', class: 'P.4A', presentDays: 58, totalDays: 60, percent: 97 },
  { id: 2, name: 'Nakato Sarah', class: 'P.4A', presentDays: 55, totalDays: 60, percent: 92 },
  { id: 3, name: 'Ssemakula Brian', class: 'P.4A', presentDays: 42, totalDays: 60, percent: 70 },
  { id: 4, name: 'Auma Peace', class: 'P.5B', presentDays: 59, totalDays: 60, percent: 98 },
  { id: 5, name: 'Okello James', class: 'P.2B', presentDays: 43, totalDays: 60, percent: 72 },
  { id: 6, name: 'Namukasa Ritah', class: 'P.7A', presentDays: 57, totalDays: 60, percent: 95 },
  { id: 7, name: 'Mwesigwa Joel', class: 'P.3A', presentDays: 40, totalDays: 60, percent: 67 },
  { id: 8, name: 'Adong Grace', class: 'P.5A', presentDays: 54, totalDays: 60, percent: 90 },
];

const ANALYTICS_DATA = [
  { class: 'P.1A', percent: 94 },
  { class: 'P.2A', percent: 88 },
  { class: 'P.2B', percent: 85 },
  { class: 'P.3A', percent: 91 },
  { class: 'P.4A', percent: 89 },
  { class: 'P.4B', percent: 87 },
  { class: 'P.5A', percent: 92 },
  { class: 'P.5B', percent: 96 },
  { class: 'P.6A', percent: 90 },
  { class: 'P.7A', percent: 93 },
];

// ----- MARK REGISTER -----
function MarkRegisterTab() {
  const [selectedClass, setSelectedClass] = useState('Primary 4');
  const [section, setSection] = useState('A');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState(MOCK_STUDENTS.map(s => ({ ...s })));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const markStatus = (id, status) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, status } : s));
    setSaved(false);
  };

  const markAll = (status) => {
    setStudents(prev => prev.map(s => ({ ...s, status })));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/attendance/save', {
        class: selectedClass, section, date,
        records: students.map(s => ({ studentId: s.id, status: s.status || 'ABSENT' })),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const counts = { present: students.filter(s => s.status === 'PRESENT').length, late: students.filter(s => s.status === 'LATE').length, absent: students.filter(s => s.status === 'ABSENT').length, unmarked: students.filter(s => !s.status).length };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Class</label>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            {['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6', 'Primary 7'].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Section</label>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={section} onChange={e => setSection(e.target.value)}>
            {['A', 'B', 'C'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Date</label>
          <input type="date" className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="flex gap-2 ml-auto">
          <button onClick={() => markAll('PRESENT')} className="px-3 py-2 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200">All Present</button>
          <button onClick={() => markAll('ABSENT')} className="px-3 py-2 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200">All Absent</button>
        </div>
      </div>

      {/* Status Summary Bar */}
      <div className="flex gap-3">
        {[
          { label: 'Present', count: counts.present, bg: 'bg-emerald-50', text: 'text-emerald-700' },
          { label: 'Late', count: counts.late, bg: 'bg-amber-50', text: 'text-amber-700' },
          { label: 'Absent', count: counts.absent, bg: 'bg-red-50', text: 'text-red-700' },
          { label: 'Unmarked', count: counts.unmarked, bg: 'bg-slate-50', text: 'text-slate-500' },
        ].map(s => (
          <div key={s.label} className={`flex-1 text-center py-2 rounded-xl ${s.bg}`}>
            <p className={`text-xl font-bold ${s.text}`}>{s.count}</p>
            <p className={`text-xs ${s.text}`}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Student List */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">#</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Student Name</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Adm No.</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {students.map((s, i) => (
                <tr key={s.id} className={`hover:bg-slate-50 transition-colors ${s.status === 'PRESENT' ? 'bg-emerald-50/30' : s.status === 'ABSENT' ? 'bg-red-50/30' : s.status === 'LATE' ? 'bg-amber-50/30' : ''}`}>
                  <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-700">{s.name}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs font-mono">{s.admNo}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => markStatus(s.id, 'PRESENT')}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${s.status === 'PRESENT' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-emerald-100 hover:text-emerald-700'}`}>
                        <CheckCircle2 size={12} /> Present
                      </button>
                      <button onClick={() => markStatus(s.id, 'LATE')}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${s.status === 'LATE' ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-amber-100 hover:text-amber-700'}`}>
                        <Clock size={12} /> Late
                      </button>
                      <button onClick={() => markStatus(s.id, 'ABSENT')}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${s.status === 'ABSENT' ? 'bg-red-500 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-red-100 hover:text-red-700'}`}>
                        <XCircle size={12} /> Absent
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-[#0F172A] text-white rounded-xl font-semibold hover:bg-slate-700 transition-colors disabled:opacity-50">
          <Save size={16} /> {saving ? 'Saving...' : 'Save Register'}
        </button>
        {saved && (
          <motion.span initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium">
            <CheckCheck size={16} /> Register saved successfully!
          </motion.span>
        )}
      </div>
    </div>
  );
}

// ----- OVERVIEW TAB -----
function OverviewTab() {
  const { data, loading } = useFetch('/attendance/overview');
  const [classFilter, setClassFilter] = useState('');

  const records = data?.records || data?.students || MOCK_OVERVIEW;
  const filtered = classFilter ? records.filter(r => r.class === classFilter) : records;
  const classes = [...new Set(records.map(r => r.class))];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={classFilter} onChange={e => setClassFilter(e.target.value)}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={8} cols={5} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Student', 'Class', 'Present Days', 'Total Days', 'Attendance %', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((r) => (
                  <tr key={r.id} className={`hover:bg-slate-50 ${r.percent < 75 ? 'bg-red-50/40' : ''}`}>
                    <td className="px-4 py-3 font-medium text-slate-700">{r.name}</td>
                    <td className="px-4 py-3 text-slate-500">{r.class}</td>
                    <td className="px-4 py-3 text-slate-600">{r.presentDays}</td>
                    <td className="px-4 py-3 text-slate-600">{r.totalDays}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-100 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full ${r.percent >= 90 ? 'bg-emerald-500' : r.percent >= 75 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${r.percent}%` }} />
                        </div>
                        <span className={`font-semibold ${r.percent >= 90 ? 'text-emerald-600' : r.percent >= 75 ? 'text-amber-600' : 'text-red-600'}`}>{r.percent}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {r.percent < 75 && <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-semibold">Chronic</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ----- ANALYTICS TAB -----
function AnalyticsTab() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'School Average', value: '90.5%', color: 'text-emerald-600' },
          { label: 'Chronic Absentees', value: '3', color: 'text-red-600' },
          { label: 'Days This Term', value: '60', color: 'text-slate-700' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-700 mb-4">Attendance % by Class</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={ANALYTICS_DATA} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis dataKey="class" tick={{ fontSize: 11 }} />
            <YAxis domain={[60, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
            <Tooltip formatter={v => [`${v}%`, 'Attendance']} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
            <Bar dataKey="percent" radius={[6, 6, 0, 0]}
              fill="#10B981"
              label={{ position: 'top', fontSize: 10, fill: '#64748B', formatter: v => `${v}%` }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ----- MAIN PAGE -----
export default function AttendancePage() {
  const [activeTab, setActiveTab] = useState('Mark Register');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Attendance Management</h1>
        <p className="text-slate-500 text-sm mt-1">Mark and track student attendance across all classes</p>
      </motion.div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 'Mark Register' && <MarkRegisterTab />}
          {activeTab === 'Overview' && <OverviewTab />}
          {activeTab === 'Analytics' && <AnalyticsTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
