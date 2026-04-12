import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Calendar, AlertCircle, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton } from '../../components/shared/LoadingSkeleton';

const MOCK = {
  sectionStudents: 185,
  attendanceRate: 94,
  disciplinaryCases: 3,
  parentMeetings: 2,
  classAttendance: [
    { class: 'P.1A', rate: 96 },
    { class: 'P.1B', rate: 92 },
    { class: 'P.2A', rate: 95 },
    { class: 'P.2B', rate: 90 },
    { class: 'P.3A', rate: 94 },
    { class: 'P.3B', rate: 93 },
  ],
  recentIssues: [
    { id: 1, student: 'Nambi Grace', issue: 'Frequent late arrival', status: 'Open', date: '2025-03-10' },
    { id: 2, student: 'Okoth David', issue: 'Absent 3 consecutive days', status: 'Contacted Parent', date: '2025-03-08' },
    { id: 3, student: 'Mugisha Brian', issue: 'Uniform violation', status: 'Resolved', date: '2025-03-05' },
    { id: 4, student: 'Akello Joan', issue: 'Missing homework repeatedly', status: 'Open', date: '2025-03-09' },
  ],
};

export default function HOSDashboard() {
  const { data, loading } = useFetch('/dashboard/head-of-section');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Head of Section Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Section overview — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Section Students" value={d.sectionStudents || MOCK.sectionStudents} icon={Users} color="blue" subtitle="Enrolled" />
          <KPICard title="Attendance Rate" value={`${d.attendanceRate || MOCK.attendanceRate}%`} icon={Calendar} color="green" subtitle="Today" trend={1} />
          <KPICard title="Disciplinary Cases" value={d.disciplinaryCases || MOCK.disciplinaryCases} icon={AlertCircle} color="red" subtitle="Open cases" />
          <KPICard title="Parent Meetings" value={d.parentMeetings || MOCK.parentMeetings} icon={CheckCircle2} color="purple" subtitle="Scheduled" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Class Attendance Rates</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.classAttendance || MOCK.classAttendance} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="class" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[80, 100]} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}%`, 'Rate']} />
                <Bar dataKey="rate" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-700">Recent Student Issues</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {(d.recentIssues || MOCK.recentIssues).map((issue) => (
              <div key={issue.id} className="px-6 py-3 hover:bg-slate-50">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-700 text-sm">{issue.student}</p>
                  <span className={`px-2 py-0.5 text-[10px] rounded-full font-medium ${issue.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700' : issue.status === 'Open' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{issue.status}</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{issue.issue}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
