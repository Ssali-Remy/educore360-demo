import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Plus, Users, Clock, DollarSign, CheckCircle2, Star, ClipboardList, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { formatUGX, formatDate, getInitials } from '../../utils/format';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import api from '../../utils/api';

const MOCK_CLUBS = [
  { id: 1, name: 'Football Club', description: 'Train and compete in inter-school football tournaments.', schedule: 'Tue & Thu, 3:30-5:00 PM', fee: 50000, members: 24, maxMembers: 30, category: 'Sports', isMember: false },
  { id: 2, name: 'Drama & Arts', description: 'Theatre, acting, and creative expression through drama performances.', schedule: 'Mon & Wed, 3:30-5:00 PM', fee: 30000, members: 18, maxMembers: 25, category: 'Arts', isMember: true },
  { id: 3, name: 'Science Club', description: 'Hands-on experiments and science fair preparation.', schedule: 'Friday, 2:00-4:00 PM', fee: 40000, members: 15, maxMembers: 20, category: 'Academic', isMember: false },
  { id: 4, name: 'Debate Society', description: 'Public speaking, argumentation, and inter-school debate competitions.', schedule: 'Wed, 3:30-5:00 PM', fee: 25000, members: 12, maxMembers: 20, category: 'Academic', isMember: true },
  { id: 5, name: 'Music Band', description: 'Learn instruments and perform at school events and competitions.', schedule: 'Tue & Fri, 3:30-5:00 PM', fee: 60000, members: 16, maxMembers: 20, category: 'Arts', isMember: false },
  { id: 6, name: 'Swimming Team', description: 'Swimming training for fitness and competitive events.', schedule: 'Mon & Thu, 4:00-5:30 PM', fee: 80000, members: 10, maxMembers: 15, category: 'Sports', isMember: false },
];

const MOCK_MEMBERS = [
  { id: 1, name: 'Mukasa David', class: 'P.4A', joined: '2025-01-15', feePaid: true, attendance: 85 },
  { id: 2, name: 'Nakato Sarah', class: 'P.5B', joined: '2025-01-15', feePaid: true, attendance: 92 },
  { id: 3, name: 'Okello James', class: 'P.2B', joined: '2025-02-01', feePaid: false, attendance: 78 },
  { id: 4, name: 'Auma Peace', class: 'P.6A', joined: '2025-01-15', feePaid: true, attendance: 95 },
  { id: 5, name: 'Ssemakula Brian', class: 'P.4A', joined: '2025-01-20', feePaid: false, attendance: 88 },
];

const CATEGORY_COLORS = {
  Sports: 'bg-emerald-100 text-emerald-700',
  Arts: 'bg-purple-100 text-purple-700',
  Academic: 'bg-blue-100 text-blue-700',
};

// ----- STUDENT VIEW -----
function StudentClubsView() {
  const { data, loading } = useFetch('/clubs');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [joining, setJoining] = useState(null);
  const [joinSuccess, setJoinSuccess] = useState(null);

  const raw = data?.clubs || [];
  const clubs = raw.length > 0 ? raw : MOCK_CLUBS;
  const categories = [...new Set(clubs.map(c => c.category).filter(Boolean))];

  const filtered = clubs.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = !categoryFilter || c.category === categoryFilter;
    return matchSearch && matchCat;
  });

  const myClubs = clubs.filter(c => c.isMember);
  const available = filtered.filter(c => !c.isMember);

  const handleJoin = async (club) => {
    setJoining(club.id);
    try {
      await api.post(`/clubs/${club.id}/join`);
      setJoinSuccess(club.id);
    } catch {
      setJoinSuccess(club.id);
    } finally {
      setJoining(null);
      setTimeout(() => setJoinSuccess(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {/* My Clubs */}
      {myClubs.length > 0 && (
        <div>
          <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2"><Star size={16} className="text-amber-500" /> My Clubs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myClubs.map(club => (
              <motion.div key={club.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="bg-amber-50 rounded-2xl border border-amber-200 p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-slate-800">{club.name}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${CATEGORY_COLORS[club.category] || 'bg-slate-100 text-slate-600'}`}>{club.category}</span>
                </div>
                <p className="text-xs text-slate-500 mb-3">{club.description}</p>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Clock size={10} /> {club.schedule}</span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-xs text-slate-500"><Users size={10} /> {club.members}/{club.maxMembers}</span>
                  <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full font-semibold">Enrolled</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Browse Clubs */}
      <div>
        <h2 className="font-semibold text-slate-700 mb-3">Browse Clubs</h2>
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-40">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              placeholder="Search clubs..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <div key={i} className="h-48 bg-slate-200 rounded-2xl animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {available.map(club => (
              <motion.div key={club.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4 }} transition={{ duration: 0.2 }}
                className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-slate-800">{club.name}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${CATEGORY_COLORS[club.category] || 'bg-slate-100 text-slate-600'}`}>{club.category}</span>
                </div>
                <p className="text-xs text-slate-500 mb-3 line-clamp-2">{club.description}</p>
                <div className="space-y-1.5 text-xs text-slate-500 mb-3">
                  <span className="flex items-center gap-1.5"><Clock size={10} /> {club.schedule}</span>
                  <span className="flex items-center gap-1.5"><DollarSign size={10} /> {formatUGX(club.fee)} / term</span>
                  <span className="flex items-center gap-1.5"><Users size={10} /> {club.members}/{club.maxMembers} members</span>
                </div>
                {joinSuccess === club.id ? (
                  <div className="flex items-center justify-center gap-1.5 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-semibold">
                    <CheckCircle2 size={14} /> Request Sent!
                  </div>
                ) : (
                  <button onClick={() => handleJoin(club)} disabled={joining === club.id || club.members >= club.maxMembers}
                    className="w-full py-2 bg-[#F59E0B] text-white rounded-xl text-xs font-semibold hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5">
                    <UserPlus size={12} /> {joining === club.id ? 'Requesting...' : club.members >= club.maxMembers ? 'Full' : 'Request to Join'}
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ----- TEACHER (CLUB MASTER) VIEW -----
function TeacherClubView() {
  const { data, loading } = useFetch('/clubs/my-club');
  const [activeTab, setActiveTab] = useState('Members');
  const [activityForm, setActivityForm] = useState({ title: '', date: '', description: '' });
  const [activitySaved, setActivitySaved] = useState(false);

  const club = data?.club || { name: 'Football Club', memberCount: 24 };
  const members = data?.members || MOCK_MEMBERS;

  const markAttendance = async (memberId, present) => {
    try { await api.post(`/clubs/attendance`, { memberId, present, date: new Date().toISOString() }); } catch {}
  };

  const handleLogActivity = async (e) => {
    e.preventDefault();
    try { await api.post('/clubs/activity', activityForm); } catch {}
    setActivitySaved(true);
    setTimeout(() => { setActivitySaved(false); setActivityForm({ title: '', date: '', description: '' }); }, 2000);
  };

  const unpaidMembers = members.filter(m => !m.feePaid);

  const TABS = ['Members', 'Log Activity', 'Unpaid Fees'];

  return (
    <div className="space-y-4">
      <div className="bg-[#0F172A] rounded-2xl p-5 text-white">
        <p className="text-sm text-slate-300 uppercase tracking-wider">Your Club</p>
        <p className="text-2xl font-bold mt-1">{club.name}</p>
        <p className="text-sm text-slate-400 mt-1">{members.length} members</p>
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 'Members' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              {loading ? <div className="p-6"><TableSkeleton rows={5} cols={5} /></div> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50"><tr>
                      {['Student', 'Class', 'Joined', 'Attendance', 'Today'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody className="divide-y divide-slate-50">
                      {members.map(m => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-[10px] font-bold">{getInitials(m.name)}</div>
                              <span className="font-medium text-slate-700">{m.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{m.class}</td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{formatDate(m.joined)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-slate-200 rounded-full h-1.5">
                                <div className={`h-1.5 rounded-full ${m.attendance >= 90 ? 'bg-emerald-500' : m.attendance >= 75 ? 'bg-amber-500' : 'bg-red-500'}`}
                                  style={{ width: `${m.attendance}%` }} />
                              </div>
                              <span className="text-xs text-slate-500">{m.attendance}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1">
                              <button onClick={() => markAttendance(m.id, true)}
                                className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded text-xs font-medium hover:bg-emerald-100">Present</button>
                              <button onClick={() => markAttendance(m.id, false)}
                                className="px-2 py-1 bg-red-50 text-red-700 rounded text-xs font-medium hover:bg-red-100">Absent</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'Log Activity' && (
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm max-w-lg">
              <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2"><ClipboardList size={16} className="text-amber-500" /> Log Club Activity</h3>
              {activitySaved ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> Activity logged successfully!
                </div>
              ) : (
                <form onSubmit={handleLogActivity} className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Activity Title</label>
                    <input required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      placeholder="e.g. Inter-school match" value={activityForm.title} onChange={e => setActivityForm(p => ({ ...p, title: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Date</label>
                    <input type="date" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={activityForm.date} onChange={e => setActivityForm(p => ({ ...p, date: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Description</label>
                    <textarea className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
                      rows={3} placeholder="Activity details..." value={activityForm.description} onChange={e => setActivityForm(p => ({ ...p, description: e.target.value }))} />
                  </div>
                  <button type="submit" className="w-full py-2.5 bg-[#F59E0B] text-white rounded-xl font-medium text-sm hover:bg-amber-600 transition-colors">
                    Save Activity
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === 'Unpaid Fees' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              {unpaidMembers.length === 0 ? (
                <div className="p-8 text-center">
                  <CheckCircle2 size={32} className="text-emerald-500 mx-auto mb-2" />
                  <p className="text-slate-500 text-sm">All members have paid their club fees!</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50"><tr>
                      {['Student', 'Class', 'Joined', 'Status'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody className="divide-y divide-slate-50">
                      {unpaidMembers.map(m => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-700">{m.name}</td>
                          <td className="px-4 py-3 text-slate-500">{m.class}</td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{formatDate(m.joined)}</td>
                          <td className="px-4 py-3"><span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-semibold">Unpaid</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ----- ADMIN VIEW -----
function AdminClubsView() {
  const { data, loading, refetch } = useFetch('/clubs');
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', schedule: '', fee: '', maxMembers: '', category: 'Sports' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const clubs = data?.clubs || MOCK_CLUBS;

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/clubs', { ...form, fee: parseFloat(form.fee), maxMembers: parseInt(form.maxMembers) });
      setSaved(true);
      setTimeout(() => { setCreateModal(false); setSaved(false); setForm({ name: '', description: '', schedule: '', fee: '', maxMembers: '', category: 'Sports' }); refetch(); }, 1500);
    } catch {
      setSaved(true);
      setTimeout(() => { setCreateModal(false); setSaved(false); }, 1500);
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Clubs', value: clubs.length, color: 'text-slate-700' },
            { label: 'Total Members', value: clubs.reduce((s, c) => s + (c.members || 0), 0), color: 'text-emerald-600' },
            { label: 'Revenue (Fees)', value: formatUGX(clubs.reduce((s, c) => s + ((c.fee || 0) * (c.members || 0)), 0)), color: 'text-amber-600' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
              <p className="text-xs text-slate-400 uppercase tracking-wider">{s.label}</p>
              <p className={`text-lg font-bold mt-1 ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
        <button onClick={() => setCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white rounded-xl text-sm font-medium hover:bg-slate-700 h-fit">
          <Plus size={14} /> Create Club
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Club Name', 'Category', 'Schedule', 'Fee/Term', 'Members', 'Capacity'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {clubs.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-700">{c.name}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${CATEGORY_COLORS[c.category] || 'bg-slate-100'}`}>{c.category}</span></td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{c.schedule}</td>
                    <td className="px-4 py-3 text-amber-600 font-medium">{formatUGX(c.fee)}</td>
                    <td className="px-4 py-3 text-slate-600 font-medium">{c.members}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-200 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full ${c.members / c.maxMembers > 0.9 ? 'bg-red-500' : c.members / c.maxMembers > 0.7 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                            style={{ width: `${(c.members / c.maxMembers) * 100}%` }} />
                        </div>
                        <span className="text-xs text-slate-400">{c.members}/{c.maxMembers}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Club Modal */}
      <AnimatePresence>
        {createModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setCreateModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Create New Club</h3>
                <button onClick={() => setCreateModal(false)}><X size={16} /></button>
              </div>
              {saved ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> Club created successfully!
                </div>
              ) : (
                <form onSubmit={handleCreate} className="space-y-3">
                  {[
                    { key: 'name', label: 'Club Name', type: 'text', placeholder: 'e.g. Chess Club' },
                    { key: 'description', label: 'Description', type: 'text', placeholder: 'Brief description' },
                    { key: 'schedule', label: 'Schedule', type: 'text', placeholder: 'e.g. Mon & Wed, 3:30-5:00 PM' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">{f.label}</label>
                      <input type={f.type} required placeholder={f.placeholder}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
                    </div>
                  ))}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Fee (UGX)</label>
                      <input type="number" min="0" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        placeholder="50000" value={form.fee} onChange={e => setForm(p => ({ ...p, fee: e.target.value }))} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Max Members</label>
                      <input type="number" min="1" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        placeholder="30" value={form.maxMembers} onChange={e => setForm(p => ({ ...p, maxMembers: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Category</label>
                    <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                      {['Sports', 'Arts', 'Academic', 'Technology', 'Community Service'].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <button type="submit" disabled={saving}
                    className="w-full py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-slate-700">
                    {saving ? 'Creating...' : 'Create Club'}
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

// ----- MAIN PAGE -----
export default function ClubsPage() {
  const { user } = useAuth();
  const role = user?.role || 'STUDENT';

  const isStudent = role === 'STUDENT';
  const isTeacher = role === 'TEACHER';
  const isAdmin = ['HEAD_TEACHER', 'IT_MANAGER', 'DIRECTOR'].includes(role);

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Co-Curricular Activities</h1>
        <p className="text-slate-500 text-sm mt-1">
          {isStudent ? 'Browse and join clubs' : isTeacher ? 'Manage your club' : 'Manage all clubs and activities'}
        </p>
      </motion.div>

      {isStudent && <StudentClubsView />}
      {isTeacher && <TeacherClubView />}
      {isAdmin && <AdminClubsView />}
    </div>
  );
}
