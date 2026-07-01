import os
import re
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from jose import JWTError, jwt
from pydantic import BaseModel
from dotenv import load_dotenv
from database import get_db
from models import Admin, StaffMember, Doctor, Patient

load_dotenv()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "eyeclinic_secret_key_change_in_production")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "480"))

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


# ── Pydantic Schemas ───────────────────────────────────
class LoginRequest(BaseModel):
    email: str
    password: str


class PatientRegisterRequest(BaseModel):
    email: str
    password: str
    full_name: str
    phone: str
    date_of_birth: str = None
    gender: str = None  # Nam | Nữ | Khác
    address: str = None
    medical_history: str = None


# ── Helpers ────────────────────────────────────────────
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=JWT_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


# ── Auth dependency ────────────────────────────────────
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
):
    """Decode JWT and return the user row from appropriate table."""
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        role = payload.get("role")
        if user_id is None or role is None:
            raise HTTPException(status_code=401, detail="Token không hợp lệ.")
    except JWTError:
        raise HTTPException(status_code=401, detail="Token không hợp lệ hoặc đã hết hạn.")

    if role == "ADMIN":
        user = db.query(Admin).filter(Admin.id == user_id).first()
    elif role == "STAFF":
        user = db.query(StaffMember).filter(StaffMember.id == user_id).first()
        if user and not user.is_active:
            raise HTTPException(status_code=403, detail="Tài khoản nhân viên chưa được kích hoạt.")
    elif role == "DOCTOR":
        user = db.query(Doctor).filter(Doctor.id == user_id).first()
    elif role == "PATIENT":
        user = db.query(Patient).filter(Patient.id == user_id).first()
    else:
        raise HTTPException(status_code=401, detail="Vai trò người dùng không hợp lệ.")

    if not user:
        raise HTTPException(status_code=401, detail="Người dùng không tồn tại.")
    return user


# ── Endpoints ──────────────────────────────────────────
@router.post("/login")
def login(request: LoginRequest, db: Session = Depends(get_db)):
    # 1. Check Admin
    admin = db.query(Admin).filter(Admin.email == request.email).first()
    if admin and verify_password(request.password, admin.password_hash):
        access_token = create_access_token({
            "user_id": admin.id,
            "role": "ADMIN",
            "full_name": admin.full_name
        })
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "role": "ADMIN",
            "full_name": admin.full_name,
        }

    # 2. Check Staff Member
    staff = db.query(StaffMember).filter(StaffMember.email == request.email).first()
    if staff and verify_password(request.password, staff.password_hash):
        if not staff.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Tài khoản nhân viên chưa được kích hoạt.",
            )
        access_token = create_access_token({
            "user_id": staff.id,
            "role": "STAFF",
            "full_name": staff.full_name
        })
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "role": "STAFF",
            "full_name": staff.full_name,
        }

    # 3. Check Doctor
    doctor = db.query(Doctor).filter(Doctor.email == request.email).first()
    if doctor and verify_password(request.password, doctor.password_hash):
        access_token = create_access_token({
            "user_id": doctor.id,
            "role": "DOCTOR",
            "full_name": doctor.full_name,
            "is_verified": doctor.is_verified
        })
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "role": "DOCTOR",
            "full_name": doctor.full_name,
            "is_verified": doctor.is_verified,
        }

    # 4. Check Patient
    patient = db.query(Patient).filter(Patient.email == request.email).first()
    if patient and verify_password(request.password, patient.password_hash):
        access_token = create_access_token({
            "user_id": patient.id,
            "role": "PATIENT",
            "full_name": patient.full_name
        })
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "role": "PATIENT",
            "full_name": patient.full_name,
        }

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Email hoặc mật khẩu không đúng.",
    )


@router.post("/register/patient")
def register_patient(request: PatientRegisterRequest, db: Session = Depends(get_db)):
    # Check email uniqueness across all tables
    if (
        db.query(Admin).filter(Admin.email == request.email).first() or
        db.query(StaffMember).filter(StaffMember.email == request.email).first() or
        db.query(Doctor).filter(Doctor.email == request.email).first() or
        db.query(Patient).filter(Patient.email == request.email).first()
    ):
        raise HTTPException(status_code=400, detail="Email đã được sử dụng.")

    if len(request.password) < 8:
        raise HTTPException(status_code=400, detail="Mật khẩu phải có ít nhất 8 ký tự.")

    dob = None
    if request.date_of_birth:
        try:
            dob = datetime.strptime(request.date_of_birth, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Ngày sinh không hợp lệ (YYYY-MM-DD).")

    patient = Patient(
        email=request.email,
        password_hash=get_password_hash(request.password),
        full_name=request.full_name,
        phone=request.phone,
        date_of_birth=dob,
        gender=request.gender,
        address=request.address,
        medical_history=request.medical_history,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)

    return {"message": "Đăng ký thành công", "user_id": patient.id}
