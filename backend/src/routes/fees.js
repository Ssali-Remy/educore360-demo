const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate, authorize } = require('../middleware/auth');
const { CURRENT_YEAR, CURRENT_TERM } = require('../lib/constants');

router.use(authenticate);

// Helper: scope campus based on role
function campusScope(user, queryFilter) {
  if (['BURSAR'].includes(user.role)) {
    return user.campusId; // Bursar locked to own campus
  }
  if (['HEAD_TEACHER', 'DEPUTY_HEAD', 'HEAD_OF_SECTION'].includes(user.role)) {
    return user.campusId;
  }
  // SENIOR_ACCOUNTANT, FINANCIAL_CONTROLLER, DIRECTOR, IT_MANAGER, AUDITOR see all or filter
  return queryFilter || undefined;
}

// GET / - fee ledger, paginated, filterable
router.get('/', async (req, res) => {
  try {
    const { campus, class: cls, status, search, term = 1, year = 2025, page = 1, limit = 50 } = req.query;
    const where = { term: parseInt(term), year: parseInt(year) };
    if (status) where.status = status;

    const studentWhere = { isActive: true };
    const scopedCampus = campusScope(req.user, campus);
    if (scopedCampus) studentWhere.campusId = scopedCampus;
    if (cls) studentWhere.class = cls;
    if (search) {
      studentWhere.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { admissionNo: { contains: search, mode: 'insensitive' } }
      ];
    }

    where.student = studentWhere;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [records, total] = await Promise.all([
      prisma.feeRecord.findMany({
        where,
        include: { student: { include: { campus: true } } },
        orderBy: { balance: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.feeRecord.count({ where })
    ]);

    res.json({ records, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /summary - totals, collection rate, per-campus breakdown
router.get('/summary', async (req, res) => {
  try {
    const { term = 1, year = CURRENT_YEAR } = req.query;
    const baseWhere = { term: parseInt(term), year: parseInt(year) };

    // Scope for bursar
    if (req.user.role === 'BURSAR') {
      baseWhere.student = { campusId: req.user.campusId };
    }

    const records = await prisma.feeRecord.findMany({
      where: baseWhere,
      include: { student: { include: { campus: true } } }
    });

    const totalBilled = records.reduce((s, r) => s + r.totalFee, 0);
    const totalCollected = records.reduce((s, r) => s + r.amountPaid, 0);
    const outstanding = records.reduce((s, r) => s + r.balance, 0);
    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

    // Per-campus breakdown
    const campusMap = {};
    records.forEach(r => {
      const cName = r.student?.campus?.name || 'Unknown';
      if (!campusMap[cName]) campusMap[cName] = { billed: 0, collected: 0, outstanding: 0 };
      campusMap[cName].billed += r.totalFee;
      campusMap[cName].collected += r.amountPaid;
      campusMap[cName].outstanding += r.balance;
    });

    const methodStats = await prisma.payment.groupBy({
      by: ['method'],
      _sum: { amount: true },
      where: { year: parseInt(year), term: parseInt(term), isReversed: false }
    });

    res.json({ totalBilled, totalCollected, outstanding, collectionRate, campusBreakdown: campusMap, methodBreakdown: methodStats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /arrears - students with balance > 0
router.get('/arrears', async (req, res) => {
  try {
    const { term = 1, year = CURRENT_YEAR, sort = 'desc', page = 1, limit = 50 } = req.query;
    const where = { term: parseInt(term), year: parseInt(year), balance: { gt: 0 } };

    const scopedCampus = campusScope(req.user, req.query.campus);
    if (scopedCampus) where.student = { campusId: scopedCampus };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [records, total] = await Promise.all([
      prisma.feeRecord.findMany({
        where,
        include: { student: { include: { campus: true } } },
        orderBy: { balance: sort === 'asc' ? 'asc' : 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.feeRecord.count({ where })
    ]);

    res.json({ records, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /payment - record payment with receipt number
router.post('/payment', authorize('BURSAR', 'SENIOR_ACCOUNTANT', 'FINANCIAL_CONTROLLER', 'IT_MANAGER', 'DIRECTOR'), async (req, res) => {
  try {
    const { studentId, amount, method, reference, notes, term = 1, year = CURRENT_YEAR } = req.body;
    if (!studentId || !amount || !method) {
      return res.status(400).json({ error: 'studentId, amount, method are required' });
    }

    // Generate receipt RCP-YYYY-NNNNNN
    const yr = parseInt(year);
    const payCount = await prisma.payment.count({ where: { receiptNo: { startsWith: `RCP-${yr}` } } });
    const receiptNo = `RCP-${yr}-${String(payCount + 1).padStart(6, '0')}`;

    const payment = await prisma.payment.create({
      data: {
        studentId,
        amount: parseFloat(amount),
        method,
        reference: reference || null,
        receiptNo,
        notes: notes || null,
        receivedBy: req.user.name,
        term: parseInt(term),
        year: yr
      },
      include: { student: true }
    });

    // Update fee record balance
    const feeRecord = await prisma.feeRecord.findFirst({ where: { studentId, year: yr, term: parseInt(term) } });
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

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'RECORD_PAYMENT',
        module: 'FEES',
        details: `Payment ${receiptNo}: UGX ${parseFloat(amount).toLocaleString()} for student ${studentId} via ${method}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    // Notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        type: 'FEE',
        title: 'Payment Recorded',
        message: `Payment of UGX ${parseFloat(amount).toLocaleString()} recorded for ${payment.student.name} (${receiptNo})`
      }
    }).catch(() => {});

    res.json({ payment, receiptNo, message: 'Payment recorded successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// POST /payment/:id/reverse - reverse a payment (FINANCIAL_CONTROLLER only)
router.post('/payment/:id/reverse', authorize('FINANCIAL_CONTROLLER'), async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: 'Reversal reason is required' });

    const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    if (payment.isReversed) return res.status(400).json({ error: 'Payment already reversed' });

    // Reverse payment
    await prisma.payment.update({
      where: { id: req.params.id },
      data: { isReversed: true, reversalReason: reason }
    });

    // Adjust fee record
    const feeRecord = await prisma.feeRecord.findFirst({ where: { studentId: payment.studentId, year: payment.year, term: payment.term } });
    if (feeRecord) {
      const newPaid = Math.max(0, feeRecord.amountPaid - payment.amount);
      const newBalance = feeRecord.totalFee - newPaid;
      await prisma.feeRecord.update({
        where: { id: feeRecord.id },
        data: {
          amountPaid: newPaid,
          balance: Math.max(0, newBalance),
          status: newBalance <= 0 ? 'PAID' : newPaid > 0 ? 'PARTIAL' : 'PENDING'
        }
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'REVERSE_PAYMENT',
        module: 'FEES',
        details: `Reversed payment ${payment.receiptNo || payment.id}: UGX ${payment.amount.toLocaleString()}. Reason: ${reason}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ message: 'Payment reversed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /student/:id/payments - payment history for a student
router.get('/student/:id/payments', async (req, res) => {
  try {
    const { term, year } = req.query;
    const paymentWhere = { studentId: req.params.id };
    if (term) paymentWhere.term = parseInt(term);
    if (year) paymentWhere.year = parseInt(year);

    const [payments, feeRecords, student] = await Promise.all([
      prisma.payment.findMany({ where: paymentWhere, orderBy: { createdAt: 'desc' } }),
      prisma.feeRecord.findMany({ where: { studentId: req.params.id }, orderBy: [{ year: 'desc' }, { term: 'desc' }] }),
      prisma.student.findUnique({ where: { id: req.params.id }, select: { id: true, name: true, admissionNo: true, class: true } })
    ]);

    res.json({ payments, feeRecords, student });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /structures - fee structures
router.get('/structures', async (req, res) => {
  try {
    const { campusId, term, year } = req.query;
    const where = {};
    if (campusId) where.campusId = campusId;
    if (term) where.term = parseInt(term);
    if (year) where.year = parseInt(year);

    const structures = await prisma.feeStructure.findMany({
      where,
      include: { campus: true },
      orderBy: [{ year: 'desc' }, { term: 'desc' }, { classLevel: 'asc' }]
    });

    res.json({ structures });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /structures/:id - update fee structure
router.put('/structures/:id', authorize('IT_MANAGER', 'FINANCIAL_CONTROLLER'), async (req, res) => {
  try {
    const { tuition, transport, meals, activities } = req.body;
    const existing = await prisma.feeStructure.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Fee structure not found' });

    const newTuition = tuition !== undefined ? parseFloat(tuition) : existing.tuition;
    const newTransport = transport !== undefined ? parseFloat(transport) : existing.transport;
    const newMeals = meals !== undefined ? parseFloat(meals) : existing.meals;
    const newActivities = activities !== undefined ? parseFloat(activities) : existing.activities;
    const total = newTuition + newTransport + newMeals + newActivities;

    const structure = await prisma.feeStructure.update({
      where: { id: req.params.id },
      data: { tuition: newTuition, transport: newTransport, meals: newMeals, activities: newActivities, total },
      include: { campus: true }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'UPDATE_FEE_STRUCTURE',
        module: 'FEES',
        details: `Updated fee structure for ${structure.classLevel} - ${structure.campus?.name}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ structure, message: 'Fee structure updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /petty-cash - petty cash log
router.get('/petty-cash', authorize('BURSAR', 'SENIOR_ACCOUNTANT', 'FINANCIAL_CONTROLLER', 'IT_MANAGER', 'DIRECTOR', 'AUDITOR'), async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const where = {};
    if (['BURSAR'].includes(req.user.role)) {
      where.campusId = req.user.campusId;
    }
    if (req.query.campusId) where.campusId = req.query.campusId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [entries, total] = await Promise.all([
      prisma.pettyCash.findMany({ where, orderBy: { date: 'desc' }, skip, take: parseInt(limit) }),
      prisma.pettyCash.count({ where })
    ]);

    res.json({ entries, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /petty-cash - add petty cash entry
router.post('/petty-cash', authorize('BURSAR', 'IT_MANAGER'), async (req, res) => {
  try {
    const { description, amountIn, amountOut } = req.body;
    if (!description) return res.status(400).json({ error: 'description is required' });
    if (!amountIn && !amountOut) return res.status(400).json({ error: 'amountIn or amountOut is required' });

    // Get last balance for this campus
    const lastEntry = await prisma.pettyCash.findFirst({
      where: { campusId: req.user.campusId },
      orderBy: { date: 'desc' }
    });
    const prevBalance = lastEntry ? lastEntry.balance : 0;
    const balance = prevBalance + parseFloat(amountIn || 0) - parseFloat(amountOut || 0);

    const entry = await prisma.pettyCash.create({
      data: {
        description,
        amountIn: parseFloat(amountIn || 0),
        amountOut: parseFloat(amountOut || 0),
        balance,
        recordedBy: req.user.name,
        campusId: req.user.campusId
      }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'PETTY_CASH_ENTRY',
        module: 'FEES',
        details: `Petty cash: ${description} (In: ${amountIn || 0}, Out: ${amountOut || 0})`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.status(201).json({ entry, message: 'Petty cash entry recorded' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// POST /reconciliation/upload - upload bank reconciliation data
router.post('/reconciliation/upload', authorize('SENIOR_ACCOUNTANT', 'IT_MANAGER', 'FINANCIAL_CONTROLLER'), async (req, res) => {
  try {
    const { records } = req.body; // Array of { source, transactionRef, amount, studentId, campusId }
    if (!records || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'records array is required' });
    }

    const created = await Promise.all(records.map(async (r) => {
      // Attempt auto-match against payments
      let matched = false;
      let matchedPaymentId = null;

      if (r.transactionRef) {
        const existingPayment = await prisma.payment.findFirst({
          where: { reference: r.transactionRef, isReversed: false }
        });
        if (existingPayment) {
          matched = true;
          matchedPaymentId = existingPayment.id;
        }
      }

      return prisma.bankReconciliation.create({
        data: {
          source: r.source,
          transactionRef: r.transactionRef,
          amount: parseFloat(r.amount),
          studentId: r.studentId || null,
          matched,
          matchedPaymentId,
          campusId: r.campusId || req.user.campusId
        }
      });
    }));

    const matchedCount = created.filter(c => c.matched).length;

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'UPLOAD_RECONCILIATION',
        module: 'FEES',
        details: `Uploaded ${records.length} reconciliation records, ${matchedCount} auto-matched`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ uploaded: created.length, matched: matchedCount, message: 'Reconciliation data uploaded' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /reconciliation - view reconciliation status
router.get('/reconciliation', authorize('SENIOR_ACCOUNTANT', 'FINANCIAL_CONTROLLER', 'IT_MANAGER', 'DIRECTOR', 'AUDITOR'), async (req, res) => {
  try {
    const { matched, source, campusId, page = 1, limit = 50 } = req.query;
    const where = {};
    if (matched !== undefined) where.matched = matched === 'true';
    if (source) where.source = source;
    if (campusId) where.campusId = campusId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [records, total, matchedCount, unmatchedCount] = await Promise.all([
      prisma.bankReconciliation.findMany({ where, orderBy: { uploadedAt: 'desc' }, skip, take: parseInt(limit) }),
      prisma.bankReconciliation.count({ where }),
      prisma.bankReconciliation.count({ where: { ...where, matched: true } }),
      prisma.bankReconciliation.count({ where: { ...where, matched: false } })
    ]);

    res.json({ records, total, matchedCount, unmatchedCount, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
