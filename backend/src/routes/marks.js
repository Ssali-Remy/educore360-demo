const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.use(authenticate);

function getGrade(score) {
  if (score >= 85) return 'D1';
  if (score >= 80) return 'D2';
  if (score >= 75) return 'C3';
  if (score >= 70) return 'C4';
  if (score >= 65) return 'C5';
  if (score >= 60) return 'C6';
  if (score >= 50) return 'P7';
  if (score >= 45) return 'P8';
  return 'F9';
}

// Get marks for a class
router.get('/', async (req, res) => {
  try {
    const { class: cls, section, subject, term = 1, year = 2025 } = req.query;
    const students = await prisma.student.findMany({
      where: { class: cls || 'Primary 4', section: section || 'A', isActive: true },
      include: {
        marks: { where: { term: parseInt(term), year: parseInt(year), ...(subject && { subject }) } }
      },
      orderBy: { name: 'asc' }
    });
    res.json({ students });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save marks
router.post('/save', async (req, res) => {
  try {
    const { marks } = req.body;
    const results = await Promise.all(marks.map(async ({ studentId, subject, term, year, opener, midterm, endOfTerm }) => {
      const total = (parseFloat(opener || 0) * 0.3) + (parseFloat(midterm || 0) * 0.3) + (parseFloat(endOfTerm || 0) * 0.4);
      const grade = getGrade(total);
      return prisma.mark.upsert({
        where: { studentId_subject_term_year: { studentId, subject, term: parseInt(term), year: parseInt(year) } },
        update: { opener: parseFloat(opener || 0), midterm: parseFloat(midterm || 0), endOfTerm: parseFloat(endOfTerm || 0), total, grade },
        create: { studentId, subject, term: parseInt(term), year: parseInt(year), opener: parseFloat(opener || 0), midterm: parseFloat(midterm || 0), endOfTerm: parseFloat(endOfTerm || 0), total, grade }
      });
    }));

    await prisma.auditLog.create({
      data: { userId: req.user.id, action: 'SAVE_MARKS', module: 'GRADES', details: `Saved ${results.length} marks`, ipAddress: req.ip }
    }).catch(() => {});

    res.json({ saved: results.length, message: 'Marks saved successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Get student report card data
router.get('/student/:id/report', async (req, res) => {
  try {
    const { term = 1, year = 2025 } = req.query;
    const student = await prisma.student.findUnique({
      where: { id: req.params.id },
      include: {
        marks: { where: { term: parseInt(term), year: parseInt(year) } },
        attendance: true,
        campus: true
      }
    });
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const totalDays = student.attendance.length;
    const presentDays = student.attendance.filter(a => a.status === 'PRESENT').length;

    // Class position
    const allStudentMarks = await prisma.mark.findMany({
      where: { term: parseInt(term), year: parseInt(year) },
      include: { student: { select: { class: true, section: true } } }
    });
    const classStudentsMarks = {};
    allStudentMarks.forEach(m => {
      if (m.student.class === student.class && m.student.section === student.section) {
        if (!classStudentsMarks[m.studentId]) classStudentsMarks[m.studentId] = 0;
        classStudentsMarks[m.studentId] += m.total;
      }
    });
    const myTotal = classStudentsMarks[student.id] || 0;
    const sortedTotals = Object.values(classStudentsMarks).sort((a, b) => b - a);
    const position = sortedTotals.indexOf(myTotal) + 1;

    res.json({
      student,
      marks: student.marks,
      attendance: { totalDays, presentDays, rate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0 },
      position,
      classSize: Object.keys(classStudentsMarks).length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
