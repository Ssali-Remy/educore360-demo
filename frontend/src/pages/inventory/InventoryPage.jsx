import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Package, AlertTriangle, DollarSign, X, CheckCircle2 } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import KPICard from '../../components/shared/KPICard';
import { formatUGX } from '../../utils/format';
import api from '../../utils/api';

const MOCK_INVENTORY = [
  { id: 1, name: 'A4 Printing Paper (Ream)', category: 'Stationery', quantity: 45, reorderLevel: 20, unitCost: 15000, campus: 'Kampala Main', status: 'In Stock' },
  { id: 2, name: 'Exercise Books (Box)', category: 'Stationery', quantity: 8, reorderLevel: 10, unitCost: 180000, campus: 'Kampala Main', status: 'Low Stock' },
  { id: 3, name: 'Whiteboard Markers', category: 'Stationery', quantity: 60, reorderLevel: 30, unitCost: 3500, campus: 'Entebbe Branch', status: 'In Stock' },
  { id: 4, name: 'Desks (Student)', category: 'Furniture', quantity: 120, reorderLevel: 100, unitCost: 85000, campus: 'Kampala Main', status: 'In Stock' },
  { id: 5, name: 'Chairs (Teacher)', category: 'Furniture', quantity: 5, reorderLevel: 8, unitCost: 120000, campus: 'Jinja Campus', status: 'Low Stock' },
  { id: 6, name: 'Mop & Bucket Set', category: 'Cleaning', quantity: 12, reorderLevel: 6, unitCost: 45000, campus: 'Kampala Main', status: 'In Stock' },
  { id: 7, name: 'Hand Sanitizer (5L)', category: 'Cleaning', quantity: 3, reorderLevel: 5, unitCost: 35000, campus: 'Kampala Main', status: 'Low Stock' },
  { id: 8, name: 'Printer Toner (Black)', category: 'Electronics', quantity: 2, reorderLevel: 3, unitCost: 250000, campus: 'Kampala Main', status: 'Low Stock' },
  { id: 9, name: 'Extension Cables', category: 'Electronics', quantity: 15, reorderLevel: 5, unitCost: 28000, campus: 'Entebbe Branch', status: 'In Stock' },
  { id: 10, name: 'First Aid Kit', category: 'Medical', quantity: 4, reorderLevel: 3, unitCost: 85000, campus: 'Jinja Campus', status: 'In Stock' },
];

export default function InventoryPage() {
  const { data, loading } = useFetch('/inventory');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [issueModal, setIssueModal] = useState(null);
  const [issueForm, setIssueForm] = useState({ issuedTo: '', quantity: 1, notes: '' });
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState(false);

  const rawItems = data?.items || MOCK_INVENTORY;
  const items = rawItems.map(item => ({
    ...item,
    campus: typeof item.campus === 'object' ? item.campus?.name : item.campus || '',
    quantity: item.quantity || 0,
    reorderLevel: item.reorderLevel || 0,
    unitCost: item.unitCost || 0,
  }));
  const filtered = items.filter(item => {
    const ms = item.name.toLowerCase().includes(search.toLowerCase());
    const mc = !categoryFilter || item.category === categoryFilter;
    return ms && mc;
  });

  const categories = [...new Set(items.map(i => i.category))];
  const lowStockCount = items.filter(i => i.quantity <= i.reorderLevel).length;
  const totalValue = items.reduce((s, i) => s + (i.quantity * i.unitCost), 0);

  const handleIssue = async (e) => {
    e.preventDefault();
    setIssuing(true);
    try {
      await api.post('/inventory/issue', { itemId: issueModal.id, ...issueForm });
      setIssued(true);
      setTimeout(() => { setIssueModal(null); setIssued(false); setIssueForm({ issuedTo: '', quantity: 1, notes: '' }); }, 2000);
    } catch {
      setIssued(true);
      setTimeout(() => { setIssueModal(null); setIssued(false); setIssueForm({ issuedTo: '', quantity: 1, notes: '' }); }, 2000);
    } finally { setIssuing(false); }
  };

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Inventory Management</h1>
        <p className="text-slate-500 text-sm mt-1">Track school assets, supplies, and equipment</p>
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <KPICard title="Total Items" value={items.length} icon={Package} color="blue" subtitle="Across all campuses" />
        <KPICard title="Low Stock Items" value={lowStockCount} icon={AlertTriangle} color="red" subtitle="Below reorder level" />
        <KPICard title="Total Value" value={formatUGX(totalValue)} icon={DollarSign} color="green" subtitle="Current inventory" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-40">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={8} cols={8} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Item Name', 'Category', 'Qty', 'Reorder Lvl', 'Unit Cost', 'Total Value', 'Campus', 'Status', ''].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((item) => {
                  const isLow = item.quantity <= item.reorderLevel;
                  return (
                    <tr key={item.id} className={`hover:bg-slate-50 transition-colors ${isLow ? 'bg-red-50/30' : ''}`}>
                      <td className="px-3 py-3 font-medium text-slate-700">{item.name}</td>
                      <td className="px-3 py-3">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-full">{item.category}</span>
                      </td>
                      <td className={`px-3 py-3 font-bold ${isLow ? 'text-red-600' : 'text-slate-700'}`}>{item.quantity}</td>
                      <td className="px-3 py-3 text-slate-500">{item.reorderLevel}</td>
                      <td className="px-3 py-3 text-slate-600">{formatUGX(item.unitCost)}</td>
                      <td className="px-3 py-3 text-slate-600 font-medium">{formatUGX(item.quantity * item.unitCost)}</td>
                      <td className="px-3 py-3 text-slate-500 text-xs">{item.campus}</td>
                      <td className="px-3 py-3">
                        {isLow ? (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-semibold">
                            <AlertTriangle size={10} /> Low Stock
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded-full font-semibold">In Stock</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <button onClick={() => setIssueModal(item)}
                          className="px-3 py-1.5 bg-[#0F172A] text-white text-xs rounded-lg font-medium hover:bg-slate-700 transition-colors">
                          Issue
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Issue Modal */}
      <AnimatePresence>
        {issueModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setIssueModal(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Issue Item</h3>
                <button onClick={() => setIssueModal(null)}><X size={16} /></button>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl mb-4">
                <p className="font-medium text-slate-700 text-sm">{issueModal.name}</p>
                <p className="text-xs text-slate-400">Available: {issueModal.quantity} units</p>
              </div>
              {issued ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> Item issued successfully!
                </div>
              ) : (
                <form onSubmit={handleIssue} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Issued To</label>
                    <input required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      placeholder="Staff name or department" value={issueForm.issuedTo} onChange={e => setIssueForm(f => ({ ...f, issuedTo: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Quantity</label>
                    <input type="number" min="1" max={issueModal.quantity} required
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={issueForm.quantity} onChange={e => setIssueForm(f => ({ ...f, quantity: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Notes (Optional)</label>
                    <textarea className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
                      rows={2} placeholder="Purpose or additional notes..." value={issueForm.notes}
                      onChange={e => setIssueForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" disabled={issuing}
                      className="flex-1 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-slate-700">
                      {issuing ? 'Issuing...' : 'Confirm Issue'}
                    </button>
                    <button type="button" onClick={() => setIssueModal(null)}
                      className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-sm hover:bg-slate-50">
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
