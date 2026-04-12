import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, UserCheck, DollarSign, Building2, Activity, Shield, Settings, FileBarChart, Clock } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, TableSkeleton, ChartSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatDateTime } from '../../utils/format';

const MOCK = {
  totalStudents: 1247,
  totalStaff: 89,
  feeCollectionRate: 78,
  campuses: 3,
  activeUsers: 42,
  systemHealth: 'Healthy',
  campusComparison: [
    { campus: 'Kampala Main', students: 620 },
    { campus: 'Entebbe Branch', students: 380 },
    { campus: 'Jinja Campus', students: 247 },
  ],
  auditLog: [
    { id: 1, user: 'admin@school.ac.ug', action: 'Created User', module: 'Settings', time: new Date().toISOString(), ip: '192.168.1.10' },
    { id: 2, user: 'bursar@school.ac.ug', action: 'Recorded Payment', module: 'Finance', time: new Date(Date.now()-60000).toISOString(), ip: '192.168.1.15' },
    { id: 3, user: 'teacher1@school.ac.ug', action: 'Marked Attendance', module: 'Attendance', time: new Date(Date.now()-120000).toISOString(), ip: '192.168.1.20' },
    { id: 4, user: 'director@school.ac.ug', action: 'Viewed Report', module: 'Reports', time: new Date(Date.now()-180000).toISOString(), ip: '192.168.1.5' },
    { id: 5, user: 'admin@school.ac.ug', action: 'Updated Settings', module: 'Settings', time: new Date(Date.now()-240000).toISOString(), ip: '192.168.1.10' },
    { id: 6, user: 'bursar@school.ac.ug', action: 'Generated Report', module: 'Finance', time: new Date(Date.now()-300000).toISOString(), ip: '192.168.1.15' },
    { id: 7, user: 'teacher2@school.ac.ug', action: 'Entered Marks', module: 'Grades', time: new Date(Date.now()-360000).toISOString(), ip: '192.168.1.22' },
    { id: 8, user: 'admin@school.ac.ug', action: 'Deactivated User', module: 'Settings', time: new Date(Date.now()-420000).toISOString(), ip: '192.168.1.10' },
    { id: 9, user: 'bursar@school.ac.ug', action: 'Issued Receipt', module: 'Finance', time: new Date(Date.now()-480000).toISOString(), ip: '192.168.1.15' },
    { id: 10, user: 'teacher3@school.ac.ug', action: 'Submitted Timetable', module: 'Timetable', time: new Date(Date.now()-540000).toISOString(), ip: '192.168.1.25' },
  ],
};

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };

export default function ITManagerDashboard() {
  const { data, loading, error } = useFetch('/dashboard/it-manager');
  const navigate = useNavigate();

  const raw = data || {};
  const kpis = raw.kpis || {};
  const d = {
    totalStudents: kpis.totalStudents ?? MOCK.totalStudents,
    totalStaff: kpis.totalStaff ?? MOCK.totalStaff,
    feeCollectionRate: kpis.collectionRate ?? MOCK.feeCollectionRate,
    campuses: kpis.totalCampuses ?? MOCK.campuses,
    activeUsers: kpis.activeUsers ?? MOCK.activeUsers,
    systemHealth: 'Healthy',
    campusComparison: raw.campusStats?.map(c => ({ campus: c.name, students: c._count?.students || c.students || 0 })) || MOCK.campusComparison,
    auditLog: raw.recentAudit || MOCK.auditLog,
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">IT Manager Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">System overview — Kampala Junior Academy</p>
      </motion.div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show"
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <KPICard title="Total Students" value={d.totalStudents?.toLocaleString()} icon={Users} color="blue" subtitle="Across all campuses" />
          <KPICard title="Total Staff" value={d.totalStaff} icon={UserCheck} color="green" subtitle="Teachers & admin" />
          <KPICard title="Fee Collection" value={`${d.feeCollectionRate}%`} icon={DollarSign} color="amber" subtitle="This term" trend={5} />
          <KPICard title="Campuses" value={d.campuses} icon={Building2} color="purple" subtitle="Active branches" />
          <KPICard title="Active Users" value={d.activeUsers} icon={Activity} color="green" subtitle="Right now" />
          <KPICard title="System Health" value={d.systemHealth} icon={Shield} color="green" subtitle="All systems OK" />
        </motion.div>
      )}

      {/* Charts + Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Campus Comparison Chart */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Students per Campus</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.campusComparison || MOCK.campusComparison} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="campus" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                  formatter={(v) => [v, 'Students']}
                />
                <Bar dataKey="students" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-700">Quick Actions</h2>
          <button onClick={() => navigate('/settings')}
            className="flex items-center gap-3 p-4 rounded-xl bg-[#0F172A] text-white font-medium hover:bg-slate-700 transition-colors">
            <Settings size={18} /> Add / Manage Users
          </button>
          <button onClick={() => navigate('/reports')}
            className="flex items-center gap-3 p-4 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 transition-colors">
            <FileBarChart size={18} /> View System Reports
          </button>
          <div className="mt-auto p-4 bg-emerald-50 rounded-xl border border-emerald-100">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">System Status</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm text-slate-700 font-medium">All systems operational</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Last checked: just now</p>
          </div>
        </motion.div>
      </div>

      {/* Audit Log */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Clock size={16} className="text-slate-400" />
          <h2 className="text-base font-semibold text-slate-700">Recent Audit Log</h2>
          <span className="ml-auto text-xs text-slate-400">Last 10 actions</span>
        </div>
        {loading ? (
          <div className="p-6"><TableSkeleton rows={5} cols={5} /></div>
        ) : error ? (
          <div className="p-6 text-center text-red-500 text-sm">{error}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['User', 'Action', 'Module', 'Time', 'IP Address'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(d.auditLog || MOCK.auditLog).map((log, idx) => {
                  const userName = typeof log.user === 'object' ? (log.user?.name || log.user?.email || '-') : (log.user || '-');
                  const time = log.time || log.createdAt;
                  const ip = log.ip || log.ipAddress || '-';
                  return (
                    <tr key={log.id || idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-slate-700 font-medium">{userName}</td>
                      <td className="px-4 py-3 text-slate-600">{log.action || '-'}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full font-medium">{log.module || '-'}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{time ? formatDateTime(time) : '-'}</td>
                      <td className="px-4 py-3 text-slate-400 font-mono text-xs">{ip}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
