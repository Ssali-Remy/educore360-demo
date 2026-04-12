import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, X, DollarSign, Download, CreditCard } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { formatUGX, formatDate } from '../../utils/format';

const MOCK = {
  child: { name: 'Ssemakula Brian', class: 'Primary 4A', admNo: 'KJA/2021/0142' },
  feeBalance: { total: 1200000, paid: 600000, balance: 600000, status: 'PARTIAL', term: 'Term 1 2025', dueDate: '2025-03-31' },
  paymentHistory: [
    { id: 1, date: '2025-02-01', amount: 300000, method: 'MTN_MOBILE_MONEY', ref: 'MTN20250201001', receiptNo: 'REC-0041' },
    { id: 2, date: '2025-03-15', amount: 300000, method: 'Cash', ref: 'REC-0042', receiptNo: 'REC-0042' },
  ],
};

const STATUS_CONFIG = {
  PAID: { bg: 'from-emerald-500 to-emerald-600', label: 'Fully Paid', textColor: 'text-emerald-600' },
  PARTIAL: { bg: 'from-amber-500 to-amber-600', label: 'Partially Paid', textColor: 'text-amber-600' },
  OVERDUE: { bg: 'from-red-500 to-red-600', label: 'Overdue', textColor: 'text-red-600' },
  PENDING: { bg: 'from-slate-500 to-slate-600', label: 'Pending', textColor: 'text-slate-600' },
};

const methodLabel = (m) => ({
  MTN_MOBILE_MONEY: 'MTN MoMo', AIRTEL_MONEY: 'Airtel Money', SCHOOLPAY: 'School Pay',
  BANK_TRANSFER: 'Bank Transfer', Cash: 'Cash', CASH: 'Cash', CHEQUE: 'Cheque',
}[m] || m);

export default function ParentFees() {
  const { data, loading } = useFetch('/dashboard/parent');
  const [payModal, setPayModal] = useState(false);
  const [payMethod, setPayMethod] = useState(null);
  const d = data || MOCK;
  const child = d.child || (d.student ? { name: d.student.name, class: d.student.class, admNo: d.student.admissionNo || d.student.admNo } : null) || MOCK.child;
  const fee = (d.feeBalance && typeof d.feeBalance === 'object')
    ? d.feeBalance
    : (data ? { total: 0, paid: 0, balance: typeof d.feeBalance === 'number' ? d.feeBalance : 0, status: d.feeStatus || 'PENDING', term: 'This Term', dueDate: null } : MOCK.feeBalance);
  const conf = STATUS_CONFIG[fee.status] || STATUS_CONFIG.PENDING;
  const history = d.paymentHistory || MOCK.paymentHistory;
  const isOverdue = fee.status === 'OVERDUE';

  const handleDownloadReceipt = (payment) => {
    const text = `PAYMENT RECEIPT\n\nSchool: Kampala Junior Academy\nStudent: ${child.name}\nAdm No: ${child.admNo}\nDate: ${formatDate(payment.date)}\nAmount: ${formatUGX(payment.amount)}\nMethod: ${methodLabel(payment.method)}\nReceipt No: ${payment.receiptNo || payment.ref}\n\nThank you for your payment.`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `receipt-${payment.receiptNo || payment.ref}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Fee Statement</h1>
        <p className="text-slate-500 text-sm">{child.name} — {fee.term}</p>
      </motion.div>

      {/* Outstanding Balance Card */}
      {loading ? (
        <div className="h-56 bg-slate-200 rounded-2xl animate-pulse" />
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className={`bg-gradient-to-br ${conf.bg} rounded-2xl p-6 text-white shadow-lg`}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium opacity-80">Outstanding Balance</p>
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isOverdue ? 'bg-white/30 text-white' : 'bg-white/20 text-white'}`}>
              {conf.label}
            </span>
          </div>
          <p className={`text-4xl font-bold ${isOverdue ? 'animate-pulse' : ''}`}>{formatUGX(fee.balance)}</p>
          {fee.dueDate && (
            <p className="text-sm opacity-70 mt-1">Due: {formatDate(fee.dueDate)}</p>
          )}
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
              <div className="bg-white h-2 rounded-full transition-all" style={{ width: `${fee.total > 0 ? (fee.paid / fee.total) * 100 : 0}%` }} />
            </div>
          </div>
        </motion.div>
      )}

      {/* Pay Now Button */}
      {fee.balance > 0 && (
        <motion.button initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          onClick={() => setPayModal(true)}
          className="w-full flex items-center justify-center gap-2 py-4 bg-[#F59E0B] text-white rounded-2xl font-semibold text-base hover:bg-amber-600 transition-colors shadow-lg">
          <CreditCard size={20} /> Pay Now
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
                {['Date', 'Amount', 'Method', 'Receipt No', ''].map(h => (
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
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs">{p.receiptNo || p.ref}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleDownloadReceipt(p)}
                        className="flex items-center gap-1 text-xs text-amber-600 font-medium hover:underline">
                        <Download size={12} /> Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Payment Options Modal */}
      <AnimatePresence>
        {payModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => { setPayModal(false); setPayMethod(null); }}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Pay Now</h3>
                <button onClick={() => { setPayModal(false); setPayMethod(null); }}><X size={16} /></button>
              </div>

              <div className="bg-slate-50 rounded-xl p-3 mb-4 text-center">
                <p className="text-xs text-slate-400 uppercase">Amount Due</p>
                <p className="text-2xl font-bold text-slate-800">{formatUGX(fee.balance)}</p>
              </div>

              {!payMethod ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-500 mb-2">Select a payment method:</p>
                  {[
                    { key: 'mtn', label: 'MTN Mobile Money', color: 'bg-amber-400', abbr: 'MTN' },
                    { key: 'airtel', label: 'Airtel Money', color: 'bg-red-500', abbr: 'AIR' },
                    { key: 'schoolpay', label: 'SchoolPay', color: 'bg-blue-500', abbr: 'SP' },
                  ].map(m => (
                    <button key={m.key} onClick={() => setPayMethod(m.key)}
                      className="w-full flex items-center gap-3 p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors text-left">
                      <div className={`w-10 h-10 rounded-full ${m.color} flex items-center justify-center text-white font-bold text-xs`}>{m.abbr}</div>
                      <span className="font-medium text-slate-700">{m.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {payMethod === 'mtn' && (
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
                  )}
                  {payMethod === 'airtel' && (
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
                  )}
                  {payMethod === 'schoolpay' && (
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-xs">SP</div>
                        <div>
                          <p className="font-semibold text-slate-800">SchoolPay</p>
                          <p className="text-lg font-bold text-blue-600">Code: KJA-2025</p>
                          <p className="text-xs text-slate-400">Visit schoolpay.co.ug or use USSD *272#</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-500">
                    <p className="font-semibold text-slate-700 mb-1">Payment Reference</p>
                    <p>Use: <strong>{child.name} -- {child.admNo}</strong></p>
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => setPayMethod(null)}
                      className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-sm hover:bg-slate-50">
                      Back
                    </button>
                    <button onClick={() => { setPayModal(false); setPayMethod(null); }}
                      className="flex-1 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700">
                      Done
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
