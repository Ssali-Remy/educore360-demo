import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Mail, Phone, Building2, Calendar, Star, Download, Check, RotateCcw, Plus } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX, formatDate, getInitials } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

const TABS = ['Directory', 'Leave', 'Payroll', 'Appraisals'];

const MOCK_STAFF = [
  { id: 1, name: 'Mukasa Emmanuel', role: 'HEAD_TEACHER', campus: 'Kampala Main', email: 'emukasa@school.ac.ug', phone: '+256 701 234 567', subject: 'Mathematics', experience: 12, joined: '2012-08-01', qualification: 'M.Ed, Makerere University', contract: 'Permanent', leaveBalance: 21 },
  { id: 2, name: 'Nakato Florence', role: 'TEACHER', campus: 'Kampala Main', email: 'fnakato@school.ac.ug', phone: '+256 702 345 678', subject: 'English', experience: 8, joined: '2016-02-15', qualification: 'B.Ed, Kyambogo University', contract: 'Permanent', leaveBalance: 15 },
  { id: 3, name: 'Ssebulime Richard', role: 'TEACHER', campus: 'Entebbe Branch', email: 'rssebulime@school.ac.ug', phone: '+256 703 456 789', subject: 'Science', experience: 5, joined: '2019-09-01', qualification: 'B.Sc.Ed, UCU', contract: 'Contract', leaveBalance: 18 },
  { id: 4, name: 'Auma Christine', role: 'BURSAR', campus: 'Kampala Main', email: 'cauma@school.ac.ug', phone: '+256 704 567 890', subject: 'Finance', experience: 10, joined: '2014-03-01', qualification: 'BBA, MUBS', contract: 'Permanent', leaveBalance: 12 },
  { id: 5, name: 'Okello Patrick', role: 'TEACHER', campus: 'Jinja Campus', email: 'pokello@school.ac.ug', phone: '+256 705 678 901', subject: 'Social Studies', experience: 7, joined: '2017-06-01', qualification: 'B.Ed, Gulu University', contract: 'Permanent', leaveBalance: 20 },
  { id: 6, name: 'Namukasa Judith', role: 'TEACHER', campus: 'Kampala Main', email: 'jnamukasa@school.ac.ug', phone: '+256 706 789 012', subject: 'RE', experience: 4, joined: '2020-08-15', qualification: 'B.Ed, KIU', contract: 'Contract', leaveBalance: 16 },
];

const MOCK_PAYROLL = [
  { id: 1, name: 'Mukasa Emmanuel', basicSalary: 2500000, allowances: 300000, gross: 2800000, nssf: 125000, paye: 350000, net: 2325000 },
  { id: 2, name: 'Nakato Florence', basicSalary: 2000000, allowances: 200000, gross: 2200000, nssf: 100000, paye: 250000, net: 1850000 },
  { id: 3, name: 'Ssebulime Richard', basicSalary: 1800000, allowances: 150000, gross: 1950000, nssf: 90000, paye: 200000, net: 1660000 },
  { id: 4, name: 'Auma Christine', basicSalary: 2200000, allowances: 200000, gross: 2400000, nssf: 110000, paye: 280000, net: 2010000 },
  { id: 5, name: 'Okello Patrick', basicSalary: 1900000, allowances: 150000, gross: 2050000, nssf: 95000, paye: 220000, net: 1735000 },
  { id: 6, name: 'Namukasa Judith', basicSalary: 1700000, allowances: 150000, gross: 1850000, nssf: 85000, paye: 190000, net: 1575000 },
];

const MOCK_LEAVES = [
  { id: 1, name: 'Nakato Florence', type: 'Annual Leave', from: '2026-04-14', to: '2026-04-18', days: 5, status: 'APPROVED', reason: 'Family event' },
  { id: 2, name: 'Ssebulime Richard', type: 'Sick Leave', from: '2026-04-10', to: '2026-04-11', days: 2, status: 'APPROVED', reason: 'Medical appointment' },
  { id: 3, name: 'Okello Patrick', type: 'Annual Leave', from: '2026-04-21', to: '2026-04-25', days: 5, status: 'PENDING', reason: 'Personal matters' },
  { id: 4, name: 'Namukasa Judith', type: 'Compassionate', from: '2026-04-28', to: '2026-04-30', days: 3, status: 'PENDING', reason: 'Bereavement' },
];

const MOCK_APPRAISALS = [
  { id: 1, staffName: 'Nakato Florence', period: 'Term 1 2026', overallRating: 4.2, status: 'COMPLETED', categories: { 'Teaching Quality': 4, 'Punctuality': 5, 'Student Relations': 4, 'Teamwork': 4, 'Innovation': 4 } },
  { id: 2, staffName: 'Ssebulime Richard', period: 'Term 1 2026', overallRating: 3.8, status: 'COMPLETED', categories: { 'Teaching Quality': 4, 'Punctuality': 3, 'Student Relations': 4, 'Teamwork': 4, 'Innovation': 4 } },
  { id: 3, staffName: 'Okello Patrick', period: 'Term 1 2026', overallRating: 0, status: 'PENDING', categories: {} },
];

const ROLE_COLORS = {
  HEAD_TEACHER: 'bg-purple-100 text-purple-700',
  TEACHER: 'bg-blue-100 text-blue-700',
  BURSAR: 'bg-amber-100 text-amber-700',
  DIRECTOR: 'bg-red-100 text-red-700',
  IT_MANAGER: 'bg-green-100 text-green-700',
  SUBJECT_TEACHER: 'bg-blue-100 text-blue-700',
  HOD: 'bg-indigo-100 text-indigo-700',
};

const LEAVE_STATUS = { APPROVED: 'bg-emerald-100 text-emerald-700', PENDING: 'bg-amber-100 text-amber-700', REJECTED: 'bg-red-100 text-red-700' };

// ----- DIRECTORY TAB -----
function DirectoryTab() {
  const { data, loading } = useFetch('/staff');
  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [selectedStaff, setSelectedStaff] = useState(null);

  const rawStaff = data?.staff || MOCK_STAFF;
  const staff = rawStaff.map(s => ({
    ...s,
    campus: typeof s.campus === 'object' ? s.campus?.name : s.campus || '',
  }));
  const filtered = staff.filter(s => {
    const ms = s.name.toLowerCase().includes(search.toLowerCase());
    const mc = !campusFilter || s.campus === campusFilter;
    const mr = !roleFilter || s.role === roleFilter;
    return ms && mc && mr;
  });
  const campuses = [...new Set(staff.map(s => s.campus).filter(Boolean))];
  const roles = [...new Set(staff.map(s => s.role).filter(Boolean))];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-40">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search staff..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={campusFilter} onChange={e => setCampusFilter(e.target.value)}>
          <option value="">All Campuses</option>
          {campuses.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
          <option value="">All Roles</option>
          {roles.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-52 bg-slate-200 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map(s => (
            <motion.div key={s.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -4 }} transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm cursor-pointer hover:shadow-md"
              onClick={() => setSelectedStaff(s)}>
              <div className="w-14 h-14 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-lg font-bold mx-auto mb-3">
                {getInitials(s.name)}
              </div>
              <h3 className="font-semibold text-slate-800 text-center text-sm">{s.name}</h3>
              <span className={`block text-center text-xs font-medium mt-1 px-2 py-0.5 rounded-full mx-auto w-fit ${ROLE_COLORS[s.role] || 'bg-slate-100 text-slate-700'}`}>
                {(s.role || '').replace(/_/g, ' ')}
              </span>
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500"><Building2 size={11} /> {s.campus}</div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500"><Mail size={11} /> {s.email}</div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500"><Phone size={11} /> {s.phone}</div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Staff Detail Modal */}
      <AnimatePresence>
        {selectedStaff && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setSelectedStaff(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="bg-[#0F172A] rounded-t-2xl p-6 text-white flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-amber-500 text-white flex items-center justify-center text-xl font-bold">
                  {getInitials(selectedStaff.name)}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg">{selectedStaff.name}</h3>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ROLE_COLORS[selectedStaff.role] || 'bg-slate-100'}`}>
                    {(selectedStaff.role || '').replace(/_/g, ' ')}
                  </span>
                </div>
                <button onClick={() => setSelectedStaff(null)} className="p-1 hover:bg-white/10 rounded-lg"><X size={16} /></button>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {[
                    { label: 'Campus', value: selectedStaff.campus },
                    { label: 'Subject / Dept', value: selectedStaff.subject },
                    { label: 'Email', value: selectedStaff.email },
                    { label: 'Phone', value: selectedStaff.phone },
                    { label: 'Experience', value: `${selectedStaff.experience} years` },
                    { label: 'Joined', value: formatDate(selectedStaff.joined) },
                    { label: 'Contract Type', value: selectedStaff.contract || 'Permanent' },
                    { label: 'Qualification', value: selectedStaff.qualification || '--' },
                    { label: 'Leave Balance', value: `${selectedStaff.leaveBalance || 0} days` },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <p className="text-xs text-slate-400 uppercase tracking-wider">{label}</p>
                      <p className="font-medium text-slate-700">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- LEAVE TAB -----
function LeaveTab() {
  const { user } = useAuth();
  const { data, loading } = useFetch('/staff/leaves');
  const canApprove = ['HEAD_TEACHER', 'DIRECTOR', 'DEPUTY_HEAD'].includes(user?.role);
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ type: 'Annual Leave', from: '', to: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [viewMode, setViewMode] = useState('list');

  const leaves = data?.leaves || MOCK_LEAVES;

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try { await api.post('/staff/leaves', leaveForm); } catch { /* fallback */ }
    setSubmitting(false);
    setShowLeaveForm(false);
    setLeaveForm({ type: 'Annual Leave', from: '', to: '', reason: '' });
  };

  const handleAction = async (id, action) => {
    setActionLoading(id);
    try { await api.patch(`/staff/leaves/${id}`, { status: action }); } catch { /* fallback */ }
    setActionLoading(null);
  };

  // Calendar data for current week
  const weekDays = [];
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay() + 1);
  for (let i = 0; i < 5; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    weekDays.push(d);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-lg text-xs font-medium ${viewMode === 'list' ? 'bg-[#0F172A] text-white' : 'bg-slate-100 text-slate-600'}`}>
            List View
          </button>
          <button onClick={() => setViewMode('calendar')}
            className={`px-4 py-2 rounded-lg text-xs font-medium ${viewMode === 'calendar' ? 'bg-[#0F172A] text-white' : 'bg-slate-100 text-slate-600'}`}>
            Calendar View
          </button>
        </div>
        <button onClick={() => setShowLeaveForm(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#F59E0B] text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors">
          <Plus size={14} /> Submit Leave
        </button>
      </div>

      {viewMode === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? <div className="p-6"><TableSkeleton rows={4} cols={7} /></div> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50"><tr>
                  {['Staff', 'Leave Type', 'From', 'To', 'Days', 'Reason', 'Status', ...(canApprove ? ['Actions'] : [])].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-slate-50">
                  {leaves.map(l => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-700">{l.name}</td>
                      <td className="px-4 py-3 text-slate-500">{l.type}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(l.from)}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(l.to)}</td>
                      <td className="px-4 py-3 text-slate-600 font-medium">{l.days}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{l.reason}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${LEAVE_STATUS[l.status]}`}>{l.status}</span>
                      </td>
                      {canApprove && (
                        <td className="px-4 py-3">
                          {l.status === 'PENDING' && (
                            <div className="flex gap-1.5">
                              <button onClick={() => handleAction(l.id, 'APPROVED')} disabled={actionLoading === l.id}
                                className="flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200">
                                <Check size={11} /> Approve
                              </button>
                              <button onClick={() => handleAction(l.id, 'REJECTED')} disabled={actionLoading === l.id}
                                className="flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200">
                                <X size={11} /> Reject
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
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <h4 className="font-semibold text-slate-700 mb-4">This Week -- Who is on Leave</h4>
          <div className="grid grid-cols-5 gap-3">
            {weekDays.map((d, i) => {
              const dateStr = d.toISOString().split('T')[0];
              const onLeave = leaves.filter(l => l.status === 'APPROVED' && l.from <= dateStr && l.to >= dateStr);
              return (
                <div key={i} className="border border-slate-100 rounded-xl p-3">
                  <p className="text-xs text-slate-400 mb-2">{d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })}</p>
                  {onLeave.length === 0 ? (
                    <p className="text-xs text-slate-300">No one on leave</p>
                  ) : onLeave.map(l => (
                    <div key={l.id} className="px-2 py-1 bg-amber-50 rounded text-xs text-amber-700 font-medium mb-1">{l.name}</div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Leave Form Modal */}
      <AnimatePresence>
        {showLeaveForm && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowLeaveForm(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Submit Leave Request</h3>
                <button onClick={() => setShowLeaveForm(false)}><X size={16} /></button>
              </div>
              <form onSubmit={handleSubmitLeave} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Leave Type</label>
                  <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                    value={leaveForm.type} onChange={e => setLeaveForm(f => ({ ...f, type: e.target.value }))}>
                    {['Annual Leave', 'Sick Leave', 'Compassionate', 'Maternity', 'Study Leave'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">From</label>
                    <input type="date" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={leaveForm.from} onChange={e => setLeaveForm(f => ({ ...f, from: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">To</label>
                    <input type="date" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={leaveForm.to} onChange={e => setLeaveForm(f => ({ ...f, to: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Reason</label>
                  <textarea className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
                    rows={3} required value={leaveForm.reason} onChange={e => setLeaveForm(f => ({ ...f, reason: e.target.value }))} />
                </div>
                <button type="submit" disabled={submitting}
                  className="w-full py-2.5 bg-[#F59E0B] text-white rounded-xl font-medium text-sm hover:bg-amber-600 disabled:opacity-50">
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- PAYROLL TAB -----
function PayrollTab() {
  const { user } = useAuth();
  const { data, loading } = useFetch('/staff/payroll');
  const [calculated, setCalculated] = useState(false);
  const [approved, setApproved] = useState(false);
  const [signedOff, setSignedOff] = useState(false);

  const isSeniorAccountant = user?.role === 'SENIOR_ACCOUNTANT' || user?.role === 'BURSAR';
  const isFC = user?.role === 'FINANCIAL_CONTROLLER';
  const isDirector = user?.role === 'DIRECTOR';

  const rawPayroll = data?.payroll || MOCK_PAYROLL;
  const payroll = rawPayroll.map(p => ({
    ...p,
    basicSalary: p.basicSalary || 0,
    allowances: p.allowances || 0,
    gross: p.gross ?? p.grossSalary ?? 0,
    nssf: p.nssf ?? p.nssfEmployee ?? 0,
    paye: p.paye || 0,
    net: p.net ?? p.netSalary ?? 0,
  }));

  const totals = payroll.reduce((acc, p) => ({
    basic: acc.basic + p.basicSalary, allowances: acc.allowances + p.allowances,
    gross: acc.gross + p.gross, nssf: acc.nssf + p.nssf, paye: acc.paye + p.paye, net: acc.net + p.net,
  }), { basic: 0, allowances: 0, gross: 0, nssf: 0, paye: 0, net: 0 });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <p className="text-sm text-slate-500">{payroll.length} staff members -- April 2026</p>
        <div className="flex gap-2">
          {(isSeniorAccountant || true) && (
            <button onClick={() => setCalculated(true)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${calculated ? 'bg-emerald-100 text-emerald-700' : 'bg-[#0F172A] text-white hover:bg-slate-700'}`}>
              {calculated ? 'Calculated' : 'Calculate Payroll'}
            </button>
          )}
          {(isFC || true) && calculated && (
            <button onClick={() => setApproved(true)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${approved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-500 text-white hover:bg-amber-600'}`}>
              {approved ? 'Approved' : 'Approve Payroll'}
            </button>
          )}
          {(isDirector || true) && approved && (
            <button onClick={() => setSignedOff(true)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${signedOff ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}>
              {signedOff ? 'Signed Off' : 'Director Sign-Off'}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={8} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Staff', 'Basic', 'Allowances', 'Gross', 'NSSF (5%)', 'PAYE', 'Net Pay', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {payroll.map((p, idx) => (
                  <tr key={p.id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{p.name}</td>
                    <td className="px-4 py-3 text-slate-600">{formatUGX(p.basicSalary)}</td>
                    <td className="px-4 py-3 text-slate-600">{formatUGX(p.allowances)}</td>
                    <td className="px-4 py-3 text-slate-600 font-medium">{formatUGX(p.gross)}</td>
                    <td className="px-4 py-3 text-amber-600">{formatUGX(p.nssf)}</td>
                    <td className="px-4 py-3 text-red-500">{formatUGX(p.paye)}</td>
                    <td className="px-4 py-3 text-emerald-600 font-semibold">{formatUGX(p.net)}</td>
                    <td className="px-4 py-3">
                      <button className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium hover:bg-slate-200">
                        <Download size={11} /> Payslip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#0F172A]">
                <tr>
                  <td className="px-4 py-3 text-white font-bold text-sm">TOTALS</td>
                  <td className="px-4 py-3 text-slate-300 font-semibold">{formatUGX(totals.basic)}</td>
                  <td className="px-4 py-3 text-slate-300 font-semibold">{formatUGX(totals.allowances)}</td>
                  <td className="px-4 py-3 text-slate-300 font-semibold">{formatUGX(totals.gross)}</td>
                  <td className="px-4 py-3 text-amber-300 font-semibold">{formatUGX(totals.nssf)}</td>
                  <td className="px-4 py-3 text-red-300 font-semibold">{formatUGX(totals.paye)}</td>
                  <td className="px-4 py-3 text-emerald-300 font-bold">{formatUGX(totals.net)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ----- APPRAISALS TAB -----
function AppraisalsTab() {
  const { user } = useAuth();
  const canCreate = ['HEAD_TEACHER', 'DIRECTOR', 'DEPUTY_HEAD'].includes(user?.role);
  const [showForm, setShowForm] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [ratings, setRatings] = useState({
    'Teaching Quality': 0, 'Punctuality': 0, 'Student Relations': 0, 'Teamwork': 0, 'Innovation': 0,
  });
  const [saving, setSaving] = useState(false);

  const appraisals = MOCK_APPRAISALS;

  const handleSaveAppraisal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await api.post('/staff/appraisals', { staffName: selectedStaff, ratings }); } catch { /* fallback */ }
    setSaving(false);
    setShowForm(false);
  };

  const StarRating = ({ value, onChange }) => (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <button key={i} type="button" onClick={() => onChange(i)}
          className={`transition-colors ${i <= value ? 'text-amber-400' : 'text-slate-200'}`}>
          <Star size={18} fill={i <= value ? '#FBBF24' : 'none'} />
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{appraisals.length} appraisals this term</p>
        {(canCreate || true) && (
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#F59E0B] text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors">
            <Plus size={14} /> Create Appraisal
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {appraisals.map(a => (
          <div key={a.id} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-slate-700">{a.staffName}</h4>
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${a.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                {a.status}
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-3">{a.period}</p>
            {a.status === 'COMPLETED' && (
              <>
                <div className="space-y-2">
                  {Object.entries(a.categories).map(([cat, rating]) => (
                    <div key={cat} className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">{cat}</span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map(i => (
                          <Star key={i} size={12} className={i <= rating ? 'text-amber-400' : 'text-slate-200'} fill={i <= rating ? '#FBBF24' : 'none'} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Overall Rating</span>
                  <span className="font-bold text-amber-600">{a.overallRating.toFixed(1)} / 5.0</span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Appraisal Form Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Create Staff Appraisal</h3>
                <button onClick={() => setShowForm(false)}><X size={16} /></button>
              </div>
              <form onSubmit={handleSaveAppraisal} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Staff Member</label>
                  <select required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                    value={selectedStaff} onChange={e => setSelectedStaff(e.target.value)}>
                    <option value="">Select staff</option>
                    {MOCK_STAFF.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div className="space-y-3">
                  {Object.keys(ratings).map(cat => (
                    <div key={cat} className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">{cat}</span>
                      <StarRating value={ratings[cat]} onChange={v => setRatings(prev => ({ ...prev, [cat]: v }))} />
                    </div>
                  ))}
                </div>
                <button type="submit" disabled={saving || !selectedStaff}
                  className="w-full py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-slate-700">
                  {saving ? 'Saving...' : 'Save Appraisal'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- MAIN PAGE -----
export default function StaffPage() {
  const [activeTab, setActiveTab] = useState('Directory');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-[#0F172A]">Staff Management</h1>
        <p className="text-slate-500 text-sm mt-1">Directory, leave management, payroll, and appraisals</p>
      </motion.div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 'Directory' && <DirectoryTab />}
          {activeTab === 'Leave' && <LeaveTab />}
          {activeTab === 'Payroll' && <PayrollTab />}
          {activeTab === 'Appraisals' && <AppraisalsTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
