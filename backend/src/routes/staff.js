const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.use(authenticate);

// Get all staff
router.get('/', async (req, res) => {
  try {
    const { campusId, role, search } = req.query;
    const where = { isActive: true };
    if (campusId) where.campusId = campusId;
    if (role) where.role = { contains: role, mode: 'insensitive' };
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const staff = await prisma.staff.findMany({
      where,
      include: { campus: true, leaveRequests: { where: { status: 'PENDING' } } },
      orderBy: { name: 'asc' }
    });
    res.json({ staff });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Calculate PAYE
function calculatePAYE(gross) {
  let paye = 0;
  if (gross <= 235000) return 0;
  if (gross <= 335000) paye = (gross - 235000) * 0.10;
  else if (gross <= 410000) paye = (100000 * 0.10) + ((gross - 335000) * 0.20);
  else paye = (100000 * 0.10) + (75000 * 0.20) + ((gross - 410000) * 0.30);
  return Math.round(paye);
}

// Get payroll
router.get('/payroll', async (req, res) => {
  try {
    const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.query;
    const staff = await prisma.staff.findMany({ where: { isActive: true }, include: { campus: true } });

    const payroll = staff.map(s => {
      const gross = s.salary;
      const nssfEmployee = Math.round(gross * 0.05);
      const nssfEmployer = Math.round(gross * 0.10);
      const paye = calculatePAYE(gross);
      const netSalary = gross - nssfEmployee - paye;
      return {
        id: s.id,
        name: s.name,
        employeeNo: s.employeeNo,
        role: s.role,
        campus: s.campus?.name,
        basicSalary: gross,
        allowances: 0,
        grossSalary: gross,
        nssfEmployee,
        nssfEmployer,
        paye,
        netSalary,
        bankName: s.bankName,
        bankAccount: s.bankAccount
      };
    });

    const totals = payroll.reduce((acc, p) => ({
      gross: acc.gross + p.grossSalary,
      nssfEmployee: acc.nssfEmployee + p.nssfEmployee,
      nssfEmployer: acc.nssfEmployer + p.nssfEmployer,
      paye: acc.paye + p.paye,
      net: acc.net + p.netSalary
    }), { gross: 0, nssfEmployee: 0, nssfEmployer: 0, paye: 0, net: 0 });

    res.json({ payroll, totals, month: parseInt(month), year: parseInt(year) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
