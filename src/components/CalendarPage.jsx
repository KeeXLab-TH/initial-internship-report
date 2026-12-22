import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Edit3,
  Trash2,
  AlertCircle,
  CalendarOff,
} from 'lucide-react';
import { WORK_CATEGORIES, getEntryTypeMeta } from '../data/mockData';
import { calcDurationMinutes } from '../utils/wasmBridge';
import { formatThaiDate, formatMinutesToHoursText, getTodayISO } from '../utils/dateUtils';
import { getThaiHolidayName } from '../utils/thaiHolidays';
import WorkLogModal from './WorkLogModal';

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

const WEEKDAYS_TH = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

function toISODate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function CalendarPage({
  company,
  logs,
  onSaveLog,
  onDeleteLog,
}) {
  const todayISO = getTodayISO();
  const todayObj = new Date(`${todayISO}T00:00:00`);

  const [viewYear, setViewYear] = useState(todayObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayObj.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [initialForm, setInitialForm] = useState({
    date: todayISO,
    entryType: 'work',
    startTime: '08:30',
    endTime: '17:30',
    breakMinutes: 60,
    title: '',
    details: '',
    learnings: '',
    category: WORK_CATEGORIES[0],
    status: 'pending',
  });

  // Group logs by date
  const logsByDate = useMemo(() => {
    const map = {};
    for (const log of logs) {
      if (!map[log.date]) map[log.date] = [];
      map[log.date].push(log);
    }
    return map;
  }, [logs]);

  // Build calendar cells for current viewMonth
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ empty: true, key: `empty-start-${i}` });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toISODate(viewYear, viewMonth, day);
      const dayLogs = logsByDate[iso] || [];
      const totalMins = dayLogs.reduce((sum, l) => {
        if ((l.entryType || 'work') !== 'work') return sum;
        return sum + calcDurationMinutes(l.startTime, l.endTime, l.breakMinutes ?? 60);
      }, 0);
      const hasLeaveOrHoliday = dayLogs.some((l) => (l.entryType || 'work') !== 'work');
      const thaiHoliday = getThaiHolidayName(iso);
      const weekday = new Date(viewYear, viewMonth, day).getDay();
      const isSunday = weekday === 0;
      const inInternship =
        company?.startDate &&
        company?.endDate &&
        iso >= company.startDate &&
        iso <= company.endDate;
      const isPast = iso < todayISO;
      const isMissedWorkday =
        inInternship && isPast && !isSunday && !thaiHoliday && dayLogs.length === 0;

      cells.push({
        empty: false,
        key: iso,
        day,
        iso,
        dayLogs,
        totalHours: Math.round((totalMins / 60) * 10) / 10,
        hasLeaveOrHoliday,
        thaiHoliday,
        inInternship,
        isToday: iso === todayISO,
        isMissedWorkday,
        isSunday,
      });
    }

    return cells;
  }, [viewYear, viewMonth, logsByDate, company, todayISO]);

  const missedDaysInView = useMemo(
    () => calendarCells.filter((c) => !c.empty && c.isMissedWorkday).length,
    [calendarCells]
  );

  const selectedDayLogs = logsByDate[selectedDate] || [];
  const selectedDayHoliday = getThaiHolidayName(selectedDate);
  const selectedDayMins = selectedDayLogs.reduce((sum, l) => {
    if ((l.entryType || 'work') !== 'work') return sum;
    return sum + calcDurationMinutes(l.startTime, l.endTime, l.breakMinutes ?? 60);
  }, 0);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(todayObj.getFullYear());
    setViewMonth(todayObj.getMonth());
    setSelectedDate(todayISO);
  };

  const openAddForDate = (targetDate, presetType = 'work') => {
    const holiday = getThaiHolidayName(targetDate);
    const meta = getEntryTypeMeta(presetType);
    setEditingId(null);
    setInitialForm({
      date: targetDate,
      entryType: presetType,
      startTime: presetType === 'work' ? '08:30' : '00:00',
      endTime: presetType === 'work' ? '17:30' : '00:00',
      breakMinutes: presetType === 'work' ? 60 : 0,
      title:
        presetType === 'holiday' && holiday
          ? `วันหยุดราชการ (${holiday})`
          : meta.defaultTitle,
      details: '',
      learnings: '',
      category: presetType === 'work' ? WORK_CATEGORIES[0] : meta.label,
      status: 'pending',
    });
    setModalOpen(true);
  };

  const openEditLog = (log) => {
    setEditingId(log.id);
    setInitialForm({
      date: log.date,
      entryType: log.entryType || 'work',
      startTime: log.startTime,
      endTime: log.endTime,
      breakMinutes: log.breakMinutes ?? 60,
      title: log.title,
      details: log.details,
      learnings: log.learnings || '',
      category: log.category,
      status: log.status || 'pending',
    });
    setModalOpen(true);
  };

  const handleModalSubmit = async (formData) => {
    await onSaveLog(formData, editingId);
    setSelectedDate(formData.date);
    setModalOpen(false);
  };

  return (
    <div className="calendar-layout">
      {/* Left: Monthly Calendar */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <span className="card-title-icon">
              <CalendarIcon size={18} />
            </span>
            ปฏิทินฝึกงาน — {THAI_MONTHS_FULL[viewMonth]} {viewYear + 543}
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={prevMonth} title="เดือนก่อนหน้า">
              <ChevronLeft size={16} />
            </button>
            <button className="btn btn-secondary btn-sm" onClick={goToday}>
              วันนี้
            </button>
            <button className="btn btn-secondary btn-sm" onClick={nextMonth} title="เดือนถัดไป">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Legend & Missed-days Alert */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 14,
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <span className="cal-legend">
              <span className="cal-dot logged" /> บันทึกแล้ว
            </span>
            <span className="cal-legend">
              <span className="cal-dot holiday" /> วันหยุด / วันลา
            </span>
            <span className="cal-legend">
              <span className="cal-dot missed" /> วันทำงาน (จ.-ส.) ที่ยังไม่ลงย้อนหลัง
            </span>
          </div>
          {missedDaysInView > 0 && (
            <span className="badge badge-orange">
              <AlertCircle size={13} /> เดือนนี้มี {missedDaysInView} วันที่ยังไม่ลงย้อนหลัง
            </span>
          )}
        </div>

        {/* Weekday Header */}
        <div className="calendar-grid calendar-weekdays">
          {WEEKDAYS_TH.map((d) => (
            <div key={d} className="calendar-weekday">
              {d}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="calendar-grid">
          {calendarCells.map((cell) => {
            if (cell.empty) {
              return <div key={cell.key} className="calendar-cell empty" />;
            }
            const isSelected = cell.iso === selectedDate;
            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedDate(cell.iso)}
                title={cell.thaiHoliday || ''}
                className={[
                  'calendar-cell',
                  cell.inInternship ? 'in-period' : '',
                  cell.isToday ? 'is-today' : '',
                  isSelected ? 'is-selected' : '',
                  cell.dayLogs.length > 0 ? 'has-logs' : '',
                  cell.isMissedWorkday ? 'is-missed' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="cal-day-num">{cell.day}</span>
                {cell.totalHours > 0 ? (
                  <span className="cal-hours-pill">{cell.totalHours} ชม.</span>
                ) : cell.hasLeaveOrHoliday || cell.thaiHoliday ? (
                  <span className="cal-holiday-pill">
                    {cell.hasLeaveOrHoliday ? 'ลา/หยุด' : 'หยุด'}
                  </span>
                ) : cell.isMissedWorkday ? (
                  <span className="cal-missed-dot" title="ยังไม่ลงบันทึกย้อนหลัง" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Selected Day Panel & Quick Retroactive Add */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignSelf: 'start' }}>
        <div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
            <span className="badge badge-blue">
              {selectedDate < todayISO ? 'ย้อนหลัง' : selectedDate === todayISO ? 'วันนี้' : 'ล่วงหน้า'}
            </span>
            {selectedDayHoliday && (
              <span className="badge" style={{ background: '#f3e8ff', color: '#6b21a8' }}>
                <CalendarOff size={12} /> {selectedDayHoliday}
              </span>
            )}
          </div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--navy-800)' }}>
            {formatThaiDate(selectedDate)}
          </h3>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
            {selectedDayLogs.length > 0
              ? `บันทึกแล้ว ${selectedDayLogs.length} รายการ (${formatMinutesToHoursText(selectedDayMins)})`
              : 'ยังไม่มีบันทึกในวันนี้'}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="btn btn-accent" style={{ width: '100%' }} onClick={() => openAddForDate(selectedDate, 'work')}>
            <Plus size={18} />
            ลงบันทึกงานวันที่ {formatThaiDate(selectedDate)}
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openAddForDate(selectedDate, 'holiday')}
            >
              วันหยุดราชการ
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openAddForDate(selectedDate, 'sick_leave')}
            >
              ลาป่วย
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openAddForDate(selectedDate, 'personal_leave')}
            >
              ลากิจ
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {selectedDayLogs.length === 0 ? (
            <div
              style={{
                padding: '22px 16px',
                borderRadius: 14,
                background: 'var(--bg-app)',
                border: '1px dashed var(--border-strong)',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.86rem',
              }}
            >
              กดปุ่มด้านบนเพื่อลงบันทึกงาน (หรือดึงจากบันทึกเก่า) หรือบันทึกเป็นวันหยุด/วันลาได้ทันที
            </div>
          ) : (
            selectedDayLogs.map((log) => {
              const isWork = (log.entryType || 'work') === 'work';
              const mins = isWork
                ? calcDurationMinutes(log.startTime, log.endTime, log.breakMinutes ?? 60)
                : 0;
              const typeMeta = getEntryTypeMeta(log.entryType || 'work');

              return (
                <div key={log.id} className="log-item" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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

                  <div style={{ fontWeight: 700, fontSize: '0.95rem', marginTop: 8, color: 'var(--navy-800)' }}>
                    {log.title}
                  </div>
                  {log.details && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {log.details}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 10 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEditLog(log)}>
                      <Edit3 size={13} /> แก้ไข
                    </button>
                    <button className="btn btn-danger-ghost btn-sm" onClick={() => onDeleteLog(log.id)}>
                      <Trash2 size={13} /> ลบ
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <WorkLogModal
        isOpen={modalOpen}
        editingId={editingId}
        initialForm={initialForm}
        pastLogs={logs}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}
