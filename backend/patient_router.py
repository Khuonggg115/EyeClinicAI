from datetime import datetime, date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from database import get_db
from models import (
    Patient, Specialty, Service, Doctor, WorkSchedule, TimeSlot,
    Appointment, MedicalRecord, Prescription, AITestSession, AIDiagnosis
)
from auth import get_current_user

router = APIRouter(prefix="/api/patient", tags=["Patient Portal"])


# ── Pydantic Request Models ───────────────────────────
class BookAppointmentRequest(BaseModel):
    doctor_id: int
    service_id: int
    time_slot_id: int
    notes: Optional[str] = None


# ── Helper check ──────────────────────────────────────
def verify_patient(current_user):
    if not isinstance(current_user, Patient):
        raise HTTPException(status_code=403, detail="Chỉ bệnh nhân mới thực hiện được.")


# ── Booking Flow Endpoints ───────────────────────────
@router.get("/specialties")
def get_specialties(db: Session = Depends(get_db)):
    return db.query(Specialty).filter(Specialty.is_active == True).all()

@router.get("/services")
def get_services(specialty_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Service).filter(Service.is_active == True)
    if specialty_id is not None:
        query = query.filter(Service.specialty_id == specialty_id)
    return query.all()

@router.get("/doctors")
def get_doctors(specialty_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Doctor).filter(Doctor.is_verified == True)
    if specialty_id is not None:
        query = query.filter(Doctor.specialty_id == specialty_id)
    doctors = query.all()
    return [
        {
            "id": d.id,
            "full_name": d.full_name,
            "specialty_name": d.specialty.name if d.specialty else None,
            "bio": d.bio,
            "avatar_url": d.avatar_url
        }
        for d in doctors
    ]

@router.get("/slots")
def get_slots(doctor_id: int, date_str: str, db: Session = Depends(get_db)):
    try:
        query_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Ngày không hợp lệ (YYYY-MM-DD).")

    schedule = (
        db.query(WorkSchedule)
        .filter(
            WorkSchedule.doctor_id == doctor_id,
            WorkSchedule.work_date == query_date,
            WorkSchedule.room_id != None,
            WorkSchedule.cancel_status != 'APPROVED'
        )
        .first()
    )
    if not schedule:
        return []

    slots = (
        db.query(TimeSlot)
        .filter(
            TimeSlot.work_schedule_id == schedule.id,
            TimeSlot.status != 'BLOCKED'
        )
        .order_by(TimeSlot.slot_start)
        .all()
    )

    vn_now = datetime.utcnow() + timedelta(hours=7)
    res = []
    for s in slots:
        status_val = s.status
        # Constraint check for today: slot must be > now + 30 mins
        if query_date == vn_now.date():
            slot_datetime = datetime.combine(query_date, s.slot_start)
            if slot_datetime <= vn_now + timedelta(minutes=30):
                status_val = "BLOCKED"  # Mark as blocked if time has passed or within 30m

        res.append({
            "id": s.id,
            "slot_start": s.slot_start.strftime("%H:%M"),
            "slot_end": s.slot_end.strftime("%H:%M"),
            "status": status_val
        })
    return res

@router.post("/appointments/book")
def book_appointment(request: BookAppointmentRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_patient(current_user)

    slot = db.query(TimeSlot).filter(TimeSlot.id == request.time_slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Khung giờ không tồn tại.")
    if slot.status != "AVAILABLE":
        raise HTTPException(status_code=400, detail="Khung giờ này không khả dụng.")

    schedule = slot.work_schedule
    if not schedule:
        raise HTTPException(status_code=404, detail="Lịch làm việc không hợp lệ.")
    if schedule.cancel_status == 'APPROVED':
        raise HTTPException(status_code=400, detail="Lịch làm việc của bác sĩ vào ngày này đã bị hủy.")

    # Time constraint for today's booking
    vn_now = datetime.utcnow() + timedelta(hours=7)
    if schedule.work_date == vn_now.date():
        slot_datetime = datetime.combine(schedule.work_date, slot.slot_start)
        if slot_datetime <= vn_now + timedelta(minutes=30):
            raise HTTPException(
                status_code=400,
                detail="Không thể đặt lịch này. Vui lòng chọn slot cách hiện tại ít nhất 30 phút."
            )

    # Constraint: one appointment per day per patient
    existing = (
        db.query(Appointment)
        .join(TimeSlot, Appointment.time_slot_id == TimeSlot.id)
        .join(WorkSchedule, TimeSlot.work_schedule_id == WorkSchedule.id)
        .filter(
            Appointment.patient_id == current_user.id,
            WorkSchedule.work_date == schedule.work_date,
            Appointment.status != "CANCELLED"
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Bạn đã có một lịch hẹn trong ngày này rồi."
        )

    # Mark slot as booked
    slot.status = "BOOKED"

    # Create Appointment
    appt = Appointment(
        patient_id=current_user.id,
        doctor_id=request.doctor_id,
        time_slot_id=slot.id,
        service_id=request.service_id,
        status="PENDING",  # Default is PENDING, confirmed by staff
        notes=request.notes,
        booked_at=datetime.utcnow()
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return {"message": "Đặt lịch hẹn thành công!", "appointment_id": appt.id}


# ── Patient Records & History ─────────────────────────
@router.get("/appointments")
def get_my_appointments(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_patient(current_user)
    appointments = (
        db.query(Appointment)
        .filter(Appointment.patient_id == current_user.id)
        .order_by(Appointment.booked_at.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "doctor_name": a.doctor.full_name,
            "specialty_name": a.doctor.specialty.name if a.doctor.specialty else None,
            "service_name": a.service.name,
            "price": a.service.price,
            "status": a.status,
            "payment_status": a.payment_status,
            "cancelled_reason": a.cancelled_reason,
            "work_date": a.time_slot.work_schedule.work_date.strftime("%Y-%m-%d") if (a.time_slot and a.time_slot.work_schedule) else None,
            "slot_start": a.time_slot.slot_start.strftime("%H:%M") if a.time_slot else None,
            "slot_end": a.time_slot.slot_end.strftime("%H:%M") if a.time_slot else None,
            "notes": a.notes
        }
        for a in appointments
    ]

@router.get("/medical-records")
def get_my_medical_records(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_patient(current_user)
    records = (
        db.query(MedicalRecord)
        .join(Appointment, MedicalRecord.appointment_id == Appointment.id)
        .filter(
            MedicalRecord.patient_id == current_user.id,
            Appointment.payment_status == 'PAID'
        )
        .order_by(MedicalRecord.examined_at.desc())
        .all()
    )
    res = []
    for r in records:
        rx_list = [
            {
                "medicine_name": rx.medicine.name,
                "generic_name": rx.medicine.generic_name,
                "unit": rx.medicine.unit,
                "dosage": rx.dosage,
                "frequency": rx.frequency,
                "duration_days": rx.duration_days,
                "instructions": rx.instructions
            }
            for rx in r.prescriptions
        ]
        res.append({
            "id": r.id,
            "doctor_name": r.doctor.full_name,
            "specialty_name": r.doctor.specialty.name if r.doctor.specialty else None,
            "examined_at": r.examined_at.strftime("%Y-%m-%d %H:%M"),
            "chief_complaint": r.chief_complaint,
            "diagnosis": r.diagnosis,
            "treatment_plan": r.treatment_plan,
            "doctor_notes": r.doctor_notes,
            "prescriptions": rx_list
        })
    return res

@router.get("/ai-results")
def get_my_ai_results(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_patient(current_user)
    sessions = (
        db.query(AITestSession)
        .join(Appointment, AITestSession.appointment_id == Appointment.id)
        .filter(
            Appointment.patient_id == current_user.id,
            AITestSession.status == "COMPLETED",
            Appointment.payment_status == 'PAID'
        )
        .order_by(AITestSession.submitted_at.desc())
        .all()
    )
    res = []
    for s in sessions:
        if s.diagnoses:
            diag = s.diagnoses[0]
            res.append({
                "session_id": s.id,
                "appointment_id": s.appointment_id,
                "submitted_at": s.submitted_at.strftime("%Y-%m-%d %H:%M"),
                "image_url": s.image_url,
                "condition_name": diag.condition_name,
                "confidence_score": diag.confidence_score,
                "severity_level": diag.severity_level,
                "recommendation": diag.recommendation,
                "gradcam_image": diag.gradcam_image
            })
    return res
