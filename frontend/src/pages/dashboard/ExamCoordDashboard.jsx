import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Clock, FileText, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '../../components/shared/LoadingSkeleton';

const MOCK = {
  upcomingExams: 4,
  marksSubmitted: 78,
  pendingResults: 12,
  examConflicts: 1,
  subjectMarksProgress: [
    { subject: 'Mathematics', submitted: 85 },
    { subject: 'English', submitted: 90 },
    { subject: 'Science', submitted: 72 },
    { subject: 'SST', submitted: 80 },
    { subject: 'RE', submitted: 65 },
    { subject: 'PE', submitted: 95 },
  ],
  examSchedule: [
    { id: 1, exam: 'End of Term 1 - Mathematics', date: '2025-04-01', time: '8:00 AM', venue: 'Main Hall', status: 'Scheduled' },
    { id: 2, exam: 'End of Term 1 - English', date: '2025-04-02', time: '8:00 AM', venue: 'Main Hall', status: 'Scheduled' },
    { id: 3, exam: 'End of Term 1 - Science', date: '2025-04-03', time: '8:00 AM', venue: 'Lab Block', status: 'Pending Setup' },
    { id: 4, exam: 'End of Term 1 - SST', date: '2025-04-04', time: '8:00 AM', venue: 'Main Hall', status: 'Scheduled' },
    { id: 5, exam: 'End of Term 1 - RE', date: '2025-04-05', time: '10:00 AM', venue: 'Classrooms', status: 'Pending Setup' },
  ],
};

const statusBadge = (s) => {
  const map = { Scheduled: 'bg-emerald-50 text-emerald-700', 'Pending Setup': 'bg-amber-50 text-amber-700', Completed: 'bg-blue-50 text-blue-700' };
  return map[s] || 'bg-slate-50 text-slate-700';
};

export default function ExamCoordDashboard() {
  const { data, loading, error } = useFetch('/dashboard/exam-coordinator');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Exam Coordinator Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Examinations overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Upcoming Exams" value={d.upcomingExams || MOCK.upcomingExams} icon={BookOpen} color="blue" subtitle="This month" />
          <KPICard title="Marks Submitted" value={`${d.marksSubmitted || MOCK.marksSubmitted}%`} icon={FileText} color="green" subtitle="Overall progress" trend={5} />
          <KPICard title="Pending Results" value={d.pendingResults || MOCK.pendingResults} icon={Clock} color="amber" subtitle="Awaiting entry" />
          <KPICard title="Exam Conflicts" value={d.examConflicts || MOCK.examConflicts} icon={AlertTriangle} color="red" subtitle="To resolve" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Marks Submission Progress by Subject</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.subjectMarksProgress || MOCK.subjectMarksProgress} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}%`, 'Submitted']} />
                <Bar dataKey="submitted" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-700">Quick Actions</h2>
          <button onClick={() => navigate('/grades')}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-slate-700 transition-colors">
            <BookOpen size={18} /> Manage Marks Entry
          </button>
          <button onClick={() => navigate('/timetable')}
            className="flex items-center gap-3 p-4 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors">
            <Clock size={18} /> Exam Timetable
          </button>
          <button onClick={() => navigate('/reports')}
            className="flex items-center gap-3 p-4 rounded-xl border-2 border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors">
            <FileText size={18} /> Generate Results Report
          </button>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-700">Upcoming Exam Schedule</h2>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={5} /></div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-slate-400">Unable to load exam schedule</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Exam', 'Date', 'Time', 'Venue', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.examSchedule || MOCK.examSchedule).map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">{e.exam}</td>
                    <td className="px-4 py-3 text-slate-500">{e.date}</td>
                    <td className="px-4 py-3 text-slate-500">{e.time}</td>
                    <td className="px-4 py-3 text-slate-500">{e.venue}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 text-xs rounded-full font-medium ${statusBadge(e.status)}`}>{e.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
