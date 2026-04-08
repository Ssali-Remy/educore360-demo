const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.use(authenticate);

// Get attendance for a class and date
router.get('/', async (req, res) => {
  try {
    const { class: cls, section, date, campusId } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const students = await prisma.student.findMany({
      where: {
        class: cls || 'Primary 4',
        section: section || 'A',
        isActive: true,
        ...(campusId && { campusId })
      },
      include: {
        attendance: { where: { date: { gte: targetDate, lt: nextDay } } }
      },
      orderBy: { name: 'asc' }
    });
    res.json({ students, date: targetDate });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save attendance register
router.post('/save', async (req, res) => {
  try {
    const { records, date } = req.body;
    const targetDate = new Date(date || new Date());
    targetDate.setHours(0, 0, 0, 0);

    const results = await Promise.all(records.map(async ({ studentId, status, notes }) => {
      return prisma.attendance.upsert({
        where: { studentId_date: { studentId, date: targetDate } },
        update: { status, notes, markedById: req.user.id },
        create: { studentId, date: targetDate, status, notes, markedById: req.user.id }
      });
    }));

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'MARK_ATTENDANCE',
        module: 'ATTENDANCE',
        details: `Marked attendance for ${records.length} students`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ saved: results.length, message: 'Attendance saved successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Get attendance overview
router.get('/overview', async (req, res) => {
  try {
    const { campusId, class: cls } = req.query;
    const students = await prisma.student.findMany({
      where: { isActive: true, ...(campusId && { campusId }), ...(cls && { class: cls }) },
      include: { attendance: { orderBy: { date: 'desc' } } },
      orderBy: { name: 'asc' }
    });

    const overview = students.map(s => {
      const total = s.attendance.length;
      const present = s.attendance.filter(a => a.status === 'PRESENT').length;
      const rate = total > 0 ? Math.round((present / total) * 100) : 0;
      return {
        id: s.id,
        name: s.name,
        class: s.class,
        section: s.section,
        present,
        total,
        rate,
        isChronic: rate < 75 && total > 10
      };
    });

    const chronicAbsentees = overview.filter(s => s.isChronic);
    res.json({ overview, chronicAbsentees });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get attendance for a student
router.get('/student/:id', async (req, res) => {
  try {
    const attendance = await prisma.attendance.findMany({
      where: { studentId: req.params.id },
      orderBy: { date: 'desc' }
    });
    res.json({ attendance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
