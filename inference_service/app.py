import io
import base64
import numpy as np
import cv2
from pathlib import Path
from fastapi import FastAPI, File, Query, UploadFile
from fastapi.responses import JSONResponse
from ultralytics import YOLO

app = FastAPI()

MODEL_PATH = Path("/app/model/best_v2_s.pt")
model = YOLO(str(MODEL_PATH))

# Подписи, которые YOLO рисует на кадре. Берутся из весов модели, поэтому для
# русского интерфейса их нужно подменить на объекте результата перед plot().
CLASS_NAMES = {
    "en": {0: "Fresh Orange", 1: "Rotten Orange"},
    "ru": {0: "Свежий", 1: "Гнилой"},
}
IMGSZ = 1024
CONF = 0.20
AUGMENT = False


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": MODEL_PATH.name,
        "imgsz": IMGSZ,
        "conf": CONF,
        "augment": AUGMENT,
    }


def _plot(result, lang: str):
    """Кадр с рамками. Кириллица требует TTF-шрифта, который Ultralytics тянет
    при первом обращении; если это не удалось — молча падаем на английские
    подписи, чтобы детекция не ломалась из-за оформления."""
    names = CLASS_NAMES.get(lang)
    if names:
        original = result.names
        try:
            result.names = names
            return result.plot()
        except Exception as exc:  # noqa: BLE001 — оформление не должно ронять ответ
            print(f"[detect] подписи '{lang}' не отрисовались ({exc}), беру английские", flush=True)
            result.names = original
    return result.plot()


@app.post("/detect")
async def detect(file: UploadFile = File(...), lang: str = Query("en")):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return JSONResponse(status_code=400, content={"error": "Cannot decode image"})

    h, w = img.shape[:2]

    results = model.predict(
        source=img,
        imgsz=IMGSZ,
        conf=CONF,
        iou=0.5,
        device="cpu",
        augment=AUGMENT,
        verbose=False,
    )
    result = results[0]

    annotated = _plot(result, lang)
    _, buffer = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 90])
    img_b64 = base64.b64encode(buffer).decode()

    fresh = rotten = 0
    boxes = result.boxes
    confs = []
    if boxes is not None and len(boxes) > 0:
        confs = boxes.conf.tolist()
        for c in boxes.cls.tolist():
            if int(c) == 0:
                fresh += 1
            else:
                rotten += 1

    n = fresh + rotten
    conf_range = f"{min(confs):.2f}..{max(confs):.2f}" if confs else "—"
    print(
        f"[detect] input={w}x{h} imgsz={IMGSZ} aug={AUGMENT} "
        f"found={n} (fresh={fresh}, rotten={rotten}) conf={conf_range}",
        flush=True,
    )

    total = fresh + rotten
    rotten_pct = round(rotten / total * 100, 1) if total > 0 else 0.0

    return {
        "annotated_image": img_b64,
        "stats": {
            "total": total,
            "fresh": fresh,
            "rotten": rotten,
            "rotten_percent": rotten_pct,
        },
    }
