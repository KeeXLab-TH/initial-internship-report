import React, { useState, useEffect } from 'react';
import { User, Layers, UserCheck, Save, CheckCircle2, Phone, Mail, MapPin, Clock, Building2 } from 'lucide-react';

export default function ProfilePage({ company, onUpdateProfileSections }) {
  const [intern, setIntern] = useState(company.internProfile || {});
  const [department, setDepartment] = useState(company.department || {});
  const [supervisor, setSupervisor] = useState(company.supervisor || {});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setIntern(company.internProfile || {});
    setDepartment(company.department || {});
    setSupervisor(company.supervisor || {});
  }, [company]);

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateProfileSections(company.id, {
      internProfile: intern,
      department,
      supervisor,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Action Bar */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="company-logo-sm">
            {company.logoUrl ? (
              <img src={company.logoUrl} alt={company.name} />
            ) : (
              <Building2 size={20} color="var(--blue-500)" />
            )}
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800 }}>
              ประวัติข้อมูลนักศึกษาฝึกงาน แผนก และผู้ควบคุม
            </h2>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              บริษัท: <strong>{company.name}</strong> • {company.round}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {savedNotice && (
            <span className="badge badge-green">
              <CheckCircle2 size={14} /> บันทึกข้อมูลเรียบร้อยแล้ว
            </span>
          )}
          <button type="submit" className="btn btn-primary">
            <Save size={17} /> บันทึกข้อมูลทั้งหมด
          </button>
        </div>
      </div>

      {/* 3-Column / Responsive Sections */}
      <div className="two-col-grid">
        {/* 1. ข้อมูลนักศึกษาฝึกงาน */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <User size={19} color="var(--blue-500)" />
              ข้อมูลนักศึกษาฝึกงาน (คนฝึก)
            </h3>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">ชื่อ-นามสกุล</label>
              <input
                className="input"
                value={intern.fullName || ''}
                onChange={(e) => setIntern({ ...intern, fullName: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">ชื่อเล่น</label>
              <input
                className="input"
                value={intern.nickname || ''}
                onChange={(e) => setIntern({ ...intern, nickname: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">รหัสนักศึกษา</label>
              <input
                className="input"
                value={intern.studentId || ''}
                onChange={(e) => setIntern({ ...intern, studentId: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">เบอร์โทรศัพท์</label>
              <input
                className="input"
                value={intern.phone || ''}
                onChange={(e) => setIntern({ ...intern, phone: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label className="form-label">มหาวิทยาลัย / สถาบัน</label>
              <input
                className="input"
                value={intern.university || ''}
                onChange={(e) => setIntern({ ...intern, university: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">คณะ</label>
              <input
                className="input"
                value={intern.faculty || ''}
                onChange={(e) => setIntern({ ...intern, faculty: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">สาขาวิชา</label>
              <input
                className="input"
                value={intern.major || ''}
                onChange={(e) => setIntern({ ...intern, major: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label className="form-label">อีเมลติดต่อ</label>
              <input
                className="input"
                value={intern.email || ''}
                onChange={(e) => setIntern({ ...intern, email: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label className="form-label">ทักษะ / ความถนัด (Skills)</label>
              <textarea
                className="textarea"
                style={{ minHeight: 70 }}
                value={intern.skills || ''}
                onChange={(e) => setIntern({ ...intern, skills: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* 2. ข้อมูลแผนก & 3. ข้อมูลผู้ควบคุม */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Layers size={19} color="var(--orange-500)" />
                ข้อมูลแผนกที่ฝึกงาน
              </h3>
            </div>
            <div className="form-grid">
              <div className="form-field full">
                <label className="form-label">ชื่อแผนก</label>
                <input
                  className="input"
                  value={department.name || ''}
                  onChange={(e) => setDepartment({ ...department, name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">ฝ่าย / สายงาน</label>
                <input
                  className="input"
                  value={department.division || ''}
                  onChange={(e) => setDepartment({ ...department, division: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">
                  <MapPin size={13} style={{ verticalAlign: 'middle' }} /> สถานที่ / ชั้น / อาคาร
                </label>
                <input
                  className="input"
                  value={department.location || ''}
                  onChange={(e) => setDepartment({ ...department, location: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">หน้าที่ความรับผิดชอบของแผนก</label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 74 }}
                  value={department.responsibilities || ''}
                  onChange={(e) => setDepartment({ ...department, responsibilities: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <UserCheck size={19} color="var(--navy-800)" />
                ข้อมูลผู้ควบคุมการฝึกงาน (Supervisor)
              </h3>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">ชื่อ-นามสกุล ผู้ควบคุม</label>
                <input
                  className="input"
                  value={supervisor.name || ''}
                  onChange={(e) => setSupervisor({ ...supervisor, name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">ตำแหน่ง</label>
                <input
                  className="input"
                  value={supervisor.position || ''}
                  onChange={(e) => setSupervisor({ ...supervisor, position: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">
                  <Mail size={13} style={{ verticalAlign: 'middle' }} /> อีเมล
                </label>
                <input
                  className="input"
                  value={supervisor.email || ''}
                  onChange={(e) => setSupervisor({ ...supervisor, email: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">
                  <Phone size={13} style={{ verticalAlign: 'middle' }} /> เบอร์โทรติดต่อ
                </label>
                <input
                  className="input"
                  value={supervisor.phone || ''}
                  onChange={(e) => setSupervisor({ ...supervisor, phone: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">
                  <Clock size={13} style={{ verticalAlign: 'middle' }} /> เวลาที่สะดวกติดต่อ
                </label>
                <input
                  className="input"
                  value={supervisor.officeHours || ''}
                  onChange={(e) => setSupervisor({ ...supervisor, officeHours: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">หมายเหตุ / คำแนะนำจากผู้ควบคุม</label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 62 }}
                  value={supervisor.notes || ''}
                  onChange={(e) => setSupervisor({ ...supervisor, notes: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
