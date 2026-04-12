import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, UserCheck, Calendar, BookOpen } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '../../components/shared/LoadingSkeleton';

const MOCK = {
  totalStudents: 620,
  totalTeachers: 42,
  attendanceRate: 93,
  avgPerformance: 72,
  classPerformance: [
    { class: 'P.1', average: 68 },
    { class: 'P.2', average: 72 },
    { class: 'P.3', average: 65 },
    { class: 'P.4', average: 78 },
    { class: 'P.5', average: 74 },
    { class: 'P.6', average: 70 },
    { class: 'P.7', average: 76 },
  ],
  pendingActions: [
    { id: 1, action: 'Approve timetable changes for Term 2', priority: 'High', due: '2025-03-15' },
    { id: 2, action: 'Review teacher performance reports', priority: 'Medium', due: '2025-03-18' },
    { id: 3, action: 'Sign off on inventory requisition', priority: 'Low', due: '2025-03-20' },
    { id: 4, action: 'Approve club activity budget', priority: 'Medium', due: '2025-03-22' },
    { id: 5, action: 'Review disciplinary cases', priority: 'High', due: '2025-03-12' },
  ],
};

const priorityBadge = (p) => {
  const map = { High: 'bg-red-50 text-red-700', Medium: 'bg-amber-50 text-amber-700', Low: 'bg-blue-50 text-blue-700' };
  return map[p] || 'bg-slate-50 text-slate-700';
};

export default function HeadTeacherDashboard() {
  const { data, loading, error } = useFetch('/dashboard/head-teacher');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Head Teacher Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Campus overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Total Students" value={d.totalStudents || MOCK.totalStudents} icon={Users} color="blue" subtitle="This campus" />
          <KPICard title="Total Teachers" value={d.totalTeachers || MOCK.totalTeachers} icon={UserCheck} color="green" subtitle="Active staff" />
          <KPICard title="Attendance Rate" value={`${d.attendanceRate || MOCK.attendanceRate}%`} icon={Calendar} color="amber" subtitle="Today" trend={1} />
          <KPICard title="Avg Performance" value={`${d.avgPerformance || MOCK.avgPerformance}%`} icon={BookOpen} color="purple" subtitle="This term" trend={3} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Class Performance Average</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.classPerformance || MOCK.classPerformance} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="class" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}%`, 'Average']} />
                <Bar dataKey="average" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-700">Quick Actions</h2>
          <button onClick={() => navigate('/attendance')}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-slate-700 transition-colors">
            <Calendar size={18} /> View Attendance Report
          </button>
          <button onClick={() => navigate('/staff')}
            className="flex items-center gap-3 p-4 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors">
            <UserCheck size={18} /> Manage Staff
          </button>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-700">Pending Actions</h2>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={3} /></div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-slate-400">Unable to load actions</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Action', 'Priority', 'Due Date'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.pendingActions || MOCK.pendingActions).map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">{a.action}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 text-xs rounded-full font-medium ${priorityBadge(a.priority)}`}>{a.priority}</span></td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{a.due}</td>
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
