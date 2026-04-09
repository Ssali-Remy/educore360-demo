import { motion } from 'framer-motion';
import { useFetch } from '../../hooks/useFetch';
import { CardSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX } from '../../utils/format';
import { gradeColor, getInitials } from '../../utils/format';
import { Bell, BookOpen } from 'lucide-react';

const MOCK = {
  child: { name: 'Ssemakula Brian', class: 'Primary 4A', admNo: 'KJA/2021/0142' },
  feeBalance: { total: 1200000, paid: 600000, balance: 600000, status: 'PARTIAL' },
  attendancePercent: 88,
  recentGrades: [
    { subject: 'Mathematics', grade: 'D1', score: 92 },
    { subject: 'English', grade: 'C4', score: 72 },
    { subject: 'Science', grade: 'C3', score: 76 },
    { subject: 'Social Studies', grade: 'D2', score: 88 },
    { subject: 'RE', grade: 'C5', score: 68 },
    { subject: 'P.E.', grade: 'D1', score: 95 },
  ],
  announcements: [
    { id: 1, title: 'End of Term Exams', message: 'End of Term 1 exams begin 22nd April. Prepare your children.', date: '2025-04-10' },
    { id: 2, title: 'Sports Day', message: 'Annual Sports Day is on 5th May 2025. All parents welcome.', date: '2025-04-08' },
    { id: 3, title: 'Fee Payment Reminder', message: 'All fees must be settled by 18th April 2025.', date: '2025-04-07' },
  ],
};

const feeStatusConfig = {
  PAID: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', label: 'Fully Paid' },
  PARTIAL: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', label: 'Partially Paid' },
  OVERDUE: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', label: 'Overdue' },
  PENDING: { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700', label: 'Pending' },
};

export default function ParentDashboard() {
  const { data, loading } = useFetch('/dashboard/parent');
  const d = data || MOCK;
  const child = d.child || (d.student ? { name: d.student.name, class: d.student.class, admNo: d.student.admissionNo || d.student.admNo } : null) || MOCK.child;
  const feeBalance = d.feeBalance || (data ? { total: 0, paid: 0, balance: data.feeBalance ?? 0, status: data.feeStatus || 'PENDING' } : null) || MOCK.feeBalance;
  const feeConf = feeStatusConfig[feeBalance.status] || feeStatusConfig.PENDING;

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-2xl mx-auto">
      {/* Child Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="bg-[#0F172A] rounded-2xl p-6 text-white flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-amber-500 flex items-center justify-center text-2xl font-bold flex-shrink-0">
          {getInitials(child.name)}
        </div>
        <div>
          <h1 className="text-xl font-bold">{child.name}</h1>
          <p className="text-slate-300 text-sm">{child.class} &middot; Adm: {child.admNo}</p>
        </div>
      </motion.div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <>
          {/* Fee Balance Card */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className={`rounded-2xl border-2 ${feeConf.bg} ${feeConf.border} p-5`}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Fee Balance</p>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${feeConf.bg} ${feeConf.text} border ${feeConf.border}`}>
                {feeConf.label}
              </span>
            </div>
            <p className={`text-3xl font-bold ${feeConf.text}`}>{formatUGX(feeBalance.balance)}</p>
            <div className="mt-3 flex justify-between text-sm text-slate-500">
              <span>Total: <strong>{formatUGX(feeBalance.total)}</strong></span>
              <span>Paid: <strong className="text-emerald-600">{formatUGX(feeBalance.paid)}</strong></span>
            </div>
            <div className="mt-3 w-full bg-white rounded-full h-2">
              <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${feeBalance.total ? (feeBalance.paid / feeBalance.total) * 100 : 0}%` }} />
            </div>
          </motion.div>

          {/* Attendance Circle */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm flex items-center gap-6">
            <div className="relative w-20 h-20 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#F1F5F9" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#10B981" strokeWidth="3"
                  strokeDasharray={`${d.attendancePercent || d.attendanceRate || 88} ${100 - (d.attendancePercent || d.attendanceRate || 88)}`}
                  strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold text-slate-700">{d.attendancePercent || d.attendanceRate || 88}%</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Attendance This Term</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{d.attendancePercent || d.attendanceRate || 88}%</p>
              <p className="text-xs text-slate-400 mt-1">{(d.attendancePercent || d.attendanceRate || 88) >= 90 ? 'Excellent attendance!' : (d.attendancePercent || d.attendanceRate || 88) >= 75 ? 'Good attendance' : 'Needs improvement'}</p>
            </div>
          </motion.div>

          {/* Recent Grades */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen size={16} className="text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Latest Grades</h2>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(d.recentGrades || d.recentMarks || MOCK.recentGrades).map((g, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <span className="text-sm text-slate-600 font-medium">{g.subject}</span>
                  <span className={`text-sm font-bold ${gradeColor(g.grade)}`}>{g.grade}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Announcements */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Bell size={16} className="text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wider">School Announcements</h2>
            </div>
            <div className="divide-y divide-slate-50">
              {(d.announcements || MOCK.announcements).map((a) => (
                <div key={a.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-slate-700 text-sm">{a.title}</p>
                    <span className="text-xs text-slate-400 whitespace-nowrap">{a.date}</span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">{a.message}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
