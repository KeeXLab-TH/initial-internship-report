import React, { useState, useMemo, useEffect } from 'react';
import {
  FileBarChart2,
  Share2,
  Copy,
  Check,
  QrCode,
  Download,
  Globe,
  Lock,
  ExternalLink,
  Calendar,
  Clock,
  Building2,
  Trash2,
  Printer,
  CalendarOff,
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { getEntryTypeMeta } from '../data/mockData';
import { calcDurationMinutes, calcInternshipStats } from '../utils/wasmBridge';
import { formatThaiDate, formatMinutesToHoursText, getTodayISO } from '../utils/dateUtils';

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

function getWeekRange(isoDate) {
  const d = new Date(`${isoDate}T00:00:00`);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);
  const sat = new Date(mon);
  sat.setDate(mon.getDate() + 5); // Mon - Sat
  const fmt = (dt) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  return { start: fmt(mon), end: fmt(sat) };
}

function getMonthRange(ym) {
  const [y, m] = ym.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return {
    start: `${y}-${String(m).padStart(2, '0')}-01`,
    end: `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
    label: `${THAI_MONTHS_FULL[m - 1]} ${y + 543}`,
  };
}

export default function ReportPage({ company, logs, ownerUid }) {
  const todayISO = getTodayISO();
  const [mode, setMode] = useState('weekly'); // 'daily' | 'weekly' | 'monthly'
  const [selectedDay, setSelectedDay] = useState(todayISO);
  const [selectedWeekAnchor, setSelectedWeekAnchor] = useState(todayISO);
  const [selectedMonth, setSelectedMonth] = useState(todayISO.slice(0, 7));

  const [sharedReports, setSharedReports] = useState([]);
  const [activeShareDoc, setActiveShareDoc] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [sharingBusy, setSharingBusy] = useState(false);
  const [shareError, setShareError] = useState('');

  // Listen to user's shared reports
  useEffect(() => {
    if (!ownerUid) return;
    const q = query(collection(db, 'shared_reports'), where('ownerUid', '==', ownerUid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
        setSharedReports(list);
      },
      (err) => {
        console.error('Shared reports listener error:', err);
      }
    );
    return () => unsub();
  }, [ownerUid]);

  // Compute period range & label
  const period = useMemo(() => {
    if (mode === 'daily') {
      return {
        key: `daily-${selectedDay}`,
        start: selectedDay,
        end: selectedDay,
        title: `รายงานประจำวัน (${formatThaiDate(selectedDay)})`,
        modeLabel: 'รายวัน',
      };
    }
    if (mode === 'weekly') {
      const { start, end } = getWeekRange(selectedWeekAnchor);
      return {
        key: `weekly-${start}_${end}`,
        start,
        end,
        title: `รายงานประจำสัปดาห์ (${formatThaiDate(start)} – ${formatThaiDate(end)})`,
        modeLabel: 'รายสัปดาห์ (จ.-ส.)',
      };
    }
    const { start, end, label } = getMonthRange(selectedMonth);
    return {
      key: `monthly-${selectedMonth}`,
      start,
      end,
      title: `รายงานประจำเดือน (${label})`,
      modeLabel: 'รายเดือน',
    };
  }, [mode, selectedDay, selectedWeekAnchor, selectedMonth]);

  // Filter logs for the selected period
  const periodLogs = useMemo(() => {
    return logs
      .filter((l) => l.date >= period.start && l.date <= period.end)
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }, [logs, period]);

  const periodStats = useMemo(() => {
    return calcInternshipStats(
      periodLogs,
      period.start,
      period.end,
      period.end,
      company?.targetHours || 480
    );
  }, [periodLogs, period, company]);

  // Deterministic per-report ID so each company + period gets its own unique share URL
  const currentReportId = `${company.id}_${period.key}`;

  // Sync activeShareDoc if already shared in Firestore
  useEffect(() => {
    const existing = sharedReports.find((r) => r.id === currentReportId);
    setActiveShareDoc(existing || null);
  }, [sharedReports, currentReportId]);

  const shareUrl = activeShareDoc
    ? `${window.location.origin}/?report=${activeShareDoc.id}`
    : '';

  // Generate QR code when shareUrl changes
  useEffect(() => {
    if (!shareUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0C2D57',
        light: '#FFFFFF',
      },
    })
      .then(setQrDataUrl)
      .catch((err) => console.error('QR generation error:', err));
  }, [shareUrl]);

  const handlePublishOrUpdateShare = async () => {
    if (!ownerUid || !company) return;
    setSharingBusy(true);
    setShareError('');
    try {
      const payload = {
        shareId: currentReportId,
        ownerUid,
        companyId: company.id,
        isPublic: true,
        mode,
        modeLabel: period.modeLabel,
        periodTitle: period.title,
        startDate: period.start,
        endDate: period.end,
        companySnapshot: {
          name: company.name || '',
          logoUrl: company.logoUrl || '',
          industry: company.industry || '',
          round: company.round || '',
          startDate: company.startDate || '',
          endDate: company.endDate || '',
          internProfile: company.internProfile || {},
          department: company.department || {},
          supervisor: company.supervisor || {},
        },
        logsSnapshot: periodLogs.map((l) => ({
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
          totalLogs: periodLogs.length,
          avgHoursPerDay: periodStats.avgHoursPerDay || 0,
          categoryBreakdown: periodStats.categoryBreakdown || [],
        },
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'shared_reports', currentReportId), payload);
      setActiveShareDoc({ id: currentReportId, ...payload });
    } catch (err) {
      console.error('Publish share error:', err);
      if (err?.code === 'permission-denied') {
        setShareError(
          'ยังไม่มีสิทธิ์เขียนข้อมูลลง shared_reports — กรุณาคัดลอกกฎจากไฟล์ firestore.rules ไปกด Publish ใน Firebase Console → Firestore → Rules ก่อนครับ'
        );
      } else {
        setShareError(`ไม่สามารถเปิดแชร์ลิงก์ได้: ${err?.message || err?.code || 'unknown error'}`);
      }
    } finally {
      setSharingBusy(false);
    }
  };

  const handleTogglePublic = async (reportDoc) => {
    setShareError('');
    try {
      await updateDoc(doc(db, 'shared_reports', reportDoc.id), {
        isPublic: !reportDoc.isPublic,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Toggle public error:', err);
      setShareError(`ไม่สามารถเปลี่ยนสถานะแชร์ได้: ${err?.message || 'error'}`);
    }
  };

  const handleDeleteShare = async (reportId) => {
    setShareError('');
    try {
      await deleteDoc(doc(db, 'shared_reports', reportId));
    } catch (err) {
      console.error('Delete share error:', err);
      setShareError(`ไม่สามารถลบลิงก์แชร์ได้: ${err?.message || 'error'}`);
    }
  };

  const handleCopyLink = async (urlToCopy) => {
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `qrcode-${currentReportId}.png`;
    a.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Report Mode & Period Selector */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <span className="card-title-icon">
              <FileBarChart2 size={18} />
            </span>
            สรุปรายงานผลการฝึกงาน (รายวัน / รายสัปดาห์ / รายเดือน)
          </h2>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[
              { id: 'daily', label: 'รายวัน' },
              { id: 'weekly', label: 'รายสัปดาห์' },
              { id: 'monthly', label: 'รายเดือน' },
            ].map((t) => (
              <button
                key={t.id}
                className={`btn btn-sm ${mode === t.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setMode(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="two-col-grid" style={{ alignItems: 'end' }}>
          <div className="form-field">
            <label className="form-label">
              {mode === 'daily'
                ? 'เลือกวันที่ต้องการดูรายงาน'
                : mode === 'weekly'
                  ? 'เลือกวันใดก็ได้ในสัปดาห์ที่ต้องการ (ระบบจัดช่วง จ.-ส. ให้อัตโนมัติ)'
                  : 'เลือกเดือนที่ต้องการดูรายงาน'}
            </label>
            {mode === 'daily' && (
              <input
                type="date"
                className="input"
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
              />
            )}
            {mode === 'weekly' && (
              <input
                type="date"
                className="input"
                value={selectedWeekAnchor}
                onChange={(e) => setSelectedWeekAnchor(e.target.value)}
              />
            )}
            {mode === 'monthly' && (
              <input
                type="month"
                className="input"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => window.print()}>
              <Printer size={17} /> พิมพ์ / PDF
            </button>
            <button
              className="btn btn-accent"
              onClick={handlePublishOrUpdateShare}
              disabled={sharingBusy}
            >
              <Share2 size={17} />
              {sharingBusy
                ? 'กำลังสร้างลิงก์...'
                : activeShareDoc
                  ? 'อัปเดตข้อมูลลิงก์แชร์'
                  : 'เปิดแชร์ลิงก์ & QR Code'}
            </button>
          </div>
        </div>

        {shareError && (
          <div
            style={{
              marginTop: 14,
              background: 'var(--danger-bg)',
              color: 'var(--danger)',
              padding: '10px 14px',
              borderRadius: 10,
              fontSize: '0.86rem',
              fontWeight: 600,
            }}
          >
            {shareError}
          </div>
        )}
      </div>

      {/* Share & QR Code Panel (visible when this report has been shared) */}
      {activeShareDoc && (
        <div
          className="card"
          style={{
            border: activeShareDoc.isPublic ? '2px solid var(--blue-400)' : '1.5px solid var(--border-strong)',
            background: 'linear-gradient(135deg, #f8fbff 0%, #fffaf4 100%)',
          }}
        >
          <div className="card-header">
            <h3 className="card-title">
              <span className="card-title-icon orange">
                <QrCode size={18} />
              </span>
              ลิงก์แชร์สาธารณะ &amp; QR Code ประจำรายงานนี้
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className={`badge ${activeShareDoc.isPublic ? 'badge-green' : 'badge-amber'}`}>
                {activeShareDoc.isPublic ? <Globe size={13} /> : <Lock size={13} />}
                {activeShareDoc.isPublic ? 'เปิดสาธารณะ (ไม่ต้องล็อกอินก็ดูได้)' : 'ปิดการแชร์ชั่วคราว'}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleTogglePublic(activeShareDoc)}
              >
                {activeShareDoc.isPublic ? 'ปิดแชร์' : 'เปิดแชร์อีกครั้ง'}
              </button>
            </div>
          </div>

          <div className="share-qr-layout">
            {qrDataUrl && (
              <div className="qr-box">
                <img src={qrDataUrl} alt="Report QR Code" style={{ width: 168, height: 168, display: 'block' }} />
                <button className="btn btn-secondary btn-sm" style={{ width: '100%', marginTop: 8 }} onClick={handleDownloadQr}>
                  <Download size={14} /> บันทึก QR Code
                </button>
              </div>
            )}

            <div style={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                ลิงก์เฉพาะของ <strong>{period.title}</strong> — ส่งให้ผู้ควบคุมการฝึกงาน อาจารย์ หรือสแกน QR Code เพื่อเปิดอ่านได้ทันทีโดยไม่ต้องเข้าสู่ระบบ
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  className="input"
                  readOnly
                  value={shareUrl}
                  style={{ flex: 1, minWidth: 220, background: '#fff', fontSize: '0.84rem' }}
                  onClick={(e) => e.target.select()}
                />
                <button className="btn btn-primary" onClick={() => handleCopyLink(shareUrl)}>
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'คัดลอกแล้ว!' : 'คัดลอกลิงก์'}
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <ExternalLink size={16} /> เปิดดูตัวอย่าง
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Preview Sheet */}
      <div className="card report-sheet">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            paddingBottom: 18,
            borderBottom: '2px solid var(--border)',
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="company-logo-frame" style={{ width: 64, height: 64 }}>
              {company.logoUrl ? (
                <img src={company.logoUrl} alt={company.name} />
              ) : (
                <Building2 size={26} color="var(--blue-500)" />
              )}
            </div>
            <div>
              <span className="badge badge-orange" style={{ marginBottom: 4 }}>
                {period.modeLabel}
              </span>
              <h3 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 800, color: 'var(--navy-800)' }}>
                {period.title}
              </h3>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                {company.name} • {company.round}
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            <div>
              <strong>นักศึกษา:</strong> {company.internProfile?.fullName || '-'} ({company.internProfile?.studentId || '-'})
            </div>
            <div>
              <strong>แผนก:</strong> {company.department?.name || '-'}
            </div>
            <div>
              <strong>ผู้ควบคุม:</strong> {company.supervisor?.name || '-'}
            </div>
          </div>
        </div>

        {/* Period Summary */}
        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 20 }}>
          <div className="kpi-card">
            <div className="kpi-label">ชั่วโมงรวมในช่วงนี้</div>
            <div className="kpi-value">{periodStats.totalHours || 0} ชม.</div>
          </div>
          <div className="kpi-card orange">
            <div className="kpi-label">จำนวนรายการงาน</div>
            <div className="kpi-value">{periodLogs.length} รายการ</div>
          </div>
          <div className="kpi-card navy">
            <div className="kpi-label">เฉลี่ยต่อวันทำงาน</div>
            <div className="kpi-value">{periodStats.avgHoursPerDay || 0} ชม.</div>
          </div>
        </div>

        {/* Logs Table/Cards for Period */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {periodLogs.length === 0 ? (
            <div style={{ padding: 34, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-app)', borderRadius: 14 }}>
              ยังไม่มีบันทึกการทำงานในช่วงเวลาที่เลือก
            </div>
          ) : (
            periodLogs.map((log, index) => {
              const isWork = (log.entryType || 'work') === 'work';
              const mins = isWork
                ? calcDurationMinutes(log.startTime, log.endTime, log.breakMinutes ?? 60)
                : 0;
              const typeMeta = getEntryTypeMeta(log.entryType || 'work');
              return (
                <div key={log.id} className="log-item">
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                    <span className="badge badge-blue">
                      #{index + 1} • <Calendar size={12} /> {formatThaiDate(log.date)}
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

      {/* List of All Shared Reports */}
      {sharedReports.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">ลิงก์รายงานที่สร้างไว้ทั้งหมด ({sharedReports.length})</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sharedReports.map((r) => {
              const url = `${window.location.origin}/?report=${r.id}`;
              return (
                <div
                  key={r.id}
                  className="log-item"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--navy-800)' }}>{r.periodTitle}</strong>
                      <span className={`badge ${r.isPublic ? 'badge-green' : 'badge-amber'}`}>
                        {r.isPublic ? 'เปิดแชร์อยู่' : 'ปิดแชร์'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      {r.companySnapshot?.name} • {r.statsSnapshot?.totalHours || 0} ชม. ({r.statsSnapshot?.totalLogs || 0} รายการ)
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleCopyLink(url)}>
                      <Copy size={14} /> คัดลอกลิงก์
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleTogglePublic(r)}>
                      {r.isPublic ? 'ปิดแชร์' : 'เปิดแชร์'}
                    </button>
                    <button className="btn btn-danger-ghost btn-sm" onClick={() => handleDeleteShare(r.id)}>
                      <Trash2 size={14} /> ลบ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
