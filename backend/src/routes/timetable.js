const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { class: cls, section, campusId } = req.query;
    const where = {};
    if (cls) where.class = cls;
    if (section) where.section = section;
    if (campusId) where.campusId = campusId;
    const timetable = await prisma.timetable.findMany({ where, orderBy: [{ dayOfWeek: 'asc' }, { period: 'asc' }] });
    res.json({ timetable });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
