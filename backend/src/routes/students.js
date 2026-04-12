const router = require('express').Router();
const prisma = require('../lib/prisma');
const { CURRENT_YEAR, CURRENT_TERM } = require('../lib/constants');
const { authenticate, authorize } = require('../middleware/auth');

// ─── Public: Admission Application ───────────────────────────────
router.post('/admission', async (req, res) => {
  try {
    const {
      studentName, dateOfBirth, gender, nationality, religion,
      previousSchool, previousClass, applyingForClass, campusId,
      parentName, parentPhone, parentEmail, parentOccupation, relationship,
      emergencyName, emergencyPhone, medicalConditions, allergies
    } = req.body;

    if (!studentName || !gender || !applyingForClass || !campusId || !parentName || !parentPhone) {
      return res.status(400).json({ error: 'studentName, gender, applyingForClass, campusId, parentName, parentPhone are required' });
    }

    // Generate reference APP-YYYY-NNNN
    const year = CURRENT_YEAR;
    const count = await prisma.admissionApplication.count({ where: { referenceNo: { startsWith: `APP-${year}` } } });
    const referenceNo = `APP-${year}-${String(count + 1).padStart(4, '0')}`;

    const application = await prisma.admissionApplication.create({
      data: {
        referenceNo,
        studentName,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender,
        nationality: nationality || 'Ugandan',
        religion: religion || null,
        previousSchool: previousSchool || null,
        previousClass: previousClass || null,
        applyingForClass,
        campusId,
        parentName,
        parentPhone,
        parentEmail: parentEmail || null,
        parentOccupation: parentOccupation || null,
        relationship: relationship || 'Parent',
        emergencyName: emergencyName || null,
        emergencyPhone: emergencyPhone || null,
        medicalConditions: medicalConditions || null,
        allergies: allergies || null
      }
    });

    res.status(201).json({ application, referenceNo, message: 'Application submitted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ─── All routes below require authentication ─────────────────────
router.use(authenticate);

// GET / - list students with search, filter, pagination
router.get('/', async (req, res) => {
  try {
    const { campusId, class: cls, status, search, page = 1, limit = 50 } = req.query;
    const where = { isActive: true };
    if (campusId) where.campusId = campusId;
    if (cls) where.class = cls;
    if (status) where.enrollmentStatus = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { admissionNo: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Campus-scoped for non-admin roles
    const role = req.user.role;
    if (['TEACHER', 'SUBJECT_TEACHER', 'HEAD_TEACHER', 'DEPUTY_HEAD', 'HEAD_OF_SECTION', 'BURSAR'].includes(role)) {
      where.campusId = req.user.campusId;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        include: { campus: true, feeRecords: { where: { year: CURRENT_YEAR, term: 1 }, take: 1 } },
        orderBy: { name: 'asc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.student.count({ where })
    ]);

    res.json({ students, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /export/csv - export students to CSV
router.get('/export/csv', authorize('IT_MANAGER', 'DATA_MANAGER', 'HEAD_TEACHER', 'DIRECTOR'), async (req, res) => {
  try {
    const { campusId, class: cls } = req.query;
    const where = { isActive: true };
    if (campusId) where.campusId = campusId;
    if (cls) where.class = cls;

    const students = await prisma.student.findMany({
      where,
      include: { campus: true },
      orderBy: { name: 'asc' }
    });

    const header = 'AdmissionNo,Name,Class,Section,Campus,Gender,ParentName,ParentPhone,Status\n';
    const rows = students.map(s =>
      `${s.admissionNo},${s.name},${s.class},${s.section},${s.campus?.name || ''},${s.gender},${s.parentName || ''},${s.parentPhone || ''},${s.enrollmentStatus}`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=students_export_${Date.now()}.csv`);
    res.send(header + rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admissions - list admission applications
router.get('/admissions', authorize('HEAD_TEACHER', 'IT_MANAGER', 'DATA_MANAGER'), async (req, res) => {
  try {
    const { status, campusId, page = 1, limit = 50 } = req.query;
    const where = {};
    if (status) where.status = status;
    if (campusId) where.campusId = campusId;

    if (req.user.role === 'HEAD_TEACHER') {
      where.campusId = req.user.campusId;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [applications, total] = await Promise.all([
      prisma.admissionApplication.findMany({
        where,
        include: { campus: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.admissionApplication.count({ where })
    ]);

    res.json({ applications, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /admissions/:id/approve - approve application, create student + parent account
router.put('/admissions/:id/approve', authorize('HEAD_TEACHER', 'IT_MANAGER'), async (req, res) => {
  try {
    const app = await prisma.admissionApplication.findUnique({ where: { id: req.params.id } });
    if (!app) return res.status(404).json({ error: 'Application not found' });
    if (app.status !== 'PENDING') return res.status(400).json({ error: `Application already ${app.status.toLowerCase()}` });

    // Generate admission number
    const year = CURRENT_YEAR;
    const studentCount = await prisma.student.count();
    const admissionNo = `EDU-${year}-${String(studentCount + 1).padStart(4, '0')}`;

    // Create parent user account
    const bcrypt = require('bcryptjs');
    const parentPassword = await bcrypt.hash(app.parentPhone, 10);
    const parentUser = await prisma.user.create({
      data: {
        email: app.parentEmail || `parent_${admissionNo.toLowerCase()}@educore.local`,
        password: parentPassword,
        name: app.parentName,
        role: 'PARENT',
        campusId: app.campusId,
        isActive: true
      }
    });

    // Create student record
    const student = await prisma.student.create({
      data: {
        name: app.studentName,
        admissionNo,
        class: app.applyingForClass,
        section: 'A',
        campusId: app.campusId,
        parentName: app.parentName,
        parentPhone: app.parentPhone,
        parentEmail: app.parentEmail,
        dateOfBirth: app.dateOfBirth,
        gender: app.gender,
        nationality: app.nationality,
        religion: app.religion,
        previousSchool: app.previousSchool,
        medicalInfo: [app.medicalConditions, app.allergies].filter(Boolean).join('; ') || null,
        parentUserId: parentUser.id
      },
      include: { campus: true }
    });

    // Update application
    await prisma.admissionApplication.update({
      where: { id: req.params.id },
      data: { status: 'APPROVED', reviewedBy: req.user.name, reviewedAt: new Date() }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'APPROVE_ADMISSION',
        module: 'ADMISSIONS',
        details: `Approved application ${app.referenceNo}, created student ${admissionNo}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ student, parentUser: { id: parentUser.id, email: parentUser.email }, message: 'Application approved, student and parent account created' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /admissions/:id/reject - reject with reason
router.put('/admissions/:id/reject', authorize('HEAD_TEACHER', 'IT_MANAGER'), async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: 'Rejection reason is required' });

    const app = await prisma.admissionApplication.findUnique({ where: { id: req.params.id } });
    if (!app) return res.status(404).json({ error: 'Application not found' });
    if (app.status !== 'PENDING') return res.status(400).json({ error: `Application already ${app.status.toLowerCase()}` });

    const updated = await prisma.admissionApplication.update({
      where: { id: req.params.id },
      data: { status: 'REJECTED', rejectionReason: reason, reviewedBy: req.user.name, reviewedAt: new Date() }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'REJECT_ADMISSION',
        module: 'ADMISSIONS',
        details: `Rejected application ${app.referenceNo}: ${reason}`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ application: updated, message: 'Application rejected' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - full student profile
router.get('/:id', async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.params.id },
      include: {
        campus: true,
        feeRecords: { orderBy: { year: 'desc' } },
        payments: { orderBy: { createdAt: 'desc' }, take: 20 },
        attendance: { orderBy: { date: 'desc' }, take: 30 },
        marks: { orderBy: [{ year: 'desc' }, { term: 'desc' }] }
      }
    });
    if (!student) return res.status(404).json({ error: 'Student not found' });

    // PARENT can only view own child
    if (req.user.role === 'PARENT' && student.parentUserId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. You can only view your own child.' });
    }
    // STUDENT can only view own record
    if (req.user.role === 'STUDENT' && student.userId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. You can only view your own record.' });
    }

    res.json({ student });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create student
router.post('/', authorize('IT_MANAGER', 'DATA_MANAGER'), async (req, res) => {
  try {
    const {
      name, class: cls, section, campusId, parentName, parentPhone, parentEmail,
      dateOfBirth, gender, nationality, religion, address, medicalInfo, previousSchool
    } = req.body;

    if (!name || !cls || !campusId) {
      return res.status(400).json({ error: 'name, class, campusId are required' });
    }

    const year = CURRENT_YEAR;
    const studentCount = await prisma.student.count();
    const admissionNo = `EDU-${year}-${String(studentCount + 1).padStart(4, '0')}`;

    const student = await prisma.student.create({
      data: {
        name,
        admissionNo,
        class: cls,
        section: section || 'A',
        campusId,
        parentName: parentName || null,
        parentPhone: parentPhone || null,
        parentEmail: parentEmail || null,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender: gender || 'Male',
        nationality: nationality || 'Ugandan',
        religion: religion || null,
        address: address || null,
        medicalInfo: medicalInfo || null,
        previousSchool: previousSchool || null
      },
      include: { campus: true }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'CREATE_STUDENT',
        module: 'STUDENTS',
        details: `Created student ${name} (${admissionNo})`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.status(201).json({ student, message: 'Student created successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update student
router.put('/:id', authorize('IT_MANAGER', 'DATA_MANAGER'), async (req, res) => {
  try {
    const existing = await prisma.student.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Student not found' });

    const {
      name, class: cls, section, campusId, parentName, parentPhone, parentEmail,
      dateOfBirth, gender, nationality, religion, address, medicalInfo,
      previousSchool, isActive, enrollmentStatus
    } = req.body;

    const student = await prisma.student.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(cls !== undefined && { class: cls }),
        ...(section !== undefined && { section }),
        ...(campusId !== undefined && { campusId }),
        ...(parentName !== undefined && { parentName }),
        ...(parentPhone !== undefined && { parentPhone }),
        ...(parentEmail !== undefined && { parentEmail }),
        ...(dateOfBirth !== undefined && { dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null }),
        ...(gender !== undefined && { gender }),
        ...(nationality !== undefined && { nationality }),
        ...(religion !== undefined && { religion }),
        ...(address !== undefined && { address }),
        ...(medicalInfo !== undefined && { medicalInfo }),
        ...(previousSchool !== undefined && { previousSchool }),
        ...(isActive !== undefined && { isActive }),
        ...(enrollmentStatus !== undefined && { enrollmentStatus })
      },
      include: { campus: true }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'UPDATE_STUDENT',
        module: 'STUDENTS',
        details: `Updated student ${student.name} (${student.admissionNo})`,
        ipAddress: req.ip
      }
    }).catch(() => {});

    res.json({ student, message: 'Student updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
