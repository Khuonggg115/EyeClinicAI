import os
from datetime import datetime
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form
from sqlalchemy.orm import Session
from database import get_db
from models import Doctor, Patient, Appointment, AITestSession, AIDiagnosis
from auth import get_current_user
from ai_service import predict_image, ALLOWED_CONTENT_TYPES, MAX_FILE_SIZE

router = APIRouter(prefix="/api/ai", tags=["AI Diagnosis"])

UPLOAD_DIR = "./uploads/ai_tests"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/test")
async def run_ai_test(
    appointment_id: int = Form(...),
    file: UploadFile = File(...),
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not isinstance(current_user, Doctor):
        raise HTTPException(status_code=403, detail="Chỉ bác sĩ mới được thực hiện phân tích AI.")

    appt = db.query(Appointment).filter(Appointment.id == appointment_id, Appointment.doctor_id == current_user.id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Không tìm thấy lịch hẹn hợp lệ cho bác sĩ này.")

    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Chỉ chấp nhận ảnh định dạng JPG hoặc PNG.")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File ảnh vượt quá giới hạn 10 MB.")

    ext = "jpg" if file.content_type == "image/jpeg" else "png"
    filename = f"appt_{appt.id}_{int(datetime.utcnow().timestamp())}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(contents)

    # Re-use or create test session for this appointment (1-to-1)
    session = db.query(AITestSession).filter(AITestSession.appointment_id == appt.id).first()
    if not session:
        session = AITestSession(
            appointment_id=appt.id,
            image_url=f"/uploads/ai_tests/{filename}",
            image_type=file.content_type,
            status="PROCESSING",
            submitted_at=datetime.utcnow()
        )
        db.add(session)
        db.flush()
    else:
        session.image_url = f"/uploads/ai_tests/{filename}"
        session.image_type = file.content_type
        session.status = "PROCESSING"
        session.submitted_at = datetime.utcnow()

    try:
        result = predict_image(contents)
    except Exception as e:
        session.status = "FAILED"
        db.commit()
        raise HTTPException(status_code=500, detail=f"Lỗi phân tích mô hình AI: {str(e)}")

    # Clear old diagnoses for this session
    db.query(AIDiagnosis).filter(AIDiagnosis.session_id == session.id).delete()

    diagnosis = AIDiagnosis(
        session_id=session.id,
        condition_name=result["condition_name"],
        confidence_score=result["confidence_score"],
        severity_level=result["severity_level"],
        recommendation=result["recommendation"],
        raw_model_output=result["all_probabilities"],
        gradcam_image=result.get("gradcam_image")
    )
    db.add(diagnosis)
    
    session.status = "COMPLETED"
    session.result_at = datetime.utcnow()
    db.commit()
    db.refresh(session)

    return {
        "session_id": session.id,
        "appointment_id": appt.id,
        "predicted_class": result["predicted_class"],
        "condition_name": result["condition_name"],
        "confidence_score": result["confidence_score"],
        "severity_level": result["severity_level"],
        "recommendation": result["recommendation"],
        "all_probabilities": result["all_probabilities"],
        "gradcam_image": result.get("gradcam_image"),
        "image_url": session.image_url,
        "submitted_at": session.submitted_at.strftime("%Y-%m-%d %H:%M:%S")
    }


@router.get("/history/{patient_id}")
def get_patient_ai_history(patient_id: int, current_user = Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Doctor):
        raise HTTPException(status_code=403, detail="Chỉ bác sĩ mới xem được lịch sử AI của bệnh nhân.")

    sessions = (
        db.query(AITestSession)
        .join(Appointment, AITestSession.appointment_id == Appointment.id)
        .filter(Appointment.patient_id == patient_id, AITestSession.status == "COMPLETED")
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
                "submitted_at": s.submitted_at.strftime("%Y-%m-%d %H:%M:%S"),
                "image_url": s.image_url,
                "condition_name": diag.condition_name,
                "confidence_score": diag.confidence_score,
                "severity_level": diag.severity_level,
                "recommendation": diag.recommendation,
                "gradcam_image": diag.gradcam_image
            })
    return res


@router.get("/history")
def get_my_ai_history(current_user = Depends(get_current_user), db: Session = Depends(get_db)):
    if not isinstance(current_user, Patient):
        raise HTTPException(status_code=403, detail="Chỉ bệnh nhân mới truy cập được lịch sử AI của chính mình.")

    sessions = (
        db.query(AITestSession)
        .join(Appointment, AITestSession.appointment_id == Appointment.id)
        .filter(
            Appointment.patient_id == current_user.id,
            AITestSession.status == "COMPLETED",
            Appointment.payment_status == "PAID"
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
                "submitted_at": s.submitted_at.strftime("%Y-%m-%d %H:%M:%S"),
                "image_url": s.image_url,
                "condition_name": diag.condition_name,
                "confidence_score": diag.confidence_score,
                "severity_level": diag.severity_level,
                "recommendation": diag.recommendation,
                "all_probabilities": diag.raw_model_output,
                "gradcam_image": diag.gradcam_image
            })
    return res
