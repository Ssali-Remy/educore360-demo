const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const ugandanFirstNames = ['Nakato','Ssali','Mugisha','Namukasa','Okello','Achen','Byamugisha','Tumwine','Asiimwe','Kyambadde','Nanteza','Kagiso','Kibuuka','Nsubuga','Ssemwogerere','Namusoke','Kiggundu','Wamala','Ssemanda','Nabukenya','Bwire','Odongo','Achan','Opio','Auma','Otim','Akello','Ojok','Okwi','Amoding','Tendo','Nantume','Nalubega','Ssekitto','Kato','Wasswa','Ddungu','Mulindwa','Nakiranda','Nankunda'];
const ugandanSurnames = ['Ssali','Mugisha','Okello','Byamugisha','Tumwine','Asiimwe','Nsubuga','Kiggundu','Wamala','Ssemanda','Bwire','Odongo','Opio','Otim','Tendo','Kato','Wasswa','Mulindwa','Nankunda','Namukasa','Nakato','Kyambadde','Ssemwogerere','Namusoke','Atim'];

function randomName() {
  const first = ugandanFirstNames[Math.floor(Math.random() * ugandanFirstNames.length)];
  const last = ugandanSurnames[Math.floor(Math.random() * ugandanSurnames.length)];
  return `${first} ${last}`;
}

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

function getTuitionFee(className) {
  if (className.toLowerCase().includes('nursery')) return 950000;
  const level = parseInt(className.replace(/\D/g, ''));
  if (level >= 5) return 900000;
  return 850000;
}

const classes = ['Nursery Baby','Nursery Middle','Nursery Top','Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6','Primary 7'];

const subjects = {
  'Nursery Baby': ['Reading','Writing','Numeracy','Art & Craft','Physical Education'],
  'Nursery Middle': ['Reading','Writing','Numeracy','Art & Craft','Physical Education'],
  'Nursery Top': ['Reading','Writing','Numeracy','Art & Craft','Physical Education'],
  'Primary 1': ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education'],
  'Primary 2': ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education'],
  'Primary 3': ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education'],
  'Primary 4': ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
  'Primary 5': ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
  'Primary 6': ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
  'Primary 7': ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda']
};

async function main() {
  console.log('🌱 Seeding EduCore360 database...');

  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.issueLog.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.payroll.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.staff.deleteMany();
  await prisma.mark.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.feeRecord.deleteMany();
  await prisma.timetable.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.student.deleteMany();
  await prisma.user.deleteMany();
  await prisma.campus.deleteMany();

  // Campuses
  const campuses = await Promise.all([
    prisma.campus.create({ data: { name: 'Main Campus', location: 'Kitante, Kampala', principal: 'Mr. Moses Kato', phone: '+256 700 123 456', email: 'main@kampala-junior.ac.ug' } }),
    prisma.campus.create({ data: { name: 'Branch Campus B', location: 'Ntinda, Kampala', principal: 'Mrs. Ruth Namutebi', phone: '+256 701 234 567', email: 'ntinda@kampala-junior.ac.ug' } }),
    prisma.campus.create({ data: { name: 'Branch Campus C', location: 'Bukoto, Kampala', principal: 'Mr. David Ssemuju', phone: '+256 702 345 678', email: 'bukoto@kampala-junior.ac.ug' } })
  ]);
  const [mainCampus, campusB, campusC] = campuses;
  console.log('✅ Campuses created');

  // Users
  const pw = {
    it: await bcrypt.hash('ITManager2025', 12),
    director: await bcrypt.hash('Director2025', 12),
    finance: await bcrypt.hash('Finance2025', 12),
    teacher: await bcrypt.hash('Teacher2025', 12),
    parent: await bcrypt.hash('Parent2025', 12),
    student: await bcrypt.hash('Student2025', 12),
  };

  await Promise.all([
    prisma.user.create({ data: { name: 'Remy Kiggundu', email: 'it@educore360.demo', password: pw.it, role: 'IT_MANAGER' } }),
    prisma.user.create({ data: { name: 'Dr. Sarah Namukasa', email: 'director@educore360.demo', password: pw.director, role: 'DIRECTOR' } }),
    prisma.user.create({ data: { name: 'Robert Ssemwogerere', email: 'finance@educore360.demo', password: pw.finance, role: 'BURSAR', campusId: mainCampus.id } }),
    prisma.user.create({ data: { name: 'Ms. Grace Nakato', email: 'teacher@educore360.demo', password: pw.teacher, role: 'TEACHER', campusId: mainCampus.id } }),
    prisma.user.create({ data: { name: 'Mr. Joseph Mugisha', email: 'parent@educore360.demo', password: pw.parent, role: 'PARENT', campusId: mainCampus.id } }),
    prisma.user.create({ data: { name: 'Brian Mugisha', email: 'student@educore360.demo', password: pw.student, role: 'STUDENT', campusId: mainCampus.id } })
  ]);
  console.log('✅ Users created');

  // Brian Mugisha - demo student
  const brian = await prisma.student.create({
    data: { name: 'Brian Mugisha', admissionNo: 'KJA-2025-001', class: 'Primary 4', section: 'A', campusId: mainCampus.id, parentName: 'Mr. Joseph Mugisha', parentPhone: '+256 772 100 200', parentEmail: 'parent@educore360.demo', gender: 'Male', dateOfBirth: new Date('2014-06-15') }
  });
  await prisma.feeRecord.create({ data: { studentId: brian.id, term: 1, year: 2025, tuitionFee: 850000, transportFee: 150000, mealsFee: 200000, totalFee: 1200000, amountPaid: 1200000, balance: 0, status: 'PAID' } });
  await prisma.payment.create({ data: { studentId: brian.id, amount: 1200000, method: 'MTN_MOBILE_MONEY', reference: 'MTN202501001', term: 1, year: 2025, receivedBy: 'Robert Ssemwogerere' } });

  for (const subject of subjects['Primary 4']) {
    const opener = 75 + Math.floor(Math.random() * 15);
    const midterm = 78 + Math.floor(Math.random() * 12);
    const endOfTerm = 80 + Math.floor(Math.random() * 10);
    const total = Math.round((opener * 0.3) + (midterm * 0.3) + (endOfTerm * 0.4));
    await prisma.mark.create({ data: { studentId: brian.id, subject, term: 1, year: 2025, opener, midterm, endOfTerm, total, grade: getGrade(total) } });
  }

  const startDate = new Date('2025-02-03');
  const endDate = new Date('2025-04-08');
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    await prisma.attendance.create({ data: { studentId: brian.id, date: new Date(d), status: Math.random() > 0.05 ? 'PRESENT' : 'ABSENT' } }).catch(() => {});
  }
  console.log('✅ Brian Mugisha created');

  // 149 more students
  let count = 1;
  const dist = [{ campus: mainCampus, n: 60 }, { campus: campusB, n: 50 }, { campus: campusC, n: 39 }];
  const chronicIdx = new Set();
  while (chronicIdx.size < 10) chronicIdx.add(Math.floor(Math.random() * 149));
  let idx = 0;

  for (const { campus, n } of dist) {
    for (let i = 0; i < n; i++, idx++) {
      count++;
      const cls = classes[Math.floor(Math.random() * classes.length)];
      const sec = Math.random() > 0.5 ? 'A' : 'B';
      const name = randomName();
      const parentPhone = `+256 77${Math.floor(Math.random() * 9)}${String(Math.floor(Math.random() * 1000000)).padStart(6, '0')}`;

      const student = await prisma.student.create({
        data: { name, admissionNo: `KJA-2025-${String(count).padStart(3, '0')}`, class: cls, section: sec, campusId: campus.id, parentName: `${Math.random() > 0.5 ? 'Mr.' : 'Mrs.'} ${randomName()}`, parentPhone, gender: Math.random() > 0.5 ? 'Male' : 'Female' }
      });

      const tuition = getTuitionFee(cls);
      const transport = Math.random() > 0.4 ? 150000 : 0;
      const meals = Math.random() > 0.5 ? 200000 : 0;
      const total = tuition + transport + meals;
      const paid = Math.random() > 0.2 ? total : Math.floor(Math.random() * total * 0.7);
      const bal = total - paid;
      const status = bal === 0 ? 'PAID' : bal < total ? 'PARTIAL' : 'PENDING';

      await prisma.feeRecord.create({ data: { studentId: student.id, term: 1, year: 2025, tuitionFee: tuition, transportFee: transport, mealsFee: meals, totalFee: total, amountPaid: paid, balance: bal, status } });
      if (paid > 0) {
        await prisma.payment.create({ data: { studentId: student.id, amount: paid, method: ['CASH','MTN_MOBILE_MONEY','AIRTEL_MONEY','SCHOOLPAY','BANK_TRANSFER'][Math.floor(Math.random() * 5)], reference: `REF${Date.now()}${count}`, term: 1, year: 2025, createdAt: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000) } });
      }

      const subs = subjects[cls] || subjects['Primary 4'];
      for (const subject of subs) {
        const o = 45 + Math.floor(Math.random() * 45);
        const m = 45 + Math.floor(Math.random() * 45);
        const e = 45 + Math.floor(Math.random() * 45);
        const t = Math.round((o * 0.3) + (m * 0.3) + (e * 0.4));
        await prisma.mark.create({ data: { studentId: student.id, subject, term: 1, year: 2025, opener: o, midterm: m, endOfTerm: e, total: t, grade: getGrade(t) } }).catch(() => {});
      }

      const chronic = chronicIdx.has(idx);
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        if (d.getDay() === 0 || d.getDay() === 6) continue;
        const absentP = chronic ? 0.35 : 0.08;
        const s = Math.random() > absentP ? 'PRESENT' : (Math.random() > 0.5 ? 'ABSENT' : 'LATE');
        await prisma.attendance.create({ data: { studentId: student.id, date: new Date(d), status: s } }).catch(() => {});
      }
    }
  }
  console.log(`✅ ${count} students total`);

  // Staff (33 total)
  const staffRoles = [
    { role: 'Head Teacher', salary: 1800000 }, { role: 'Senior Teacher', salary: 1500000 },
    { role: 'Class Teacher', salary: 1100000 }, { role: 'Teacher', salary: 950000 },
    { role: 'Bursar', salary: 1000000 }, { role: 'Secretary', salary: 700000 },
    { role: 'Librarian', salary: 800000 }, { role: 'Sports Teacher', salary: 900000 },
    { role: 'IT Technician', salary: 900000 }, { role: 'Nurse', salary: 800000 }
  ];
  const banks = ['Stanbic Bank', 'Centenary Bank', 'DFCU Bank', 'Equity Bank', 'Absa Bank'];
  const staffDist = [{ campus: mainCampus, n: 14 }, { campus: campusB, n: 10 }, { campus: campusC, n: 9 }];
  let sc = 0;
  for (const { campus, n } of staffDist) {
    for (let i = 0; i < n; i++) {
      sc++;
      const r = staffRoles[Math.floor(Math.random() * staffRoles.length)];
      const name = randomName();
      const sal = r.salary + (Math.floor(Math.random() * 200000) - 100000);
      await prisma.staff.create({
        data: { name, employeeNo: `EMP-${String(sc).padStart(3,'0')}`, role: r.role, campusId: campus.id, salary: Math.max(600000, sal), email: `${name.toLowerCase().replace(/\s+/g,'.')}@kja.ac.ug`, phone: `+256 77${Math.floor(Math.random()*9)}${String(Math.floor(Math.random()*1000000)).padStart(6,'0')}`, bankName: banks[Math.floor(Math.random()*banks.length)], bankAccount: `1${String(Math.floor(Math.random()*10000000)).padStart(8,'0')}`, joinDate: new Date(Date.now() - Math.random() * 5 * 365 * 24 * 60 * 60 * 1000), qualification: ['Bachelor of Education','Diploma in Education','Master of Education'][Math.floor(Math.random()*3)] }
      });
    }
  }
  console.log(`✅ ${sc} staff created`);

  // Inventory
  const items = [
    ['Mathematics Textbook P4','Textbooks',45,10,15000],['English Textbook P4','Textbooks',42,10,15000],['Science Textbook P4','Textbooks',40,10,15000],
    ['Social Studies Textbook','Textbooks',38,10,12000],['Exercise Books Bundle','Stationery',200,50,8000],['White Chalk Box','Stationery',8,20,3500],
    ['Colored Chalk Box','Stationery',5,15,5000],['Whiteboard Markers','Stationery',3,10,15000],['Printer Paper A4 Ream','Stationery',12,20,20000],
    ['Ballpoint Pens Box','Stationery',25,15,12000],['Pencils Box','Stationery',30,15,8000],['Rulers Box','Stationery',20,10,10000],
    ['Desktop Computer','Electronics',25,5,1200000],['Laptop Computer','Electronics',8,2,2500000],['Printer HP LaserJet','Electronics',4,1,450000],
    ['Projector','Electronics',3,1,800000],['UPS Battery Backup','Electronics',6,2,350000],['Extension Cables','Electronics',15,5,25000],
    ['Student Desk','Furniture',300,20,120000],['Student Chair','Furniture',300,20,45000],['Teacher Desk','Furniture',35,5,250000],
    ['Teacher Chair','Furniture',35,5,80000],['Filing Cabinet','Furniture',8,2,180000],['Notice Board','Furniture',12,3,45000],
    ['Football','Sports',6,3,35000],['Netball','Sports',4,2,25000],['Basketball','Sports',3,2,40000],['Jump Ropes','Sports',10,5,8000],
    ['First Aid Kit','Medical',5,2,45000],['Paracetamol Tablets','Medical',3,5,8000],
    ['Art Paint Set','Art',2,5,12000],['Colored Pencils Box','Art',30,10,8000],['Construction Paper Ream','Art',4,10,10000],
    ['Cooking Gas Cylinder','Kitchen',3,2,150000],['Large Cooking Pot','Kitchen',4,2,85000],['Plates Set 50','Kitchen',6,2,120000],
    ['Drinking Cups Set','Kitchen',8,3,35000],['Detergent 5L','Cleaning',7,5,18000],['Bleach 5L','Cleaning',4,5,12000],
    ['Broom','Cleaning',12,5,8000],['Mop','Cleaning',6,3,15000],['Dustbin Large','Cleaning',10,4,25000]
  ];
  for (const [name,cat,qty,reorder,cost] of items) {
    for (const campus of campuses) {
      const q = Math.max(0, qty + Math.floor(Math.random()*10)-5);
      await prisma.inventoryItem.create({ data: { name, category: cat, quantity: q, reorderLevel: reorder, unitCost: cost, campusId: campus.id, condition: ['Good','Good','Good','Fair','Poor'][Math.floor(Math.random()*5)], isAsset: ['Electronics','Furniture'].includes(cat) } });
    }
  }
  console.log('✅ Inventory created');

  // Timetable for Primary 4A
  const periods = [
    {p:1,s:'07:30',e:'08:10'},{p:2,s:'08:10',e:'08:50'},{p:3,s:'08:50',e:'09:30'},
    {p:4,s:'10:00',e:'10:40'},{p:5,s:'10:40',e:'11:20'},{p:6,s:'11:20',e:'12:00'},
    {p:7,s:'13:00',e:'13:40'},{p:8,s:'13:40',e:'14:20'}
  ];
  const daySubjects = [
    ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
    ['English Language','Mathematics','Luganda','Science','Art & Craft','Mathematics','Social Studies','Physical Education'],
    ['Science','Mathematics','English Language','Religious Education','Mathematics','Luganda','Art & Craft','English Language'],
    ['Social Studies','English Language','Mathematics','Luganda','Science','Mathematics','Religious Education','Art & Craft'],
    ['Physical Education','Mathematics','English Language','Science','Luganda','Social Studies','Mathematics','English Language']
  ];
  for (let day = 1; day <= 5; day++) {
    for (let pi = 0; pi < periods.length; pi++) {
      await prisma.timetable.upsert({
        where: { class_section_campusId_dayOfWeek_period: { class: 'Primary 4', section: 'A', campusId: mainCampus.id, dayOfWeek: day, period: periods[pi].p } },
        update: { subject: daySubjects[day-1][pi], teacher: 'Ms. Grace Nakato', startTime: periods[pi].s, endTime: periods[pi].e },
        create: { class: 'Primary 4', section: 'A', campusId: mainCampus.id, dayOfWeek: day, period: periods[pi].p, startTime: periods[pi].s, endTime: periods[pi].e, subject: daySubjects[day-1][pi], teacher: 'Ms. Grace Nakato' }
      }).catch(()=>{});
    }
  }
  console.log('✅ Timetable created');

  // Announcements
  await Promise.all([
    prisma.announcement.create({ data: { title: 'Term 1 End of Term Examinations', body: 'End of Term 1 examinations will be held from 14th to 18th April 2025. All students must bring their own stationery. Parents are reminded that fees must be fully paid before exams begin.' } }),
    prisma.announcement.create({ data: { title: 'Sports Day 2025', body: 'Annual Sports Day is on Saturday 5th April 2025 at Main Campus. Parents warmly invited. Gates open at 9:00 AM.' } }),
    prisma.announcement.create({ data: { title: 'Term 2 Opening Date', body: 'Term 2 2025 commences Monday 2nd June 2025. Report by 8:00 AM. New fee structure coming soon.' } }),
    prisma.announcement.create({ data: { title: 'Fee Payment Reminder', body: 'Parents with outstanding balances are reminded to clear arrears before 18th April 2025. Late payment attracts UGX 50,000 administrative fee.' } }),
    prisma.announcement.create({ data: { title: 'Parent-Teacher Conference', body: 'PTC for Term 1 is Saturday 12th April 2025, 9:00 AM–2:00 PM. Attendance strongly encouraged.' } })
  ]);

  // Notifications for all demo users
  const users = await prisma.user.findMany();
  const notifsByRole = {
    IT_MANAGER: [
      { type: 'SYSTEM', title: 'System Health OK', message: 'All systems operational. DB backup completed at 2:00 AM.' },
      { type: 'ALERT', title: 'Low Stock Alert', message: '8 inventory items are below reorder level across 3 campuses.' },
    ],
    DIRECTOR: [
      { type: 'APPROVAL', title: 'Leave Request Pending', message: 'Ms. Namutebi requested 3 days annual leave. Awaiting approval.' },
      { type: 'REPORT', title: 'Monthly Report Ready', message: 'March 2025 performance report is ready for review.' },
    ],
    BURSAR: [
      { type: 'FEE', title: 'Payment Received', message: 'UGX 1,200,000 received from Mr. Ssali for Nakato Ssali – Primary 5A.' },
      { type: 'ALERT', title: 'Arrears Alert', message: '30 students have outstanding balances exceeding 60 days.' },
    ],
    TEACHER: [
      { type: 'ALERT', title: 'Marks Deadline', message: 'End of Term marks submission deadline: 15th April 2025.' },
      { type: 'ATTENDANCE', title: 'Chronic Absentee', message: 'Okello Wasswa has missed 12 days this term (below 75%).' },
    ],
    PARENT: [
      { type: 'FEE', title: 'Fees Cleared', message: 'Fees for Brian Mugisha (P4A) fully paid for Term 1 2025. Thank you!' },
      { type: 'REPORT', title: 'Report Card Available', message: "Brian Mugisha's Term 1 2025 report card is ready for download." },
    ],
    STUDENT: [
      { type: 'ALERT', title: 'Exam Timetable', message: 'End of Term examinations start 14th April. Check your timetable.' },
    ]
  };
  for (const user of users) {
    const notifs = notifsByRole[user.role] || [];
    for (const n of notifs) {
      await prisma.notification.create({ data: { userId: user.id, ...n } });
    }
  }
  console.log('✅ Notifications created');

  const totals = {
    students: await prisma.student.count(),
    staff: await prisma.staff.count(),
    payments: await prisma.payment.count(),
    inventory: await prisma.inventoryItem.count()
  };
  console.log('\n🎉 Seed complete!');
  console.log(`📊 Students: ${totals.students} | Staff: ${totals.staff} | Payments: ${totals.payments} | Inventory: ${totals.inventory}`);
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
