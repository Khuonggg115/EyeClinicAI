import torch
import torch.nn as nn
import timm
from torchvision import transforms
from PIL import Image
import json
import sys
 
# ── Cấu hình ───────────────────────────────────────────
MODEL_PATH = "best_stage04_OB_0_7_seed_42.pth"
IMG_SIZE   = 224   # ← nếu train với 384 thì đổi số này
 
CLASS_NAMES = {
    0: "No DR (Bình thường)",
    1: "Mild DR (Nhẹ)",
    2: "Moderate DR (Trung bình)",
    3: "Severe DR (Nặng)",
    4: "Proliferative DR (Tăng sinh)"
}
 
SEVERITY_MAP = {
    0: "NONE",
    1: "LOW",
    2: "MEDIUM",
    3: "HIGH",
    4: "CRITICAL"
}
 
# ── Load model ─────────────────────────────────────────
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"[INFO] Device: {device}")
 
try:
    print("[INFO] Đang dựng cấu trúc mạng ConvNeXt bằng timm...")
    # 1. Khởi tạo "xác" model bằng timm, ép luôn đầu ra 5 class
    model = timm.create_model('convnext_tiny', pretrained=False, num_classes=5)
    # 2. Nạp "hồn" (trọng số) vào "xác"
    print(f"[INFO] Đang nạp trọng số từ {MODEL_PATH}...")
    state_dict = torch.load(MODEL_PATH, map_location=device)
    # 3. Ép trọng số vào model (thêm strict=False để nó dễ chịu hơn nếu dư vài key)
    model.load_state_dict(state_dict, strict=False)
    # 4. Đẩy model vô thiết bị và bật chế độ eval
    model.to(device)
    model.eval()
    print(f"[OK] Lên đồ thành công! Sẵn sàng soi mắt!")
except Exception as e:
    print(f"[ERROR] Tạch rồi: {e}")
    sys.exit(1)
 
# ── Transform ──────────────────────────────────────────
transform = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])
 
# ── Predict ────────────────────────────────────────────
def predict(image_path: str) -> dict:
    try:
        img = Image.open(image_path).convert("RGB")
        print(f"[OK] Image loaded: {image_path}")
    except Exception as e:
        print(f"[ERROR] Failed to load image: {e}")
        return None
    
    tensor = transform(img).unsqueeze(0).to(device)
 
    with torch.no_grad():
        outputs = model(tensor)
        probs   = torch.softmax(outputs, dim=1)[0]
        pred    = torch.argmax(probs).item()
        conf    = probs[pred].item()
 
    return {
        "predicted_class"  : pred,
        "condition_name"   : CLASS_NAMES[pred],
        "confidence_score" : round(conf, 4),
        "severity_level"   : SEVERITY_MAP[pred],
        "all_probabilities": {
            CLASS_NAMES[i]: round(probs[i].item(), 4)
            for i in range(5)
        }
    }
 
# ── Chạy thử ───────────────────────────────────────────
if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("[ERROR] Usage: python test_model.py <image_path>")
        print("        Example: python test_model.py test.jpg")
        sys.exit(1)
    
    image_path = sys.argv[1]
    result = predict(image_path)
    
    if result:
        print("\n[RESULT]")
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        sys.exit(1)