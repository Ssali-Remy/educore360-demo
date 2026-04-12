import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { DollarSign, UserCheck, FileText, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX } from '../../utils/format';

const MOCK = {
  monthlyPayroll: 45000000,
  pendingReimbursements: 6,
  budgetUtilization: 68,
  reconciledAccounts: 12,
  payrollTrend: [
    { month: 'Oct', amount: 42000000 },
    { month: 'Nov', amount: 43000000 },
    { month: 'Dec', amount: 43500000 },
    { month: 'Jan', amount: 44000000 },
    { month: 'Feb', amount: 44500000 },
    { month: 'Mar', amount: 45000000 },
  ],
  pendingPayments: [
    { id: 1, description: 'Staff salary - Teaching', amount: 28000000, status: 'Processing', due: '2025-03-15' },
    { id: 2, description: 'Staff salary - Non-teaching', amount: 12000000, status: 'Processing', due: '2025-03-15' },
    { id: 3, description: 'NSSF Contributions', amount: 4500000, status: 'Pending', due: '2025-03-20' },
    { id: 4, description: 'PAYE Remittance', amount: 3200000, status: 'Pending', due: '2025-03-20' },
    { id: 5, description: 'Staff reimbursements', amount: 1800000, status: 'Under Review', due: '2025-03-18' },
  ],
};

export default function SrAccountantDashboard() {
  const { data, loading, error } = useFetch('/dashboard/senior-accountant');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Senior Accountant Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Payroll & accounts — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Monthly Payroll" value={formatUGX(d.monthlyPayroll || MOCK.monthlyPayroll)} icon={DollarSign} color="green" subtitle="Current month" />
          <KPICard title="Pending Items" value={d.pendingReimbursements || MOCK.pendingReimbursements} icon={FileText} color="amber" subtitle="Reimbursements" />
          <KPICard title="Budget Used" value={`${d.budgetUtilization || MOCK.budgetUtilization}%`} icon={TrendingUp} color="blue" subtitle="This term" />
          <KPICard title="Reconciled" value={d.reconciledAccounts || MOCK.reconciledAccounts} icon={UserCheck} color="purple" subtitle="Accounts" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Payroll Trend (6 Months)</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={d.payrollTrend || MOCK.payrollTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [formatUGX(v), 'Payroll']} />
                <Line type="monotone" dataKey="amount" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 4, fill: '#F59E0B' }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-700">Quick Actions</h2>
          <button onClick={() => navigate('/finance')}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-slate-700 transition-colors">
            <DollarSign size={18} /> Process Payroll
          </button>
          <button onClick={() => navigate('/staff')}
            className="flex items-center gap-3 p-4 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors">
            <UserCheck size={18} /> Staff Payroll Records
          </button>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-700">Pending Payments</h2>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={4} /></div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-slate-400">Unable to load payments</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Description', 'Amount', 'Status', 'Due Date'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.pendingPayments || MOCK.pendingPayments).map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">{p.description}</td>
                    <td className="px-4 py-3 text-emerald-600 font-semibold">{formatUGX(p.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${p.status === 'Processing' ? 'bg-blue-50 text-blue-700' : p.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-purple-50 text-purple-700'}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{p.due}</td>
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
