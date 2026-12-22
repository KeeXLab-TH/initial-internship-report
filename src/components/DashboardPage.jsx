import React from 'react';
import {
  Clock,
  CalendarDays,
  CheckCircle2,
  TrendingUp,
  Plus,
  Download,
  FileText,
  Building2,
  Cpu,
} from 'lucide-react';
import { formatThaiDate, downloadTextFile } from '../utils/dateUtils';
import { generateCsvReport, generateMarkdownReport } from '../utils/wasmBridge';

export default function DashboardPage({
  company,
  logs,
  stats,
  wasmReady,
  onNavigate,
  onQuickAddLog,
}) {
  const maxDailyHour = Math.max(8, ...(stats.recentDailyHours || []).map((d) => d.hours));

  const handleExportCsv = () => {
    const csv = generateCsvReport(
      logs,
      company.name,
      company.internProfile?.fullName || '-',
      company.round
    );
    if (csv) {
      downloadTextFile(`internship-report-${company.id}.csv`, csv, 'text/csv;charset=utf-8;');
    }
  };

  const handleExportMarkdown = () => {
    const md = generateMarkdownReport(logs, {
      companyName: company.name,
      roundLabel: company.round,
      startDate: formatThaiDate(company.startDate),
      endDate: formatThaiDate(company.endDate),
      internName: company.internProfile?.fullName || '-',
      studentId: company.internProfile?.studentId || '-',
      department: company.department?.name || '-',
      supervisor: company.supervisor?.name || '-',
    });
    if (md) {
      downloadTextFile(`internship-report-${company.id}.md`, md, 'text/markdown;charset=utf-8;');
    }
  };

  return (
    <div>
      {/* Hero Banner */}
      <div className="hero-banner">
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 62,
              height: 62,
              borderRadius: 16,
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              flexShrink: 0,
              boxShadow: '0 8px 20px rgba(0,0,0,0.18)',
            }}
          >
            {company.logoUrl ? (
              <img
                src={company.logoUrl}
                alt={company.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 5 }}
              />
            ) : (
              <Building2 size={28} color="var(--navy-800)" />
            )}
          </div>
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span
                style={{
                  background: 'rgba(247, 144, 30, 0.22)',
                  border: '1px solid rgba(247, 144, 30, 0.5)',
                  color: '#ffbe6b',
                  padding: '4px 12px',
                  borderRadius: 999,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                }}
              >
                {company.round}
              </span>
              <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.82)' }}>
                {formatThaiDate(company.startDate)} – {formatThaiDate(company.endDate)}
              </span>
            </div>
            <h2 style={{ margin: '0 0 4px', fontSize: 'clamp(1.2rem, 2.5vw, 1.6rem)', fontWeight: 800 }}>
              {company.name}
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(255,255,255,0.84)' }}>
              แผนก: {company.department?.name || '-'} • ผู้ควบคุม: {company.supervisor?.name || '-'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, position: 'relative', zIndex: 1 }}>
          <button className="btn btn-accent" onClick={onQuickAddLog}>
            <Plus size={18} />
            บันทึกการทำงานวันนี้
          </button>
          <button
            className="btn"
            style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', borderColor: 'rgba(255,255,255,0.28)' }}
            onClick={() => onNavigate('calendar')}
          >
            <CalendarDays size={17} />
            ปฏิทิน / ลงย้อนหลัง
          </button>
          <button
            className="btn"
            style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', borderColor: 'rgba(255,255,255,0.28)' }}
            onClick={() => onNavigate('report')}
          >
            <FileText size={17} />
            Report / แชร์ลิงก์
          </button>
          <button
            className="btn"
            style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', borderColor: 'rgba(255,255,255,0.28)' }}
            onClick={() => onNavigate('company')}
          >
            <Building2 size={17} />
            เปลี่ยนบริษัท/รอบ
          </button>
        </div>
      </div>

      {/* KPI Grid (Calculated by Rust/WASM) */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="kpi-card">
          <div className="kpi-label">
            ชั่วโมงฝึกงานสะสม
            <Clock size={18} color="var(--blue-500)" />
          </div>
          <div className="kpi-value">{stats.totalHours} ชม.</div>
          <div className="kpi-sub">
            เป้าหมาย {company.targetHours || 480} ชม. ({stats.hoursProgressPercent}%)
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${stats.hoursProgressPercent}%` }} />
          </div>
        </div>

        <div className="kpi-card orange">
          <div className="kpi-label">
            ความคืบหน้าระยะเวลา
            <CalendarDays size={18} color="var(--orange-500)" />
          </div>
          <div className="kpi-value">{stats.daysElapsed} / {stats.totalDays} วัน</div>
          <div className="kpi-sub">เหลืออีก {stats.daysRemaining} วัน ({stats.daysProgressPercent}%)</div>
        </div>

        <div className="kpi-card navy">
          <div className="kpi-label">
            บันทึกการทำงานทั้งหมด
            <FileText size={18} color="var(--navy-800)" />
          </div>
          <div className="kpi-value">{stats.totalLogs} รายการ</div>
          <div className="kpi-sub">เฉลี่ย {stats.avgHoursPerDay} ชม./วันทำงาน</div>
        </div>
      </div>

      {/* Main Analytics + Recent Logs */}
      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <TrendingUp size={19} color="var(--blue-500)" />
              ชั่วโมงทำงานย้อนหลัง (7 วันล่าสุด)
            </h3>
            <span className="badge badge-blue">
              <Cpu size={12} /> {wasmReady ? 'Rust/WASM คำนวณ' : 'JS Fallback'}
            </span>
          </div>

          {stats.recentDailyHours && stats.recentDailyHours.length > 0 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: 12,
                height: 190,
                padding: '16px 8px 6px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              {stats.recentDailyHours.map((pt) => {
                const heightPct = Math.max(10, Math.round((pt.hours / maxDailyHour) * 100));
                return (
                  <div
                    key={pt.date}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      height: '100%',
                      justifyContent: 'flex-end',
                      gap: 6,
                    }}
                  >
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--navy-800)' }}>
                      {pt.hours}h
                    </span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 42,
                        height: `${heightPct}%`,
                        borderRadius: '10px 10px 4px 4px',
                        background: 'linear-gradient(180deg, var(--blue-500) 0%, var(--navy-800) 100%)',
                        transition: 'height 0.3s ease',
                      }}
                    />
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {pt.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-muted)' }}>
              ยังไม่มีข้อมูลชั่วโมงทำงาน
            </div>
          )}

          {/* Category Breakdown */}
          <div style={{ marginTop: 18 }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 10 }}>สัดส่วนงานตามหมวดหมู่</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(stats.categoryBreakdown || []).map((cat) => (
                <div key={cat.category} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 500 }}>{cat.category}</span>
                  <span className="badge badge-orange">
                    {cat.count} งาน • {cat.hours} ชม.
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Export & Recent Logs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Download size={19} color="var(--orange-500)" />
                ส่งออกรายงาน (WASM Export)
              </h3>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              สร้างไฟล์สรุปผลการฝึกงานจาก Rust WebAssembly พร้อมนำไปเปิดใน Excel หรือส่งให้ผู้ควบคุม
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button className="btn btn-primary btn-sm" onClick={handleExportCsv}>
                <Download size={15} /> ดาวน์โหลด CSV (Excel)
              </button>
              <button className="btn btn-secondary btn-sm" onClick={handleExportMarkdown}>
                <FileText size={15} /> ดาวน์โหลด Markdown
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">บันทึกล่าสุด</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('logs')}>
                ดูทั้งหมด
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {logs.length === 0 ? (
                <div style={{ padding: 18, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                  ยังไม่มีบันทึกการทำงาน กด &ldquo;บันทึกการทำงานวันนี้&rdquo; เพื่อเริ่มต้น
                </div>
              ) : (
                logs.slice(0, 3).map((log) => (
                  <div
                    key={log.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 12,
                      background: 'var(--bg-app)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <span>{formatThaiDate(log.date)}</span>
                      <span>
                        {log.startTime} - {log.endTime}
                      </span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', marginTop: 4 }}>{log.title}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
