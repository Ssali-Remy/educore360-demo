import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ClipboardCheck, Clock, Bell, AlertCircle, CheckCircle2, XCircle, Timer } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { CardSkeleton } from '../../components/shared/LoadingSkeleton';

const MOCK = {
  className: 'Primary 4A',
  attendance: { present: 32, absent: 3, notMarked: 0 },
  todayTimetable: [
    { time: '8:00 - 8:40', subject: 'Mathematics', room: 'Room 12' },
    { time: '8:40 - 9:20', subject: 'English Language', room: 'Room 12' },
    { time: '9:20 - 10:00', subject: 'Science', room: 'Lab 2' },
    { time: '10:20 - 11:00', subject: 'Social Studies', room: 'Room 12' },
    { time: '11:00 - 11:40', subject: 'Religious Education', room: 'Room 12' },
    { time: '11:40 - 12:20', subject: 'Physical Education', room: 'Grounds' },
  ],
  notifications: [
    { id: 1, title: 'Staff Meeting', message: 'Tomorrow at 3:00 PM in the conference room.', time: '2 hours ago' },
    { id: 2, title: 'Marks Submission Reminder', message: 'Submit Term 1 marks by 15th April.', time: '1 day ago' },
    { id: 3, title: 'New Student', message: 'Nakato Aisha has been added to your class.', time: '2 days ago' },
  ],
};

export default function TeacherDashboard() {
  const { data, loading } = useFetch('/dashboard/teacher');
  const navigate = useNavigate();

  const d = data || MOCK;
  const att = d.attendance || MOCK.attendance;
  const total = att.present + att.absent + (att.notMarked || 0);

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Teacher Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Class: {d.className || 'Primary 4A'} — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </motion.div>

      {/* Attendance Summary + Mark Button */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(2)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Today's Attendance — {d.className || 'Primary 4A'}</h2>
            <div className="flex gap-4">
              <div className="flex-1 text-center p-3 bg-emerald-50 rounded-xl">
                <CheckCircle2 size={24} className="text-emerald-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-emerald-700">{att.present}</p>
                <p className="text-xs text-slate-500">Present</p>
              </div>
              <div className="flex-1 text-center p-3 bg-red-50 rounded-xl">
                <XCircle size={24} className="text-red-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-red-700">{att.absent}</p>
                <p className="text-xs text-slate-500">Absent</p>
              </div>
              <div className="flex-1 text-center p-3 bg-slate-50 rounded-xl">
                <Timer size={24} className="text-slate-400 mx-auto mb-1" />
                <p className="text-2xl font-bold text-slate-600">{att.notMarked || 0}</p>
                <p className="text-xs text-slate-500">Not Marked</p>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Attendance Rate</span>
                <span className="font-semibold">{total > 0 ? Math.round((att.present / total) * 100) : 0}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full transition-all"
                  style={{ width: `${total > 0 ? Math.round((att.present / total) * 100) : 0}%` }} />
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Quick Actions</h2>
            </div>
            <button onClick={() => navigate('/attendance')}
              className="w-full flex items-center justify-center gap-2 py-4 bg-[#0F172A] text-white rounded-xl font-semibold text-base hover:bg-slate-700 transition-colors shadow">
              <ClipboardCheck size={20} /> Mark Attendance Now
            </button>
            {/* Deadline Reminder */}
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
              <AlertCircle size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-amber-700">Upcoming Deadline</p>
                <p className="text-sm text-slate-700">Marks submission: <span className="font-bold">15th April 2025</span></p>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Timetable + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Timetable */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Clock size={16} className="text-amber-500" />
            <h2 className="text-base font-semibold text-slate-700">Today's Timetable</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {(d.todayTimetable || MOCK.todayTimetable).map((lesson, i) => (
              <div key={i} className="px-6 py-3 flex items-center justify-between hover:bg-slate-50">
                <div>
                  <p className="font-medium text-slate-700 text-sm">{lesson.subject}</p>
                  <p className="text-xs text-slate-400">{lesson.room}</p>
                </div>
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-lg font-medium">{lesson.time}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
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
    </div>
  );
}
