const router = require('express').Router();
const prisma = require('../lib/prisma');
const { CURRENT_YEAR, CURRENT_TERM } = require('../lib/constants');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET /daily-briefing - AI-generated morning briefing
router.get('/daily-briefing', authorize('DIRECTOR', 'IT_MANAGER', 'HEAD_TEACHER'), async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [totalStudents, todayAtt, feeRecs, lowStockCount, pendingLeave, pendingApprovals, staffCount] = await Promise.all([
      prisma.student.count({ where: { isActive: true } }),
      prisma.attendance.findMany({ where: { date: { gte: today, lt: tomorrow } } }),
      prisma.feeRecord.findMany({ where: { year: CURRENT_YEAR, term: 1 } }),
      prisma.inventoryItem.count({ where: {} }),
      prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
      prisma.approval.count({ where: { status: 'PENDING' } }),
      prisma.staff.count({ where: { isActive: true } })
    ]);

    const present = todayAtt.filter(a => a.status === 'PRESENT').length;
    const absent = todayAtt.filter(a => a.status === 'ABSENT').length;
    const attRate = todayAtt.length > 0 ? Math.round((present / todayAtt.length) * 100) : 0;
    const totalFee = feeRecs.reduce((s, r) => s + r.totalFee, 0);
    const paid = feeRecs.reduce((s, r) => s + r.amountPaid, 0);

    res.json({
      date: new Date().toLocaleDateString('en-GB'),
      totalStudents,
      totalStaff: staffCount,
      attendanceToday: { present, absent, total: todayAtt.length, rate: attRate },
      fees: { total: totalFee, collected: paid, outstanding: totalFee - paid, rate: totalFee > 0 ? Math.round((paid / totalFee) * 100) : 0 },
      pendingApprovals: pendingLeave + pendingApprovals,
      lowStockItems: lowStockCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /daily-collections - today's financial summary
router.get('/daily-collections', authorize('BURSAR', 'FINANCIAL_CONTROLLER', 'DIRECTOR', 'SENIOR_ACCOUNTANT', 'IT_MANAGER'), async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const payments = await prisma.payment.findMany({
      where: { createdAt: { gte: today, lt: tomorrow } },
      include: { student: { select: { name: true, class: true, campusId: true } } }
    });

    const total = payments.reduce((s, p) => s + p.amount, 0);
    const byMethod = {};
    payments.forEach(p => { byMethod[p.method] = (byMethod[p.method] || 0) + p.amount; });

    res.json({
      date: today.toISOString().split('T')[0],
      totalCollected: total,
      transactionCount: payments.length,
      byMethod: Object.entries(byMethod).map(([method, amount]) => ({ method, amount })),
      recentPayments: payments.slice(0, 20)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /weekly-summary - weekly collection summary
router.get('/weekly-summary', authorize('BURSAR', 'FINANCIAL_CONTROLLER', 'DIRECTOR', 'IT_MANAGER'), async (req, res) => {
  try {
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay() + 1); // Monday
    weekStart.setHours(0, 0, 0, 0);

    const dailyData = [];
    for (let i = 0; i < 7; i++) {
      const dayStart = new Date(weekStart);
      dayStart.setDate(weekStart.getDate() + i);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayStart.getDate() + 1);

      const payments = await prisma.payment.findMany({ where: { createdAt: { gte: dayStart, lt: dayEnd } } });
      dailyData.push({
        day: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
        date: dayStart.toISOString().split('T')[0],
        amount: payments.reduce((s, p) => s + p.amount, 0),
        count: payments.length
      });
    }

    const weekTotal = dailyData.reduce((s, d) => s + d.amount, 0);
    res.json({ weekStart: weekStart.toISOString().split('T')[0], dailyData, weekTotal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /academic-performance - class averages, subject trends
router.get('/academic-performance', async (req, res) => {
  try {
    const { term = 1, year = CURRENT_YEAR, campusId } = req.query;
    const where = { term: parseInt(term), year: parseInt(year) };

    const marks = await prisma.mark.findMany({
      where,
      include: { student: { select: { class: true, section: true, campusId: true, campus: true } } }
    });

    if (campusId) {
      const filtered = marks.filter(m => m.student.campusId === campusId);
      marks.length = 0;
      marks.push(...filtered);
    }

    if (!marks.length) return res.json({ overall: 0, bySubject: [], byClass: [], topStudents: [] });

    const overall = marks.reduce((s, m) => s + m.total, 0) / marks.length;

    // By subject
    const bySubject = {};
    marks.forEach(m => {
      if (!bySubject[m.subject]) bySubject[m.subject] = [];
      bySubject[m.subject].push(m.total);
    });
    const subjectAvgs = Object.entries(bySubject).map(([subject, scores]) => ({
      subject, avg: parseFloat((scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(1)), count: scores.length
    })).sort((a, b) => b.avg - a.avg);

    // By class
    const byClass = {};
    marks.forEach(m => {
      const cls = m.student.class;
      if (!byClass[cls]) byClass[cls] = [];
      byClass[cls].push(m.total);
    });
    const classAvgs = Object.entries(byClass).map(([className, scores]) => ({
      class: className, avg: parseFloat((scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(1)), count: scores.length
    })).sort((a, b) => a.class.localeCompare(b.class));

    res.json({ overall: parseFloat(overall.toFixed(1)), bySubject: subjectAvgs, byClass: classAvgs, term: parseInt(term), year: parseInt(year) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /custom - build custom report
router.get('/custom', async (req, res) => {
  try {
    const { metrics, campusId, classLevel, dateFrom, dateTo } = req.query;
    const requestedMetrics = metrics ? metrics.split(',') : ['attendance', 'fees', 'marks'];
    const result = {};

    const campusFilter = campusId ? { campusId } : {};

    if (requestedMetrics.includes('attendance')) {
      const where = { ...campusFilter };
      if (dateFrom) where.date = { gte: new Date(dateFrom) };
      if (dateTo) where.date = { ...where.date, lte: new Date(dateTo) };
      const att = await prisma.attendance.findMany({ where });
      const present = att.filter(a => a.status === 'PRESENT').length;
      result.attendance = { total: att.length, present, absent: att.length - present, rate: att.length > 0 ? Math.round((present / att.length) * 100) : 0 };
    }

    if (requestedMetrics.includes('fees')) {
      const feeWhere = {};
      if (campusId) feeWhere.student = { campusId };
      const fees = await prisma.feeRecord.findMany({ where: feeWhere });
      const total = fees.reduce((s, f) => s + f.totalFee, 0);
      const paid = fees.reduce((s, f) => s + f.amountPaid, 0);
      result.fees = { total, collected: paid, outstanding: total - paid, rate: total > 0 ? Math.round((paid / total) * 100) : 0 };
    }

    if (requestedMetrics.includes('marks')) {
      const marksWhere = {};
      const marks = await prisma.mark.findMany({ where: marksWhere });
      const avg = marks.length > 0 ? marks.reduce((s, m) => s + m.total, 0) / marks.length : 0;
      result.marks = { count: marks.length, average: parseFloat(avg.toFixed(1)) };
    }

    if (requestedMetrics.includes('staff')) {
      const staffWhere = { isActive: true, ...campusFilter };
      const count = await prisma.staff.count({ where: staffWhere });
      result.staff = { total: count };
    }

    if (requestedMetrics.includes('inventory')) {
      const invWhere = campusFilter;
      const items = await prisma.inventoryItem.findMany({ where: invWhere });
      const lowStock = items.filter(i => i.quantity <= i.reorderLevel).length;
      result.inventory = { total: items.length, lowStock };
    }

    res.json({ report: result, metrics: requestedMetrics });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /deliveries - report deliveries for current user
router.get('/deliveries', async (req, res) => {
  try {
    const deliveries = await prisma.reportDelivery.findMany({
      where: { recipientId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50
    });
    const unread = deliveries.filter(d => !d.isRead).length;
    res.json({ deliveries, unreadCount: unread });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /deliveries/:id/read - mark report as read
router.put('/deliveries/:id/read', async (req, res) => {
  try {
    await prisma.reportDelivery.update({
      where: { id: req.params.id },
      data: { isRead: true, readAt: new Date() }
    });
    res.json({ message: 'Report marked as read' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Report delivery not found' });
    res.status(500).json({ error: err.message });
  }
});

// POST /generate - generate and deliver a report
router.post('/generate', authorize('IT_MANAGER', 'DIRECTOR', 'HEAD_TEACHER', 'FINANCIAL_CONTROLLER', 'DATA_MANAGER'), async (req, res) => {
  try {
    const { name, type, recipientIds, metrics } = req.body;
    if (!name || !recipientIds || !recipientIds.length) return res.status(400).json({ error: 'name and recipientIds are required' });

    // Generate content summary
    const content = JSON.stringify({
      generatedAt: new Date().toISOString(),
      generatedBy: req.user.name,
      type: type || 'CUSTOM',
      metrics: metrics || 'general'
    });

    const deliveries = [];
    for (const recipientId of recipientIds) {
      const delivery = await prisma.reportDelivery.create({
        data: { reportName: name, content, recipientId, deliveredVia: 'DASHBOARD' }
      });
      deliveries.push(delivery);

      // Notify
      try {
        await prisma.notification.create({
          data: { userId: recipientId, type: 'REPORT', title: 'New Report', message: `Report "${name}" has been delivered`, link: '/reports/deliveries' }
        });
      } catch (e) { /* non-critical */ }
    }

    res.json({ deliveries, message: `Report delivered to ${deliveries.length} recipient(s)` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
