import pdfplumber
import json

pdf_path = r"C:\Users\nursa\Downloads\CLASS ROIUTINE\exams\Fall-26-mid-routine.pdf"

with pdfplumber.open(pdf_path) as pdf:
    for p_idx, page in enumerate(pdf.pages):
        print(f"\n==================== PAGE {p_idx+1} ====================")
        tables = page.extract_tables()
        for t_idx, table in enumerate(tables):
            print(f"--- Table {t_idx} (rows: {len(table)}) ---")
            for r_idx, row in enumerate(table):
                # Clean up None
                cleaned_row = [str(c).replace('\n', ' [NL] ') if c is not None else '<None>' for c in row]
                print(f"Row {r_idx:2d} ({len(row)} cols): {cleaned_row}")
