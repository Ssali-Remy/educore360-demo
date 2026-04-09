import { motion } from 'framer-motion';
import { DollarSign, Bell, FileText, CheckCircle, Calendar, Settings, Check } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { formatDateTime } from '../../utils/format';
import api from '../../utils/api';

const TYPE_CONFIG = {
  FEE: { icon: DollarSign, bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
  ALERT: { icon: Bell, bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200' },
  REPORT: { icon: FileText, bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  APPROVAL: { icon: CheckCircle, bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  ATTENDANCE: { icon: Calendar, bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
  SYSTEM: { icon: Settings, bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200' },
};

const MOCK_NOTIFICATIONS = [
  { id: 1, type: 'FEE', title: 'Fee Payment Received', message: 'Mukasa David has paid UGX 1,200,000 for Term 1 2025.', time: new Date(Date.now() - 600000).toISOString(), read: false },
  { id: 2, type: 'ALERT', title: 'Low Attendance Alert', message: '3 students in Primary 4A have attendance below 75% this term.', time: new Date(Date.now() - 3600000).toISOString(), read: false },
  { id: 3, type: 'REPORT', title: 'Monthly Report Ready', message: 'The March 2025 financial summary report has been generated.', time: new Date(Date.now() - 7200000).toISOString(), read: false },
  { id: 4, type: 'APPROVAL', title: 'Leave Request Approved', message: "Nakato Florence's annual leave request has been approved.", time: new Date(Date.now() - 86400000).toISOString(), read: true },
  { id: 5, type: 'ATTENDANCE', title: 'Attendance Marked', message: 'Primary 5B attendance has been marked. Present: 34/36.', time: new Date(Date.now() - 90000000).toISOString(), read: true },
  { id: 6, type: 'SYSTEM', title: 'System Backup Complete', message: 'Nightly backup completed successfully at 2:00 AM.', time: new Date(Date.now() - 100000000).toISOString(), read: true },
  { id: 7, type: 'FEE', title: 'Arrears Reminder Sent', message: 'AI-generated fee reminders sent to 12 parents via WhatsApp.', time: new Date(Date.now() - 172800000).toISOString(), read: true },
  { id: 8, type: 'REPORT', title: 'Term 1 Report Cards', message: 'End of term report cards have been generated for all classes.', time: new Date(Date.now() - 259200000).toISOString(), read: true },
];

export default function NotificationsPage() {
  const { data, loading, refetch } = useFetch('/notifications');
  const notifications = data?.notifications || MOCK_NOTIFICATIONS;
  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      refetch();
    } catch { refetch(); }
  };

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Notifications</h1>
          <p className="text-slate-500 text-sm mt-1">
            {unreadCount > 0 ? <span><strong className="text-amber-600">{unreadCount} unread</strong> — {notifications.length} total</span> : `All caught up — ${notifications.length} notifications`}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead}
            className="flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white rounded-xl text-sm font-medium hover:bg-slate-700 transition-colors">
            <Check size={14} /> Mark All as Read
          </button>
        )}
      </motion.div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-20 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n, i) => {
            const conf = TYPE_CONFIG[n.type] || TYPE_CONFIG.SYSTEM;
            const Icon = conf.icon;
            return (
              <motion.div key={n.id}
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                className={`bg-white rounded-2xl border p-4 shadow-sm flex items-start gap-4 ${!n.read ? 'border-l-4 border-l-amber-400 border-t border-r border-b border-slate-100' : 'border-slate-100'}`}>
                <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center border ${conf.bg} ${conf.border}`}>
                  <Icon size={18} className={conf.text} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`font-semibold text-sm ${!n.read ? 'text-slate-900' : 'text-slate-600'}`}>{n.title}</p>
                    <span className="text-xs text-slate-400 whitespace-nowrap flex-shrink-0">{formatDateTime(n.time || n.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${conf.bg} ${conf.text}`}>{n.type}</span>
                    {!n.read && <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-semibold">New</span>}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
