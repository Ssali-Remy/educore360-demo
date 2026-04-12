const router = require('express').Router();
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { CURRENT_YEAR, CURRENT_TERM } = require('../lib/constants');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET / - all settings
router.get('/', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const settings = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
    const settingsMap = {};
    settings.forEach(s => { settingsMap[s.key] = s.value; });
    res.json({ settings: settingsMap, raw: settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT / - update settings
router.put('/', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const { settings } = req.body; // { key: value, ... }
    if (!settings || typeof settings !== 'object') return res.status(400).json({ error: 'settings object is required' });

    const results = [];
    for (const [key, value] of Object.entries(settings)) {
      const result = await prisma.systemSetting.upsert({
        where: { key },
        create: { key, value: String(value), updatedBy: req.user.id },
        update: { value: String(value), updatedBy: req.user.id }
      });
      results.push(result);
    }

    // Audit
    try {
      await prisma.auditLog.create({
        data: { userId: req.user.id, action: 'UPDATE_SETTINGS', module: 'SETTINGS', details: `Updated ${results.length} settings`, ipAddress: req.ip }
      });
    } catch (e) { /* non-critical */ }

    res.json({ settings: results, message: 'Settings updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /academic-year - current year and term
router.get('/academic-year', async (req, res) => {
  try {
    const [yearSetting, termSetting] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: 'academic_year' } }),
      prisma.systemSetting.findUnique({ where: { key: 'current_term' } })
    ]);
    res.json({
      academicYear: yearSetting?.value || String(CURRENT_YEAR),
      currentTerm: termSetting?.value || '1'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /campuses - list campuses (available to all authenticated users)
router.get('/campuses', async (req, res) => {
  try {
    const campuses = await prisma.campus.findMany();
    res.json({ campuses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── User Management ──────────────────────────────

// GET /users - user management list
router.get('/users', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const { search, role, campusId, page = 1, limit = 50 } = req.query;
    const where = {};
    if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }];
    if (role) where.role = role;
    if (campusId) where.campusId = campusId;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: { campus: true },
        select: { id: true, name: true, email: true, role: true, campus: true, campusId: true, isActive: true, lastLogin: true, createdAt: true },
        orderBy: { name: 'asc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.user.count({ where })
    ]);
    res.json({ users, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /users - create user
router.post('/users', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const { name, email, password, role, campusId } = req.body;
    if (!name || !email || !password || !role) return res.status(400).json({ error: 'name, email, password, and role are required' });

    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase(), password: hashed, role, campusId: campusId || null }
    });

    // Audit
    try {
      await prisma.auditLog.create({
        data: { userId: req.user.id, action: 'CREATE_USER', module: 'SETTINGS', details: `Created user ${name} (${role})`, ipAddress: req.ip }
      });
    } catch (e) { /* non-critical */ }

    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, message: 'User created' });
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ error: 'Email already exists' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /users/:id - update user role/campus
router.put('/users/:id', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const { name, email, role, campusId, isActive } = req.body;
    const data = {};
    if (name !== undefined) data.name = name;
    if (email !== undefined) data.email = email.toLowerCase();
    if (role !== undefined) data.role = role;
    if (campusId !== undefined) data.campusId = campusId;
    if (isActive !== undefined) data.isActive = isActive;

    const user = await prisma.user.update({ where: { id: req.params.id }, data });

    // Audit
    try {
      await prisma.auditLog.create({
        data: { userId: req.user.id, action: 'UPDATE_USER', module: 'SETTINGS', details: `Updated user ${user.name}`, ipAddress: req.ip }
      });
    } catch (e) { /* non-critical */ }

    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive }, message: 'User updated' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /users/:id/deactivate - deactivate user
router.put('/users/:id/deactivate', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const user = await prisma.user.update({ where: { id: req.params.id }, data: { isActive: false } });

    try {
      await prisma.auditLog.create({
        data: { userId: req.user.id, action: 'DEACTIVATE_USER', module: 'SETTINGS', details: `Deactivated user ${user.name}`, ipAddress: req.ip }
      });
    } catch (e) { /* non-critical */ }

    res.json({ message: 'User deactivated' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /users/:id/reset-password - reset password
router.put('/users/:id/reset-password', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: req.params.id }, data: { password: hashed } });

    try {
      await prisma.auditLog.create({
        data: { userId: req.user.id, action: 'RESET_PASSWORD', module: 'SETTINGS', details: `Reset password for user ${req.params.id}`, ipAddress: req.ip }
      });
    } catch (e) { /* non-critical */ }

    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    res.status(500).json({ error: err.message });
  }
});

// ── Audit & Security ─────────────────────────────

// GET /audit-log - audit log with filters
router.get('/audit-log', authorize('IT_MANAGER', 'AUDITOR'), async (req, res) => {
  try {
    const { action, module, userId, dateFrom, dateTo, page = 1, limit = 50 } = req.query;
    const where = {};
    if (action) where.action = { contains: action, mode: 'insensitive' };
    if (module) where.module = module;
    if (userId) where.userId = userId;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: { user: { select: { name: true, role: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.auditLog.count({ where })
    ]);
    res.json({ logs, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /security - security dashboard
router.get('/security', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const [failedLogins, totalUsers, activeUsers, recentLogins] = await Promise.all([
      prisma.auditLog.count({ where: { action: 'FAILED_LOGIN', createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }),
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.auditLog.findMany({
        where: { action: 'LOGIN' },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { user: { select: { name: true, role: true } } }
      })
    ]);

    // Active sessions estimate (users logged in last 24h)
    const activeSessions = await prisma.user.count({
      where: { lastLogin: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }
    });

    res.json({
      failedLogins24h: failedLogins,
      totalUsers,
      activeUsers,
      inactiveUsers: totalUsers - activeUsers,
      activeSessions,
      recentLogins
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Backward compat
router.patch('/users/:id/deactivate', authorize('IT_MANAGER'), async (req, res) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ message: 'User deactivated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
