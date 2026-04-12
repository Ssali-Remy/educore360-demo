import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Calendar, Clock, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton } from '../../components/shared/LoadingSkeleton';

const MOCK = {
  studentsPresent: 580,
  studentsAbsent: 40,
  timetableConflicts: 2,
  upcomingEvents: 5,
  weeklyAttendance: [
    { day: 'Mon', rate: 95 },
    { day: 'Tue', rate: 93 },
    { day: 'Wed', rate: 91 },
    { day: 'Thu', rate: 94 },
    { day: 'Fri', rate: 88 },
  ],
  todaySchedule: [
    { time: '8:00 AM', event: 'Morning Assembly', location: 'Main Hall' },
    { time: '10:00 AM', event: 'Classroom Inspections', location: 'P.3 - P.5 Block' },
    { time: '12:00 PM', event: 'Lunch Supervision', location: 'Dining Hall' },
    { time: '2:00 PM', event: 'Staff Coordination Meeting', location: 'Conference Room' },
    { time: '3:30 PM', event: 'Sports Activities Oversight', location: 'Grounds' },
  ],
};

export default function DeputyHeadDashboard() {
  const { data, loading } = useFetch('/dashboard/deputy-head');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Deputy Head Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Daily operations — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Students Present" value={d.studentsPresent || MOCK.studentsPresent} icon={Users} color="green" subtitle="Today" />
          <KPICard title="Students Absent" value={d.studentsAbsent || MOCK.studentsAbsent} icon={Users} color="red" subtitle="Today" />
          <KPICard title="Timetable Issues" value={d.timetableConflicts || MOCK.timetableConflicts} icon={Clock} color="amber" subtitle="Conflicts" />
          <KPICard title="Upcoming Events" value={d.upcomingEvents || MOCK.upcomingEvents} icon={Calendar} color="purple" subtitle="This week" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Weekly Attendance Trend</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={d.weeklyAttendance || MOCK.weeklyAttendance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[80, 100]} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}%`, 'Rate']} />
                <Line type="monotone" dataKey="rate" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 4, fill: '#F59E0B' }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Clock size={16} className="text-amber-500" />
            <h2 className="text-base font-semibold text-slate-700">Today's Schedule</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {(d.todaySchedule || MOCK.todaySchedule).map((s, i) => (
              <div key={i} className="px-6 py-3 flex items-center justify-between hover:bg-slate-50">
                <div>
                  <p className="font-medium text-slate-700 text-sm">{s.event}</p>
                  <p className="text-xs text-slate-400">{s.location}</p>
                </div>
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-lg font-medium">{s.time}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
