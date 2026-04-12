import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Users, Award, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '../../components/shared/LoadingSkeleton';

const MOCK = {
  departmentTeachers: 8,
  subjectsCovered: 12,
  avgDeptScore: 74,
  pendingReviews: 3,
  subjectPerformance: [
    { subject: 'Math', average: 72 },
    { subject: 'English', average: 78 },
    { subject: 'Science', average: 68 },
    { subject: 'SST', average: 75 },
    { subject: 'RE', average: 80 },
    { subject: 'PE', average: 85 },
  ],
  teacherWorkload: [
    { id: 1, name: 'Mr. Kato James', subjects: 3, classes: 4, lessons: 24 },
    { id: 2, name: 'Ms. Nambi Rose', subjects: 2, classes: 3, lessons: 18 },
    { id: 3, name: 'Mr. Okello Peter', subjects: 2, classes: 4, lessons: 22 },
    { id: 4, name: 'Ms. Achieng Mary', subjects: 3, classes: 3, lessons: 20 },
    { id: 5, name: 'Mr. Ssempa David', subjects: 2, classes: 3, lessons: 16 },
  ],
};

export default function HODDashboard() {
  const { data, loading, error } = useFetch('/dashboard/hod');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Head of Department Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Department overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Dept Teachers" value={d.departmentTeachers || MOCK.departmentTeachers} icon={Users} color="blue" subtitle="In department" />
          <KPICard title="Subjects" value={d.subjectsCovered || MOCK.subjectsCovered} icon={BookOpen} color="green" subtitle="Covered" />
          <KPICard title="Avg Dept Score" value={`${d.avgDeptScore || MOCK.avgDeptScore}%`} icon={Award} color="amber" subtitle="This term" trend={2} />
          <KPICard title="Pending Reviews" value={d.pendingReviews || MOCK.pendingReviews} icon={FileText} color="purple" subtitle="Marks to review" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Subject Performance Average</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.subjectPerformance || MOCK.subjectPerformance} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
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
          <button onClick={() => navigate('/grades')}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-slate-700 transition-colors">
            <BookOpen size={18} /> Review Marks Entry
          </button>
          <button onClick={() => navigate('/reports')}
            className="flex items-center gap-3 p-4 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors">
            <FileText size={18} /> Department Report
          </button>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-700">Teacher Workload</h2>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={4} /></div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-slate-400">Unable to load workload data</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Teacher', 'Subjects', 'Classes', 'Lessons/Week'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.teacherWorkload || MOCK.teacherWorkload).map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">{t.name}</td>
                    <td className="px-4 py-3 text-slate-500">{t.subjects}</td>
                    <td className="px-4 py-3 text-slate-500">{t.classes}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 text-xs rounded-full font-medium ${t.lessons > 20 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{t.lessons}</span></td>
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
