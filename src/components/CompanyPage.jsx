import React, { useState, useRef } from 'react';
import {
  Building2,
  CalendarRange,
  Plus,
  CheckCircle2,
  Trash2,
  Edit3,
  Clock,
  ArrowRight,
  ImagePlus,
  X,
} from 'lucide-react';
import { ROUND_OPTIONS } from '../data/mockData';
import { formatThaiDate } from '../utils/dateUtils';
import { compressLogoFile } from '../utils/imageUtils';

const EMPTY_COMPANY = {
  name: '',
  logoUrl: '',
  industry: '',
  address: '',
  round: ROUND_OPTIONS[0].value,
  startDate: '2026-11-02',
  endDate: '2027-02-26',
  targetHours: 480,
};

export default function CompanyPage({
  companies,
  activeCompanyId,
  onSelectCompany,
  onSaveCompany,
  onDeleteCompany,
  isFirstStepPrompt = false,
  onContinueToApp,
}) {
  const [showForm, setShowForm] = useState(companies.length === 0 || isFirstStepPrompt);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_COMPANY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_COMPANY);
    setError('');
    setShowForm(true);
  };

  const startEdit = (comp) => {
    setEditingId(comp.id);
    setForm({
      name: comp.name,
      logoUrl: comp.logoUrl || '',
      industry: comp.industry || '',
      address: comp.address || '',
      round: comp.round,
      startDate: comp.startDate,
      endDate: comp.endDate,
      targetHours: comp.targetHours || 480,
    });
    setError('');
    setShowForm(true);
  };

  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError('');
      const compressed = await compressLogoFile(file, 256);
      setForm((prev) => ({ ...prev, logoUrl: compressed }));
    } catch (err) {
      setError(err.message || 'ไม่สามารถอัปโหลดรูปโลโก้ได้');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('กรุณาระบุชื่อบริษัทหรือหน่วยงานที่ฝึกงาน');
      return;
    }
    if (!form.startDate || !form.endDate || form.endDate < form.startDate) {
      setError('กรุณาตรวจสอบวันที่เริ่มฝึกงานและวันที่สิ้นสุดให้ถูกต้อง');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const savedId = await onSaveCompany(form, editingId);
      if (savedId) onSelectCompany(savedId);
      setShowForm(false);
      if (isFirstStepPrompt && onContinueToApp) {
        onContinueToApp();
      }
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูลบริษัท');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {isFirstStepPrompt && (
        <div className="hero-banner">
          <div style={{ position: 'relative', zIndex: 1 }}>
            <span className="badge badge-orange" style={{ marginBottom: 10 }}>
              ขั้นตอนที่ 1 • เริ่มต้นตั้งค่าการฝึกงาน
            </span>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 800 }}>
              สร้างบริษัท / สถานประกอบการ &amp; กำหนดรอบฝึกงาน
            </h2>
            <p style={{ margin: 0, opacity: 0.88, fontSize: '0.92rem' }}>
              อัปโหลดโลโก้บริษัท เลือกรอบที่ 1 / เทอม และช่วงวันที่ฝึกงาน (ตั้งแต่ไหนถึงไหน) ก่อนเริ่มบันทึกการทำงาน
            </p>
          </div>
          {companies.length > 0 && onContinueToApp && (
            <button className="btn btn-accent" style={{ position: 'relative', zIndex: 1 }} onClick={onContinueToApp}>
              ใช้งานบริษัทที่เลือกอยู่
              <ArrowRight size={17} />
            </button>
          )}
        </div>
      )}

      {/* Company List (only shown when user has >= 1 company) */}
      {companies.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <span className="card-title-icon">
                <Building2 size={18} />
              </span>
              บริษัท / รอบการฝึกงานของฉัน ({companies.length})
            </h3>
            <button className="btn btn-primary btn-sm" onClick={startCreate}>
              <Plus size={16} />
              สร้างบริษัท / รอบฝึกงานใหม่
            </button>
          </div>

          <div className="two-col-grid">
            {companies.map((comp) => {
              const isActive = comp.id === activeCompanyId;
              return (
                <div
                  key={comp.id}
                  onClick={() => onSelectCompany(comp.id)}
                  style={{
                    border: isActive ? '2px solid var(--blue-500)' : '1.5px solid var(--border)',
                    background: isActive ? 'var(--blue-50)' : '#ffffff',
                    borderRadius: 'var(--radius-md)',
                    padding: 18,
                    cursor: 'pointer',
                    transition: 'all 0.18s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <div className="company-logo-sm">
                        {comp.logoUrl ? (
                          <img src={comp.logoUrl} alt={comp.name} />
                        ) : (
                          <Building2 size={22} color="var(--blue-500)" />
                        )}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '1.02rem', color: 'var(--navy-800)' }}>
                          {comp.name}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                          {comp.industry || 'ไม่ระบุประเภทธุรกิจ'}
                        </div>
                      </div>
                    </div>
                    {isActive && (
                      <span className="badge badge-blue" style={{ flexShrink: 0 }}>
                        <CheckCircle2 size={13} />
                        กำลังใช้งาน
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '0.82rem' }}>
                    <span className="badge badge-orange">{comp.round}</span>
                    <span className="badge badge-green">
                      <Clock size={12} /> เป้าหมาย {comp.targetHours || 480} ชม.
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: '0.84rem',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                    }}
                  >
                    <CalendarRange size={16} color="var(--blue-600)" />
                    {formatThaiDate(comp.startDate)} – {formatThaiDate(comp.endDate)}
                  </div>

                  {comp.address && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{comp.address}</div>
                  )}

                  <div
                    style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button className="btn btn-secondary btn-sm" onClick={() => startEdit(comp)}>
                      <Edit3 size={14} /> แก้ไข
                    </button>
                    {companies.length > 1 && (
                      <button className="btn btn-danger-ghost btn-sm" onClick={() => onDeleteCompany(comp.id)}>
                        <Trash2 size={14} /> ลบ
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create / Edit Form */}
      {showForm && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <span className="card-title-icon orange">
                <Plus size={18} />
              </span>
              {editingId ? 'แก้ไขข้อมูลบริษัทและรอบฝึกงาน' : 'สร้างบริษัทและกำหนดรอบฝึกงานใหม่'}
            </h3>
            {companies.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>
                ปิดฟอร์ม
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="form-grid">
            {/* Logo Uploader */}
            <div className="form-field full">
              <label className="form-label">โลโก้บริษัท / สถานประกอบการ (ไม่บังคับ)</label>
              <div className="logo-upload-box">
                <div className="company-logo-frame">
                  {form.logoUrl ? (
                    <img src={form.logoUrl} alt="Company Logo Preview" />
                  ) : (
                    <Building2 size={30} color="var(--text-muted)" />
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleLogoFileChange}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImagePlus size={15} /> อัปโหลดรูปโลโก้
                    </button>
                    {form.logoUrl && (
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => setForm({ ...form, logoUrl: '' })}
                      >
                        <X size={15} /> ลบโลโก้
                      </button>
                    )}
                  </div>
                  <input
                    className="input"
                    style={{ fontSize: '0.84rem', padding: '7px 11px' }}
                    value={form.logoUrl.startsWith('data:') ? '' : form.logoUrl}
                    onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                    placeholder="หรือวางลิงก์รูปภาพโลโก้ (https://...)"
                  />
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    รองรับ PNG, JPG, WebP — ระบบจะย่อขนาดอัตโนมัติให้บันทึกได้รวดเร็ว
                  </span>
                </div>
              </div>
            </div>

            <div className="form-field full">
              <label className="form-label">ชื่อบริษัท / หน่วยงาน *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="เช่น Initial Automation LAB Co., Ltd."
              />
            </div>

            <div className="form-field">
              <label className="form-label">ประเภทธุรกิจ / อุตสาหกรรม</label>
              <input
                className="input"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                placeholder="เช่น Software, Robotics, IoT"
              />
            </div>

            <div className="form-field">
              <label className="form-label">รอบการฝึกงาน / เทอม *</label>
              <select
                className="select"
                value={form.round}
                onChange={(e) => setForm({ ...form, round: e.target.value })}
              >
                {ROUND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label">วันที่เริ่มฝึกงาน (ตั้งแต่) *</label>
              <input
                type="date"
                className="input"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">วันที่สิ้นสุดการฝึกงาน (ถึง) *</label>
              <input
                type="date"
                className="input"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">เป้าหมายชั่วโมงฝึกงานรวม (ชั่วโมง)</label>
              <input
                type="number"
                min="1"
                className="input"
                value={form.targetHours}
                onChange={(e) => setForm({ ...form, targetHours: Number(e.target.value) || 0 })}
              />
            </div>

            <div className="form-field">
              <label className="form-label">ที่อยู่บริษัท</label>
              <input
                className="input"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="เลขที่ อาคาร ถนน จังหวัด..."
              />
            </div>

            {error && (
              <div
                className="form-field full"
                style={{
                  background: 'var(--danger-bg)',
                  color: 'var(--danger)',
                  padding: '10px 14px',
                  borderRadius: 10,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                {error}
              </div>
            )}

            <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <CheckCircle2 size={17} />
                {saving
                  ? 'กำลังบันทึก...'
                  : editingId
                  ? 'บันทึกการแก้ไข'
                  : 'สร้างบริษัทและเริ่มใช้งาน'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
