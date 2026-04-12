import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, User, Phone, MapPin, BookOpen, Calendar, DollarSign, Download, Plus, Check, XCircle, FileText, ChevronRight } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX, formatDate, gradeColor, getInitials } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

const TABS = ['Student List', 'Admissions', 'Documents'];

const STATUS_COLORS = {
  PAID: 'bg-emerald-100 text-emerald-700',
  PARTIAL: 'bg-amber-100 text-amber-700',
  OVERDUE: 'bg-red-100 text-red-700',
  PENDING: 'bg-slate-100 text-slate-600',
};

const ADMISSION_STATUS = {
  PENDING: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-red-100 text-red-700',
};

const MOCK_STUDENTS = [
  { id: 1, name: 'Mukasa David', admNo: 'KJA/2021/001', class: 'P.4A', campus: 'Kampala Main', gender: 'M', dob: '2014-03-12', parent: 'Mukasa John', phone: '+256 700 111 222', address: 'Ntinda, Kampala', status: 'ACTIVE', feeStatus: 'PAID' },
  { id: 2, name: 'Nakato Sarah', admNo: 'KJA/2021/002', class: 'P.5B', campus: 'Kampala Main', gender: 'F', dob: '2013-07-25', parent: 'Nakato Christine', phone: '+256 702 333 444', address: 'Bukoto, Kampala', status: 'ACTIVE', feeStatus: 'PARTIAL' },
  { id: 3, name: 'Ssemakula Brian', admNo: 'KJA/2021/003', class: 'P.4A', campus: 'Kampala Main', gender: 'M', dob: '2014-01-08', parent: 'Ssemakula James', phone: '+256 703 555 666', address: 'Kira, Kampala', status: 'ACTIVE', feeStatus: 'OVERDUE' },
  { id: 4, name: 'Auma Peace', admNo: 'KJA/2021/004', class: 'P.6A', campus: 'Entebbe Branch', gender: 'F', dob: '2012-11-15', parent: 'Auma Rose', phone: '+256 704 777 888', address: 'Entebbe Town', status: 'ACTIVE', feeStatus: 'PAID' },
  { id: 5, name: 'Okello James', admNo: 'KJA/2021/005', class: 'P.2B', campus: 'Jinja Campus', gender: 'M', dob: '2016-05-20', parent: 'Okello Peter', phone: '+256 705 999 000', address: 'Jinja Town', status: 'ACTIVE', feeStatus: 'PENDING' },
  { id: 6, name: 'Namukasa Ritah', admNo: 'KJA/2021/006', class: 'P.7A', campus: 'Kampala Main', gender: 'F', dob: '2011-09-03', parent: 'Namukasa Grace', phone: '+256 706 111 333', address: 'Kawempe, Kampala', status: 'ACTIVE', feeStatus: 'PARTIAL' },
  { id: 7, name: 'Mwesigwa Joel', admNo: 'KJA/2021/007', class: 'P.3A', campus: 'Entebbe Branch', gender: 'M', dob: '2015-02-14', parent: 'Mwesigwa Robert', phone: '+256 707 222 444', address: 'Katabi, Entebbe', status: 'ACTIVE', feeStatus: 'PAID' },
  { id: 8, name: 'Adong Grace', admNo: 'KJA/2021/008', class: 'P.5A', campus: 'Kampala Main', gender: 'F', dob: '2013-12-28', parent: 'Adong Mary', phone: '+256 708 333 555', address: 'Kololo, Kampala', status: 'ACTIVE', feeStatus: 'PAID' },
  { id: 9, name: 'Lubega Sam', admNo: 'KJA/2021/009', class: 'P.4A', campus: 'Kampala Main', gender: 'M', dob: '2014-06-11', parent: 'Lubega Henry', phone: '+256 709 444 666', address: 'Najjera, Kampala', status: 'ACTIVE', feeStatus: 'OVERDUE' },
  { id: 10, name: 'Achola Brenda', admNo: 'KJA/2021/010', class: 'P.6B', campus: 'Jinja Campus', gender: 'F', dob: '2012-04-19', parent: 'Achola Margaret', phone: '+256 710 555 777', address: 'Walukuba, Jinja', status: 'ACTIVE', feeStatus: 'PARTIAL' },
];

const MOCK_DETAIL = {
  fee: { total: 1200000, paid: 800000, balance: 400000, status: 'PARTIAL' },
  attendance: 91,
  grades: [
    { subject: 'Mathematics', grade: 'D1' },
    { subject: 'English', grade: 'C4' },
    { subject: 'Science', grade: 'D2' },
    { subject: 'SST', grade: 'C3' },
  ],
};

const MOCK_APPLICATIONS = [
  { id: 101, name: 'Kato Emmanuel', class: 'P.1A', campus: 'Kampala Main', parentName: 'Kato Moses', parentPhone: '+256 770 123 456', appliedDate: '2026-03-15', status: 'PENDING' },
  { id: 102, name: 'Nambooze Joy', class: 'P.3A', campus: 'Entebbe Branch', parentName: 'Nambooze Sarah', parentPhone: '+256 771 234 567', appliedDate: '2026-03-12', status: 'PENDING' },
  { id: 103, name: 'Ouma Daniel', class: 'P.5B', campus: 'Jinja Campus', parentName: 'Ouma Patrick', parentPhone: '+256 772 345 678', appliedDate: '2026-03-10', status: 'APPROVED' },
  { id: 104, name: 'Babirye Faith', class: 'P.2A', campus: 'Kampala Main', parentName: 'Babirye Agnes', parentPhone: '+256 773 456 789', appliedDate: '2026-03-08', status: 'REJECTED' },
];

const MOCK_DOCUMENTS = [
  { id: 1, studentName: 'Mukasa David', docType: 'Birth Certificate', uploadDate: '2021-02-10', status: 'Verified' },
  { id: 2, studentName: 'Nakato Sarah', docType: 'Previous Report Card', uploadDate: '2021-03-05', status: 'Verified' },
  { id: 3, studentName: 'Ssemakula Brian', docType: 'Medical Record', uploadDate: '2021-01-20', status: 'Pending' },
  { id: 4, studentName: 'Auma Peace', docType: 'Birth Certificate', uploadDate: '2020-12-15', status: 'Verified' },
  { id: 5, studentName: 'Okello James', docType: 'Immunization Card', uploadDate: '2022-01-08', status: 'Pending' },
];

const PAGE_SIZE = 8;

// ---------- STUDENT LIST TAB ----------
function StudentListTab() {
  const { data, loading } = useFetch('/students');
  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState('Personal');

  const rawStudents = data?.students || MOCK_STUDENTS;
  const students = rawStudents.map(s => ({
    ...s,
    admNo: s.admNo || s.admissionNo || '',
    campus: typeof s.campus === 'object' ? s.campus?.name : s.campus || '',
    feeStatus: s.feeStatus || 'PENDING',
  }));
  const campuses = [...new Set(students.map(s => s.campus).filter(Boolean))];
  const classes = [...new Set(students.map(s => s.class).filter(Boolean))].sort();

  const filtered = students.filter(s => {
    const ms = s.name.toLowerCase().includes(search.toLowerCase()) || (s.admNo || '').toLowerCase().includes(search.toLowerCase());
    const mc = !campusFilter || s.campus === campusFilter;
    const mcl = !classFilter || s.class === classFilter;
    const mfs = !statusFilter || s.feeStatus === statusFilter;
    return ms && mc && mcl && mfs;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openDetail = async (student) => {
    setSelectedStudent(student);
    setDetailTab('Personal');
    setDetailLoading(true);
    try {
      const res = await api.get(`/students/${student.id}/detail`);
      setDetail(res.data || MOCK_DETAIL);
    } catch {
      setDetail(MOCK_DETAIL);
    } finally { setDetailLoading(false); }
  };

  const exportCSV = () => {
    const headers = ['Name', 'Adm No', 'Class', 'Campus', 'Gender', 'Fee Status'];
    const rows = filtered.map(s => [s.name, s.admNo, s.class, s.campus, s.gender, s.feeStatus]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'students_export.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search by name or admission number..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300" value={campusFilter}
          onChange={e => { setCampusFilter(e.target.value); setPage(1); }}>
          <option value="">All Campuses</option>
          {campuses.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300" value={classFilter}
          onChange={e => { setClassFilter(e.target.value); setPage(1); }}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300" value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Fee Status</option>
          {['PAID', 'PARTIAL', 'OVERDUE', 'PENDING'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={exportCSV}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={8} cols={7} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Student', 'Adm No.', 'Class', 'Campus', 'Fee Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {paged.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400">No students found</td></tr>
                ) : paged.map((s) => (
                  <tr key={s.id} className="hover:bg-amber-50/50 cursor-pointer transition-colors" onClick={() => openDetail(s)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {getInitials(s.name)}
                        </div>
                        <div>
                          <p className="font-medium text-slate-700">{s.name}</p>
                          <p className="text-xs text-slate-400">{s.parent}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{s.admNo}</td>
                    <td className="px-4 py-3 text-slate-600">{s.class}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{s.campus}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 text-xs rounded-full font-semibold ${STATUS_COLORS[s.feeStatus] || STATUS_COLORS.PENDING}`}>
                        {s.feeStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={(e) => { e.stopPropagation(); openDetail(s); }}
                        className="text-xs text-amber-600 font-medium hover:underline flex items-center gap-1">
                        View <ChevronRight size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-400">Showing {((page-1)*PAGE_SIZE)+1}-{Math.min(page*PAGE_SIZE, filtered.length)} of {filtered.length}</p>
            <div className="flex gap-1">
              <button disabled={page === 1} onClick={() => setPage(p => p-1)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">Prev</button>
              {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                const pageNum = totalPages <= 5 ? i + 1 : Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                return (
                  <button key={pageNum} onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 text-xs rounded-lg ${page === pageNum ? 'bg-[#0F172A] text-white' : 'border border-slate-200 hover:bg-slate-50'}`}>
                    {pageNum}
                  </button>
                );
              })}
              <button disabled={page === totalPages} onClick={() => setPage(p => p+1)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Student Detail Modal */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setSelectedStudent(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-2xl my-4" onClick={e => e.stopPropagation()}>
              {/* Header */}
              <div className="bg-[#0F172A] rounded-t-2xl p-6 text-white flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-amber-500 text-white flex items-center justify-center text-2xl font-bold flex-shrink-0">
                  {getInitials(selectedStudent.name)}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg">{selectedStudent.name}</h3>
                  <p className="text-slate-300 text-sm">{selectedStudent.class} - {selectedStudent.admNo}</p>
                </div>
                <button onClick={() => setSelectedStudent(null)} className="p-1 hover:bg-white/10 rounded-lg"><X size={16} /></button>
              </div>

              {/* Detail Tabs */}
              <div className="flex gap-1 px-4 pt-4 bg-slate-50">
                {['Personal', 'Academic', 'Fees', 'Attendance'].map(t => (
                  <button key={t} onClick={() => setDetailTab(t)}
                    className={`px-4 py-2 rounded-t-lg text-xs font-medium transition-all ${detailTab === t ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                    {t}
                  </button>
                ))}
              </div>

              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                {detailTab === 'Personal' && (
                  <div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      {[
                        { icon: User, label: 'Gender', value: selectedStudent.gender === 'M' ? 'Male' : 'Female' },
                        { icon: Calendar, label: 'Date of Birth', value: formatDate(selectedStudent.dob) },
                        { icon: User, label: 'Parent/Guardian', value: selectedStudent.parent },
                        { icon: Phone, label: 'Contact', value: selectedStudent.phone },
                        { icon: MapPin, label: 'Address', value: selectedStudent.address },
                        { icon: BookOpen, label: 'Campus', value: selectedStudent.campus },
                      ].map(({ icon: Icon, label, value }) => (
                        <div key={label} className="flex items-start gap-2 p-2.5 bg-slate-50 rounded-xl">
                          <Icon size={13} className="text-slate-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs text-slate-400">{label}</p>
                            <p className="font-medium text-slate-700 text-xs">{value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {detailTab === 'Academic' && (
                  detailLoading ? (
                    <div className="space-y-3 animate-pulse">
                      {[...Array(4)].map((_, i) => <div key={i} className="h-12 bg-slate-200 rounded-xl" />)}
                    </div>
                  ) : detail?.grades ? (
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recent Grades</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {detail.grades.map((g, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                            <span className="text-xs font-medium text-slate-600">{g.subject}</span>
                            <span className={`font-bold text-sm ${gradeColor(g.grade)}`}>{g.grade}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : <p className="text-slate-400 text-sm text-center py-8">No academic records available</p>
                )}

                {detailTab === 'Fees' && (
                  detailLoading ? (
                    <div className="space-y-3 animate-pulse">
                      <div className="h-20 bg-slate-200 rounded-xl" />
                    </div>
                  ) : detail?.fee ? (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Fee Record</h4>
                      <div className="p-4 bg-slate-50 rounded-xl flex items-center justify-between gap-4">
                        <div className="grid grid-cols-3 gap-3 flex-1 text-sm">
                          <div className="text-center">
                            <p className="text-xs text-slate-400">Total</p>
                            <p className="font-semibold text-slate-700">{formatUGX(detail.fee.total)}</p>
                          </div>
                          <div className="text-center border-x border-slate-200">
                            <p className="text-xs text-slate-400">Paid</p>
                            <p className="font-semibold text-emerald-600">{formatUGX(detail.fee.paid)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xs text-slate-400">Balance</p>
                            <p className="font-semibold text-red-600">{formatUGX(detail.fee.balance)}</p>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${STATUS_COLORS[detail.fee.status]}`}>{detail.fee.status}</span>
                      </div>
                    </div>
                  ) : <p className="text-slate-400 text-sm text-center py-8">No fee records available</p>
                )}

                {detailTab === 'Attendance' && (
                  detailLoading ? (
                    <div className="space-y-3 animate-pulse">
                      <div className="h-16 bg-slate-200 rounded-xl" />
                    </div>
                  ) : detail?.attendance !== undefined ? (
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Attendance This Term</h4>
                      <div className="p-4 bg-slate-50 rounded-xl flex items-center gap-4">
                        <div className="relative w-14 h-14 flex-shrink-0">
                          <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
                            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#F1F5F9" strokeWidth="3.5" />
                            <circle cx="18" cy="18" r="15.9" fill="none" stroke={detail.attendance >= 75 ? '#10B981' : '#EF4444'} strokeWidth="3.5"
                              strokeDasharray={`${detail.attendance} ${100 - detail.attendance}`} strokeLinecap="round" />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-sm font-bold text-slate-700">{detail.attendance}%</span>
                          </div>
                        </div>
                        <div>
                          <p className={`text-sm font-medium ${detail.attendance >= 90 ? 'text-emerald-600' : detail.attendance >= 75 ? 'text-amber-600' : 'text-red-600'}`}>
                            {detail.attendance >= 90 ? 'Excellent attendance' : detail.attendance >= 75 ? 'Good attendance' : 'Below minimum (75%)'}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">{detail.attendance}% of school days attended</p>
                        </div>
                      </div>
                    </div>
                  ) : <p className="text-slate-400 text-sm text-center py-8">No attendance records available</p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------- ADMISSIONS TAB ----------
function AdmissionsTab() {
  const { user } = useAuth();
  const { data, loading } = useFetch('/students/applications');
  const [showForm, setShowForm] = useState(false);
  const [formStep, setFormStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', dob: '', gender: 'M', class: '',
    campus: 'Kampala Main', parentName: '', parentPhone: '', parentEmail: '',
    address: '', medicalNotes: '', allergies: '', previousSchool: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const rawApps = data?.applications || MOCK_APPLICATIONS;
  const applications = rawApps.map(a => ({
    ...a,
    status: a.status || 'PENDING',
  }));

  const canApprove = ['HEAD_TEACHER', 'IT_MANAGER', 'DIRECTOR'].includes(user?.role);

  const updateForm = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/students/applications', formData);
    } catch { /* fallback */ }
    setSubmitting(false);
    setShowForm(false);
    setFormStep(1);
    setFormData({ firstName: '', lastName: '', dob: '', gender: 'M', class: '', campus: 'Kampala Main', parentName: '', parentPhone: '', parentEmail: '', address: '', medicalNotes: '', allergies: '', previousSchool: '' });
  };

  const handleAction = async (appId, action) => {
    setActionLoading(appId);
    try {
      await api.patch(`/students/applications/${appId}`, { status: action });
    } catch { /* fallback */ }
    setActionLoading(null);
  };

  const inputClass = "w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300";
  const labelClass = "text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{applications.length} applications total</p>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#F59E0B] text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors">
          <Plus size={14} /> New Application
        </button>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={4} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Applicant', 'Class', 'Campus', 'Parent', 'Applied', 'Status', ...(canApprove ? ['Actions'] : [])].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {applications.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">No applications found</td></tr>
                ) : applications.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{a.name}</td>
                    <td className="px-4 py-3 text-slate-500">{a.class}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{a.campus}</td>
                    <td className="px-4 py-3">
                      <p className="text-slate-600 text-xs">{a.parentName}</p>
                      <p className="text-slate-400 text-xs">{a.parentPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(a.appliedDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${ADMISSION_STATUS[a.status]}`}>{a.status}</span>
                    </td>
                    {canApprove && (
                      <td className="px-4 py-3">
                        {a.status === 'PENDING' && (
                          <div className="flex gap-1.5">
                            <button onClick={() => handleAction(a.id, 'APPROVED')} disabled={actionLoading === a.id}
                              className="flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200">
                              <Check size={11} /> Approve
                            </button>
                            <button onClick={() => handleAction(a.id, 'REJECTED')} disabled={actionLoading === a.id}
                              className="flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200">
                              <XCircle size={11} /> Reject
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Application Form Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setShowForm(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-2xl my-4" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-800">New Admission Application</h3>
                  <button onClick={() => setShowForm(false)} className="p-1 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
                </div>
                {/* Step Indicator */}
                <div className="flex gap-2 mt-4">
                  {['Personal', 'Parent Info', 'Medical', 'Documents'].map((step, i) => (
                    <div key={step} className={`flex-1 text-center py-1.5 rounded-lg text-xs font-medium ${formStep === i + 1 ? 'bg-[#F59E0B] text-white' : formStep > i + 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                      {step}
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmitApplication} className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                {formStep === 1 && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>First Name</label>
                        <input required className={inputClass} value={formData.firstName} onChange={e => updateForm('firstName', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelClass}>Last Name</label>
                        <input required className={inputClass} value={formData.lastName} onChange={e => updateForm('lastName', e.target.value)} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>Date of Birth</label>
                        <input type="date" required className={inputClass} value={formData.dob} onChange={e => updateForm('dob', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelClass}>Gender</label>
                        <select className={inputClass} value={formData.gender} onChange={e => updateForm('gender', e.target.value)}>
                          <option value="M">Male</option>
                          <option value="F">Female</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>Class Applied For</label>
                        <select required className={inputClass} value={formData.class} onChange={e => updateForm('class', e.target.value)}>
                          <option value="">Select class</option>
                          {['P.1A','P.1B','P.2A','P.2B','P.3A','P.3B','P.4A','P.4B','P.5A','P.5B','P.6A','P.6B','P.7A'].map(c => <option key={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Campus</label>
                        <select className={inputClass} value={formData.campus} onChange={e => updateForm('campus', e.target.value)}>
                          {['Kampala Main', 'Entebbe Branch', 'Jinja Campus'].map(c => <option key={c}>{c}</option>)}
                        </select>
                      </div>
                    </div>
                  </>
                )}
                {formStep === 2 && (
                  <>
                    <div>
                      <label className={labelClass}>Parent / Guardian Name</label>
                      <input required className={inputClass} value={formData.parentName} onChange={e => updateForm('parentName', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>Phone Number</label>
                        <input required className={inputClass} placeholder="+256 7XX XXX XXX" value={formData.parentPhone} onChange={e => updateForm('parentPhone', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelClass}>Email (optional)</label>
                        <input type="email" className={inputClass} value={formData.parentEmail} onChange={e => updateForm('parentEmail', e.target.value)} />
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Home Address</label>
                      <textarea className={`${inputClass} resize-none`} rows={2} value={formData.address} onChange={e => updateForm('address', e.target.value)} />
                    </div>
                  </>
                )}
                {formStep === 3 && (
                  <>
                    <div>
                      <label className={labelClass}>Medical Notes</label>
                      <textarea className={`${inputClass} resize-none`} rows={3} placeholder="Any medical conditions or special needs..." value={formData.medicalNotes} onChange={e => updateForm('medicalNotes', e.target.value)} />
                    </div>
                    <div>
                      <label className={labelClass}>Allergies</label>
                      <input className={inputClass} placeholder="List any known allergies..." value={formData.allergies} onChange={e => updateForm('allergies', e.target.value)} />
                    </div>
                  </>
                )}
                {formStep === 4 && (
                  <>
                    <div>
                      <label className={labelClass}>Previous School</label>
                      <input className={inputClass} placeholder="Name of previous school (if any)" value={formData.previousSchool} onChange={e => updateForm('previousSchool', e.target.value)} />
                    </div>
                    <div className="p-6 border-2 border-dashed border-slate-200 rounded-xl text-center">
                      <FileText size={24} className="mx-auto text-slate-300 mb-2" />
                      <p className="text-sm text-slate-500">Upload supporting documents</p>
                      <p className="text-xs text-slate-400 mt-1">Birth certificate, previous report cards, etc.</p>
                      <input type="file" multiple className="mt-3 text-sm text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200" />
                    </div>
                  </>
                )}

                <div className="flex gap-2 pt-2">
                  {formStep > 1 && (
                    <button type="button" onClick={() => setFormStep(s => s - 1)}
                      className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-sm hover:bg-slate-50">
                      Back
                    </button>
                  )}
                  {formStep < 4 ? (
                    <button type="button" onClick={() => setFormStep(s => s + 1)}
                      className="flex-1 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700">
                      Next
                    </button>
                  ) : (
                    <button type="submit" disabled={submitting}
                      className="flex-1 py-2.5 bg-[#F59E0B] text-white rounded-xl font-medium text-sm hover:bg-amber-600 disabled:opacity-50">
                      {submitting ? 'Submitting...' : 'Submit Application'}
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------- DOCUMENTS TAB ----------
function DocumentsTab() {
  const { data, loading } = useFetch('/students/documents');
  const documents = data?.documents || MOCK_DOCUMENTS;

  const DOC_STATUS = { Verified: 'bg-emerald-100 text-emerald-700', Pending: 'bg-amber-100 text-amber-700' };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={5} cols={5} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Student', 'Document Type', 'Upload Date', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {documents.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-12 text-center text-slate-400">No documents found</td></tr>
                ) : documents.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{d.studentName}</td>
                    <td className="px-4 py-3 text-slate-600 flex items-center gap-2">
                      <FileText size={14} className="text-slate-400" /> {d.docType}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(d.uploadDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${DOC_STATUS[d.status] || 'bg-slate-100 text-slate-600'}`}>{d.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- MAIN PAGE ----------
export default function StudentsPage() {
  const [activeTab, setActiveTab] = useState('Student List');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Students Directory</h1>
          <p className="text-slate-500 text-sm mt-1">Manage student records, admissions, and documents</p>
        </div>
      </motion.div>

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 'Student List' && <StudentListTab />}
          {activeTab === 'Admissions' && <AdmissionsTab />}
          {activeTab === 'Documents' && <DocumentsTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
