import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, BookOpen, FileText, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '../../components/shared/LoadingSkeleton';

const MOCK = {
  totalRecords: 1247,
  pendingUpdates: 15,
  dataCompleteness: 92,
  reportsGenerated: 24,
  enrollmentByClass: [
    { class: 'P.1', count: 180 },
    { class: 'P.2', count: 175 },
    { class: 'P.3', count: 190 },
    { class: 'P.4', count: 168 },
    { class: 'P.5', count: 172 },
    { class: 'P.6', count: 185 },
    { class: 'P.7', count: 177 },
  ],
  dataIssues: [
    { id: 1, issue: 'Missing birth certificates', affected: 23, priority: 'High' },
    { id: 2, issue: 'Incomplete guardian details', affected: 18, priority: 'Medium' },
    { id: 3, issue: 'Duplicate student records', affected: 5, priority: 'High' },
    { id: 4, issue: 'Missing previous school info', affected: 12, priority: 'Low' },
    { id: 5, issue: 'Outdated contact numbers', affected: 34, priority: 'Medium' },
  ],
};

const priorityBadge = (p) => {
  const map = { High: 'bg-red-50 text-red-700', Medium: 'bg-amber-50 text-amber-700', Low: 'bg-blue-50 text-blue-700' };
  return map[p] || 'bg-slate-50 text-slate-700';
};

export default function DataManagerDashboard() {
  const { data, loading, error } = useFetch('/dashboard/data-manager');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Data Manager Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Data & records overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Total Records" value={d.totalRecords?.toLocaleString() || '1,247'} icon={Users} color="blue" subtitle="Student records" />
          <KPICard title="Pending Updates" value={d.pendingUpdates || MOCK.pendingUpdates} icon={AlertTriangle} color="amber" subtitle="Need attention" />
          <KPICard title="Data Complete" value={`${d.dataCompleteness || MOCK.dataCompleteness}%`} icon={BookOpen} color="green" subtitle="Record completeness" trend={2} />
          <KPICard title="Reports Generated" value={d.reportsGenerated || MOCK.reportsGenerated} icon={FileText} color="purple" subtitle="This term" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Enrollment by Class</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.enrollmentByClass || MOCK.enrollmentByClass} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="class" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [v, 'Students']} />
                <Bar dataKey="count" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-700">Quick Actions</h2>
          <button onClick={() => navigate('/students')}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-slate-700 transition-colors">
            <Users size={18} /> Manage Student Records
          </button>
          <button onClick={() => navigate('/reports')}
            className="flex items-center gap-3 p-4 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors">
            <FileText size={18} /> Generate Data Report
          </button>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-700">Data Quality Issues</h2>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={3} /></div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-slate-400">Unable to load data issues</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Issue', 'Affected Records', 'Priority'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.dataIssues || MOCK.dataIssues).map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">{issue.issue}</td>
                    <td className="px-4 py-3 text-slate-500">{issue.affected} records</td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 text-xs rounded-full font-medium ${priorityBadge(issue.priority)}`}>{issue.priority}</span></td>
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
