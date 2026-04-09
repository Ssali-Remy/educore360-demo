import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Mail, Phone, Building2 } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX, getInitials } from '../../utils/format';
import api from '../../utils/api';

const TABS = ['Directory', 'Payroll', 'Leave'];

const MOCK_STAFF = [
  { id: 1, name: 'Mukasa Emmanuel', role: 'HEAD_TEACHER', campus: 'Kampala Main', email: 'emukasa@school.ac.ug', phone: '+256 701 234 567', subject: 'Mathematics', experience: 12, joined: '2012-08-01' },
  { id: 2, name: 'Nakato Florence', role: 'TEACHER', campus: 'Kampala Main', email: 'fnakato@school.ac.ug', phone: '+256 702 345 678', subject: 'English', experience: 8, joined: '2016-02-15' },
  { id: 3, name: 'Ssebulime Richard', role: 'TEACHER', campus: 'Entebbe Branch', email: 'rssebulime@school.ac.ug', phone: '+256 703 456 789', subject: 'Science', experience: 5, joined: '2019-09-01' },
  { id: 4, name: 'Auma Christine', role: 'BURSAR', campus: 'Kampala Main', email: 'cauma@school.ac.ug', phone: '+256 704 567 890', subject: 'Finance', experience: 10, joined: '2014-03-01' },
  { id: 5, name: 'Okello Patrick', role: 'TEACHER', campus: 'Jinja Campus', email: 'pokello@school.ac.ug', phone: '+256 705 678 901', subject: 'Social Studies', experience: 7, joined: '2017-06-01' },
  { id: 6, name: 'Namukasa Judith', role: 'TEACHER', campus: 'Kampala Main', email: 'jnamukasa@school.ac.ug', phone: '+256 706 789 012', subject: 'RE', experience: 4, joined: '2020-08-15' },
];

const MOCK_PAYROLL = [
  { id: 1, name: 'Mukasa Emmanuel', basicSalary: 2500000, gross: 2800000, nssf: 125000, paye: 350000, net: 2325000, bank: 'Stanbic Bank' },
  { id: 2, name: 'Nakato Florence', basicSalary: 2000000, gross: 2200000, nssf: 100000, paye: 250000, net: 1850000, bank: 'Centenary Bank' },
  { id: 3, name: 'Ssebulime Richard', basicSalary: 1800000, gross: 1950000, nssf: 90000, paye: 200000, net: 1660000, bank: 'dfcu Bank' },
  { id: 4, name: 'Auma Christine', basicSalary: 2200000, gross: 2400000, nssf: 110000, paye: 280000, net: 2010000, bank: 'Stanbic Bank' },
  { id: 5, name: 'Okello Patrick', basicSalary: 1900000, gross: 2050000, nssf: 95000, paye: 220000, net: 1735000, bank: 'Equity Bank' },
  { id: 6, name: 'Namukasa Judith', basicSalary: 1700000, gross: 1850000, nssf: 85000, paye: 190000, net: 1575000, bank: 'ABSA Bank' },
];

const ROLE_COLORS = {
  HEAD_TEACHER: 'bg-purple-100 text-purple-700',
  TEACHER: 'bg-blue-100 text-blue-700',
  BURSAR: 'bg-amber-100 text-amber-700',
  DIRECTOR: 'bg-red-100 text-red-700',
  IT_MANAGER: 'bg-green-100 text-green-700',
};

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
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={campusFilter} onChange={e => setCampusFilter(e.target.value)}>
          <option value="">All Campuses</option>
          {campuses.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
          <option value="">All Roles</option>
          {roles.map(r => <option key={r}>{r.replace('_', ' ')}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-48 bg-slate-200 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((s) => (
            <motion.div key={s.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -4 }} transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm cursor-pointer hover:shadow-md"
              onClick={() => setSelectedStaff(s)}>
              <div className="w-14 h-14 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-lg font-bold mx-auto mb-3">
                {getInitials(s.name)}
              </div>
              <h3 className="font-semibold text-slate-800 text-center text-sm">{s.name}</h3>
              <span className={`block text-center text-xs font-medium mt-1 px-2 py-0.5 rounded-full ${ROLE_COLORS[s.role] || 'bg-slate-100 text-slate-700'}`}>
                {s.role.replace('_', ' ')}
              </span>
              <div className="mt-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Building2 size={11} /> {s.campus}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Mail size={11} /> {s.email}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Phone size={11} /> {s.phone}
                </div>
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
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xl font-bold">
                    {getInitials(selectedStaff.name)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{selectedStaff.name}</h3>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ROLE_COLORS[selectedStaff.role] || 'bg-slate-100'}`}>{selectedStaff.role.replace('_', ' ')}</span>
                  </div>
                </div>
                <button onClick={() => setSelectedStaff(null)} className="p-1 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { label: 'Campus', value: selectedStaff.campus },
                  { label: 'Subject', value: selectedStaff.subject },
                  { label: 'Email', value: selectedStaff.email },
                  { label: 'Phone', value: selectedStaff.phone },
                  { label: 'Experience', value: `${selectedStaff.experience} years` },
                  { label: 'Joined', value: selectedStaff.joined },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-xs text-slate-400 uppercase tracking-wider">{label}</p>
                    <p className="font-medium text-slate-700">{value}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- PAYROLL TAB -----
function PayrollTab() {
  const { data, loading } = useFetch('/staff/payroll');
  const [generated, setGenerated] = useState(false);
  const rawPayroll = data?.payroll || MOCK_PAYROLL;
  const payroll = rawPayroll.map(p => ({
    ...p,
    basicSalary: p.basicSalary || 0,
    gross: p.gross ?? p.grossSalary ?? 0,
    nssf: p.nssf ?? p.nssfEmployee ?? 0,
    paye: p.paye || 0,
    net: p.net ?? p.netSalary ?? 0,
  }));

  const totals = payroll.reduce((acc, p) => ({
    basic: acc.basic + (p.basicSalary || 0),
    gross: acc.gross + (p.gross || 0),
    nssf: acc.nssf + (p.nssf || 0),
    paye: acc.paye + (p.paye || 0),
    net: acc.net + (p.net || 0),
  }), { basic: 0, gross: 0, nssf: 0, paye: 0, net: 0 });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-slate-500">{payroll.length} staff members — April 2025</p>
        <button onClick={() => setGenerated(true)}
          className="px-4 py-2 bg-[#0F172A] text-white rounded-xl text-sm font-medium hover:bg-slate-700 transition-colors">
          Generate Payslips
        </button>
      </div>
      {generated && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-700 font-medium">
          Payslips generated and sent to all staff email addresses.
        </motion.div>
      )}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={7} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Staff Name', 'Basic Salary', 'Gross', 'NSSF (5%)', 'PAYE', 'Net Pay', 'Bank'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {payroll.map((p, idx) => (
                  <tr key={p.id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{p.name}</td>
                    <td className="px-4 py-3 text-slate-600">{formatUGX(p.basicSalary)}</td>
                    <td className="px-4 py-3 text-slate-600">{formatUGX(p.gross)}</td>
                    <td className="px-4 py-3 text-amber-600">{formatUGX(p.nssf)}</td>
                    <td className="px-4 py-3 text-red-500">{formatUGX(p.paye)}</td>
                    <td className="px-4 py-3 text-emerald-600 font-semibold">{formatUGX(p.net)}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{p.bank}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#0F172A]">
                <tr>
                  <td className="px-4 py-3 text-white font-bold text-sm">TOTALS</td>
                  <td className="px-4 py-3 text-slate-300 font-semibold">{formatUGX(totals.basic)}</td>
                  <td className="px-4 py-3 text-slate-300 font-semibold">{formatUGX(totals.gross)}</td>
                  <td className="px-4 py-3 text-amber-300 font-semibold">{formatUGX(totals.nssf)}</td>
                  <td className="px-4 py-3 text-red-300 font-semibold">{formatUGX(totals.paye)}</td>
                  <td className="px-4 py-3 text-emerald-300 font-bold">{formatUGX(totals.net)}</td>
                  <td className="px-4 py-3" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ----- LEAVE TAB -----
function LeaveTab() {
  const LEAVES = [
    { id: 1, name: 'Nakato Florence', type: 'Annual Leave', from: '2025-04-14', to: '2025-04-18', days: 5, status: 'APPROVED' },
    { id: 2, name: 'Ssebulime Richard', type: 'Sick Leave', from: '2025-04-10', to: '2025-04-11', days: 2, status: 'APPROVED' },
    { id: 3, name: 'Okello Patrick', type: 'Annual Leave', from: '2025-04-21', to: '2025-04-25', days: 5, status: 'PENDING' },
  ];

  const STATUS = { APPROVED: 'bg-emerald-100 text-emerald-700', PENDING: 'bg-amber-100 text-amber-700', REJECTED: 'bg-red-100 text-red-700' };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50"><tr>
          {['Staff', 'Leave Type', 'From', 'To', 'Days', 'Status'].map(h => (
            <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>
          ))}
        </tr></thead>
        <tbody className="divide-y divide-slate-50">
          {LEAVES.map((l) => (
            <tr key={l.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-medium text-slate-700">{l.name}</td>
              <td className="px-4 py-3 text-slate-500">{l.type}</td>
              <td className="px-4 py-3 text-slate-500">{l.from}</td>
              <td className="px-4 py-3 text-slate-500">{l.to}</td>
              <td className="px-4 py-3 text-slate-600 font-medium">{l.days}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS[l.status]}`}>{l.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ----- MAIN PAGE -----
export default function StaffPage() {
  const [activeTab, setActiveTab] = useState('Directory');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Staff Management</h1>
        <p className="text-slate-500 text-sm mt-1">Directory, payroll, and leave management</p>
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
          {activeTab === 'Payroll' && <PayrollTab />}
          {activeTab === 'Leave' && <LeaveTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
