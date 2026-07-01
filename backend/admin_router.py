import re
import os
import uuid
from datetime import datetime, date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Form, File, UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Admin, StaffMember, Doctor, DoctorLicense, Patient,
    Specialty, Room, Service, WorkSchedule, TimeSlot,
    Appointment, MedicalRecord, Prescription, AITestSession, AIDiagnosis
)
from auth import get_current_user, get_password_hash

router = APIRouter(prefix="/api/admin", tags=["Admin Portal"])


# ── Pydantic Request Models ───────────────────────────
from pydantic import BaseModel

class StaffCreateRequest(BaseModel):
    email: str
    password: str
    full_name: str
    phone: Optional[str] = None

class StaffUpdateRequest(BaseModel):
    full_name: str
    email: str
    phone: Optional[str] = None
    is_active: bool

class DoctorCreateRequest(BaseModel):
    email: str
    password: str
    full_name: str
    phone: Optional[str] = None
    specialty_id: int

class DoctorUpdateRequest(BaseModel):
    full_name: str
    email: str
    phone: Optional[str] = None
    specialty_id: int
    is_verified: bool

class PatientUpdateRequest(BaseModel):
    full_name: str
    email: str
    phone: Optional[str] = None
    gender: str
    date_of_birth: str  # YYYY-MM-DD
    address: Optional[str] = None
    medical_history: Optional[str] = None


# ── Helper: Check Email Uniqueness ────────────────────
def check_email_unique(email: str, db: Session, exclude_id: int = None, role: str = None) -> bool:
    # Check across all 4 tables
    q_admin = db.query(Admin).filter(Admin.email == email)
    q_staff = db.query(StaffMember).filter(StaffMember.email == email)
    q_doc = db.query(Doctor).filter(Doctor.email == email)
    q_pat = db.query(Patient).filter(Patient.email == email)

    if exclude_id is not None and role is not None:
        if role == "STAFF":
            q_staff = q_staff.filter(StaffMember.id != exclude_id)
        elif role == "DOCTOR":
            q_doc = q_doc.filter(Doctor.id != exclude_id)
        elif role == "PATIENT":
            q_pat = q_pat.filter(Patient.id != exclude_id)

    if q_admin.first() or q_staff.first() or q_doc.first() or q_pat.first():
        return False
    return True


# ── CRUD Staff Members ────────────────────────────────
@router.post("/staff", status_code=status.HTTP_201_CREATED)
def create_staff(request: StaffCreateRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    if not check_email_unique(request.email, db):
        raise HTTPException(status_code=400, detail="Email đã được sử dụng.")
    
    staff = StaffMember(
        email=request.email,
        password_hash=get_password_hash(request.password),
        full_name=request.full_name,
        phone=request.phone,
        is_active=True
    )
    db.add(staff)
    db.commit()
    db.refresh(staff)
    return staff

@router.get("/staff")
def list_staff(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    return db.query(StaffMember).all()

@router.put("/staff/{staff_id}")
def update_staff(staff_id: int, request: StaffUpdateRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    staff = db.query(StaffMember).filter(StaffMember.id == staff_id).first()
    if not staff:
        raise HTTPException(status_code=404, detail="Không tìm thấy nhân viên.")
    if not check_email_unique(request.email, db, exclude_id=staff_id, role="STAFF"):
        raise HTTPException(status_code=400, detail="Email đã được sử dụng.")
    
    staff.full_name = request.full_name
    staff.email = request.email
    staff.phone = request.phone
    staff.is_active = request.is_active
    db.commit()
    return staff

@router.delete("/staff/{staff_id}")
def delete_staff(staff_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    staff = db.query(StaffMember).filter(StaffMember.id == staff_id).first()
    if not staff:
        raise HTTPException(status_code=404, detail="Không tìm thấy nhân viên.")
    db.delete(staff)
    db.commit()
    return {"message": "Đã xóa nhân viên thành công."}


# ── CRUD Doctors ──────────────────────────────────────
@router.post("/create-doctor", status_code=status.HTTP_201_CREATED)
async def create_doctor(
    email: str = Form(...),
    password: str = Form(...),
    full_name: str = Form(...),
    phone: Optional[str] = Form(None),
    specialty_id: int = Form(...),
    license_number: str = Form(...),
    issued_date: str = Form(...),
    expires_date: str = Form(...),
    license_image: UploadFile = File(...),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    print(f"[CREATE DOCTOR] license={license_number}")
    try:
        if not isinstance(current_user, Admin):
            raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
        
        email = email.strip()
        full_name = full_name.strip()
        license_num_stripped = license_number.strip()
        
        print(f"[CREATE DOCTOR] email={email}, full_name={full_name}, stripped_license={license_num_stripped}")
        
        if not check_email_unique(email, db):
            raise HTTPException(status_code=400, detail="Email đã được sử dụng.")
        
        if not re.match(r"^\d{6,12}$", license_num_stripped):
            raise HTTPException(status_code=400, detail="Số chứng chỉ phải gồm 6-12 chữ số")

        try:
            iss_date = datetime.strptime(issued_date, "%Y-%m-%d").date()
            exp_date = datetime.strptime(expires_date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Ngày cấp hoặc ngày hết hạn không đúng định dạng YYYY-MM-DD.")

        # Validate image type
        ext = os.path.splitext(license_image.filename)[1].lower()
        if ext not in [".jpg", ".jpeg", ".png"]:
            raise HTTPException(status_code=400, detail="Chỉ chấp nhận file ảnh JPG, JPEG hoặc PNG.")

        # Validate file size
        contents = await license_image.read()
        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File quá lớn. Tối đa là 10MB.")
        await license_image.seek(0)

        # Save file
        filename = f"{uuid.uuid4()}{ext}"
        upload_dir = os.path.join("uploads", "licenses")
        os.makedirs(upload_dir, exist_ok=True)
        filepath = os.path.join(upload_dir, filename)
        print(f"[CREATE DOCTOR] Saving license image to {filepath}")
        with open(filepath, "wb") as buffer:
            buffer.write(contents)
        
        image_url = f"/uploads/licenses/{filename}"

        # Create doctor
        print("[CREATE DOCTOR] Creating Doctor record")
        doc = Doctor(
            email=email,
            password_hash=get_password_hash(password),
            full_name=full_name,
            phone=phone.strip() if phone else None,
            specialty_id=specialty_id,
            is_verified=True
        )
        db.add(doc)
        db.flush()

        # Create license
        print(f"[CREATE DOCTOR] Creating DoctorLicense record for doctor_id={doc.id}")
        lic = DoctorLicense(
            doctor_id=doc.id,
            license_number=license_num_stripped,
            image_url=image_url,
            issued_date=iss_date,
            expires_date=exp_date,
            status="APPROVED"
        )
        db.add(lic)
        db.commit()
        db.refresh(doc)
        print(f"[CREATE DOCTOR] Success: doctor_id={doc.id}")
        return doc
    except HTTPException as he:
        print(f"[CREATE DOCTOR] HTTPException occurred: {he.detail}")
        db.rollback()
        raise he
    except Exception as e:
        print(f"[CREATE DOCTOR] Unexpected error occurred: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctors")
def list_doctors(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    docs = db.query(Doctor).all()
    return [
        {
            "id": d.id,
            "full_name": d.full_name,
            "email": d.email,
            "phone": d.phone,
            "specialty_id": d.specialty_id,
            "specialty_name": d.specialty.name if d.specialty else None,
            "is_verified": d.is_verified,
            "bio": d.bio
        }
        for d in docs
    ]

@router.put("/doctors/{doctor_id}")
def update_doctor(doctor_id: int, request: DoctorUpdateRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    doc = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Không tìm thấy bác sĩ.")
    if not check_email_unique(request.email, db, exclude_id=doctor_id, role="DOCTOR"):
        raise HTTPException(status_code=400, detail="Email đã được sử dụng.")
    
    doc.full_name = request.full_name
    doc.email = request.email
    doc.phone = request.phone
    doc.specialty_id = request.specialty_id
    doc.is_verified = request.is_verified
    db.commit()
    return doc

@router.delete("/doctors/{doctor_id}")
def delete_doctor(doctor_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    doc = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Không tìm thấy bác sĩ.")
    
    # Cascade delete sequentially
    mr_ids = [mr.id for mr in doc.medical_records]
    if mr_ids:
        db.query(Prescription).filter(Prescription.medical_record_id.in_(mr_ids)).delete(synchronize_session=False)
    db.query(MedicalRecord).filter(MedicalRecord.doctor_id == doctor_id).delete(synchronize_session=False)
    
    appt_ids = [a.id for a in doc.appointments]
    if appt_ids:
        session_ids = [s.id for s in db.query(AITestSession).filter(AITestSession.appointment_id.in_(appt_ids)).all()]
        if session_ids:
            db.query(AIDiagnosis).filter(AIDiagnosis.session_id.in_(session_ids)).delete(synchronize_session=False)
            db.query(AITestSession).filter(AITestSession.appointment_id.in_(appt_ids)).delete(synchronize_session=False)
        db.query(Appointment).filter(Appointment.doctor_id == doctor_id).delete(synchronize_session=False)
        
    ws_ids = [w.id for w in doc.work_schedules]
    if ws_ids:
        db.query(TimeSlot).filter(TimeSlot.work_schedule_id.in_(ws_ids)).delete(synchronize_session=False)
        db.query(WorkSchedule).filter(WorkSchedule.doctor_id == doctor_id).delete(synchronize_session=False)
        
    if doc.license:
        db.delete(doc.license)
        
    db.delete(doc)
    db.commit()
    return {"message": "Đã xóa bác sĩ thành công."}


# ── CRUD Patients ─────────────────────────────────────
@router.get("/patients")
def list_patients(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    return db.query(Patient).all()

@router.put("/patients/{patient_id}")
def update_patient(patient_id: int, request: PatientUpdateRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    p = db.query(Patient).filter(Patient.id == patient_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Không tìm thấy bệnh nhân.")
    if not check_email_unique(request.email, db, exclude_id=patient_id, role="PATIENT"):
        raise HTTPException(status_code=400, detail="Email đã được sử dụng.")
    
    p.full_name = request.full_name
    p.email = request.email
    p.phone = request.phone
    p.gender = request.gender
    p.address = request.address
    p.medical_history = request.medical_history
    try:
        p.date_of_birth = datetime.strptime(request.date_of_birth, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Ngày sinh không đúng định dạng YYYY-MM-DD.")
    db.commit()
    return p

@router.delete("/patients/{patient_id}")
def delete_patient(patient_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    p = db.query(Patient).filter(Patient.id == patient_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Không tìm thấy bệnh nhân.")
    
    mr_ids = [mr.id for mr in p.medical_records]
    if mr_ids:
        db.query(Prescription).filter(Prescription.medical_record_id.in_(mr_ids)).delete(synchronize_session=False)
    db.query(MedicalRecord).filter(MedicalRecord.patient_id == patient_id).delete(synchronize_session=False)
    
    appt_ids = [a.id for a in p.appointments]
    if appt_ids:
        session_ids = [s.id for s in db.query(AITestSession).filter(AITestSession.appointment_id.in_(appt_ids)).all()]
        if session_ids:
            db.query(AIDiagnosis).filter(AIDiagnosis.session_id.in_(session_ids)).delete(synchronize_session=False)
            db.query(AITestSession).filter(AITestSession.appointment_id.in_(appt_ids)).delete(synchronize_session=False)
        db.query(Appointment).filter(Appointment.patient_id == patient_id).delete(synchronize_session=False)
        
    db.delete(p)
    db.commit()
    return {"message": "Đã xóa bệnh nhân thành công."}






# ── Dashboard Analytics ───────────────────────────────
@router.get("/dashboard")
def get_dashboard_stats(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    
    appt_count = db.query(Appointment).count()
    patient_count = db.query(Patient).count()
    doctor_count = db.query(Doctor).count()
    staff_count = db.query(StaffMember).count()
    
    # Revenue based on prices of CONFIRMED or EXAMINED appointments
    revenue = (
        db.query(func.sum(Service.price))
        .join(Appointment, Appointment.service_id == Service.id)
        .filter(Appointment.status.in_(["CONFIRMED", "EXAMINED"]))
        .scalar()
    ) or 0.0

    dr_distribution = {
        "NONE": db.query(AIDiagnosis).filter(AIDiagnosis.severity_level == "NONE").count(),
        "LOW": db.query(AIDiagnosis).filter(AIDiagnosis.severity_level == "LOW").count(),
        "MEDIUM": db.query(AIDiagnosis).filter(AIDiagnosis.severity_level == "MEDIUM").count(),
        "HIGH": db.query(AIDiagnosis).filter(AIDiagnosis.severity_level == "HIGH").count(),
        "CRITICAL": db.query(AIDiagnosis).filter(AIDiagnosis.severity_level == "CRITICAL").count(),
    }

    recent_appts = (
        db.query(Appointment)
        .order_by(Appointment.booked_at.desc())
        .limit(5)
        .all()
    )
    activities = [
        {
            "id": a.id,
            "patient_name": a.patient.full_name,
            "doctor_name": a.doctor.full_name,
            "service_name": a.service.name,
            "price": a.service.price,
            "status": a.status,
            "booked_at": a.booked_at.strftime("%Y-%m-%d %H:%M"),
        }
        for a in recent_appts
    ]

    return {
        "total_appointments": appt_count,
        "total_patients": patient_count,
        "total_doctors": doctor_count,
        "total_staff": staff_count,
        "total_revenue": revenue,
        "dr_distribution": dr_distribution,
        "recent_activities": activities
    }


# ── Doctor Schedule Cancel Approvals ──────────────────
@router.get("/schedules-pending-cancel")
def list_schedules_pending_cancel(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    
    schedules = (
        db.query(WorkSchedule)
        .filter(WorkSchedule.cancel_status == "PENDING")
        .order_by(WorkSchedule.work_date.asc())
        .all()
    )
    return [
        {
            "id": s.id,
            "doctor_id": s.doctor_id,
            "doctor_name": s.doctor.full_name,
            "work_date": s.work_date.strftime("%Y-%m-%d"),
            "start_time": s.start_time.strftime("%H:%M"),
            "end_time": s.end_time.strftime("%H:%M"),
            "cancel_status": s.cancel_status
        }
        for s in schedules
    ]

@router.post("/schedules/{schedule_id}/approve-cancel")
def approve_schedule_cancel(schedule_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    
    ws = db.query(WorkSchedule).filter(WorkSchedule.id == schedule_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Không tìm thấy lịch làm việc.")
    
    ws.cancel_status = "APPROVED"
    
    # Block slots and cancel appointments
    for slot in ws.time_slots:
        slot.status = "BLOCKED"
        if slot.appointment:
            slot.appointment.status = "CANCELLED"
            slot.appointment.cancelled_reason = "Bác sĩ hủy lịch"
            
    db.commit()
    return {"message": "Đã phê duyệt hủy lịch làm việc thành công."}

@router.post("/schedules/{schedule_id}/reject-cancel")
def reject_schedule_cancel(schedule_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Admin):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Admin.")
    
    ws = db.query(WorkSchedule).filter(WorkSchedule.id == schedule_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Không tìm thấy lịch làm việc.")
    
    ws.cancel_status = "REJECTED"
    db.commit()
    return {"message": "Đã từ chối yêu cầu hủy lịch."}
