import os
import pdfplumber

pdf_path = r"C:\Users\nursa\Downloads\CLASS ROIUTINE\exams\Fall-26-mid-routine.pdf"
print("File exists:", os.path.exists(pdf_path))
if not os.path.exists(pdf_path):
    # Try looking in Downloads or listing
    downloads = r"C:\Users\nursa\Downloads"
    print("Listing in Downloads:")
    for root, dirs, files in os.walk(downloads):
        for f in files:
            if "Fall" in f or "routine" in f.lower() or "mid" in f.lower():
                print("Found:", os.path.join(root, f))
    exit(0)

print("Size:", os.path.getsize(pdf_path))

with pdfplumber.open(pdf_path) as pdf:
    print("Total pages:", len(pdf.pages))
    for i, page in enumerate(pdf.pages[:3]):
        print(f"\n--- PAGE {i+1} TEXT ---")
        text = page.extract_text()
        print(text[:1000] if text else "NO TEXT FOUND")
        print(f"--- PAGE {i+1} TABLES ---")
        tables = page.extract_tables()
        print("Table count:", len(tables))
        if tables:
            for row in tables[0][:10]:
                print(row)
