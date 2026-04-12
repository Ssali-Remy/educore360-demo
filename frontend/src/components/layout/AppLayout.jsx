import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import TopBar from './TopBar';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/students': 'Students',
  '/finance': 'Finance',
  '/finance/ledger': 'Fee Ledger',
  '/finance/payment': 'Record Payment',
  '/finance/arrears': 'Arrears Manager',
  '/attendance': 'Attendance',
  '/grades': 'Grades & Report Cards',
  '/timetable': 'Timetable',
  '/staff': 'Staff & HR',
  '/inventory': 'Inventory',
  '/reports': 'Reports',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
  '/messages': 'Messages',
  '/clubs': 'Clubs & Activities',
  '/admissions': 'Admissions',
  '/staff-attendance': 'Staff Attendance',
  '/parent/fees': 'Fee Balance',
  '/parent/attendance': 'My Attendance',
  '/parent/academics': 'Academic Results',
};

export default function AppLayout() {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || 'EduCore360';

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar />
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        <TopBar title={title} />
        <main className="flex-1 p-4 md:p-6 pb-20 md:pb-6">
          <Outlet />
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
