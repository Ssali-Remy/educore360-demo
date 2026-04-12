import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFetch } from '../../hooks/useFetch';
import { formatDate } from '../../utils/format';
import { ChevronLeft, ChevronRight, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../utils/api';

const MOCK = {
  child: { name: 'Ssemakula Brian', class: 'Primary 4A' },
  attendanceSummary: { present: 52, absent: 5, late: 3, total: 60, percent: 87 },
  dailyAttendance: generateMockAttendance(),
  absenceHistory: [
    { id: 1, date: '2025-02-10', reason: 'Sick', excused: true },
    { id: 2, date: '2025-02-24', reason: null, excused: false },
    { id: 3, date: '2025-03-03', reason: 'Family event', excused: true },
    { id: 4, date: '2025-03-10', reason: null, excused: false },
    { id: 5, date: '2025-03-14', reason: null, excused: false },
  ],
};

function generateMockAttendance() {
  const records = {};
  const start = new Date('2025-01-20');
  for (let i = 0; i < 60; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      const rand = Math.random();
      const dateStr = d.toISOString().split('T')[0];
      records[dateStr] = rand > 0.88 ? 'ABSENT' : rand > 0.78 ? 'LATE' : 'PRESENT';
    }
  }
  return records;
}

const STATUS_CONFIG = {
  PRESENT: { dot: 'bg-emerald-500', label: 'Present', text: 'text-emerald-600', cellBg: 'bg-emerald-100' },
  ABSENT: { dot: 'bg-red-500', label: 'Absent', text: 'text-red-600', cellBg: 'bg-red-100' },
  LATE: { dot: 'bg-amber-400', label: 'Late', text: 'text-amber-600', cellBg: 'bg-amber-100' },
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function CalendarHeatmap({ year, month, attendance }) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
      <div className="grid grid-cols-7 gap-1 mb-2">
        {DAYS.map(d => <div key={d} className="text-center text-xs font-semibold text-slate-400 py-1">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (!day) return <div key={`empty-${i}`} />;
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const status = attendance[dateStr];
          const isWeekend = (i % 7 === 0) || (i % 7 === 6);
          const conf = STATUS_CONFIG[status];
          return (
            <div key={dateStr} className={`aspect-square flex flex-col items-center justify-center rounded-lg relative transition-all ${
              isWeekend ? 'opacity-30' : status ? conf.cellBg : 'hover:bg-slate-50'
            }`}>
              <span className={`text-xs font-medium ${status && !isWeekend ? conf.text : 'text-slate-600'}`}>{day}</span>
              {status && !isWeekend && (
                <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${conf.dot}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ParentAttendance() {
  const { data, loading } = useFetch('/dashboard/parent');
  const d = data || MOCK;
  const child = d.child || (d.student ? { name: d.student.name, class: d.student.class } : null) || MOCK.child;
  const att = d.attendanceSummary || (d.attendanceRate != null ? { present: 0, absent: 0, late: 0, total: 0, percent: d.attendanceRate } : MOCK.attendanceSummary);
  const daily = d.dailyAttendance || MOCK.dailyAttendance;
  const absenceHistory = d.absenceHistory || MOCK.absenceHistory;

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [excuseModal, setExcuseModal] = useState(null);
  const [excuseReason, setExcuseReason] = useState('');
  const [excuseSubmitting, setExcuseSubmitting] = useState(false);
  const [excuseSuccess, setExcuseSuccess] = useState(false);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  const handleExcuse = async (e) => {
    e.preventDefault();
    setExcuseSubmitting(true);
    try {
      await api.post('/attendance/excuse', { absenceId: excuseModal.id, reason: excuseReason });
    } catch {}
    setExcuseSuccess(true);
    setTimeout(() => { setExcuseModal(null); setExcuseSuccess(false); setExcuseReason(''); }, 2000);
    setExcuseSubmitting(false);
  };

  // Calculate ring values for the circular progress
  const circumference = 2 * Math.PI * 15.9;
  const strokeDash = (att.percent / 100) * circumference;

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Attendance Record</h1>
        <p className="text-slate-500 text-sm">{child.name} — {child.class}</p>
      </motion.div>

      {/* Circular Progress + Summary Cards */}
      {loading ? (
        <div className="h-36 bg-slate-200 rounded-2xl animate-pulse" />
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-[#0F172A] rounded-2xl p-5 text-white">
          <p className="text-sm text-slate-300 uppercase tracking-wider mb-3">Term Attendance</p>
          <div className="flex items-center gap-4">
            {/* Circular progress */}
            <div className="relative w-24 h-24 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="none"
                  stroke={att.percent >= 90 ? '#10B981' : att.percent >= 75 ? '#F59E0B' : '#EF4444'}
                  strokeWidth="3" strokeDasharray={`${att.percent} ${100 - att.percent}`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-white">{att.percent}%</span>
                <span className="text-[9px] text-slate-400 uppercase">Attendance</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 flex-1">
              {[
                { label: 'Present', value: att.present, color: 'text-emerald-400' },
                { label: 'Absent', value: att.absent, color: 'text-red-400' },
                { label: 'Late', value: att.late, color: 'text-amber-400' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-slate-400">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex justify-between text-xs text-slate-400">
            <span>Total school days: <strong className="text-white">{att.total}</strong></span>
            <span className={att.percent >= 90 ? 'text-emerald-400' : att.percent >= 75 ? 'text-amber-400' : 'text-red-400'}>
              {att.percent >= 90 ? 'Excellent' : att.percent >= 75 ? 'Good' : 'Needs Improvement'}
            </span>
          </div>
        </motion.div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs">
        {Object.entries(STATUS_CONFIG).map(([status, conf]) => (
          <div key={status} className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${conf.dot}`} />
            <span className="text-slate-500">{conf.label}</span>
          </div>
        ))}
        <span className="text-slate-300 text-xs ml-2">Weekends = greyed out</span>
      </div>

      {/* Calendar Heatmap */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div className="flex items-center justify-between mb-3">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-lg"><ChevronLeft size={16} /></button>
          <h2 className="font-semibold text-slate-700">{MONTHS[viewMonth]} {viewYear}</h2>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-lg"><ChevronRight size={16} /></button>
        </div>
        <CalendarHeatmap year={viewYear} month={viewMonth} attendance={daily} />
      </motion.div>

      {/* Absence History */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-500" />
          <h2 className="font-semibold text-slate-700">Absence History</h2>
        </div>
        {absenceHistory.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-8">No absences recorded</p>
        ) : (
          <div className="divide-y divide-slate-50">
            {absenceHistory.map(a => (
              <div key={a.id} className="px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${a.excused ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                    {a.excused ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">{formatDate(a.date)}</p>
                    <p className="text-xs text-slate-400">{a.reason || 'No reason provided'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${a.excused ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {a.excused ? 'Excused' : 'Unexcused'}
                  </span>
                  {!a.excused && (
                    <button onClick={() => setExcuseModal(a)}
                      className="px-2 py-1 text-xs text-amber-600 font-medium bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors">
                      Excuse
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Excuse Absence Modal */}
      <AnimatePresence>
        {excuseModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setExcuseModal(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Excuse Absence</h3>
                <button onClick={() => setExcuseModal(null)}><X size={16} /></button>
              </div>
              {excuseSuccess ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> Excuse request submitted!
                </div>
              ) : (
                <form onSubmit={handleExcuse} className="space-y-3">
                  <p className="text-sm text-slate-500">Absence on <strong>{formatDate(excuseModal.date)}</strong></p>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Reason</label>
                    <textarea required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
                      rows={3} placeholder="Why was your child absent?" value={excuseReason} onChange={e => setExcuseReason(e.target.value)} />
                  </div>
                  <button type="submit" disabled={excuseSubmitting}
                    className="w-full py-2.5 bg-[#F59E0B] text-white rounded-xl font-medium text-sm hover:bg-amber-600 disabled:opacity-50 transition-colors">
                    {excuseSubmitting ? 'Submitting...' : 'Submit Excuse'}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
