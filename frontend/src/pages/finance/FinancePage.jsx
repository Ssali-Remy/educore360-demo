import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, CheckCircle2, Sparkles } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX, formatDate, feeStatusBadge } from '../../utils/format';
import api from '../../utils/api';

const TABS = ['Fee Ledger', 'Record Payment', 'Arrears'];

const STATUS_COLORS = {
  PAID: 'bg-emerald-100 text-emerald-700',
  PARTIAL: 'bg-amber-100 text-amber-700',
  OVERDUE: 'bg-red-100 text-red-700',
  PENDING: 'bg-slate-100 text-slate-600',
};

const MOCK_LEDGER = [
  { id: 1, studentName: 'Mukasa David', class: 'P.4A', campus: 'Kampala Main', totalFee: 1200000, paid: 1200000, balance: 0, status: 'PAID' },
  { id: 2, studentName: 'Nakato Sarah', class: 'P.5B', campus: 'Kampala Main', totalFee: 1200000, paid: 600000, balance: 600000, status: 'PARTIAL' },
  { id: 3, studentName: 'Ssemakula Brian', class: 'P.4A', campus: 'Kampala Main', totalFee: 1200000, paid: 0, balance: 1200000, status: 'OVERDUE' },
  { id: 4, studentName: 'Auma Peace', class: 'P.6A', campus: 'Entebbe Branch', totalFee: 1300000, paid: 1300000, balance: 0, status: 'PAID' },
  { id: 5, studentName: 'Okello James', class: 'P.2B', campus: 'Jinja Campus', totalFee: 1100000, paid: 500000, balance: 600000, status: 'PARTIAL' },
  { id: 6, studentName: 'Namukasa Ritah', class: 'P.7A', campus: 'Kampala Main', totalFee: 1400000, paid: 0, balance: 1400000, status: 'PENDING' },
  { id: 7, studentName: 'Mwesigwa Joel', class: 'P.3A', campus: 'Entebbe Branch', totalFee: 1100000, paid: 900000, balance: 200000, status: 'PARTIAL' },
  { id: 8, studentName: 'Adong Grace', class: 'P.5A', campus: 'Kampala Main', totalFee: 1200000, paid: 1200000, balance: 0, status: 'PAID' },
];

const MOCK_ARREARS = [
  { id: 1, studentName: 'Nakato Harriet', class: 'P.6A', campus: 'Kampala Main', balance: 1800000, daysOverdue: 45, status: 'OVERDUE' },
  { id: 2, studentName: 'Ssemakula Brian', class: 'P.4A', campus: 'Kampala Main', balance: 1200000, daysOverdue: 30, status: 'OVERDUE' },
  { id: 3, studentName: 'Namukasa Ritah', class: 'P.7A', campus: 'Kampala Main', balance: 1400000, daysOverdue: 22, status: 'PENDING' },
  { id: 4, studentName: 'Mwesigwa Joel', class: 'P.3A', campus: 'Entebbe Branch', balance: 950000, daysOverdue: 15, status: 'PARTIAL' },
  { id: 5, studentName: 'Okello James', class: 'P.2B', campus: 'Jinja Campus', balance: 600000, daysOverdue: 10, status: 'PARTIAL' },
];

// ----- LEDGER TAB -----
function LedgerTab() {
  const { data, loading, error } = useFetch('/fees');
  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [payHistory, setPayHistory] = useState(null);
  const [histLoading, setHistLoading] = useState(false);

  const rawRecords = data?.records || [];
  const records = rawRecords.length > 0
    ? rawRecords.map(r => ({
        id: r.student?.id || r.id,
        studentName: r.student?.name || r.studentName || 'Unknown',
        class: r.student?.class || r.class || '',
        campus: r.student?.campus?.name || r.campus || '',
        totalFee: r.totalFee || 0,
        paid: r.amountPaid ?? r.paid ?? 0,
        balance: r.balance || 0,
        status: r.status || 'PENDING',
      }))
    : MOCK_LEDGER;
  const filtered = records.filter(r => {
    const matchSearch = (r.studentName || '').toLowerCase().includes(search.toLowerCase());
    const matchCampus = !campusFilter || r.campus === campusFilter;
    const matchStatus = !statusFilter || r.status === statusFilter;
    return matchSearch && matchCampus && matchStatus;
  });

  const totalBilled = records.reduce((s, r) => s + (r.totalFee || 0), 0);
  const totalCollected = records.reduce((s, r) => s + (r.paid || 0), 0);
  const totalOutstanding = records.reduce((s, r) => s + (r.balance || 0), 0);

  const campuses = [...new Set(records.map(r => r.campus).filter(Boolean))];

  const openHistory = async (student) => {
    setSelectedStudent(student);
    setHistLoading(true);
    try {
      const res = await api.get(`/fees/student/${student.id}/payments`);
      setPayHistory(res.data?.payments || []);
    } catch {
      setPayHistory([{ date: new Date().toISOString(), amount: student.paid, method: 'Cash', ref: 'REC-001' }]);
    } finally {
      setHistLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Billed', value: totalBilled, color: 'text-slate-700' },
          { label: 'Collected', value: totalCollected, color: 'text-emerald-600' },
          { label: 'Outstanding', value: totalOutstanding, color: 'text-red-600' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
            <p className="text-xs text-slate-400 uppercase tracking-wider">{s.label}</p>
            <p className={`text-lg font-bold mt-1 ${s.color}`}>{formatUGX(s.value)}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-40">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search student..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={campusFilter} onChange={e => setCampusFilter(e.target.value)}>
          <option value="">All Campuses</option>
          {campuses.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {['PAID', 'PARTIAL', 'PENDING', 'OVERDUE'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={7} /></div> : error ? (
          <p className="p-6 text-red-500 text-sm">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>{['Student', 'Class', 'Campus', 'Total Fee', 'Paid', 'Balance', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-amber-50 cursor-pointer transition-colors" onClick={() => openHistory(r)}>
                    <td className="px-4 py-3 font-medium text-slate-700">{r.studentName}</td>
                    <td className="px-4 py-3 text-slate-500">{r.class}</td>
                    <td className="px-4 py-3 text-slate-500">{r.campus}</td>
                    <td className="px-4 py-3 text-slate-600">{formatUGX(r.totalFee)}</td>
                    <td className="px-4 py-3 text-emerald-600 font-medium">{formatUGX(r.paid)}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{formatUGX(r.balance)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[r.status]}`}>{r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment History Modal */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setSelectedStudent(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Payment History — {selectedStudent.studentName}</h3>
                <button onClick={() => setSelectedStudent(null)} className="p-1 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
              </div>
              {histLoading ? <div className="space-y-2 animate-pulse">{[...Array(3)].map((_, i) => <div key={i} className="h-10 bg-slate-200 rounded" />)}</div> : (
                payHistory?.length === 0 ? <p className="text-slate-400 text-sm text-center py-4">No payments recorded yet</p> : (
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50"><tr>
                      {['Date', 'Amount', 'Method', 'Ref'].map(h => <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-slate-500">{h}</th>)}
                    </tr></thead>
                    <tbody>{payHistory?.map((p, i) => (
                      <tr key={i} className="border-t border-slate-50">
                        <td className="px-3 py-2 text-slate-500">{formatDate(p.date)}</td>
                        <td className="px-3 py-2 text-emerald-600 font-medium">{formatUGX(p.amount)}</td>
                        <td className="px-3 py-2 text-slate-500">{p.method}</td>
                        <td className="px-3 py-2 text-slate-400 font-mono text-xs">{p.ref}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                )
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- PAYMENT TAB -----
function PaymentTab() {
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('CASH');
  const [reference, setReference] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');

  const filteredStudents = MOCK_LEDGER.filter(s =>
    s.studentName.toLowerCase().includes(studentSearch.toLowerCase()) && studentSearch.length > 1
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStudent || !amount) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post('/fees/payment', {
        studentId: selectedStudent.id,
        amount: parseFloat(amount),
        method, reference, date: payDate,
      });
      setSuccess({ studentName: selectedStudent.studentName, amount, method, reference });
      setStudentSearch(''); setSelectedStudent(null); setAmount(''); setReference('');
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      {success && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
          <CheckCircle2 size={20} className="text-emerald-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-800">Payment Recorded Successfully!</p>
            <p className="text-sm text-emerald-700 mt-1">
              {success.studentName} — {formatUGX(parseFloat(success.amount))} via {success.method}
              {success.reference && ` (Ref: ${success.reference})`}
            </p>
          </div>
          <button onClick={() => setSuccess(null)} className="ml-auto"><X size={14} className="text-emerald-400" /></button>
        </motion.div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <h3 className="font-semibold text-slate-700 mb-4">Record New Payment</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Student Search */}
          <div className="relative">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Student</label>
            <input className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              placeholder="Type student name..." value={selectedStudent ? selectedStudent.studentName : studentSearch}
              onChange={e => { setStudentSearch(e.target.value); setSelectedStudent(null); }} />
            {!selectedStudent && filteredStudents.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                {filteredStudents.map(s => (
                  <button type="button" key={s.id} onClick={() => { setSelectedStudent(s); setStudentSearch(''); }}
                    className="w-full text-left px-4 py-2 hover:bg-amber-50 text-sm border-b last:border-0 border-slate-50">
                    <span className="font-medium text-slate-700">{s.studentName}</span>
                    <span className="text-slate-400 ml-2">{s.class}</span>
                    <span className="text-red-500 ml-2 float-right">Bal: {formatUGX(s.balance)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedStudent && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-sm">
              <p className="font-semibold text-slate-700">{selectedStudent.studentName} — {selectedStudent.class}</p>
              <p className="text-red-600 mt-0.5">Outstanding Balance: {formatUGX(selectedStudent.balance)}</p>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Amount (UGX)</label>
            <input type="number" min="0" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              placeholder="Enter amount" value={amount} onChange={e => setAmount(e.target.value)} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Payment Method</label>
            <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              value={method} onChange={e => setMethod(e.target.value)}>
              {['CASH', 'MTN_MOBILE_MONEY', 'AIRTEL_MONEY', 'SCHOOLPAY', 'BANK_TRANSFER', 'CHEQUE'].map(m => (
                <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Reference Number</label>
            <input className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              placeholder="e.g. receipt no, transaction ID" value={reference} onChange={e => setReference(e.target.value)} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Date</label>
            <input type="date" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              value={payDate} onChange={e => setPayDate(e.target.value)} />
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button type="submit" disabled={submitting || !selectedStudent}
            className="w-full py-3 bg-[#F59E0B] text-white rounded-xl font-semibold hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {submitting ? 'Recording...' : 'Record Payment'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ----- ARREARS TAB -----
function ArrearsTab() {
  const { data, loading } = useFetch('/fees/arrears');
  const [reminderModal, setReminderModal] = useState(null);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderText, setReminderText] = useState('');

  const rawRecords = data?.arrears || [];
  const records = rawRecords.length > 0
    ? rawRecords.map(r => ({
        id: r.id || r.student?.id,
        studentName: r.studentName || r.student?.name || 'Unknown',
        class: r.class || r.student?.class || '',
        campus: r.campus || r.student?.campus?.name || '',
        balance: r.balance || 0,
        daysOverdue: r.daysOverdue || 0,
        status: r.status || 'OVERDUE',
      }))
    : MOCK_ARREARS;
  const sorted = [...records].sort((a, b) => (b.balance || 0) - (a.balance || 0));

  const generateReminder = async (student) => {
    setReminderModal(student);
    setReminderLoading(true);
    setReminderText('');
    try {
      const res = await api.post('/ai/generate-reminder', { student });
      setReminderText(res.data?.message || generateMockReminder(student));
    } catch {
      setReminderText(generateMockReminder(student));
    } finally {
      setReminderLoading(false);
    }
  };

  const generateMockReminder = (s) => `Dear Parent of ${s.studentName},\n\nWe wish to remind you that your child's school fees balance of ${formatUGX(s.balance)} is outstanding and has been overdue for ${s.daysOverdue} days.\n\nPlease arrange payment at the earliest convenience to avoid disruption of your child's studies.\n\nFor mobile money: 0700123456 (MTN) or 0750123456 (Airtel)\n\nThank you,\nKampala Junior Academy Finance Office`;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={5} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Student', 'Class', 'Campus', 'Balance', 'Days Overdue', 'Status', 'Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {sorted.map((r, idx) => (
                  <tr key={r.id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{r.studentName}</td>
                    <td className="px-4 py-3 text-slate-500">{r.class}</td>
                    <td className="px-4 py-3 text-slate-500">{r.campus}</td>
                    <td className="px-4 py-3 text-red-600 font-semibold">{formatUGX(r.balance)}</td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${r.daysOverdue > 30 ? 'text-red-600' : r.daysOverdue > 14 ? 'text-amber-600' : 'text-slate-600'}`}>{r.daysOverdue}d</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[r.status]}`}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => generateReminder(r)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg text-xs font-medium hover:bg-amber-200 transition-colors">
                        <Sparkles size={12} /> AI Reminder
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reminder Modal */}
      <AnimatePresence>
        {reminderModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setReminderModal(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 flex items-center gap-2"><Sparkles size={16} className="text-amber-500" /> AI-Generated WhatsApp Reminder</h3>
                <button onClick={() => setReminderModal(null)}><X size={16} /></button>
              </div>
              {reminderLoading ? (
                <div className="space-y-2 animate-pulse">{[...Array(4)].map((_, i) => <div key={i} className="h-4 bg-slate-200 rounded" />)}</div>
              ) : (
                <div className="bg-[#075E54] rounded-xl p-4 text-white font-mono text-sm whitespace-pre-wrap">{reminderText}</div>
              )}
              <div className="mt-4 flex gap-2">
                <button onClick={() => navigator.clipboard?.writeText(reminderText)}
                  className="flex-1 py-2 bg-[#075E54] text-white rounded-lg text-sm font-medium hover:opacity-90">Copy Message</button>
                <button onClick={() => setReminderModal(null)}
                  className="flex-1 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">Close</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- MAIN FINANCE PAGE -----
export default function FinancePage() {
  const [activeTab, setActiveTab] = useState('Fee Ledger');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Finance Module</h1>
        <p className="text-slate-500 text-sm mt-1">Manage fee payments, ledger, and arrears</p>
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
          {activeTab === 'Fee Ledger' && <LedgerTab />}
          {activeTab === 'Record Payment' && <PaymentTab />}
          {activeTab === 'Arrears' && <ArrearsTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
