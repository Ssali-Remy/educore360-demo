const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'educore360_demo_secret_2025';
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000
};

// All 16 demo accounts
const DEMO_ACCOUNTS = [
  { email: 'admin@educore360.com',       password: 'admin123',   role: 'IT_MANAGER',           name: 'John Mukasa' },
  { email: 'director@educore360.com',     password: 'director123', role: 'DIRECTOR',            name: 'Dr. Sarah Nantongo' },
  { email: 'fc@educore360.com',           password: 'fc123',      role: 'FINANCIAL_CONTROLLER', name: 'Peter Okello' },
  { email: 'auditor@educore360.com',      password: 'auditor123', role: 'AUDITOR',              name: 'Agnes Birungi' },
  { email: 'headteacher@educore360.com',  password: 'ht123',      role: 'HEAD_TEACHER',         name: 'James Ssempijja' },
  { email: 'deputyhead@educore360.com',   password: 'dh123',      role: 'DEPUTY_HEAD',          name: 'Mary Namutebi' },
  { email: 'hod@educore360.com',          password: 'hod123',     role: 'HOD',                  name: 'Robert Kato' },
  { email: 'section@educore360.com',      password: 'section123', role: 'HEAD_OF_SECTION',      name: 'Florence Nakimera' },
  { email: 'accountant@educore360.com',   password: 'acc123',     role: 'SENIOR_ACCOUNTANT',    name: 'David Lubega' },
  { email: 'bursar@educore360.com',       password: 'bursar123',  role: 'BURSAR',               name: 'Rose Namukasa' },
  { email: 'data@educore360.com',         password: 'data123',    role: 'DATA_MANAGER',         name: 'Isaac Mugisha' },
  { email: 'exams@educore360.com',        password: 'exams123',   role: 'EXAM_COORDINATOR',     name: 'Patricia Apio' },
  { email: 'teacher@educore360.com',      password: 'teacher123', role: 'TEACHER',              name: 'Grace Nakato' },
  { email: 'subject@educore360.com',      password: 'subject123', role: 'SUBJECT_TEACHER',      name: 'Samuel Ochieng' },
  { email: 'parent@educore360.com',       password: 'parent123',  role: 'PARENT',               name: 'Margaret Auma' },
  { email: 'student@educore360.com',      password: 'student123', role: 'STUDENT',              name: 'Brian Mugisha' }
];

// POST /login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { campus: true }
    });
    if (!user || !user.isActive) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      // Log failed login
      try {
        await prisma.auditLog.create({
          data: { userId: user.id, action: 'FAILED_LOGIN', module: 'AUTH', details: `Failed login attempt for ${email}`, ipAddress: req.ip }
        });
      } catch (e) {}
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    await prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } });

    // Audit log
    try {
      await prisma.auditLog.create({
        data: { userId: user.id, action: 'LOGIN', module: 'AUTH', details: `User ${user.name} logged in`, ipAddress: req.ip || req.connection?.remoteAddress }
      });
    } catch (e) {}

    res.cookie('token', token, COOKIE_OPTIONS);
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, campus: user.campus, campusId: user.campusId }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// POST /logout
router.post('/logout', authenticate, async (req, res) => {
  try {
    await prisma.auditLog.create({
      data: { userId: req.user.id, action: 'LOGOUT', module: 'AUTH', details: `User ${req.user.name} logged out`, ipAddress: req.ip }
    });
  } catch (e) {}
  res.clearCookie('token', COOKIE_OPTIONS);
  res.json({ message: 'Logged out successfully' });
});

// GET /me
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { campus: true }
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role, campus: user.campus, campusId: user.campusId, lastLogin: user.lastLogin, isActive: user.isActive }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /demo-accounts - list available demo accounts (public)
router.get('/demo-accounts', (req, res) => {
  res.json({
    accounts: DEMO_ACCOUNTS.map(a => ({
      email: a.email,
      password: a.password,
      role: a.role,
      name: a.name
    }))
  });
});

module.exports = router;
