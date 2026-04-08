import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, DollarSign, BarChart2, BookOpen, Users, Package, Sliders, Printer, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import { formatUGX, formatDate, formatDateTime } from '../../utils/format';
import api from '../../utils/api';

const REPORT_CARDS = [
  { key: 'morning-briefing', title: 'Morning Briefing', desc: 'AI-powered daily school briefing with attendance, fees, and key metrics.', icon: FileText, color: 'amber' },
  { key: 'fee-collection', title: 'Fee Collection', desc: 'Full fee collection summary with top debtors and payment breakdown.', icon: DollarSign, color: 'green' },
  { key: 'academic-performance', title: 'Academic Performance', desc: 'Student performance charts and subject averages across classes.', icon: BarChart2, color: 'blue' },
  { key: 'report-cards', title: 'Report Cards', desc: 'Print individual or bulk student report cards.', icon: BookOpen, color: 'purple' },
  { key: 'payroll', title: 'Payroll Report', desc: 'Monthly payroll summary for all staff members.', icon: Users, color: 'navy' },
  { key: 'inventory', title: 'Inventory Audit', desc: 'Full inventory listing with stock levels and total values.', icon: Package, color: 'red' },
  { key: 'custom', title: 'Custom Report Builder', desc: 'Build custom reports by selecting campuses, modules, and date ranges.', icon: Sliders, color: 'amber' },
];

const COLOR_MAP = {
  amber: 'bg-amber-50 text-amber-600 border-amber-200',
  green: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  blue: 'bg-blue-50 text-blue-600 border-blue-200',
  purple: 'bg-purple-50 text-purple-600 border-purple-200',
  navy: 'bg-slate-50 text-slate-600 border-slate-200',
  red: 'bg-red-50 text-red-600 border-red-200',
};

// Report content renderers
function FeeCollectionReport({ data }) {
  if (!data) return null;
  const fees = data.fees || [
    { student: 'Mukasa David', class: 'P.4A', paid: 1200000, balance: 0, status: 'PAID' },
    { student: 'Nakato Sarah', class: 'P.5B', paid: 600000, balance: 600000, status: 'PARTIAL' },
    { student: 'Ssemakula Brian', class: 'P.4A', paid: 0, balance: 1200000, status: 'OVERDUE' },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {[{ label: 'Total Billed', value: 'UGX 48,000,000' }, { label: 'Collected', value: 'UGX 38,500,000' }, { label: 'Outstanding', value: 'UGX 9,500,000' }].map(s => (
          <div key={s.label} className="text-center p-4 bg-slate-50 rounded-xl">
            <p className="text-xs text-slate-400 uppercase">{s.label}</p>
            <p className="font-bold text-slate-800 mt-1">{s.value}</p>
          </div>
        ))}
      </div>
      <table className="w-full text-sm border-collapse">
        <thead className="bg-slate-50"><tr>{['Student', 'Class', 'Paid', 'Balance', 'Status'].map(h => <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-slate-500">{h}</th>)}</tr></thead>
        <tbody>{fees.map((r, i) => <tr key={i} className="border-t border-slate-100"><td className="px-3 py-2 font-medium">{r.student}</td><td className="px-3 py-2 text-slate-500">{r.class}</td><td className="px-3 py-2 text-emerald-600">{formatUGX(r.paid)}</td><td className="px-3 py-2 text-red-500">{formatUGX(r.balance)}</td><td className="px-3 py-2"><span className={`text-xs font-semibold ${r.status === 'PAID' ? 'text-emerald-600' : r.status === 'OVERDUE' ? 'text-red-600' : 'text-amber-600'}`}>{r.status}</span></td></tr>)}</tbody>
      </table>
    </div>
  );
}

function AcademicReport({ data }) {
  const chartData = [
    { subject: 'Math', avg: 74 }, { subject: 'English', avg: 68 }, { subject: 'Science', avg: 71 },
    { subject: 'SST', avg: 78 }, { subject: 'RE', avg: 82 }, { subject: 'PE', avg: 88 },
  ];
  return (
    <div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" /><XAxis dataKey="subject" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip contentStyle={{ borderRadius: 8, border: 'none' }} /><Bar dataKey="avg" fill="#F59E0B" radius={[4, 4, 0, 0]} /></BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function BriefingReport({ data }) {
  const text = data?.briefing || 'Good morning! Today attendance is at 91% across all campuses. Fee collections for Term 1 stand at UGX 48.5M (80% of target). There are 4 pending approvals and the system is operating normally. Key action item: Follow up with 5 students with overdue fee balances exceeding UGX 1M.';
  return <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-slate-700 leading-relaxed">{text}</div>;
}

function PayrollReport({ data }) {
  const payroll = [
    { name: 'Mukasa Emmanuel', gross: 2800000, net: 2325000 },
    { name: 'Nakato Florence', gross: 2200000, net: 1850000 },
    { name: 'Ssebulime Richard', gross: 1950000, net: 1660000 },
  ];
  return (
    <table className="w-full text-sm">
      <thead className="bg-slate-50"><tr>{['Staff', 'Gross', 'Net Pay'].map(h => <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-slate-500">{h}</th>)}</tr></thead>
      <tbody>{payroll.map((p, i) => <tr key={i} className="border-t border-slate-100"><td className="px-3 py-2 font-medium">{p.name}</td><td className="px-3 py-2">{formatUGX(p.gross)}</td><td className="px-3 py-2 text-emerald-600 font-semibold">{formatUGX(p.net)}</td></tr>)}</tbody>
    </table>
  );
}

function InventoryReport({ data }) {
  const items = [
    { name: 'A4 Paper', qty: 45, value: 675000 }, { name: 'Exercise Books', qty: 8, value: 1440000 }, { name: 'Markers', qty: 60, value: 210000 },
  ];
  return (
    <table className="w-full text-sm">
      <thead className="bg-slate-50"><tr>{['Item', 'Qty', 'Total Value'].map(h => <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-slate-500">{h}</th>)}</tr></thead>
      <tbody>{items.map((i, idx) => <tr key={idx} className="border-t border-slate-100"><td className="px-3 py-2 font-medium">{i.name}</td><td className="px-3 py-2">{i.qty}</td><td className="px-3 py-2 text-emerald-600">{formatUGX(i.value)}</td></tr>)}</tbody>
    </table>
  );
}

function CustomReportBuilder() {
  const [campuses, setCampuses] = useState([]);
  const [modules, setModules] = useState([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const allCampuses = ['Kampala Main', 'Entebbe Branch', 'Jinja Campus'];
  const allModules = ['Finance', 'Attendance', 'Grades', 'Staff', 'Inventory'];

  const toggle = (arr, setArr, val) => setArr(prev => prev.includes(val) ? prev.filter(x => x !== val) : [...prev, val]);

  return (
    <div className="space-y-4 max-w-lg">
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Campuses</p>
        <div className="flex flex-wrap gap-2">
          {allCampuses.map(c => (
            <button key={c} onClick={() => toggle(campuses, setCampuses, c)}
              className={`px-3 py-1.5 rounded-lg text-sm border font-medium transition-all ${campuses.includes(c) ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}`}>{c}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Modules</p>
        <div className="flex flex-wrap gap-2">
          {allModules.map(m => (
            <button key={m} onClick={() => toggle(modules, setModules, m)}
              className={`px-3 py-1.5 rounded-lg text-sm border font-medium transition-all ${modules.includes(m) ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}`}>{m}</button>
          ))}
        </div>
      </div>
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">From Date</label>
          <input type="date" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" value={from} onChange={e => setFrom(e.target.value)} />
        </div>
        <div className="flex-1">
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">To Date</label>
          <input type="date" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" value={to} onChange={e => setTo(e.target.value)} />
        </div>
      </div>
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
        Custom report builder: Select {campuses.length === 0 ? 'campuses' : campuses.join(', ')} — Modules: {modules.length === 0 ? 'none selected' : modules.join(', ')} — {from && to ? `${from} to ${to}` : 'No date range set'}
      </div>
    </div>
  );
}

const RENDERERS = {
  'morning-briefing': BriefingReport,
  'fee-collection': FeeCollectionReport,
  'academic-performance': AcademicReport,
  'payroll': PayrollReport,
  'inventory': InventoryReport,
  'custom': () => <CustomReportBuilder />,
  'report-cards': () => <div className="text-sm text-slate-500">Report cards are generated from the Grades module. <a href="/grades" className="text-amber-600 font-medium">Go to Grades</a></div>,
};

const API_MAP = {
  'morning-briefing': '/reports/morning-briefing',
  'fee-collection': '/reports/fee-collection',
  'academic-performance': '/reports/academic-performance',
  'payroll': '/staff/payroll',
  'inventory': '/inventory',
};

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async (key) => {
    if (key === 'custom' || key === 'report-cards') { setActiveReport(key); setReportData({}); return; }
    setActiveReport(key);
    setLoading(true);
    setReportData(null);
    try {
      const res = await api.get(API_MAP[key] || `/reports/${key}`);
      setReportData(res.data);
    } catch {
      setReportData({});
    } finally { setLoading(false); }
  };

  const ReportRenderer = activeReport ? RENDERERS[activeReport] : null;

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Reports & Analytics</h1>
        <p className="text-slate-500 text-sm mt-1">Generate and export school management reports</p>
      </motion.div>

      {/* Report Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {REPORT_CARDS.map((r) => {
          const Icon = r.icon;
          const colorClass = COLOR_MAP[r.color];
          return (
            <motion.div key={r.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4 }} transition={{ duration: 0.2 }}
              className={`bg-white rounded-2xl border p-5 shadow-sm cursor-pointer hover:shadow-md transition-all ${activeReport === r.key ? 'ring-2 ring-amber-400 border-amber-300' : 'border-slate-100'}`}
              onClick={() => generateReport(r.key)}>
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3 ${colorClass}`}>
                <Icon size={18} />
              </div>
              <h3 className="font-semibold text-slate-800 text-sm">{r.title}</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{r.desc}</p>
              <button className="mt-3 w-full py-2 text-xs font-semibold text-amber-600 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors">
                Generate Report
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Active Report Panel */}
      <AnimatePresence>
        {activeReport && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">
                {REPORT_CARDS.find(r => r.key === activeReport)?.title}
              </h2>
              <div className="flex items-center gap-2">
                <button onClick={() => generateReport(activeReport)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">
                  <RefreshCw size={12} /> Refresh
                </button>
                <button onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F172A] rounded-lg hover:bg-slate-700">
                  <Printer size={12} /> Export PDF
                </button>
                <button onClick={() => setActiveReport(null)} className="p-1.5 hover:bg-slate-100 rounded-lg">
                  <X size={14} />
                </button>
              </div>
            </div>
            <div className="p-6">
              {loading ? (
                <div className="space-y-3 animate-pulse">{[...Array(4)].map((_, i) => <div key={i} className="h-8 bg-slate-200 rounded" />)}</div>
              ) : ReportRenderer ? (
                <ReportRenderer data={reportData} />
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
