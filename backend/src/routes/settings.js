const express = require('express');
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();
router.use(authenticate);

router.get('/campuses', async (req, res) => {
  try {
    const campuses = await prisma.campus.findMany();
    res.json({ campuses });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.get('/users', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({ include: { campus: true }, select: { id: true, name: true, email: true, role: true, campus: true, isActive: true, lastLogin: true, createdAt: true } });
    res.json({ users });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.post('/users', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const { name, email, password, role, campusId } = req.body;
    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({ data: { name, email: email.toLowerCase(), password: hashed, role, campusId: campusId || null } });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

router.patch('/users/:id/deactivate', authorize('IT_MANAGER'), async (req, res) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ message: 'User deactivated' });
  } catch(err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
