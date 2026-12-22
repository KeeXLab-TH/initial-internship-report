import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Users,
  Hourglass,
  CheckCircle2,
  XCircle,
  UserCog,
  Search,
} from 'lucide-react';
import { collection, onSnapshot, doc, updateDoc, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';

export default function AdminPage({ currentUid }) {
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected' | 'all'
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setUsers(list);
      },
      (err) => {
        console.error('Admin users listener error:', err);
      }
    );
    return () => unsub();
  }, []);

  const handleSetStatus = async (uid, status) => {
    setBusyId(uid);
    try {
      await updateDoc(doc(db, 'users', uid), { status });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleRole = async (uid, currentRole) => {
    if (uid === currentUid) return;
    setBusyId(uid);
    try {
      await updateDoc(doc(db, 'users', uid), {
        role: currentRole === 'admin' ? 'intern' : 'admin',
      });
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = users.filter((u) => u.status === 'pending').length;
  const approvedCount = users.filter((u) => u.status === 'approved').length;
  const rejectedCount = users.filter((u) => u.status === 'rejected').length;

  const filtered = users.filter((u) => {
    const matchStatus = filter === 'all' || u.status === filter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.studentId || '').toLowerCase().includes(q) ||
      (u.university || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Admin KPI Summary */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="kpi-card orange">
          <div className="kpi-label">
            รอ Admin อนุมัติ
            <Hourglass size={18} color="var(--orange-500)" />
          </div>
          <div className="kpi-value">{pendingCount} คน</div>
          <div className="kpi-sub">ผู้สมัครใหม่ที่รอตรวจสอบ</div>
        </div>

        <div className="kpi-card green">
          <div className="kpi-label">
            อนุมัติแล้ว
            <CheckCircle2 size={18} color="var(--success)" />
          </div>
          <div className="kpi-value">{approvedCount} คน</div>
          <div className="kpi-sub">สามารถเข้าใช้งานระบบได้</div>
        </div>

        <div className="kpi-card navy">
          <div className="kpi-label">
            สมาชิกทั้งหมด
            <Users size={18} color="var(--navy-800)" />
          </div>
          <div className="kpi-value">{users.length} คน</div>
          <div className="kpi-sub">ไม่อนุมัติ {rejectedCount} คน</div>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <ShieldCheck size={20} color="var(--blue-500)" />
            จัดการสมาชิกและอนุมัติผู้ใช้งาน (Admin Panel)
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[
              { id: 'pending', label: `รออนุมัติ (${pendingCount})` },
              { id: 'approved', label: `อนุมัติแล้ว (${approvedCount})` },
              { id: 'rejected', label: `ไม่อนุมัติ (${rejectedCount})` },
              { id: 'all', label: `ทั้งหมด (${users.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`btn btn-sm ${filter === tab.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ position: 'relative', marginBottom: 16 }}>
          <Search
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
            className="input"
            style={{ paddingLeft: 40 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อ, รหัสนักศึกษา, อีเมล, หรือมหาวิทยาลัย..."
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
              ไม่มีรายการผู้ใช้งานในหมวดหมู่นี้
            </div>
          ) : (
            filtered.map((u) => {
              const isSelf = u.id === currentUid;
              return (
                <div
                  key={u.id}
                  className="log-item"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 14,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 240 }}>
                    <div className="user-avatar" style={{ width: 42, height: 42 }}>
                      {(u.fullName || u.email || 'U').slice(0, 1)}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.98rem', color: 'var(--navy-800)' }}>
                          {u.fullName || 'ไม่ระบุชื่อ'}
                        </strong>
                        <span className={`badge ${u.role === 'admin' ? 'badge-blue' : 'badge-orange'}`}>
                          {u.role === 'admin' ? 'Admin' : 'นักศึกษาฝึกงาน'}
                        </span>
                        {u.status === 'approved' && <span className="badge badge-green">อนุมัติแล้ว</span>}
                        {u.status === 'pending' && <span className="badge badge-amber">รออนุมัติ</span>}
                        {u.status === 'rejected' && (
                          <span className="badge" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
                            ไม่อนุมัติ
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                        {u.email} • รหัส {u.studentId || '-'} • {u.university || '-'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {u.status !== 'approved' && (
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={busyId === u.id}
                        onClick={() => handleSetStatus(u.id, 'approved')}
                      >
                        <CheckCircle2 size={15} /> อนุมัติ
                      </button>
                    )}
                    {u.status !== 'rejected' && !isSelf && (
                      <button
                        className="btn btn-danger-ghost btn-sm"
                        disabled={busyId === u.id}
                        onClick={() => handleSetStatus(u.id, 'rejected')}
                      >
                        <XCircle size={15} /> ไม่อนุมัติ
                      </button>
                    )}
                    {!isSelf && u.status === 'approved' && (
                      <button
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === u.id}
                        onClick={() => handleToggleRole(u.id, u.role)}
                      >
                        <UserCog size={15} />
                        {u.role === 'admin' ? 'ลดเป็น Intern' : 'ตั้งเป็น Admin'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
