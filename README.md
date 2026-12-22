# Initial Internship Report

ระบบบันทึกการฝึกงานออนไลน์ (**Mobile / iPad / PC**) พัฒนาด้วย **HTML + React + CSS + Rust (WebAssembly) + Firebase**

## ความสามารถหลัก
- **Authentication & Admin Approval**: สมัครสมาชิกและเข้าสู่ระบบด้วย Firebase Auth (สมาชิกคนแรกเป็น Admin ทันที) พร้อมหน้า Admin สำหรับอนุมัติผู้ใช้งาน
- **Company & Term Management**: สร้างบริษัท/สถานประกอบการ, อัปโหลดโลโก้บริษัท, กำหนดรอบ/เทอม และช่วงวันที่ฝึกงาน
- **Calendar & Retroactive Logging**: ปฏิทินรายเดือน (จ.–ส.) แจ้งเตือนวันทำงานที่ยังไม่ได้ลงย้อนหลัง พร้อมรองรับวันหยุดราชการไทย, ลาป่วย, ลากิจ และดึงบันทึกเก่ามาใช้ซ้ำได้
- **Rust + WebAssembly Engine**: คำนวณชั่วโมงทำงานสุทธิ, สถิติความคืบหน้า และส่งออกรายงาน CSV / Markdown ด้วย Rust/WASM (`src/wasm/`)
- **Shareable Reports & QR Code**: ดูรายงานรายวัน/รายสัปดาห์/รายเดือน พร้อมเปิดแชร์ลิงก์สาธารณะเฉพาะแต่ละ Report และสร้าง QR Code ให้ผู้อื่นสแกนดูได้โดยไม่ต้องล็อกอิน

## การ Deploy บน Vercel
1. Push โค้ดขึ้น GitHub (โฟลเดอร์ `src/wasm/` ถูกคอมมิตไว้แล้ว ทำให้ Vercel Build ด้วย `npm run build` ได้ทันทีโดยไม่ต้องติดตั้ง Rust)
2. นำเข้าโปรเจกต์ใน Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`)
3. เพิ่มโดเมนของ Vercel (เช่น `your-app.vercel.app`) ใน **Firebase Console → Authentication → Settings → Authorized domains**
4. นำกฎจาก `firestore.rules` ไป Publish ใน **Firebase Console → Firestore Database → Rules**
