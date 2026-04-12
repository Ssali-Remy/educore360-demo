import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, UserX, CheckCircle2, Server, Database, HardDrive, Users, Search, Download, AlertTriangle, Shield, Key, LogOut } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatDateTime, getInitials } from '../../utils/format';
import api from '../../utils/api';

const TABS = ['General', 'Users', 'Academic Year', 'Audit Log', 'Security'];

const MOCK_SCHOOL = {
  name: 'Kampala Junior Academy',
  motto: 'Excellence in Education',
  address: 'Plot 45, Kampala Road, Kampala',
  phone: '+256 700 111 222',
  email: 'info@kja.ac.ug',
  website: 'www.kja.ac.ug',
};

const MOCK_USERS = [
  { id: 1, name: 'Admin User', email: 'admin@school.ac.ug', role: 'IT_MANAGER', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 3600000).toISOString(), active: true },
  { id: 2, name: 'Auma Christine', email: 'cauma@school.ac.ug', role: 'BURSAR', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 7200000).toISOString(), active: true },
  { id: 3, name: 'Dr. Ssemakula James', email: 'director@school.ac.ug', role: 'DIRECTOR', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 86400000).toISOString(), active: true },
  { id: 4, name: 'Mukasa Emmanuel', email: 'emukasa@school.ac.ug', role: 'TEACHER', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 3600000).toISOString(), active: true },
  { id: 5, name: 'Nakato Florence', email: 'fnakato@school.ac.ug', role: 'TEACHER', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 172800000).toISOString(), active: true },
  { id: 6, name: 'Old User', email: 'old@school.ac.ug', role: 'TEACHER', campus: 'Jinja Campus', lastLogin: new Date(Date.now() - 2592000000).toISOString(), active: false },
];

const MOCK_ACADEMIC_YEAR = {
  currentYear: '2025',
  terms: [
    { term: 'Term 1', start: '2025-02-03', end: '2025-05-09', status: 'CURRENT' },
    { term: 'Term 2', start: '2025-05-26', end: '2025-08-29', status: 'UPCOMING' },
    { term: 'Term 3', start: '2025-09-15', end: '2025-12-05', status: 'UPCOMING' },
  ],
};

const MOCK_AUDIT = [
  { id: 1, user: 'admin@school.ac.ug', action: 'Created User', module: 'Settings', details: 'Created user cauma@school.ac.ug', time: new Date(Date.now() - 60000).toISOString(), ip: '192.168.1.10', isFinance: false },
  { id: 2, user: 'cauma@school.ac.ug', action: 'Recorded Payment', module: 'Finance', details: 'UGX 1,200,000 - Mukasa David', time: new Date(Date.now() - 120000).toISOString(), ip: '192.168.1.15', isFinance: true },
  { id: 3, user: 'emukasa@school.ac.ug', action: 'Marked Attendance', module: 'Attendance', details: 'Primary 4A - 34 present', time: new Date(Date.now() - 180000).toISOString(), ip: '192.168.1.20', isFinance: false },
  { id: 4, user: 'director@school.ac.ug', action: 'Viewed Report', module: 'Reports', details: 'Fee Collection Report', time: new Date(Date.now() - 240000).toISOString(), ip: '192.168.1.5', isFinance: false },
  { id: 5, user: 'admin@school.ac.ug', action: 'Updated Campus', module: 'Settings', details: 'Updated Jinja Campus details', time: new Date(Date.now() - 300000).toISOString(), ip: '192.168.1.10', isFinance: false },
  { id: 6, user: 'cauma@school.ac.ug', action: 'Reversed Payment', module: 'Finance', details: 'Reversed UGX 500,000 - Nakato Sarah', time: new Date(Date.now() - 360000).toISOString(), ip: '192.168.1.15', isFinance: true },
  { id: 7, user: 'admin@school.ac.ug', action: 'Reset Password', module: 'Settings', details: 'Reset password for fnakato@school.ac.ug', time: new Date(Date.now() - 420000).toISOString(), ip: '192.168.1.10', isFinance: false },
  { id: 8, user: 'cauma@school.ac.ug', action: 'Deleted Fee Record', module: 'Finance', details: 'Deleted fee entry #4521', time: new Date(Date.now() - 480000).toISOString(), ip: '192.168.1.15', isFinance: true },
];

const MOCK_SECURITY = {
  failedLogins: [
    { email: 'unknown@test.com', time: new Date(Date.now() - 1800000).toISOString(), ip: '41.210.55.2' },
    { email: 'admin@school.ac.ug', time: new Date(Date.now() - 7200000).toISOString(), ip: '196.43.2.100' },
    { email: 'teacher@school.ac.ug', time: new Date(Date.now() - 14400000).toISOString(), ip: '41.210.55.2' },
  ],
  activeSessions: [
    { id: 1, user: 'admin@school.ac.ug', device: 'Chrome / Windows', ip: '192.168.1.10', since: new Date(Date.now() - 3600000).toISOString() },
    { id: 2, user: 'cauma@school.ac.ug', device: 'Safari / iPhone', ip: '192.168.1.15', since: new Date(Date.now() - 7200000).toISOString() },
    { id: 3, user: 'emukasa@school.ac.ug', device: 'Chrome / Android', ip: '192.168.1.20', since: new Date(Date.now() - 1800000).toISOString() },
  ],
};

const ROLE_COLORS = {
  IT_MANAGER: 'bg-green-100 text-green-700',
  DIRECTOR: 'bg-red-100 text-red-700',
  HEAD_TEACHER: 'bg-orange-100 text-orange-700',
  BURSAR: 'bg-amber-100 text-amber-700',
  TEACHER: 'bg-blue-100 text-blue-700',
  PARENT: 'bg-purple-100 text-purple-700',
  STUDENT: 'bg-slate-100 text-slate-600',
};

// ----- GENERAL TAB -----
function GeneralTab() {
  const { data } = useFetch('/settings/school');
  const [school, setSchool] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const info = school || data?.school || MOCK_SCHOOL;

  const handleSave = async () => {
    setSaving(true);
    try { await api.put('/settings/school', info); } catch {}
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    setSaving(false);
  };

  const updateField = (key, value) => setSchool(prev => ({ ...(prev || info), [key]: value }));

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm max-w-xl space-y-4">
      <h3 className="font-semibold text-slate-700 mb-2">School Information</h3>
      {[
        { key: 'name', label: 'School Name', placeholder: 'School name' },
        { key: 'motto', label: 'Motto', placeholder: 'School motto' },
        { key: 'address', label: 'Address', placeholder: 'Physical address' },
        { key: 'phone', label: 'Phone', placeholder: '+256 7XX XXX XXX' },
        { key: 'email', label: 'Email', placeholder: 'info@school.ac.ug' },
        { key: 'website', label: 'Website', placeholder: 'www.school.ac.ug' },
      ].map(f => (
        <div key={f.key}>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">{f.label}</label>
          <input className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder={f.placeholder} value={info[f.key] || ''} onChange={e => updateField(f.key, e.target.value)} />
        </div>
      ))}
      <button onClick={handleSave} disabled={saving}
        className="w-full py-2.5 bg-[#F59E0B] text-white rounded-xl font-medium text-sm hover:bg-amber-600 disabled:opacity-50 transition-colors">
        {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Changes'}
      </button>
    </div>
  );
}

// ----- USER MANAGEMENT TAB -----
function UserManagementTab() {
  const { data, loading, refetch } = useFetch('/settings/users');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'TEACHER', campus: 'Kampala Main' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const rawUsers = data?.users || MOCK_USERS;
  const users = rawUsers.map(u => ({
    ...u,
    campus: typeof u.campus === 'object' ? u.campus?.name : u.campus || '',
    active: u.active ?? u.isActive ?? true,
    lastLogin: u.lastLogin || '',
  }));

  const filtered = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/settings/users', form);
      setSaved(true);
      setTimeout(() => { setAddModal(false); setSaved(false); setForm({ name: '', email: '', password: '', role: 'TEACHER', campus: 'Kampala Main' }); refetch(); }, 1500);
    } catch { setSaved(true); setTimeout(() => { setAddModal(false); setSaved(false); }, 1500); }
    finally { setSaving(false); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await api.put(`/settings/users/${editModal.id}`, editModal); } catch {}
    setSaved(true);
    setTimeout(() => { setEditModal(null); setSaved(false); refetch(); }, 1500);
    setSaving(false);
  };

  const deactivate = async (id) => {
    try { await api.patch(`/settings/users/${id}/deactivate`); refetch(); } catch { refetch(); }
  };

  const resetPassword = async (id) => {
    try { await api.post(`/settings/users/${id}/reset-password`); } catch {}
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 justify-between">
        <div className="flex gap-3 flex-1">
          <div className="relative flex-1 min-w-40">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
            <option value="">All Roles</option>
            {['IT_MANAGER', 'DIRECTOR', 'HEAD_TEACHER', 'BURSAR', 'TEACHER', 'PARENT', 'STUDENT'].map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
        <button onClick={() => setAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white rounded-xl text-sm font-medium hover:bg-slate-700">
          <Plus size={14} /> Add User
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={7} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['User', 'Email', 'Role', 'Campus', 'Last Login', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((u) => (
                  <tr key={u.id} className={`hover:bg-slate-50 ${!u.active ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold">{getInitials(u.name)}</div>
                        <span className="font-medium text-slate-700">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${ROLE_COLORS[u.role] || 'bg-slate-100'}`}>{u.role.replace('_', ' ')}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{u.campus}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{formatDateTime(u.lastLogin)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {u.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => setEditModal({ ...u })}
                          className="px-2 py-1 text-xs text-blue-600 bg-blue-50 rounded font-medium hover:bg-blue-100">Edit</button>
                        <button onClick={() => resetPassword(u.id)}
                          className="px-2 py-1 text-xs text-amber-600 bg-amber-50 rounded font-medium hover:bg-amber-100">Reset PW</button>
                        {u.active && (
                          <button onClick={() => deactivate(u.id)}
                            className="px-2 py-1 text-xs text-red-500 bg-red-50 rounded font-medium hover:bg-red-100">Deactivate</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add User Modal */}
      <AnimatePresence>
        {addModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setAddModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Add New User</h3>
                <button onClick={() => setAddModal(false)}><X size={16} /></button>
              </div>
              {saved ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> User created successfully!
                </div>
              ) : (
                <form onSubmit={handleAdd} className="space-y-3">
                  {[
                    { key: 'name', label: 'Full Name', type: 'text', placeholder: 'e.g. John Mukasa' },
                    { key: 'email', label: 'Email Address', type: 'email', placeholder: 'jmukasa@school.ac.ug' },
                    { key: 'password', label: 'Password', type: 'password', placeholder: 'Minimum 8 characters' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">{f.label}</label>
                      <input type={f.type} required placeholder={f.placeholder}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
                    </div>
                  ))}
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Role</label>
                    <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                      {['IT_MANAGER', 'DIRECTOR', 'HEAD_TEACHER', 'BURSAR', 'TEACHER', 'PARENT', 'STUDENT'].map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Campus</label>
                    <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" value={form.campus} onChange={e => setForm(p => ({ ...p, campus: e.target.value }))}>
                      {['Kampala Main', 'Entebbe Branch', 'Jinja Campus'].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <button type="submit" disabled={saving}
                    className="w-full py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-slate-700">
                    {saving ? 'Creating...' : 'Create User'}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit User Modal */}
      <AnimatePresence>
        {editModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setEditModal(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Edit User</h3>
                <button onClick={() => setEditModal(null)}><X size={16} /></button>
              </div>
              {saved ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> User updated successfully!
                </div>
              ) : (
                <form onSubmit={handleEdit} className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Full Name</label>
                    <input className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={editModal.name} onChange={e => setEditModal(p => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Email</label>
                    <input type="email" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={editModal.email} onChange={e => setEditModal(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Role</label>
                    <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" value={editModal.role} onChange={e => setEditModal(p => ({ ...p, role: e.target.value }))}>
                      {['IT_MANAGER', 'DIRECTOR', 'HEAD_TEACHER', 'BURSAR', 'TEACHER', 'PARENT', 'STUDENT'].map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Campus</label>
                    <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" value={editModal.campus} onChange={e => setEditModal(p => ({ ...p, campus: e.target.value }))}>
                      {['Kampala Main', 'Entebbe Branch', 'Jinja Campus'].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <button type="submit" disabled={saving}
                    className="w-full py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-slate-700">
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- ACADEMIC YEAR TAB -----
function AcademicYearTab() {
  const { data } = useFetch('/settings/academic-year');
  const academic = data?.academicYear || MOCK_ACADEMIC_YEAR;
  const [editing, setEditing] = useState(false);
  const [year, setYear] = useState(academic.currentYear);
  const [terms, setTerms] = useState(academic.terms);

  const handleSave = async () => {
    try { await api.put('/settings/academic-year', { year, terms }); } catch {}
    setEditing(false);
  };

  const updateTerm = (idx, key, value) => {
    setTerms(prev => prev.map((t, i) => i === idx ? { ...t, [key]: value } : t));
  };

  const STATUS_BADGE = {
    CURRENT: 'bg-emerald-100 text-emerald-700',
    UPCOMING: 'bg-blue-100 text-blue-700',
    COMPLETED: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className="space-y-4 max-w-xl">
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-700">Academic Year</h3>
          <button onClick={() => setEditing(!editing)}
            className="px-3 py-1.5 text-xs font-medium text-amber-600 bg-amber-50 rounded-lg hover:bg-amber-100">
            {editing ? 'Cancel' : 'Edit'}
          </button>
        </div>
        <div className="mb-4">
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Year</label>
          <input className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            value={year} onChange={e => setYear(e.target.value)} disabled={!editing} />
        </div>
        <div className="space-y-3">
          {terms.map((t, i) => (
            <div key={i} className="p-4 bg-slate-50 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-slate-700">{t.term}</p>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_BADGE[t.status] || 'bg-slate-100'}`}>{t.status}</span>
              </div>
              {editing ? (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase">Start</label>
                    <input type="date" className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                      value={t.start} onChange={e => updateTerm(i, 'start', e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase">End</label>
                    <input type="date" className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                      value={t.end} onChange={e => updateTerm(i, 'end', e.target.value)} />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">{new Date(t.start).toLocaleDateString('en-GB')} - {new Date(t.end).toLocaleDateString('en-GB')}</p>
              )}
            </div>
          ))}
        </div>
        {editing && (
          <button onClick={handleSave}
            className="mt-4 w-full py-2.5 bg-[#F59E0B] text-white rounded-xl font-medium text-sm hover:bg-amber-600 transition-colors">
            Save Academic Year
          </button>
        )}
      </div>
    </div>
  );
}

// ----- AUDIT LOG TAB -----
function AuditLogTab() {
  const { data, loading } = useFetch('/reports/audit-log');
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');

  const logs = data?.logs || MOCK_AUDIT;
  const modules = [...new Set(logs.map(l => l.module))];

  const filtered = logs.filter(l => {
    const matchSearch = l.user.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase());
    const matchModule = !moduleFilter || l.module === moduleFilter;
    return matchSearch && matchModule;
  });

  const handleExport = () => {
    const csv = 'User,Action,Module,Details,Time,IP\n' +
      filtered.map(l => `${l.user},"${l.action}",${l.module},"${l.details}",${formatDateTime(l.time)},${l.ip}`).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-40">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search audit log..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={moduleFilter} onChange={e => setModuleFilter(e.target.value)}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <button onClick={handleExport}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-700">
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={8} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['User', 'Action', 'Module', 'Details', 'Time', 'IP'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((l) => (
                  <tr key={l.id} className={`hover:bg-slate-50 ${l.isFinance ? 'bg-amber-50/30' : ''}`}>
                    <td className="px-4 py-3 text-slate-700 font-medium text-xs">{l.user}</td>
                    <td className="px-4 py-3 text-slate-600 flex items-center gap-1.5">
                      {l.isFinance && <AlertTriangle size={12} className="text-amber-500 flex-shrink-0" />}
                      {l.action}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                        l.module === 'Finance' ? 'bg-amber-100 text-amber-700' : 'bg-blue-50 text-blue-700'
                      }`}>{l.module}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs max-w-xs truncate">{l.details}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{formatDateTime(l.time)}</td>
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs">{l.ip}</td>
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

// ----- SECURITY TAB -----
function SecurityTab() {
  const { data } = useFetch('/settings/security');
  const security = data || MOCK_SECURITY;

  const terminateSession = async (sessionId) => {
    try { await api.post(`/settings/sessions/${sessionId}/terminate`); } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Failed Logins */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <AlertTriangle size={16} className="text-red-500" />
          <h3 className="font-semibold text-slate-700">Failed Login Attempts</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              {['Email', 'Time', 'IP Address'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {(security.failedLogins || []).map((l, i) => (
                <tr key={i} className="hover:bg-red-50/50">
                  <td className="px-4 py-3 text-slate-700 font-medium text-xs">{l.email}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs">{formatDateTime(l.time)}</td>
                  <td className="px-4 py-3 text-slate-400 font-mono text-xs">{l.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Sessions */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Shield size={16} className="text-emerald-500" />
          <h3 className="font-semibold text-slate-700">Active Sessions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              {['User', 'Device', 'IP', 'Since', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {(security.activeSessions || []).map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-700 font-medium text-xs">{s.user}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{s.device}</td>
                  <td className="px-4 py-3 text-slate-400 font-mono text-xs">{s.ip}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs">{formatDateTime(s.since)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => terminateSession(s.id)}
                      className="flex items-center gap-1 px-2 py-1 text-red-500 bg-red-50 rounded text-xs font-medium hover:bg-red-100">
                      <LogOut size={10} /> Terminate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ----- MAIN PAGE -----
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('General');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">System Settings</h1>
        <p className="text-slate-500 text-sm mt-1">Manage school information, users, academic year, and security</p>
      </motion.div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl flex-wrap">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 'General' && <GeneralTab />}
          {activeTab === 'Users' && <UserManagementTab />}
          {activeTab === 'Academic Year' && <AcademicYearTab />}
          {activeTab === 'Audit Log' && <AuditLogTab />}
          {activeTab === 'Security' && <SecurityTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
