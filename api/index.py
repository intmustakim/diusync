from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
import traceback
import io

app = FastAPI()

@app.post("/api/process")
async def process_document(
    file: UploadFile = File(...),
    department: str = Form("Auto Detect")
):
    try:
        if not file.filename:
            raise HTTPException(status_code=400, detail="Empty filename")
            
        file_bytes = await file.read()
        filename = file.filename
        
        # We will parse the file here using our Engine.
        # For now we'll stub the JSON response.
        
        result = {
            "status": "success",
            "filename": filename,
            "department": department,
            "detected_type": "student_routine",
            "parser_recommended": "SWE Routine V3",
            "match_confidence": 96.2,
            "records_extracted": 120,
            "conflicts": 0,
            "preview_data": [
                {
                    "day": "Saturday",
                    "startTime": "08:30 AM",
                    "endTime": "10:00 AM",
                    "courseCode": "SE212",
                    "room": "802",
                    "faculty": "SHN"
                }
            ]
        }
        
        return JSONResponse(content=result)
        
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": str(e), "trace": traceback.format_exc()}
        )
