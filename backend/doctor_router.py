import re
from datetime import datetime, date, time, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Doctor, DoctorLicense, Patient, Service, WorkSchedule, TimeSlot,
    Appointment, MedicalRecord, Prescription, Medicine, AITestSession, AIDiagnosis
)
from auth import get_current_user
from pydantic import BaseModel

router = APIRouter(prefix="/api/doctor", tags=["Doctor Portal"])


# ── Pydantic Request Models ───────────────────────────
class ScheduleCreateRequest(BaseModel):
    work_date: str  # YYYY-MM-DD
    start_time: str # HH:MM
    end_time: str   # HH:MM

class PrescriptionItem(BaseModel):
    medicine_id: int
    dosage: str
    frequency: str
    duration_days: int
    instructions: Optional[str] = None

class ExamineRequest(BaseModel):
    chief_complaint: str
    diagnosis: str
    treatment_plan: str
    doctor_notes: Optional[str] = None
    prescriptions: List[PrescriptionItem]

class CompleteProfileRequest(BaseModel):
    license_number: str
    image_url: str
    issued_date: str  # YYYY-MM-DD
    expires_date: str  # YYYY-MM-DD


# ── Helper check ──────────────────────────────────────
def verify_doctor(current_user):
    if not isinstance(current_user, Doctor):
        raise HTTPException(status_code=403, detail="Chỉ bác sĩ mới truy cập được.")


# ── Endpoints ──────────────────────────────────────────
@router.post("/complete-profile")
def complete_profile(request: CompleteProfileRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_doctor(current_user)
    if not re.match(r"^\d{9,10}$", request.license_number):
        raise HTTPException(status_code=400, detail="Số chứng chỉ hành nghề phải là 9-10 chữ số.")

    try:
        iss_date = datetime.strptime(request.issued_date, "%Y-%m-%d").date()
        exp_date = datetime.strptime(request.expires_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Ngày cấp hoặc ngày hết hạn không hợp lệ.")

    lic = db.query(DoctorLicense).filter(DoctorLicense.doctor_id == current_user.id).first()
    if not lic:
        lic = DoctorLicense(doctor_id=current_user.id)
        db.add(lic)

    lic.license_number = request.license_number
    lic.image_url = request.image_url
    lic.issued_date = iss_date
    lic.expires_date = exp_date
    lic.status = "PENDING"
    
    current_user.is_verified = False
    db.commit()
    return {"message": "Đăng ký thông tin chứng chỉ thành công. Vui lòng chờ phê duyệt."}

@router.get("/schedules")
def get_schedules(
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_doctor(current_user)
    try:
        if from_date:
            start_dt = datetime.strptime(from_date, "%Y-%m-%d").date()
        else:
            start_dt = date.today()
            
        if to_date:
            end_dt = datetime.strptime(to_date, "%Y-%m-%d").date()
        else:
            end_dt = date.today() + timedelta(days=7)
    except ValueError:
        raise HTTPException(status_code=400, detail="Định dạng ngày không hợp lệ (YYYY-MM-DD).")
        
    schedules = (
        db.query(WorkSchedule)
        .filter(
            WorkSchedule.doctor_id == current_user.id,
            WorkSchedule.work_date.between(start_dt, end_dt)
        )
        .order_by(WorkSchedule.work_date.desc())
        .all()
    )
    return [
        {
            "id": s.id,
            "work_date": s.work_date.strftime("%Y-%m-%d"),
            "start_time": s.start_time.strftime("%H:%M"),
            "end_time": s.end_time.strftime("%H:%M"),
            "is_available": s.is_available,
            "cancel_status": s.cancel_status,
        }
        for s in schedules
    ]

@router.post("/schedules")
def create_schedule(request: ScheduleCreateRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_doctor(current_user)
    try:
        work_date = datetime.strptime(request.work_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Ngày không hợp lệ (YYYY-MM-DD).")

    try:
        start_t = datetime.strptime(request.start_time, "%H:%M").time()
        end_t = datetime.strptime(request.end_time, "%H:%M").time()
    except ValueError:
        raise HTTPException(status_code=400, detail="Giờ bắt đầu hoặc kết thúc không đúng định dạng HH:MM.")

    if start_t >= end_t:
        raise HTTPException(status_code=400, detail="Giờ bắt đầu phải trước giờ kết thúc.")

    # Check for existing schedule
    existing = db.query(WorkSchedule).filter_by(doctor_id=current_user.id, work_date=work_date).first()
    if existing:
        raise HTTPException(status_code=400, detail="Lịch làm việc cho ngày này đã tồn tại.")

    schedule = WorkSchedule(
        doctor_id=current_user.id,
        work_date=work_date,
        start_time=start_t,
        end_time=end_t,
        is_available=True,
        cancel_status="NONE"
    )
    db.add(schedule)
    db.flush()

    # Generate Slots incrementally by 30 mins
    start_dt = datetime.combine(work_date, start_t)
    end_dt = datetime.combine(work_date, end_t)
    curr_dt = start_dt
    while curr_dt + timedelta(minutes=30) <= end_dt:
        slot_start = curr_dt.time()
        slot_end = (curr_dt + timedelta(minutes=30)).time()
        db.add(TimeSlot(
            work_schedule_id=schedule.id,
            slot_start=slot_start,
            slot_end=slot_end,
            status="AVAILABLE",
        ))
        curr_dt += timedelta(minutes=30)

    db.commit()
    return {"message": "Tạo lịch làm việc thành công."}

@router.get("/appointments")
def get_doctor_appointments(
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_doctor(current_user)
    try:
        if from_date:
            start_dt = datetime.strptime(from_date, "%Y-%m-%d").date()
        else:
            start_dt = date.today()
            
        if to_date:
            end_dt = datetime.strptime(to_date, "%Y-%m-%d").date()
        else:
            end_dt = date.today() + timedelta(days=7)
    except ValueError:
        raise HTTPException(status_code=400, detail="Định dạng ngày không hợp lệ (YYYY-MM-DD).")

    appointments = (
        db.query(Appointment)
        .join(TimeSlot, Appointment.time_slot_id == TimeSlot.id)
        .join(WorkSchedule, TimeSlot.work_schedule_id == WorkSchedule.id)
        .filter(
            Appointment.doctor_id == current_user.id,
            WorkSchedule.work_date.between(start_dt, end_dt),
            WorkSchedule.room_id != None
        )
        .order_by(WorkSchedule.work_date.asc(), TimeSlot.slot_start.asc())
        .all()
    )

    items = []
    for appt in appointments:
        p = appt.patient
        dob_str = p.date_of_birth.strftime("%Y-%m-%d") if p.date_of_birth else None
        age = date.today().year - p.date_of_birth.year if p.date_of_birth else None

        # Get latest COMPLETED AI test session
        ai_session = (
            db.query(AITestSession)
            .join(Appointment, AITestSession.appointment_id == Appointment.id)
            .filter(Appointment.patient_id == p.id, AITestSession.status == "COMPLETED")
            .order_by(AITestSession.submitted_at.desc())
            .first()
        )
        ai_result = None
        if ai_session and ai_session.diagnoses:
            diag = ai_session.diagnoses[0]
            ai_result = {
                "session_id": ai_session.id,
                "condition_name": diag.condition_name,
                "confidence_score": diag.confidence_score,
                "severity_level": diag.severity_level,
                "recommendation": diag.recommendation,
                "all_probabilities": diag.raw_model_output,
                "image_url": ai_session.image_url,
                "gradcam_image": diag.gradcam_image,
            }

        items.append({
            "appointment_id": appt.id,
            "patient": {
                "id": p.id,
                "full_name": p.full_name,
                "email": p.email,
                "phone": p.phone,
                "gender": p.gender,
                "date_of_birth": dob_str,
                "age": age,
                "medical_history": p.medical_history,
            },
            "service_name": appt.service.name if appt.service else None,
            "status": appt.status,
            "slot_start": appt.time_slot.slot_start.strftime("%H:%M") if appt.time_slot else None,
            "slot_end": appt.time_slot.slot_end.strftime("%H:%M") if appt.time_slot else None,
            "work_date": appt.time_slot.work_schedule.work_date.strftime("%Y-%m-%d") if (appt.time_slot and appt.time_slot.work_schedule) else None,
            "notes": appt.notes,
            "latest_ai_result": ai_result,
        })
    return items

@router.post("/appointments/{appointment_id}/examine")
def examine_patient(appointment_id: int, request: ExamineRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_doctor(current_user)
    appt = db.query(Appointment).filter(Appointment.id == appointment_id, Appointment.doctor_id == current_user.id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Không tìm thấy lịch hẹn.")
    if appt.status == "EXAMINED":
        raise HTTPException(status_code=400, detail="Ca này đã khám xong.")

    record = MedicalRecord(
        appointment_id=appt.id,
        doctor_id=current_user.id,
        patient_id=appt.patient_id,
        chief_complaint=request.chief_complaint,
        diagnosis=request.diagnosis,
        treatment_plan=request.treatment_plan,
        doctor_notes=request.doctor_notes,
        examined_at=datetime.utcnow(),
    )
    db.add(record)
    db.flush()

    for item in request.prescriptions:
        med = db.query(Medicine).filter(Medicine.id == item.medicine_id, Medicine.is_active == True).first()
        if not med:
            raise HTTPException(status_code=400, detail=f"Thuốc ID {item.medicine_id} không tồn tại hoặc đã khóa.")
        db.add(Prescription(
            medical_record_id=record.id,
            medicine_id=item.medicine_id,
            dosage=item.dosage,
            frequency=item.frequency,
            duration_days=item.duration_days,
            instructions=item.instructions
        ))

    appt.status = "EXAMINED"
    db.commit()
    return {"message": "Lưu bệnh án thành công.", "record_id": record.id}

@router.get("/medicines")
def get_active_medicines(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_doctor(current_user)
    return db.query(Medicine).filter(Medicine.is_active == True).all()


@router.post("/schedules/{schedule_id}/request-cancel")
def request_schedule_cancel(schedule_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_doctor(current_user)
    ws = db.query(WorkSchedule).filter(WorkSchedule.id == schedule_id, WorkSchedule.doctor_id == current_user.id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Không tìm thấy lịch làm việc.")
    if ws.cancel_status != "NONE":
        raise HTTPException(status_code=400, detail="Yêu cầu hủy lịch đã được gửi hoặc xử lý.")
    
    ws.cancel_status = "PENDING"
    db.commit()
    return {"message": "Đã gửi yêu cầu hủy lịch làm việc."}
