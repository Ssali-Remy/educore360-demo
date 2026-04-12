import { useState } from 'react';
import { motion } from 'framer-motion';
import { Printer, BookOpen, ChevronDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import { gradeColor } from '../../utils/format';

const MOCK = {
  child: { name: 'Ssemakula Brian', class: 'Primary 4A', term: 'Term 1 2025', admNo: 'KJA/2021/0142' },
  grades: [
    { subject: 'Mathematics', opener: 88, midterm: 82, endTerm: 90, total: 87, grade: 'D1' },
    { subject: 'English Language', opener: 72, midterm: 68, endTerm: 75, total: 72, grade: 'C3' },
    { subject: 'Science', opener: 91, midterm: 87, endTerm: 94, total: 91, grade: 'D1' },
    { subject: 'Social Studies', opener: 65, midterm: 70, endTerm: 68, total: 68, grade: 'C4' },
    { subject: 'Religious Education', opener: 78, midterm: 80, endTerm: 82, total: 80, grade: 'D2' },
    { subject: 'Physical Education', opener: 82, midterm: 85, endTerm: 88, total: 85, grade: 'D2' },
  ],
  classPosition: 3,
  totalStudents: 35,
  previousTerms: ['Term 1 2025', 'Term 3 2024', 'Term 2 2024', 'Term 1 2024'],
};

const GRADE_BG = {
  D1: 'bg-emerald-100 border-emerald-200',
  D2: 'bg-emerald-50 border-emerald-200',
  C3: 'bg-blue-100 border-blue-200',
  C4: 'bg-blue-50 border-blue-200',
  C5: 'bg-sky-50 border-sky-200',
  C6: 'bg-sky-50 border-sky-200',
  P7: 'bg-amber-50 border-amber-200',
  P8: 'bg-amber-100 border-amber-200',
  F9: 'bg-red-100 border-red-200',
};

const GRADE_BADGE = {
  D1: 'bg-emerald-500 text-white',
  D2: 'bg-emerald-400 text-white',
  C3: 'bg-blue-500 text-white',
  C4: 'bg-blue-400 text-white',
  C5: 'bg-blue-300 text-white',
  C6: 'bg-blue-300 text-white',
  P7: 'bg-amber-500 text-white',
  P8: 'bg-amber-400 text-white',
  F9: 'bg-red-500 text-white',
};

export default function ParentAcademics() {
  const { data, loading } = useFetch('/dashboard/parent');
  const d = data || MOCK;
  const grades = d.grades || d.recentMarks || MOCK.grades;
  const child = d.child || (d.student ? { name: d.student.name, class: d.student.class, term: 'This Term', admNo: d.student.admissionNo || d.student.admNo } : null) || MOCK.child;
  const previousTerms = d.previousTerms || MOCK.previousTerms;

  const [selectedTerm, setSelectedTerm] = useState(previousTerms[0] || 'Term 1 2025');

  const normalizedGrades = grades.map(g => ({
    ...g,
    endTerm: g.endTerm ?? g.endOfTerm ?? 0,
    total: g.total || 0,
  }));
  const chartData = normalizedGrades.map(g => ({
    subject: (g.subject || '').split(' ')[0],
    score: g.total,
  }));

  const totalAvg = normalizedGrades.length > 0 ? Math.round(normalizedGrades.reduce((s, g) => s + (g.total || 0), 0) / normalizedGrades.length) : 0;

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Academic Performance</h1>
          <p className="text-slate-500 text-sm">{child.name} — {child.class}</p>
        </div>
        <button onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white rounded-xl text-sm font-medium hover:bg-slate-700">
          <Printer size={14} /> Download Report Card
        </button>
      </motion.div>

      {/* Term Selector */}
      <div className="relative w-fit">
        <select value={selectedTerm} onChange={e => setSelectedTerm(e.target.value)}
          className="appearance-none pl-3 pr-8 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-300 bg-white">
          {previousTerms.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      </div>

      {/* Summary Banner */}
      {loading ? (
        <div className="h-24 bg-slate-200 rounded-2xl animate-pulse" />
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-[#0F172A] rounded-2xl p-5 text-white grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-3xl font-bold text-amber-400">{totalAvg}</p>
            <p className="text-xs text-slate-400 mt-1">Average Score</p>
          </div>
          <div className="text-center border-x border-white/10">
            <p className="text-3xl font-bold text-emerald-400">{d.classPosition || MOCK.classPosition}</p>
            <p className="text-xs text-slate-400 mt-1">Class Position</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-blue-400">{d.totalStudents || MOCK.totalStudents}</p>
            <p className="text-xs text-slate-400 mt-1">Students in Class</p>
          </div>
        </motion.div>
      )}

      {/* Marks Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-700">Current Term Marks</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              {['Subject', 'Opener', 'Midterm', 'End of Term', 'Total', 'Grade'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {normalizedGrades.map((g, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-700">{g.subject}</td>
                  <td className="px-4 py-3 text-slate-500">{g.opener}</td>
                  <td className="px-4 py-3 text-slate-500">{g.midterm}</td>
                  <td className="px-4 py-3 text-slate-500">{g.endTerm}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{g.total}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${GRADE_BADGE[g.grade] || 'bg-slate-200 text-slate-600'}`}>
                      {g.grade}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50">
              <tr>
                <td className="px-4 py-3 font-bold text-slate-800">Average</td>
                <td colSpan={3} />
                <td className="px-4 py-3 font-bold text-amber-600">{totalAvg}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </motion.div>

      {/* Subject Grade Cards */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="grid grid-cols-2 gap-3">
        {normalizedGrades.map((g, i) => (
          <div key={i} className={`rounded-2xl border p-4 ${GRADE_BG[g.grade] || 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-1.5 mb-1">
                  <BookOpen size={12} className="text-slate-400" />
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{g.subject}</p>
                </div>
                <div className="flex items-center gap-2">
                  <p className={`text-3xl font-bold ${gradeColor(g.grade)}`}>{g.grade}</p>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${GRADE_BADGE[g.grade] || 'bg-slate-200'}`}>{g.total}/100</span>
                </div>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1 text-xs">
              {[['Opener', g.opener], ['Mid', g.midterm], ['End', g.endTerm]].map(([label, val]) => (
                <div key={label} className="text-center bg-white/60 rounded-lg py-1">
                  <p className="text-slate-400">{label}</p>
                  <p className="font-bold text-slate-700">{val}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </motion.div>

      {/* Bar Chart */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-4">Score by Subject</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
            <Bar dataKey="score" fill="#F59E0B" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </motion.div>
    </div>
  );
}
