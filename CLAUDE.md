# CLAUDE.md — Eye Clinic AI System v2.3
> Đọc file này trước khi làm bất cứ điều gì. Đây là luật tối cao của dự án.

---

## LAYER 1 — DIRECTIVES (Chỉ đạo chung)

### Tech Stack — KHÔNG được tự ý thay đổi

| Tầng | Công nghệ | Ghi chú |
|------|-----------|---------|
| Frontend | React + Vite + TailwindCSS + react-router-dom + axios | Vite làm bundler |
| Backend | FastAPI (Python 3.11) + uvicorn | Chạy port 8000 |
| AI Model | PyTorch — ConvNeXt Tiny + GradCAM++ | File .pth có sẵn |
| Auth | JWT (python-jose) | KHÔNG Firebase |
| Database | SQLite + SQLAlchemy | File eye_clinic.db, local |
| Deploy | Không cần | Chạy local máy tính |

> ⚠️ Python 3.11: `py -3.11 -m venv venv`

### 4 Roles độc lập (KHÔNG kế thừa từ bảng users)

| Role | Bảng riêng | Tạo bởi | Trang đăng ký |
|------|-----------|---------|---------------|
| ADMIN | admins | Seed sẵn | Không |
| STAFF | staff_members | Admin | Không |
| DOCTOR | doctors | Admin (2 bước) | Không |
| PATIENT | patients | Tự | /register |

### Authentication Rules

#### ADMIN — Seed sẵn
- Không có đăng ký.
- Seed: email=`admin@eyeclinic.com`, password=`123456`
- Đăng nhập → `/admin/dashboard`

#### STAFF — Admin tạo, không đăng ký công khai
- Admin tạo trong trang Quản lý.
- Form: email, full_name, phone, password tạm.
- Đăng nhập → `/staff/dashboard`

#### DOCTOR — Admin tạo, upload chứng chỉ khi tạo
- **Admin tạo Doctor** (1 bước duy nhất):
  - Form: email, full_name, phone, specialty_id, password tạm
  - Upload ảnh chứng chỉ hành nghề (multipart/form-data)
  - Nhập license_number (9–10 chữ số)
  - issued_date, expires_date
  - System tạo doctor + doctor_license, MẶC ĐỊNH set `is_verified = True` và `status = APPROVED`.

- **Doctor login**:
  - Đăng nhập thành công → redirect thẳng vào `/doctor/dashboard` (Dùng được ngay, không qua bước chờ duyệt).

#### PATIENT — Tự đăng ký, dùng ngay
- **Trang đăng ký công khai duy nhất**: `/register`
- Form: full_name, email, password (≥8 ký tự), phone, date_of_birth, gender (Nam/Nữ/Khác)
- Đăng ký xong → dùng được ngay
- Đăng nhập → `/patient/dashboard`

#### Trang Login chung `/login`
- Form: email + password
- Trả JWT: `{ user_id, role, full_name }`
- Redirect:
  - ADMIN  → `/admin/dashboard`
  - STAFF  → `/staff/dashboard`
  - DOCTOR → `/doctor/pending` (chưa verified) | `/doctor/dashboard` (đã verified)
  - PATIENT → `/patient/dashboard`

### Quy tắc bắt buộc
- Mỗi file ≤ 300 dòng. Tách component nếu vượt.
- API call: try/catch + loading state + Optional Chaining (`?.`) khi render data.
- KHÔNG hardcode API URL → dùng .env
- AI kết quả: disclaimer "chỉ mang tính tham khảo"
- Upload: jpg/png only, ≤ 10MB
- Đặt lịch hôm nay: slot > now + 30 phút
- Chỉ DOCTOR tạo AI session
- Doctor chỉ thấy lịch hẹn khi work_schedule đã có room_id (Staff đã xếp phòng)
- Patient chỉ xem medical_records và AI results khi appointment.payment_status = 'PAID'

---

## LAYER 2 — ORCHESTRATION (Kiến trúc & Quan hệ)

### Database Schema (SQLite — SQLAlchemy ORM)

```
admins
  (id, email, password_hash, full_name, phone, created_at)

staff_members
  (id, email, password_hash, full_name, phone, is_active, created_at)

specialties
  (id, name, description, is_active)

doctors
  (id, email, password_hash, full_name, phone,
   specialty_id FK→specialties,
   bio, avatar_url, is_verified, created_at)
  -- is_verified mặc định là True khi Admin tạo

doctor_licenses
  (id, doctor_id FK→doctors UNIQUE,
   license_number, image_url,
   issued_date, expires_date, status)
  -- status mặc định là 'APPROVED'
  -- Admin upload ảnh khi tạo Doctor

patients
  (id, email, password_hash, full_name, phone,
   date_of_birth, gender, address, medical_history, created_at)
  gender ∈ ['Nam', 'Nữ', 'Khác']

rooms
  (id, name, location, description, is_active)

services
  (id, specialty_id FK→specialties nullable,
   name, description, price, is_active)

work_schedules
  (id, doctor_id FK→doctors, room_id FK→rooms nullable,
   work_date, start_time, end_time, is_available,
   cancel_status)
  cancel_status ∈ ['NONE', 'PENDING', 'APPROVED', 'REJECTED']
  -- NONE: bình thường
  -- PENDING: bác sĩ yêu cầu hủy, chờ Admin duyệt
  -- APPROVED: Admin duyệt hủy → cascade cancel appointments
  -- REJECTED: Admin từ chối hủy, lịch vẫn giữ nguyên
  -- room_id = null: chưa xếp phòng (Doctor chưa thấy lịch hẹn)

time_slots
  (id, work_schedule_id FK→work_schedules,
   slot_start, slot_end, status)
  status ∈ ['AVAILABLE', 'BOOKED', 'BLOCKED']
  UNIQUE(work_schedule_id, slot_start)

appointments
  (id, patient_id FK→patients, doctor_id FK→doctors,
   time_slot_id FK→time_slots UNIQUE,
   service_id FK→services,
   status, payment_status, notes, booked_at, cancelled_reason)
  status         ∈ ['PENDING','CONFIRMED','EXAMINED','CANCELLED']
  payment_status ∈ ['PENDING', 'PAID']
  -- payment_status mặc định: 'PENDING'
  -- Staff xác nhận thanh toán → 'PAID'
  -- Patient chỉ xem medical_records + AI results khi payment_status = 'PAID'

medical_records
  (id, appointment_id FK→appointments UNIQUE,
   doctor_id FK→doctors, patient_id FK→patients,
   chief_complaint, diagnosis, treatment_plan,
   doctor_notes, examined_at)

medicines
  (id, name, generic_name, unit, category, is_active)
  unit ∈ ['Viên','Viên nang','Gói','Lọ','Ống','Chai',
           'Tuýp','ml','mg','Miếng dán']
  category ∈ ['Thuốc nhỏ mắt','Thuốc mỡ tra mắt','Kháng sinh',
               'Kháng viêm','Kháng histamine','Vitamin & bổ sung',
               'Thuốc hạ nhãn áp','Thuốc giãn đồng tử',
               'Nước mắt nhân tạo','Thuốc uống','Khác']

prescriptions
  (id, medical_record_id FK→medical_records,
   medicine_id FK→medicines,
   dosage, frequency, duration_days, instructions)

ai_test_sessions
  (id, appointment_id FK→appointments UNIQUE,
   image_url, image_type, status, submitted_at, result_at)
  status ∈ ['PENDING','PROCESSING','COMPLETED','FAILED']
  -- Nối CHỈ vào appointment → suy ra doctor_id, patient_id

ai_diagnoses
  (id, session_id FK→ai_test_sessions,
   condition_name, confidence_score, severity_level,
   recommendation, raw_model_output JSON, gradcam_image TEXT)
  severity_level ∈ ['NONE','LOW','MEDIUM','HIGH','CRITICAL']
```

### Seed Data

```python
# 1. Admin
{ email: "admin@eyeclinic.com", password: bcrypt("123456") }

# 2. Staff mẫu
{ email: "staff@eyeclinic.com", password: bcrypt("123456"), is_active: True }

# 3. Specialties (8)
["Võng mạc", "Glaucoma", "Khúc xạ", "Giác mạc",
 "Mắt trẻ em", "Thị thần kinh", "Phẫu thuật mắt", "Tổng quát"]

# 4. Rooms (6)
[
  { name: "Phòng 101", location: "Tầng 1" },
  { name: "Phòng 102", location: "Tầng 1" },
  { name: "Phòng 103", location: "Tầng 1" },
  { name: "Phòng 201", location: "Tầng 2" },
  { name: "Phòng 202", location: "Tầng 2" },
  { name: "Phòng 203", location: "Tầng 2" },
]

# 5. Services
[
  { name: "Khám tổng quát mắt",   specialty: "Tổng quát",  price: 150000 },
  { name: "Sàng lọc võng mạc AI", specialty: "Võng mạc",   price: 300000 },
  { name: "Đo khúc xạ",           specialty: "Khúc xạ",    price: 100000 },
  { name: "Đo nhãn áp",           specialty: "Glaucoma",   price: 120000 },
  { name: "Khám giác mạc",        specialty: "Giác mạc",   price: 200000 },
  { name: "Khám mắt trẻ em",      specialty: "Mắt trẻ em", price: 130000 },
]

# 6. Medicines
[
  { name: "Tobradex",      generic: "Tobramycin+Dexamethasone",
    unit: "Lọ",   category: "Thuốc nhỏ mắt" },
  { name: "Tears Natural", generic: "Hydroxypropyl methylcellulose",
    unit: "Lọ",   category: "Nước mắt nhân tạo" },
  { name: "Timolol 0.5%",  generic: "Timolol maleate",
    unit: "Lọ",   category: "Thuốc hạ nhãn áp" },
  { name: "Vitamin A",     generic: "Retinol",
    unit: "Viên", category: "Vitamin & bổ sung" },
  { name: "Cravit 0.5%",   generic: "Levofloxacin",
    unit: "Lọ",   category: "Kháng sinh" },
]

# 7. Doctors mẫu (verified, để test ngay)
{
  email: "bacsi.a@eyeclinic.com", password: bcrypt("123456"),
  specialty: "Võng mạc", is_verified: True,
  license: { license_number: "1234567890", status: "APPROVED" }
}
{
  email: "bacsi.b@eyeclinic.com", password: bcrypt("123456"),
  specialty: "Tổng quát", is_verified: True,
  license: { license_number: "0987654321", status: "APPROVED" }
}
# KHÔNG seed work_schedules tự động
# Doctor tự tạo lịch qua giao diện
```

### Business Constraints

**Lịch khám:**
- Khung giờ: 08:00–12:00, 13:00–17:00, slot 30 phút.
- 1 bác sĩ, 1 slot → 1 bệnh nhân max (`time_slot_id` UNIQUE).
- Bệnh nhân không đặt 2 lịch trùng giờ cùng ngày.
- Đặt lịch hôm nay: slot > now + 30 phút.
- Patient chỉ thấy slots của work_schedule đã có room_id.

**Workflow Staff → Doctor:**
- Doctor chỉ thấy appointments khi `work_schedule.room_id IS NOT NULL`.
- Staff gán phòng → số phòng hiển thị rõ trong màn hình xác nhận lịch hẹn.

**Workflow Staff → Patient:**
- Patient chỉ xem `medical_records` và `ai_diagnoses` khi `appointment.payment_status = 'PAID'`.
- Staff xác nhận thanh toán qua `PUT /api/staff/appointments/{id}/payment`.

**Hủy lịch bác sĩ:**
- Doctor KHÔNG được tự xóa lịch đã tạo.
- Doctor bấm "Yêu cầu hủy" → `work_schedule.cancel_status = 'PENDING'`.
- Admin duyệt tab "Duyệt yêu cầu nghỉ":
  - APPROVE → `cancel_status = 'APPROVED'`
             → các `time_slots` trong schedule → status = `BLOCKED`
             → các `appointments` liên quan → status = `CANCELLED`,
               `cancelled_reason = "Bác sĩ hủy lịch"`
             → Patient thấy thông báo hủy trong dashboard
  - REJECT  → `cancel_status = 'REJECTED'`, lịch giữ nguyên.

**Doctor tạo lịch:**
- Doctor TỰ chọn ngày và giờ (KHÔNG auto-generate).
- System tự tạo time_slots 30 phút trong khung giờ đã chọn.
- View lịch: Date Range mặc định [Hôm nay → Hôm nay + 7 ngày].
- Có DatePicker để đổi khoảng thời gian tùy ý.
- Hiển thị cả lịch sử khám ngày đã qua nếu nằm trong khoảng chọn.

### AI Model Specification
- **File**: `best_stage04_OB_0_7_seed_42.pth`
- **Architecture**: ConvNeXt Tiny (timm)
- **Input**: RGB 224×224, normalize mean=[0.485,0.456,0.406] std=[0.229,0.224,0.225]
- **Output**:

  | Class | Tên | Severity |
  |-------|-----|----------|
  | 0 | No DR — Bình thường | NONE |
  | 1 | Mild DR — Nhẹ | LOW |
  | 2 | Moderate DR — Trung bình | MEDIUM |
  | 3 | Severe DR — Nặng | HIGH |
  | 4 | Proliferative DR — Tăng sinh | CRITICAL |

- **GradCAM++**: target `model.stages[-1]`, base64 PNG overlay

---

## LAYER 3 — EXECUTION

### Checklist Backend
- [ ] `models.py` — thêm `cancel_status` vào `work_schedules`,
                     thêm `payment_status` vào `appointments`
- [ ] `admin_router.py`:
  - Tạo Doctor: multipart/form-data (có upload license_image)
  - Tab "Duyệt yêu cầu nghỉ": fetch `work_schedules` có `cancel_status=PENDING`
  - POST `/api/admin/schedules/{id}/approve-cancel` → cascade
  - POST `/api/admin/schedules/{id}/reject-cancel`
- [ ] `staff_router.py`:
  - PUT `/api/staff/appointments/{id}/payment` → `payment_status = 'PAID'`
  - Màn hình xếp phòng: hiển thị Room Availability theo date range
  - Khi xếp phòng: hiển thị số phòng trong màn hình xác nhận lịch
  - FIX: fetch services dùng `?.` và try/catch tránh crash
- [ ] `doctor_router.py`:
  - POST `/api/doctor/schedules` → Doctor tự chọn ngày + giờ (không auto 7 ngày)
  - GET `/api/doctor/schedules?from=DATE&to=DATE` → date range
  - GET `/api/doctor/appointments?from=DATE&to=DATE`
    → chỉ trả appointments có `work_schedule.room_id IS NOT NULL`
  - POST `/api/doctor/schedules/{id}/request-cancel`
    → `cancel_status = 'PENDING'` (không xóa)
- [ ] `patient_router.py`:
  - GET `/api/patient/medical-records` → chỉ trả nếu `payment_status = 'PAID'`
  - GET `/api/patient/ai-results` → chỉ trả nếu `payment_status = 'PAID'`

### Checklist Frontend
- [ ] Admin: Modal "Thêm bác sĩ" có field upload license_image
- [ ] Admin: Tab đổi từ "Duyệt tài khoản" → "Duyệt yêu cầu nghỉ"
- [ ] Staff: Nút "Xác nhận thanh toán" trong dashboard lịch hẹn
- [ ] Staff: Màn hình Room Availability (lọc theo date range, visual trống/bận)
- [ ] Staff: Sau khi xếp phòng → hiện số phòng trong phần xác nhận lịch
- [ ] Doctor: Form tạo lịch → Doctor tự chọn ngày + giờ bắt đầu/kết thúc
- [ ] Doctor: View lịch dạng Date Range [Today → Today+7], có DatePicker
- [ ] Doctor: Nút "Yêu cầu hủy lịch" thay vì xóa
- [ ] Patient: Hồ sơ & AI results → hiện thông báo "Chưa thanh toán" nếu PENDING
- [ ] Patient: Appointment bị hủy → hiện thông báo "Bác sĩ hủy lịch"

---

## API Contract

### Auth
```
POST /api/auth/login
POST /api/auth/register/patient
```

### Admin (`/api/admin/...`)
```
GET  /dashboard
CRUD /staff
POST /create-doctor  (multipart: email, full_name, phone, specialty_id,
                       password, license_number, license_image,
                       issued_date, expires_date)
GET  /schedules-pending-cancel   ← "Duyệt yêu cầu nghỉ"
POST /schedules/{id}/approve-cancel  → cascade BLOCKED + CANCELLED
POST /schedules/{id}/reject-cancel
CRUD /doctors, /patients, /staff
```

### Staff (`/api/staff/...`)
```
GET  /schedules-without-room
PUT  /schedules/{id}/assign-room { room_id }
GET  /appointments?date=YYYY-MM-DD        ← hiện số phòng
PUT  /appointments/{id}/confirm           ← PENDING → CONFIRMED
PUT  /appointments/{id}/payment           ← payment_status → PAID  ← MỚI
GET  /room-availability?from=DATE&to=DATE ← MỚI
CRUD /services, /medicines, /specialties, /rooms
```

### Doctor (`/api/doctor/...`)
```
POST /schedules { work_date, start_time, end_time }
  → auto tạo time_slots 30 phút, room_id = null
GET  /schedules?from=DATE&to=DATE
POST /schedules/{id}/request-cancel   ← MỚI (cancel_status → PENDING)
GET  /appointments?from=DATE&to=DATE
  → CHỈ trả appointments có work_schedule.room_id IS NOT NULL
POST /appointments/{id}/examine { chief_complaint, diagnosis,
                                   treatment_plan, prescriptions[] }
GET  /medicines
POST /ai/test { file, appointment_id }
GET  /ai/history/{patient_id}
```

### Patient (`/api/patient/...`)
```
GET /specialties
GET /services?specialty_id=X
GET /doctors?specialty_id=X
GET /slots?doctor_id=X&date=YYYY-MM-DD
  → CHỈ slots của work_schedule đã có room_id
POST /appointments/book { doctor_id, time_slot_id, service_id, notes }
  → Validate: slot > now+30p nếu cùng ngày
GET /appointments                         ← hiện thông báo nếu bị hủy
GET /medical-records                      ← chỉ trả nếu payment_status=PAID
GET /ai-results                           ← chỉ trả nếu payment_status=PAID
```

---

## .env

### backend/.env
```
DATABASE_URL=sqlite:///./eye_clinic.db
MODEL_PATH=./best_stage04_OB_0_7_seed_42.pth
IMG_SIZE=224
JWT_SECRET_KEY=eyeclinic_secret_key_change_in_production
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=480
ALLOWED_ORIGINS=http://localhost:5173
UPLOAD_DIR=./uploads
```

### frontend/.env
```
VITE_API_URL=http://localhost:8000
```

---

## Chạy
```bash
cd backend && venv\Scripts\activate && uvicorn main:app --reload --port 8000
cd frontend && npm run dev
# http://localhost:5173
```

## Tài khoản mặc định

| Role | Email | Password | Ghi chú |
|------|-------|----------|---------|
| Admin | admin@eyeclinic.com | 123456 | Seed sẵn |
| Staff | staff@eyeclinic.com | 123456 | Seed sẵn |
| Doctor A | bacsi.a@eyeclinic.com | 123456 | Võng mạc, verified |
| Doctor B | bacsi.b@eyeclinic.com | 123456 | Tổng quát, verified |
| Patient | Tự đăng ký tại /register | Tự đặt | Dùng ngay |
