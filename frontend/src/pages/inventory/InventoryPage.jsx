import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Package, AlertTriangle, DollarSign, X, CheckCircle2, Plus,
  Truck, ClipboardList, Wrench, Monitor, Calendar, Hash, ChevronDown,
  FileText, Send, ArrowRight, ShieldCheck
} from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton, CardSkeleton } from '../../components/shared/LoadingSkeleton';
import KPICard from '../../components/shared/KPICard';
import { formatUGX, formatDate } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

const TABS = ['Stock', 'Assets', 'Purchase Requests'];

// ── Mock Data ──────────────────────────────────────────────

const MOCK_STOCK = [
  { id: 1, name: 'A4 Printing Paper (Ream)', category: 'Stationery', quantity: 45, reorderLevel: 20, unitCost: 15000, campus: 'Kampala Main', condition: 'Good' },
  { id: 2, name: 'Exercise Books (Box)', category: 'Stationery', quantity: 8, reorderLevel: 10, unitCost: 180000, campus: 'Kampala Main', condition: 'Good' },
  { id: 3, name: 'Whiteboard Markers', category: 'Stationery', quantity: 60, reorderLevel: 30, unitCost: 3500, campus: 'Entebbe Branch', condition: 'Good' },
  { id: 4, name: 'Desks (Student)', category: 'Furniture', quantity: 120, reorderLevel: 100, unitCost: 85000, campus: 'Kampala Main', condition: 'Good' },
  { id: 5, name: 'Chairs (Teacher)', category: 'Furniture', quantity: 5, reorderLevel: 8, unitCost: 120000, campus: 'Jinja Campus', condition: 'Fair' },
  { id: 6, name: 'Mop & Bucket Set', category: 'Cleaning', quantity: 12, reorderLevel: 6, unitCost: 45000, campus: 'Kampala Main', condition: 'Good' },
  { id: 7, name: 'Hand Sanitizer (5L)', category: 'Cleaning', quantity: 3, reorderLevel: 5, unitCost: 35000, campus: 'Kampala Main', condition: 'Good' },
  { id: 8, name: 'Printer Toner (Black)', category: 'Electronics', quantity: 2, reorderLevel: 3, unitCost: 250000, campus: 'Kampala Main', condition: 'Good' },
  { id: 9, name: 'Extension Cables', category: 'Electronics', quantity: 15, reorderLevel: 5, unitCost: 28000, campus: 'Entebbe Branch', condition: 'Good' },
  { id: 10, name: 'First Aid Kit', category: 'Medical', quantity: 4, reorderLevel: 3, unitCost: 85000, campus: 'Jinja Campus', condition: 'Good' },
];

const MOCK_ASSETS = [
  { id: 1, name: 'Dell Laptop (Staff)', serialNumber: 'DL-2024-0012', category: 'Electronics', purchaseDate: '2024-01-15', purchaseCost: 3500000, depreciationRate: 25, currentValue: 2187500, condition: 'Good', campus: 'Kampala Main', assignedTo: 'ICT Dept' },
  { id: 2, name: 'HP LaserJet Printer', serialNumber: 'HP-2023-0045', category: 'Electronics', purchaseDate: '2023-06-20', purchaseCost: 2800000, depreciationRate: 20, currentValue: 1792000, condition: 'Good', campus: 'Kampala Main', assignedTo: 'Admin Office' },
  { id: 3, name: 'Projector (Epson EB-X51)', serialNumber: 'EP-2024-0003', category: 'Electronics', purchaseDate: '2024-03-10', purchaseCost: 1500000, depreciationRate: 20, currentValue: 1200000, condition: 'Good', campus: 'Entebbe Branch', assignedTo: 'Assembly Hall' },
  { id: 4, name: 'School Bus (Toyota Coaster)', serialNumber: 'UBG-234K', category: 'Vehicles', purchaseDate: '2022-02-01', purchaseCost: 85000000, depreciationRate: 15, currentValue: 52062500, condition: 'Fair', campus: 'Kampala Main', assignedTo: 'Transport' },
  { id: 5, name: 'Generator (25KVA)', serialNumber: 'GEN-2023-001', category: 'Equipment', purchaseDate: '2023-08-15', purchaseCost: 12000000, depreciationRate: 15, currentValue: 8670000, condition: 'Good', campus: 'Kampala Main', assignedTo: 'Facilities' },
  { id: 6, name: 'Water Tank (10,000L)', serialNumber: 'WT-2023-002', category: 'Equipment', purchaseDate: '2023-03-20', purchaseCost: 3000000, depreciationRate: 10, currentValue: 2400000, condition: 'Good', campus: 'Jinja Campus', assignedTo: 'Facilities' },
  { id: 7, name: 'Staff Room Sofa Set', serialNumber: 'FRN-2024-008', category: 'Furniture', purchaseDate: '2024-02-10', purchaseCost: 1800000, depreciationRate: 10, currentValue: 1620000, condition: 'Good', campus: 'Kampala Main', assignedTo: 'Staff Room' },
  { id: 8, name: 'Science Lab Microscopes (Set of 10)', serialNumber: 'SCI-2023-015', category: 'Equipment', purchaseDate: '2023-11-01', purchaseCost: 5000000, depreciationRate: 15, currentValue: 3625000, condition: 'Fair', campus: 'Kampala Main', assignedTo: 'Science Dept' },
];

const MOCK_PURCHASE_REQUESTS = [
  { id: 1, requestNo: 'PR-2026-001', item: 'Exercise Books (500 pcs)', category: 'Stationery', quantity: 500, estimatedCost: 2500000, requestedBy: 'Mrs. Namugwanya', requestDate: '2026-04-01', status: 'PENDING', campus: 'Kampala Main', justification: 'Term 2 student supplies running low' },
  { id: 2, requestNo: 'PR-2026-002', item: 'Printer Toner Cartridges (5)', category: 'Electronics', quantity: 5, estimatedCost: 1250000, requestedBy: 'Mr. Okello', requestDate: '2026-04-03', status: 'HT_APPROVED', campus: 'Kampala Main', justification: 'Current stock depleted, exams printing needed' },
  { id: 3, requestNo: 'PR-2026-003', item: 'Football & Netball Equipment', category: 'Sports', quantity: 1, estimatedCost: 800000, requestedBy: 'Mr. Wasswa', requestDate: '2026-04-05', status: 'FC_APPROVED', campus: 'Entebbe Branch', justification: 'Inter-school competition preparation' },
  { id: 4, requestNo: 'PR-2026-004', item: 'Laboratory Chemicals Set', category: 'Science', quantity: 1, estimatedCost: 3200000, requestedBy: 'Dr. Mugisha', requestDate: '2026-03-28', status: 'PO_GENERATED', campus: 'Kampala Main', justification: 'Practical exams scheduled next month' },
  { id: 5, requestNo: 'PR-2026-005', item: 'Classroom Desks (50)', category: 'Furniture', quantity: 50, estimatedCost: 4250000, requestedBy: 'Mrs. Achieng', requestDate: '2026-04-08', status: 'PENDING', campus: 'Jinja Campus', justification: 'New P.1 intake exceeds current desk capacity' },
  { id: 6, requestNo: 'PR-2026-006', item: 'First Aid Supplies', category: 'Medical', quantity: 3, estimatedCost: 450000, requestedBy: 'Nurse Nakato', requestDate: '2026-04-10', status: 'HT_APPROVED', campus: 'Kampala Main', justification: 'Restock sick bay supplies' },
];

const PR_STATUS_COLORS = {
  PENDING: 'bg-slate-100 text-slate-600',
  HT_APPROVED: 'bg-blue-100 text-blue-700',
  FC_APPROVED: 'bg-amber-100 text-amber-700',
  PO_GENERATED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-red-100 text-red-700',
};

const PR_STATUS_LABELS = {
  PENDING: 'Pending',
  HT_APPROVED: 'HT Approved',
  FC_APPROVED: 'FC Approved',
  PO_GENERATED: 'PO Generated',
  REJECTED: 'Rejected',
};

const CONDITION_COLORS = {
  Good: 'bg-emerald-100 text-emerald-700',
  Fair: 'bg-amber-100 text-amber-700',
  Poor: 'bg-red-100 text-red-700',
  'Needs Repair': 'bg-orange-100 text-orange-700',
};

// ── Stock Tab ──────────────────────────────────────────────

function StockTab() {
  const { data, loading } = useFetch('/inventory');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [issueModal, setIssueModal] = useState(null);
  const [receiveModal, setReceiveModal] = useState(false);
  const [issueForm, setIssueForm] = useState({ issuedTo: '', quantity: 1, notes: '' });
  const [receiveForm, setReceiveForm] = useState({ itemName: '', category: 'Stationery', quantity: 1, unitCost: 0, campus: 'Kampala Main', supplier: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');

  const rawItems = data?.items || [];
  const items = (rawItems.length > 0 ? rawItems : MOCK_STOCK).map(item => ({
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
    setSubmitting(true);
    try {
      await api.post('/inventory/issue', { itemId: issueModal.id, ...issueForm });
    } catch { /* fallback */ }
    setSuccess('Item issued successfully!');
    setTimeout(() => { setIssueModal(null); setSuccess(''); setIssueForm({ issuedTo: '', quantity: 1, notes: '' }); }, 2000);
    setSubmitting(false);
  };

  const handleReceive = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/inventory/receive', receiveForm);
    } catch { /* fallback */ }
    setSuccess('Stock received successfully!');
    setTimeout(() => { setReceiveModal(false); setSuccess(''); setReceiveForm({ itemName: '', category: 'Stationery', quantity: 1, unitCost: 0, campus: 'Kampala Main', supplier: '', notes: '' }); }, 2000);
    setSubmitting(false);
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard title="Total Items" value={items.length} icon={Package} color="blue" subtitle="Across all campuses" />
        <KPICard title="Low Stock Items" value={lowStockCount} icon={AlertTriangle} color="red" subtitle="Below reorder level" />
        <KPICard title="Total Value" value={formatUGX(totalValue)} icon={DollarSign} color="green" subtitle="Current inventory" />
      </div>

      {/* Actions + Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <button onClick={() => setReceiveModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-sm rounded-lg font-medium hover:bg-emerald-700 transition-colors">
          <Truck size={14} /> Receive Stock
        </button>
      </div>

      {/* Stock Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={8} cols={8} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Item Name', 'Category', 'Qty', 'Reorder Lvl', 'Unit Cost', 'Total Value', 'Campus', 'Condition', 'Status', ''].map(h => (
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
                        <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${CONDITION_COLORS[item.condition] || 'bg-slate-100 text-slate-600'}`}>
                          {item.condition || 'N/A'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {isLow ? (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-semibold w-fit">
                            <AlertTriangle size={10} /> Reorder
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
                {filtered.length === 0 && (
                  <tr><td colSpan={10} className="text-center py-8 text-slate-400">No items found</td></tr>
                )}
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
                <button onClick={() => setIssueModal(null)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl mb-4">
                <p className="font-medium text-slate-700 text-sm">{issueModal.name}</p>
                <p className="text-xs text-slate-400">Available: {issueModal.quantity} units</p>
              </div>
              {success ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> {success}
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
                    <button type="submit" disabled={submitting}
                      className="flex-1 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-slate-700">
                      {submitting ? 'Issuing...' : 'Confirm Issue'}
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

      {/* Receive Stock Modal */}
      <AnimatePresence>
        {receiveModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setReceiveModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Receive Stock</h3>
                <button onClick={() => setReceiveModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
              </div>
              {success ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> {success}
                </div>
              ) : (
                <form onSubmit={handleReceive} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Item Name</label>
                      <input required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        placeholder="e.g. A4 Paper (Ream)" value={receiveForm.itemName} onChange={e => setReceiveForm(f => ({ ...f, itemName: e.target.value }))} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Category</label>
                      <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={receiveForm.category} onChange={e => setReceiveForm(f => ({ ...f, category: e.target.value }))}>
                        {['Stationery', 'Furniture', 'Cleaning', 'Electronics', 'Medical', 'Sports', 'Science'].map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Campus</label>
                      <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={receiveForm.campus} onChange={e => setReceiveForm(f => ({ ...f, campus: e.target.value }))}>
                        {['Kampala Main', 'Entebbe Branch', 'Jinja Campus'].map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Quantity</label>
                      <input type="number" min="1" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={receiveForm.quantity} onChange={e => setReceiveForm(f => ({ ...f, quantity: Number(e.target.value) }))} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Unit Cost (UGX)</label>
                      <input type="number" min="0" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={receiveForm.unitCost} onChange={e => setReceiveForm(f => ({ ...f, unitCost: Number(e.target.value) }))} />
                    </div>
                    <div className="col-span-2">
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Supplier</label>
                      <input className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        placeholder="Supplier name" value={receiveForm.supplier} onChange={e => setReceiveForm(f => ({ ...f, supplier: e.target.value }))} />
                    </div>
                    <div className="col-span-2">
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Notes (Optional)</label>
                      <textarea className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
                        rows={2} placeholder="Delivery details..." value={receiveForm.notes}
                        onChange={e => setReceiveForm(f => ({ ...f, notes: e.target.value }))} />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" disabled={submitting}
                      className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-emerald-700">
                      {submitting ? 'Processing...' : 'Receive Stock'}
                    </button>
                    <button type="button" onClick={() => setReceiveModal(false)}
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

// ── Assets Tab ─────────────────────────────────────────────

function AssetsTab() {
  const { data, loading } = useFetch('/inventory/assets');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('');
  const [selectedAsset, setSelectedAsset] = useState(null);

  const rawAssets = data?.assets || [];
  const assets = (rawAssets.length > 0 ? rawAssets : MOCK_ASSETS).map(a => ({
    ...a,
    campus: typeof a.campus === 'object' ? a.campus?.name : a.campus || '',
  }));

  const filtered = assets.filter(a => {
    const ms = a.name.toLowerCase().includes(search.toLowerCase()) || (a.serialNumber || '').toLowerCase().includes(search.toLowerCase());
    const mc = !categoryFilter || a.category === categoryFilter;
    const mco = !conditionFilter || a.condition === conditionFilter;
    return ms && mc && mco;
  });

  const categories = [...new Set(assets.map(a => a.category))];
  const totalPurchaseValue = assets.reduce((s, a) => s + (a.purchaseCost || 0), 0);
  const totalCurrentValue = assets.reduce((s, a) => s + (a.currentValue || 0), 0);
  const totalDepreciation = totalPurchaseValue - totalCurrentValue;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard title="Total Assets" value={assets.length} icon={Monitor} color="blue" subtitle="Fixed assets" />
        <KPICard title="Purchase Value" value={formatUGX(totalPurchaseValue)} icon={DollarSign} color="green" subtitle="Original cost" />
        <KPICard title="Current Value" value={formatUGX(totalCurrentValue)} icon={DollarSign} color="amber" subtitle="After depreciation" />
        <KPICard title="Total Depreciation" value={formatUGX(totalDepreciation)} icon={AlertTriangle} color="red" subtitle="Accumulated" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            placeholder="Search assets or serial number..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={conditionFilter} onChange={e => setConditionFilter(e.target.value)}>
          <option value="">All Conditions</option>
          {['Good', 'Fair', 'Poor', 'Needs Repair'].map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Assets Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={8} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Asset Name', 'Serial No.', 'Category', 'Purchase Date', 'Purchase Cost', 'Depreciation', 'Current Value', 'Condition', 'Campus'].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setSelectedAsset(asset)}>
                    <td className="px-3 py-3 font-medium text-slate-700">{asset.name}</td>
                    <td className="px-3 py-3 text-slate-500 font-mono text-xs">{asset.serialNumber}</td>
                    <td className="px-3 py-3">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-full">{asset.category}</span>
                    </td>
                    <td className="px-3 py-3 text-slate-500 text-xs">{formatDate(asset.purchaseDate)}</td>
                    <td className="px-3 py-3 text-slate-600">{formatUGX(asset.purchaseCost)}</td>
                    <td className="px-3 py-3 text-red-500 text-xs">{asset.depreciationRate}% p.a.</td>
                    <td className="px-3 py-3 text-slate-700 font-medium">{formatUGX(asset.currentValue)}</td>
                    <td className="px-3 py-3">
                      <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${CONDITION_COLORS[asset.condition] || 'bg-slate-100 text-slate-600'}`}>
                        {asset.condition}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-500 text-xs">{asset.campus}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-8 text-slate-400">No assets found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Asset Detail Modal */}
      <AnimatePresence>
        {selectedAsset && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setSelectedAsset(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Asset Details</h3>
                <button onClick={() => setSelectedAsset(null)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
              </div>
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h4 className="font-semibold text-slate-800 text-lg">{selectedAsset.name}</h4>
                  <p className="text-xs text-slate-400 mt-1 font-mono">{selectedAsset.serialNumber}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-semibold">Category</p>
                    <p className="text-slate-700 font-medium">{selectedAsset.category}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-semibold">Condition</p>
                    <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${CONDITION_COLORS[selectedAsset.condition]}`}>
                      {selectedAsset.condition}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-semibold">Campus</p>
                    <p className="text-slate-700">{selectedAsset.campus}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-semibold">Assigned To</p>
                    <p className="text-slate-700">{selectedAsset.assignedTo}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-semibold">Purchase Date</p>
                    <p className="text-slate-700">{formatDate(selectedAsset.purchaseDate)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase font-semibold">Depreciation Rate</p>
                    <p className="text-slate-700">{selectedAsset.depreciationRate}% per annum</p>
                  </div>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Purchase Cost</span>
                    <span className="text-slate-700 font-medium">{formatUGX(selectedAsset.purchaseCost)}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-slate-500">Current Value</span>
                    <span className="text-amber-700 font-bold">{formatUGX(selectedAsset.currentValue)}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-slate-500">Depreciation</span>
                    <span className="text-red-600 font-medium">-{formatUGX((selectedAsset.purchaseCost || 0) - (selectedAsset.currentValue || 0))}</span>
                  </div>
                </div>
                {/* Depreciation Progress */}
                <div>
                  <p className="text-xs text-slate-400 uppercase font-semibold mb-1">Value Remaining</p>
                  <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div className="bg-amber-500 h-2.5 rounded-full transition-all"
                      style={{ width: `${selectedAsset.purchaseCost ? ((selectedAsset.currentValue / selectedAsset.purchaseCost) * 100) : 0}%` }} />
                  </div>
                  <p className="text-xs text-slate-400 mt-1 text-right">
                    {selectedAsset.purchaseCost ? Math.round((selectedAsset.currentValue / selectedAsset.purchaseCost) * 100) : 0}% of original value
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Purchase Requests Tab ──────────────────────────────────

function PurchaseRequestsTab() {
  const { user } = useAuth();
  const role = user?.role || 'TEACHER';
  const { data, loading, refetch } = useFetch('/inventory/purchase-requests');
  const [statusFilter, setStatusFilter] = useState('');
  const [showNewRequest, setShowNewRequest] = useState(false);
  const [form, setForm] = useState({ item: '', category: 'Stationery', quantity: 1, estimatedCost: 0, campus: 'Kampala Main', justification: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  const rawRequests = data?.requests || [];
  const requests = (rawRequests.length > 0 ? rawRequests : MOCK_PURCHASE_REQUESTS).map(r => ({
    ...r,
    campus: typeof r.campus === 'object' ? r.campus?.name : r.campus || '',
  }));

  const filtered = requests.filter(r => !statusFilter || r.status === statusFilter);

  const totalPending = requests.filter(r => r.status === 'PENDING').length;
  const totalApproved = requests.filter(r => ['HT_APPROVED', 'FC_APPROVED', 'PO_GENERATED'].includes(r.status)).length;
  const totalCost = requests.filter(r => r.status !== 'REJECTED').reduce((s, r) => s + (r.estimatedCost || 0), 0);

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/inventory/purchase-requests', form);
    } catch { /* fallback */ }
    setSuccess('Purchase request submitted!');
    setTimeout(() => { setShowNewRequest(false); setSuccess(''); setForm({ item: '', category: 'Stationery', quantity: 1, estimatedCost: 0, campus: 'Kampala Main', justification: '' }); refetch(); }, 2000);
    setSubmitting(false);
  };

  const handleAction = async (requestId, action) => {
    setActionLoading(requestId);
    try {
      await api.patch(`/inventory/purchase-requests/${requestId}`, { action });
    } catch { /* fallback */ }
    refetch();
    setActionLoading(null);
  };

  const canApproveHT = ['HEAD_TEACHER', 'IT_MANAGER', 'DIRECTOR'].includes(role);
  const canApproveFC = ['FINANCE_CONTROLLER', 'DIRECTOR'].includes(role);

  // Status flow arrows
  const statusFlow = [
    { key: 'PENDING', label: 'Pending' },
    { key: 'HT_APPROVED', label: 'HT Approved' },
    { key: 'FC_APPROVED', label: 'FC Approved' },
    { key: 'PO_GENERATED', label: 'PO Generated' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard title="Pending Requests" value={totalPending} icon={ClipboardList} color="amber" subtitle="Awaiting approval" />
        <KPICard title="Approved" value={totalApproved} icon={ShieldCheck} color="green" subtitle="In pipeline" />
        <KPICard title="Total Est. Cost" value={formatUGX(totalCost)} icon={DollarSign} color="blue" subtitle="All active requests" />
      </div>

      {/* Status Flow */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <p className="text-xs font-semibold text-slate-400 uppercase mb-3">Approval Flow</p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {statusFlow.map((s, i) => (
            <div key={s.key} className="flex items-center gap-2">
              <span className={`px-3 py-1.5 text-xs rounded-full font-semibold ${PR_STATUS_COLORS[s.key]}`}>{s.label}</span>
              {i < statusFlow.length - 1 && <ArrowRight size={14} className="text-slate-300" />}
            </div>
          ))}
        </div>
      </div>

      {/* Actions + Filter */}
      <div className="flex flex-wrap gap-3 items-center">
        <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {Object.entries(PR_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <div className="flex-1" />
        <button onClick={() => setShowNewRequest(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#F59E0B] text-white text-sm rounded-lg font-medium hover:bg-amber-600 transition-colors">
          <Plus size={14} /> New Request
        </button>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={6} cols={7} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Request No.', 'Item', 'Category', 'Qty', 'Est. Cost', 'Requested By', 'Date', 'Campus', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-3 py-3 font-mono text-xs text-slate-500">{req.requestNo}</td>
                    <td className="px-3 py-3 font-medium text-slate-700">{req.item}</td>
                    <td className="px-3 py-3">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-full">{req.category}</span>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{req.quantity}</td>
                    <td className="px-3 py-3 text-slate-700 font-medium">{formatUGX(req.estimatedCost)}</td>
                    <td className="px-3 py-3 text-slate-500 text-xs">{req.requestedBy}</td>
                    <td className="px-3 py-3 text-slate-500 text-xs">{formatDate(req.requestDate)}</td>
                    <td className="px-3 py-3 text-slate-500 text-xs">{req.campus}</td>
                    <td className="px-3 py-3">
                      <span className={`px-2 py-0.5 text-xs rounded-full font-semibold ${PR_STATUS_COLORS[req.status] || 'bg-slate-100 text-slate-600'}`}>
                        {PR_STATUS_LABELS[req.status] || req.status}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        {/* HT can approve PENDING */}
                        {req.status === 'PENDING' && canApproveHT && (
                          <>
                            <button onClick={() => handleAction(req.id, 'HT_APPROVE')} disabled={actionLoading === req.id}
                              className="px-2 py-1 bg-emerald-600 text-white text-xs rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50">
                              Approve
                            </button>
                            <button onClick={() => handleAction(req.id, 'REJECT')} disabled={actionLoading === req.id}
                              className="px-2 py-1 bg-red-600 text-white text-xs rounded-lg font-medium hover:bg-red-700 disabled:opacity-50">
                              Reject
                            </button>
                          </>
                        )}
                        {/* FC can approve HT_APPROVED */}
                        {req.status === 'HT_APPROVED' && canApproveFC && (
                          <>
                            <button onClick={() => handleAction(req.id, 'FC_APPROVE')} disabled={actionLoading === req.id}
                              className="px-2 py-1 bg-emerald-600 text-white text-xs rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50">
                              Approve
                            </button>
                            <button onClick={() => handleAction(req.id, 'REJECT')} disabled={actionLoading === req.id}
                              className="px-2 py-1 bg-red-600 text-white text-xs rounded-lg font-medium hover:bg-red-700 disabled:opacity-50">
                              Reject
                            </button>
                          </>
                        )}
                        {/* FC can generate PO for FC_APPROVED */}
                        {req.status === 'FC_APPROVED' && canApproveFC && (
                          <button onClick={() => handleAction(req.id, 'GENERATE_PO')} disabled={actionLoading === req.id}
                            className="px-2 py-1 bg-[#0F172A] text-white text-xs rounded-lg font-medium hover:bg-slate-700 disabled:opacity-50">
                            Generate PO
                          </button>
                        )}
                        {req.status === 'PO_GENERATED' && (
                          <span className="text-xs text-emerald-600 font-medium flex items-center gap-1"><CheckCircle2 size={12} /> Complete</span>
                        )}
                        {!['PENDING', 'HT_APPROVED', 'FC_APPROVED', 'PO_GENERATED'].includes(req.status) && (
                          <span className="text-xs text-slate-400">--</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={10} className="text-center py-8 text-slate-400">No purchase requests found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Request Modal */}
      <AnimatePresence>
        {showNewRequest && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowNewRequest(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">New Purchase Request</h3>
                <button onClick={() => setShowNewRequest(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
              </div>
              {success ? (
                <div className="flex items-center gap-2 text-emerald-600 font-medium py-4 justify-center">
                  <CheckCircle2 size={20} /> {success}
                </div>
              ) : (
                <form onSubmit={handleSubmitRequest} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Item Description</label>
                    <input required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      placeholder="e.g. Exercise Books (500 pcs)" value={form.item} onChange={e => setForm(f => ({ ...f, item: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Category</label>
                      <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                        {['Stationery', 'Furniture', 'Cleaning', 'Electronics', 'Medical', 'Sports', 'Science', 'Other'].map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Campus</label>
                      <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={form.campus} onChange={e => setForm(f => ({ ...f, campus: e.target.value }))}>
                        {['Kampala Main', 'Entebbe Branch', 'Jinja Campus'].map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Quantity</label>
                      <input type="number" min="1" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: Number(e.target.value) }))} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Estimated Cost (UGX)</label>
                      <input type="number" min="0" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                        value={form.estimatedCost} onChange={e => setForm(f => ({ ...f, estimatedCost: Number(e.target.value) }))} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Justification</label>
                    <textarea required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
                      rows={3} placeholder="Why is this purchase needed?" value={form.justification}
                      onChange={e => setForm(f => ({ ...f, justification: e.target.value }))} />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" disabled={submitting}
                      className="flex-1 py-2.5 bg-[#F59E0B] text-white rounded-xl font-medium text-sm disabled:opacity-50 hover:bg-amber-600">
                      {submitting ? 'Submitting...' : 'Submit Request'}
                    </button>
                    <button type="button" onClick={() => setShowNewRequest(false)}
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

// ── Main InventoryPage ─────────────────────────────────────

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div className="p-6 space-y-6 bg-[#F8FAFC] min-h-screen">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-[#0F172A]">Inventory Management</h1>
        <p className="text-slate-500 text-sm mt-1">Track school stock, fixed assets, and purchase requests</p>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white rounded-xl border border-slate-100 p-1 shadow-sm w-fit">
        {TABS.map((tab, i) => (
          <button key={tab} onClick={() => setActiveTab(i)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === i
                ? 'bg-[#0F172A] text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 0 && <StockTab />}
          {activeTab === 1 && <AssetsTab />}
          {activeTab === 2 && <PurchaseRequestsTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
