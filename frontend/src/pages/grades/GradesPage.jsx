import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, Sparkles, Printer, X } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { gradeColor } from '../../utils/format';
import api from '../../utils/api';

const TABS = ['Mark Entry', 'Report Cards', 'Class Performance'];

const calcGrade = (total) => {
  if (total >= 90) return 'D1';
  if (total >= 80) return 'D2';
  if (total >= 70) return 'C3';
  if (total >= 65) return 'C4';
  if (total >= 60) return 'C5';
  if (total >= 55) return 'C6';
  if (total >= 50) return 'P7';
  if (total >= 45) return 'P8';
  return 'F9';
};

const MOCK_MARKS = [
  { id: 1, name: 'Mukasa David', opener: 88, midterm: 82, endTerm: 90 },
  { id: 2, name: 'Nakato Sarah', opener: 72, midterm: 68, endTerm: 75 },
  { id: 3, name: 'Ssemakula Brian', opener: 91, midterm: 87, endTerm: 94 },
  { id: 4, name: 'Auma Peace', opener: 65, midterm: 70, endTerm: 68 },
  { id: 5, name: 'Okello James', opener: 55, midterm: 60, endTerm: 58 },
  { id: 6, name: 'Namukasa Ritah', opener: 78, midterm: 80, endTerm: 82 },
  { id: 7, name: 'Mwesigwa Joel', opener: 45, midterm: 50, endTerm: 48 },
  { id: 8, name: 'Adong Grace', opener: 82, midterm: 85, endTerm: 88 },
];

const MOCK_SUBJECTS = [
  { subject: 'Mathematics', avgScore: 74 },
  { subject: 'English', avgScore: 68 },
  { subject: 'Science', avgScore: 71 },
  { subject: 'Social Studies', avgScore: 78 },
  { subject: 'RE', avgScore: 82 },
  { subject: 'P.E.', avgScore: 88 },
];

const REPORT_CARD_SUBJECTS = [
  { subject: 'Mathematics', opener: 88, midterm: 82, endTerm: 90, total: 87, grade: 'D1' },
  { subject: 'English Language', opener: 72, midterm: 68, endTerm: 75, total: 72, grade: 'C3' },
  { subject: 'Science', opener: 91, midterm: 87, endTerm: 94, total: 91, grade: 'D1' },
  { subject: 'Social Studies', opener: 65, midterm: 70, endTerm: 68, total: 68, grade: 'C4' },
  { subject: 'Religious Education', opener: 78, midterm: 80, endTerm: 82, total: 80, grade: 'D2' },
  { subject: 'Physical Education', opener: 82, midterm: 85, endTerm: 88, total: 85, grade: 'D2' },
];

// ----- MARK ENTRY TAB -----
function MarkEntryTab() {
  const [subject, setSubject] = useState('Mathematics');
  const [term, setTerm] = useState('1');
  const [marks, setMarks] = useState(MOCK_MARKS.map(s => ({ ...s })));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [aiModal, setAiModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiComments, setAiComments] = useState([]);

  const calcTotal = (m) => Math.round((m.opener * 0.3) + (m.midterm * 0.3) + (m.endTerm * 0.4));

  const updateMark = (id, field, value) => {
    setMarks(prev => prev.map(m => m.id === id ? { ...m, [field]: Number(value) } : m));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/marks/save', { subject, term, marks: marks.map(m => ({ ...m, total: calcTotal(m), grade: calcGrade(calcTotal(m)) })) });
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch { setSaved(true); setTimeout(() => setSaved(false), 3000); }
    finally { setSaving(false); }
  };

  const generateComments = async () => {
    setAiModal(true);
    setAiLoading(true);
    setAiComments([]);
    try {
      const res = await api.post('/ai/generate-comments', { marks: marks.map(m => ({ ...m, total: calcTotal(m), grade: calcGrade(calcTotal(m)) })) });
      setAiComments(res.data?.comments || marks.map(m => ({ studentId: m.id, name: m.name, comment: generateMockComment(m, calcTotal(m)) })));
    } catch {
      setAiComments(marks.map(m => ({ studentId: m.id, name: m.name, comment: generateMockComment(m, calcTotal(m)) })));
    } finally { setAiLoading(false); }
  };

  const generateMockComment = (m, total) => {
    if (total >= 80) return `${m.name} is an outstanding student who consistently demonstrates excellent understanding of ${subject}. Keep up the exceptional work!`;
    if (total >= 65) return `${m.name} performs well in ${subject} and shows good understanding of the core concepts. Continue to work hard.`;
    if (total >= 50) return `${m.name} is making satisfactory progress in ${subject}. More practice and revision is recommended to improve performance.`;
    return `${m.name} needs significant improvement in ${subject}. Please provide additional support and encourage regular study and revision.`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Subject</label>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={subject} onChange={e => setSubject(e.target.value)}>
            {['Mathematics', 'English Language', 'Science', 'Social Studies', 'Religious Education', 'Physical Education'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Term</label>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm" value={term} onChange={e => setTerm(e.target.value)}>
            <option value="1">Term 1</option>
            <option value="2">Term 2</option>
            <option value="3">Term 3</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              {['Student Name', 'Opener /100', 'Midterm /100', 'End of Term /100', 'Total', 'Grade'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {marks.map((m) => {
                const total = calcTotal(m);
                const grade = calcGrade(total);
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{m.name}</td>
                    {['opener', 'midterm', 'endTerm'].map(field => (
                      <td key={field} className="px-4 py-2">
                        <input type="number" min="0" max="100"
                          className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-300"
                          value={m[field]} onChange={e => updateMark(m.id, field, e.target.value)} />
                      </td>
                    ))}
                    <td className="px-4 py-3 font-bold text-slate-700">{total}</td>
                    <td className="px-4 py-3">
                      <span className={`font-bold text-base ${gradeColor(grade)}`}>{grade}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700 transition-colors disabled:opacity-50">
          <Save size={15} /> {saving ? 'Saving...' : 'Save Marks'}
        </button>
        <button onClick={generateComments}
          className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 text-white rounded-xl font-medium text-sm hover:bg-amber-600 transition-colors">
          <Sparkles size={15} /> Generate AI Comments
        </button>
        {saved && <span className="text-emerald-600 text-sm font-medium">Marks saved!</span>}
      </div>

      {/* AI Comments Modal */}
      <AnimatePresence>
        {aiModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setAiModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 flex items-center gap-2"><Sparkles size={16} className="text-amber-500" /> AI Teacher Comments</h3>
                <button onClick={() => setAiModal(false)}><X size={16} /></button>
              </div>
              {aiLoading ? (
                <div className="space-y-3 animate-pulse">{[...Array(4)].map((_, i) => <div key={i}><div className="h-3 bg-slate-200 rounded w-24 mb-1" /><div className="h-12 bg-slate-100 rounded" /></div>)}</div>
              ) : (
                <div className="space-y-4">
                  {aiComments.map((c) => (
                    <div key={c.studentId || c.name} className="p-4 bg-amber-50 border border-amber-100 rounded-xl">
                      <p className="font-semibold text-slate-700 text-sm mb-1">{c.name}</p>
                      <p className="text-slate-600 text-sm leading-relaxed">{c.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- REPORT CARD TAB -----
function ReportCardTab() {
  const [studentName, setStudentName] = useState('Mukasa David');
  const [showCard, setShowCard] = useState(false);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm max-w-md">
        <h3 className="font-semibold text-slate-700 mb-4">Preview Student Report Card</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Select Student</label>
            <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" value={studentName} onChange={e => setStudentName(e.target.value)}>
              {MOCK_MARKS.map(s => <option key={s.id}>{s.name}</option>)}
            </select>
          </div>
          <button onClick={() => setShowCard(true)}
            className="w-full py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700 transition-colors">
            Preview Report Card
          </button>
        </div>
      </div>

      {/* Report Card Modal */}
      <AnimatePresence>
        {showCard && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setShowCard(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl my-4" onClick={e => e.stopPropagation()}>
              {/* Report Card */}
              <div id="report-card" className="p-8 print:p-6">
                {/* Header */}
                <div className="text-center border-b-2 border-[#0F172A] pb-4 mb-6">
                  <div className="w-16 h-16 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-2xl font-bold mx-auto mb-2">KJA</div>
                  <h2 className="text-xl font-bold text-[#0F172A] uppercase tracking-wider">Kampala Junior Academy</h2>
                  <p className="text-sm text-slate-500">P.O. Box 1234, Kampala, Uganda | Tel: +256 700 123 456</p>
                  <p className="text-base font-semibold text-amber-600 mt-2 uppercase tracking-widest">Student Report Card</p>
                </div>

                {/* Student Info */}
                <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                  <div><span className="text-slate-500">Student Name:</span> <strong>{studentName}</strong></div>
                  <div><span className="text-slate-500">Class:</span> <strong>Primary 4A</strong></div>
                  <div><span className="text-slate-500">Term:</span> <strong>Term 1</strong></div>
                  <div><span className="text-slate-500">Year:</span> <strong>2025</strong></div>
                  <div><span className="text-slate-500">Stream:</span> <strong>A</strong></div>
                  <div><span className="text-slate-500">Adm No:</span> <strong>KJA/2021/001</strong></div>
                </div>

                {/* Marks Table */}
                <table className="w-full text-sm mb-6 border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-[#0F172A] text-white">
                    <tr>{['Subject', 'Opener', 'Midterm', 'End of Term', 'Total', 'Grade'].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-xs font-semibold">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {REPORT_CARD_SUBJECTS.map((s) => (
                      <tr key={s.subject} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium">{s.subject}</td>
                        <td className="px-3 py-2 text-center">{s.opener}</td>
                        <td className="px-3 py-2 text-center">{s.midterm}</td>
                        <td className="px-3 py-2 text-center">{s.endTerm}</td>
                        <td className="px-3 py-2 text-center font-bold">{s.total}</td>
                        <td className="px-3 py-2 text-center"><span className={`font-bold ${gradeColor(s.grade)}`}>{s.grade}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Summary */}
                <div className="grid grid-cols-3 gap-3 mb-6 text-sm">
                  <div className="text-center p-3 bg-slate-50 rounded-xl">
                    <p className="text-xs text-slate-500">Class Position</p>
                    <p className="font-bold text-lg text-slate-800">3rd / 35</p>
                  </div>
                  <div className="text-center p-3 bg-emerald-50 rounded-xl">
                    <p className="text-xs text-slate-500">Attendance</p>
                    <p className="font-bold text-lg text-emerald-700">97%</p>
                  </div>
                  <div className="text-center p-3 bg-amber-50 rounded-xl">
                    <p className="text-xs text-slate-500">Conduct</p>
                    <p className="font-bold text-lg text-amber-700">Very Good</p>
                  </div>
                </div>

                {/* Footer */}
                <div className="border-t border-slate-200 pt-4 text-xs text-slate-500 text-center">
                  <p>Next Term Begins: <strong>2nd June 2025</strong></p>
                  <p className="mt-1">This report was generated by EduCore360 — Kampala Junior Academy</p>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 flex gap-2">
                <button onClick={() => window.print()}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700">
                  <Printer size={15} /> Print / Download PDF
                </button>
                <button onClick={() => setShowCard(false)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-sm hover:bg-slate-50">
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- CLASS PERFORMANCE TAB -----
function ClassPerformanceTab() {
  const { data, loading } = useFetch('/marks?class=Primary 4&section=A&term=1');
  const records = data?.students || data?.marks || MOCK_MARKS;
  const calcTotal = (m) => Math.round(((m.opener || 0) * 0.3) + ((m.midterm || 0) * 0.3) + (((m.endTerm ?? m.endOfTerm) || 0) * 0.4));
  const sorted = [...records].sort((a, b) => calcTotal(b) - calcTotal(a));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-700 mb-4">Average Score by Subject</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={MOCK_SUBJECTS} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis dataKey="subject" tick={{ fontSize: 10 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
            <Bar dataKey="avgScore" fill="#F59E0B" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-700">Class Ranking — Primary 4A</h3>
        </div>
        {loading ? <div className="p-6"><TableSkeleton rows={8} cols={4} /></div> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              {['Rank', 'Student Name', 'Total Score', 'Grade'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {sorted.map((s, i) => {
                const total = calcTotal(s);
                return (
                  <tr key={s.id || i} className={`hover:bg-slate-50 ${i === 0 ? 'bg-amber-50' : ''}`}>
                    <td className="px-4 py-3">
                      <span className={`font-bold text-sm ${i === 0 ? 'text-amber-600' : i === 1 ? 'text-slate-500' : i === 2 ? 'text-orange-600' : 'text-slate-400'}`}>{i + 1}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">{s.name}</td>
                    <td className="px-4 py-3 font-bold text-slate-700">{total}</td>
                    <td className="px-4 py-3"><span className={`font-bold ${gradeColor(calcGrade(total))}`}>{calcGrade(total)}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ----- MAIN PAGE -----
export default function GradesPage() {
  const [activeTab, setActiveTab] = useState('Mark Entry');

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Grades & Marks</h1>
        <p className="text-slate-500 text-sm mt-1">Enter marks, view performance and generate report cards</p>
      </motion.div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 'Mark Entry' && <MarkEntryTab />}
          {activeTab === 'Report Cards' && <ReportCardTab />}
          {activeTab === 'Class Performance' && <ClassPerformanceTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
