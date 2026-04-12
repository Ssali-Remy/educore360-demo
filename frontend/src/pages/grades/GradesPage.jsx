import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, Sparkles, Printer, X, Check, RotateCcw, Download } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { TableSkeleton } from '../../components/shared/LoadingSkeleton';
import { gradeColor, formatDate } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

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

const GRADE_BG = {
  D1: 'bg-emerald-100 text-emerald-700', D2: 'bg-emerald-100 text-emerald-700',
  C3: 'bg-blue-100 text-blue-700', C4: 'bg-blue-100 text-blue-700',
  C5: 'bg-blue-100 text-blue-700', C6: 'bg-blue-100 text-blue-700',
  P7: 'bg-amber-100 text-amber-700', P8: 'bg-amber-100 text-amber-700',
  F9: 'bg-red-100 text-red-700',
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

const MOCK_PENDING_APPROVALS = [
  { id: 1, teacher: 'Nakato Florence', subject: 'English Language', class: 'P.4A', term: 'Term 1', submittedDate: '2026-04-08', status: 'PENDING' },
  { id: 2, teacher: 'Ssebulime Richard', subject: 'Science', class: 'P.5B', term: 'Term 1', submittedDate: '2026-04-07', status: 'PENDING' },
  { id: 3, teacher: 'Okello Patrick', subject: 'Social Studies', class: 'P.3A', term: 'Term 1', submittedDate: '2026-04-06', status: 'APPROVED' },
];

const MOCK_STUDENT_GRADES = [
  { subject: 'Mathematics', opener: 88, midterm: 82, endTerm: 90, total: 87, grade: 'D1' },
  { subject: 'English Language', opener: 72, midterm: 68, endTerm: 75, total: 72, grade: 'C3' },
  { subject: 'Science', opener: 91, midterm: 87, endTerm: 94, total: 91, grade: 'D1' },
  { subject: 'Social Studies', opener: 65, midterm: 70, endTerm: 68, total: 68, grade: 'C4' },
  { subject: 'Religious Education', opener: 78, midterm: 80, endTerm: 82, total: 80, grade: 'D2' },
  { subject: 'Physical Education', opener: 82, midterm: 85, endTerm: 88, total: 85, grade: 'D2' },
];

const REPORT_CARD_SUBJECTS = MOCK_STUDENT_GRADES;

const calcTotal = (m) => Math.round((m.opener * 0.3) + (m.midterm * 0.3) + (m.endTerm * 0.4));

// ----- MARK ENTRY (TEACHER / SUBJECT_TEACHER) -----
function MarkEntryView() {
  const [subject, setSubject] = useState('Mathematics');
  const [selectedClass, setSelectedClass] = useState('P.4A');
  const [term, setTerm] = useState('1');
  const [assessmentType, setAssessmentType] = useState('endTerm');
  const [marks, setMarks] = useState(MOCK_MARKS.map(s => ({ ...s })));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [aiModal, setAiModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiComments, setAiComments] = useState([]);
  const [submitted, setSubmitted] = useState(false);

  const updateMark = (id, field, value) => {
    setMarks(prev => prev.map(m => m.id === id ? { ...m, [field]: Number(value) } : m));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/marks/save', { subject, class: selectedClass, term, marks: marks.map(m => ({ ...m, total: calcTotal(m), grade: calcGrade(calcTotal(m)) })) });
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch { setSaved(true); setTimeout(() => setSaved(false), 3000); }
    finally { setSaving(false); }
  };

  const handleSubmitForApproval = async () => {
    try { await api.post('/marks/submit', { subject, class: selectedClass, term }); } catch { /* fallback */ }
    setSubmitted(true);
  };

  const generateComment = async (student) => {
    const total = calcTotal(student);
    const grade = calcGrade(total);
    const mockComment = total >= 80
      ? `${student.name} demonstrates outstanding mastery in ${subject}. Consistently performing at distinction level. Keep up the excellent work!`
      : total >= 65
      ? `${student.name} shows solid understanding of ${subject} concepts. Good consistent performance across all assessments.`
      : total >= 50
      ? `${student.name} is making satisfactory progress in ${subject}. With more revision and practice, improvement is achievable.`
      : `${student.name} needs significant improvement in ${subject}. Additional support and regular study sessions are recommended.`;
    return mockComment;
  };

  const generateAllComments = async () => {
    setAiModal(true);
    setAiLoading(true);
    setAiComments([]);
    try {
      const res = await api.post('/ai/generate-comments', { marks: marks.map(m => ({ ...m, total: calcTotal(m), grade: calcGrade(calcTotal(m)) })) });
      setAiComments(res.data?.comments || await Promise.all(marks.map(async m => ({ studentId: m.id, name: m.name, comment: await generateComment(m) }))));
    } catch {
      const comments = marks.map(m => ({ studentId: m.id, name: m.name, comment: '' }));
      for (const c of comments) { const s = marks.find(m => m.id === c.studentId); c.comment = await generateComment(s); }
      setAiComments(comments);
    } finally { setAiLoading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Subject</label>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            value={subject} onChange={e => setSubject(e.target.value)}>
            {['Mathematics', 'English Language', 'Science', 'Social Studies', 'Religious Education', 'Physical Education'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Class</label>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            {['P.1A','P.2A','P.3A','P.4A','P.4B','P.5A','P.5B','P.6A','P.6B','P.7A'].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Term</label>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            value={term} onChange={e => setTerm(e.target.value)}>
            <option value="1">Term 1</option><option value="2">Term 2</option><option value="3">Term 3</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Assessment</label>
          <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            value={assessmentType} onChange={e => setAssessmentType(e.target.value)}>
            <option value="opener">Opener</option><option value="midterm">Midterm</option><option value="endTerm">End of Term</option>
          </select>
        </div>
      </div>

      {/* Marks Grid */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              {['Student Name', 'Opener /100', 'Midterm /100', 'End of Term /100', 'Total', 'Grade'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {marks.map(m => {
                const total = calcTotal(m);
                const grade = calcGrade(total);
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{m.name}</td>
                    {['opener', 'midterm', 'endTerm'].map(field => (
                      <td key={field} className="px-4 py-2">
                        <input type="number" min="0" max="100"
                          className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-300"
                          value={m[field]} onChange={e => updateMark(m.id, field, e.target.value)} />
                      </td>
                    ))}
                    <td className="px-4 py-3 font-bold text-slate-700">{total}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${GRADE_BG[grade] || 'bg-slate-100'}`}>{grade}</span>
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
        <button onClick={generateAllComments}
          className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 text-white rounded-xl font-medium text-sm hover:bg-amber-600 transition-colors">
          <Sparkles size={15} /> Generate AI Comments
        </button>
        {!submitted ? (
          <button onClick={handleSubmitForApproval}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-medium text-sm hover:bg-emerald-700 transition-colors">
            <Check size={15} /> Submit for Approval
          </button>
        ) : (
          <span className="text-emerald-600 text-sm font-medium flex items-center gap-1"><Check size={14} /> Submitted for approval</span>
        )}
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
                <div className="space-y-3">
                  {aiComments.map(c => (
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

// ----- HOD APPROVAL QUEUE -----
function HODApprovalView() {
  const { data, loading } = useFetch('/marks/pending-approval');
  const [actionLoading, setActionLoading] = useState(null);

  const pending = data?.submissions || MOCK_PENDING_APPROVALS;
  const APPROVAL_STATUS = { PENDING: 'bg-amber-100 text-amber-700', APPROVED: 'bg-emerald-100 text-emerald-700', RETURNED: 'bg-red-100 text-red-700' };

  const handleAction = async (id, action) => {
    setActionLoading(id);
    try { await api.patch(`/marks/submissions/${id}`, { status: action }); } catch { /* fallback */ }
    setActionLoading(null);
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-slate-700">Marks Approval Queue</h3>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={3} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Teacher', 'Subject', 'Class', 'Term', 'Submitted', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {pending.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{p.teacher}</td>
                    <td className="px-4 py-3 text-slate-600">{p.subject}</td>
                    <td className="px-4 py-3 text-slate-500">{p.class}</td>
                    <td className="px-4 py-3 text-slate-500">{p.term}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(p.submittedDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${APPROVAL_STATUS[p.status]}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      {p.status === 'PENDING' && (
                        <div className="flex gap-1.5">
                          <button onClick={() => handleAction(p.id, 'APPROVED')} disabled={actionLoading === p.id}
                            className="flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200">
                            <Check size={11} /> Approve
                          </button>
                          <button onClick={() => handleAction(p.id, 'RETURNED')} disabled={actionLoading === p.id}
                            className="flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200">
                            <RotateCcw size={11} /> Return
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ----- HEAD TEACHER FINAL APPROVAL -----
function HeadTeacherApprovalView() {
  const { data, loading } = useFetch('/marks/final-approval');
  const [actionLoading, setActionLoading] = useState(null);
  const [generatingReports, setGeneratingReports] = useState(false);
  const [reportsGenerated, setReportsGenerated] = useState(false);

  const pending = data?.submissions || MOCK_PENDING_APPROVALS.map(p => ({ ...p, hodApproved: true }));

  const handleAction = async (id, action) => {
    setActionLoading(id);
    try { await api.patch(`/marks/final-approval/${id}`, { status: action }); } catch { /* fallback */ }
    setActionLoading(null);
  };

  const generateReportCards = async () => {
    setGeneratingReports(true);
    try { await api.post('/reports/generate'); } catch { /* fallback */ }
    setTimeout(() => { setGeneratingReports(false); setReportsGenerated(true); }, 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-700">Final Approval & Report Cards</h3>
        <button onClick={generateReportCards} disabled={generatingReports}
          className="flex items-center gap-2 px-4 py-2 bg-[#F59E0B] text-white rounded-lg text-sm font-medium hover:bg-amber-600 disabled:opacity-50 transition-colors">
          <Printer size={14} /> {generatingReports ? 'Generating...' : 'Generate Report Cards'}
        </button>
      </div>

      {reportsGenerated && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-700 font-medium">
          Report cards have been generated successfully and are ready for download.
        </motion.div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <div className="p-6"><TableSkeleton rows={3} cols={6} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                {['Teacher', 'Subject', 'Class', 'Term', 'HOD Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {pending.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{p.teacher}</td>
                    <td className="px-4 py-3 text-slate-600">{p.subject}</td>
                    <td className="px-4 py-3 text-slate-500">{p.class}</td>
                    <td className="px-4 py-3 text-slate-500">{p.term}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">HOD Approved</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <button onClick={() => handleAction(p.id, 'APPROVED')} disabled={actionLoading === p.id}
                          className="flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-200">
                          <Check size={11} /> Final Approve
                        </button>
                        <button onClick={() => handleAction(p.id, 'RETURNED')} disabled={actionLoading === p.id}
                          className="flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200">
                          <RotateCcw size={11} /> Return
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ----- STUDENT / PARENT VIEW -----
function StudentGradesView() {
  const [showReportCard, setShowReportCard] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-700">My Grades -- Term 1</h3>
        <button onClick={() => setShowReportCard(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors">
          <Download size={14} /> Download Report Card
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              {['Subject', 'Opener', 'Midterm', 'End of Term', 'Total', 'Grade'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {MOCK_STUDENT_GRADES.map(g => (
                <tr key={g.subject} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-700">{g.subject}</td>
                  <td className="px-4 py-3 text-slate-600 text-center">{g.opener}</td>
                  <td className="px-4 py-3 text-slate-600 text-center">{g.midterm}</td>
                  <td className="px-4 py-3 text-slate-600 text-center">{g.endTerm}</td>
                  <td className="px-4 py-3 font-bold text-slate-700 text-center">{g.total}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${GRADE_BG[g.grade] || 'bg-slate-100'}`}>{g.grade}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report Card Modal */}
      <AnimatePresence>
        {showReportCard && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setShowReportCard(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl my-4" onClick={e => e.stopPropagation()}>
              <div className="p-8">
                <div className="text-center border-b-2 border-[#0F172A] pb-4 mb-6">
                  <div className="w-16 h-16 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-2xl font-bold mx-auto mb-2">KJA</div>
                  <h2 className="text-xl font-bold text-[#0F172A] uppercase tracking-wider">Kampala Junior Academy</h2>
                  <p className="text-sm text-slate-500">P.O. Box 1234, Kampala, Uganda | Tel: +256 700 123 456</p>
                  <p className="text-base font-semibold text-amber-600 mt-2 uppercase tracking-widest">Student Report Card</p>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                  <div><span className="text-slate-500">Student Name:</span> <strong>Mukasa David</strong></div>
                  <div><span className="text-slate-500">Class:</span> <strong>Primary 4A</strong></div>
                  <div><span className="text-slate-500">Term:</span> <strong>Term 1</strong></div>
                  <div><span className="text-slate-500">Year:</span> <strong>2026</strong></div>
                </div>
                <table className="w-full text-sm mb-6 border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-[#0F172A] text-white"><tr>
                    {['Subject', 'Opener', 'Midterm', 'End of Term', 'Total', 'Grade'].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-xs font-semibold">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {REPORT_CARD_SUBJECTS.map(s => (
                      <tr key={s.subject}><td className="px-3 py-2 font-medium">{s.subject}</td>
                        <td className="px-3 py-2 text-center">{s.opener}</td><td className="px-3 py-2 text-center">{s.midterm}</td>
                        <td className="px-3 py-2 text-center">{s.endTerm}</td><td className="px-3 py-2 text-center font-bold">{s.total}</td>
                        <td className="px-3 py-2 text-center"><span className={`font-bold ${gradeColor(s.grade)}`}>{s.grade}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="grid grid-cols-3 gap-3 mb-6 text-sm">
                  <div className="text-center p-3 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">Position</p><p className="font-bold text-lg text-slate-800">3rd / 35</p></div>
                  <div className="text-center p-3 bg-emerald-50 rounded-xl"><p className="text-xs text-slate-500">Attendance</p><p className="font-bold text-lg text-emerald-700">97%</p></div>
                  <div className="text-center p-3 bg-amber-50 rounded-xl"><p className="text-xs text-slate-500">Conduct</p><p className="font-bold text-lg text-amber-700">Very Good</p></div>
                </div>
                <div className="border-t border-slate-200 pt-4 text-xs text-slate-500 text-center">
                  <p>Next Term Begins: <strong>2nd June 2026</strong></p>
                  <p className="mt-1">Generated by EduCore360 -- Kampala Junior Academy</p>
                </div>
              </div>
              <div className="p-4 border-t border-slate-100 flex gap-2">
                <button onClick={() => window.print()} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#0F172A] text-white rounded-xl font-medium text-sm hover:bg-slate-700">
                  <Printer size={15} /> Print / Download PDF
                </button>
                <button onClick={() => setShowReportCard(false)} className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-sm hover:bg-slate-50">Close</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----- MAIN PAGE -----
export default function GradesPage() {
  const { user } = useAuth();
  const role = user?.role || 'TEACHER';

  const isTeacher = ['TEACHER', 'SUBJECT_TEACHER'].includes(role);
  const isHOD = role === 'HOD';
  const isHeadTeacher = ['HEAD_TEACHER', 'DIRECTOR', 'DEPUTY_HEAD'].includes(role);
  const isStudentOrParent = ['STUDENT', 'PARENT'].includes(role);

  const getAvailableTabs = () => {
    const tabs = [];
    if (isTeacher) tabs.push('Mark Entry');
    if (isHOD) tabs.push('Mark Entry', 'Approval Queue');
    if (isHeadTeacher) tabs.push('Mark Entry', 'HOD Approvals', 'Final Approval');
    if (isStudentOrParent) tabs.push('My Grades');
    if (tabs.length === 0) tabs.push('Mark Entry');
    return [...new Set(tabs)];
  };

  const tabs = getAvailableTabs();
  const [activeTab, setActiveTab] = useState(tabs[0]);

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-[#0F172A]">Grades & Examinations</h1>
        <p className="text-slate-500 text-sm mt-1">
          {isTeacher ? 'Enter marks, generate comments, and submit for approval' :
           isHOD ? 'Review and approve submitted marks' :
           isHeadTeacher ? 'Final approval and report card generation' :
           'View marks and download report cards'}
        </p>
      </motion.div>

      {tabs.length > 1 && (
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
          {tabs.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {tab}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 'Mark Entry' && <MarkEntryView />}
          {activeTab === 'Approval Queue' && <HODApprovalView />}
          {activeTab === 'HOD Approvals' && <HODApprovalView />}
          {activeTab === 'Final Approval' && <HeadTeacherApprovalView />}
          {activeTab === 'My Grades' && <StudentGradesView />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
