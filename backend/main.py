import os
import sqlite3
from datetime import date, time, timedelta
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

from database import engine, SessionLocal, Base
from models import (
    Admin, StaffMember, Doctor, DoctorLicense, Patient,
    Specialty, Room, Service, WorkSchedule, TimeSlot, Medicine
)
from auth import router as auth_router, get_password_hash
from ai_service import (
    predict_image, device, model,
    ALLOWED_CONTENT_TYPES, MAX_FILE_SIZE,
)
from ai_router import router as ai_test_router
from doctor_router import router as doctor_router
from admin_router import router as admin_router
from staff_router import router as staff_router
from patient_router import router as patient_router

load_dotenv()
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

app = FastAPI(
    title="Eye Clinic AI API",
    description="Diabetic Retinopathy classification API",
    version="2.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(ai_test_router)
app.include_router(doctor_router)
app.include_router(admin_router)
app.include_router(staff_router)
app.include_router(patient_router)

os.makedirs("uploads", exist_ok=True)
os.makedirs(os.path.join("uploads", "licenses"), exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


@app.on_event("startup")
def on_startup():
    db_file = "./eye_clinic.db"
    if os.path.exists(db_file):
        try:
            conn = sqlite3.connect(db_file)
            cursor = conn.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users';")
            if cursor.fetchone():
                conn.close()
                os.remove(db_file)
                print("[INFO] Old schema detected. Database dropped and recreated.")
            else:
                conn.close()
        except Exception as e:
            print(f"[WARNING] Database schema validation failed: {e}")

    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # 1. Seed Admin
        admin = db.query(Admin).filter(Admin.email == "admin@eyeclinic.com").first()
        if not admin:
            db.add(Admin(
                email="admin@eyeclinic.com",
                password_hash=get_password_hash("123456"),
                full_name="Administrator",
                phone="0123456789"
            ))
            db.commit()
            print("[OK] Seeded Admin.")

        # 2. Seed Staff
        staff = db.query(StaffMember).filter(StaffMember.email == "staff@eyeclinic.com").first()
        if not staff:
            db.add(StaffMember(
                email="staff@eyeclinic.com",
                password_hash=get_password_hash("123456"),
                full_name="Staff Member",
                phone="0987654321",
                is_active=True
            ))
            db.commit()
            print("[OK] Seeded Staff.")

        # 3. Seed Specialties
        spec_names = ["Võng mạc", "Glaucoma", "Khúc xạ", "Giác mạc", "Mắt trẻ em", "Thị thần kinh", "Phẫu thuật mắt", "Tổng quát"]
        for name in spec_names:
            if not db.query(Specialty).filter(Specialty.name == name).first():
                db.add(Specialty(name=name, description=f"Chuyên khoa {name}", is_active=True))
        db.commit()

        # 4. Seed Rooms
        rooms_data = [
            {"name": "Phòng 101", "location": "Tầng 1"},
            {"name": "Phòng 102", "location": "Tầng 1"},
            {"name": "Phòng 103", "location": "Tầng 1"},
            {"name": "Phòng 201", "location": "Tầng 2"},
            {"name": "Phòng 202", "location": "Tầng 2"},
            {"name": "Phòng 203", "location": "Tầng 2"},
        ]
        for room in rooms_data:
            if not db.query(Room).filter(Room.name == room["name"]).first():
                db.add(Room(
                    name=room["name"],
                    location=room["location"],
                    description=f"Phòng khám khu vực {room['location']}",
                    is_active=True
                ))
        db.commit()

        spec_map = {s.name: s.id for s in db.query(Specialty).all()}
        room_map = {r.name: r.id for r in db.query(Room).all()}

        # 5. Seed Doctors
        doc_a = db.query(Doctor).filter(Doctor.email == "bacsi.a@eyeclinic.com").first()
        if not doc_a:
            doc_a = Doctor(
                email="bacsi.a@eyeclinic.com",
                password_hash=get_password_hash("123456"),
                full_name="Nguyễn Văn A",
                phone="0912345678",
                specialty_id=spec_map["Võng mạc"],
                bio="Chuyên gia với hơn 15 năm kinh nghiệm trong chẩn đoán và điều trị bệnh võng mạc đái tháo đường.",
                is_verified=True
            )
            db.add(doc_a)
            db.flush()
            db.add(DoctorLicense(
                doctor_id=doc_a.id,
                license_number="1234567890",
                status="APPROVED",
                issued_date=date(2020, 1, 1),
                expires_date=date(2030, 1, 1)
            ))
            db.commit()
            print("[OK] Seeded Doctor A.")

        doc_b = db.query(Doctor).filter(Doctor.email == "bacsi.b@eyeclinic.com").first()
        if not doc_b:
            doc_b = Doctor(
                email="bacsi.b@eyeclinic.com",
                password_hash=get_password_hash("123456"),
                full_name="Trần Thị B",
                phone="0987654321",
                specialty_id=spec_map["Tổng quát"],
                bio="Bác sĩ chuyên khoa sâu về Glaucoma và đo nhãn áp kỹ thuật cao.",
                is_verified=True
            )
            db.add(doc_b)
            db.flush()
            db.add(DoctorLicense(
                doctor_id=doc_b.id,
                license_number="0987654321",
                status="APPROVED",
                issued_date=date(2020, 1, 1),
                expires_date=date(2030, 1, 1)
            ))
            db.commit()
            print("[OK] Seeded Doctor B.")

        # 6. Seed Services
        if db.query(Service).count() == 0:
            db.add_all([
                Service(name="Khám tổng quát mắt", specialty_id=spec_map["Tổng quát"], description="Khám mắt toàn diện, đo thị lực, phát hiện các bệnh lý khúc xạ và đục thủy tinh thể.", price=150000.0, is_active=True),
                Service(name="Sàng lọc võng mạc AI", specialty_id=spec_map["Võng mạc"], description="Chụp ảnh đáy mắt võng mạc và phân tích tổn thương Diabetic Retinopathy bằng AI.", price=300000.0, is_active=True),
                Service(name="Đo khúc xạ", specialty_id=spec_map["Khúc xạ"], description="Đo độ cận/viễn/loạn và tư vấn cắt kính thuốc chất lượng cao.", price=100000.0, is_active=True),
                Service(name="Đo nhãn áp", specialty_id=spec_map["Glaucoma"], description="Khám chuyên sâu phát hiện Glaucoma, đo nhãn áp và lên phác đồ điều trị.", price=120000.0, is_active=True),
                Service(name="Khám giác mạc", specialty_id=spec_map["Giác mạc"], description="Khám giác mạc.", price=200000.0, is_active=True),
                Service(name="Khám mắt trẻ em", specialty_id=spec_map["Mắt trẻ em"], description="Khám mắt trẻ em.", price=130000.0, is_active=True),
            ])
            db.commit()
            print("[OK] Seeded Services.")

        # 7. Seed Medicines
        if db.query(Medicine).count() == 0:
            db.add_all([
                Medicine(name="Tobradex", generic_name="Tobramycin+Dexamethasone", unit="Lọ", category="Thuốc nhỏ mắt", is_active=True),
                Medicine(name="Tears Natural", generic_name="Hydroxypropyl methylcellulose", unit="Lọ", category="Nước mắt nhân tạo", is_active=True),
                Medicine(name="Timolol 0.5%", generic_name="Timolol maleate", unit="Lọ", category="Thuốc hạ nhãn áp", is_active=True),
                Medicine(name="Vitamin A", generic_name="Retinol", unit="Viên", category="Vitamin & bổ sung", is_active=True),
                Medicine(name="Cravit 0.5%", generic_name="Levofloxacin", unit="Lọ", category="Kháng sinh", is_active=True),
            ])
            db.commit()
            print("[OK] Seeded Medicines.")

    finally:
        db.close()


@app.get("/health")
async def health_check():
    return {"status": "ok", "device": str(device)}


@app.post("/api/ai/predict")
async def predict(file: UploadFile = File(...)):
    if model is None:
        raise HTTPException(status_code=503, detail="AI model is not loaded.")
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Invalid file type. Only JPEG/PNG accepted.")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Maximum is 10 MB.")

    try:
        result = predict_image(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return result
