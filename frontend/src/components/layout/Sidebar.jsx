import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Users, DollarSign, Calendar, BookOpen,
  Clock, UserCheck, Package, FileText, Settings, Bell,
  LogOut, GraduationCap, Home, Shield, Award, UsersRound,
  MessagesSquare, Trophy
} from 'lucide-react';

const navItems = {
  IT_MANAGER: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: UserCheck, label: 'Staff & HR', to: '/staff' },
    { icon: DollarSign, label: 'Finance', to: '/finance' },
    { icon: Calendar, label: 'Attendance', to: '/attendance' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: Package, label: 'Inventory', to: '/inventory' },
    { icon: Trophy, label: 'Clubs', to: '/clubs' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
    { icon: Settings, label: 'Settings', to: '/settings' },
  ],
  DIRECTOR: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: UserCheck, label: 'Staff & HR', to: '/staff' },
    { icon: DollarSign, label: 'Finance', to: '/finance' },
    { icon: Calendar, label: 'Attendance', to: '/attendance' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  FINANCIAL_CONTROLLER: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: DollarSign, label: 'Finance', to: '/finance' },
    { icon: UserCheck, label: 'Staff & HR', to: '/staff' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  AUDITOR: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Shield, label: 'Finance', to: '/finance' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  HEAD_TEACHER: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: UserCheck, label: 'Staff & HR', to: '/staff' },
    { icon: Calendar, label: 'Attendance', to: '/attendance' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: Package, label: 'Inventory', to: '/inventory' },
    { icon: Trophy, label: 'Clubs', to: '/clubs' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  DEPUTY_HEAD: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: Calendar, label: 'Attendance', to: '/attendance' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  HOD: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  HEAD_OF_SECTION: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Calendar, label: 'Attendance', to: '/attendance' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  SENIOR_ACCOUNTANT: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: DollarSign, label: 'Finance', to: '/finance' },
    { icon: UserCheck, label: 'Staff & HR', to: '/staff' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  BURSAR: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: DollarSign, label: 'Finance', to: '/finance' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  DATA_MANAGER: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Users, label: 'Students', to: '/students' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  EXAM_COORDINATOR: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: FileText, label: 'Reports', to: '/reports' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  TEACHER: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: Calendar, label: 'Attendance', to: '/attendance' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: MessagesSquare, label: 'Messages', to: '/messages' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  SUBJECT_TEACHER: [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  PARENT: [
    { icon: Home, label: 'Home', to: '/dashboard' },
    { icon: DollarSign, label: 'Fees', to: '/parent/fees' },
    { icon: Calendar, label: 'Attendance', to: '/parent/attendance' },
    { icon: BookOpen, label: 'Academics', to: '/parent/academics' },
    { icon: MessagesSquare, label: 'Messages', to: '/messages' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
  STUDENT: [
    { icon: Home, label: 'Home', to: '/dashboard' },
    { icon: Clock, label: 'Timetable', to: '/timetable' },
    { icon: BookOpen, label: 'Grades', to: '/grades' },
    { icon: Trophy, label: 'Clubs', to: '/clubs' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
  ],
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = navItems[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleLabel = {
    IT_MANAGER: 'IT Manager',
    DIRECTOR: 'Director',
    FINANCIAL_CONTROLLER: 'Finance Controller',
    AUDITOR: 'Auditor',
    HEAD_TEACHER: 'Head Teacher',
    DEPUTY_HEAD: 'Deputy Head',
    HOD: 'Head of Department',
    HEAD_OF_SECTION: 'Head of Section',
    SENIOR_ACCOUNTANT: 'Sr Accountant',
    BURSAR: 'Bursar',
    DATA_MANAGER: 'Data Manager',
    EXAM_COORDINATOR: 'Exam Coordinator',
    TEACHER: 'Teacher',
    SUBJECT_TEACHER: 'Subject Teacher',
    PARENT: 'Parent',
    STUDENT: 'Student',
  };

  return (
    <motion.aside
      initial={{ x: -280 }} animate={{ x: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }}
      className="hidden md:flex flex-col w-64 bg-[#0F172A] min-h-screen fixed left-0 top-0 z-40"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center">
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-white font-bold text-lg leading-tight">EduCore360</h1>
          <p className="text-slate-400 text-xs">School Management</p>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2.5">
          <div className="w-9 h-9 rounded-full bg-amber-500 flex items-center justify-center text-white font-bold text-sm">
            {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-medium truncate">{user?.name}</p>
            <p className="text-amber-400 text-xs">{roleLabel[user?.role]}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map(({ icon: Icon, label, to }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? 'bg-amber-500 text-white'
                  : 'text-slate-400 hover:bg-white/8 hover:text-white'
              }`
            }
          >
            <Icon className="w-4.5 h-4.5 shrink-0" size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Campus info */}
      {user?.campus && (
        <div className="px-4 py-3 border-t border-white/10">
          <p className="text-xs text-slate-500">Campus</p>
          <p className="text-slate-300 text-sm font-medium">{user.campus.name}</p>
        </div>
      )}

      {/* Logout */}
      <div className="px-3 pb-4">
        <button onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 text-sm font-medium transition-all duration-150"
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </motion.aside>
  );
}
