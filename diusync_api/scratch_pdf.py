import pdfplumber
import json
import sys
import os

pdf_path = "cse_routine.pdf"

if not os.path.exists(pdf_path):
    print(f"Error: {pdf_path} not found")
    sys.exit(1)

out_data = {}

try:
    with pdfplumber.open(pdf_path) as pdf:
        out_data["num_pages"] = len(pdf.pages)
        out_data["pages"] = []
        
        for i, page in enumerate(pdf.pages):
            page_data = {}
            # Extract basic text
            page_data["text"] = page.extract_text()
            
            # Extract tables
            tables = page.extract_tables()
            page_data["tables"] = tables
            
            out_data["pages"].append(page_data)

    with open("scratch_pdf_output.json", "w", encoding="utf-8") as f:
        json.dump(out_data, f, indent=2, ensure_ascii=False)
    print("Successfully extracted to scratch_pdf_output.json")
except Exception as e:
    print(f"Error: {e}")
