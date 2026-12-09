import hmac
import json
import os
import shutil
import subprocess
import sys
import tempfile
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.responses import HTMLResponse, JSONResponse

ENABLE_DOCS = os.environ.get("ENABLE_API_DOCS", "").lower() == "true"
app = FastAPI(
    docs_url="/docs" if ENABLE_DOCS else None,
    redoc_url="/redoc" if ENABLE_DOCS else None,
    openapi_url="/openapi.json" if ENABLE_DOCS else None,
)

# Default secret key (must match what you set in Next.js/Vercel)
API_SECRET_KEY = os.environ.get("API_SECRET_KEY", "diusync_secret_123")
MAX_UPLOAD_BYTES = 50 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".xlsx", ".xls", ".csv", ".docx"}


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    return response


def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    if not x_api_key or not hmac.compare_digest(x_api_key, API_SECRET_KEY):
        raise HTTPException(status_code=401, detail="Unauthorized")


fake_404_html = """
<html>
    <head><title>404 Not Found</title></head>
    <body>
        <center><h1>404 Not Found</h1></center>
    </body>
</html>
"""


@app.post("/parse", dependencies=[Depends(require_api_key)])
async def parse_document(
    file: UploadFile = File(...),
    department: str = Form("Auto Detect"),
    routine_type: str = Form("class"),
):
    filename = file.filename or ""
    suffix = os.path.splitext(filename)[1].lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported file type.")

    total_bytes = 0
    tmp_path = ""
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail="File too large (max 50MB).")
                tmp.write(chunk)

        cli_script = os.path.join(os.path.dirname(__file__), "cli.py")
        result = subprocess.run(
            [sys.executable, cli_script, tmp_path, department, routine_type],
            capture_output=True,
            text=True,
            timeout=120,
        )

        if result.returncode != 0:
            error_msg = result.stderr or result.stdout or "Unknown error occurred"
            try:
                return json.loads(result.stdout)
            except Exception:
                return JSONResponse(status_code=500, content={"error": error_msg[:500]})

        try:
            return json.loads(result.stdout)
        except Exception:
            return JSONResponse(
                status_code=500,
                content={"error": "Failed to parse engine output as JSON", "details": result.stdout[:500]},
            )
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Parsing timed out.")
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "diusync_api"}


@app.get("/parse")
def read_parse_get():
    return HTMLResponse(content=fake_404_html, status_code=404)


@app.get("/")
def read_root():
    return HTMLResponse(content=fake_404_html, status_code=404)
