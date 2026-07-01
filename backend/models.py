from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime,
    Date, Time, Text, ForeignKey, JSON, UniqueConstraint,
)
from sqlalchemy.orm import relationship
from database import Base


# 1. Admins
class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)


# 2. Staff Members
class StaffMember(Base):
    __tablename__ = "staff_members"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


# 3. Specialties
class Specialty(Base):
    __tablename__ = "specialties"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    description = Column(Text)
    is_active = Column(Boolean, default=True)

    doctors = relationship("Doctor", back_populates="specialty")
    services = relationship("Service", back_populates="specialty")


# 4. Doctors
class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String)
    specialty_id = Column(Integer, ForeignKey("specialties.id"), nullable=False)
    bio = Column(Text)
    avatar_url = Column(String)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    specialty = relationship("Specialty", back_populates="doctors")
    license = relationship("DoctorLicense", back_populates="doctor", uselist=False, cascade="all, delete-orphan")
    work_schedules = relationship("WorkSchedule", back_populates="doctor", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="doctor", cascade="all, delete-orphan")
    medical_records = relationship("MedicalRecord", back_populates="doctor", cascade="all, delete-orphan")


# 5. Doctor Licenses
class DoctorLicense(Base):
    __tablename__ = "doctor_licenses"

    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), unique=True, nullable=False)
    license_number = Column(String, nullable=False)
    image_url = Column(String)
    issued_date = Column(Date)
    expires_date = Column(Date)
    status = Column(String, default="PENDING")  # PENDING, APPROVED, REJECTED

    doctor = relationship("Doctor", back_populates="license")


# 6. Patients
class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String)
    date_of_birth = Column(Date)
    gender = Column(String)  # Nam, Nữ, Khác
    address = Column(String)
    medical_history = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    appointments = relationship("Appointment", back_populates="patient", cascade="all, delete-orphan")
    medical_records = relationship("MedicalRecord", back_populates="patient", cascade="all, delete-orphan")


# 7. Rooms
class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    location = Column(String)
    description = Column(Text)
    is_active = Column(Boolean, default=True)

    work_schedules = relationship("WorkSchedule", back_populates="room")


# 8. Services
class Service(Base):
    __tablename__ = "services"

    id = Column(Integer, primary_key=True, index=True)
    specialty_id = Column(Integer, ForeignKey("specialties.id"), nullable=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    price = Column(Float, nullable=False)
    is_active = Column(Boolean, default=True)

    specialty = relationship("Specialty", back_populates="services")
    appointments = relationship("Appointment", back_populates="service")


# 9. Work Schedules
class WorkSchedule(Base):
    __tablename__ = "work_schedules"

    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=True)
    work_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    is_available = Column(Boolean, default=True)
    cancel_status = Column(String, default="NONE")  # NONE, PENDING, APPROVED, REJECTED

    doctor = relationship("Doctor", back_populates="work_schedules")
    room = relationship("Room", back_populates="work_schedules")
    time_slots = relationship("TimeSlot", back_populates="work_schedule", cascade="all, delete-orphan")


# 10. Time Slots
class TimeSlot(Base):
    __tablename__ = "time_slots"

    id = Column(Integer, primary_key=True, index=True)
    work_schedule_id = Column(Integer, ForeignKey("work_schedules.id"), nullable=False)
    slot_start = Column(Time, nullable=False)
    slot_end = Column(Time, nullable=False)
    status = Column(String, default="AVAILABLE")  # AVAILABLE, BOOKED, BLOCKED

    __table_args__ = (
        UniqueConstraint("work_schedule_id", "slot_start"),
    )

    work_schedule = relationship("WorkSchedule", back_populates="time_slots")
    appointment = relationship("Appointment", back_populates="time_slot", uselist=False)


# 11. Appointments
class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    time_slot_id = Column(Integer, ForeignKey("time_slots.id"), unique=True, nullable=False)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=False)
    status = Column(String, default="PENDING")  # PENDING, CONFIRMED, EXAMINED, CANCELLED
    payment_status = Column(String, default="PENDING")  # PENDING, PAID
    notes = Column(Text)
    booked_at = Column(DateTime, default=datetime.utcnow)
    cancelled_reason = Column(Text)

    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")
    time_slot = relationship("TimeSlot", back_populates="appointment")
    service = relationship("Service", back_populates="appointments")
    medical_record = relationship("MedicalRecord", back_populates="appointment", uselist=False, cascade="all, delete-orphan")
    ai_test_session = relationship("AITestSession", back_populates="appointment", uselist=False, cascade="all, delete-orphan")


# 12. Medical Records
class MedicalRecord(Base):
    __tablename__ = "medical_records"

    id = Column(Integer, primary_key=True, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), unique=True, nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    chief_complaint = Column(Text)
    diagnosis = Column(Text)
    treatment_plan = Column(Text)
    doctor_notes = Column(Text)
    examined_at = Column(DateTime, default=datetime.utcnow)

    appointment = relationship("Appointment", back_populates="medical_record")
    doctor = relationship("Doctor", back_populates="medical_records")
    patient = relationship("Patient", back_populates="medical_records")
    prescriptions = relationship("Prescription", back_populates="medical_record", cascade="all, delete-orphan")


# 13. Medicines
class Medicine(Base):
    __tablename__ = "medicines"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    generic_name = Column(String)
    unit = Column(String)
    category = Column(String)
    is_active = Column(Boolean, default=True)


# 14. Prescriptions
class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    medical_record_id = Column(Integer, ForeignKey("medical_records.id"), nullable=False)
    medicine_id = Column(Integer, ForeignKey("medicines.id"), nullable=False)
    dosage = Column(String)
    frequency = Column(String)
    duration_days = Column(Integer)
    instructions = Column(Text)

    medical_record = relationship("MedicalRecord", back_populates="prescriptions")
    medicine = relationship("Medicine")


# 15. AI Test Sessions
class AITestSession(Base):
    __tablename__ = "ai_test_sessions"

    id = Column(Integer, primary_key=True, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), unique=True, nullable=True)
    image_url = Column(String)
    image_type = Column(String)
    status = Column(String, default="PENDING")  # PENDING, PROCESSING, COMPLETED, FAILED
    submitted_at = Column(DateTime, default=datetime.utcnow)
    result_at = Column(DateTime)

    appointment = relationship("Appointment", back_populates="ai_test_session")
    diagnoses = relationship("AIDiagnosis", back_populates="session", cascade="all, delete-orphan")


# 16. AI Diagnoses
class AIDiagnosis(Base):
    __tablename__ = "ai_diagnoses"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("ai_test_sessions.id"), nullable=False)
    condition_name = Column(String)
    confidence_score = Column(Float)
    severity_level = Column(String)  # NONE, LOW, MEDIUM, HIGH, CRITICAL
    recommendation = Column(Text)
    raw_model_output = Column(JSON)
    gradcam_image = Column(Text, nullable=True)

    session = relationship("AITestSession", back_populates="diagnoses")


