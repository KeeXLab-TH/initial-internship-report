import React, { useState } from 'react';
import {
  Lock,
  Mail,
  ArrowRight,
  UserPlus,
  LogIn,
  ShieldCheck,
  Cpu,
  User,
  GraduationCap,
  IdCard,
  CheckCircle2,
} from 'lucide-react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { doc, setDoc, getDocs, collection, limit, query, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';

function mapFirebaseAuthError(code) {
  switch (code) {
    case 'auth/invalid-email':
      return 'รูปแบบอีเมลไม่ถูกต้อง';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
    case 'auth/email-already-in-use':
      return 'อีเมลนี้ถูกใช้งานสมัครสมาชิกแล้ว';
    case 'auth/weak-password':
      return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
    case 'auth/too-many-requests':
      return 'พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่';
    case 'permission-denied':
      return 'Firestore ปฏิเสธสิทธิ์การเข้าถึง (กรุณาตั้งค่า Firestore Rules ตามคู่มือ)';
    case 'unavailable':
      return 'ไม่สามารถเชื่อมต่อ Firestore ได้ (ตรวจสอบว่าสร้าง Firestore Database แล้วหรือยัง)';
    default:
      return `เกิดข้อผิดพลาด (${code || 'unknown'}) กรุณาลองใหม่อีกครั้ง`;
  }
}

function withTimeout(promise, ms = 12000) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject({ code: 'unavailable', message: 'Request timed out' }), ms)
    ),
  ]);
}

export default function LoginPage({ wasmReady }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [university, setUniversity] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!email.trim() || !password) {
      setError('กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน');
      return;
    }
    setLoading(true);
    try {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError(mapFirebaseAuthError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!fullName.trim() || !studentId.trim() || !university.trim() || !email.trim() || !password) {
      setError('กรุณากรอกข้อมูลการสมัครสมาชิกให้ครบทุกช่อง');
      return;
    }
    if (password.length < 6) {
      setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (password !== confirmPassword) {
      setError('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    setLoading(true);
    try {
      const cred = await withTimeout(
        createUserWithEmailAndPassword(auth, email.trim(), password)
      );

      let isFirstUser = false;
      try {
        const existingSnap = await withTimeout(
          getDocs(query(collection(db, 'users'), limit(1)))
        );
        isFirstUser = existingSnap.empty;
      } catch {
        // If collection read is restricted before user doc exists, fallback false
        isFirstUser = false;
      }

      await withTimeout(
        setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          email: email.trim().toLowerCase(),
          fullName: fullName.trim(),
          studentId: studentId.trim(),
          university: university.trim(),
          role: isFirstUser ? 'admin' : 'intern',
          status: isFirstUser ? 'approved' : 'pending',
          createdAt: serverTimestamp(),
        })
      );

      if (!isFirstUser) {
        setSuccessMsg('สมัครสมาชิกเรียบร้อยแล้ว กรุณารอ Admin อนุมัติบัญชีของคุณ');
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left Branded Visual Panel */}
      <div className="login-visual">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'relative', zIndex: 1 }}>
          <img
            src="/Logo.png"
            alt="Initial Automation LAB"
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              background: '#fff',
              padding: 5,
              objectFit: 'contain',
              boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            }}
          />
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>Initial Internship Report</div>
            <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.78)' }}>
              ระบบบันทึกการฝึกงานออนไลน์ • Mobile / iPad / PC
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1, margin: '40px 0' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 999,
              background: 'rgba(247, 144, 30, 0.2)',
              border: '1px solid rgba(247, 144, 30, 0.45)',
              color: '#ffbe6b',
              fontSize: '0.8rem',
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            <Cpu size={15} />
            React + Rust/WASM + Firebase Cloud
          </div>
          <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.45rem)', fontWeight: 800, margin: '0 0 14px', lineHeight: 1.25 }}>
            จัดการบันทึกฝึกงาน
            <br />
            ปลอดภัยบนคลาวด์
          </h1>
          <p style={{ fontSize: '0.98rem', color: 'rgba(255,255,255,0.82)', maxWidth: 460, margin: 0 }}>
            สมัครสมาชิกและรอการอนุมัติจากผู้ดูแลระบบ (Admin) เพื่อเริ่มตั้งค่าบริษัท รอบฝึกงาน และบันทึกเวลาทำงานประจำวัน
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 14,
            position: 'relative',
            zIndex: 1,
            fontSize: '0.82rem',
            color: 'rgba(255,255,255,0.82)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={16} color="#ffaa47" />
            ยืนยันตัวตนและอนุมัติสิทธิ์โดย Admin
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={16} color="#3aa3ff" />
            ซิงค์ข้อมูลผ่าน Firebase Firestore
          </span>
        </div>
      </div>

      {/* Right Login / Register Card */}
      <div className="login-form-wrap">
        <div className="login-card">
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <img
              src="/Logo.png"
              alt="Logo"
              style={{ width: 60, height: 60, objectFit: 'contain', marginBottom: 8 }}
            />
            <h2 style={{ margin: '0 0 4px', fontSize: '1.35rem', fontWeight: 800, color: 'var(--navy-800)' }}>
              {mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิกนักศึกษาฝึกงาน'}
            </h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Initial Internship Report • {wasmReady ? 'WASM Engine พร้อมใช้งาน' : 'กำลังเตรียมระบบ...'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              padding: 5,
              borderRadius: 12,
              background: 'var(--bg-subtle)',
              marginBottom: 18,
            }}
          >
            <button
              type="button"
              className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => {
                setMode('login');
                setError('');
                setSuccessMsg('');
              }}
            >
              <LogIn size={15} /> เข้าสู่ระบบ
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'register' ? 'btn-accent' : 'btn-ghost'}`}
              onClick={() => {
                setMode('register');
                setError('');
                setSuccessMsg('');
              }}
            >
              <UserPlus size={15} /> สมัครสมาชิก
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-field">
                <label className="form-label">อีเมล</label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={17}
                    style={{
                      position: 'absolute',
                      left: 13,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                  <input
                    type="email"
                    className="input"
                    style={{ paddingLeft: 40 }}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@university.ac.th"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">รหัสผ่าน</label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={17}
                    style={{
                      position: 'absolute',
                      left: 13,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                  <input
                    type="password"
                    className="input"
                    style={{ paddingLeft: 40 }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="กรอกรหัสผ่าน"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                จดจำการเข้าสู่ระบบไว้ในอุปกรณ์นี้
              </label>

              {error && (
                <div
                  style={{
                    background: 'var(--danger-bg)',
                    color: 'var(--danger)',
                    padding: '9px 12px',
                    borderRadius: 10,
                    fontSize: '0.84rem',
                    fontWeight: 600,
                  }}
                >
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
                {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
                <ArrowRight size={17} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-field">
                <label className="form-label">ชื่อ-นามสกุล *</label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    className="input"
                    style={{ paddingLeft: 38 }}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="เช่น ธนภูมิ วัฒนากูล"
                  />
                </div>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">รหัสนักศึกษา *</label>
                  <div style={{ position: 'relative' }}>
                    <IdCard size={16} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      className="input"
                      style={{ paddingLeft: 38 }}
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="66010xxx"
                    />
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">มหาวิทยาลัย *</label>
                  <div style={{ position: 'relative' }}>
                    <GraduationCap size={16} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      className="input"
                      style={{ paddingLeft: 38 }}
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="ชื่อสถาบัน"
                    />
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">อีเมล *</label>
                <input
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.ac.th"
                  autoComplete="email"
                />
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">รหัสผ่าน (6+ ตัว) *</label>
                  <input
                    type="password"
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    autoComplete="new-password"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">ยืนยันรหัสผ่าน *</label>
                  <input
                    type="password"
                    className="input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <div
                style={{
                  background: 'var(--blue-50)',
                  color: 'var(--navy-800)',
                  padding: '8px 12px',
                  borderRadius: 10,
                  fontSize: '0.8rem',
                }}
              >
                หมายเหตุ: หลังสมัครสมาชิก บัญชีของคุณจะอยู่ในสถานะ <strong>รออนุมัติจาก Admin</strong> ก่อนเข้าใช้งานระบบ
              </div>

              {error && (
                <div
                  style={{
                    background: 'var(--danger-bg)',
                    color: 'var(--danger)',
                    padding: '9px 12px',
                    borderRadius: 10,
                    fontSize: '0.84rem',
                    fontWeight: 600,
                  }}
                >
                  {error}
                </div>
              )}

              {successMsg && (
                <div
                  style={{
                    background: 'var(--success-bg)',
                    color: '#047857',
                    padding: '9px 12px',
                    borderRadius: 10,
                    fontSize: '0.84rem',
                    fontWeight: 600,
                  }}
                >
                  {successMsg}
                </div>
              )}

              <button type="submit" className="btn btn-accent" disabled={loading} style={{ width: '100%' }}>
                <UserPlus size={17} />
                {loading ? 'กำลังสมัครสมาชิก...' : 'ยืนยันสมัครสมาชิก'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
