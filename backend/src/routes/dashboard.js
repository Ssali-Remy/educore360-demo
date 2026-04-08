const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.use(authenticate);

// IT Manager dashboard stats
router.get('/it-manager', async (req, res) => {
  try {
    const [totalStudents, totalStaff, totalCampuses, totalUsers] = await Promise.all([
      prisma.student.count({ where: { isActive: true } }),
      prisma.staff.count({ where: { isActive: true } }),
      prisma.campus.count(),
      prisma.user.count({ where: { isActive: true } })
    ]);

    const campuses = await prisma.campus.findMany();
    const campusStats = await Promise.all(campuses.map(async (c) => {
      const students = await prisma.student.count({ where: { campusId: c.id, isActive: true } });
      const staff = await prisma.staff.count({ where: { campusId: c.id, isActive: true } });
      return { name: c.name, students, staff };
    }));

    const feeRecords = await prisma.feeRecord.findMany({ where: { year: 2025, term: 1 } });
    const totalFees = feeRecords.reduce((sum, r) => sum + r.totalFee, 0);
    const paidFees = feeRecords.reduce((sum, r) => sum + r.amountPaid, 0);
    const collectionRate = totalFees > 0 ? Math.round((paidFees / totalFees) * 100) : 0;

    const recentAudit = await prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, role: true } } }
    });

    const unreadNotifications = await prisma.notification.count({
      where: { userId: req.user.id, read: false }
    });

    res.json({
      kpis: { totalStudents, totalStaff: totalStaff + totalUsers, totalCampuses, collectionRate, activeUsers: totalUsers },
      campusStats,
      recentAudit,
      unreadNotifications
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// Director dashboard
router.get('/director', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayAttendance, feeRecords, pendingLeaves, totalStudents] = await Promise.all([
      prisma.attendance.findMany({ where: { date: { gte: today, lt: tomorrow } } }),
      prisma.feeRecord.findMany({ where: { year: 2025, term: 1 } }),
      prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
      prisma.student.count({ where: { isActive: true } })
    ]);

    const presentToday = todayAttendance.filter(a => a.status === 'PRESENT').length;
    const attendanceRate = todayAttendance.length > 0 ? Math.round((presentToday / todayAttendance.length) * 100) : 0;

    const totalFees = feeRecords.reduce((sum, r) => sum + r.totalFee, 0);
    const paidFees = feeRecords.reduce((sum, r) => sum + r.amountPaid, 0);
    const outstanding = totalFees - paidFees;

    // Top defaulters
    const students = await prisma.student.findMany({
      where: { isActive: true },
      include: { feeRecords: { where: { year: 2025, term: 1 } } }
    });
    const defaulters = students
      .map(s => ({
        name: s.name,
        class: s.class,
        balance: s.feeRecords.reduce((sum, r) => sum + r.balance, 0),
        campus: s.campusId
      }))
      .filter(s => s.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5);

    // Monthly collections (last 6 months)
    const monthlyCollections = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const payments = await prisma.payment.findMany({ where: { createdAt: { gte: start, lte: end } } });
      const total = payments.reduce((sum, p) => sum + p.amount, 0);
      monthlyCollections.push({
        month: start.toLocaleString('default', { month: 'short' }),
        amount: total
      });
    }

    res.json({
      kpis: { attendanceRate, feesCollected: paidFees, outstandingArrears: outstanding, pendingApprovals: pendingLeaves, totalStudents },
      defaulters,
      monthlyCollections
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// Bursar dashboard
router.get('/bursar', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayPayments, recentPayments, feeRecords] = await Promise.all([
      prisma.payment.findMany({ where: { createdAt: { gte: today, lt: tomorrow } } }),
      prisma.payment.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { student: { select: { name: true, class: true } } }
      }),
      prisma.feeRecord.findMany({ where: { year: 2025, term: 1, balance: { gt: 0 } }, include: { student: true }, orderBy: { balance: 'desc' }, take: 10 })
    ]);

    const todayTotal = todayPayments.reduce((sum, p) => sum + p.amount, 0);
    const outstanding = feeRecords.reduce((sum, r) => sum + r.balance, 0);

    // Payment method breakdown
    const methodBreakdown = {};
    todayPayments.forEach(p => {
      methodBreakdown[p.method] = (methodBreakdown[p.method] || 0) + p.amount;
    });

    res.json({
      todayTotal,
      outstanding,
      recentPayments,
      methodBreakdown: Object.entries(methodBreakdown).map(([method, amount]) => ({ method, amount })),
      arrears: feeRecords.map(r => ({
        studentName: r.student.name,
        class: r.student.class,
        balance: r.balance,
        status: r.status
      }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// Teacher dashboard
router.get('/teacher', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Ms. Grace Nakato teaches Primary 4A at Main Campus
    const classStudents = await prisma.student.findMany({
      where: { class: 'Primary 4', section: 'A', isActive: true },
      include: {
        attendance: { where: { date: { gte: today, lt: tomorrow } } }
      }
    });

    const present = classStudents.filter(s => s.attendance.some(a => a.status === 'PRESENT')).length;
    const absent = classStudents.filter(s => s.attendance.some(a => a.status === 'ABSENT')).length;
    const notMarked = classStudents.filter(s => s.attendance.length === 0).length;

    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    const timetable = await prisma.timetable.findMany({
      where: { class: 'Primary 4', section: 'A', dayOfWeek: today.getDay() },
      orderBy: { period: 'asc' }
    });

    res.json({
      classStudents: classStudents.length,
      present,
      absent,
      notMarked,
      todayTimetable: timetable,
      notifications,
      className: 'Primary 4A'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// Parent dashboard
router.get('/parent', async (req, res) => {
  try {
    const parentEmail = req.user.email;

    const student = await prisma.student.findFirst({
      where: { parentEmail },
      include: {
        feeRecords: { where: { year: 2025, term: 1 } },
        attendance: { orderBy: { date: 'desc' }, take: 30 },
        marks: { where: { year: 2025, term: 1 } }
      }
    });

    if (!student) return res.json({ student: null, message: 'No student linked to this parent' });

    const totalDays = student.attendance.length;
    const presentDays = student.attendance.filter(a => a.status === 'PRESENT').length;
    const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    const feeRecord = student.feeRecords[0];
    const balance = feeRecord ? feeRecord.balance : 0;

    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    res.json({
      student: {
        id: student.id,
        name: student.name,
        class: student.class + student.section,
        admissionNo: student.admissionNo,
        photo: student.photo
      },
      feeBalance: balance,
      feeStatus: feeRecord?.status,
      attendanceRate,
      recentMarks: student.marks.slice(0, 6),
      announcements
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

// Student dashboard
router.get('/student', async (req, res) => {
  try {
    const studentEmail = req.user.email;
    const student = await prisma.student.findFirst({
      where: { OR: [{ parentEmail: studentEmail }, { admissionNo: req.user.id }] },
      include: {
        marks: { where: { year: 2025, term: 1 } },
        attendance: { orderBy: { date: 'desc' }, take: 10 }
      }
    });

    // Find by name match for demo
    const brianStudent = await prisma.student.findFirst({
      where: { name: 'Brian Mugisha' },
      include: {
        marks: { where: { year: 2025, term: 1 } },
        attendance: { orderBy: { date: 'desc' }, take: 10 }
      }
    });

    const s = student || brianStudent;
    if (!s) return res.json({ student: null });

    const timetable = await prisma.timetable.findMany({
      where: { class: s.class, section: s.section, dayOfWeek: new Date().getDay() },
      orderBy: { period: 'asc' }
    });

    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    res.json({
      student: { name: s.name, class: s.class + s.section, admissionNo: s.admissionNo },
      recentMarks: s.marks.slice(0, 6),
      todayTimetable: timetable,
      announcements,
      recentAttendance: s.attendance.slice(0, 7)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Dashboard error' });
  }
});

module.exports = router;
