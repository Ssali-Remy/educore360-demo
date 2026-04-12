const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET / - attendance records with filters
router.get('/', async (req, res) => {
  try {
    const { campusId, class: cls, section, dateFrom, dateTo, date, status, page = 1, limit = 50 } = req.query;

    // Build student filter
    const studentWhere = { isActive: true };
    if (cls) studentWhere.class = cls;
    if (section) studentWhere.section = section;

    // Campus scoping
    const role = req.user.role;
    if (['TEACHER', 'SUBJECT_TEACHER', 'HEAD_TEACHER', 'DEPUTY_HEAD', 'HEAD_OF_SECTION', 'BURSAR'].includes(role)) {
      studentWhere.campusId = req.user.campusId;
    } else if (campusId) {
      studentWhere.campusId = campusId;
    }

    // PARENT: own child only
    if (role === 'PARENT') {
      studentWhere.parentUserId = req.user.id;
    }
    // STUDENT: own only
    if (role === 'STUDENT') {
      studentWhere.userId = req.user.id;
    }

    // Build attendance filter
    const where = { student: studentWhere };
    if (status) where.status = status;

    if (date) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);
      where.date = { gte: targetDate, lt: nextDay };
    } else {
      if (dateFrom) where.date = { ...where.date, gte: new Date(dateFrom) };
      if (dateTo) where.date = { ...(where.date || {}), lte: new Date(dateTo) };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [records, total] = await Promise.all([
      prisma.attendance.findMany({
        where,
        include: { student: { select: { id: true, name: true, admissionNo: true, class: true, section: true, campusId: true } } },
        orderBy: { date: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.attendance.count({ where })
    ]);

    res.json({ records, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /mark - mark attendance for a class (TEACHER only)
router.post('/mark', authorize('TEACHER', 'SUBJECT_TEACHER', 'IT_MANAGER'), async (req, res) => {
  try {
    const { records, date, lock = true } = req.body;
    if (!records || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'records array is required with at least one entry' });
    }

    const targetDate = new Date(date || new Date());
    targetDate.setHours(0, 0, 0, 0);

    // Check if register already locked for this class/date
    const firstStudent = await prisma.student.findUnique({ where: { id: records[0].studentId } });
    if (firstStudent) {
      const existingLocked = await prisma.attendance.findFirst({
        where: {
          studentId: records[0].studentId,
          date: targetDate,
          isLocked: true
        }
      });
      if (existingLocked) {
        return res.status(400).json({ error: 'Attendance register is already locked for this date. Contact Deputy Head to make corrections.' });
      }
    }

    const results = await Promise.all(records.map(async ({ studentId, status, notes, arrivalTime }) => {
      return prisma.attendance.upsert({
        where: { studentId_date: { studentId, date: targetDate } },
        update: { status, notes: notes || null, arrivalTime: arrivalTime || null, markedById: req.user.id, isLocked: lock },
        create: {
          studentId,
          date: targetDate,
          status,
          notes: notes || null,
          arrivalTime: arrivalTime || null,
          markedById: req.user.id,
          isLocked: lock
        }
      });
    }));

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'MARK_ATTENDANCE',
        module: 'ATTENDANCE',
        details: `Marked attendance for ${results.length} students on ${targetDate.toISOString().split('T')[0]}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ saved: results.length, locked: lock, message: 'Attendance saved successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - correct attendance record (override roles)
router.put('/:id', authorize('DEPUTY_HEAD', 'DATA_MANAGER', 'IT_MANAGER'), async (req, res) => {
  try {
    const existing = await prisma.attendance.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Attendance record not found' });

    const { status, notes, arrivalTime } = req.body;

    const updated = await prisma.attendance.update({
      where: { id: req.params.id },
      data: {
        ...(status !== undefined && { status }),
        ...(notes !== undefined && { notes }),
        ...(arrivalTime !== undefined && { arrivalTime }),
        isLocked: true // re-lock after correction
      },
      include: { student: { select: { id: true, name: true, class: true } } }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'CORRECT_ATTENDANCE',
        module: 'ATTENDANCE',
        details: `Corrected attendance for ${updated.student.name} on ${existing.date.toISOString().split('T')[0]}: ${existing.status} -> ${status || existing.status}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ record: updated, message: 'Attendance corrected' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /summary - attendance summary stats
router.get('/summary', async (req, res) => {
  try {
    const { campusId, class: cls, dateFrom, dateTo } = req.query;

    const studentWhere = { isActive: true };
    const role = req.user.role;
    if (['TEACHER', 'HEAD_TEACHER', 'DEPUTY_HEAD', 'HEAD_OF_SECTION'].includes(role)) {
      studentWhere.campusId = req.user.campusId;
    } else if (campusId) {
      studentWhere.campusId = campusId;
    }
    if (cls) studentWhere.class = cls;

    const attendanceWhere = {};
    if (dateFrom) attendanceWhere.date = { gte: new Date(dateFrom) };
    if (dateTo) attendanceWhere.date = { ...(attendanceWhere.date || {}), lte: new Date(dateTo) };

    const students = await prisma.student.findMany({
      where: studentWhere,
      include: { attendance: { where: attendanceWhere } }
    });

    let totalRecords = 0;
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    let totalExcused = 0;
    const chronic = [];

    students.forEach(s => {
      const total = s.attendance.length;
      const present = s.attendance.filter(a => a.status === 'PRESENT').length;
      const absent = s.attendance.filter(a => a.status === 'ABSENT').length;
      const late = s.attendance.filter(a => a.status === 'LATE').length;
      const excused = s.attendance.filter(a => a.status === 'EXCUSED').length;
      const rate = total > 0 ? Math.round((present / total) * 100) : 100;

      totalRecords += total;
      totalPresent += present;
      totalAbsent += absent;
      totalLate += late;
      totalExcused += excused;

      if (rate < 75 && total >= 10) {
        chronic.push({ id: s.id, name: s.name, class: s.class, section: s.section, rate, present, total });
      }
    });

    const overallRate = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

    res.json({
      totalStudents: students.length,
      totalRecords,
      totalPresent,
      totalAbsent,
      totalLate,
      totalExcused,
      overallRate,
      chronicAbsentees: chronic.length,
      chronic
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /chronic - students below 75% attendance
router.get('/chronic', async (req, res) => {
  try {
    const { campusId, class: cls } = req.query;
    const studentWhere = { isActive: true };
    const role = req.user.role;
    if (['TEACHER', 'HEAD_TEACHER', 'DEPUTY_HEAD', 'HEAD_OF_SECTION'].includes(role)) {
      studentWhere.campusId = req.user.campusId;
    } else if (campusId) {
      studentWhere.campusId = campusId;
    }
    if (cls) studentWhere.class = cls;

    const students = await prisma.student.findMany({
      where: studentWhere,
      include: {
        attendance: true,
        campus: { select: { name: true } }
      }
    });

    const chronic = students
      .map(s => {
        const total = s.attendance.length;
        const present = s.attendance.filter(a => a.status === 'PRESENT').length;
        const rate = total > 0 ? Math.round((present / total) * 100) : 100;
        return { id: s.id, name: s.name, admissionNo: s.admissionNo, class: s.class, section: s.section, campus: s.campus?.name, rate, present, total };
      })
      .filter(s => s.rate < 75 && s.total >= 10)
      .sort((a, b) => a.rate - b.rate);

    res.json({ chronicAbsentees: chronic, total: chronic.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /student/:id - individual student attendance history
router.get('/student/:id', async (req, res) => {
  try {
    const { dateFrom, dateTo } = req.query;

    // Access control
    const student = await prisma.student.findUnique({ where: { id: req.params.id }, select: { id: true, name: true, class: true, parentUserId: true, userId: true } });
    if (!student) return res.status(404).json({ error: 'Student not found' });

    if (req.user.role === 'PARENT' && student.parentUserId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. You can only view your own child.' });
    }
    if (req.user.role === 'STUDENT' && student.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const where = { studentId: req.params.id };
    if (dateFrom) where.date = { gte: new Date(dateFrom) };
    if (dateTo) where.date = { ...(where.date || {}), lte: new Date(dateTo) };

    const attendance = await prisma.attendance.findMany({ where, orderBy: { date: 'desc' } });
    const total = attendance.length;
    const present = attendance.filter(a => a.status === 'PRESENT').length;
    const absent = attendance.filter(a => a.status === 'ABSENT').length;
    const late = attendance.filter(a => a.status === 'LATE').length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 100;

    res.json({ student, attendance, summary: { total, present, absent, late, rate } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /excuse/:id - parent excuses absence
router.post('/excuse/:id', authorize('PARENT', 'IT_MANAGER'), async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: 'Excuse reason is required' });

    const record = await prisma.attendance.findUnique({
      where: { id: req.params.id },
      include: { student: { select: { parentUserId: true, name: true } } }
    });
    if (!record) return res.status(404).json({ error: 'Attendance record not found' });

    // Parent can only excuse own child
    if (req.user.role === 'PARENT' && record.student.parentUserId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. You can only excuse your own child.' });
    }

    const updated = await prisma.attendance.update({
      where: { id: req.params.id },
      data: { excuseReason: reason, excusedByParent: true, status: 'EXCUSED' }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'EXCUSE_ABSENCE',
        module: 'ATTENDANCE',
        details: `Parent excused absence for ${record.student.name} on ${record.date.toISOString().split('T')[0]}: ${reason}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ record: updated, message: 'Absence excused' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
