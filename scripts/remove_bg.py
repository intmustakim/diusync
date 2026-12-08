"""
Local portrait background removal helper invoked by /api/admin/remove-bg.
Reads image bytes from argv[1], writes transparent PNG bytes to argv[2].
Uses RMBG-1.4 ONNX cached in the OS temp directory.
"""
import os
import sys
import tempfile
import urllib.request
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

MODEL_URL = "https://huggingface.co/briaai/RMBG-1.4/resolve/main/onnx/model.onnx"
MODEL_PATH = os.path.join(tempfile.gettempdir(), "diusync_rmbg14.onnx")


def ensure_model() -> str:
    if os.path.exists(MODEL_PATH) and os.path.getsize(MODEL_PATH) > 50_000_000:
        return MODEL_PATH
    tmp_dl = MODEL_PATH + ".part"
    req = urllib.request.Request(MODEL_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=120) as resp, open(tmp_dl, "wb") as out:
        while True:
            chunk = resp.read(1024 * 256)
            if not chunk:
                break
            out.write(chunk)
    os.replace(tmp_dl, MODEL_PATH)
    return MODEL_PATH


def remove_bg(in_path: str, out_path: str) -> None:
    model_file = ensure_model()
    sess = ort.InferenceSession(model_file, providers=["CPUExecutionProvider"])
    input_name = sess.get_inputs()[0].name

    im = Image.open(in_path).convert("RGB")
    w, h = im.size
    target_min = 900
    if max(w, h) < target_min:
        scale = target_min / max(w, h)
        im = im.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
        im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=85, threshold=2))
        w, h = im.size

    inp_im = im.resize((1024, 1024), Image.Resampling.BILINEAR)
    arr = (np.asarray(inp_im, dtype=np.float32) / 255.0) - 0.5
    arr = np.transpose(arr, (2, 0, 1))[None, :, :, :]

    out = sess.run(None, {input_name: arr})[0]
    mask = out[0, 0]
    ma, mi = mask.max(), mask.min()
    mask = (mask - mi) / (ma - mi) if ma > mi else np.zeros_like(mask)

    mask_u8 = (np.clip(mask, 0.0, 1.0) * 255.0).astype(np.uint8)
    mask_im = Image.fromarray(mask_u8, mode="L").resize((w, h), Image.Resampling.LANCZOS)
    m_arr = np.asarray(mask_im, dtype=np.float32) / 255.0
    m_arr = np.clip((m_arr - 0.06) / (1.0 - 0.06), 0.0, 1.0)
    mask_clean = Image.fromarray((m_arr * 255).astype(np.uint8), mode="L").filter(
        ImageFilter.GaussianBlur(radius=0.8)
    )

    rgb = np.asarray(im, dtype=np.float32)
    alpha_f = (np.asarray(mask_clean, dtype=np.float32) / 255.0)[:, :, None]
    edge = np.clip(alpha_f * (1.0 - alpha_f) * 4.0, 0.0, 1.0)
    rgb = rgb * (1.0 - 0.25 * edge)

    rgba = np.dstack(
        [np.clip(rgb, 0, 255).astype(np.uint8), np.asarray(mask_clean, dtype=np.uint8)]
    )
    res = Image.fromarray(rgba, mode="RGBA")
    bbox = res.getbbox()
    if bbox:
        res = res.crop(bbox)
    res.save(out_path, "PNG")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(1)
    remove_bg(sys.argv[1], sys.argv[2])
