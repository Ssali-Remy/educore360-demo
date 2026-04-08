import { useState } from 'react';
import { motion } from 'framer-motion';
import { useFetch } from '../../hooks/useFetch';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const PERIODS = [
  { label: 'Period 1', time: '8:00 - 8:40', start: 8 * 60, end: 8 * 60 + 40 },
  { label: 'Period 2', time: '8:40 - 9:20', start: 8 * 60 + 40, end: 9 * 60 + 20 },
  { label: 'Period 3', time: '9:20 - 10:00', start: 9 * 60 + 20, end: 10 * 60 },
  { label: 'Break', time: '10:00 - 10:20', start: 10 * 60, end: 10 * 60 + 20, isBreak: true },
  { label: 'Period 4', time: '10:20 - 11:00', start: 10 * 60 + 20, end: 11 * 60 },
  { label: 'Period 5', time: '11:00 - 11:40', start: 11 * 60, end: 11 * 60 + 40 },
  { label: 'Period 6', time: '11:40 - 12:20', start: 11 * 60 + 40, end: 12 * 60 + 20 },
  { label: 'Lunch', time: '12:20 - 1:20', start: 12 * 60 + 20, end: 13 * 60 + 20, isBreak: true },
  { label: 'Period 7', time: '1:20 - 2:00', start: 13 * 60 + 20, end: 14 * 60 },
  { label: 'Period 8', time: '2:00 - 2:40', start: 14 * 60, end: 14 * 60 + 40 },
];

const SUBJECT_COLORS = {
  'Mathematics': 'bg-blue-100 border-blue-200 text-blue-800',
  'English Language': 'bg-emerald-100 border-emerald-200 text-emerald-800',
  'Science': 'bg-purple-100 border-purple-200 text-purple-800',
  'Social Studies': 'bg-amber-100 border-amber-200 text-amber-800',
  'Religious Education': 'bg-orange-100 border-orange-200 text-orange-800',
  'Physical Education': 'bg-pink-100 border-pink-200 text-pink-800',
  'Art': 'bg-rose-100 border-rose-200 text-rose-800',
  'Music': 'bg-cyan-100 border-cyan-200 text-cyan-800',
};

const MOCK_TIMETABLE = {
  Monday: { 'Period 1': { subject: 'Mathematics', teacher: 'Mr. Mukasa' }, 'Period 2': { subject: 'English Language', teacher: 'Mrs. Nakato' }, 'Period 3': { subject: 'Science', teacher: 'Mr. Okello' }, 'Period 4': { subject: 'Social Studies', teacher: 'Mrs. Auma' }, 'Period 5': { subject: 'Religious Education', teacher: 'Deacon Ssemanda' }, 'Period 6': { subject: 'Physical Education', teacher: 'Mr. Kato' }, 'Period 7': { subject: 'Art', teacher: 'Ms. Birungi' }, 'Period 8': { subject: 'Mathematics', teacher: 'Mr. Mukasa' } },
  Tuesday: { 'Period 1': { subject: 'English Language', teacher: 'Mrs. Nakato' }, 'Period 2': { subject: 'Mathematics', teacher: 'Mr. Mukasa' }, 'Period 3': { subject: 'Social Studies', teacher: 'Mrs. Auma' }, 'Period 4': { subject: 'Science', teacher: 'Mr. Okello' }, 'Period 5': { subject: 'Music', teacher: 'Ms. Nalwoga' }, 'Period 6': { subject: 'Mathematics', teacher: 'Mr. Mukasa' }, 'Period 7': { subject: 'English Language', teacher: 'Mrs. Nakato' }, 'Period 8': { subject: 'Science', teacher: 'Mr. Okello' } },
  Wednesday: { 'Period 1': { subject: 'Science', teacher: 'Mr. Okello' }, 'Period 2': { subject: 'Religious Education', teacher: 'Deacon Ssemanda' }, 'Period 3': { subject: 'Mathematics', teacher: 'Mr. Mukasa' }, 'Period 4': { subject: 'English Language', teacher: 'Mrs. Nakato' }, 'Period 5': { subject: 'Social Studies', teacher: 'Mrs. Auma' }, 'Period 6': { subject: 'Art', teacher: 'Ms. Birungi' }, 'Period 7': { subject: 'Physical Education', teacher: 'Mr. Kato' }, 'Period 8': { subject: 'Mathematics', teacher: 'Mr. Mukasa' } },
  Thursday: { 'Period 1': { subject: 'Social Studies', teacher: 'Mrs. Auma' }, 'Period 2': { subject: 'Science', teacher: 'Mr. Okello' }, 'Period 3': { subject: 'English Language', teacher: 'Mrs. Nakato' }, 'Period 4': { subject: 'Mathematics', teacher: 'Mr. Mukasa' }, 'Period 5': { subject: 'Physical Education', teacher: 'Mr. Kato' }, 'Period 6': { subject: 'Science', teacher: 'Mr. Okello' }, 'Period 7': { subject: 'Religious Education', teacher: 'Deacon Ssemanda' }, 'Period 8': { subject: 'English Language', teacher: 'Mrs. Nakato' } },
  Friday: { 'Period 1': { subject: 'Physical Education', teacher: 'Mr. Kato' }, 'Period 2': { subject: 'Social Studies', teacher: 'Mrs. Auma' }, 'Period 3': { subject: 'English Language', teacher: 'Mrs. Nakato' }, 'Period 4': { subject: 'Mathematics', teacher: 'Mr. Mukasa' }, 'Period 5': { subject: 'Science', teacher: 'Mr. Okello' }, 'Period 6': { subject: 'Music', teacher: 'Ms. Nalwoga' }, 'Period 7': { subject: 'Art', teacher: 'Ms. Birungi' }, 'Period 8': { subject: 'Social Studies', teacher: 'Mrs. Auma' } },
};

const now = new Date();
const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()];
const currentMinutes = now.getHours() * 60 + now.getMinutes();

const isCurrentPeriod = (period) => {
  if (period.isBreak) return false;
  return currentMinutes >= period.start && currentMinutes < period.end;
};

export default function TimetablePage() {
  const [selectedClass, setSelectedClass] = useState('Primary 4');
  const [section, setSection] = useState('A');
  const { data, loading } = useFetch(`/timetable?class=${selectedClass}&section=${section}`);

  const timetable = data?.timetable || MOCK_TIMETABLE;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Class Timetable</h1>
        <p className="text-slate-500 text-sm mt-1">Weekly schedule for {selectedClass} {section}</p>
      </motion.div>

      {/* Selectors */}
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

        {/* Legend */}
        <div className="ml-auto flex items-center gap-3 flex-wrap">
          {Object.entries(SUBJECT_COLORS).slice(0, 4).map(([sub, cls]) => (
            <div key={sub} className="flex items-center gap-1.5">
              <div className={`w-3 h-3 rounded-full border ${cls}`} />
              <span className="text-xs text-slate-500">{sub.split(' ')[0]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Grid */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#0F172A]">
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-300 w-32">Period</th>
                {DAYS.map(day => (
                  <th key={day} className={`px-3 py-3 text-center text-xs font-semibold ${day === todayName ? 'text-amber-400' : 'text-slate-300'}`}>
                    {day}
                    {day === todayName && <span className="block text-amber-400 text-xs">Today</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((period) => (
                <tr key={period.label} className={period.isBreak ? 'bg-slate-50' : 'hover:bg-slate-50/50'}>
                  <td className={`px-4 py-2 border-r border-slate-100 ${isCurrentPeriod(period) ? 'bg-amber-50' : ''}`}>
                    <p className={`font-medium text-xs ${isCurrentPeriod(period) ? 'text-amber-600' : 'text-slate-700'}`}>{period.label}</p>
                    <p className="text-slate-400 text-xs">{period.time}</p>
                    {isCurrentPeriod(period) && <span className="text-xs bg-amber-400 text-white px-1.5 py-0.5 rounded-full font-bold">NOW</span>}
                  </td>
                  {DAYS.map(day => {
                    const lesson = !period.isBreak ? timetable[day]?.[period.label] : null;
                    const isToday = day === todayName;
                    const colorClass = lesson ? (SUBJECT_COLORS[lesson.subject] || 'bg-slate-100 border-slate-200 text-slate-700') : '';
                    return (
                      <td key={day} className={`px-2 py-2 border border-slate-50 align-top ${isToday ? 'bg-amber-50/40' : ''}`}>
                        {period.isBreak ? (
                          <div className="text-center py-1 text-xs text-slate-400 font-medium">{period.label}</div>
                        ) : lesson ? (
                          <div className={`rounded-lg border p-2 ${colorClass} ${isCurrentPeriod(period) && isToday ? 'ring-2 ring-amber-400' : ''}`}>
                            <p className="font-semibold text-xs leading-tight">{lesson.subject}</p>
                            <p className="text-xs opacity-70 mt-0.5">{lesson.teacher}</p>
                          </div>
                        ) : (
                          <div className="rounded-lg bg-slate-50 p-2 h-12" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Mobile List View */}
      <div className="md:hidden space-y-4">
        {DAYS.map(day => (
          <div key={day} className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${day === todayName ? 'border-amber-300' : 'border-slate-100'}`}>
            <div className={`px-4 py-3 ${day === todayName ? 'bg-amber-500 text-white' : 'bg-slate-50 text-slate-700'}`}>
              <h3 className="font-semibold text-sm">{day} {day === todayName && <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full ml-2">Today</span>}</h3>
            </div>
            <div className="divide-y divide-slate-50">
              {PERIODS.filter(p => !p.isBreak).map((period) => {
                const lesson = timetable[day]?.[period.label];
                const colorClass = lesson ? (SUBJECT_COLORS[lesson.subject] || 'bg-slate-50') : 'bg-slate-50';
                return (
                  <div key={period.label} className="px-4 py-3 flex items-center gap-3">
                    <span className="text-xs text-slate-400 w-20 flex-shrink-0">{period.time}</span>
                    {lesson ? (
                      <div className={`flex-1 rounded-lg border px-3 py-1.5 ${colorClass}`}>
                        <p className="font-semibold text-xs">{lesson.subject}</p>
                        <p className="text-xs opacity-70">{lesson.teacher}</p>
                      </div>
                    ) : <div className="flex-1 text-xs text-slate-300">—</div>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
