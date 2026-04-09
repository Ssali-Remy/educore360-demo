import { motion } from 'framer-motion';
import { useFetch } from '../../hooks/useFetch';
import { CardSkeleton } from '../../components/shared/LoadingSkeleton';
import { gradeColor } from '../../utils/format';
import { Clock, BookOpen, Bell } from 'lucide-react';

const MOCK = {
  studentName: 'Ssemakula Brian',
  class: 'Primary 4A',
  todayTimetable: [
    { time: '8:00 AM', subject: 'Mathematics', teacher: 'Mr. Mukasa' },
    { time: '8:40 AM', subject: 'English Language', teacher: 'Mrs. Nakato' },
    { time: '9:20 AM', subject: 'Science', teacher: 'Mr. Okello' },
    { time: '10:20 AM', subject: 'Social Studies', teacher: 'Mrs. Auma' },
    { time: '11:00 AM', subject: 'Religious Education', teacher: 'Deacon Ssemanda' },
  ],
  recentGrades: [
    { subject: 'Mathematics', grade: 'D1', score: 92 },
    { subject: 'English', grade: 'C4', score: 72 },
    { subject: 'Science', grade: 'C3', score: 76 },
    { subject: 'Social Studies', grade: 'D2', score: 88 },
  ],
  announcements: [
    { id: 1, title: 'End of Term Exams', message: 'Exams start 22nd April. Study hard!', date: '2025-04-10' },
    { id: 2, title: 'Library Reminder', message: 'Return all borrowed books by Friday.', date: '2025-04-08' },
  ],
};

const subjectColors = {
  'Mathematics': 'bg-blue-50 border-blue-200 text-blue-700',
  'English Language': 'bg-green-50 border-green-200 text-green-700',
  'Science': 'bg-purple-50 border-purple-200 text-purple-700',
  'Social Studies': 'bg-amber-50 border-amber-200 text-amber-700',
  'Religious Education': 'bg-orange-50 border-orange-200 text-orange-700',
  'Physical Education': 'bg-pink-50 border-pink-200 text-pink-700',
};

export default function StudentDashboard() {
  const { data, loading } = useFetch('/dashboard/student');
  const d = data || MOCK;

  const now = new Date();
  const currentHour = now.getHours();

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="bg-[#0F172A] rounded-2xl p-6 text-white">
        <p className="text-slate-400 text-sm">Good {currentHour < 12 ? 'morning' : currentHour < 17 ? 'afternoon' : 'evening'},</p>
        <h1 className="text-2xl font-bold mt-1">{d.studentName || d.student?.name || 'Brian'} 👋</h1>
        <p className="text-slate-400 text-sm mt-1">{d.class || d.student?.class || 'Primary 4A'}</p>
      </motion.div>

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}</div>
      ) : (
        <>
          {/* Today's Timetable */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Clock size={16} className="text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Today's Classes</h2>
            </div>
            <div className="p-4 space-y-2">
              {(d.todayTimetable || MOCK.todayTimetable).map((lesson, i) => {
                const colorClass = subjectColors[lesson.subject] || 'bg-slate-50 border-slate-200 text-slate-700';
                return (
                  <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border ${colorClass}`}>
                    <div className="text-xs font-bold w-16 flex-shrink-0">{lesson.time}</div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{lesson.subject}</p>
                      <p className="text-xs opacity-70">{lesson.teacher}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Recent Grades */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen size={16} className="text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Recent Grades</h2>
            </div>
            <div className="space-y-2">
              {(d.recentGrades || d.recentMarks || MOCK.recentGrades).map((g, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-slate-700">{g.subject}</p>
                    <p className="text-xs text-slate-400">Score: {g.score}/100</p>
                  </div>
                  <span className={`text-lg font-bold ${gradeColor(g.grade)}`}>{g.grade}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Announcements */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Bell size={16} className="text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Announcements</h2>
            </div>
            <div className="divide-y divide-slate-50">
              {(d.announcements || MOCK.announcements).map((a) => (
                <div key={a.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-slate-700 text-sm">{a.title}</p>
                    <span className="text-xs text-slate-400 whitespace-nowrap">{a.date}</span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">{a.message}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
