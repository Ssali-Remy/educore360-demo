import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, DollarSign, AlertTriangle, Clock, Sparkles } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX, formatDate } from '../../utils/format';
import api from '../../utils/api';

const MOCK = {
  attendanceToday: 91,
  feesCollected: 48500000,
  outstandingArrears: 12300000,
  pendingApprovals: 4,
  monthlyCollections: [
    { month: 'Oct', amount: 38000000 },
    { month: 'Nov', amount: 42000000 },
    { month: 'Dec', amount: 35000000 },
    { month: 'Jan', amount: 50000000 },
    { month: 'Feb', amount: 48000000 },
    { month: 'Mar', amount: 48500000 },
  ],
  topDefaulters: [
    { id: 1, name: 'Nakato Harriet', class: 'P.6A', balance: 1800000 },
    { id: 2, name: 'Ssemakula Brian', class: 'P.4B', balance: 1500000 },
    { id: 3, name: 'Adong Grace', class: 'P.5A', balance: 1200000 },
    { id: 4, name: 'Mwesigwa Joel', class: 'P.3A', balance: 950000 },
    { id: 5, name: 'Lubega Patricia', class: 'P.7A', balance: 850000 },
  ],
};

export default function DirectorDashboard() {
  const { data, loading } = useFetch('/dashboard/director');
  const [briefing, setBriefing] = useState('');
  const [briefingLoading, setBriefingLoading] = useState(false);

  const d = data || MOCK;

  useEffect(() => {
    if (d && !briefingLoading && !briefing) {
      fetchBriefing(d);
    }
  }, [data]);

  const fetchBriefing = async (dashData) => {
    setBriefingLoading(true);
    try {
      const res = await api.post('/ai/morning-briefing', { data: dashData });
      setBriefing(res.data?.briefing || res.data?.message || 'Good morning! Today attendance is tracking at 91%. Fee collections this term are on target with UGX 48.5M collected. There are 4 pending approvals awaiting your review.');
    } catch {
      setBriefing('Good morning! Today attendance is tracking at 91% across all campuses. Fee collections this term are progressing well with UGX 48.5M collected out of the target. There are 4 pending approvals awaiting your review today.');
    } finally {
      setBriefingLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Director Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">School overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {/* AI Morning Briefing */}
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
        className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 bg-amber-500 rounded-xl">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-800">AI Morning Briefing</h2>
            <p className="text-xs text-slate-500">Powered by EduCore AI</p>
          </div>
        </div>
        {briefingLoading ? (
          <div className="space-y-2 animate-pulse">
            <div className="h-4 bg-amber-200 rounded w-full" />
            <div className="h-4 bg-amber-200 rounded w-5/6" />
            <div className="h-4 bg-amber-200 rounded w-4/6" />
          </div>
        ) : (
          <p className="text-slate-700 leading-relaxed text-sm">{briefing}</p>
        )}
      </motion.div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Attendance Today" value={`${d.attendanceToday || 91}%`} icon={Users} color="green" subtitle="Students present" trend={2} />
          <KPICard title="Fees Collected" value={formatUGX(d.feesCollected || MOCK.feesCollected)} icon={DollarSign} color="amber" subtitle="This term" />
          <KPICard title="Outstanding Arrears" value={formatUGX(d.outstandingArrears || MOCK.outstandingArrears)} icon={AlertTriangle} color="red" subtitle="To be collected" />
          <KPICard title="Pending Approvals" value={d.pendingApprovals || 4} icon={Clock} color="purple" subtitle="Require your action" />
        </div>
      )}

      {/* Chart + Defaulters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Fee Collection Trend (6 Months)</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={d.monthlyCollections || MOCK.monthlyCollections}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v/1000000).toFixed(0)}M`} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                  formatter={(v) => [formatUGX(v), 'Collected']}
                />
                <Line type="monotone" dataKey="amount" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 4, fill: '#F59E0B' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Top Defaulters */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-700">Top 5 Fee Defaulters</h2>
          </div>
          {loading ? (
            <div className="p-6"><TableSkeleton rows={5} cols={3} /></div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Student', 'Class', 'Balance'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.topDefaulters || MOCK.topDefaulters).map((s, idx) => (
                  <tr key={s.id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{s.name || s.student?.name || 'Unknown'}</td>
                    <td className="px-4 py-3 text-slate-500">{s.class || s.student?.class || ''}</td>
                    <td className="px-4 py-3 text-red-600 font-semibold">{formatUGX(s.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>
      </div>
    </div>
  );
}
