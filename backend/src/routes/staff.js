const router = require('express').Router();
const prisma = require('../lib/prisma');
const { CURRENT_YEAR, CURRENT_TERM } = require('../lib/constants');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Calculate PAYE (Uganda rates)
function calculatePAYE(gross) {
  let paye = 0;
  if (gross <= 235000) return 0;
  if (gross <= 335000) paye = (gross - 235000) * 0.10;
  else if (gross <= 410000) paye = (100000 * 0.10) + ((gross - 335000) * 0.20);
  else paye = (100000 * 0.10) + (75000 * 0.20) + ((gross - 410000) * 0.30);
  return Math.round(paye);
}

// ── Staff Directory ──────────────────────────────

// GET / - staff directory with search/filter
router.get('/', async (req, res) => {
  try {
    const { campusId, role, search, page = 1, limit = 50 } = req.query;
    const where = { isActive: true };
    if (campusId) where.campusId = campusId;
    if (role) where.role = { contains: role, mode: 'insensitive' };
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const [staff, total] = await Promise.all([
      prisma.staff.findMany({
        where,
        include: { campus: true, leaveRequests: { where: { status: 'PENDING' } } },
        orderBy: { name: 'asc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.staff.count({ where })
    ]);
    res.json({ staff, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - full staff profile
router.get('/:id', async (req, res) => {
  try {
    const staff = await prisma.staff.findUnique({
      where: { id: req.params.id },
      include: {
        campus: true,
        payrolls: { orderBy: { year: 'desc' }, take: 12 },
        leaveRequests: { orderBy: { createdAt: 'desc' }, take: 20 },
        appraisals: { orderBy: { year: 'desc' }, take: 10 },
        disciplinary: { orderBy: { date: 'desc' }, take: 10 }
      }
    });
    if (!staff) return res.status(404).json({ error: 'Staff not found' });
    res.json({ staff });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create staff (IT_MANAGER only)
router.post('/', authorize('IT_MANAGER'), async (req, res) => {
  try {
    const { name, employeeNo, role, department, campusId, email, phone, salary, nssf, tin, bankAccount, bankName, qualification, joinDate, contractStart, contractEnd, emergencyName, emergencyPhone } = req.body;
    if (!name || !employeeNo || !role || !campusId || !salary) {
      return res.status(400).json({ error: 'Name, employeeNo, role, campusId, and salary are required' });
    }
    const staff = await prisma.staff.create({
      data: { name, employeeNo, role, department, campusId, email, phone, salary: parseFloat(salary), nssf, tin, bankAccount, bankName, qualification, joinDate: joinDate ? new Date(joinDate) : null, contractStart: contractStart ? new Date(contractStart) : null, contractEnd: contractEnd ? new Date(contractEnd) : null, emergencyName, emergencyPhone }
    });
    res.status(201).json({ staff, message: 'Staff created successfully' });
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ error: 'Employee number already exists' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update staff (IT_MANAGER, HEAD_TEACHER)
router.put('/:id', authorize('IT_MANAGER', 'HEAD_TEACHER'), async (req, res) => {
  try {
    const { name, role, department, campusId, email, phone, salary, nssf, tin, bankAccount, bankName, qualification, contractStart, contractEnd, emergencyName, emergencyPhone, isActive } = req.body;
    const data = {};
    if (name !== undefined) data.name = name;
    if (role !== undefined) data.role = role;
    if (department !== undefined) data.department = department;
    if (campusId !== undefined) data.campusId = campusId;
    if (email !== undefined) data.email = email;
    if (phone !== undefined) data.phone = phone;
    if (salary !== undefined) data.salary = parseFloat(salary);
    if (nssf !== undefined) data.nssf = nssf;
    if (tin !== undefined) data.tin = tin;
    if (bankAccount !== undefined) data.bankAccount = bankAccount;
    if (bankName !== undefined) data.bankName = bankName;
    if (qualification !== undefined) data.qualification = qualification;
    if (contractStart !== undefined) data.contractStart = new Date(contractStart);
    if (contractEnd !== undefined) data.contractEnd = new Date(contractEnd);
    if (emergencyName !== undefined) data.emergencyName = emergencyName;
    if (emergencyPhone !== undefined) data.emergencyPhone = emergencyPhone;
    if (isActive !== undefined) data.isActive = isActive;

    const staff = await prisma.staff.update({ where: { id: req.params.id }, data });
    res.json({ staff, message: 'Staff updated successfully' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Staff not found' });
    res.status(500).json({ error: err.message });
  }
});

// ── Leave Management ─────────────────────────────

// POST /leave - submit leave request (any authenticated staff)
router.post('/leave', async (req, res) => {
  try {
    const { staffId, leaveType, startDate, endDate, reason, actingOfficer } = req.body;
    if (!staffId || !leaveType || !startDate || !endDate) {
      return res.status(400).json({ error: 'staffId, leaveType, startDate, and endDate are required' });
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

    const leave = await prisma.leaveRequest.create({
      data: { staffId, leaveType, startDate: start, endDate: end, days, reason, actingOfficer }
    });
    res.status(201).json({ leave, message: 'Leave request submitted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /leave/:id/approve - approve leave (HEAD_TEACHER, DIRECTOR)
router.put('/leave/:id/approve', authorize('HEAD_TEACHER', 'DIRECTOR'), async (req, res) => {
  try {
    const leave = await prisma.leaveRequest.update({
      where: { id: req.params.id },
      data: { status: 'APPROVED', approvedBy: req.user.id }
    });
    res.json({ leave, message: 'Leave approved' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Leave request not found' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /leave/:id/decline - decline leave with reason
router.put('/leave/:id/decline', authorize('HEAD_TEACHER', 'DIRECTOR'), async (req, res) => {
  try {
    const { declineReason } = req.body;
    const leave = await prisma.leaveRequest.update({
      where: { id: req.params.id },
      data: { status: 'DECLINED', declineReason, approvedBy: req.user.id }
    });
    res.json({ leave, message: 'Leave declined' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Leave request not found' });
    res.status(500).json({ error: err.message });
  }
});

// GET /leave/calendar - who is on leave per day
router.get('/leave/calendar', async (req, res) => {
  try {
    const { month, year } = req.query;
    const m = parseInt(month) || new Date().getMonth() + 1;
    const y = parseInt(year) || CURRENT_YEAR;
    const startOfMonth = new Date(y, m - 1, 1);
    const endOfMonth = new Date(y, m, 0, 23, 59, 59);

    const leaves = await prisma.leaveRequest.findMany({
      where: {
        status: 'APPROVED',
        startDate: { lte: endOfMonth },
        endDate: { gte: startOfMonth }
      },
      include: { staff: { select: { name: true, role: true, campusId: true } } }
    });
    res.json({ leaves, month: m, year: y });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Payroll ──────────────────────────────────────

// POST /payroll/calculate - calculate monthly payroll (SENIOR_ACCOUNTANT)
router.post('/payroll/calculate', authorize('SENIOR_ACCOUNTANT', 'IT_MANAGER'), async (req, res) => {
  try {
    const { month, year } = req.body;
    if (!month || !year) return res.status(400).json({ error: 'month and year are required' });

    const staffList = await prisma.staff.findMany({ where: { isActive: true } });
    const payrolls = [];

    for (const s of staffList) {
      const gross = s.salary;
      const nssfEmployee = Math.round(gross * 0.05);
      const nssfEmployer = Math.round(gross * 0.10);
      const paye = calculatePAYE(gross);
      const netSalary = gross - nssfEmployee - paye;

      const payroll = await prisma.payroll.upsert({
        where: { staffId_month_year: { staffId: s.id, month: parseInt(month), year: parseInt(year) } },
        create: { staffId: s.id, month: parseInt(month), year: parseInt(year), basicSalary: gross, allowances: 0, grossSalary: gross, nssfEmployee, nssfEmployer, paye, netSalary, status: 'PENDING' },
        update: { basicSalary: gross, grossSalary: gross, nssfEmployee, nssfEmployer, paye, netSalary }
      });
      payrolls.push(payroll);
    }

    const totals = payrolls.reduce((acc, p) => ({
      gross: acc.gross + p.grossSalary,
      nssfEmployee: acc.nssfEmployee + p.nssfEmployee,
      nssfEmployer: acc.nssfEmployer + p.nssfEmployer,
      paye: acc.paye + p.paye,
      net: acc.net + p.netSalary
    }), { gross: 0, nssfEmployee: 0, nssfEmployer: 0, paye: 0, net: 0 });

    res.json({ payrolls, totals, month: parseInt(month), year: parseInt(year), message: 'Payroll calculated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /payroll/approve - FC approves payroll
router.put('/payroll/approve', authorize('FINANCIAL_CONTROLLER'), async (req, res) => {
  try {
    const { month, year } = req.body;
    const updated = await prisma.payroll.updateMany({
      where: { month: parseInt(month), year: parseInt(year), status: 'PENDING' },
      data: { status: 'FC_APPROVED' }
    });
    res.json({ count: updated.count, message: 'Payroll approved by Financial Controller' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /payroll/sign-off - Director signs off
router.put('/payroll/sign-off', authorize('DIRECTOR'), async (req, res) => {
  try {
    const { month, year } = req.body;
    const updated = await prisma.payroll.updateMany({
      where: { month: parseInt(month), year: parseInt(year), status: 'FC_APPROVED' },
      data: { status: 'DIRECTOR_SIGNED' }
    });
    res.json({ count: updated.count, message: 'Payroll signed off by Director' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /payroll/:staffId/:month/:year - individual payslip
router.get('/payroll/:staffId/:month/:year', async (req, res) => {
  try {
    const { staffId, month, year } = req.params;
    const payroll = await prisma.payroll.findUnique({
      where: { staffId_month_year: { staffId, month: parseInt(month), year: parseInt(year) } },
      include: { staff: { include: { campus: true } } }
    });
    if (!payroll) return res.status(404).json({ error: 'Payslip not found' });
    res.json({ payroll });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Appraisals ───────────────────────────────────

// POST /appraisal - create appraisal (HEAD_TEACHER)
router.post('/appraisal', authorize('HEAD_TEACHER', 'DIRECTOR', 'IT_MANAGER'), async (req, res) => {
  try {
    const { staffId, term, year, teachingQuality, punctuality, communication, teamwork, subjectKnowledge, comment } = req.body;
    if (!staffId || !term || !year) return res.status(400).json({ error: 'staffId, term, and year are required' });

    const scores = [teachingQuality, punctuality, communication, teamwork, subjectKnowledge].map(Number);
    const overallRating = parseFloat((scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(2));

    const appraisal = await prisma.appraisal.upsert({
      where: { staffId_term_year: { staffId, term: parseInt(term), year: parseInt(year) } },
      create: { staffId, term: parseInt(term), year: parseInt(year), teachingQuality: scores[0], punctuality: scores[1], communication: scores[2], teamwork: scores[3], subjectKnowledge: scores[4], overallRating, comment, appraisedBy: req.user.id },
      update: { teachingQuality: scores[0], punctuality: scores[1], communication: scores[2], teamwork: scores[3], subjectKnowledge: scores[4], overallRating, comment, appraisedBy: req.user.id }
    });
    res.json({ appraisal, message: 'Appraisal saved' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Disciplinary ─────────────────────────────────

// POST /disciplinary - log disciplinary record
router.post('/disciplinary', authorize('HEAD_TEACHER', 'DIRECTOR'), async (req, res) => {
  try {
    const { staffId, date, nature, actionTaken, escalatedTo } = req.body;
    if (!staffId || !nature || !actionTaken) return res.status(400).json({ error: 'staffId, nature, and actionTaken are required' });

    const record = await prisma.disciplinaryRecord.create({
      data: { staffId, date: date ? new Date(date) : new Date(), nature, actionTaken, escalatedTo, recordedBy: req.user.id }
    });
    res.json({ record, message: 'Disciplinary record logged' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
