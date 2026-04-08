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

// School days Feb 3 - Apr 8 2025
function schoolDays() {
  const days = [];
  const start = new Date('2025-02-03'), end = new Date('2025-04-08');
  for (let d = new Date(start); d <= end; d.setDate(d.getDate()+1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6) days.push(new Date(d));
  }
  return days;
}
const DAYS = schoolDays();

async function main() {
  console.log('🌱 Seeding EduCore360...');

  // Clear all tables
  await prisma.$executeRawUnsafe('TRUNCATE "AuditLog","Notification","IssueLog","InventoryItem","Payroll","LeaveRequest","Staff","Mark","Attendance","Payment","FeeRecord","Timetable","Announcement","Student","User","Campus" CASCADE').catch(()=>{});
  console.log('🗑️  Cleared existing data');

  // Campuses
  const [mainC, campB, campC] = await Promise.all([
    prisma.campus.create({data:{name:'Main Campus',location:'Kitante, Kampala',principal:'Mr. Moses Kato',phone:'+256 700 123 456',email:'main@kampala-junior.ac.ug'}}),
    prisma.campus.create({data:{name:'Branch Campus B',location:'Ntinda, Kampala',principal:'Mrs. Ruth Namutebi',phone:'+256 701 234 567',email:'ntinda@kampala-junior.ac.ug'}}),
    prisma.campus.create({data:{name:'Branch Campus C',location:'Bukoto, Kampala',principal:'Mr. David Ssemuju',phone:'+256 702 345 678',email:'bukoto@kampala-junior.ac.ug'}}),
  ]);
  console.log('✅ Campuses');

  // Users
  const [itPw,dirPw,finPw,teaPw,parPw,stuPw] = await Promise.all([
    bcrypt.hash('ITManager2025',10), bcrypt.hash('Director2025',10), bcrypt.hash('Finance2025',10),
    bcrypt.hash('Teacher2025',10), bcrypt.hash('Parent2025',10), bcrypt.hash('Student2025',10),
  ]);
  await prisma.user.createMany({data:[
    {name:'Remy Kiggundu',email:'it@educore360.demo',password:itPw,role:'IT_MANAGER'},
    {name:'Dr. Sarah Namukasa',email:'director@educore360.demo',password:dirPw,role:'DIRECTOR'},
    {name:'Robert Ssemwogerere',email:'finance@educore360.demo',password:finPw,role:'BURSAR',campusId:mainC.id},
    {name:'Ms. Grace Nakato',email:'teacher@educore360.demo',password:teaPw,role:'TEACHER',campusId:mainC.id},
    {name:'Mr. Joseph Mugisha',email:'parent@educore360.demo',password:parPw,role:'PARENT',campusId:mainC.id},
    {name:'Brian Mugisha',email:'student@educore360.demo',password:stuPw,role:'STUDENT',campusId:mainC.id},
  ]});
  console.log('✅ Users');

  // === STUDENTS ===
  // Build all 150 student records first, then batch insert
  const studentData = [];
  // Brian first
  studentData.push({name:'Brian Mugisha',admissionNo:'KJA-2025-001',class:'Primary 4',section:'A',campusId:mainC.id,parentName:'Mr. Joseph Mugisha',parentPhone:'+256 772 100 200',parentEmail:'parent@educore360.demo',gender:'Male',dateOfBirth:new Date('2014-06-15')});

  const campusDist = [{c:mainC,n:60},{c:campB,n:50},{c:campC,n:39}];
  let admNo = 1;
  for (const {c,n} of campusDist) {
    for (let i=0; i<n; i++) {
      admNo++;
      const cls = CLASSES[ri(0,CLASSES.length-1)];
      studentData.push({
        name:rn(), admissionNo:`KJA-2025-${String(admNo).padStart(3,'0')}`,
        class:cls, section:Math.random()>0.5?'A':'B', campusId:c.id,
        parentName:`${Math.random()>0.5?'Mr.':'Mrs.'} ${rn()}`,
        parentPhone:`+256 77${ri(0,9)}${String(ri(100000,999999))}`,
        gender:Math.random()>0.5?'Male':'Female',
      });
    }
  }
  await prisma.student.createMany({data:studentData, skipDuplicates:true});
  const students = await prisma.student.findMany({orderBy:{admissionNo:'asc'}});
  const brian = students.find(s=>s.name==='Brian Mugisha');
  console.log(`✅ ${students.length} students`);

  // === FEE RECORDS (batch) ===
  const feeData = [], paymentData = [];
  const now = Date.now();
  for (const s of students) {
    const isBrian = s.id === brian?.id;
    const tuition = fee(s.class);
    const transport = Math.random()>0.4?150000:0;
    const meals = Math.random()>0.5?200000:0;
    const total = tuition + transport + meals;
    const paid = isBrian?total:(Math.random()>0.2?total:Math.floor(Math.random()*total*0.7));
    const bal = total - paid;
    const status = bal===0?'PAID':bal<total?'PARTIAL':'PENDING';
    feeData.push({studentId:s.id,term:1,year:2025,tuitionFee:tuition,transportFee:transport,mealsFee:meals,totalFee:total,amountPaid:paid,balance:bal,status});
    if (paid>0) {
      paymentData.push({studentId:s.id,amount:paid,method:METHODS[ri(0,METHODS.length-1)],reference:`REF${now}${admNo++}`,term:1,year:2025,receivedBy:'Robert Ssemwogerere',createdAt:new Date(now - ri(1,60)*24*60*60*1000)});
    }
  }
  await prisma.feeRecord.createMany({data:feeData, skipDuplicates:true});
  await prisma.payment.createMany({data:paymentData, skipDuplicates:true});
  console.log('✅ Fee records & payments');

  // === MARKS (batch) ===
  const marksData = [];
  const chronicSet = new Set();
  while(chronicSet.size<10) chronicSet.add(ri(1,students.length-1));

  for (const s of students) {
    const isBrian = s.id === brian?.id;
    const subs = SUBJECTS[s.class] || SUBJECTS['Primary 4'];
    for (const subject of subs) {
      const o = isBrian?ri(75,90):ri(45,90);
      const m = isBrian?ri(78,92):ri(45,90);
      const e = isBrian?ri(80,94):ri(45,90);
      const t = Math.round(o*0.3+m*0.3+e*0.4);
      marksData.push({studentId:s.id,subject,term:1,year:2025,opener:o,midterm:m,endOfTerm:e,total:t,grade:grade(t)});
    }
  }
  await prisma.mark.createMany({data:marksData, skipDuplicates:true});
  console.log(`✅ ${marksData.length} marks`);

  // === ATTENDANCE (batch, chunked to avoid payload limits) ===
  const attData = [];
  for (let si=0; si<students.length; si++) {
    const s = students[si];
    const isBrian = s.id === brian?.id;
    const isChronic = chronicSet.has(si);
    for (const day of DAYS) {
      const absentP = isBrian?0.05:isChronic?0.35:0.08;
      const st = Math.random()>absentP?'PRESENT':(Math.random()>0.5?'ABSENT':'LATE');
      attData.push({studentId:s.id,date:day,status:st});
    }
  }
  // Insert in chunks of 5000
  for (let i=0; i<attData.length; i+=5000) {
    await prisma.attendance.createMany({data:attData.slice(i,i+5000), skipDuplicates:true});
    process.stdout.write(`\r  📅 Attendance: ${Math.min(i+5000,attData.length)}/${attData.length}`);
  }
  console.log(`\n✅ ${attData.length} attendance records`);

  // === STAFF (33 total) ===
  const ROLES = [{r:'Head Teacher',s:1800000},{r:'Senior Teacher',s:1500000},{r:'Class Teacher',s:1100000},{r:'Teacher',s:950000},{r:'Bursar',s:1000000},{r:'Secretary',s:700000},{r:'Sports Teacher',s:900000},{r:'IT Technician',s:900000},{r:'Nurse',s:800000}];
  const staffDist = [{c:mainC,n:14},{c:campB,n:10},{c:campC,n:9}];
  const staffData = [];
  let sc=0;
  for (const {c,n} of staffDist) {
    for (let i=0;i<n;i++) {
      sc++;
      const role = ROLES[ri(0,ROLES.length-1)];
      const name = rn();
      staffData.push({name,employeeNo:`EMP-${String(sc).padStart(3,'0')}`,role:role.r,campusId:c.id,salary:role.s+ri(-100000,100000),email:`${name.toLowerCase().replace(/\s+/g,'.')}@kja.ac.ug`,phone:`+256 77${ri(0,9)}${String(ri(100000,999999))}`,bankName:BANKS[ri(0,BANKS.length-1)],bankAccount:`1${String(ri(10000000,99999999))}`,joinDate:new Date(now-ri(365,1825)*24*60*60*1000),qualification:['Bachelor of Education','Diploma in Education','Master of Education'][ri(0,2)]});
    }
  }
  await prisma.staff.createMany({data:staffData});
  console.log(`✅ ${sc} staff`);

  // === INVENTORY ===
  const INV = [
    ['Mathematics Textbook P4','Textbooks',45,10,15000],['English Textbook P4','Textbooks',42,10,15000],['Science Textbook','Textbooks',40,10,15000],
    ['Social Studies Textbook','Textbooks',38,10,12000],['Exercise Books Bundle','Stationery',200,50,8000],['White Chalk Box','Stationery',8,20,3500],
    ['Colored Chalk Box','Stationery',5,15,5000],['Whiteboard Markers','Stationery',3,10,15000],['Printer Paper A4 Ream','Stationery',12,20,20000],
    ['Desktop Computer','Electronics',25,5,1200000],['Laptop Computer','Electronics',8,2,2500000],['Printer HP LaserJet','Electronics',4,1,450000],
    ['Projector','Electronics',3,1,800000],['Student Desk','Furniture',300,20,120000],['Student Chair','Furniture',300,20,45000],
    ['Teacher Desk','Furniture',35,5,250000],['Teacher Chair','Furniture',35,5,80000],['Football','Sports',6,3,35000],
    ['Netball','Sports',4,2,25000],['Basketball','Sports',3,2,40000],['First Aid Kit','Medical',5,2,45000],
    ['Art Paint Set','Art',2,5,12000],['Colored Pencils Box','Art',30,10,8000],['Cooking Gas Cylinder','Kitchen',3,2,150000],
    ['Detergent 5L','Cleaning',7,5,18000],['Bleach 5L','Cleaning',4,5,12000],['Broom','Cleaning',12,5,8000],['Mop','Cleaning',6,3,15000],
  ];
  const invData = [];
  for (const [name,cat,qty,reorder,cost] of INV) {
    for (const campus of [mainC,campB,campC]) {
      invData.push({name,category:cat,quantity:Math.max(0,qty+ri(-5,5)),reorderLevel:reorder,unitCost:cost,campusId:campus.id,condition:['Good','Good','Good','Fair','Poor'][ri(0,4)],isAsset:['Electronics','Furniture'].includes(cat)});
    }
  }
  await prisma.inventoryItem.createMany({data:invData});
  console.log('✅ Inventory');

  // === TIMETABLE (Primary 4A) ===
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
      ttData.push({class:'Primary 4',section:'A',campusId:mainC.id,dayOfWeek:day,period:PERIODS[pi].p,startTime:PERIODS[pi].s,endTime:PERIODS[pi].e,subject:DAY_SUBS[day-1][pi],teacher:'Ms. Grace Nakato'});
    }
  }
  await prisma.timetable.createMany({data:ttData, skipDuplicates:true});
  console.log('✅ Timetable');

  // === ANNOUNCEMENTS ===
  await prisma.announcement.createMany({data:[
    {title:'Term 1 End of Term Examinations',body:'End of Term 1 examinations will be held from 14th to 18th April 2025. All students must bring their own stationery. Fees must be fully paid before exams begin.',createdBy:'Dr. Sarah Namukasa'},
    {title:'Sports Day 2025',body:'Annual Sports Day is on Saturday 5th April 2025 at Main Campus. Parents warmly invited. Gates open at 9:00 AM.',createdBy:'Dr. Sarah Namukasa'},
    {title:'Term 2 Opening Date',body:'Term 2 2025 commences Monday 2nd June 2025. Report by 8:00 AM.',createdBy:'Dr. Sarah Namukasa'},
    {title:'Fee Payment Reminder',body:'Parents with outstanding balances are reminded to clear arrears before 18th April 2025. Late payment attracts UGX 50,000 administrative fee.',createdBy:'Robert Ssemwogerere'},
    {title:'Parent-Teacher Conference',body:'PTC for Term 1 is Saturday 12th April 2025, 9:00 AM–2:00 PM. Attendance strongly encouraged.',createdBy:'Dr. Sarah Namukasa'},
  ]});

  // === NOTIFICATIONS ===
  const users = await prisma.user.findMany();
  const notifMap = {
    IT_MANAGER:[{type:'SYSTEM',title:'System Health OK',message:'All systems operational. DB backup completed at 2:00 AM.'},{type:'ALERT',title:'Low Stock Alert',message:'8 inventory items are below reorder level across 3 campuses.'}],
    DIRECTOR:[{type:'APPROVAL',title:'Leave Request Pending',message:'Ms. Namutebi requested 3 days annual leave. Awaiting approval.'},{type:'REPORT',title:'Monthly Report Ready',message:'March 2025 performance report is ready for review.'}],
    BURSAR:[{type:'FEE',title:'Payment Received',message:'UGX 1,200,000 received from Mr. Ssali for Nakato Ssali – Primary 5A.'},{type:'ALERT',title:'Arrears Alert',message:'30 students have outstanding balances exceeding 60 days.'}],
    TEACHER:[{type:'ALERT',title:'Marks Deadline',message:'End of Term marks submission deadline: 15th April 2025.'},{type:'ATTENDANCE',title:'Chronic Absentee',message:'Okello Wasswa has missed 12 days this term (below 75%).'}],
    PARENT:[{type:'FEE',title:'Fees Cleared',message:'Fees for Brian Mugisha (P4A) fully paid for Term 1 2025. Thank you!'},{type:'REPORT',title:'Report Card Available',message:"Brian Mugisha's Term 1 2025 report card is ready for download."}],
    STUDENT:[{type:'ALERT',title:'Exam Timetable',message:'End of Term examinations start 14th April. Check your timetable.'}],
  };
  const notifData = [];
  for (const u of users) {
    for (const n of (notifMap[u.role]||[])) notifData.push({userId:u.id,...n});
  }
  await prisma.notification.createMany({data:notifData});
  console.log('✅ Announcements & notifications');

  const [sCount, stCount, pCount, aCount] = await Promise.all([
    prisma.student.count(), prisma.staff.count(), prisma.payment.count(), prisma.attendance.count()
  ]);
  console.log(`\n🎉 Seed complete!`);
  console.log(`  Students: ${sCount} | Staff: ${stCount} | Payments: ${pCount} | Attendance: ${aCount}`);
}

main().catch(e=>{console.error(e);process.exit(1);}).finally(()=>prisma.$disconnect());
