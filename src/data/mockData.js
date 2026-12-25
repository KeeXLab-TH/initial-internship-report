export const ROUND_OPTIONS = [
  { value: 'รอบที่ 1 (ภาคต้น / เทอม 1)', label: 'รอบที่ 1 (ภาคต้น / เทอม 1)' },
  { value: 'รอบที่ 2 (ภาคปลาย / เทอม 2)', label: 'รอบที่ 2 (ภาคปลาย / เทอม 2)' },
  { value: 'ภาคฤดูร้อน (Summer)', label: 'ภาคฤดูร้อน (Summer)' },
  { value: 'สหกิจศึกษา (Co-op 16 สัปดาห์)', label: 'สหกิจศึกษา (Co-op 16 สัปดาห์)' },
];

export const WORK_CATEGORIES = [
  'พัฒนาระบบ / Coding',
  'ออกแบบ 3D / CAD (3D Design)',
  'งานเมคคาทรอนิกส์ / ระบบอัตโนมัติ (Mechatronics)',
  'ประกอบ / เดินสายตู้คอนโทรล / PLC',
  'ออกแบบ UX/UI',
  'ทดสอบระบบ (QA)',
  'ส่งงาน / ปฏิบัติงานหน้างาน (On-site)',
  'ติดตั้ง / ทดสอบหน้างาน (Site Work)',
  'ประชุม / วางแผนงาน',
  'จัดทำเอกสาร / รายงาน',
  'บำรุงรักษา / Support',
];

export const LOG_ENTRY_TYPES = [
  { value: 'work', label: 'ปฏิบัติงานปกติ', defaultTitle: '' },
  { value: 'holiday', label: 'วันหยุดราชการ / นักขัตฤกษ์', defaultTitle: 'วันหยุดราชการ' },
  { value: 'company_holiday', label: 'วันหยุดบริษัท', defaultTitle: 'วันหยุดประจำบริษัท' },
  { value: 'sick_leave', label: 'ลาป่วย', defaultTitle: 'ลาป่วย' },
  { value: 'personal_leave', label: 'ลากิจ', defaultTitle: 'ลากิจ' },
];

export function getEntryTypeMeta(entryType = 'work') {
  return LOG_ENTRY_TYPES.find((t) => t.value === entryType) || LOG_ENTRY_TYPES[0];
}

export const DEFAULT_COMPANIES = [
  {
    id: 'comp-initial-lab',
    name: 'Initial Automation LAB Co., Ltd.',
    industry: 'Robotics, IoT & Software Automation',
    address: '99 อาคารนวัตกรรมดิจิทัล ถ.พหลโยธิน กรุงเทพฯ 10900',
    round: 'รอบที่ 1 (ภาคต้น / เทอม 1)',
    startDate: '2026-11-02',
    endDate: '2027-02-26',
    targetHours: 480,
    internProfile: {
      fullName: 'ธนภูมิ วัฒนากูล',
      nickname: 'ภูมิ',
      studentId: '66010482',
      university: 'มหาวิทยาลัยเทคโนโลยีพระจอมเกล้า',
      faculty: 'คณะวิศวกรรมศาสตร์',
      major: 'วิศวกรรมคอมพิวเตอร์และระบบอัตโนมัติ',
      phone: '089-456-7890',
      email: 'thanapoom.intern@example.ac.th',
      skills: 'React, Rust, WebAssembly, TypeScript, Embedded C, UI Design',
    },
    department: {
      name: 'แผนก Automation & Web Platform',
      division: 'ฝ่ายวิศวกรรมซอฟต์แวร์และระบบอัตโนมัติ',
      location: 'ชั้น 5 โซน B อาคาร R&D Center',
      responsibilities:
        'พัฒนาเว็บแอปพลิเคชันควบคุมระบบอัตโนมัติ ออกแบบแดชบอร์ดมอนิเตอร์แบบเรียลไทม์ และเชื่อมต่อโมดูลประมวลผลประสิทธิภาพสูงด้วย Rust/WASM',
    },
    supervisor: {
      name: 'คุณวิชญ์พล อัครเดชา',
      position: 'Lead Automation Engineer',
      department: 'แผนก Automation & Web Platform',
      email: 'wichpol@initial-lab.co.th',
      phone: '081-234-5678',
      officeHours: 'จันทร์ - ศุกร์ 09:00 - 17:30 น.',
      notes: 'ส่งสรุปงานรายสัปดาห์ทุกวันศุกร์เวลา 16:30 น.',
    },
  },
];

export const DEFAULT_LOGS = [
  {
    id: 'log-1',
    companyId: 'comp-initial-lab',
    date: '2026-12-16',
    startTime: '09:00',
    endTime: '17:30',
    breakMinutes: 60,
    title: 'ปฐมนิเทศและติดตั้งสภาพแวดล้อมพัฒนา React + Rust/WASM',
    details:
      'รับฟังภาพรวมโครงสร้างระบบของบริษัท ตั้งค่า Git Repository, Node.js, Rust Toolchain และทดสอบ Compile โมดูล WebAssembly เบื้องต้น',
    learnings: 'เข้าใจการสื่อสารระหว่าง JavaScript กับ Rust ผ่าน wasm-bindgen',
    category: 'พัฒนาระบบ / Coding',
    status: 'approved',
  },
  {
    id: 'log-2',
    companyId: 'comp-initial-lab',
    date: '2026-12-17',
    startTime: '09:00',
    endTime: '18:00',
    breakMinutes: 60,
    title: 'ออกแบบ UX/UI หน้า Dashboard และระบบบันทึกเวลาฝึกงาน',
    details:
      'สร้าง Wireframe และกำหนดโทนสีตามอัตลักษณ์ของ Initial Automation LAB พร้อมออกแบบ Layout ให้รองรับทั้งมือถือ iPad และ PC',
    learnings: 'เรียนรู้การจัดลำดับความสำคัญของข้อมูลบนหน้าจอขนาดเล็กและแท็บเล็ต',
    category: 'ออกแบบ UX/UI',
    status: 'approved',
  },
  {
    id: 'log-3',
    companyId: 'comp-initial-lab',
    date: '2026-12-18',
    startTime: '09:00',
    endTime: '17:30',
    breakMinutes: 60,
    title: 'พัฒนาฟังก์ชันคำนวณสถิติและส่งออกรายงาน CSV ใน Rust',
    details:
      'เขียนฟังก์ชัน compute_internship_stats และ export_logs_csv ด้วยภาษา Rust เพื่อคำนวณชั่วโมงทำงานสะสมและความคืบหน้าแบบเรียลไทม์',
    learnings: 'การจัดการ UTF-8 BOM ใน Rust เพื่อให้เปิดไฟล์ CSV ภาษาไทยใน Excel ได้ถูกต้อง',
    category: 'พัฒนาระบบ / Coding',
    status: 'approved',
  },
  {
    id: 'log-4',
    companyId: 'comp-initial-lab',
    date: '2026-12-21',
    startTime: '09:00',
    endTime: '17:00',
    breakMinutes: 60,
    title: 'ประชุม Sprint Review ร่วมกับผู้ควบคุมการฝึกงาน',
    details:
      'นำเสนอความคืบหน้าหน้าบันทึกการทำงานและหน้าประวัติแผนก รับข้อเสนอแนะเรื่องการเพิ่มฟิลเตอร์ค้นหาตามวันที่',
    learnings: 'เทคนิคการสรุปงานเชิงเทคนิคให้กระชับและตรงประเด็น',
    category: 'ประชุม / วางแผนงาน',
    status: 'pending',
  },
];
