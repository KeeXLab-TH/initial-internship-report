import React, { useState, useMemo } from 'react';
import { Plus, Search, Clock, Calendar, Edit3, Trash2, CalendarOff } from 'lucide-react';
import { WORK_CATEGORIES, getEntryTypeMeta } from '../data/mockData';
import { calcDurationMinutes } from '../utils/wasmBridge';
import { formatThaiDate, formatMinutesToHoursText, getTodayISO } from '../utils/dateUtils';
import WorkLogModal from './WorkLogModal';

const createEmptyLog = () => ({
  date: getTodayISO(),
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

export default function WorkLogsPage({
  logs,
  onSaveLog,
  onDeleteLog,
  autoOpenModal = false,
  onClearAutoOpen,
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(autoOpenModal);
  const [editingId, setEditingId] = useState(null);
  const [initialForm, setInitialForm] = useState(createEmptyLog);

  React.useEffect(() => {
    if (autoOpenModal) {
      setEditingId(null);
      setInitialForm(createEmptyLog());
      setModalOpen(true);
      onClearAutoOpen?.();
    }
  }, [autoOpenModal, onClearAutoOpen]);

  const filteredLogs = useMemo(() => {
    return logs
      .filter((l) => {
        const matchCat = categoryFilter === 'ALL' || l.category === categoryFilter;
        const q = search.trim().toLowerCase();
        const matchSearch =
          !q ||
          l.title.toLowerCase().includes(q) ||
          (l.details || '').toLowerCase().includes(q) ||
          l.date.includes(q);
        return matchCat && matchSearch;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime));
  }, [logs, search, categoryFilter]);

  const openCreate = () => {
    setEditingId(null);
    setInitialForm(createEmptyLog());
    setModalOpen(true);
  };

  const openEdit = (log) => {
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
    setModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header & Filters */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Calendar size={20} color="var(--blue-500)" />
            บันทึกการทำงานและวันลา ({filteredLogs.length} รายการ)
          </h2>
          <button className="btn btn-accent" onClick={openCreate}>
            <Plus size={18} />
            เพิ่มบันทึกการทำงาน
          </button>
        </div>

        <div className="two-col-grid">
          <div style={{ position: 'relative' }}>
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
              placeholder="ค้นหาชื่องาน, รายละเอียด, หรือวันที่ (YYYY-MM-DD)..."
            />
          </div>

          <select
            className="select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">ทุกหมวดหมู่ / ทุกประเภท</option>
            {WORK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
            <option value="วันหยุดราชการ / นักขัตฤกษ์">วันหยุดราชการ / นักขัตฤกษ์</option>
            <option value="วันหยุดบริษัท">วันหยุดบริษัท</option>
            <option value="ลาป่วย">ลาป่วย</option>
            <option value="ลากิจ">ลากิจ</option>
          </select>
        </div>
      </div>

      {/* Log List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredLogs.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            ไม่พบบันทึกการทำงานที่ตรงกับเงื่อนไข กดปุ่ม &ldquo;เพิ่มบันทึกการทำงาน&rdquo; เพื่อเริ่มบันทึกได้เลย
          </div>
        ) : (
          filteredLogs.map((log) => {
            const isWork = (log.entryType || 'work') === 'work';
            const mins = isWork
              ? calcDurationMinutes(log.startTime, log.endTime, log.breakMinutes ?? 60)
              : 0;
            const typeMeta = getEntryTypeMeta(log.entryType || 'work');

            return (
              <div key={log.id} className="log-item">
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-blue">
                    <Calendar size={12} /> {formatThaiDate(log.date)}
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

                <h3 style={{ margin: '10px 0 6px', fontSize: '1.03rem', fontWeight: 700, color: 'var(--navy-800)' }}>
                  {log.title}
                </h3>
                {log.details && (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                    {log.details}
                  </p>
                )}

                {log.learnings && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: 'var(--blue-50)',
                      fontSize: '0.84rem',
                      color: 'var(--navy-800)',
                    }}
                  >
                    <strong>สิ่งที่ได้เรียนรู้:</strong> {log.learnings}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(log)}>
                    <Edit3 size={14} /> แก้ไข
                  </button>
                  <button className="btn btn-danger-ghost btn-sm" onClick={() => onDeleteLog(log.id)}>
                    <Trash2 size={14} /> ลบ
                  </button>
                </div>
              </div>
            );
          })
        )}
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
