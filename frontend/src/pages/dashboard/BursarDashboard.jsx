import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { DollarSign, AlertCircle, Plus } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, TableSkeleton, ChartSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX, formatDate } from '../../utils/format';

const MOCK = {
  todayCollections: 4250000,
  outstandingArrears: 12300000,
  paymentMethodBreakdown: [
    { name: 'Cash', value: 35 },
    { name: 'MTN Mobile Money', value: 28 },
    { name: 'Airtel Money', value: 18 },
    { name: 'School Pay', value: 12 },
    { name: 'Bank Transfer', value: 7 },
  ],
  recentPayments: [
    { id: 1, studentName: 'Mukasa David', class: 'P.4A', amount: 850000, method: 'Cash', date: new Date().toISOString() },
    { id: 2, studentName: 'Nakato Sarah', class: 'P.5B', amount: 600000, method: 'MTN_MOBILE_MONEY', date: new Date(Date.now()-3600000).toISOString() },
    { id: 3, studentName: 'Ssebulime John', class: 'P.3A', amount: 750000, method: 'AIRTEL_MONEY', date: new Date(Date.now()-7200000).toISOString() },
    { id: 4, studentName: 'Auma Peace', class: 'P.6A', amount: 900000, method: 'SCHOOLPAY', date: new Date(Date.now()-10800000).toISOString() },
    { id: 5, studentName: 'Okello James', class: 'P.2B', amount: 650000, method: 'BANK_TRANSFER', date: new Date(Date.now()-14400000).toISOString() },
    { id: 6, studentName: 'Namukasa Ritah', class: 'P.7A', amount: 500000, method: 'Cash', date: new Date(Date.now()-18000000).toISOString() },
  ],
};

const PIE_COLORS = ['#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EF4444'];

const methodLabel = (m) => {
  const map = { MTN_MOBILE_MONEY: 'MTN MoMo', AIRTEL_MONEY: 'Airtel Money', SCHOOLPAY: 'School Pay', BANK_TRANSFER: 'Bank Transfer', CHEQUE: 'Cheque', Cash: 'Cash' };
  return map[m] || m;
};

export default function BursarDashboard() {
  const { data, loading, error } = useFetch('/dashboard/bursar');
  const navigate = useNavigate();

  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Bursar Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Finance overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(2)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white shadow-lg">
            <p className="text-sm font-medium text-emerald-100 uppercase tracking-wider">Today's Collections</p>
            <p className="text-4xl font-bold mt-2">{formatUGX(d.todayCollections || MOCK.todayCollections)}</p>
            <p className="text-emerald-200 text-sm mt-2">{(d.recentPayments || MOCK.recentPayments).length} payments recorded today</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="bg-gradient-to-br from-red-500 to-red-600 rounded-2xl p-6 text-white shadow-lg">
            <p className="text-sm font-medium text-red-100 uppercase tracking-wider">Outstanding Arrears</p>
            <p className="text-4xl font-bold mt-2">{formatUGX(d.outstandingArrears || MOCK.outstandingArrears)}</p>
            <p className="text-red-200 text-sm mt-2">Requires follow-up</p>
          </motion.div>
        </div>
      )}

      {/* Chart + Record Payment Button */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Payment Methods Breakdown</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={d.paymentMethodBreakdown || MOCK.paymentMethodBreakdown}
                  cx="50%" cy="50%" innerRadius={55} outerRadius={80}
                  dataKey="value" nameKey="name" paddingAngle={3}
                >
                  {(d.paymentMethodBreakdown || MOCK.paymentMethodBreakdown).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [`${v}%`, 'Share']} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                <Legend iconType="circle" iconSize={10} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-700 mb-2">Quick Finance Actions</h2>
            <p className="text-sm text-slate-400 mb-6">Record a new fee payment or view the full ledger.</p>
          </div>
          <div className="space-y-3">
            <button onClick={() => navigate('/finance/payment')}
              className="w-full flex items-center justify-center gap-2 py-4 bg-[#F59E0B] text-white rounded-xl font-semibold text-base hover:bg-amber-600 transition-colors shadow-md">
              <Plus size={20} /> Record New Payment
            </button>
            <button onClick={() => navigate('/finance')}
              className="w-full flex items-center justify-center gap-2 py-3 border-2 border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 transition-colors">
              <DollarSign size={18} /> View Fee Ledger
            </button>
          </div>
        </motion.div>
      </div>

      {/* Recent Payments Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-700">Recent Payments</h2>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={6} cols={5} /></div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-red-500">{error}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Student', 'Class', 'Amount', 'Method', 'Date'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.recentPayments || MOCK.recentPayments).map((p, idx) => (
                  <tr key={p.id || idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-700">{p.studentName || p.student?.name || 'Unknown'}</td>
                    <td className="px-4 py-3 text-slate-500">{p.class}</td>
                    <td className="px-4 py-3 text-emerald-600 font-semibold">{formatUGX(p.amount)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">{methodLabel(p.method)}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{formatDate(p.date)}</td>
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
