const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();
router.use(authenticate);

router.get('/morning-briefing', async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate()+1);
    const [totalStudents, todayAtt, feeRecs, lowStock, pendingLeave] = await Promise.all([
      prisma.student.count({ where: { isActive: true } }),
      prisma.attendance.findMany({ where: { date: { gte: today, lt: tomorrow } } }),
      prisma.feeRecord.findMany({ where: { year: 2025, term: 1 } }),
      prisma.inventoryItem.count({ where: {} }),
      prisma.leaveRequest.count({ where: { status: 'PENDING' } })
    ]);
    const present = todayAtt.filter(a => a.status === 'PRESENT').length;
    const attRate = todayAtt.length > 0 ? Math.round((present/todayAtt.length)*100) : 0;
    const totalFee = feeRecs.reduce((s,r) => s+r.totalFee, 0);
    const paid = feeRecs.reduce((s,r) => s+r.amountPaid, 0);
    res.json({ date: new Date().toLocaleDateString('en-GB'), totalStudents, attendanceToday: { present, total: todayAtt.length, rate: attRate }, fees: { total: totalFee, collected: paid, outstanding: totalFee-paid, rate: totalFee>0?Math.round((paid/totalFee)*100):0 }, pendingApprovals: pendingLeave });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.get('/fee-collection', async (req, res) => {
  try {
    const records = await prisma.feeRecord.findMany({ where: { year: 2025, term: 1 }, include: { student: { include: { campus: true } } } });
    const total = records.reduce((s,r)=>s+r.totalFee,0);
    const collected = records.reduce((s,r)=>s+r.amountPaid,0);
    const outstanding = records.reduce((s,r)=>s+r.balance,0);
    const topDebtors = records.filter(r=>r.balance>0).sort((a,b)=>b.balance-a.balance).slice(0,10).map(r=>({ name: r.student.name, class: r.student.class, campus: r.student.campus?.name, balance: r.balance, status: r.status }));
    res.json({ term: 1, year: 2025, total, collected, outstanding, collectionRate: total>0?Math.round((collected/total)*100):0, topDebtors });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.get('/academic-performance', async (req, res) => {
  try {
    const { term = 1, year = 2025 } = req.query;
    const marks = await prisma.mark.findMany({ where: { term: parseInt(term), year: parseInt(year) }, include: { student: { include: { campus: true } } } });
    if (!marks.length) return res.json({ overall: 0, bySubject: [], topStudents: [], bottomStudents: [] });
    const overall = marks.reduce((s,m)=>s+m.total,0)/marks.length;
    const bySubject = {};
    marks.forEach(m => { if (!bySubject[m.subject]) bySubject[m.subject]=[]; bySubject[m.subject].push(m.total); });
    const subjectAvgs = Object.entries(bySubject).map(([subject, scores]) => ({ subject, avg: (scores.reduce((s,v)=>s+v,0)/scores.length).toFixed(1) }));
    res.json({ overall: overall.toFixed(1), bySubject: subjectAvgs });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.get('/audit-log', async (req, res) => {
  try {
    const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { user: { select: { name: true, role: true } } } });
    res.json({ logs });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
