import React from 'react';
import { Hourglass, XCircle, RefreshCw, LogOut } from 'lucide-react';

export default function PendingApprovalPage({ profile, onRefresh, onLogout }) {
  const isRejected = profile?.status === 'rejected';

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg-app)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: 480,
          width: '100%',
          textAlign: 'center',
          padding: 34,
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        <img
          src="/Logo.png"
          alt="Initial Automation LAB"
          style={{ width: 68, height: 68, objectFit: 'contain', marginBottom: 14 }}
        />

        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: '50%',
            margin: '0 auto 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: isRejected ? 'var(--danger-bg)' : 'var(--orange-100)',
            color: isRejected ? 'var(--danger)' : 'var(--orange-600)',
          }}
        >
          {isRejected ? <XCircle size={32} /> : <Hourglass size={30} />}
        </div>

        <h2 style={{ margin: '0 0 8px', fontSize: '1.35rem', fontWeight: 800, color: 'var(--navy-800)' }}>
          {isRejected ? 'บัญชีของคุณไม่ได้รับการอนุมัติ' : 'กำลังรอการอนุมัติจากผู้ดูแลระบบ (Admin)'}
        </h2>

        <p style={{ margin: '0 0 18px', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
          {isRejected
            ? 'กรุณาติดต่อผู้ดูแลระบบหรืออาจารย์ผู้รับผิดชอบเพื่อตรวจสอบข้อมูลการสมัครสมาชิกของคุณ'
            : 'สมัครสมาชิกเรียบร้อยแล้ว กรุณารอ Admin ตรวจสอบและกดอนุมัติบัญชีของคุณ เมื่ออนุมัติแล้วสามารถกดตรวจสอบสถานะด้านล่างได้ทันที'}
        </p>

        <div
          style={{
            background: 'var(--bg-app)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '12px 16px',
            textAlign: 'left',
            fontSize: '0.86rem',
            marginBottom: 22,
          }}
        >
          <div>
            <strong>ชื่อ-นามสกุล:</strong> {profile?.fullName || '-'}
          </div>
          <div>
            <strong>รหัสนักศึกษา:</strong> {profile?.studentId || '-'}
          </div>
          <div>
            <strong>อีเมล:</strong> {profile?.email || '-'}
          </div>
          <div>
            <strong>สถานะปัจจุบัน:</strong>{' '}
            <span className={`badge ${isRejected ? 'badge-amber' : 'badge-orange'}`}>
              {isRejected ? 'ไม่อนุมัติ (Rejected)' : 'รออนุมัติ (Pending)'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={onRefresh}>
            <RefreshCw size={16} />
            ตรวจสอบสถานะอีกครั้ง
          </button>
          <button className="btn btn-secondary" onClick={onLogout}>
            <LogOut size={16} />
            ออกจากระบบ
          </button>
        </div>
      </div>
    </div>
  );
}
