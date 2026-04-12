import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX } from '../../utils/format';

const MOCK = {
  totalAudits: 12,
  openFindings: 5,
  resolvedFindings: 38,
  complianceScore: 87,
  findingsByCategory: [
    { name: 'Financial Controls', value: 35 },
    { name: 'Documentation', value: 25 },
    { name: 'Procurement', value: 20 },
    { name: 'HR Compliance', value: 12 },
    { name: 'IT Security', value: 8 },
  ],
  recentFindings: [
    { id: 1, title: 'Missing payment receipts for Feb', severity: 'High', status: 'Open', department: 'Finance', date: '2025-03-08' },
    { id: 2, title: 'Unauthorized budget reallocation', severity: 'Critical', status: 'Open', department: 'Finance', date: '2025-03-05' },
    { id: 3, title: 'Incomplete staff records', severity: 'Medium', status: 'In Progress', department: 'HR', date: '2025-03-01' },
    { id: 4, title: 'Inventory count discrepancy', severity: 'Low', status: 'Resolved', department: 'Inventory', date: '2025-02-28' },
    { id: 5, title: 'Late fee reconciliation', severity: 'Medium', status: 'Open', department: 'Finance', date: '2025-02-25' },
  ],
};

const PIE_COLORS = ['#EF4444', '#F59E0B', '#3B82F6', '#8B5CF6', '#10B981'];

const severityBadge = (s) => {
  const map = { Critical: 'bg-red-100 text-red-700', High: 'bg-orange-100 text-orange-700', Medium: 'bg-amber-100 text-amber-700', Low: 'bg-blue-100 text-blue-700' };
  return map[s] || 'bg-slate-100 text-slate-700';
};

const statusBadge = (s) => {
  const map = { Open: 'bg-red-50 text-red-600', 'In Progress': 'bg-amber-50 text-amber-600', Resolved: 'bg-emerald-50 text-emerald-600' };
  return map[s] || 'bg-slate-50 text-slate-600';
};

export default function AuditorDashboard() {
  const { data, loading, error } = useFetch('/dashboard/auditor');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Auditor Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Audit & compliance overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Total Audits" value={d.totalAudits || MOCK.totalAudits} icon={Shield} color="blue" subtitle="This academic year" />
          <KPICard title="Open Findings" value={d.openFindings || MOCK.openFindings} icon={AlertTriangle} color="red" subtitle="Require attention" />
          <KPICard title="Resolved" value={d.resolvedFindings || MOCK.resolvedFindings} icon={CheckCircle2} color="green" subtitle="Findings closed" />
          <KPICard title="Compliance Score" value={`${d.complianceScore || MOCK.complianceScore}%`} icon={Shield} color="amber" subtitle="Overall rating" trend={3} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Findings by Category</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={d.findingsByCategory || MOCK.findingsByCategory} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value" nameKey="name" paddingAngle={3}>
                  {(d.findingsByCategory || MOCK.findingsByCategory).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [`${v}%`, 'Share']} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                <Legend iconType="circle" iconSize={10} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-700">Quick Actions</h2>
          <button onClick={() => navigate('/finance')}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-slate-700 transition-colors">
            <Shield size={18} /> Review Financial Records
          </button>
          <button onClick={() => navigate('/reports')}
            className="flex items-center gap-3 p-4 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors">
            <FileText size={18} /> Generate Audit Report
          </button>
          <div className="mt-auto p-4 bg-blue-50 rounded-xl border border-blue-100">
            <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Compliance Status</p>
            <div className="flex items-center gap-2 mt-2">
              <span className={`w-2.5 h-2.5 rounded-full ${(d.complianceScore || MOCK.complianceScore) >= 80 ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse`} />
              <span className="text-sm text-slate-700 font-medium">{(d.complianceScore || MOCK.complianceScore) >= 80 ? 'Satisfactory' : 'Needs Improvement'}</span>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-700">Recent Audit Findings</h2>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={5} /></div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-slate-400">Unable to load findings</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Finding', 'Severity', 'Status', 'Department', 'Date'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.recentFindings || MOCK.recentFindings).map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">{f.title}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 text-xs rounded-full font-medium ${severityBadge(f.severity)}`}>{f.severity}</span></td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 text-xs rounded-full font-medium ${statusBadge(f.status)}`}>{f.status}</span></td>
                    <td className="px-4 py-3 text-slate-500">{f.department}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{f.date}</td>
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
