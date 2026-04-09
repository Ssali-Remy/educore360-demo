import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, X, DollarSign } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { formatUGX, formatDate } from '../../utils/format';

const MOCK = {
  child: { name: 'Ssemakula Brian', class: 'Primary 4A', admNo: 'KJA/2021/0142' },
  feeBalance: { total: 1200000, paid: 600000, balance: 600000, status: 'PARTIAL', term: 'Term 1 2025' },
  paymentHistory: [
    { id: 1, date: '2025-02-01', amount: 300000, method: 'MTN_MOBILE_MONEY', ref: 'MTN20250201001', campus: 'Kampala Main' },
    { id: 2, date: '2025-03-15', amount: 300000, method: 'Cash', ref: 'REC-0042', campus: 'Kampala Main' },
  ],
};

const STATUS_CONFIG = {
  PAID: { bg: 'from-emerald-500 to-emerald-600', label: 'Fully Paid', icon: '✅' },
  PARTIAL: { bg: 'from-amber-500 to-amber-600', label: 'Partially Paid', icon: '⚠️' },
  OVERDUE: { bg: 'from-red-500 to-red-600', label: 'Overdue', icon: '🚨' },
  PENDING: { bg: 'from-slate-500 to-slate-600', label: 'Pending', icon: '⏳' },
};

const methodLabel = (m) => ({ MTN_MOBILE_MONEY: 'MTN MoMo', AIRTEL_MONEY: 'Airtel Money', SCHOOLPAY: 'School Pay', BANK_TRANSFER: 'Bank Transfer', Cash: 'Cash' }[m] || m);

export default function ParentFees() {
  const { data, loading } = useFetch('/dashboard/parent');
  const [payModal, setPayModal] = useState(false);
  const d = data || MOCK;
  // Normalize: API returns { student, feeBalance: number, feeStatus } while MOCK uses { child, feeBalance: { total, paid, balance, status } }
  const child = d.child || (d.student ? { name: d.student.name, class: d.student.class, admNo: d.student.admissionNo || d.student.admNo } : null) || MOCK.child;
  const fee = (d.feeBalance && typeof d.feeBalance === 'object')
    ? d.feeBalance
    : (data ? { total: 0, paid: 0, balance: typeof d.feeBalance === 'number' ? d.feeBalance : 0, status: d.feeStatus || 'PENDING', term: 'This Term' } : MOCK.feeBalance);
  const conf = STATUS_CONFIG[fee.status] || STATUS_CONFIG.PENDING;
  const history = d.paymentHistory || MOCK.paymentHistory;

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Fee Statement</h1>
        <p className="text-slate-500 text-sm">{child.name} — {fee.term}</p>
      </motion.div>

      {loading ? (
        <div className="h-48 bg-slate-200 rounded-2xl animate-pulse" />
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className={`bg-gradient-to-br ${conf.bg} rounded-2xl p-6 text-white shadow-lg`}>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium opacity-80">Fee Balance — {fee.term}</p>
            <span className="text-lg">{conf.icon}</span>
          </div>
          <p className="text-4xl font-bold">{formatUGX(fee.balance)}</p>
          <p className="text-sm opacity-80 mt-1">{conf.label}</p>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div className="bg-white/20 rounded-xl p-3">
              <p className="text-xs opacity-70">Total Fees</p>
              <p className="font-bold text-base">{formatUGX(fee.total)}</p>
            </div>
            <div className="bg-white/20 rounded-xl p-3">
              <p className="text-xs opacity-70">Amount Paid</p>
              <p className="font-bold text-base">{formatUGX(fee.paid)}</p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs opacity-70 mb-1">
              <span>Paid</span>
              <span>{fee.total > 0 ? Math.round((fee.paid / fee.total) * 100) : 0}%</span>
            </div>
            <div className="w-full bg-white/30 rounded-full h-2">
              <div className="bg-white h-2 rounded-full" style={{ width: `${fee.total > 0 ? (fee.paid / fee.total) * 100 : 0}%` }} />
            </div>
          </div>
        </motion.div>
      )}

      {/* Pay Button */}
      {fee.balance > 0 && (
        <motion.button initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          onClick={() => setPayModal(true)}
          className="w-full flex items-center justify-center gap-2 py-4 bg-[#0F172A] text-white rounded-2xl font-semibold text-base hover:bg-slate-700 transition-colors shadow-lg">
          <Smartphone size={20} /> Pay via Mobile Money
        </motion.button>
      )}

      {/* Payment History */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <DollarSign size={16} className="text-amber-500" />
          <h2 className="font-semibold text-slate-700">Payment History</h2>
        </div>
        {history.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-8">No payments recorded yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Date', 'Amount', 'Method', 'Reference'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {history.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500">{formatDate(p.date)}</td>
                    <td className="px-4 py-3 text-emerald-600 font-semibold">{formatUGX(p.amount)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">{methodLabel(p.method)}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs">{p.ref}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Mobile Money Modal */}
      <AnimatePresence>
        {payModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setPayModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Pay via Mobile Money</h3>
                <button onClick={() => setPayModal(false)}><X size={16} /></button>
              </div>

              <p className="text-sm text-slate-500 mb-4">Send your payment to one of the numbers below. Use your child's name as the reference.</p>

              <div className="space-y-3">
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-400 flex items-center justify-center text-white font-bold text-sm">MTN</div>
                    <div>
                      <p className="font-semibold text-slate-800">MTN Mobile Money</p>
                      <p className="text-lg font-bold text-amber-600">0700 123 456</p>
                      <p className="text-xs text-slate-400">Name: Kampala Junior Academy</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white font-bold text-xs">AIR</div>
                    <div>
                      <p className="font-semibold text-slate-800">Airtel Money</p>
                      <p className="text-lg font-bold text-red-600">0750 654 321</p>
                      <p className="text-xs text-slate-400">Name: Kampala Junior Academy</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3 bg-slate-50 rounded-xl text-xs text-slate-500">
                <p className="font-semibold text-slate-700 mb-1">Payment Reference</p>
                <p>Use: <strong>{child.name} — {child.admNo}</strong></p>
              </div>

              <button onClick={() => setPayModal(false)}
                className="mt-4 w-full py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700">
                Done
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
