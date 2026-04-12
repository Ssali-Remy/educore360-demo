import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, FileText, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX } from '../../utils/format';

const MOCK = {
  totalRevenue: 185000000,
  totalExpenditure: 142000000,
  netSurplus: 43000000,
  pendingApprovals: 7,
  monthlyBudget: [
    { month: 'Oct', revenue: 32000000, expenditure: 25000000 },
    { month: 'Nov', revenue: 35000000, expenditure: 27000000 },
    { month: 'Dec', revenue: 28000000, expenditure: 22000000 },
    { month: 'Jan', revenue: 38000000, expenditure: 30000000 },
    { month: 'Feb', revenue: 30000000, expenditure: 20000000 },
    { month: 'Mar', revenue: 22000000, expenditure: 18000000 },
  ],
  recentTransactions: [
    { id: 1, description: 'Term 1 Fee Collection', type: 'Revenue', amount: 12500000, date: '2025-03-10' },
    { id: 2, description: 'Staff Salaries - March', type: 'Expense', amount: 18000000, date: '2025-03-01' },
    { id: 3, description: 'Utility Bills', type: 'Expense', amount: 2500000, date: '2025-03-05' },
    { id: 4, description: 'Government Grant', type: 'Revenue', amount: 8000000, date: '2025-02-28' },
    { id: 5, description: 'Lab Equipment Purchase', type: 'Expense', amount: 5000000, date: '2025-02-25' },
  ],
};

export default function FCDashboard() {
  const { data, loading, error } = useFetch('/dashboard/financial-controller');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Financial Controller Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Financial overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Total Revenue" value={formatUGX(d.totalRevenue || MOCK.totalRevenue)} icon={DollarSign} color="green" subtitle="This term" trend={8} />
          <KPICard title="Expenditure" value={formatUGX(d.totalExpenditure || MOCK.totalExpenditure)} icon={TrendingUp} color="red" subtitle="This term" />
          <KPICard title="Net Surplus" value={formatUGX(d.netSurplus || MOCK.netSurplus)} icon={DollarSign} color="amber" subtitle="Revenue - Expenditure" />
          <KPICard title="Pending Approvals" value={d.pendingApprovals || MOCK.pendingApprovals} icon={AlertTriangle} color="purple" subtitle="Awaiting review" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Revenue vs Expenditure (6 Months)</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.monthlyBudget || MOCK.monthlyBudget} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [formatUGX(v)]} />
                <Bar dataKey="revenue" fill="#10B981" radius={[4, 4, 0, 0]} name="Revenue" />
                <Bar dataKey="expenditure" fill="#EF4444" radius={[4, 4, 0, 0]} name="Expenditure" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-700">Quick Actions</h2>
          <button onClick={() => navigate('/finance')}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-slate-700 transition-colors">
            <DollarSign size={18} /> View Financial Statements
          </button>
          <button onClick={() => navigate('/reports')}
            className="flex items-center gap-3 p-4 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors">
            <FileText size={18} /> Generate Finance Report
          </button>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-700">Recent Transactions</h2>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={4} /></div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-slate-400">Unable to load transactions</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Description', 'Type', 'Amount', 'Date'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.recentTransactions || MOCK.recentTransactions).map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">{t.description}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${t.type === 'Revenue' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{t.type}</span>
                    </td>
                    <td className={`px-4 py-3 font-semibold ${t.type === 'Revenue' ? 'text-emerald-600' : 'text-red-600'}`}>{formatUGX(t.amount)}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{t.date}</td>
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
