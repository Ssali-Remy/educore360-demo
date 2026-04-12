const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const FIRST = ['Nakato','Ssali','Mugisha','Namukasa','Okello','Achen','Byamugisha','Tumwine','Asiimwe','Kyambadde','Nanteza','Kagiso','Kibuuka','Nsubuga','Namusoke','Kiggundu','Wamala','Ssemanda','Nabukenya','Bwire','Odongo','Opio','Auma','Otim','Akello','Tendo','Nantume','Nalubega','Kato','Wasswa','Ddungu','Mulindwa','Nakiranda','Nankunda','Atim','Ochieng','Apio','Lakwo','Acen','Adong'];
const LAST = ['Ssali','Mugisha','Okello','Byamugisha','Tumwine','Asiimwe','Nsubuga','Kiggundu','Wamala','Ssemanda','Bwire','Odongo','Opio','Otim','Tendo','Kato','Wasswa','Mulindwa','Nankunda','Namukasa','Nakato','Kyambadde','Ssemwogerere','Namusoke','Atim','Ochieng','Apio','Lakwo','Acen','Adong'];

const rn = () => `${FIRST[Math.floor(Math.random()*FIRST.length)]} ${LAST[Math.floor(Math.random()*LAST.length)]}`;
const ri = (min,max) => min + Math.floor(Math.random()*(max-min+1));
const grade = s => s>=85?'D1':s>=80?'D2':s>=75?'C3':s>=70?'C4':s>=65?'C5':s>=60?'C6':s>=50?'P7':s>=45?'P8':'F9';
const fee = cls => cls.includes('Nursery')?950000:parseInt(cls.replace(/\D/g,''))>=5?900000:850000;

const CLASSES = ['Nursery Baby','Nursery Middle','Nursery Top','Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6','Primary 7'];
const SUBJECTS = {
  'Nursery Baby':['Reading','Writing','Numeracy','Art & Craft','Physical Education'],
  'Nursery Middle':['Reading','Writing','Numeracy','Art & Craft','Physical Education'],
  'Nursery Top':['Reading','Writing','Numeracy','Art & Craft','Physical Education'],
  'Primary 1':['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education'],
  'Primary 2':['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education'],
  'Primary 3':['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education'],
  'Primary 4':['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
  'Primary 5':['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
  'Primary 6':['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
  'Primary 7':['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
};
const METHODS = ['CASH','MTN_MOBILE_MONEY','AIRTEL_MONEY','SCHOOLPAY','BANK_TRANSFER'];
const BANKS = ['Stanbic Bank','Centenary Bank','DFCU Bank','Equity Bank','Absa Bank'];

function schoolDays(start, end) {
  const days = [];
  for (let d = new Date(start); d <= new Date(end); d.setDate(d.getDate()+1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6) days.push(new Date(d));
  }
  return days;
}

async function main() {
  console.log('Seeding EduCore360 v2...');

  // Clear all tables (order matters for FK constraints)
  const tables = [
    'ClubAttendance','ClubActivity','ClubMembership','Club',
    'StaffAttendance','WhatsappMessage','MeetingBooking','Message',
    'ReportDelivery','ScheduledReport','CustomReport',
    'Approval','SystemSetting',
    'StockMovement','PurchaseRequest','BankReconciliation','PettyCash',
    'ReportCard','ExamSchedule',
    'Appraisal','DisciplinaryRecord','LeaveBalance','LeaveRequest','Payroll',
    'StudentDocument','AdmissionApplication',
    'AuditLog','Notification','IssueLog','InventoryItem',
    'FeeStructure','Staff','Mark','Attendance','Payment','FeeRecord',
    'Timetable','Announcement','Student','User','Campus'
  ];
  for (const t of tables) {
    await prisma.$executeRawUnsafe(`TRUNCATE "${t}" CASCADE`).catch(()=>{});
  }
  console.log('Cleared existing data');

  // ═══════════════════════════════════════════════
  // CAMPUSES (5 campuses as specified)
  // ═══════════════════════════════════════════════
  const [kitante, najja, bunga, maindye] = await Promise.all([
    prisma.campus.create({data:{name:'Kitante Campus (Main)',location:'Kitante, Kampala',principal:'Mr. Moses Kato',phone:'+256 700 123 456',email:'kitante@kja.edu'}}),
    prisma.campus.create({data:{name:'Najjanankumbi Campus',location:'Najjanankumbi, Kampala',principal:'Mrs. Ruth Namutebi',phone:'+256 701 234 567',email:'najja@kja.edu'}}),
    prisma.campus.create({data:{name:'Bunga Campus',location:'Bunga, Kampala',principal:'Mr. David Ssemuju',phone:'+256 702 345 678',email:'bunga@kja.edu'}}),
    prisma.campus.create({data:{name:'Maindye Campus',location:'Maindye, Kampala',principal:'Mrs. Florence Adong',phone:'+256 703 456 789',email:'maindye@kja.edu'}}),
  ]);
  const campuses = [kitante, najja, bunga, maindye];
  console.log('Campuses: 4');

  // ═══════════════════════════════════════════════
  // USERS (16 roles)
  // ═══════════════════════════════════════════════
  const passwords = {};
  const pwList = [
    ['ITManager2025','Director2025','Finance2025','Auditor2025'],
    ['HeadTeacher2025','Deputy2025','HOD2025','HOS2025'],
    ['SrAccount2025','Bursar2025','DataMgr2025','ExamCoord2025'],
    ['Teacher2025','Subject2025','Parent2025','Student2025'],
  ];
  const flatPw = pwList.flat();
  const hashed = await Promise.all(flatPw.map(p => bcrypt.hash(p, 10)));
  flatPw.forEach((p, i) => passwords[p] = hashed[i]);

  const userData = [
    // LEADERSHIP (cross-campus)
    {name:'Remy Kiggundu',email:'it@kja.edu',password:passwords['ITManager2025'],role:'IT_MANAGER',pin:'1234'},
    {name:'Dr. Sarah Namukasa',email:'director@kja.edu',password:passwords['Director2025'],role:'DIRECTOR',pin:'2345'},
    {name:'Mr. James Okello',email:'fc@kja.edu',password:passwords['Finance2025'],role:'FINANCIAL_CONTROLLER',pin:'3456'},
    {name:'Mrs. Agnes Tendo',email:'auditor@kja.edu',password:passwords['Auditor2025'],role:'AUDITOR',pin:'4567'},
    // CAMPUS MANAGEMENT (Kitante)
    {name:'Mr. Moses Kato',email:'ht@kja.edu',password:passwords['HeadTeacher2025'],role:'HEAD_TEACHER',campusId:kitante.id,pin:'5678'},
    {name:'Mrs. Ruth Namutebi',email:'dh@kja.edu',password:passwords['Deputy2025'],role:'DEPUTY_HEAD',campusId:kitante.id,pin:'6789'},
    {name:'Mr. Peter Ssemanda',email:'hod@kja.edu',password:passwords['HOD2025'],role:'HOD',campusId:kitante.id,pin:'7890'},
    {name:'Mrs. Josephine Nalubega',email:'hos@kja.edu',password:passwords['HOS2025'],role:'HEAD_OF_SECTION',campusId:kitante.id,pin:'8901'},
    // FINANCE
    {name:'Mr. Robert Ssemwogerere',email:'sa@kja.edu',password:passwords['SrAccount2025'],role:'SENIOR_ACCOUNTANT',pin:'9012'},
    {name:'Mrs. Esther Byamugisha',email:'bursar@kja.edu',password:passwords['Bursar2025'],role:'BURSAR',campusId:kitante.id,pin:'0123'},
    // ACADEMIC / DATA
    {name:'Mr. Fred Ochieng',email:'dm@kja.edu',password:passwords['DataMgr2025'],role:'DATA_MANAGER',pin:'1357'},
    {name:'Ms. Dorothy Acen',email:'ec@kja.edu',password:passwords['ExamCoord2025'],role:'EXAM_COORDINATOR',campusId:kitante.id,pin:'2468'},
    // TEACHING
    {name:'Ms. Grace Nakato',email:'teacher@kja.edu',password:passwords['Teacher2025'],role:'TEACHER',campusId:kitante.id,pin:'3579'},
    {name:'Mr. Henry Lakwo',email:'subject@kja.edu',password:passwords['Subject2025'],role:'SUBJECT_TEACHER',campusId:kitante.id,pin:'4680'},
    // EXTERNAL
    {name:'Mr. Joseph Mugisha',email:'parent@kja.edu',password:passwords['Parent2025'],role:'PARENT',campusId:kitante.id,pin:'5791'},
    {name:'Brian Mugisha',email:'student@kja.edu',password:passwords['Student2025'],role:'STUDENT',campusId:kitante.id,pin:'6802'},
  ];
  await prisma.user.createMany({data:userData, skipDuplicates:true});
  const users = await prisma.user.findMany();
  console.log(`Users: ${users.length}`);

  // ═══════════════════════════════════════════════
  // STUDENTS (150 across 4 campuses)
  // ═══════════════════════════════════════════════
  const studentData = [];
  const parentUser = users.find(u => u.email === 'parent@kja.edu');
  const studentUser = users.find(u => u.email === 'student@kja.edu');

  // Brian Mugisha first
  studentData.push({
    name:'Brian Mugisha',admissionNo:'KJA-2025-0001',class:'Primary 4',section:'A',
    campusId:kitante.id,parentName:'Mr. Joseph Mugisha',parentPhone:'+256 772 100 200',
    parentEmail:'parent@kja.edu',gender:'Male',dateOfBirth:new Date('2014-06-15'),
    nationality:'Ugandan',religion:'Christian',
    userId:studentUser?.id,parentUserId:parentUser?.id,
    enrollmentStatus:'ENROLLED'
  });

  const campusDist = [{c:kitante,n:50},{c:najja,n:40},{c:bunga,n:35},{c:maindye,n:24}];
  let admNo = 1;
  for (const {c,n} of campusDist) {
    for (let i=0; i<n; i++) {
      admNo++;
      const cls = CLASSES[ri(0,CLASSES.length-1)];
      const gender = Math.random()>0.5?'Male':'Female';
      studentData.push({
        name:rn(), admissionNo:`KJA-2025-${String(admNo).padStart(4,'0')}`,
        class:cls, section:Math.random()>0.5?'A':'B', campusId:c.id,
        parentName:`${Math.random()>0.5?'Mr.':'Mrs.'} ${rn()}`,
        parentPhone:`+256 77${ri(0,9)}${String(ri(100000,999999))}`,
        gender,nationality:'Ugandan',
        religion:['Christian','Muslim','Catholic','Adventist'][ri(0,3)],
        dateOfBirth: new Date(2014-ri(0,8), ri(0,11), ri(1,28)),
        enrollmentStatus:'ENROLLED'
      });
    }
  }
  await prisma.student.createMany({data:studentData, skipDuplicates:true});
  const students = await prisma.student.findMany({orderBy:{admissionNo:'asc'}});
  const brian = students.find(s=>s.name==='Brian Mugisha');
  console.log(`Students: ${students.length}`);

  // ═══════════════════════════════════════════════
  // FEE STRUCTURES
  // ═══════════════════════════════════════════════
  const feeStructData = [];
  for (const campus of campuses) {
    for (const term of [1,2,3]) {
      feeStructData.push(
        {campusId:campus.id,classLevel:'Nursery',term,year:2025,tuition:950000,transport:150000,meals:200000,activities:50000,total:1350000},
        {campusId:campus.id,classLevel:'Primary 1-4',term,year:2025,tuition:850000,transport:150000,meals:200000,activities:50000,total:1250000},
        {campusId:campus.id,classLevel:'Primary 5-7',term,year:2025,tuition:900000,transport:150000,meals:200000,activities:50000,total:1300000},
      );
    }
  }
  await prisma.feeStructure.createMany({data:feeStructData, skipDuplicates:true});
  console.log('Fee structures seeded');

  // ═══════════════════════════════════════════════
  // FEE RECORDS & PAYMENTS (3 terms of history)
  // ═══════════════════════════════════════════════
  const feeData = [], paymentData = [];
  const now = Date.now();
  let receiptCounter = 1;
  for (const s of students) {
    const isBrian = s.id === brian?.id;
    for (const term of [1,2,3]) {
      const tuition = fee(s.class);
      const transport = Math.random()>0.4?150000:0;
      const meals = Math.random()>0.5?200000:0;
      const total = tuition + transport + meals;
      const paid = isBrian?total:(term===3?(Math.random()>0.2?total:Math.floor(Math.random()*total*0.7)):(Math.random()>0.1?total:Math.floor(Math.random()*total*0.8)));
      const bal = total - paid;
      const status = bal===0?'PAID':bal<total?'PARTIAL':'PENDING';
      feeData.push({studentId:s.id,term,year:2025,tuitionFee:tuition,transportFee:transport,mealsFee:meals,totalFee:total,amountPaid:paid,balance:bal,status});
      if (paid>0) {
        const method = METHODS[ri(0,METHODS.length-1)];
        receiptCounter++;
        paymentData.push({
          studentId:s.id,amount:paid,method,
          reference:`REF-${term}-${String(receiptCounter).padStart(5,'0')}`,
          receiptNo:`RCP-2025-${String(receiptCounter).padStart(6,'0')}`,
          term,year:2025,receivedBy:'Mrs. Esther Byamugisha',
          createdAt:new Date(now - ri(1,90)*24*60*60*1000)
        });
      }
    }
  }
  await prisma.feeRecord.createMany({data:feeData, skipDuplicates:true});
  // Insert payments in chunks
  for (let i=0; i<paymentData.length; i+=3000) {
    await prisma.payment.createMany({data:paymentData.slice(i,i+3000), skipDuplicates:true});
  }
  console.log(`Fee records: ${feeData.length}, Payments: ${paymentData.length}`);

  // ═══════════════════════════════════════════════
  // MARKS (3 terms with approval status)
  // ═══════════════════════════════════════════════
  const marksData = [];
  const chronicSet = new Set();
  while(chronicSet.size<10) chronicSet.add(ri(1,students.length-1));

  for (const s of students) {
    const isBrian = s.id === brian?.id;
    const subs = SUBJECTS[s.class] || SUBJECTS['Primary 4'];
    for (const term of [1,2,3]) {
      for (const subject of subs) {
        const o = isBrian?ri(75,90):ri(30,95);
        const m = isBrian?ri(78,92):ri(30,95);
        const e = isBrian?ri(80,94):ri(30,95);
        const t = Math.round(o*0.3+m*0.3+e*0.4);
        marksData.push({
          studentId:s.id,subject,term,year:2025,opener:o,midterm:m,endOfTerm:e,total:t,grade:grade(t),
          approvalStatus: term<=2 ? 'PUBLISHED' : 'DRAFT'
        });
      }
    }
  }
  // Insert marks in chunks
  for (let i=0; i<marksData.length; i+=5000) {
    await prisma.mark.createMany({data:marksData.slice(i,i+5000), skipDuplicates:true});
    process.stdout.write(`\r  Marks: ${Math.min(i+5000,marksData.length)}/${marksData.length}`);
  }
  console.log(`\nMarks: ${marksData.length}`);

  // ═══════════════════════════════════════════════
  // ATTENDANCE (Term 1: Feb 3 - Apr 8)
  // ═══════════════════════════════════════════════
  const DAYS = schoolDays('2025-02-03', '2025-04-08');
  const attData = [];
  for (let si=0; si<students.length; si++) {
    const s = students[si];
    const isBrian = s.id === brian?.id;
    const isChronic = chronicSet.has(si);
    for (const day of DAYS) {
      const absentP = isBrian?0.05:isChronic?0.35:0.08;
      let st;
      if (Math.random() > absentP) {
        st = Math.random() > 0.95 ? 'LATE' : 'PRESENT';
      } else {
        st = 'ABSENT';
      }
      attData.push({studentId:s.id,date:day,status:st,isLocked:true});
    }
  }
  for (let i=0; i<attData.length; i+=5000) {
    await prisma.attendance.createMany({data:attData.slice(i,i+5000), skipDuplicates:true});
    process.stdout.write(`\r  Attendance: ${Math.min(i+5000,attData.length)}/${attData.length}`);
  }
  console.log(`\nAttendance: ${attData.length}`);

  // ═══════════════════════════════════════════════
  // STAFF (35 = 25 teachers + 10 admin)
  // ═══════════════════════════════════════════════
  const STAFF_ROLES = [
    {r:'Head Teacher',d:'Administration',s:1800000},
    {r:'Deputy Head',d:'Administration',s:1600000},
    {r:'Senior Teacher',d:'Academics',s:1500000},
    {r:'Class Teacher',d:'Academics',s:1100000},
    {r:'Subject Teacher',d:'Academics',s:950000},
    {r:'Bursar',d:'Finance',s:1000000},
    {r:'Secretary',d:'Administration',s:700000},
    {r:'Sports Teacher',d:'Sports',s:900000},
    {r:'IT Technician',d:'ICT',s:900000},
    {r:'Nurse',d:'Health',s:800000},
    {r:'Librarian',d:'Library',s:750000},
    {r:'Store Officer',d:'Procurement',s:700000},
  ];
  const staffDist = [{c:kitante,n:14},{c:najja,n:10},{c:bunga,n:7},{c:maindye,n:4}];
  const staffData = [];
  let sc=0;
  for (const {c,n} of staffDist) {
    for (let i=0;i<n;i++) {
      sc++;
      const role = STAFF_ROLES[i % STAFF_ROLES.length];
      const name = rn();
      staffData.push({
        name,employeeNo:`EMP-${String(sc).padStart(3,'0')}`,role:role.r,department:role.d,
        campusId:c.id,salary:role.s+ri(-100000,100000),
        email:`${name.toLowerCase().replace(/\s+/g,'.')}@kja.edu`,
        phone:`+256 77${ri(0,9)}${String(ri(100000,999999))}`,
        bankName:BANKS[ri(0,BANKS.length-1)],bankAccount:`1${String(ri(10000000,99999999))}`,
        joinDate:new Date(Date.now()-ri(365,1825)*24*60*60*1000),
        qualification:['Bachelor of Education','Diploma in Education','Master of Education','Certificate in Education'][ri(0,3)],
        nssf:`NSSF${String(ri(100000,999999))}`,
        tin:`TIN${String(ri(1000000000,9999999999))}`,
        emergencyName:rn(),emergencyPhone:`+256 77${ri(0,9)}${String(ri(100000,999999))}`,
      });
    }
  }
  await prisma.staff.createMany({data:staffData});
  const allStaff = await prisma.staff.findMany();
  console.log(`Staff: ${allStaff.length}`);

  // ═══════════════════════════════════════════════
  // PAYROLL (3 months of history)
  // ═══════════════════════════════════════════════
  const payrollData = [];
  for (const st of allStaff) {
    for (const month of [1,2,3]) {
      const basic = st.salary;
      const allowances = ri(50000,200000);
      const gross = basic + allowances;
      const nssfE = Math.round(gross * 0.05);
      const nssfR = Math.round(gross * 0.10);
      const taxable = gross - nssfE;
      // PAYE Uganda brackets (monthly)
      let paye = 0;
      if (taxable > 10000000) paye = (taxable-10000000)*0.40 + 9590000*0.30 + 75000*0.20 + 100000*0.10;
      else if (taxable > 410000) paye = (taxable-410000)*0.30 + 75000*0.20 + 100000*0.10;
      else if (taxable > 335000) paye = (taxable-335000)*0.20 + 100000*0.10;
      else if (taxable > 235000) paye = (taxable-235000)*0.10;
      paye = Math.round(paye);
      const net = gross - nssfE - paye;
      payrollData.push({
        staffId:st.id,month,year:2025,basicSalary:basic,allowances,grossSalary:gross,
        nssfEmployee:nssfE,nssfEmployer:nssfR,paye,netSalary:net,
        status:month<=2?'PAID':'PENDING'
      });
    }
  }
  await prisma.payroll.createMany({data:payrollData, skipDuplicates:true});
  console.log(`Payroll: ${payrollData.length} records`);

  // ═══════════════════════════════════════════════
  // LEAVE BALANCES & REQUESTS
  // ═══════════════════════════════════════════════
  const leaveBalData = allStaff.map(s => ({staffId:s.id,year:2025,annual:21,sick:10,maternity:60,paternity:4,compassionate:5}));
  await prisma.leaveBalance.createMany({data:leaveBalData, skipDuplicates:true});

  await prisma.leaveRequest.createMany({data:[
    {staffId:allStaff[0].id,leaveType:'ANNUAL',startDate:new Date('2025-03-24'),endDate:new Date('2025-03-26'),days:3,reason:'Family event',status:'APPROVED',approvedBy:'Mr. Moses Kato'},
    {staffId:allStaff[2].id,leaveType:'SICK',startDate:new Date('2025-03-10'),endDate:new Date('2025-03-11'),days:2,reason:'Medical appointment',status:'APPROVED',approvedBy:'Mr. Moses Kato'},
    {staffId:allStaff[4].id,leaveType:'ANNUAL',startDate:new Date('2025-04-14'),endDate:new Date('2025-04-18'),days:5,reason:'Travel',status:'PENDING'},
  ]});
  console.log('Leave data seeded');

  // ═══════════════════════════════════════════════
  // INVENTORY (150+ items, 20 below reorder)
  // ═══════════════════════════════════════════════
  const INV = [
    ['Mathematics Textbook P4','Textbooks',45,10,15000],['English Textbook P4','Textbooks',42,10,15000],['Science Textbook','Textbooks',40,10,15000],
    ['Social Studies Textbook','Textbooks',38,10,12000],['RE Textbook','Textbooks',35,10,12000],['Luganda Textbook','Textbooks',30,10,10000],
    ['Exercise Books Bundle','Stationery',200,50,8000],['White Chalk Box','Stationery',8,20,3500],['Colored Chalk Box','Stationery',5,15,5000],
    ['Whiteboard Markers','Stationery',3,10,15000],['Printer Paper A4 Ream','Stationery',12,20,20000],['Pens Box (50)','Stationery',15,20,12000],
    ['Rulers Box','Stationery',10,15,8000],['Pencils Box (50)','Stationery',18,20,6000],
    ['Desktop Computer','Electronics',25,5,1200000],['Laptop Computer','Electronics',8,2,2500000],['Printer HP LaserJet','Electronics',4,1,450000],
    ['Projector','Electronics',3,1,800000],['Router WiFi','Electronics',4,2,250000],['UPS Battery','Electronics',6,3,180000],
    ['Student Desk','Furniture',300,20,120000],['Student Chair','Furniture',300,20,45000],
    ['Teacher Desk','Furniture',35,5,250000],['Teacher Chair','Furniture',35,5,80000],['Bookshelf','Furniture',20,5,180000],
    ['Football','Sports',6,3,35000],['Netball','Sports',4,2,25000],['Basketball','Sports',3,2,40000],
    ['Volleyball','Sports',3,2,30000],['Skipping Ropes','Sports',10,5,8000],['Badminton Set','Sports',4,2,45000],
    ['First Aid Kit','Medical',5,2,45000],['Bandages Pack','Medical',8,5,12000],['Paracetamol','Medical',3,10,5000],
    ['Art Paint Set','Art',2,5,12000],['Colored Pencils Box','Art',30,10,8000],['Drawing Paper Ream','Art',15,10,10000],
    ['Cooking Gas Cylinder','Kitchen',3,2,150000],['Saucepans Set','Kitchen',4,2,85000],
    ['Detergent 5L','Cleaning',7,5,18000],['Bleach 5L','Cleaning',4,5,12000],['Broom','Cleaning',12,5,8000],['Mop','Cleaning',6,3,15000],
  ];
  const invData = [];
  for (const [name,cat,qty,reorder,cost] of INV) {
    for (const campus of campuses) {
      // Make some items below reorder level
      const adjustedQty = Math.random() > 0.85 ? ri(0, reorder-1) : Math.max(0, qty + ri(-5,5));
      invData.push({
        name,category:cat,quantity:adjustedQty,reorderLevel:reorder,unitCost:cost,
        campusId:campus.id,condition:['Good','Good','Good','Fair','Poor'][ri(0,4)],
        isAsset:['Electronics','Furniture'].includes(cat),
        serialNumber:['Electronics'].includes(cat)?`SN-${ri(10000,99999)}`:null,
        purchaseDate:['Electronics','Furniture'].includes(cat)?new Date(Date.now()-ri(180,730)*24*60*60*1000):null,
        purchaseCost:['Electronics','Furniture'].includes(cat)?cost:null,
      });
    }
  }
  await prisma.inventoryItem.createMany({data:invData});
  console.log(`Inventory: ${invData.length} items`);

  // ═══════════════════════════════════════════════
  // TIMETABLE (Primary 4A Kitante)
  // ═══════════════════════════════════════════════
  const PERIODS = [{p:1,s:'07:30',e:'08:10'},{p:2,s:'08:10',e:'08:50'},{p:3,s:'08:50',e:'09:30'},{p:4,s:'10:00',e:'10:40'},{p:5,s:'10:40',e:'11:20'},{p:6,s:'11:20',e:'12:00'},{p:7,s:'13:00',e:'13:40'},{p:8,s:'13:40',e:'14:20'}];
  const DAY_SUBS = [
    ['Mathematics','English Language','Science','Social Studies','Religious Education','Art & Craft','Physical Education','Luganda'],
    ['English Language','Mathematics','Luganda','Science','Art & Craft','Mathematics','Social Studies','Physical Education'],
    ['Science','Mathematics','English Language','Religious Education','Mathematics','Luganda','Art & Craft','English Language'],
    ['Social Studies','English Language','Mathematics','Luganda','Science','Mathematics','Religious Education','Art & Craft'],
    ['Physical Education','Mathematics','English Language','Science','Luganda','Social Studies','Mathematics','English Language'],
  ];
  const ttData = [];
  for (let day=1;day<=5;day++) {
    for (let pi=0;pi<PERIODS.length;pi++) {
      ttData.push({class:'Primary 4',section:'A',campusId:kitante.id,dayOfWeek:day,period:PERIODS[pi].p,startTime:PERIODS[pi].s,endTime:PERIODS[pi].e,subject:DAY_SUBS[day-1][pi],teacher:'Ms. Grace Nakato'});
    }
  }
  await prisma.timetable.createMany({data:ttData, skipDuplicates:true});
  console.log('Timetable seeded');

  // ═══════════════════════════════════════════════
  // ADMISSION APPLICATIONS (sample pending ones)
  // ═══════════════════════════════════════════════
  await prisma.admissionApplication.createMany({data:[
    {referenceNo:'APP-2025-0001',studentName:'Aisha Nalwoga',dateOfBirth:new Date('2016-03-15'),gender:'Female',applyingForClass:'Primary 1',campusId:kitante.id,parentName:'Mrs. Fatima Nalwoga',parentPhone:'+256 772 300 400',parentEmail:'fatima@gmail.com',parentOccupation:'Teacher',medicalConditions:'None',status:'PENDING'},
    {referenceNo:'APP-2025-0002',studentName:'Joshua Kamya',dateOfBirth:new Date('2015-08-22'),gender:'Male',applyingForClass:'Primary 2',campusId:kitante.id,parentName:'Mr. Samuel Kamya',parentPhone:'+256 772 500 600',parentEmail:'samuel.k@gmail.com',parentOccupation:'Engineer',medicalConditions:'Mild asthma',allergies:'Peanuts',status:'PENDING'},
    {referenceNo:'APP-2025-0003',studentName:'Grace Atuhaire',dateOfBirth:new Date('2017-01-10'),gender:'Female',applyingForClass:'Nursery Top',campusId:najja.id,parentName:'Mrs. Juliet Atuhaire',parentPhone:'+256 772 700 800',status:'APPROVED',reviewedBy:'Mr. Moses Kato',reviewedAt:new Date()},
    {referenceNo:'APP-2025-0004',studentName:'David Mukasa',dateOfBirth:new Date('2016-11-05'),gender:'Male',applyingForClass:'Primary 1',campusId:bunga.id,parentName:'Mr. John Mukasa',parentPhone:'+256 772 900 100',status:'REJECTED',rejectionReason:'Class full',reviewedBy:'Mr. David Ssemuju',reviewedAt:new Date()},
  ]});
  console.log('Admission applications seeded');

  // ═══════════════════════════════════════════════
  // CLUBS
  // ═══════════════════════════════════════════════
  const teacherUser = users.find(u => u.email === 'teacher@kja.edu');
  await prisma.club.createMany({data:[
    {name:'Chess Club',description:'Strategic thinking and problem solving through chess',days:'Monday, Wednesday',time:'3:30 PM - 5:00 PM',maxMembers:25,fee:50000,campusId:kitante.id,clubMasterId:teacherUser?.id},
    {name:'Football Club',description:'Football training and inter-school competitions',days:'Tuesday, Thursday',time:'3:30 PM - 5:00 PM',maxMembers:30,fee:75000,campusId:kitante.id},
    {name:'Drama Club',description:'Acting, public speaking, and creative expression',days:'Wednesday, Friday',time:'3:30 PM - 5:00 PM',maxMembers:20,fee:40000,campusId:kitante.id},
    {name:'Science Club',description:'Hands-on experiments and science fairs',days:'Thursday',time:'3:30 PM - 5:00 PM',maxMembers:25,fee:60000,campusId:kitante.id},
    {name:'Music & Choir',description:'Singing, instruments, and school performances',days:'Monday, Friday',time:'3:30 PM - 5:00 PM',maxMembers:40,fee:30000,campusId:kitante.id},
  ]});
  console.log('Clubs seeded');

  // ═══════════════════════════════════════════════
  // ANNOUNCEMENTS & NOTIFICATIONS
  // ═══════════════════════════════════════════════
  await prisma.announcement.createMany({data:[
    {title:'Term 1 End of Term Examinations',body:'End of Term 1 examinations will be held from 14th to 18th April 2025. All students must bring their own stationery. Fees must be fully paid before exams begin.',createdBy:'Dr. Sarah Namukasa'},
    {title:'Sports Day 2025',body:'Annual Sports Day is on Saturday 5th April 2025 at Kitante Campus. Parents warmly invited. Gates open at 9:00 AM.',createdBy:'Dr. Sarah Namukasa'},
    {title:'Term 2 Opening Date',body:'Term 2 2025 commences Monday 2nd June 2025. Report by 8:00 AM.',createdBy:'Dr. Sarah Namukasa'},
    {title:'Fee Payment Reminder',body:'Parents with outstanding balances are reminded to clear arrears before 18th April 2025. Late payment attracts UGX 50,000 administrative fee.',createdBy:'Mrs. Esther Byamugisha'},
    {title:'Parent-Teacher Conference',body:'PTC for Term 1 is Saturday 12th April 2025, 9:00 AM - 2:00 PM. Attendance strongly encouraged.',createdBy:'Dr. Sarah Namukasa'},
  ]});

  // Create role-specific notifications
  const notifData = [];
  for (const u of users) {
    const roleNotifs = {
      IT_MANAGER:[
        {type:'SYSTEM',title:'System Health OK',message:'All systems operational. DB backup completed at 2:00 AM.'},
        {type:'ALERT',title:'Low Stock Alert',message:'20 inventory items are below reorder level across 4 campuses.'},
        {type:'SECURITY',title:'New User Created',message:'Account for Ms. Dorothy Acen (Exam Coordinator) created successfully.'},
      ],
      DIRECTOR:[
        {type:'APPROVAL',title:'Payroll Pending Sign-off',message:'March 2025 payroll for 35 staff awaiting your final approval.'},
        {type:'REPORT',title:'Monthly Report Ready',message:'March 2025 school performance report is ready for review.'},
        {type:'APPROVAL',title:'Bursary Request',message:'Bursary application for Nakato Ssali (50% discount) needs your approval.'},
      ],
      FINANCIAL_CONTROLLER:[
        {type:'FINANCE',title:'Payroll Ready for Review',message:'March 2025 payroll calculated. Total net: UGX 34,500,000. Ready for your approval.'},
        {type:'ALERT',title:'Large Payment Alert',message:'Payment of UGX 2,500,000 recorded. Review required within 24 hours.'},
      ],
      AUDITOR:[
        {type:'AUDIT',title:'Monthly Audit Report',message:'March 2025 financial transactions available for review. 245 transactions logged.'},
      ],
      HEAD_TEACHER:[
        {type:'APPROVAL',title:'Leave Request',message:'Ms. Grace Nakato requested 5 days annual leave (Apr 14-18).'},
        {type:'ATTENDANCE',title:'Staff Attendance Alert',message:'3 staff members absent today. Check staff attendance dashboard.'},
        {type:'APPROVAL',title:'Admission Application',message:'2 new admission applications pending your review.'},
      ],
      DEPUTY_HEAD:[
        {type:'TIMETABLE',title:'Timetable Conflict',message:'Room 4A double-booked on Wednesday Period 3. Please resolve.'},
      ],
      HOD:[
        {type:'MARKS',title:'Marks Pending Approval',message:'Term 3 Mathematics marks for P4A submitted by Ms. Nakato. Review needed.'},
      ],
      HEAD_OF_SECTION:[
        {type:'ATTENDANCE',title:'Weekly Attendance Summary',message:'Nursery section attendance this week: 92%. 3 students below 75%.'},
      ],
      SENIOR_ACCOUNTANT:[
        {type:'FINANCE',title:'Bank Reconciliation Needed',message:'15 unmatched MTN Mobile Money transactions from yesterday.'},
      ],
      BURSAR:[
        {type:'FEE',title:'Payment Received',message:'UGX 1,200,000 received from Mr. Ssali for Nakato Ssali - Primary 5A.'},
        {type:'ALERT',title:'Arrears Alert',message:'30 students have outstanding balances exceeding 60 days.'},
      ],
      DATA_MANAGER:[
        {type:'DATA',title:'Term Report Cards',message:'Term 1 report cards ready for final review. 150 students.'},
      ],
      EXAM_COORDINATOR:[
        {type:'EXAM',title:'Exam Schedule Published',message:'End of Term 1 exam schedule published for all classes.'},
      ],
      TEACHER:[
        {type:'MARKS',title:'Marks Deadline',message:'End of Term marks submission deadline: 15th April 2025.'},
        {type:'ATTENDANCE',title:'Chronic Absentee',message:'Okello Wasswa has missed 12 days this term (below 75%).'},
        {type:'MESSAGE',title:'New Parent Message',message:'Mr. Joseph Mugisha sent you a message regarding Brian.'},
      ],
      SUBJECT_TEACHER:[
        {type:'MARKS',title:'Submit Marks',message:'Please submit Mathematics marks for P5A and P6B by April 15.'},
      ],
      PARENT:[
        {type:'FEE',title:'Fees Cleared',message:'Fees for Brian Mugisha (P4A) fully paid for Term 1 2025. Thank you!'},
        {type:'REPORT',title:'Report Card Available',message:"Brian Mugisha's Term 1 2025 report card is ready for download."},
        {type:'ATTENDANCE',title:'Attendance Update',message:'Brian attended all 5 days this week. Term attendance: 95%.'},
      ],
      STUDENT:[
        {type:'EXAM',title:'Exam Timetable',message:'End of Term examinations start 14th April. Check your timetable.'},
        {type:'GRADES',title:'Midterm Results',message:'Your midterm results are now available. Check your grades page.'},
      ],
    };
    for (const n of (roleNotifs[u.role]||[])) {
      notifData.push({userId:u.id,...n});
    }
  }
  await prisma.notification.createMany({data:notifData});
  console.log('Announcements & notifications seeded');

  // ═══════════════════════════════════════════════
  // REPORT CARDS (Terms 1 & 2 published)
  // ═══════════════════════════════════════════════
  const rcData = [];
  for (const s of students) {
    for (const term of [1, 2]) {
      rcData.push({
        studentId: s.id, term, year: 2025,
        classPosition: ri(1, 45),
        totalStudents: 45,
        average: ri(45, 95),
        htComment: 'Good effort this term. Keep working hard.',
        ctComment: 'A consistent performer who participates well in class.',
        nextTermDate: term === 1 ? '2nd June 2025' : '1st September 2025',
        isPublished: true,
      });
    }
  }
  for (let i=0; i<rcData.length; i+=3000) {
    await prisma.reportCard.createMany({data:rcData.slice(i,i+3000), skipDuplicates:true});
  }
  console.log(`Report cards: ${rcData.length}`);

  // ═══════════════════════════════════════════════
  // SYSTEM SETTINGS
  // ═══════════════════════════════════════════════
  await prisma.systemSetting.createMany({data:[
    {key:'ACADEMIC_YEAR',value:'2025'},
    {key:'CURRENT_TERM',value:'1'},
    {key:'TERM_1_START',value:'2025-02-03'},
    {key:'TERM_1_END',value:'2025-04-18'},
    {key:'TERM_2_START',value:'2025-06-02'},
    {key:'TERM_2_END',value:'2025-08-22'},
    {key:'TERM_3_START',value:'2025-09-01'},
    {key:'TERM_3_END',value:'2025-11-28'},
    {key:'SCHOOL_NAME',value:'Kampala Junior Academy'},
    {key:'SCHOOL_MOTTO',value:'Excellence in Education'},
    {key:'LATE_THRESHOLD',value:'08:00'},
    {key:'ABSENT_THRESHOLD',value:'09:00'},
    {key:'WHATSAPP_ENABLED',value:'true'},
  ], skipDuplicates:true});
  console.log('System settings seeded');

  // Final counts
  const counts = await Promise.all([
    prisma.student.count(), prisma.staff.count(), prisma.payment.count(),
    prisma.attendance.count(), prisma.mark.count(), prisma.user.count(),
  ]);
  console.log(`\nSeed complete!`);
  console.log(`  Users: ${counts[5]} | Students: ${counts[0]} | Staff: ${counts[1]}`);
  console.log(`  Payments: ${counts[2]} | Attendance: ${counts[3]} | Marks: ${counts[4]}`);
}

main().catch(e=>{console.error(e);process.exit(1);}).finally(()=>prisma.$disconnect());
