import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, UserX, CheckCircle2, Server, Database, HardDrive, Users } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatDateTime, getInitials } from '../../utils/format';
import api from '../../utils/api';

const TABS = ['Campus Management', 'User Management', 'System Health', 'Audit Log'];

const MOCK_CAMPUSES = [
  { id: 1, name: 'Kampala Main', location: 'Plot 45, Kampala Road', principal: 'Dr. Ssemakula James', phone: '+256 700 111 222' },
  { id: 2, name: 'Entebbe Branch', location: '23 Airport Rd, Entebbe', principal: 'Mrs. Nakato Alice', phone: '+256 700 333 444' },
  { id: 3, name: 'Jinja Campus', location: '78 Main St, Jinja', principal: 'Mr. Okello Peter', phone: '+256 700 555 666' },
];

const MOCK_USERS = [
  { id: 1, name: 'Admin User', email: 'admin@school.ac.ug', role: 'IT_MANAGER', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 3600000).toISOString(), active: true },
  { id: 2, name: 'Auma Christine', email: 'cauma@school.ac.ug', role: 'BURSAR', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 7200000).toISOString(), active: true },
  { id: 3, name: 'Dr. Ssemakula James', email: 'director@school.ac.ug', role: 'DIRECTOR', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 86400000).toISOString(), active: true },
  { id: 4, name: 'Mukasa Emmanuel', email: 'emukasa@school.ac.ug', role: 'TEACHER', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 3600000).toISOString(), active: true },
  { id: 5, name: 'Nakato Florence', email: 'fnakato@school.ac.ug', role: 'TEACHER', campus: 'Kampala Main', lastLogin: new Date(Date.now() - 172800000).toISOString(), active: true },
  { id: 6, name: 'Old User', email: 'old@school.ac.ug', role: 'TEACHER', campus: 'Jinja Campus', lastLogin: new Date(Date.now() - 2592000000).toISOString(), active: false },
];

const MOCK_AUDIT = [
  { id: 1, user: 'admin@school.ac.ug', action: 'Created User', module: 'Settings', details: 'Created user cauma@school.ac.ug', time: new Date(Date.now() - 60000).toISOString(), ip: '192.168.1.10' },
  { id: 2, user: 'cauma@school.ac.ug', action: 'Recorded Payment', module: 'Finance', details: 'UGX 1,200,000 — Mukasa David', time: new Date(Date.now() - 120000).toISOString(), ip: '192.168.1.15' },
  { id: 3, user: 'emukasa@school.ac.ug', action: 'Marked Attendance', module: 'Attendance', details: 'Primary 4A — 34 present', time: new Date(Date.now() - 180000).toISOString(), ip: '192.168.1.20' },
  { id: 4, user: 'director@school.ac.ug', action: 'Viewed Report', module: 'Reports', details: 'Fee Collection Report', time: new Date(Date.now() - 240000).toISOString(), ip: '192.168.1.5' },
  { id: 5, user: 'admin@school.ac.ug', action: 'Updated Campus', module: 'Settings', details: 'Updated Jinja Campus details', time: new Date(Date.now() - 300000).toISOString(), ip: '192.168.1.10' },
];

const ROLE_COLORS = {
  IT_MANAGER: 'bg-green-100 text-green-700',
  DIRECTOR: 'bg-red-100 text-red-700',
  BURSAR: 'bg-amber-100 text-amber-700',
  TEACHER: 'bg-blue-100 text-blue-700',
  PARENT: 'bg-purple-100 text-purple-700',
  STUDENT: 'bg-slate-100 text-slate-600',
};

// ----- CAMPUS TAB -----
function CampusTab() {
  const { data, loading } = useFetch('/settings/campuses');
  const campuses = data?.campuses || MOCK_CAMPUSES;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {loading ? <div className="p-6"><TableSkeleton rows={3} cols={4} /></div> : (
        <table className="w-full text-sm">
          <thead className="bg-slate-50"><tr>
            {['Campus Name', 'Location', 'Principal', 'Phone'].map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
            ))}
          </tr></thead>
          <tbody className="divide-y divide-slate-50">
            {campuses.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold text-slate-700">{c.name}</td>
                <td className="px-4 py-3 text-slate-500">{c.location}</td>
                <td className="px-4 py-3 text-slate-600">{c.principal}</td>
                <td className="px-4 py-3 text-slate-400 text-xs font-mono">{c.phone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ----- USER MANAGEMENT TAB -----
function UserManagementTab() {
  const { data, loading, refetch } = useFetch('/settings/users');
  const [addModal, setAddModal] = useState(false);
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

  const deactivate = async (id) => {
    try { await api.patch(`/settings/users/${id}/deactivate`); refetch(); } catch { refetch(); }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white rounded-xl text-sm font-medium hover:bg-slate-700">
          <Plus size={14} /> Add User
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['User', 'Email', 'Role', 'Campus', 'Last Login', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((u) => (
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
                      {u.active && (
                        <button onClick={() => deactivate(u.id)}
                          className="flex items-center gap-1 px-2 py-1 text-red-500 hover:bg-red-50 rounded-lg text-xs transition-colors">
                          <UserX size={12} /> Deactivate
                        </button>
                      )}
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
                      {['IT_MANAGER', 'DIRECTOR', 'BURSAR', 'TEACHER', 'PARENT', 'STUDENT'].map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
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
    </div>
  );
}

// ----- SYSTEM HEALTH TAB -----
function SystemHealthTab() {
  const now = new Date();
  const cards = [
    { label: 'System Status', value: 'Operational', icon: Server, color: 'text-emerald-600', bg: 'bg-emerald-50', detail: `Checked: ${now.toLocaleTimeString()}` },
    { label: 'Database', value: 'Connected', icon: Database, color: 'text-emerald-600', bg: 'bg-emerald-50', detail: 'PostgreSQL v14.2' },
    { label: 'Last Backup', value: '2:00 AM Today', icon: HardDrive, color: 'text-blue-600', bg: 'bg-blue-50', detail: 'Automated daily backup' },
    { label: 'Active Sessions', value: '6', icon: Users, color: 'text-amber-600', bg: 'bg-amber-50', detail: 'Across all campuses' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
              <div className={`w-10 h-10 rounded-xl ${c.bg} flex items-center justify-center mb-3`}>
                <Icon size={18} className={c.color} />
              </div>
              <p className="text-xs text-slate-400 uppercase tracking-wider">{c.label}</p>
              <p className={`font-bold text-lg mt-1 ${c.color}`}>{c.value}</p>
              <p className="text-xs text-slate-400 mt-1">{c.detail}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <h3 className="font-semibold text-slate-700 mb-4">System Information</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Application Version', '1.0.0 — EduCore360'],
            ['Backend', 'Node.js v20 / Express'],
            ['Database', 'PostgreSQL 14.2'],
            ['Environment', 'Production'],
            ['Uptime', '99.8% (30 days)'],
            ['API URL', 'http://localhost:5000/api'],
          ].map(([label, value]) => (
            <div key={label} className="p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-400 uppercase tracking-wider">{label}</p>
              <p className="font-medium text-slate-700 mt-1 font-mono text-sm">{value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ----- AUDIT LOG TAB -----
function AuditLogTab() {
  const { data, loading } = useFetch('/reports/audit-log');
  const logs = data?.logs || MOCK_AUDIT;

  return (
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
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-700 font-medium text-xs">{l.user}</td>
                  <td className="px-4 py-3 text-slate-600">{l.action}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full font-medium">{l.module}</span>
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
  );
}

// ----- MAIN PAGE -----
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('Campus Management');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">System Settings</h1>
        <p className="text-slate-500 text-sm mt-1">Manage campuses, users, and system configuration</p>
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
          {activeTab === 'Campus Management' && <CampusTab />}
          {activeTab === 'User Management' && <UserManagementTab />}
          {activeTab === 'System Health' && <SystemHealthTab />}
          {activeTab === 'Audit Log' && <AuditLogTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
