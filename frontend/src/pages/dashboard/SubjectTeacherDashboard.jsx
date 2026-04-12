import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Clock, Users, Bell } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import KPICard from '../../components/shared/KPICard';
import { CardSkeleton, ChartSkeleton } from '../../components/shared/LoadingSkeleton';

const MOCK = {
  assignedClasses: 5,
  totalStudents: 175,
  marksEntered: 62,
  lessonsToday: 4,
  classPerformance: [
    { class: 'P.3A', average: 72 },
    { class: 'P.3B', average: 68 },
    { class: 'P.4A', average: 75 },
    { class: 'P.4B', average: 70 },
    { class: 'P.5A', average: 78 },
  ],
  todayTimetable: [
    { time: '8:00 - 8:40', class: 'P.3A', subject: 'Mathematics', room: 'Room 5' },
    { time: '9:20 - 10:00', class: 'P.4A', subject: 'Mathematics', room: 'Room 8' },
    { time: '11:00 - 11:40', class: 'P.3B', subject: 'Mathematics', room: 'Room 6' },
    { time: '2:00 - 2:40', class: 'P.5A', subject: 'Mathematics', room: 'Room 12' },
  ],
  notifications: [
    { id: 1, title: 'Marks Deadline', message: 'Submit P.3A marks by Friday.', time: '3 hours ago' },
    { id: 2, title: 'Room Change', message: 'P.4A lesson moved to Room 10 tomorrow.', time: '1 day ago' },
    { id: 3, title: 'Department Meeting', message: 'Maths dept meeting on Wednesday 3PM.', time: '2 days ago' },
  ],
};

export default function SubjectTeacherDashboard() {
  const { data, loading } = useFetch('/dashboard/subject-teacher');
  const navigate = useNavigate();
  const d = data || MOCK;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Subject Teacher Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">My classes — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </motion.div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Assigned Classes" value={d.assignedClasses || MOCK.assignedClasses} icon={Users} color="blue" subtitle="This term" />
          <KPICard title="Total Students" value={d.totalStudents || MOCK.totalStudents} icon={Users} color="green" subtitle="Across classes" />
          <KPICard title="Marks Entered" value={`${d.marksEntered || MOCK.marksEntered}%`} icon={BookOpen} color="amber" subtitle="This term" />
          <KPICard title="Lessons Today" value={d.lessonsToday || MOCK.lessonsToday} icon={Clock} color="purple" subtitle="Scheduled" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-700 mb-4">Class Performance</h2>
          {loading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.classPerformance || MOCK.classPerformance} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="class" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}%`, 'Average']} />
                <Bar dataKey="average" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Clock size={16} className="text-amber-500" />
            <h2 className="text-base font-semibold text-slate-700">Today's Lessons</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {(d.todayTimetable || MOCK.todayTimetable).map((lesson, i) => (
              <div key={i} className="px-6 py-3 flex items-center justify-between hover:bg-slate-50">
                <div>
                  <p className="font-medium text-slate-700 text-sm">{lesson.class} - {lesson.subject}</p>
                  <p className="text-xs text-slate-400">{lesson.room}</p>
                </div>
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-lg font-medium">{lesson.time}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Notifications */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Bell size={16} className="text-amber-500" />
          <h2 className="text-base font-semibold text-slate-700">Recent Notifications</h2>
        </div>
        <div className="divide-y divide-slate-50">
          {(d.notifications || MOCK.notifications).map((n) => (
            <div key={n.id} className="px-6 py-4 hover:bg-slate-50">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-slate-700 text-sm">{n.title}</p>
                <span className="text-xs text-slate-400 whitespace-nowrap">{n.time}</span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5">{n.message}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
