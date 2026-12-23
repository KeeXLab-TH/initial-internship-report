import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  FileBarChart2,
  UserCheck,
  Building2,
  ShieldCheck,
  LogOut,
  Cpu,
  Clock,
} from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  setDoc,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { ensureWasmReady, calcInternshipStats, getEngineInfo } from './utils/wasmBridge';
import { getTodayISO, formatThaiDate } from './utils/dateUtils';
import LoginPage from './components/LoginPage';
import PendingApprovalPage from './components/PendingApprovalPage';
import CompanyPage from './components/CompanyPage';
import DashboardPage from './components/DashboardPage';
import CalendarPage from './components/CalendarPage';
import WorkLogsPage from './components/WorkLogsPage';
import ReportPage from './components/ReportPage';
import SharedReportView from './components/SharedReportView';
import ProfilePage from './components/ProfilePage';
import AdminPage from './components/AdminPage';

export default function App() {
  const sharedReportId = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('report');
  }, []);

  if (sharedReportId) {
    return <SharedReportView reportId={sharedReportId} />;
  }

  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const [wasmReady, setWasmReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);

  const [companies, setCompanies] = useState([]);
  const [activeCompanyId, setActiveCompanyId] = useState(null);
  const [logs, setLogs] = useState([]);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [autoOpenLogModal, setAutoOpenLogModal] = useState(false);
  const [nowTime, setNowTime] = useState(() =>
    new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    ensureWasmReady().then(setWasmReady);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTime(new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUserProfile(null);
        setCompanies([]);
        setLogs([]);
        setActiveCompanyId(null);
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Firestore User Profile listener (real-time approval status)
  useEffect(() => {
    if (!firebaseUser) return;
    setAuthLoading(true);
    const unsub = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      async (snap) => {
        if (snap.exists()) {
          setUserProfile({ id: snap.id, ...snap.data() });
          setAuthLoading(false);
        } else {
          // Recover if Auth user exists without Firestore profile (e.g. interrupted registration)
          try {
            const existingSnap = await getDocs(query(collection(db, 'users'), limit(1)));
            const isFirstUser = existingSnap.empty;
            const newProfile = {
              uid: firebaseUser.uid,
              email: (firebaseUser.email || '').toLowerCase(),
              fullName: firebaseUser.email?.split('@')[0] || 'ผู้ใช้งาน',
              studentId: '',
              university: '',
              role: isFirstUser ? 'admin' : 'intern',
              status: isFirstUser ? 'approved' : 'pending',
              createdAt: serverTimestamp(),
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
            setUserProfile({ id: firebaseUser.uid, ...newProfile });
          } catch (err) {
            console.error('Auto-create profile error:', err);
            setUserProfile({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              fullName: firebaseUser.email?.split('@')[0] || 'ผู้ใช้งาน',
              role: 'intern',
              status: 'pending',
            });
          } finally {
            setAuthLoading(false);
          }
        }
      },
      (err) => {
        console.error('User profile listener error:', err);
        setAuthLoading(false);
      }
    );
    return () => unsub();
  }, [firebaseUser]);

  // Firestore Companies & Work Logs listeners (only when approved)
  useEffect(() => {
    if (!firebaseUser || userProfile?.status !== 'approved') return;

    const compQ = query(collection(db, 'companies'), where('ownerUid', '==', firebaseUser.uid));
    const unsubCompanies = onSnapshot(compQ, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setCompanies(list);
      setActiveCompanyId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list[0]?.id || null;
      });
    });

    const logsQ = query(collection(db, 'work_logs'), where('ownerUid', '==', firebaseUser.uid));
    const unsubLogs = onSnapshot(logsQ, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setLogs(list);
    });

    return () => {
      unsubCompanies();
      unsubLogs();
    };
  }, [firebaseUser, userProfile?.status]);

  // Auto-sync any published shared_reports when logs or company info change
  useEffect(() => {
    if (!firebaseUser || userProfile?.status !== 'approved' || companies.length === 0) return;

    const timer = setTimeout(async () => {
      try {
        const snap = await getDocs(
          query(collection(db, 'shared_reports'), where('ownerUid', '==', firebaseUser.uid))
        );
        if (snap.empty) return;

        await Promise.all(
          snap.docs.map(async (repDoc) => {
            const rep = repDoc.data();
            const comp = companies.find((c) => c.id === rep.companyId);
            if (!comp) return;

            const filteredLogs = logs
              .filter(
                (l) =>
                  l.companyId === comp.id &&
                  l.date >= rep.startDate &&
                  l.date <= rep.endDate
              )
              .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

            const periodStats = calcInternshipStats(
              filteredLogs,
              rep.startDate,
              rep.endDate,
              rep.endDate,
              comp.targetHours || 480
            );

            await updateDoc(doc(db, 'shared_reports', repDoc.id), {
              companySnapshot: {
                name: comp.name || '',
                logoUrl: comp.logoUrl || '',
                industry: comp.industry || '',
                round: comp.round || '',
                startDate: comp.startDate || '',
                endDate: comp.endDate || '',
                internProfile: comp.internProfile || {},
                department: comp.department || {},
                supervisor: comp.supervisor || {},
              },
              logsSnapshot: filteredLogs.map((l) => ({
                id: l.id || '',
                date: l.date || '',
                entryType: l.entryType || 'work',
                startTime: l.startTime || '08:30',
                endTime: l.endTime || '17:30',
                breakMinutes: l.breakMinutes ?? 60,
                title: l.title || '',
                details: l.details || '',
                learnings: l.learnings || '',
                category: l.category || '',
              })),
              statsSnapshot: {
                totalHours: periodStats.totalHours || 0,
                totalLogs: filteredLogs.length,
                avgHoursPerDay: periodStats.avgHoursPerDay || 0,
                categoryBreakdown: periodStats.categoryBreakdown || [],
              },
              updatedAt: serverTimestamp(),
            });
          })
        );
      } catch (err) {
        console.warn('Auto-sync shared reports skipped:', err);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [firebaseUser, userProfile?.status, companies, logs, wasmReady]);

  const activeCompany = useMemo(
    () => companies.find((c) => c.id === activeCompanyId) || companies[0] || null,
    [companies, activeCompanyId]
  );

  const companyLogs = useMemo(
    () => (activeCompany ? logs.filter((l) => l.companyId === activeCompany.id) : []),
    [logs, activeCompany]
  );

  const stats = useMemo(() => {
    if (!activeCompany) return {};
    return calcInternshipStats(
      companyLogs,
      activeCompany.startDate,
      activeCompany.endDate,
      getTodayISO(),
      activeCompany.targetHours || 480
    );
  }, [companyLogs, activeCompany, wasmReady]);

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleRefreshProfile = async () => {
    if (!firebaseUser) return;
    const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (snap.exists()) {
      setUserProfile({ id: snap.id, ...snap.data() });
    }
  };

  const handleSaveCompany = async (form, editingId) => {
    if (!firebaseUser) return null;
    if (editingId) {
      await updateDoc(doc(db, 'companies', editingId), {
        ...form,
        updatedAt: serverTimestamp(),
      });
      return editingId;
    }
    const docRef = await addDoc(collection(db, 'companies'), {
      ownerUid: firebaseUser.uid,
      ...form,
      internProfile: {
        fullName: userProfile?.fullName || '',
        nickname: '',
        studentId: userProfile?.studentId || '',
        university: userProfile?.university || '',
        faculty: '',
        major: '',
        phone: '',
        email: userProfile?.email || firebaseUser.email || '',
        skills: '',
      },
      department: {
        name: 'แผนกฝึกงาน',
        division: '',
        location: '',
        responsibilities: '',
      },
      supervisor: {
        name: '',
        position: '',
        department: '',
        email: '',
        phone: '',
        officeHours: 'จันทร์ - ศุกร์ 09:00 - 17:30 น.',
        notes: '',
      },
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  };

  const handleDeleteCompany = async (id) => {
    await deleteDoc(doc(db, 'companies', id));
    const related = logs.filter((l) => l.companyId === id);
    await Promise.all(related.map((l) => deleteDoc(doc(db, 'work_logs', l.id))));
  };

  const handleUpdateProfileSections = async (companyId, sections) => {
    await updateDoc(doc(db, 'companies', companyId), {
      ...sections,
      updatedAt: serverTimestamp(),
    });
  };

  const handleSaveLog = async (form, editingId) => {
    if (!firebaseUser || !activeCompany) return;
    if (editingId) {
      await updateDoc(doc(db, 'work_logs', editingId), {
        ...form,
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await addDoc(collection(db, 'work_logs'), {
      ownerUid: firebaseUser.uid,
      companyId: activeCompany.id,
      ...form,
      createdAt: serverTimestamp(),
    });
  };

  const handleDeleteLog = async (id) => {
    await deleteDoc(doc(db, 'work_logs', id));
  };

  const handleToggleLogStatus = async (id) => {
    const target = logs.find((l) => l.id === id);
    if (!target) return;
    await updateDoc(doc(db, 'work_logs', id), {
      status: target.status === 'approved' ? 'pending' : 'approved',
    });
  };

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          background: 'var(--bg-app)',
        }}
      >
        <img src="/Logo.png" alt="Logo" style={{ width: 64, height: 64, objectFit: 'contain' }} />
        <div style={{ fontWeight: 700, color: 'var(--navy-800)' }}>กำลังเชื่อมต่อระบบ Firebase...</div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginPage wasmReady={wasmReady} />;
  }

  if (userProfile?.status !== 'approved') {
    return (
      <PendingApprovalPage
        profile={userProfile}
        onRefresh={handleRefreshProfile}
        onLogout={handleLogout}
      />
    );
  }

  const isAdmin = userProfile?.role === 'admin';
  const needsCompanySetup = companies.length === 0;

  const navItems = [
    { id: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
    { id: 'calendar', label: 'ปฏิทิน', icon: CalendarDays },
    { id: 'logs', label: 'บันทึกงาน', icon: ClipboardList },
    { id: 'report', label: 'Report', icon: FileBarChart2 },
    { id: 'profile', label: 'ประวัติ / แผนก', icon: UserCheck },
    { id: 'company', label: 'บริษัท / รอบ', icon: Building2 },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin', icon: ShieldCheck }] : []),
  ];

  const pageTitleMap = {
    dashboard: 'ภาพรวมการฝึกงาน',
    calendar: 'ปฏิทินและลงบันทึกฝึกงานย้อนหลัง',
    logs: 'บันทึกการทำงานประจำวัน',
    report: 'สรุปรายงาน (Report) & แชร์ลิงก์ / QR Code',
    profile: 'ประวัติคนฝึก แผนก และผู้ควบคุม',
    company: 'จัดการบริษัทและรอบการฝึกงาน',
    admin: 'ผู้ดูแลระบบ (Admin) — อนุมัติสมาชิก',
  };

  return (
    <div className="app-shell">
      {/* PC & iPad Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src="/Logo.png" alt="Initial Automation LAB" className="sidebar-logo" />
          <div className="sidebar-title-group">
            <div className="sidebar-title">Initial Internship</div>
            <div className="sidebar-subtitle">Report System</div>
          </div>
        </div>

        {activeCompany && (
          <div
            className="active-company-pill"
            onClick={() => setActiveTab('company')}
            title="คลิกเพื่อเปลี่ยนบริษัทหรือรอบฝึกงาน"
            style={{ display: 'flex', alignItems: 'center', gap: 10 }}
          >
            {activeCompany.logoUrl && (
              <img
                src={activeCompany.logoUrl}
                alt={activeCompany.name}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: '#fff',
                  objectFit: 'contain',
                  padding: 3,
                  flexShrink: 0,
                }}
              />
            )}
            <div style={{ minWidth: 0 }}>
              <div className="active-company-label">บริษัทที่กำลังใช้งาน</div>
              <div className="active-company-name">{activeCompany.name}</div>
              <div className="active-company-term">{activeCompany.round}</div>
            </div>
          </div>
        )}

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = (!needsCompanySetup || activeTab === 'admin') && activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
                title={item.label}
              >
                <Icon size={20} />
                <span className="nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="wasm-badge" title={getEngineInfo()}>
            <Cpu size={14} />
            <span className="wasm-badge-text">
              {wasmReady ? 'Rust + WASM Active' : 'Loading WASM...'}
            </span>
          </div>

          <div className="user-mini-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div className="user-avatar">{(userProfile?.fullName || 'U').slice(0, 1)}</div>
              <div className="user-meta" style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {userProfile?.fullName || firebaseUser.email}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.65)' }}>
                  {isAdmin ? 'ผู้ดูแลระบบ (Admin)' : 'นักศึกษาฝึกงาน'}
                </div>
              </div>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              style={{ color: 'rgba(255,255,255,0.8)', padding: 6 }}
              onClick={handleLogout}
              title="ออกจากระบบ"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-mobile-brand">
            <img src="/Logo.png" alt="Logo" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--navy-800)' }}>
                Initial Internship
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {activeCompany?.name || 'ตั้งค่าบริษัท'}
              </div>
            </div>
          </div>

          <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--navy-800)' }} className="desktop-page-title">
            {needsCompanySetup && activeTab !== 'admin'
              ? 'เลือก / สร้างบริษัทและรอบฝึกงาน'
              : pageTitleMap[activeTab]}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge badge-blue">
              <Clock size={13} />
              {formatThaiDate(getTodayISO())} • {nowTime} น.
            </span>
          </div>
        </header>

        <main className="page-content">
          {activeTab === 'admin' && isAdmin ? (
            <AdminPage currentUid={firebaseUser.uid} />
          ) : needsCompanySetup || activeTab === 'company' ? (
            <CompanyPage
              companies={companies}
              activeCompanyId={activeCompanyId}
              onSelectCompany={setActiveCompanyId}
              onSaveCompany={handleSaveCompany}
              onDeleteCompany={handleDeleteCompany}
              isFirstStepPrompt={needsCompanySetup}
              onContinueToApp={() => setActiveTab('dashboard')}
            />
          ) : (
            <>
              {activeTab === 'dashboard' && activeCompany && (
                <DashboardPage
                  company={activeCompany}
                  logs={companyLogs}
                  stats={stats}
                  wasmReady={wasmReady}
                  onNavigate={setActiveTab}
                  onQuickAddLog={() => {
                    setAutoOpenLogModal(true);
                    setActiveTab('logs');
                  }}
                />
              )}
              {activeTab === 'calendar' && activeCompany && (
                <CalendarPage
                  company={activeCompany}
                  logs={companyLogs}
                  onSaveLog={handleSaveLog}
                  onDeleteLog={handleDeleteLog}
                  onToggleStatus={handleToggleLogStatus}
                />
              )}
              {activeTab === 'logs' && activeCompany && (
                <WorkLogsPage
                  logs={companyLogs}
                  onSaveLog={handleSaveLog}
                  onDeleteLog={handleDeleteLog}
                  onToggleStatus={handleToggleLogStatus}
                  autoOpenModal={autoOpenLogModal}
                  onClearAutoOpen={() => setAutoOpenLogModal(false)}
                />
              )}
              {activeTab === 'report' && activeCompany && (
                <ReportPage
                  company={activeCompany}
                  logs={companyLogs}
                  ownerUid={firebaseUser.uid}
                />
              )}
              {activeTab === 'profile' && activeCompany && (
                <ProfilePage
                  company={activeCompany}
                  onUpdateProfileSections={handleUpdateProfileSections}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className={`mobile-bottom-nav ${isAdmin ? 'has-admin' : ''}`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = (!needsCompanySetup || activeTab === 'admin') && activeTab === item.id;
          return (
            <button
              key={item.id}
              className={`mobile-tab ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
