import React, { useState, useMemo } from 'react';
import { CheckCircle2, History, Copy, Search, X, CalendarOff } from 'lucide-react';
import { WORK_CATEGORIES, LOG_ENTRY_TYPES, getEntryTypeMeta } from '../data/mockData';
import { calcDurationMinutes } from '../utils/wasmBridge';
import { formatThaiDate, formatMinutesToHoursText } from '../utils/dateUtils';
import { getThaiHolidayName } from '../utils/thaiHolidays';

export default function WorkLogModal({
  isOpen,
  editingId,
  initialForm,
  pastLogs = [],
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [showHistoryPicker, setShowHistoryPicker] = useState(false);
  const [historySearch, setHistorySearch] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setForm(initialForm);
      setError('');
      setShowHistoryPicker(false);
      setHistorySearch('');
    }
  }, [isOpen, initialForm]);

  const uniquePastWorkLogs = useMemo(() => {
    const seen = new Set();
    const list = [];
    const sorted = [...pastLogs].sort((a, b) => b.date.localeCompare(a.date));
    for (const l of sorted) {
      if ((l.entryType || 'work') !== 'work') continue;
      const key = `${l.title}__${l.category}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(l);
    }
    const q = historySearch.trim().toLowerCase();
    if (!q) return list.slice(0, 15);
    return list
      .filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          (l.details || '').toLowerCase().includes(q) ||
          (l.category || '').toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [pastLogs, historySearch]);

  if (!isOpen) return null;

  const entryType = form.entryType || 'work';
  const isWork = entryType === 'work';
  const holidayHint = getThaiHolidayName(form.date);
  const previewMinutes = isWork
    ? calcDurationMinutes(form.startTime, form.endTime, Number(form.breakMinutes) || 0)
    : 0;

  const handleEntryTypeChange = (nextType) => {
    const meta = getEntryTypeMeta(nextType);
    if (nextType === 'work') {
      setForm((prev) => ({
        ...prev,
        entryType: 'work',
        startTime: prev.startTime === '00:00' ? '08:30' : prev.startTime,
        endTime: prev.endTime === '00:00' ? '17:30' : prev.endTime,
        breakMinutes: prev.breakMinutes === 0 ? 60 : prev.breakMinutes,
      }));
    } else {
      const autoTitle =
        nextType === 'holiday' && holidayHint
          ? `วันหยุดราชการ (${holidayHint})`
          : meta.defaultTitle;
      setForm((prev) => ({
        ...prev,
        entryType: nextType,
        startTime: '00:00',
        endTime: '00:00',
        breakMinutes: 0,
        title: prev.title && prev.entryType === 'work' ? prev.title : autoTitle,
        category: meta.label,
      }));
    }
  };

  const handleReusePastLog = (past) => {
    setForm((prev) => ({
      ...prev,
      entryType: 'work',
      startTime: past.startTime || '08:30',
      endTime: past.endTime || '17:30',
      breakMinutes: past.breakMinutes ?? 60,
      category: past.category || WORK_CATEGORIES[0],
      title: past.title || '',
      details: past.details || '',
      learnings: past.learnings || '',
    }));
    setShowHistoryPicker(false);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('กรุณากรอกหัวข้องาน หรือเหตุผลการลา/วันหยุด');
      return;
    }
    if (isWork && !form.details.trim()) {
      setError('กรุณากรอกรายละเอียดการทำงาน');
      return;
    }
    await onSubmit({
      ...form,
      entryType,
      details: form.details.trim() || (isWork ? '' : getEntryTypeMeta(entryType).label),
    });
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="card-header">
          <h3 className="card-title">
            {editingId ? 'แก้ไขบันทึก' : `ลงบันทึกงาน (${formatThaiDate(form.date)})`}
          </h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Quick Past-Log Reuse Bar */}
        {!editingId && uniquePastWorkLogs.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <button
                type="button"
                className={`btn btn-sm ${showHistoryPicker ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setShowHistoryPicker((v) => !v)}
              >
                <History size={15} />
                {showHistoryPicker ? 'ซ่อนบันทึกเก่า' : `ดึงจากบันทึกเก่ามาใช้ (${uniquePastWorkLogs.length})`}
              </button>
              {holidayHint && isWork && (
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: '#f3e8ff', color: '#6b21a8', border: '1px solid #d8b4fe' }}
                  onClick={() => handleEntryTypeChange('holiday')}
                >
                  <CalendarOff size={14} /> ตั้งเป็นวันหยุด ({holidayHint})
                </button>
              )}
            </div>

            {showHistoryPicker && (
              <div
                style={{
                  marginTop: 10,
                  padding: 12,
                  borderRadius: 12,
                  border: '1.5px solid var(--blue-400)',
                  background: 'var(--blue-50)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  maxHeight: 230,
                  overflowY: 'auto',
                }}
              >
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    className="input"
                    style={{ padding: '7px 10px 7px 32px', fontSize: '0.84rem', background: '#fff' }}
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="ค้นหาบันทึกเก่าที่เคยทำ..."
                  />
                </div>
                {uniquePastWorkLogs.map((past) => (
                  <div
                    key={past.id}
                    style={{
                      background: '#fff',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '8px 10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--navy-800)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {past.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {formatThaiDate(past.date)} • {past.category}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flexShrink: 0 }}
                      onClick={() => handleReusePastLog(past)}
                    >
                      <Copy size={13} /> นำมาใช้
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="form-grid">
          <div className="form-field">
            <label className="form-label">วันที่ *</label>
            <input
              type="date"
              className="input"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label">ประเภทการลงบันทึก *</label>
            <select
              className="select"
              value={entryType}
              onChange={(e) => handleEntryTypeChange(e.target.value)}
            >
              {LOG_ENTRY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {isWork ? (
            <>
              <div className="form-field">
                <label className="form-label">เวลาเริ่มงาน *</label>
                <input
                  type="time"
                  className="input"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">เวลาเลิกงาน *</label>
                <input
                  type="time"
                  className="input"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">เวลาพักกลางวัน (นาที)</label>
                <input
                  type="number"
                  min="0"
                  max="180"
                  className="input"
                  value={form.breakMinutes}
                  onChange={(e) => setForm({ ...form, breakMinutes: Number(e.target.value) || 0 })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">เวลาทำงานสุทธิ (Rust/WASM)</label>
                <div
                  className="input"
                  style={{
                    background: 'var(--blue-50)',
                    fontWeight: 700,
                    color: 'var(--blue-600)',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {formatMinutesToHoursText(previewMinutes)}
                </div>
              </div>

              <div className="form-field full">
                <label className="form-label">หมวดหมู่งาน</label>
                <select
                  className="select"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {WORK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div
              className="form-field full"
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: '#f5f3ff',
                border: '1px solid #ddd6fe',
                color: '#5b21b6',
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              ประเภท &ldquo;{getEntryTypeMeta(entryType).label}&rdquo; จะถูกบันทึกเป็น 0 ชั่วโมงทำงาน และไม่นับเป็นวันที่ขาดบันทึกย้อนหลัง
            </div>
          )}

          <div className="form-field full">
            <label className="form-label">
              {isWork ? 'หัวข้องาน / กิจกรรมที่ทำ *' : 'ชื่อวันหยุด / เหตุผลการลา *'}
            </label>
            <input
              className="input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={isWork ? 'เช่น พัฒนาระบบ, ทดสอบ API, ประชุมทีม...' : 'เช่น วันปิยมหาราช, ลาป่วย...'}
            />
          </div>

          <div className="form-field full">
            <label className="form-label">
              {isWork ? 'รายละเอียดการทำงาน *' : 'หมายเหตุเพิ่มเติม (ไม่บังคับ)'}
            </label>
            <textarea
              className="textarea"
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder={isWork ? 'อธิบายขั้นตอน สิ่งที่ทำ และผลลัพธ์...' : 'ระบุรายละเอียดเพิ่มเติม (ถ้ามี)...'}
            />
          </div>

          {isWork && (
            <div className="form-field full">
              <label className="form-label">สิ่งที่ได้เรียนรู้ / หมายเหตุ</label>
              <textarea
                className="textarea"
                style={{ minHeight: 64 }}
                value={form.learnings}
                onChange={(e) => setForm({ ...form, learnings: e.target.value })}
                placeholder="สรุปความรู้ใหม่หรือแนวทางแก้ปัญหา..."
              />
            </div>
          )}

          {error && (
            <div
              className="form-field full"
              style={{
                background: 'var(--danger-bg)',
                color: 'var(--danger)',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              ยกเลิก
            </button>
            <button type="submit" className="btn btn-primary">
              <CheckCircle2 size={17} />
              {editingId ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
