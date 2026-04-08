import { useAuth } from '../../context/AuthContext';
import ITManagerDashboard from './ITManagerDashboard';
import DirectorDashboard from './DirectorDashboard';
import BursarDashboard from './BursarDashboard';
import TeacherDashboard from './TeacherDashboard';
import ParentDashboard from './ParentDashboard';
import StudentDashboard from './StudentDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  const dashboards = {
    IT_MANAGER: ITManagerDashboard,
    DIRECTOR: DirectorDashboard,
    BURSAR: BursarDashboard,
    TEACHER: TeacherDashboard,
    PARENT: ParentDashboard,
    STUDENT: StudentDashboard,
  };
  const Component = dashboards[user?.role] || ITManagerDashboard;
  return <Component />;
}
