import { useAuth } from '../../context/AuthContext';
import ITManagerDashboard from './ITManagerDashboard';
import DirectorDashboard from './DirectorDashboard';
import BursarDashboard from './BursarDashboard';
import TeacherDashboard from './TeacherDashboard';
import ParentDashboard from './ParentDashboard';
import StudentDashboard from './StudentDashboard';
import FCDashboard from './FCDashboard';
import AuditorDashboard from './AuditorDashboard';
import HeadTeacherDashboard from './HeadTeacherDashboard';
import DeputyHeadDashboard from './DeputyHeadDashboard';
import HODDashboard from './HODDashboard';
import HOSDashboard from './HOSDashboard';
import SrAccountantDashboard from './SrAccountantDashboard';
import DataManagerDashboard from './DataManagerDashboard';
import ExamCoordDashboard from './ExamCoordDashboard';
import SubjectTeacherDashboard from './SubjectTeacherDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  const dashboards = {
    IT_MANAGER: ITManagerDashboard,
    DIRECTOR: DirectorDashboard,
    FINANCIAL_CONTROLLER: FCDashboard,
    AUDITOR: AuditorDashboard,
    HEAD_TEACHER: HeadTeacherDashboard,
    DEPUTY_HEAD: DeputyHeadDashboard,
    HOD: HODDashboard,
    HEAD_OF_SECTION: HOSDashboard,
    SENIOR_ACCOUNTANT: SrAccountantDashboard,
    BURSAR: BursarDashboard,
    DATA_MANAGER: DataManagerDashboard,
    EXAM_COORDINATOR: ExamCoordDashboard,
    TEACHER: TeacherDashboard,
    SUBJECT_TEACHER: SubjectTeacherDashboard,
    PARENT: ParentDashboard,
    STUDENT: StudentDashboard,
  };
  const Component = dashboards[user?.role] || ITManagerDashboard;
  return <Component />;
}
