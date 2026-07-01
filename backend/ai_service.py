"""
AI Service — loads the ConvNeXt DR model once and exposes a predict function.
Both main.py (/api/ai/predict) and ai_router.py (/api/ai/test) import from here
so the model is loaded only once.
"""

import os
import base64
import numpy as np
import torch
import timm
from torchvision import transforms
from PIL import Image
from io import BytesIO
from dotenv import load_dotenv

load_dotenv()

MODEL_PATH = os.getenv("MODEL_PATH", "./best_stage04_OB_0_7_seed_42.pth")
IMG_SIZE = int(os.getenv("IMG_SIZE", "224"))

# ── Class & Severity mappings ──────────────────────────
CLASS_NAMES = {
    0: "No DR (Bình thường)",
    1: "Mild DR (Nhẹ)",
    2: "Moderate DR (Trung bình)",
    3: "Severe DR (Nặng)",
    4: "Proliferative DR (Tăng sinh)",
}

SEVERITY_MAP = {
    0: "NONE",
    1: "LOW",
    2: "MEDIUM",
    3: "HIGH",
    4: "CRITICAL",
}

RECOMMENDATIONS = {
    0: "Không phát hiện bệnh võng mạc đái tháo đường. Tiếp tục tái khám định kỳ mỗi 12 tháng.",
    1: "Bệnh mức nhẹ. Kiểm soát đường huyết tốt và tái khám sau 6–12 tháng.",
    2: "Bệnh mức trung bình. Cần gặp bác sĩ chuyên khoa trong vòng 3 tháng.",
    3: "Bệnh mức nặng. Cần gặp bác sĩ chuyên khoa NGAY trong vòng 1 tháng.",
    4: "Bệnh mức tăng sinh — nguy hiểm. Cần điều trị KHẨN CẤP, liên hệ bác sĩ ngay lập tức.",
}

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

# ── Load model (once at import time) ───────────────────
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

print(f"[INFO] Device: {device}")
print(f"[INFO] Loading ConvNeXt model from {MODEL_PATH}...")

try:
    model = timm.create_model("convnext_tiny", pretrained=False, num_classes=5)
    state_dict = torch.load(MODEL_PATH, map_location=device)
    model.load_state_dict(state_dict, strict=False)
    model.to(device)
    model.eval()
    print("[OK] Model loaded successfully!")
except Exception as e:
    print(f"[ERROR] Failed to load model: {e}")
    model = None

# ── Image transform pipeline ──────────────────────────
transform = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225],
    ),
])

# ── GradCAM++ setup ───────────────────────────────────
_gradcam = None

try:
    from pytorch_grad_cam import GradCAMPlusPlus
    from pytorch_grad_cam.utils.image import show_cam_on_image

    if model is not None:
        target_layer = [model.stages[-1]]
        _gradcam = GradCAMPlusPlus(model=model, target_layers=target_layer)
        print("[OK] GradCAM++ ready.")
except ImportError:
    print("[WARN] grad-cam not installed — GradCAM++ disabled.")
except Exception as e:
    print(f"[WARN] GradCAM++ init failed: {e}")


def _generate_gradcam_base64(img: Image.Image, tensor: torch.Tensor) -> str | None:
    """Generate GradCAM++ overlay and return as base64 PNG string."""
    if _gradcam is None:
        return None
    try:
        from pytorch_grad_cam.utils.image import show_cam_on_image

        grayscale_cam = _gradcam(input_tensor=tensor)
        grayscale_cam = grayscale_cam[0, :]

        rgb_img = img.resize((IMG_SIZE, IMG_SIZE))
        rgb_np = np.array(rgb_img).astype(np.float32) / 255.0

        cam_image = show_cam_on_image(rgb_np, grayscale_cam, use_rgb=True)
        cam_pil = Image.fromarray(cam_image)

        buf = BytesIO()
        cam_pil.save(buf, format="PNG")
        b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
        return f"data:image/png;base64,{b64}"
    except Exception as e:
        print(f"[WARN] GradCAM++ generation failed: {e}")
        return None


def predict_image(image_bytes: bytes) -> dict:
    """Run DR classification on raw image bytes. Returns a result dict."""
    if model is None:
        raise RuntimeError("AI model is not loaded.")

    img = Image.open(BytesIO(image_bytes)).convert("RGB")
    tensor = transform(img).unsqueeze(0).to(device)

    with torch.no_grad():
        outputs = model(tensor)
        probs = torch.softmax(outputs, dim=1)[0]
        pred = torch.argmax(probs).item()
        conf = probs[pred].item()

    # Generate GradCAM++ (needs grad, so outside no_grad block)
    gradcam_b64 = _generate_gradcam_base64(img, tensor)

    return {
        "predicted_class": pred,
        "condition_name": CLASS_NAMES[pred],
        "confidence_score": round(conf, 4),
        "severity_level": SEVERITY_MAP[pred],
        "recommendation": RECOMMENDATIONS[pred],
        "all_probabilities": {
            CLASS_NAMES[i]: round(probs[i].item(), 4) for i in range(5)
        },
        "gradcam_image": gradcam_b64,
    }
