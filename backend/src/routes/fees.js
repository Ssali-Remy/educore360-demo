const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

router.use(authenticate);

// Get all fee records
router.get('/', async (req, res) => {
  try {
    const { campus, class: cls, status, search, page = 1, limit = 50 } = req.query;
    const where = {};
    if (status) where.status = status;

    const studentWhere = { isActive: true };
    if (campus) studentWhere.campusId = campus;
    if (cls) studentWhere.class = cls;
    if (search) studentWhere.name = { contains: search, mode: 'insensitive' };

    const records = await prisma.feeRecord.findMany({
      where: { ...where, year: 2025, term: 1, student: studentWhere },
      include: { student: { include: { campus: true } } },
      orderBy: { balance: 'desc' },
      skip: (page - 1) * limit,
      take: parseInt(limit)
    });

    const total = await prisma.feeRecord.count({ where: { ...where, year: 2025, term: 1, student: studentWhere } });
    res.json({ records, total, page: parseInt(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Record payment
router.post('/payment', authorize('BURSAR', 'IT_MANAGER', 'DIRECTOR'), async (req, res) => {
  try {
    const { studentId, amount, method, reference, notes } = req.body;
    if (!studentId || !amount || !method) return res.status(400).json({ error: 'studentId, amount, method required' });

    const payment = await prisma.payment.create({
      data: {
        studentId,
        amount: parseFloat(amount),
        method,
        reference: reference || null,
        notes: notes || null,
        receivedBy: req.user.name,
        term: 1,
        year: 2025
      },
      include: { student: true }
    });

    // Update fee record
    const feeRecord = await prisma.feeRecord.findFirst({ where: { studentId, year: 2025, term: 1 } });
    if (feeRecord) {
      const newPaid = feeRecord.amountPaid + parseFloat(amount);
      const newBalance = feeRecord.totalFee - newPaid;
      await prisma.feeRecord.update({
        where: { id: feeRecord.id },
        data: {
          amountPaid: newPaid,
          balance: Math.max(0, newBalance),
          status: newBalance <= 0 ? 'PAID' : newBalance < feeRecord.totalFee ? 'PARTIAL' : 'PENDING'
        }
      });
    }

    // Create notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        type: 'FEE',
        title: 'Payment Recorded',
        message: `Payment of UGX ${parseFloat(amount).toLocaleString()} recorded for ${payment.student.name}`
      }
    }).catch(() => {});

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'RECORD_PAYMENT',
        module: 'FEES',
        details: `Recorded UGX ${amount} payment for student ${studentId} via ${method}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ payment, message: 'Payment recorded successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Get payment history for student
router.get('/student/:id/payments', async (req, res) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { studentId: req.params.id },
      orderBy: { createdAt: 'desc' }
    });
    const feeRecord = await prisma.feeRecord.findFirst({ where: { studentId: req.params.id, year: 2025, term: 1 } });
    const student = await prisma.student.findUnique({ where: { id: req.params.id } });
    res.json({ payments, feeRecord, student });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get arrears
router.get('/arrears', async (req, res) => {
  try {
    const records = await prisma.feeRecord.findMany({
      where: { year: 2025, term: 1, balance: { gt: 0 } },
      include: { student: { include: { campus: true } } },
      orderBy: { balance: 'desc' }
    });
    res.json({ records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get fee summary
router.get('/summary', async (req, res) => {
  try {
    const records = await prisma.feeRecord.findMany({ where: { year: 2025, term: 1 } });
    const totalBilled = records.reduce((s, r) => s + r.totalFee, 0);
    const totalCollected = records.reduce((s, r) => s + r.amountPaid, 0);
    const outstanding = records.reduce((s, r) => s + r.balance, 0);
    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

    const methodStats = await prisma.payment.groupBy({
      by: ['method'],
      _sum: { amount: true },
      where: { year: 2025, term: 1 }
    });

    res.json({ totalBilled, totalCollected, outstanding, collectionRate, methodBreakdown: methodStats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
