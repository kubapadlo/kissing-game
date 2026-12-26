# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = [
#   "ultralytics",
#   "onnx",
#   "onnxslim",
#   "onnxruntime",
#   "onnxconverter-common",
# ]
# ///
"""Eksportuje YOLO11n-pose do models/ w wersjach fp32 i fp16.

Uruchomienie: uv run tools/export_model.py [ścieżka do yolo11n-pose.pt]
Bez argumentu ultralytics sam pobierze wagi.
"""

import shutil
import sys
import tempfile
from pathlib import Path

import onnx
from onnxconverter_common import float16
from ultralytics import YOLO

INPUT_SIZE = 512  # ta sama wartość co INPUT_SIZE w src/detection/config.ts
MODELS_DIR = Path(__file__).resolve().parent.parent / "models"


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        weights = Path(tmp) / "yolo11n-pose.pt"
        if len(sys.argv) > 1:
            shutil.copy(sys.argv[1], weights)
        exported = YOLO(str(weights)).export(format="onnx", imgsz=INPUT_SIZE, simplify=True, opset=17)
        fp32 = onnx.load(exported)

    MODELS_DIR.mkdir(exist_ok=True)
    onnx.save(fp32, MODELS_DIR / f"yolo11n-pose-{INPUT_SIZE}-fp32.onnx")
    # Wejście i wyjście zostają w fp32, żeby kod strony był wspólny dla obu wersji.
    fp16 = float16.convert_float_to_float16(fp32, keep_io_types=True)
    onnx.save(fp16, MODELS_DIR / f"yolo11n-pose-{INPUT_SIZE}-fp16.onnx")


if __name__ == "__main__":
    main()
