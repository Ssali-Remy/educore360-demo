const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { campusId, class: cls, search, page = 1, limit = 50 } = req.query;
    const where = { isActive: true };
    if (campusId) where.campusId = campusId;
    if (cls) where.class = cls;
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const students = await prisma.student.findMany({
      where, include: { campus: true, feeRecords: { where: { year: 2025, term: 1 } } },
      orderBy: { name: 'asc' }, skip: (page - 1) * limit, take: parseInt(limit)
    });
    const total = await prisma.student.count({ where });
    res.json({ students, total });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.params.id },
      include: { campus: true, feeRecords: true, attendance: { orderBy: { date: 'desc' }, take: 30 }, marks: { orderBy: { createdAt: 'desc' } } }
    });
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json({ student });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
