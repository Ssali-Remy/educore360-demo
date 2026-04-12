const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET / - list clubs
router.get('/', async (req, res) => {
  try {
    const { campusId } = req.query;
    const where = { isActive: true };
    if (campusId) where.campusId = campusId;

    const clubs = await prisma.club.findMany({
      where,
      include: {
        campus: true,
        _count: { select: { memberships: { where: { status: 'APPROVED' } } } }
      },
      orderBy: { name: 'asc' }
    });

    const result = clubs.map(c => ({
      ...c,
      memberCount: c._count.memberships,
      _count: undefined
    }));
    res.json({ clubs: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create club
router.post('/', authorize('IT_MANAGER', 'HEAD_TEACHER'), async (req, res) => {
  try {
    const { name, description, days, time, maxMembers, fee, campusId, clubMasterId } = req.body;
    if (!name || !campusId) return res.status(400).json({ error: 'name and campusId are required' });

    const club = await prisma.club.create({
      data: { name, description, days, time, maxMembers: parseInt(maxMembers) || 30, fee: parseFloat(fee) || 0, campusId, clubMasterId }
    });
    res.status(201).json({ club, message: 'Club created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update club
router.put('/:id', authorize('IT_MANAGER', 'HEAD_TEACHER'), async (req, res) => {
  try {
    const data = {};
    const fields = ['name', 'description', 'days', 'time', 'maxMembers', 'fee', 'clubMasterId', 'isActive'];
    fields.forEach(f => { if (req.body[f] !== undefined) data[f] = req.body[f]; });
    if (data.maxMembers) data.maxMembers = parseInt(data.maxMembers);
    if (data.fee !== undefined) data.fee = parseFloat(data.fee);

    const club = await prisma.club.update({ where: { id: req.params.id }, data });
    res.json({ club, message: 'Club updated' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Club not found' });
    res.status(500).json({ error: err.message });
  }
});

// GET /:id/members - club members
router.get('/:id/members', async (req, res) => {
  try {
    const memberships = await prisma.clubMembership.findMany({
      where: { clubId: req.params.id },
      include: { student: { select: { id: true, name: true, class: true, section: true } } },
      orderBy: { joinedAt: 'desc' }
    });
    res.json({ memberships });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /:id/join - request to join (STUDENT)
router.post('/:id/join', async (req, res) => {
  try {
    const { studentId } = req.body;
    if (!studentId) return res.status(400).json({ error: 'studentId is required' });

    const club = await prisma.club.findUnique({ where: { id: req.params.id }, include: { _count: { select: { memberships: { where: { status: 'APPROVED' } } } } } });
    if (!club) return res.status(404).json({ error: 'Club not found' });
    if (club._count.memberships >= club.maxMembers) return res.status(400).json({ error: 'Club is full' });

    const membership = await prisma.clubMembership.create({
      data: { clubId: req.params.id, studentId, status: 'PENDING' }
    });
    res.status(201).json({ membership, message: 'Join request submitted' });
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ error: 'Student already in this club' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /membership/:id/approve - approve membership
router.put('/membership/:id/approve', authorize('IT_MANAGER', 'HEAD_TEACHER', 'TEACHER'), async (req, res) => {
  try {
    const { status } = req.body; // APPROVED or REJECTED
    const membership = await prisma.clubMembership.update({
      where: { id: req.params.id },
      data: { status: status || 'APPROVED' }
    });
    res.json({ membership, message: `Membership ${membership.status.toLowerCase()}` });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Membership not found' });
    res.status(500).json({ error: err.message });
  }
});

// POST /:id/attendance - mark club attendance
router.post('/:id/attendance', authorize('IT_MANAGER', 'HEAD_TEACHER', 'TEACHER'), async (req, res) => {
  try {
    const { date, records } = req.body; // records: [{ studentId, present }]
    if (!records || !records.length) return res.status(400).json({ error: 'records array is required' });

    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    const results = [];
    for (const r of records) {
      const record = await prisma.clubAttendance.upsert({
        where: { clubId_studentId_date: { clubId: req.params.id, studentId: r.studentId, date: attendanceDate } },
        create: { clubId: req.params.id, studentId: r.studentId, date: attendanceDate, present: r.present !== false },
        update: { present: r.present !== false }
      });
      results.push(record);
    }
    res.json({ attendance: results, message: 'Attendance recorded' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /:id/activity - log activity
router.post('/:id/activity', authorize('IT_MANAGER', 'HEAD_TEACHER', 'TEACHER'), async (req, res) => {
  try {
    const { date, description, achievement } = req.body;
    if (!description) return res.status(400).json({ error: 'description is required' });

    const activity = await prisma.clubActivity.create({
      data: { clubId: req.params.id, date: date ? new Date(date) : new Date(), description, achievement }
    });
    res.json({ activity, message: 'Activity logged' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
