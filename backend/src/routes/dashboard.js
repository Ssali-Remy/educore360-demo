const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const { CURRENT_YEAR, CURRENT_TERM } = require('../lib/constants');

router.use(authenticate);

// ── Helpers ──────────────────────────────────────

function todayRange() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
  return { today, tomorrow };
}

async function getUnreadCount(userId) {
  return prisma.notification.count({ where: { userId, read: false } });
}

async function getRecentNotifications(userId, take = 5) {
  return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take });
}

async function getAttendanceRate(campusId) {
  const { today, tomorrow } = todayRange();
  const where = { date: { gte: today, lt: tomorrow } };
  if (campusId) where.student = { campusId };
  const att = await prisma.attendance.findMany({ where });
  const present = att.filter(a => a.status === 'PRESENT').length;
  return { present, total: att.length, rate: att.length > 0 ? Math.round((present / att.length) * 100) : 0 };
}

async function getFeesSummary(campusId) {
  const where = { year: CURRENT_YEAR, term: 1 };
  if (campusId) where.student = { campusId };
  const fees = await prisma.feeRecord.findMany({ where });
  const total = fees.reduce((s, r) => s + r.totalFee, 0);
  const paid = fees.reduce((s, r) => s + r.amountPaid, 0);
  return { total, collected: paid, outstanding: total - paid, rate: total > 0 ? Math.round((paid / total) * 100) : 0 };
}

async function getPendingApprovals() {
  const [leaves, approvals] = await Promise.all([
    prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
    prisma.approval.count({ where: { status: 'PENDING' } })
  ]);
  return leaves + approvals;
}

// ── IT Manager ───────────────────────────────────

router.get('/it-manager', async (req, res) => {
  try {
    const [totalStudents, totalStaff, totalCampuses, totalUsers, attendance, fees, pendingApprovals, unreadNotifications, notifications] = await Promise.all([
      prisma.student.count({ where: { isActive: true } }),
      prisma.staff.count({ where: { isActive: true } }),
      prisma.campus.count(),
      prisma.user.count({ where: { isActive: true } }),
      getAttendanceRate(),
      getFeesSummary(),
      getPendingApprovals(),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    const campuses = await prisma.campus.findMany();
    const campusStats = await Promise.all(campuses.map(async c => {
      const [students, staff] = await Promise.all([
        prisma.student.count({ where: { campusId: c.id, isActive: true } }),
        prisma.staff.count({ where: { campusId: c.id, isActive: true } })
      ]);
      return { name: c.name, students, staff };
    }));

    const recentAudit = await prisma.auditLog.findMany({
      take: 10, orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, role: true } } }
    });

    res.json({
      kpis: { totalStudents, totalStaff, totalCampuses, activeUsers: totalUsers, collectionRate: fees.rate, attendanceRate: attendance.rate, pendingApprovals },
      campusStats,
      charts: { fees, attendance },
      recentAudit,
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Director ─────────────────────────────────────

router.get('/director', async (req, res) => {
  try {
    const [totalStudents, attendance, fees, pendingApprovals, unreadNotifications, notifications] = await Promise.all([
      prisma.student.count({ where: { isActive: true } }),
      getAttendanceRate(),
      getFeesSummary(),
      getPendingApprovals(),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    // Top defaulters
    const feeRecords = await prisma.feeRecord.findMany({
      where: { year: CURRENT_YEAR, term: 1, balance: { gt: 0 } },
      include: { student: { select: { name: true, class: true, campusId: true } } },
      orderBy: { balance: 'desc' },
      take: 5
    });
    const defaulters = feeRecords.map(r => ({ name: r.student.name, class: r.student.class, balance: r.balance }));

    // Monthly collections (last 6 months)
    const monthlyCollections = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const payments = await prisma.payment.findMany({ where: { createdAt: { gte: start, lte: end } } });
      monthlyCollections.push({ month: start.toLocaleString('default', { month: 'short' }), amount: payments.reduce((s, p) => s + p.amount, 0) });
    }

    res.json({
      kpis: { attendanceRate: attendance.rate, feesCollected: fees.collected, outstandingArrears: fees.outstanding, pendingApprovals, totalStudents },
      charts: { fees, attendance, monthlyCollections },
      defaulters,
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Financial Controller ─────────────────────────

router.get('/financial-controller', async (req, res) => {
  try {
    const [fees, pendingPayrollCount, pendingPurchases, unreadNotifications, notifications] = await Promise.all([
      getFeesSummary(),
      prisma.payroll.count({ where: { status: 'PENDING' } }),
      prisma.purchaseRequest.count({ where: { status: 'HT_APPROVED' } }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    const pendingApprovals = pendingPayrollCount + pendingPurchases;
    const recentPayments = await prisma.payment.findMany({
      take: 10, orderBy: { createdAt: 'desc' },
      include: { student: { select: { name: true, class: true } } }
    });

    res.json({
      kpis: { totalFees: fees.total, collected: fees.collected, outstanding: fees.outstanding, collectionRate: fees.rate, pendingApprovals },
      charts: { fees },
      recentPayments,
      notifications,
      unreadNotifications,
      pendingActions: [
        { type: 'PAYROLL', count: pendingPayrollCount, label: 'Payroll batches pending approval' },
        { type: 'PURCHASE', count: pendingPurchases, label: 'Purchase requests pending approval' }
      ]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Auditor ──────────────────────────────────────

router.get('/auditor', async (req, res) => {
  try {
    const [fees, recentAudit, financialLogs, unreadNotifications, notifications] = await Promise.all([
      getFeesSummary(),
      prisma.auditLog.findMany({ take: 20, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, role: true } } } }),
      prisma.auditLog.count({ where: { isFinancial: true } }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    res.json({
      kpis: { totalFees: fees.total, collected: fees.collected, outstanding: fees.outstanding, collectionRate: fees.rate, financialLogEntries: financialLogs },
      charts: { fees },
      recentAudit,
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Head Teacher ─────────────────────────────────

router.get('/head-teacher', async (req, res) => {
  try {
    const campusId = req.user.campusId;
    const [studentCount, staffCount, attendance, fees, pendingLeave, unreadNotifications, notifications] = await Promise.all([
      prisma.student.count({ where: { isActive: true, ...(campusId ? { campusId } : {}) } }),
      prisma.staff.count({ where: { isActive: true, ...(campusId ? { campusId } : {}) } }),
      getAttendanceRate(campusId),
      getFeesSummary(campusId),
      prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    res.json({
      kpis: { totalStudents: studentCount, totalStaff: staffCount, attendanceRate: attendance.rate, collectionRate: fees.rate, pendingLeave },
      charts: { fees, attendance },
      notifications,
      unreadNotifications,
      pendingActions: [{ type: 'LEAVE', count: pendingLeave, label: 'Leave requests pending' }]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Deputy Head ──────────────────────────────────

router.get('/deputy-head', async (req, res) => {
  try {
    const campusId = req.user.campusId;
    const { today, tomorrow } = todayRange();

    const [attendance, timetableCount, unreadNotifications, notifications] = await Promise.all([
      getAttendanceRate(campusId),
      prisma.timetable.count({ where: campusId ? { campusId } : {} }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    // Attendance corrections needed (late arrivals)
    const lateArrivals = await prisma.attendance.count({
      where: { date: { gte: today, lt: tomorrow }, status: 'LATE' }
    });

    res.json({
      kpis: { attendanceRate: attendance.rate, timetableEntries: timetableCount, lateArrivals },
      charts: { attendance },
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── HOD (Head of Department) ─────────────────────

router.get('/hod', async (req, res) => {
  try {
    const currentYear = CURRENT_YEAR;
    const [draftMarks, submittedMarks, approvedMarks, unreadNotifications, notifications] = await Promise.all([
      prisma.mark.count({ where: { year: currentYear, approvalStatus: 'DRAFT' } }),
      prisma.mark.count({ where: { year: currentYear, approvalStatus: 'SUBMITTED' } }),
      prisma.mark.count({ where: { year: currentYear, approvalStatus: 'HOD_APPROVED' } }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    res.json({
      kpis: { draftMarks, submittedMarks, approvedMarks, pendingApproval: submittedMarks },
      charts: {},
      notifications,
      unreadNotifications,
      pendingActions: [{ type: 'MARKS', count: submittedMarks, label: 'Marks submissions pending HOD approval' }]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Head of Section ──────────────────────────────

router.get('/head-of-section', async (req, res) => {
  try {
    const campusId = req.user.campusId;
    const [attendance, studentCount, unreadNotifications, notifications] = await Promise.all([
      getAttendanceRate(campusId),
      prisma.student.count({ where: { isActive: true, ...(campusId ? { campusId } : {}) } }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    res.json({
      kpis: { sectionStudents: studentCount, attendanceRate: attendance.rate },
      charts: { attendance },
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Senior Accountant ────────────────────────────

router.get('/senior-accountant', async (req, res) => {
  try {
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = CURRENT_YEAR;

    const [fees, pendingPayroll, reconCount, unreadNotifications, notifications] = await Promise.all([
      getFeesSummary(),
      prisma.payroll.count({ where: { month: currentMonth, year: currentYear, status: 'PENDING' } }),
      prisma.bankReconciliation.count({ where: { matched: false } }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    res.json({
      kpis: { totalFees: fees.total, collected: fees.collected, outstanding: fees.outstanding, pendingPayroll, unmatchedTransactions: reconCount },
      charts: { fees },
      notifications,
      unreadNotifications,
      pendingActions: [
        { type: 'PAYROLL', count: pendingPayroll, label: 'Payroll entries pending calculation' },
        { type: 'RECONCILIATION', count: reconCount, label: 'Unmatched bank transactions' }
      ]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Bursar ───────────────────────────────────────

router.get('/bursar', async (req, res) => {
  try {
    const { today, tomorrow } = todayRange();
    const campusId = req.user.campusId;

    const [todayPayments, recentPayments, feeRecords, unreadNotifications, notifications] = await Promise.all([
      prisma.payment.findMany({ where: { createdAt: { gte: today, lt: tomorrow } } }),
      prisma.payment.findMany({ take: 20, orderBy: { createdAt: 'desc' }, include: { student: { select: { name: true, class: true } } } }),
      prisma.feeRecord.findMany({ where: { year: CURRENT_YEAR, term: 1, balance: { gt: 0 } }, include: { student: true }, orderBy: { balance: 'desc' }, take: 10 }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    const todayTotal = todayPayments.reduce((s, p) => s + p.amount, 0);
    const outstanding = feeRecords.reduce((s, r) => s + r.balance, 0);
    const methodBreakdown = {};
    todayPayments.forEach(p => { methodBreakdown[p.method] = (methodBreakdown[p.method] || 0) + p.amount; });

    res.json({
      kpis: { todayCollections: todayTotal, outstanding, transactionCount: todayPayments.length },
      charts: { methodBreakdown: Object.entries(methodBreakdown).map(([method, amount]) => ({ method, amount })) },
      recentPayments,
      arrears: feeRecords.map(r => ({ studentName: r.student.name, class: r.student.class, balance: r.balance, status: r.status })),
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Data Manager ─────────────────────────────────

router.get('/data-manager', async (req, res) => {
  try {
    const currentYear = CURRENT_YEAR;
    const [totalStudents, totalMarks, publishedCards, campusCount, unreadNotifications, notifications] = await Promise.all([
      prisma.student.count({ where: { isActive: true } }),
      prisma.mark.count({ where: { year: currentYear } }),
      prisma.reportCard.count({ where: { year: currentYear, isPublished: true } }),
      prisma.campus.count(),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    res.json({
      kpis: { totalStudents, totalMarksEntries: totalMarks, publishedReportCards: publishedCards, campuses: campusCount },
      charts: {},
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Exam Coordinator ─────────────────────────────

router.get('/exam-coordinator', async (req, res) => {
  try {
    const currentYear = CURRENT_YEAR;
    const [examSchedules, draftMarks, submittedMarks, approvedMarks, unreadNotifications, notifications] = await Promise.all([
      prisma.examSchedule.findMany({ where: { campusId: req.user.campusId || undefined }, orderBy: { startDate: 'desc' }, take: 10 }),
      prisma.mark.count({ where: { year: currentYear, approvalStatus: 'DRAFT' } }),
      prisma.mark.count({ where: { year: currentYear, approvalStatus: 'SUBMITTED' } }),
      prisma.mark.count({ where: { year: currentYear, approvalStatus: { in: ['HOD_APPROVED', 'HT_APPROVED', 'PUBLISHED'] } } }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    const totalMarks = draftMarks + submittedMarks + approvedMarks;
    const submissionRate = totalMarks > 0 ? Math.round(((submittedMarks + approvedMarks) / totalMarks) * 100) : 0;

    res.json({
      kpis: { upcomingExams: examSchedules.filter(e => new Date(e.startDate) > new Date()).length, draftMarks, submittedMarks, approvedMarks, submissionRate },
      charts: {},
      examSchedules,
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Teacher ──────────────────────────────────────

router.get('/teacher', async (req, res) => {
  try {
    const { today, tomorrow } = todayRange();

    // Try to find teacher's class from staff record or fallback to demo
    const staff = await prisma.staff.findFirst({ where: { userId: req.user.id } });
    const classFilter = staff?.department || 'Primary 4';
    const sectionFilter = 'A';

    const classStudents = await prisma.student.findMany({
      where: { class: classFilter, section: sectionFilter, isActive: true },
      include: { attendance: { where: { date: { gte: today, lt: tomorrow } } } }
    });

    const present = classStudents.filter(s => s.attendance.some(a => a.status === 'PRESENT')).length;
    const absent = classStudents.filter(s => s.attendance.some(a => a.status === 'ABSENT')).length;
    const notMarked = classStudents.filter(s => s.attendance.length === 0).length;

    const [timetable, notifications, unreadNotifications] = await Promise.all([
      prisma.timetable.findMany({ where: { class: classFilter, section: sectionFilter, dayOfWeek: new Date().getDay() }, orderBy: { period: 'asc' } }),
      getRecentNotifications(req.user.id),
      getUnreadCount(req.user.id)
    ]);

    res.json({
      kpis: { classStudents: classStudents.length, present, absent, notMarked },
      charts: {},
      className: classFilter + sectionFilter,
      todayTimetable: timetable,
      notifications,
      unreadNotifications,
      pendingActions: notMarked > 0 ? [{ type: 'ATTENDANCE', count: notMarked, label: 'Students not yet marked' }] : []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Subject Teacher ──────────────────────────────

router.get('/subject-teacher', async (req, res) => {
  try {
    const currentYear = CURRENT_YEAR;
    const staff = await prisma.staff.findFirst({ where: { userId: req.user.id } });
    const subject = staff?.department || 'Mathematics';

    const [marks, unreadNotifications, notifications] = await Promise.all([
      prisma.mark.findMany({ where: { subject, year: currentYear } }),
      getUnreadCount(req.user.id),
      getRecentNotifications(req.user.id)
    ]);

    const draftCount = marks.filter(m => m.approvalStatus === 'DRAFT').length;
    const submittedCount = marks.filter(m => m.approvalStatus === 'SUBMITTED').length;
    const avg = marks.length > 0 ? parseFloat((marks.reduce((s, m) => s + m.total, 0) / marks.length).toFixed(1)) : 0;

    res.json({
      kpis: { subject, totalEntries: marks.length, draftMarks: draftCount, submittedMarks: submittedCount, classAverage: avg },
      charts: {},
      notifications,
      unreadNotifications,
      pendingActions: draftCount > 0 ? [{ type: 'MARKS', count: draftCount, label: 'Draft marks to submit' }] : []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Parent ───────────────────────────────────────

router.get('/parent', async (req, res) => {
  try {
    const parentEmail = req.user.email;
    const student = await prisma.student.findFirst({
      where: { parentEmail },
      include: {
        feeRecords: { where: { year: CURRENT_YEAR, term: 1 } },
        attendance: { orderBy: { date: 'desc' }, take: 30 },
        marks: { where: { year: CURRENT_YEAR, term: 1 } },
        campus: true
      }
    });

    if (!student) return res.json({ student: null, message: 'No student linked to this parent' });

    const totalDays = student.attendance.length;
    const presentDays = student.attendance.filter(a => a.status === 'PRESENT').length;
    const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;
    const feeRecord = student.feeRecords[0];

    const [announcements, notifications, unreadNotifications] = await Promise.all([
      prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      getRecentNotifications(req.user.id),
      getUnreadCount(req.user.id)
    ]);

    res.json({
      kpis: { feeBalance: feeRecord?.balance || 0, attendanceRate, totalSubjects: student.marks.length },
      student: { id: student.id, name: student.name, class: student.class + student.section, admissionNo: student.admissionNo, photo: student.photo, campus: student.campus?.name },
      feeBalance: feeRecord?.balance || 0,
      feeStatus: feeRecord?.status,
      attendanceRate,
      recentMarks: student.marks.slice(0, 6),
      announcements,
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// ── Student ──────────────────────────────────────

router.get('/student', async (req, res) => {
  try {
    const studentEmail = req.user.email;
    let student = await prisma.student.findFirst({
      where: { OR: [{ parentEmail: studentEmail }, { admissionNo: req.user.id }] },
      include: {
        marks: { where: { year: CURRENT_YEAR, term: 1 } },
        attendance: { orderBy: { date: 'desc' }, take: 10 },
        campus: true
      }
    });

    // Fallback for demo
    if (!student) {
      student = await prisma.student.findFirst({
        where: { name: 'Brian Mugisha' },
        include: {
          marks: { where: { year: CURRENT_YEAR, term: 1 } },
          attendance: { orderBy: { date: 'desc' }, take: 10 },
          campus: true
        }
      });
    }

    if (!student) return res.json({ student: null });

    const [timetable, announcements, notifications, unreadNotifications] = await Promise.all([
      prisma.timetable.findMany({ where: { class: student.class, section: student.section, dayOfWeek: new Date().getDay() }, orderBy: { period: 'asc' } }),
      prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      getRecentNotifications(req.user.id),
      getUnreadCount(req.user.id)
    ]);

    const totalDays = student.attendance.length;
    const presentDays = student.attendance.filter(a => a.status === 'PRESENT').length;
    const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    res.json({
      kpis: { attendanceRate, subjectCount: student.marks.length },
      student: { name: student.name, class: student.class + student.section, admissionNo: student.admissionNo, campus: student.campus?.name },
      recentMarks: student.marks.slice(0, 6),
      todayTimetable: timetable,
      announcements,
      recentAttendance: student.attendance.slice(0, 7),
      notifications,
      unreadNotifications,
      pendingActions: []
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

module.exports = router;
