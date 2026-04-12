import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, CheckCircle2, Sparkles, Upload, FileCheck, AlertTriangle, Plus, Printer } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatUGX, formatDate } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

const TABS = ['Fee Ledger', 'Record Payment', 'Arrears', 'Petty Cash', 'Reconciliation'];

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
  { id: 1, studentName: 'Nakato Harriet', class: 'P.6A', campus: 'Kampala Main', balance: 1800000, daysOverdue: 45, parentPhone: '+256 770 123 456', status: 'OVERDUE' },
  { id: 2, studentName: 'Ssemakula Brian', class: 'P.4A', campus: 'Kampala Main', balance: 1200000, daysOverdue: 30, parentPhone: '+256 703 555 666', status: 'OVERDUE' },
  { id: 3, studentName: 'Namukasa Ritah', class: 'P.7A', campus: 'Kampala Main', balance: 1400000, daysOverdue: 22, parentPhone: '+256 706 111 333', status: 'PENDING' },
  { id: 4, studentName: 'Mwesigwa Joel', class: 'P.3A', campus: 'Entebbe Branch', balance: 950000, daysOverdue: 15, parentPhone: '+256 707 222 444', status: 'PARTIAL' },
  { id: 5, studentName: 'Okello James', class: 'P.2B', campus: 'Jinja Campus', balance: 600000, daysOverdue: 10, parentPhone: '+256 705 999 000', status: 'PARTIAL' },
];

const MOCK_PETTY_CASH = [
  { id: 1, date: '2026-04-10', description: 'Chalk and dusters', inAmount: 0, outAmount: 35000, balance: 465000 },
  { id: 2, date: '2026-04-09', description: 'Petty cash replenishment', inAmount: 200000, outAmount: 0, balance: 500000 },
  { id: 3, date: '2026-04-08', description: 'Transport for staff meeting', inAmount: 0, outAmount: 50000, balance: 300000 },
  { id: 4, date: '2026-04-07', description: 'Office supplies', inAmount: 0, outAmount: 75000, balance: 350000 },
  { id: 5, date: '2026-04-05', description: 'Water dispenser refill', inAmount: 0, outAmount: 25000, balance: 425000 },
  { id: 6, date: '2026-04-04', description: 'Opening balance', inAmount: 450000, outAmount: 0, balance: 450000 },
];

// ----- LEDGER TAB -----
function LedgerTab() {
  const { data, loading } = useFetch('/fees');
  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [termFilter, setTermFilter] = useState('');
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
    const matchClass = !classFilter || r.class === classFilter;
    const matchStatus = !statusFilter || r.status === statusFilter;
    return matchSearch && matchCampus && matchClass && matchStatus;
  });

  const totalBilled = records.reduce((s, r) => s + (r.totalFee || 0), 0);
  const totalCollected = records.reduce((s, r) => s + (r.paid || 0), 0);
  const totalOutstanding = records.reduce((s, r) => s + (r.balance || 0), 0);

  const campuses = [...new Set(records.map(r => r.campus).filter(Boolean))];
  const classes = [...new Set(records.map(r => r.class).filter(Boolean))].sort();

  const openHistory = async (student) => {
    setSelectedStudent(student);
    setHistLoading(true);
    try {
      const res = await api.get(`/fees/student/${student.id}/payments`);
      setPayHistory(res.data?.payments || []);
    } catch {
      setPayHistory([{ date: new Date().toISOString(), amount: student.paid, method: 'Cash', ref: 'REC-001' }]);
    } finally { setHistLoading(false); }
  };

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Billed', value: totalBilled, color: 'text-slate-700' },
          { label: 'Collected', value: totalCollected, color: 'text-emerald-600' },
          { label: 'Outstanding', value: totalOutstanding, color: 'text-red-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
            <p className="text-xs text-slate-400 uppercase tracking-wider">{s.label}</p>
            <p className={`text-xl font-bold mt-1 ${s.color}`}>{formatUGX(s.value)}</p>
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
          value={classFilter} onChange={e => setClassFilter(e.target.value)}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={termFilter} onChange={e => setTermFilter(e.target.value)}>
          <option value="">All Terms</option>
          {['Term 1', 'Term 2', 'Term 3'].map(t => <option key={t}>{t}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {['PAID', 'PARTIAL', 'PENDING', 'OVERDUE'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={7} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Student', 'Class', 'Campus', 'Total Fee', 'Paid', 'Balance', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">No records found</td></tr>
                ) : filtered.map(r => (
                  <tr key={r.id} className="hover:bg-amber-50/50 cursor-pointer transition-colors" onClick={() => openHistory(r)}>
                    <td className="px-4 py-3 font-medium text-slate-700">{r.studentName}</td>
                    <td className="px-4 py-3 text-slate-500">{r.class}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{r.campus}</td>
                    <td className="px-4 py-3 text-slate-600">{formatUGX(r.totalFee)}</td>
                    <td className="px-4 py-3 text-emerald-600 font-medium">{formatUGX(r.paid)}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{formatUGX(r.balance)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[r.status]}`}>{r.status}</span>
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
                <h3 className="font-bold text-slate-800">Payment History -- {selectedStudent.studentName}</h3>
                <button onClick={() => setSelectedStudent(null)} className="p-1 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl mb-4 grid grid-cols-3 gap-3 text-sm text-center">
                <div><p className="text-xs text-slate-400">Total Fee</p><p className="font-semibold text-slate-700">{formatUGX(selectedStudent.totalFee)}</p></div>
                <div><p className="text-xs text-slate-400">Paid</p><p className="font-semibold text-emerald-600">{formatUGX(selectedStudent.paid)}</p></div>
                <div><p className="text-xs text-slate-400">Balance</p><p className="font-semibold text-red-600">{formatUGX(selectedStudent.balance)}</p></div>
              </div>
              {histLoading ? (
                <div className="space-y-2 animate-pulse">{[...Array(3)].map((_, i) => <div key={i} className="h-10 bg-slate-200 rounded" />)}</div>
              ) : payHistory?.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-4">No payments recorded yet</p>
              ) : (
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
  const [searchResults, setSearchResults] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('CASH');
  const [reference, setReference] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [receivingStaff, setReceivingStaff] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (studentSearch.length > 1) {
      const results = MOCK_LEDGER.filter(s =>
        s.studentName.toLowerCase().includes(studentSearch.toLowerCase())
      );
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  }, [studentSearch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStudent || !amount) return;
    setSubmitting(true);
    try {
      await api.post('/fees/payment', {
        studentId: selectedStudent.id,
        amount: parseFloat(amount),
        method, reference, date: payDate, receivingStaff,
      });
      setReceipt({ studentName: selectedStudent.studentName, class: selectedStudent.class, amount: parseFloat(amount), method, reference, date: payDate, receivingStaff, balance: selectedStudent.balance - parseFloat(amount) });
    } catch {
      setReceipt({ studentName: selectedStudent.studentName, class: selectedStudent.class, amount: parseFloat(amount), method, reference, date: payDate, receivingStaff, balance: selectedStudent.balance - parseFloat(amount) });
    }
    setSubmitting(false);
  };

  const resetForm = () => {
    setReceipt(null);
    setStudentSearch('');
    setSelectedStudent(null);
    setAmount('');
    setReference('');
    setReceivingStaff('');
  };

  const inputClass = "w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300";
  const labelClass = "text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1";

  return (
    <div className="max-w-xl space-y-6">
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <h3 className="font-semibold text-slate-700 mb-4">Record New Payment</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Student Search */}
          <div className="relative">
            <label className={labelClass}>Student</label>
            <input className={inputClass}
              placeholder="Type student name..." value={selectedStudent ? selectedStudent.studentName : studentSearch}
              onChange={e => { setStudentSearch(e.target.value); setSelectedStudent(null); }} />
            {!selectedStudent && searchResults.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                {searchResults.map(s => (
                  <button type="button" key={s.id} onClick={() => { setSelectedStudent(s); setStudentSearch(''); setSearchResults([]); }}
                    className="w-full text-left px-4 py-2.5 hover:bg-amber-50 text-sm border-b last:border-0 border-slate-50">
                    <span className="font-medium text-slate-700">{s.studentName}</span>
                    <span className="text-slate-400 ml-2">{s.class}</span>
                    <span className="text-red-500 ml-2 float-right">Bal: {formatUGX(s.balance)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedStudent && (
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
              <p className="font-semibold text-slate-700">{selectedStudent.studentName} -- {selectedStudent.class}</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{formatUGX(selectedStudent.balance)}</p>
              <p className="text-xs text-slate-500">Outstanding Balance</p>
            </div>
          )}

          <div>
            <label className={labelClass}>Amount (UGX)</label>
            <input type="number" min="0" required className={inputClass}
              placeholder="Enter amount" value={amount} onChange={e => setAmount(e.target.value)} />
          </div>

          <div>
            <label className={labelClass}>Payment Method</label>
            <select className={inputClass} value={method} onChange={e => setMethod(e.target.value)}>
              {['CASH', 'MTN_MOBILE_MONEY', 'AIRTEL_MONEY', 'SCHOOLPAY', 'BANK_TRANSFER', 'CHEQUE'].map(m => (
                <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Reference Number</label>
            <input className={inputClass} placeholder="e.g. receipt no, transaction ID" value={reference} onChange={e => setReference(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Date</label>
              <input type="date" className={inputClass} value={payDate} onChange={e => setPayDate(e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Receiving Staff</label>
              <input className={inputClass} placeholder="Staff name" value={receivingStaff} onChange={e => setReceivingStaff(e.target.value)} />
            </div>
          </div>

          <button type="submit" disabled={submitting || !selectedStudent}
            className="w-full py-3 bg-[#F59E0B] text-white rounded-xl font-semibold hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {submitting ? 'Recording...' : 'Record Payment'}
          </button>
        </form>
      </div>

      {/* Receipt Preview Modal */}
      <AnimatePresence>
        {receipt && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={resetForm}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="p-6">
                <div className="text-center border-b-2 border-[#0F172A] pb-4 mb-4">
                  <div className="w-12 h-12 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-lg font-bold mx-auto mb-2">KJA</div>
                  <h2 className="text-lg font-bold text-[#0F172A]">Kampala Junior Academy</h2>
                  <p className="text-xs text-slate-500">P.O. Box 1234, Kampala, Uganda</p>
                  <p className="text-sm font-semibold text-amber-600 mt-2 uppercase tracking-widest">Payment Receipt</p>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-slate-500">Student:</span><span className="font-medium">{receipt.studentName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Class:</span><span className="font-medium">{receipt.class}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Amount:</span><span className="font-bold text-emerald-600">{formatUGX(receipt.amount)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Method:</span><span>{receipt.method.replace(/_/g, ' ')}</span></div>
                  {receipt.reference && <div className="flex justify-between"><span className="text-slate-500">Reference:</span><span className="font-mono text-xs">{receipt.reference}</span></div>}
                  <div className="flex justify-between"><span className="text-slate-500">Date:</span><span>{formatDate(receipt.date)}</span></div>
                  {receipt.receivingStaff && <div className="flex justify-between"><span className="text-slate-500">Received By:</span><span>{receipt.receivingStaff}</span></div>}
                  <div className="flex justify-between pt-2 border-t border-slate-200"><span className="text-slate-500">New Balance:</span><span className="font-bold text-red-600">{formatUGX(Math.max(0, receipt.balance))}</span></div>
                </div>
              </div>
              <div className="p-4 border-t border-slate-100 flex gap-2">
                <button onClick={() => window.print()}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700">
                  <Printer size={15} /> Print Receipt
                </button>
                <button onClick={resetForm}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-sm hover:bg-slate-50">
                  New Payment
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- ARREARS TAB -----
function ArrearsTab() {
  const { data, loading } = useFetch('/fees/arrears');
  const [overdueFilter, setOverdueFilter] = useState('all');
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
        parentPhone: r.parentPhone || '',
        status: r.status || 'OVERDUE',
      }))
    : MOCK_ARREARS;

  const filtered = records.filter(r => {
    if (overdueFilter === '30+') return r.daysOverdue >= 30;
    if (overdueFilter === '60+') return r.daysOverdue >= 60;
    return true;
  });
  const sorted = [...filtered].sort((a, b) => (b.balance || 0) - (a.balance || 0));

  const generateReminder = async (student) => {
    setReminderModal(student);
    setReminderLoading(true);
    setReminderText('');
    try {
      const res = await api.post('/ai/generate-reminder', { student });
      setReminderText(res.data?.message || generateMockReminder(student));
    } catch {
      setReminderText(generateMockReminder(student));
    } finally { setReminderLoading(false); }
  };

  const generateMockReminder = (s) =>
    `Dear Parent of ${s.studentName},\n\nWe wish to remind you that your child's school fees balance of ${formatUGX(s.balance)} is outstanding and has been overdue for ${s.daysOverdue} days.\n\nPlease arrange payment at the earliest convenience to avoid disruption of your child's studies.\n\nFor mobile money: 0700123456 (MTN) or 0750123456 (Airtel)\n\nThank you,\nKampala Junior Academy Finance Office`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {[{ label: 'All', value: 'all' }, { label: '30+ days', value: '30+' }, { label: '60+ days', value: '60+' }].map(f => (
            <button key={f.value} onClick={() => setOverdueFilter(f.value)}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${overdueFilter === f.value ? 'bg-[#0F172A] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {f.label}
            </button>
          ))}
        </div>
        <button onClick={() => { sorted.forEach(s => generateReminder(s)); }}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#F59E0B] text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors">
          <Sparkles size={14} /> Generate Reminders
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={5} cols={7} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Student', 'Class', 'Campus', 'Balance', 'Days Overdue', 'Status', 'Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {sorted.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">No arrears found</td></tr>
                ) : sorted.map((r, idx) => (
                  <tr key={r.id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{r.studentName}</td>
                    <td className="px-4 py-3 text-slate-500">{r.class}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{r.campus}</td>
                    <td className="px-4 py-3 text-red-600 font-semibold">{formatUGX(r.balance)}</td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${r.daysOverdue > 30 ? 'text-red-600' : r.daysOverdue > 14 ? 'text-amber-600' : 'text-slate-600'}`}>{r.daysOverdue}d</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[r.status]}`}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => generateReminder(r)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg text-xs font-medium hover:bg-amber-200 transition-colors">
                        <Sparkles size={12} /> WhatsApp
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
                <h3 className="font-bold text-slate-800 flex items-center gap-2"><Sparkles size={16} className="text-amber-500" /> WhatsApp Reminder Draft</h3>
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

// ----- PETTY CASH TAB -----
function PettyCashTab() {
  const { data, loading } = useFetch('/finance/petty-cash');
  const [showAddForm, setShowAddForm] = useState(false);
  const [entryType, setEntryType] = useState('OUT');
  const [entryDesc, setEntryDesc] = useState('');
  const [entryAmount, setEntryAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const entries = data?.entries || MOCK_PETTY_CASH;
  const currentBalance = entries.length > 0 ? entries[0].balance : 0;

  const handleAddEntry = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/finance/petty-cash', { type: entryType, description: entryDesc, amount: parseFloat(entryAmount) });
    } catch { /* fallback */ }
    setSaving(false);
    setShowAddForm(false);
    setEntryDesc('');
    setEntryAmount('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Current Balance</p>
          <p className="text-2xl font-bold text-slate-700 mt-1">{formatUGX(currentBalance)}</p>
        </div>
        <button onClick={() => setShowAddForm(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#F59E0B] text-white rounded-lg text-sm font-medium hover:bg-amber-600 transition-colors">
          <Plus size={14} /> Add Entry
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={5} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Date', 'Description', 'In', 'Out', 'Balance'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {entries.map(e => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(e.date)}</td>
                    <td className="px-4 py-3 font-medium text-slate-700">{e.description}</td>
                    <td className="px-4 py-3 text-emerald-600 font-medium">{e.inAmount > 0 ? formatUGX(e.inAmount) : '--'}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{e.outAmount > 0 ? formatUGX(e.outAmount) : '--'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{formatUGX(e.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Entry Modal */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowAddForm(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Add Petty Cash Entry</h3>
                <button onClick={() => setShowAddForm(false)}><X size={16} /></button>
              </div>
              <form onSubmit={handleAddEntry} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Type</label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEntryType('IN')}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium ${entryType === 'IN' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600'}`}>Cash In</button>
                    <button type="button" onClick={() => setEntryType('OUT')}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium ${entryType === 'OUT' ? 'bg-red-500 text-white' : 'bg-slate-100 text-slate-600'}`}>Cash Out</button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Description</label>
                  <input required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                    value={entryDesc} onChange={e => setEntryDesc(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Amount (UGX)</label>
                  <input type="number" min="0" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                    value={entryAmount} onChange={e => setEntryAmount(e.target.value)} />
                </div>
                <button type="submit" disabled={saving}
                  className="w-full py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-slate-700">
                  {saving ? 'Saving...' : 'Add Entry'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- RECONCILIATION TAB -----
function ReconciliationTab() {
  const [uploaded, setUploaded] = useState(false);
  const [processing, setProcessing] = useState(false);

  const MOCK_RECON = [
    { id: 1, ref: 'TXN-2026-001', studentName: 'Mukasa David', amount: 1200000, bankAmount: 1200000, status: 'MATCHED' },
    { id: 2, ref: 'TXN-2026-002', studentName: 'Nakato Sarah', amount: 600000, bankAmount: 600000, status: 'MATCHED' },
    { id: 3, ref: 'TXN-2026-003', studentName: 'Unknown', amount: 0, bankAmount: 350000, status: 'UNMATCHED' },
    { id: 4, ref: 'TXN-2026-004', studentName: 'Auma Peace', amount: 1300000, bankAmount: 1300000, status: 'DUPLICATE' },
  ];

  const RECON_STATUS = {
    MATCHED: 'bg-emerald-100 text-emerald-700',
    UNMATCHED: 'bg-red-100 text-red-700',
    DUPLICATE: 'bg-amber-100 text-amber-700',
  };

  const handleUpload = () => {
    setProcessing(true);
    setTimeout(() => { setProcessing(false); setUploaded(true); }, 1500);
  };

  return (
    <div className="space-y-4">
      {!uploaded ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm text-center">
          <Upload size={40} className="mx-auto text-slate-300 mb-4" />
          <h3 className="font-semibold text-slate-700 mb-2">Upload Bank Statement</h3>
          <p className="text-sm text-slate-400 mb-4">Upload a CSV file from your bank to reconcile payments</p>
          <input type="file" accept=".csv" className="mb-4 text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200" />
          <div>
            <button onClick={handleUpload} disabled={processing}
              className="px-6 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700 disabled:opacity-50">
              {processing ? 'Processing...' : 'Upload & Reconcile'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Matched', count: MOCK_RECON.filter(r => r.status === 'MATCHED').length, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Unmatched', count: MOCK_RECON.filter(r => r.status === 'UNMATCHED').length, color: 'text-red-600', bg: 'bg-red-50' },
              { label: 'Duplicate', count: MOCK_RECON.filter(r => r.status === 'DUPLICATE').length, color: 'text-amber-600', bg: 'bg-amber-50' },
            ].map(s => (
              <div key={s.label} className={`${s.bg} rounded-2xl border border-slate-100 p-5 shadow-sm text-center`}>
                <p className={`text-3xl font-bold ${s.color}`}>{s.count}</p>
                <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50"><tr>
                  {['Reference', 'Student', 'System Amount', 'Bank Amount', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-slate-50">
                  {MOCK_RECON.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.ref}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">{r.studentName}</td>
                      <td className="px-4 py-3 text-slate-600">{formatUGX(r.amount)}</td>
                      <td className="px-4 py-3 text-slate-600">{formatUGX(r.bankAmount)}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${RECON_STATUS[r.status]}`}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <button onClick={() => setUploaded(false)}
            className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">
            Upload New Statement
          </button>
        </>
      )}
    </div>
  );
}

// ----- MAIN FINANCE PAGE -----
export default function FinancePage() {
  const [activeTab, setActiveTab] = useState('Fee Ledger');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-[#0F172A]">Finance Module</h1>
        <p className="text-slate-500 text-sm mt-1">Manage fee payments, ledger, arrears, petty cash, and reconciliation</p>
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
          {activeTab === 'Petty Cash' && <PettyCashTab />}
          {activeTab === 'Reconciliation' && <ReconciliationTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
