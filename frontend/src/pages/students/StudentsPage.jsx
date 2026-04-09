import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, User, Phone, MapPin, BookOpen, Calendar, DollarSign } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX, formatDate, gradeColor, feeStatusBadge, getInitials } from '../../utils/format';
import api from '../../utils/api';

const MOCK_STUDENTS = [
  { id: 1, name: 'Mukasa David', admNo: 'KJA/2021/001', class: 'P.4A', campus: 'Kampala Main', gender: 'M', dob: '2014-03-12', parent: 'Mukasa John', phone: '+256 700 111 222', address: 'Ntinda, Kampala', status: 'ACTIVE' },
  { id: 2, name: 'Nakato Sarah', admNo: 'KJA/2021/002', class: 'P.5B', campus: 'Kampala Main', gender: 'F', dob: '2013-07-25', parent: 'Nakato Christine', phone: '+256 702 333 444', address: 'Bukoto, Kampala', status: 'ACTIVE' },
  { id: 3, name: 'Ssemakula Brian', admNo: 'KJA/2021/003', class: 'P.4A', campus: 'Kampala Main', gender: 'M', dob: '2014-01-08', parent: 'Ssemakula James', phone: '+256 703 555 666', address: 'Kira, Kampala', status: 'ACTIVE' },
  { id: 4, name: 'Auma Peace', admNo: 'KJA/2021/004', class: 'P.6A', campus: 'Entebbe Branch', gender: 'F', dob: '2012-11-15', parent: 'Auma Rose', phone: '+256 704 777 888', address: 'Entebbe Town', status: 'ACTIVE' },
  { id: 5, name: 'Okello James', admNo: 'KJA/2021/005', class: 'P.2B', campus: 'Jinja Campus', gender: 'M', dob: '2016-05-20', parent: 'Okello Peter', phone: '+256 705 999 000', address: 'Jinja Town', status: 'ACTIVE' },
  { id: 6, name: 'Namukasa Ritah', admNo: 'KJA/2021/006', class: 'P.7A', campus: 'Kampala Main', gender: 'F', dob: '2011-09-03', parent: 'Namukasa Grace', phone: '+256 706 111 333', address: 'Kawempe, Kampala', status: 'ACTIVE' },
  { id: 7, name: 'Mwesigwa Joel', admNo: 'KJA/2021/007', class: 'P.3A', campus: 'Entebbe Branch', gender: 'M', dob: '2015-02-14', parent: 'Mwesigwa Robert', phone: '+256 707 222 444', address: 'Katabi, Entebbe', status: 'ACTIVE' },
  { id: 8, name: 'Adong Grace', admNo: 'KJA/2021/008', class: 'P.5A', campus: 'Kampala Main', gender: 'F', dob: '2013-12-28', parent: 'Adong Mary', phone: '+256 708 333 555', address: 'Kololo, Kampala', status: 'ACTIVE' },
  { id: 9, name: 'Lubega Sam', admNo: 'KJA/2021/009', class: 'P.4A', campus: 'Kampala Main', gender: 'M', dob: '2014-06-11', parent: 'Lubega Henry', phone: '+256 709 444 666', address: 'Najjera, Kampala', status: 'ACTIVE' },
  { id: 10, name: 'Achola Brenda', admNo: 'KJA/2021/010', class: 'P.6B', campus: 'Jinja Campus', gender: 'F', dob: '2012-04-19', parent: 'Achola Margaret', phone: '+256 710 555 777', address: 'Walukuba, Jinja', status: 'ACTIVE' },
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

const STATUS_COLORS = {
  PAID: 'bg-emerald-100 text-emerald-700',
  PARTIAL: 'bg-amber-100 text-amber-700',
  OVERDUE: 'bg-red-100 text-red-700',
  PENDING: 'bg-slate-100 text-slate-600',
};

const PAGE_SIZE = 6;

export default function StudentsPage() {
  const { data, loading } = useFetch('/students');
  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const rawStudents = data?.students || MOCK_STUDENTS;
  const students = rawStudents.map(s => ({
    ...s,
    admNo: s.admNo || s.admissionNo || '',
    campus: typeof s.campus === 'object' ? s.campus?.name : s.campus || '',
  }));
  const campuses = [...new Set(students.map(s => s.campus).filter(Boolean))];
  const classes = [...new Set(students.map(s => s.class).filter(Boolean))].sort();

  const filtered = students.filter(s => {
    const ms = s.name.toLowerCase().includes(search.toLowerCase()) || s.admNo.toLowerCase().includes(search.toLowerCase());
    const mc = !campusFilter || s.campus === campusFilter;
    const mcl = !classFilter || s.class === classFilter;
    return ms && mc && mcl;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openDetail = async (student) => {
    setSelectedStudent(student);
    setDetailLoading(true);
    try {
      const res = await api.get(`/students/${student.id}/detail`);
      setDetail(res.data || MOCK_DETAIL);
    } catch {
      setDetail(MOCK_DETAIL);
    } finally { setDetailLoading(false); }
  };

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Students Directory</h1>
          <p className="text-slate-500 text-sm mt-1">{students.length} students enrolled — All campuses</p>
        </div>
      </motion.div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search by name or admission number..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={campusFilter}
          onChange={e => { setCampusFilter(e.target.value); setPage(1); }}>
          <option value="">All Campuses</option>
          {campuses.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={classFilter}
          onChange={e => { setClassFilter(e.target.value); setPage(1); }}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Student', 'Adm No.', 'Class', 'Campus', 'Gender', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {paged.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400">No students found</td></tr>
                ) : paged.map((s) => (
                  <tr key={s.id} className="hover:bg-amber-50 cursor-pointer transition-colors" onClick={() => openDetail(s)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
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
                    <td className="px-4 py-3 text-slate-500">{s.gender === 'M' ? 'Male' : 'Female'}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded-full font-semibold">{s.status}</span>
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
            <p className="text-xs text-slate-400">Showing {((page-1)*PAGE_SIZE)+1}–{Math.min(page*PAGE_SIZE, filtered.length)} of {filtered.length}</p>
            <div className="flex gap-1">
              <button disabled={page === 1} onClick={() => setPage(p => p-1)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">Prev</button>
              {[...Array(totalPages)].map((_, i) => (
                <button key={i} onClick={() => setPage(i+1)}
                  className={`w-8 h-8 text-xs rounded-lg ${page === i+1 ? 'bg-[#0F172A] text-white' : 'border border-slate-200 hover:bg-slate-50'}`}>
                  {i+1}
                </button>
              ))}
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
                  <p className="text-slate-300 text-sm">{selectedStudent.class} · {selectedStudent.admNo}</p>
                </div>
                <button onClick={() => setSelectedStudent(null)} className="p-1 hover:bg-white/10 rounded-lg"><X size={16} /></button>
              </div>

              <div className="p-6 space-y-5">
                {/* Personal Info */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Personal Information</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {[
                      { icon: User, label: 'Gender', value: selectedStudent.gender === 'M' ? 'Male' : 'Female' },
                      { icon: Calendar, label: 'Date of Birth', value: formatDate(selectedStudent.dob) },
                      { icon: User, label: 'Parent/Guardian', value: selectedStudent.parent },
                      { icon: Phone, label: 'Contact', value: selectedStudent.phone },
                      { icon: MapPin, label: 'Address', value: selectedStudent.address },
                      { icon: BookOpen, label: 'Campus', value: selectedStudent.campus },
                    ].map(({ icon: Icon, label, value }) => (
                      <div key={label} className="flex items-start gap-2 p-2 bg-slate-50 rounded-lg">
                        <Icon size={13} className="text-slate-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-slate-400">{label}</p>
                          <p className="font-medium text-slate-700 text-xs">{value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {detailLoading ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-16 bg-slate-200 rounded-xl" />
                    <div className="h-20 bg-slate-200 rounded-xl" />
                  </div>
                ) : detail && (
                  <>
                    {/* Fee Record */}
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
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${STATUS_COLORS[detail.fee.status]}`}>{detail.fee.status}</span>
                      </div>
                    </div>

                    {/* Attendance */}
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Attendance This Term</h4>
                      <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3">
                        <div className="relative w-12 h-12 flex-shrink-0">
                          <svg viewBox="0 0 36 36" className="w-12 h-12 -rotate-90">
                            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#F1F5F9" strokeWidth="4" />
                            <circle cx="18" cy="18" r="15.9" fill="none" stroke={detail.attendance >= 75 ? '#10B981' : '#EF4444'} strokeWidth="4"
                              strokeDasharray={`${detail.attendance} ${100 - detail.attendance}`} strokeLinecap="round" />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-xs font-bold text-slate-700">{detail.attendance}%</span>
                          </div>
                        </div>
                        <p className={`text-sm font-medium ${detail.attendance >= 90 ? 'text-emerald-600' : detail.attendance >= 75 ? 'text-amber-600' : 'text-red-600'}`}>
                          {detail.attendance >= 90 ? 'Excellent attendance' : detail.attendance >= 75 ? 'Good attendance' : 'Below minimum (75%)'}
                        </p>
                      </div>
                    </div>

                    {/* Grades */}
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Recent Grades</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {detail.grades.map((g, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                            <span className="text-xs font-medium text-slate-600">{g.subject}</span>
                            <span className={`font-bold text-sm ${gradeColor(g.grade)}`}>{g.grade}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
