from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from database import get_db
from models import (
    StaffMember, Specialty, Room, Service, Medicine,
    WorkSchedule, Appointment
)
from auth import get_current_user

router = APIRouter(prefix="/api/staff", tags=["Staff Portal"])


# ── Pydantic Request Models ───────────────────────────
class AssignRoomRequest(BaseModel):
    room_id: int

class SpecialtyRequest(BaseModel):
    name: str
    description: Optional[str] = None
    is_active: Optional[bool] = True

class RoomRequest(BaseModel):
    name: str
    location: str
    description: Optional[str] = None
    is_active: Optional[bool] = True

class ServiceRequest(BaseModel):
    name: str
    specialty_id: Optional[int] = None
    description: Optional[str] = None
    price: float
    is_active: Optional[bool] = True

class MedicineRequest(BaseModel):
    name: str
    generic_name: Optional[str] = None
    unit: str
    category: str
    is_active: Optional[bool] = True


# ── Helper check ──────────────────────────────────────
def verify_staff(current_user):
    if not isinstance(current_user, StaffMember):
        raise HTTPException(status_code=403, detail="Yêu cầu quyền Nhân viên y tế.")


# ── Room Assignment & Appointment Confirmation ────────
@router.get("/schedules-without-room")
def get_schedules_without_room(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    schedules = db.query(WorkSchedule).filter(WorkSchedule.room_id == None, WorkSchedule.cancel_status != 'APPROVED').all()
    return [
        {
            "id": s.id,
            "doctor_name": s.doctor.full_name,
            "work_date": s.work_date.strftime("%Y-%m-%d"),
            "start_time": s.start_time.strftime("%H:%M"),
            "end_time": s.end_time.strftime("%H:%M")
        }
        for s in schedules
    ]

@router.put("/schedules/{schedule_id}/assign-room")
def assign_room(schedule_id: int, request: AssignRoomRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    ws = db.query(WorkSchedule).filter(WorkSchedule.id == schedule_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Không tìm thấy lịch làm việc.")
    
    room = db.query(Room).filter(Room.id == request.room_id).first()
    if not room or not room.is_active:
        raise HTTPException(status_code=400, detail="Phòng không tồn tại hoặc không hoạt động.")
    
    ws.room_id = request.room_id
    db.commit()
    return {"message": "Xếp phòng thành công."}

@router.put("/appointments/{appointment_id}/confirm")
def confirm_appointment(appointment_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Không tìm thấy lịch hẹn.")
    
    appt.status = "CONFIRMED"
    db.commit()
    return {"message": "Đã xác nhận lịch hẹn thành công."}

@router.get("/appointments")
def get_all_appointments(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    appts = db.query(Appointment).order_by(Appointment.booked_at.desc()).all()
    return [
        {
            "id": a.id,
            "patient_name": a.patient.full_name,
            "doctor_name": a.doctor.full_name,
            "service_name": a.service.name if a.service else None,
            "price": a.service.price if a.service else 0,
            "status": a.status,
            "payment_status": a.payment_status,
            "room_name": a.time_slot.work_schedule.room.name if (a.time_slot and a.time_slot.work_schedule and a.time_slot.work_schedule.room) else None,
            "work_date": a.time_slot.work_schedule.work_date.strftime("%Y-%m-%d") if (a.time_slot and a.time_slot.work_schedule) else None,
            "slot_start": a.time_slot.slot_start.strftime("%H:%M") if a.time_slot else None,
            "slot_end": a.time_slot.slot_end.strftime("%H:%M") if a.time_slot else None,
            "notes": a.notes
        }
        for a in appts
    ]


# ── CRUD Specialties ──────────────────────────────────
@router.get("/specialties")
def list_specialties(db: Session = Depends(get_db)):
    return db.query(Specialty).all()

@router.post("/specialties")
def create_specialty(request: SpecialtyRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    exist = db.query(Specialty).filter(Specialty.name == request.name).first()
    if exist:
        raise HTTPException(status_code=400, detail="Chuyên khoa đã tồn tại.")
    s = Specialty(name=request.name, description=request.description, is_active=request.is_active)
    db.add(s)
    db.commit()
    db.refresh(s)
    return s

@router.put("/specialties/{specialty_id}")
def update_specialty(specialty_id: int, request: SpecialtyRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    s = db.query(Specialty).filter(Specialty.id == specialty_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Không tìm thấy chuyên khoa.")
    
    exist = db.query(Specialty).filter(Specialty.name == request.name, Specialty.id != specialty_id).first()
    if exist:
        raise HTTPException(status_code=400, detail="Chuyên khoa khác trùng tên.")
        
    s.name = request.name
    s.description = request.description
    s.is_active = request.is_active
    db.commit()
    return s

@router.delete("/specialties/{specialty_id}")
def delete_specialty(specialty_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    s = db.query(Specialty).filter(Specialty.id == specialty_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Không tìm thấy chuyên khoa.")
    db.delete(s)
    db.commit()
    return {"message": "Đã xóa chuyên khoa."}


# ── CRUD Rooms ────────────────────────────────────────
@router.get("/rooms")
def list_rooms(db: Session = Depends(get_db)):
    return db.query(Room).all()

@router.post("/rooms")
def create_room(request: RoomRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    r = Room(name=request.name, location=request.location, description=request.description, is_active=request.is_active)
    db.add(r)
    db.commit()
    db.refresh(r)
    return r

@router.put("/rooms/{room_id}")
def update_room(room_id: int, request: RoomRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    r = db.query(Room).filter(Room.id == room_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Không tìm thấy phòng khám.")
    r.name = request.name
    r.location = request.location
    r.description = request.description
    r.is_active = request.is_active
    db.commit()
    return r

@router.delete("/rooms/{room_id}")
def delete_room(room_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    r = db.query(Room).filter(Room.id == room_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Không tìm thấy phòng khám.")
    db.delete(r)
    db.commit()
    return {"message": "Đã xóa phòng khám."}


# ── CRUD Services ─────────────────────────────────────
@router.get("/services")
def list_services(db: Session = Depends(get_db)):
    return db.query(Service).all()

@router.post("/services")
def create_service(request: ServiceRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    s = Service(
        name=request.name,
        specialty_id=request.specialty_id,
        description=request.description,
        price=request.price,
        is_active=request.is_active
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return s

@router.put("/services/{service_id}")
def update_service(service_id: int, request: ServiceRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    s = db.query(Service).filter(Service.id == service_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Không tìm thấy dịch vụ.")
    s.name = request.name
    s.specialty_id = request.specialty_id
    s.description = request.description
    s.price = request.price
    s.is_active = request.is_active
    db.commit()
    return s

@router.delete("/services/{service_id}")
def delete_service(service_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    s = db.query(Service).filter(Service.id == service_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Không tìm thấy dịch vụ.")
    db.delete(s)
    db.commit()
    return {"message": "Đã xóa dịch vụ."}


# ── CRUD Medicines ────────────────────────────────────
@router.get("/medicines")
def list_medicines(db: Session = Depends(get_db)):
    return db.query(Medicine).all()

@router.post("/medicines")
def create_medicine(request: MedicineRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    m = Medicine(
        name=request.name,
        generic_name=request.generic_name,
        unit=request.unit,
        category=request.category,
        is_active=request.is_active
    )
    db.add(m)
    db.commit()
    db.refresh(m)
    return m

@router.put("/medicines/{medicine_id}")
def update_medicine(medicine_id: int, request: MedicineRequest, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    m = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Không tìm thấy thuốc.")
    m.name = request.name
    m.generic_name = request.generic_name
    m.unit = request.unit
    m.category = request.category
    m.is_active = request.is_active
    db.commit()
    return m

@router.delete("/medicines/{medicine_id}")
def delete_medicine(medicine_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    m = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Không tìm thấy thuốc.")
    db.delete(m)
    db.commit()
    return {"message": "Đã xóa thuốc."}


# ── Payment Confirmation ──────────────────────────────
@router.put("/appointments/{appointment_id}/payment")
def confirm_payment(appointment_id: int, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Không tìm thấy lịch hẹn.")
    
    appt.payment_status = "PAID"
    db.commit()
    return {"message": "Đã xác nhận thanh toán thành công."}


# ── Room Availability Visual ──────────────────────────
@router.get("/room-availability")
def get_room_availability(from_date: str, to_date: str, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    verify_staff(current_user)
    try:
        start_dt = datetime.strptime(from_date, "%Y-%m-%d").date()
        end_dt = datetime.strptime(to_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Định dạng ngày không hợp lệ (YYYY-MM-DD).")
        
    rooms = db.query(Room).filter(Room.is_active == True).all()
    schedules = (
        db.query(WorkSchedule)
        .filter(WorkSchedule.work_date.between(start_dt, end_dt))
        .all()
    )
    
    res = []
    for r in rooms:
        r_schedules = []
        for s in schedules:
            if s.room_id == r.id:
                r_schedules.append({
                    "schedule_id": s.id,
                    "date": s.work_date.strftime("%Y-%m-%d"),
                    "doctor_name": s.doctor.full_name if s.doctor else None,
                    "start_time": s.start_time.strftime("%H:%M") if s.start_time else None,
                    "end_time": s.end_time.strftime("%H:%M") if s.end_time else None
                })
        res.append({
            "room_id": r.id,
            "room_name": r.name,
            "location": r.location,
            "schedules": r_schedules
        })
    return res
