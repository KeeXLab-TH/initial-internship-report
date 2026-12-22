import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Building2, Calendar, Clock, Printer, Lock, Globe, CalendarOff } from 'lucide-react';
import { db } from '../firebase';
import { getEntryTypeMeta } from '../data/mockData';
import { calcDurationMinutes } from '../utils/wasmBridge';
import { formatThaiDate, formatMinutesToHoursText } from '../utils/dateUtils';

export default function SharedReportView({ reportId }) {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    async function loadReport() {
      setLoading(true);
      setErrorMsg('');
      try {
        const snap = await getDoc(doc(db, 'shared_reports', reportId));
        if (!active) return;
        if (!snap.exists()) {
          setErrorMsg('ไม่พบรายงานนี้ หรือลิงก์อาจถูกลบไปแล้ว');
        } else {
          const data = snap.data();
          if (!data.isPublic) {
            setErrorMsg('เจ้าของรายงานได้ปิดการแชร์สาธารณะชั่วคราว');
          } else {
            setReport({ id: snap.id, ...data });
          }
        }
      } catch (err) {
        if (!active) return;
        console.error('Load shared report error:', err);
        setErrorMsg('ไม่สามารถโหลดรายงานได้ (โปรดตรวจสอบสิทธิ์การเข้าถึง)');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadReport();
    return () => {
      active = false;
    };
  }, [reportId]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, background: 'var(--bg-app)' }}>
        <img src="/Logo.png" alt="Logo" style={{ width: 64, height: 64, objectFit: 'contain' }} />
        <div style={{ fontWeight: 700, color: 'var(--navy-800)' }}>กำลังโหลดรายงานการฝึกงาน...</div>
      </div>
    );
  }

  if (errorMsg || !report) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: 'var(--bg-app)' }}>
        <div className="card" style={{ maxWidth: 460, width: '100%', textAlign: 'center', padding: 34 }}>
          <img src="/Logo.png" alt="Logo" style={{ width: 64, height: 64, objectFit: 'contain', marginBottom: 12 }} />
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--orange-100)', color: 'var(--orange-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <Lock size={28} />
          </div>
          <h2 style={{ margin: '0 0 8px', color: 'var(--navy-800)' }}>ไม่สามารถเข้าถึงรายงานได้</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>{errorMsg}</p>
          <a href="/" className="btn btn-primary">กลับสู่หน้าหลัก</a>
        </div>
      </div>
    );
  }

  const comp = report.companySnapshot || {};
  const logs = report.logsSnapshot || [];
  const stats = report.statsSnapshot || {};

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app)', padding: '24px 16px 48px' }}>
      <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/Logo.png" alt="Initial Internship Report" style={{ width: 38, height: 38, borderRadius: 10, background: '#fff', padding: 3, border: '1px solid var(--border)' }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--navy-800)' }}>Initial Internship Report</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Globe size={12} /> รายงานแชร์สาธารณะ (อ่านอย่างเดียว)
              </div>
            </div>
          </div>

          <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
            <Printer size={15} /> พิมพ์ / บันทึก PDF
          </button>
        </div>

        {/* Report Header Card */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, paddingBottom: 18, borderBottom: '2px solid var(--border)', marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div className="company-logo-frame" style={{ width: 68, height: 68 }}>
                {comp.logoUrl ? (
                  <img src={comp.logoUrl} alt={comp.name} />
                ) : (
                  <Building2 size={28} color="var(--blue-500)" />
                )}
              </div>
              <div>
                <span className="badge badge-orange" style={{ marginBottom: 5 }}>{report.modeLabel}</span>
                <h1 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-800)' }}>
                  {report.periodTitle}
                </h1>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                  {comp.name} • {comp.round}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <div><strong>นักศึกษาฝึกงาน:</strong> {comp.internProfile?.fullName || '-'} ({comp.internProfile?.studentId || '-'})</div>
              <div><strong>แผนก:</strong> {comp.department?.name || '-'}</div>
              <div><strong>ผู้ควบคุม:</strong> {comp.supervisor?.name || '-'}</div>
            </div>
          </div>

          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 20 }}>
            <div className="kpi-card">
              <div className="kpi-label">ชั่วโมงรวมในช่วงนี้</div>
              <div className="kpi-value">{stats.totalHours || 0} ชม.</div>
            </div>
            <div className="kpi-card orange">
              <div className="kpi-label">จำนวนรายการงาน</div>
              <div className="kpi-value">{logs.length} รายการ</div>
            </div>
            <div className="kpi-card navy">
              <div className="kpi-label">เฉลี่ยต่อวันทำงาน</div>
              <div className="kpi-value">{stats.avgHoursPerDay || 0} ชม.</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {logs.length === 0 ? (
              <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-muted)' }}>
                ไม่มีบันทึกการทำงานในช่วงเวลานี้
              </div>
            ) : (
              logs.map((log, idx) => {
                const isWork = (log.entryType || 'work') === 'work';
                const mins = isWork
                  ? calcDurationMinutes(log.startTime, log.endTime, log.breakMinutes ?? 60)
                  : 0;
                const typeMeta = getEntryTypeMeta(log.entryType || 'work');
                return (
                  <div key={log.id || idx} className="log-item">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                      <span className="badge badge-blue">
                        #{idx + 1} • <Calendar size={12} /> {formatThaiDate(log.date)}
                      </span>
                      {isWork ? (
                        <span className="badge badge-orange">
                          <Clock size={12} /> {log.startTime} – {log.endTime} ({formatMinutesToHoursText(mins)})
                        </span>
                      ) : (
                        <span className="badge" style={{ background: '#f3e8ff', color: '#6b21a8' }}>
                          <CalendarOff size={12} /> {typeMeta.label}
                        </span>
                      )}
                      <span className="badge" style={{ background: 'var(--bg-subtle)', color: 'var(--navy-800)' }}>
                        {log.category}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--navy-800)' }}>{log.title}</div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4, whiteSpace: 'pre-line' }}>
                      {log.details}
                    </div>
                    {log.learnings && (
                      <div style={{ marginTop: 8, padding: '7px 12px', borderRadius: 8, background: 'var(--blue-50)', fontSize: '0.83rem' }}>
                        <strong>สิ่งที่ได้เรียนรู้:</strong> {log.learnings}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
