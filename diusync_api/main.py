import os
import sys
import subprocess
import json
import tempfile
import shutil
from fastapi import FastAPI, UploadFile, File, Form, Header, HTTPException

app = FastAPI()

# Default secret key (must match what you set in Next.js/Vercel)
API_SECRET_KEY = os.environ.get("API_SECRET_KEY", "diusync_secret_123")

@app.post("/parse")
async def parse_document(
    file: UploadFile = File(...), 
    department: str = Form("Auto Detect"),
    x_api_key: str = Header(None)
):
    # 1. Security Check
    if x_api_key != API_SECRET_KEY:
        raise HTTPException(status_code=401, detail="Unauthorized: Invalid API Key")

    # 2. Save file temporarily
    suffix = os.path.splitext(file.filename)[1]
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        # 3. Run cli.py exactly like the Node.js server used to do
        cli_script = os.path.join(os.path.dirname(__file__), "cli.py")
        
        # Execute Python cli.py using the same python interpreter running FastAPI
        result = subprocess.run(
            [sys.executable, cli_script, tmp_path, department],
            capture_output=True,
            text=True
        )

        # 4. Process output
        if result.returncode != 0:
            error_msg = result.stderr or result.stdout or "Unknown error occurred"
            try:
                # Attempt to see if cli.py returned a structured JSON error
                parsed_err = json.loads(result.stdout)
                return parsed_err
            except:
                return {"error": error_msg}

        try:
            parsed_result = json.loads(result.stdout)
            return parsed_result
        except Exception as e:
            return {"error": "Failed to parse engine output as JSON", "details": result.stdout[:500]}
            
    finally:
        # 5. Cleanup
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

from fastapi.responses import HTMLResponse

@app.get("/")
def read_root():
    # Return a generic 404 Not Found HTML page so it looks like a dead end
    html_content = """
    <html>
        <head><title>404 Not Found</title></head>
        <body>
            <center><h1>404 Not Found</h1></center>
            <hr><center>nginx/1.18.0</center>
        </body>
    </html>
    """
    return HTMLResponse(content=html_content, status_code=404)
