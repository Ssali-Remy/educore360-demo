const router = require('express').Router();
const prisma = require('../lib/prisma');
const { CURRENT_YEAR, CURRENT_TERM } = require('../lib/constants');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Grade calculation helper (Uganda system)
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

// GET / - marks with filters
router.get('/', async (req, res) => {
  try {
    const { class: cls, section, subject, term = 1, year = CURRENT_YEAR, status, page = 1, limit = 100 } = req.query;

    const studentWhere = { isActive: true };
    if (cls) studentWhere.class = cls;
    if (section) studentWhere.section = section;

    // Campus scoping
    const role = req.user.role;
    if (['TEACHER', 'SUBJECT_TEACHER', 'HOD', 'HEAD_TEACHER', 'DEPUTY_HEAD', 'HEAD_OF_SECTION'].includes(role)) {
      studentWhere.campusId = req.user.campusId;
    }
    // PARENT: own child only
    if (role === 'PARENT') {
      studentWhere.parentUserId = req.user.id;
    }
    // STUDENT: own only
    if (role === 'STUDENT') {
      studentWhere.userId = req.user.id;
    }

    const markWhere = { term: parseInt(term), year: parseInt(year) };
    if (subject) markWhere.subject = subject;
    if (status) markWhere.approvalStatus = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const students = await prisma.student.findMany({
      where: studentWhere,
      include: {
        marks: { where: markWhere },
        campus: { select: { name: true } }
      },
      orderBy: { name: 'asc' },
      skip,
      take: parseInt(limit)
    });

    const total = await prisma.student.count({ where: studentWhere });
    res.json({ students, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - enter/update marks for a subject+class
router.post('/', authorize('TEACHER', 'SUBJECT_TEACHER', 'DATA_MANAGER', 'IT_MANAGER'), async (req, res) => {
  try {
    const { marks } = req.body;
    if (!marks || !Array.isArray(marks) || marks.length === 0) {
      return res.status(400).json({ error: 'marks array is required' });
    }

    const results = await Promise.all(marks.map(async ({ studentId, subject, term, year, opener, midterm, endOfTerm, teacherComment }) => {
      const o = parseFloat(opener || 0);
      const m = parseFloat(midterm || 0);
      const e = parseFloat(endOfTerm || 0);
      const total = (o * 0.3) + (m * 0.3) + (e * 0.4);
      const grade = getGrade(total);
      const t = parseInt(term);
      const y = parseInt(year);

      return prisma.mark.upsert({
        where: { studentId_subject_term_year: { studentId, subject, term: t, year: y } },
        update: { opener: o, midterm: m, endOfTerm: e, total, grade, teacherComment: teacherComment || null },
        create: { studentId, subject, term: t, year: y, opener: o, midterm: m, endOfTerm: e, total, grade, teacherComment: teacherComment || null, approvalStatus: 'DRAFT' }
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

// PUT /submit/:subject/:class/:term/:year - submit marks for HOD approval
router.put('/submit/:subject/:class/:term/:year', authorize('TEACHER', 'SUBJECT_TEACHER', 'IT_MANAGER'), async (req, res) => {
  try {
    const { subject, class: cls, term, year } = req.params;

    // Find all DRAFT marks for this subject/class/term/year
    const marks = await prisma.mark.findMany({
      where: {
        subject,
        term: parseInt(term),
        year: parseInt(year),
        approvalStatus: 'DRAFT',
        student: { class: cls }
      }
    });

    if (marks.length === 0) {
      return res.status(404).json({ error: 'No draft marks found for this subject/class/term/year' });
    }

    await prisma.mark.updateMany({
      where: {
        id: { in: marks.map(m => m.id) }
      },
      data: { approvalStatus: 'SUBMITTED' }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'SUBMIT_MARKS',
        module: 'GRADES',
        details: `Submitted ${marks.length} marks for ${subject} ${cls} Term ${term} ${year}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ submitted: marks.length, message: 'Marks submitted for HOD approval' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /approve/hod - HOD approves marks for their department
router.put('/approve/hod', authorize('HOD', 'IT_MANAGER'), async (req, res) => {
  try {
    const { subject, class: cls, term, year } = req.body;
    if (!subject || !term || !year) {
      return res.status(400).json({ error: 'subject, term, year are required' });
    }

    const where = {
      subject,
      term: parseInt(term),
      year: parseInt(year),
      approvalStatus: 'SUBMITTED'
    };
    if (cls) where.student = { class: cls };

    const marks = await prisma.mark.findMany({ where });
    if (marks.length === 0) {
      return res.status(404).json({ error: 'No submitted marks found for approval' });
    }

    await prisma.mark.updateMany({
      where: { id: { in: marks.map(m => m.id) } },
      data: { approvalStatus: 'HOD_APPROVED', hodApprovedBy: req.user.name, hodApprovedAt: new Date() }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'HOD_APPROVE_MARKS',
        module: 'GRADES',
        details: `HOD approved ${marks.length} marks for ${subject} Term ${term} ${year}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ approved: marks.length, message: 'Marks approved by HOD' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /approve/ht - Head Teacher final approval
router.put('/approve/ht', authorize('HEAD_TEACHER', 'IT_MANAGER'), async (req, res) => {
  try {
    const { class: cls, term, year, subject } = req.body;
    if (!term || !year) {
      return res.status(400).json({ error: 'term, year are required' });
    }

    const where = {
      term: parseInt(term),
      year: parseInt(year),
      approvalStatus: 'HOD_APPROVED'
    };
    if (cls) where.student = { class: cls };
    if (subject) where.subject = subject;

    // HT scoped to own campus
    if (req.user.role === 'HEAD_TEACHER') {
      where.student = { ...(where.student || {}), campusId: req.user.campusId };
    }

    const marks = await prisma.mark.findMany({ where });
    if (marks.length === 0) {
      return res.status(404).json({ error: 'No HOD-approved marks found for final approval' });
    }

    await prisma.mark.updateMany({
      where: { id: { in: marks.map(m => m.id) } },
      data: { approvalStatus: 'HT_APPROVED', htApprovedBy: req.user.name, htApprovedAt: new Date() }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'HT_APPROVE_MARKS',
        module: 'GRADES',
        details: `HT final approved ${marks.length} marks for Term ${term} ${year}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ approved: marks.length, message: 'Marks given final approval by Head Teacher' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /report-card/:studentId/:term/:year - get report card data
router.get('/report-card/:studentId/:term/:year', async (req, res) => {
  try {
    const { studentId, term, year } = req.params;
    const t = parseInt(term);
    const y = parseInt(year);

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        marks: { where: { term: t, year: y } },
        attendance: true,
        campus: true
      }
    });
    if (!student) return res.status(404).json({ error: 'Student not found' });

    // Access control
    if (req.user.role === 'PARENT' && student.parentUserId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    if (req.user.role === 'STUDENT' && student.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    // Attendance summary
    const totalDays = student.attendance.length;
    const presentDays = student.attendance.filter(a => a.status === 'PRESENT').length;

    // Class position calculation
    const classMarks = await prisma.mark.findMany({
      where: { term: t, year: y, student: { class: student.class, section: student.section, campusId: student.campusId } },
      select: { studentId: true, total: true }
    });

    const studentTotals = {};
    classMarks.forEach(m => {
      if (!studentTotals[m.studentId]) studentTotals[m.studentId] = 0;
      studentTotals[m.studentId] += m.total;
    });

    const myTotal = studentTotals[studentId] || 0;
    const sortedTotals = Object.values(studentTotals).sort((a, b) => b - a);
    const position = sortedTotals.indexOf(myTotal) + 1;
    const classSize = Object.keys(studentTotals).length;
    const average = student.marks.length > 0 ? Math.round(student.marks.reduce((s, m) => s + m.total, 0) / student.marks.length * 10) / 10 : 0;

    // Check for existing report card
    const reportCard = await prisma.reportCard.findFirst({ where: { studentId, term: t, year: y } });

    res.json({
      student: { id: student.id, name: student.name, admissionNo: student.admissionNo, class: student.class, section: student.section, campus: student.campus?.name },
      marks: student.marks,
      attendance: { totalDays, presentDays, rate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0 },
      position,
      classSize,
      average,
      reportCard
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /report-card/generate - generate report cards for a class
router.post('/report-card/generate', authorize('HEAD_TEACHER', 'EXAM_COORDINATOR', 'DATA_MANAGER', 'IT_MANAGER'), async (req, res) => {
  try {
    const { class: cls, section, term, year, campusId, htComment, nextTermDate } = req.body;
    if (!cls || !term || !year) {
      return res.status(400).json({ error: 'class, term, year are required' });
    }

    const t = parseInt(term);
    const y = parseInt(year);
    const campus = campusId || req.user.campusId;

    // Get all students in class
    const students = await prisma.student.findMany({
      where: { class: cls, section: section || 'A', campusId: campus, isActive: true },
      include: {
        marks: { where: { term: t, year: y } },
        attendance: true
      }
    });

    if (students.length === 0) {
      return res.status(404).json({ error: 'No students found in this class' });
    }

    // Calculate totals and positions
    const studentData = students.map(s => {
      const total = s.marks.reduce((sum, m) => sum + m.total, 0);
      const average = s.marks.length > 0 ? Math.round((total / s.marks.length) * 10) / 10 : 0;
      return { id: s.id, name: s.name, total, average, marks: s.marks };
    });

    // Sort by total descending for positions
    studentData.sort((a, b) => b.total - a.total);
    studentData.forEach((s, idx) => { s.position = idx + 1; });

    const totalStudents = studentData.length;

    // Generate/update report cards
    const reportCards = await Promise.all(studentData.map(async (s) => {
      // Build class teacher comment based on average
      let ctComment = '';
      if (s.average >= 80) ctComment = 'Excellent performance. Keep up the great work!';
      else if (s.average >= 60) ctComment = 'Good performance. Can do even better with more effort.';
      else if (s.average >= 50) ctComment = 'Fair performance. Needs to put in more effort.';
      else ctComment = 'Needs significant improvement. Please consult with teachers.';

      return prisma.reportCard.upsert({
        where: { studentId_term_year: { studentId: s.id, term: t, year: y } },
        update: {
          classPosition: s.position,
          totalStudents,
          average: s.average,
          htComment: htComment || null,
          ctComment,
          nextTermDate: nextTermDate || null
        },
        create: {
          studentId: s.id,
          term: t,
          year: y,
          classPosition: s.position,
          totalStudents,
          average: s.average,
          htComment: htComment || null,
          ctComment,
          nextTermDate: nextTermDate || null
        }
      });
    }));

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'GENERATE_REPORT_CARDS',
        module: 'GRADES',
        details: `Generated ${reportCards.length} report cards for ${cls} ${section || 'A'} Term ${t} ${y}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ generated: reportCards.length, positions: studentData.map(s => ({ name: s.name, position: s.position, average: s.average })), message: 'Report cards generated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /class-performance - class averages, top/bottom performers
router.get('/class-performance', async (req, res) => {
  try {
    const { class: cls, section, term = 1, year = CURRENT_YEAR, campusId } = req.query;
    if (!cls) return res.status(400).json({ error: 'class is required' });

    const t = parseInt(term);
    const y = parseInt(year);

    const studentWhere = { class: cls, isActive: true };
    if (section) studentWhere.section = section;

    const role = req.user.role;
    if (['TEACHER', 'SUBJECT_TEACHER', 'HOD', 'HEAD_TEACHER', 'DEPUTY_HEAD', 'HEAD_OF_SECTION'].includes(role)) {
      studentWhere.campusId = req.user.campusId;
    } else if (campusId) {
      studentWhere.campusId = campusId;
    }

    const students = await prisma.student.findMany({
      where: studentWhere,
      include: { marks: { where: { term: t, year: y } } },
      orderBy: { name: 'asc' }
    });

    // Per-subject averages
    const subjectTotals = {};
    const subjectCounts = {};

    const studentPerformance = students.map(s => {
      const total = s.marks.reduce((sum, m) => sum + m.total, 0);
      const avg = s.marks.length > 0 ? Math.round((total / s.marks.length) * 10) / 10 : 0;

      s.marks.forEach(m => {
        if (!subjectTotals[m.subject]) { subjectTotals[m.subject] = 0; subjectCounts[m.subject] = 0; }
        subjectTotals[m.subject] += m.total;
        subjectCounts[m.subject]++;
      });

      return { id: s.id, name: s.name, average: avg, subjectCount: s.marks.length };
    });

    studentPerformance.sort((a, b) => b.average - a.average);

    const subjectAverages = Object.keys(subjectTotals).map(subj => ({
      subject: subj,
      average: Math.round((subjectTotals[subj] / subjectCounts[subj]) * 10) / 10,
      studentCount: subjectCounts[subj]
    })).sort((a, b) => b.average - a.average);

    const classAvg = studentPerformance.length > 0
      ? Math.round(studentPerformance.reduce((s, p) => s + p.average, 0) / studentPerformance.length * 10) / 10
      : 0;

    res.json({
      classAverage: classAvg,
      totalStudents: studentPerformance.length,
      topPerformers: studentPerformance.slice(0, 5),
      bottomPerformers: studentPerformance.slice(-5).reverse(),
      subjectAverages,
      allStudents: studentPerformance
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /ai-comment - generate AI comment for a student via Claude API
router.post('/ai-comment', authorize('TEACHER', 'SUBJECT_TEACHER', 'HEAD_TEACHER', 'HOD', 'IT_MANAGER'), async (req, res) => {
  try {
    const { studentId, term, year } = req.body;
    if (!studentId || !term || !year) {
      return res.status(400).json({ error: 'studentId, term, year are required' });
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        marks: { where: { term: parseInt(term), year: parseInt(year) } },
        attendance: true
      }
    });
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const totalMarks = student.marks.reduce((s, m) => s + m.total, 0);
    const avg = student.marks.length > 0 ? Math.round(totalMarks / student.marks.length) : 0;
    const totalDays = student.attendance.length;
    const presentDays = student.attendance.filter(a => a.status === 'PRESENT').length;
    const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 100;

    const subjectSummary = student.marks.map(m => `${m.subject}: ${m.total}% (${m.grade})`).join(', ');

    // Check for Claude API key
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      // Fallback: generate a template comment without AI
      let comment = '';
      if (avg >= 80) comment = `${student.name} has demonstrated excellent academic performance this term with an average of ${avg}%. Attendance rate is ${attendanceRate}%. Keep up the outstanding work!`;
      else if (avg >= 60) comment = `${student.name} has shown good progress this term with an average of ${avg}%. Attendance rate is ${attendanceRate}%. With continued effort, even higher results are achievable.`;
      else if (avg >= 50) comment = `${student.name} has had a fair term with an average of ${avg}%. Attendance rate is ${attendanceRate}%. More consistent study habits would help improve performance.`;
      else comment = `${student.name} needs to improve performance with a term average of ${avg}%. Attendance rate is ${attendanceRate}%. Additional support and tutoring are recommended.`;

      return res.json({ comment, aiGenerated: false });
    }

    // Call Claude API
    const Anthropic = require('@anthropic-ai/sdk');
    const client = new Anthropic({ apiKey });

    const prompt = `You are a school teacher writing a brief, encouraging report card comment for a primary school student in Uganda.
Student: ${student.name}, Class: ${student.class}
Average score: ${avg}%, Attendance: ${attendanceRate}%
Subjects: ${subjectSummary}

Write a 2-3 sentence personalized comment that is encouraging, specific about strengths, and suggests areas for improvement. Be warm and professional.`;

    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 200,
      messages: [{ role: 'user', content: prompt }]
    });

    const comment = message.content[0]?.text || '';
    res.json({ comment, aiGenerated: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
