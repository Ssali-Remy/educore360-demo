import { useState } from 'react';
import { motion } from 'framer-motion';
import { useFetch } from '../../hooks/useFetch';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const MOCK = {
  child: { name: 'Ssemakula Brian', class: 'Primary 4A' },
  attendanceSummary: { present: 52, absent: 5, late: 3, total: 60, percent: 87 },
  dailyAttendance: generateMockAttendance(),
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
  PRESENT: { dot: 'bg-emerald-500', label: 'Present', text: 'text-emerald-600' },
  ABSENT: { dot: 'bg-red-500', label: 'Absent', text: 'text-red-600' },
  LATE: { dot: 'bg-amber-400', label: 'Late', text: 'text-amber-600' },
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function CalendarMonth({ year, month, attendance }) {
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
          return (
            <div key={dateStr} className={`aspect-square flex flex-col items-center justify-center rounded-lg relative ${isWeekend ? 'opacity-30' : ''}`}>
              <span className="text-xs text-slate-600 font-medium">{day}</span>
              {status && !isWeekend && (
                <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${STATUS_CONFIG[status]?.dot}`} />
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

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Attendance Record</h1>
        <p className="text-slate-500 text-sm">{child.name} — {child.class}</p>
      </motion.div>

      {/* Summary Cards */}
      {loading ? (
        <div className="h-32 bg-slate-200 rounded-2xl animate-pulse" />
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-[#0F172A] rounded-2xl p-5 text-white">
          <p className="text-sm text-slate-300 uppercase tracking-wider mb-3">Term Summary</p>
          <div className="flex items-center gap-4">
            {/* Circle */}
            <div className="relative w-20 h-20 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#10B981" strokeWidth="3"
                  strokeDasharray={`${att.percent} ${100 - att.percent}`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold text-white">{att.percent}%</span>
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
            <span>Total school days this term: <strong className="text-white">{att.total}</strong></span>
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

      {/* Calendar */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div className="flex items-center justify-between mb-3">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-lg"><ChevronLeft size={16} /></button>
          <h2 className="font-semibold text-slate-700">{MONTHS[viewMonth]} {viewYear}</h2>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-lg"><ChevronRight size={16} /></button>
        </div>
        <CalendarMonth year={viewYear} month={viewMonth} attendance={daily} />
      </motion.div>
    </div>
  );
}
