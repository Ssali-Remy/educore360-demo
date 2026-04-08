import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, DollarSign, Calendar, BookOpen, Bell, Home, Clock, Settings, Users } from 'lucide-react';

const mobileNav = {
  IT_MANAGER: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: DollarSign, label: 'Finance', to: '/finance' },
    { icon: Bell, label: 'Alerts', to: '/notifications' },
    { icon: Settings, label: 'Settings', to: '/settings' },
  ],
  DIRECTOR: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: DollarSign, label: 'Finance', to: '/finance' },
    { icon: Calendar, label: 'Attend.', to: '/attendance' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Bell, label: 'Alerts', to: '/notifications' },
  ],
  BURSAR: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: DollarSign, label: 'Finance', to: '/finance' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: Bell, label: 'Alerts', to: '/notifications' },
  ],
  TEACHER: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Calendar, label: 'Attend.', to: '/attendance' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: Bell, label: 'Alerts', to: '/notifications' },
  ],
  PARENT: [
    { icon: Home, label: 'Home', to: '/dashboard' },
    { icon: DollarSign, label: 'Fees', to: '/parent/fees' },
    { icon: Calendar, label: 'Attend.', to: '/parent/attendance' },
    { icon: BookOpen, label: 'Grades', to: '/parent/academics' },
    { icon: Bell, label: 'Alerts', to: '/notifications' },
  ],
  STUDENT: [
    { icon: Home, label: 'Home', to: '/dashboard' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Bell, label: 'Alerts', to: '/notifications' },
  ],
};

export default function MobileNav() {
  const { user } = useAuth();
  const items = (mobileNav[user?.role] || []).slice(0, 5);

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0F172A] border-t border-white/10 flex">
      {items.map(({ icon: Icon, label, to }) => (
        <NavLink key={to} to={to} className={({ isActive }) =>
          `flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-xs transition-colors ${
            isActive ? 'text-amber-400' : 'text-slate-500'
          }`
        }>
          <Icon size={20} />
          <span className="text-[10px]">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
