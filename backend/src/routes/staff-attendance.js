const router = require('express').Router();
const prisma = require('../lib/prisma');
const { CURRENT_YEAR, CURRENT_TERM } = require('../lib/constants');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// POST /check-in - staff checks in
router.post('/check-in', async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    const isLate = now.getHours() > 8 || (now.getHours() === 8 && now.getMinutes() > 0);

    const record = await prisma.staffAttendance.upsert({
      where: { userId_date: { userId: req.user.id, date: today } },
      create: { userId: req.user.id, date: today, checkIn: now, isLate, isAbsent: false },
      update: { checkIn: now, isLate, isAbsent: false }
    });
    res.json({ record, message: isLate ? 'Checked in (LATE)' : 'Checked in' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /check-out - staff checks out
router.post('/check-out', async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    const existing = await prisma.staffAttendance.findUnique({
      where: { userId_date: { userId: req.user.id, date: today } }
    });
    if (!existing || !existing.checkIn) return res.status(400).json({ error: 'Must check in first' });

    const hoursLogged = (now - new Date(existing.checkIn)) / (1000 * 60 * 60);

    const record = await prisma.staffAttendance.update({
      where: { userId_date: { userId: req.user.id, date: today } },
      data: { checkOut: now, hoursLogged: Math.round(hoursLogged * 100) / 100 }
    });
    res.json({ record, message: 'Checked out' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /today - today's staff attendance
router.get('/today', authorize('HEAD_TEACHER', 'IT_MANAGER', 'DIRECTOR', 'DEPUTY_HEAD'), async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const records = await prisma.staffAttendance.findMany({
      where: { date: { gte: today, lt: tomorrow } },
      include: { user: { select: { id: true, name: true, role: true, campusId: true } } },
      orderBy: { checkIn: 'asc' }
    });

    const totalStaff = await prisma.user.count({ where: { isActive: true, role: { notIn: ['PARENT', 'STUDENT'] } } });
    const present = records.filter(r => r.checkIn).length;
    const late = records.filter(r => r.isLate).length;

    res.json({ records, summary: { totalStaff, present, absent: totalStaff - present, late, onTime: present - late } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /monthly/:userId - monthly calendar view
router.get('/monthly/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { month, year } = req.query;
    const m = parseInt(month) || new Date().getMonth() + 1;
    const y = parseInt(year) || CURRENT_YEAR;

    const startOfMonth = new Date(y, m - 1, 1);
    const endOfMonth = new Date(y, m, 0, 23, 59, 59);

    const records = await prisma.staffAttendance.findMany({
      where: { userId, date: { gte: startOfMonth, lte: endOfMonth } },
      orderBy: { date: 'asc' }
    });

    const presentDays = records.filter(r => r.checkIn && !r.isAbsent).length;
    const lateDays = records.filter(r => r.isLate).length;
    const absentDays = records.filter(r => r.isAbsent).length;
    const totalHours = records.reduce((sum, r) => sum + (r.hoursLogged || 0), 0);

    res.json({ records, summary: { presentDays, lateDays, absentDays, totalHours: Math.round(totalHours * 10) / 10 }, month: m, year: y });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /summary - campus attendance summary
router.get('/summary', authorize('HEAD_TEACHER', 'IT_MANAGER', 'DIRECTOR'), async (req, res) => {
  try {
    const { month, year } = req.query;
    const m = parseInt(month) || new Date().getMonth() + 1;
    const y = parseInt(year) || CURRENT_YEAR;

    const startOfMonth = new Date(y, m - 1, 1);
    const endOfMonth = new Date(y, m, 0, 23, 59, 59);

    const records = await prisma.staffAttendance.findMany({
      where: { date: { gte: startOfMonth, lte: endOfMonth } },
      include: { user: { select: { id: true, name: true, role: true, campusId: true, campus: true } } }
    });

    // Group by campus
    const byCampus = {};
    records.forEach(r => {
      const campusName = r.user.campus?.name || 'Unknown';
      if (!byCampus[campusName]) byCampus[campusName] = { present: 0, late: 0, absent: 0, totalHours: 0 };
      if (r.checkIn && !r.isAbsent) byCampus[campusName].present++;
      if (r.isLate) byCampus[campusName].late++;
      if (r.isAbsent) byCampus[campusName].absent++;
      byCampus[campusName].totalHours += r.hoursLogged || 0;
    });

    const campusSummary = Object.entries(byCampus).map(([campus, data]) => ({ campus, ...data, totalHours: Math.round(data.totalHours * 10) / 10 }));

    res.json({ campusSummary, month: m, year: y, totalRecords: records.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
