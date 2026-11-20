import os
import sys
import json
import time
import requests
import fitz  # PyMuPDF
import subprocess
import glob

try:
    sys.stdout.reconfigure(line_buffering=True)
except Exception:
    pass

VALID_GEMINI_KEYS = [
    'AQ.Ab8RN6LKFGLGTROuNCZDokOpE6kJNy4uHyOm4uDurq1PiAER2Q', # nursalin
    'AQ.Ab8RN6LTdi6XSGvpLncgae0mdxlzBnu8oZfGenUX1pC_gqfsWQ', # amina
    'AQ.Ab8RN6Lc9BcdTdRf_vlpM6dyJ-MO2Kvr44FsBPny9z2aSj-w2A', # mustakim
    'AQ.Ab8RN6ITbO99oN1XrvmUAR1-hcr7DgQ9uHnqk62PxHfem-SAkA', # zynxorge
    'AQ.Ab8RN6I0T_p4glGIpo5_5QJyspfGkMdIfHp7q-wmUCorlEsH9w'  # realcodemind
]

MODELS = [
    'gemini-3.1-flash-lite-preview',
    'gemini-3-flash-preview'
]

key_idx = 0
def get_key():
    global key_idx
    k = VALID_GEMINI_KEYS[key_idx]
    key_idx = (key_idx + 1) % len(VALID_GEMINI_KEYS)
    return k

def repair_json_escapes(s):
    res = []
    in_str = False
    escape = False
    for i, c in enumerate(s):
        if not in_str:
            if c == '"':
                in_str = True
            res.append(c)
        else:
            if escape:
                if c in '"\\/':
                    res.append(c)
                elif c in 'bfnrt':
                    if i + 1 < len(s) and s[i + 1].isalpha():
                        res.insert(len(res) - 1, '\\')
                    res.append(c)
                elif c == 'u' and i + 4 < len(s) and all(h in '0123456789abcdefABCDEF' for h in s[i+1:i+5]):
                    res.append(c)
                else:
                    res.insert(len(res) - 1, '\\')
                    res.append(c)
                escape = False
            else:
                if c == '\\':
                    escape = True
                    res.append(c)
                elif c == '"':
                    in_str = False
                    res.append(c)
                else:
                    res.append(c)
    if escape:
        res.insert(len(res) - 1, '\\')
    return "".join(res)

def safe_parse_json(text):
    text = text.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    text = text.strip()

    try:
        return json.loads(text, strict=False)
    except Exception:
        pass

    repaired = repair_json_escapes(text)
    return json.loads(repaired, strict=False)

def download_and_render_pages(pdf_url, qid):
    headers = {"User-Agent": "Mozilla/5.0"}
    res = requests.get(pdf_url, headers=headers, timeout=30)
    if not res.ok:
        raise Exception(f"Failed to download PDF: {res.status_code}")

    temp_dir = os.path.join(os.getcwd(), "temp_downloads")
    os.makedirs(temp_dir, exist_ok=True)
    pdf_path = os.path.join(temp_dir, f"q{qid}.pdf")
    with open(pdf_path, "wb") as f:
        f.write(res.content)

    doc = fitz.open(pdf_path)
    page_images = []
    # Cap pages to max 3 pages to avoid memory/token limits
    max_pages = min(len(doc), 3)
    for i in range(max_pages):
        page = doc[i]
        pix = page.get_pixmap(dpi=200)
        img_path = os.path.join(temp_dir, f"q{qid}_p{i+1}.png")
        pix.save(img_path)
        page_images.append(img_path)
    return page_images, pdf_path

def scan_with_gemini(page_images, course_hint="Course"):
    import base64
    parts = []
    for img_path in page_images:
        with open(img_path, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("utf-8")
        parts.append({
            "inline_data": {
                "mime_type": "image/png",
                "data": b64
            }
        })

    prompt = f"""You are an expert university examination archivist and LaTeX / KaTeX transcription specialist.
You are given the scanned pages of an authentic Daffodil International University (DIU) examination paper ({course_hint}).
Your task is to transcribe and structure the ENTIRE examination paper with 100% 1:1 master copy fidelity.
NOTHING must be missed. Every single question, sub-question, mathematical formula, table, marks, and course outcome must be captured.

Return a STRICT JSON object with the following structure:
{{
  "header": {{
    "university": "Daffodil International University",
    "faculty": "Faculty of Science & Information Technology",
    "department": "Department of Computer Science & Engineering",
    "examTitle": "Midterm Examination, Fall 2026",
    "courseCode": "MAT101",
    "courseTitle": "Mathematics I",
    "sectionsAndTeachers": "Level: 1 Term: 1",
    "time": "1:30 Hrs",
    "marks": "25",
    "answerAll": "Answer ALL Questions",
    "instructions": "[The figures in the right margin indicate the full marks and corresponding course outcomes. All portions of each question must be answered sequentially.]"
  }},
  "pages": [
    {{
      "pageNumber": 1,
      "questions": [
        {{
          "mainNum": "1",
          "subNum": "a",
          "text": "Question text with inline math formatted in LaTeX $...$",
          "displayMath": "Prominent standalone LaTeX equation or matrix, e.g. \\\\frac{{...}}{{...}} (or null if none)",
          "marks": "5",
          "clo": "CO1",
          "hasFigure": false,
          "figureDescription": null
        }}
      ]
    }}
  ]
}}

CRITICAL RULES:
1. Extract the EXACT Department, Course Code, Course Title, Exam Title, Semester, Marks, and Time as printed on the scanned exam paper header. Never use placeholders.
2. Transcribe EVERY question and sub-question exactly as printed.
3. In mathematical text, convert ALL formulas to clean LaTeX KaTeX syntax ($...$, fractions, matrices, integrals, limits).
4. Capture exact marks in the "marks" field (e.g. "2.5", "4", "5").
5. Capture course outcomes in the "clo" field if present (e.g. "CO1", "CO2").
6. Return raw valid JSON only, without markdown code fences.
"""
    parts.append({"text": prompt})

    last_err = None
    for model_name in MODELS:
        for attempt in range(len(VALID_GEMINI_KEYS)):
            api_key = get_key()
            endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
            try:
                resp = requests.post(
                    endpoint,
                    headers={"Content-Type": "application/json"},
                    json={
                        "contents": [{"parts": parts}],
                        "generationConfig": {
                            "responseMimeType": "application/json",
                            "temperature": 0.1,
                            "maxOutputTokens": 8192,
                            "thinkingConfig": {"thinkingBudget": 0}
                        }
                    },
                    timeout=40
                )
                if not resp.ok:
                    last_err = Exception(f"HTTP {resp.status_code}")
                    time.sleep(1)
                    continue
                res_json = resp.json()
                raw_text = res_json["candidates"][0]["content"]["parts"][0]["text"]
                parsed = safe_parse_json(raw_text)
                return parsed
            except Exception as e:
                last_err = e
                time.sleep(1)
    raise last_err or Exception("All Gemini keys and models failed")

def process_single(item):
    qid = str(item.get("id"))
    cname = item.get("course", {}).get("name", "Course")
    dept = item.get("department", {}).get("name", "DIU")

    out_dir = os.path.join(os.getcwd(), "public", "scanned_papers")
    json_path = os.path.join(out_dir, f"{qid}.json")
    pdf_path = os.path.join(out_dir, f"{qid}.pdf")

    # If already scanned and valid, just ensure PDF & Drive upload
    if os.path.exists(json_path) and os.path.getsize(json_path) > 200:
        if not os.path.exists(pdf_path):
            try:
                subprocess.run(["node", "scripts/test_pdf_gen.js", qid], check=True, timeout=25)
            except Exception:
                pass
        return True

    # Fetch submissions
    sub_url = f"https://ourdiu.com/api/v1/questions/{qid}"
    r = requests.get(sub_url, headers={"User-Agent": "Mozilla/5.0"}, timeout=12)
    if not r.ok:
        print(f"Skipping Q{qid}: API error {r.status_code}")
        return False
    data = r.json()
    subs = data.get("submissions") or []
    pdf_url = None
    for s in subs:
        fu = s.get("fileUrl")
        if fu and fu.startswith("http"):
            pdf_url = fu
            break

    if not pdf_url:
        print(f"Skipping Q{qid}: No PDF fileUrl available")
        return False

    print(f"\n[Scanning] Q{qid}: {cname} ({dept})...")
    try:
        page_images, _ = download_and_render_pages(pdf_url, qid)
        scanned_json = scan_with_gemini(page_images, cname)

        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(scanned_json, f, indent=2, ensure_ascii=False)
        print(f"  [OK] Saved JSON for Q{qid}")

        # Generate Master PDF
        try:
            subprocess.run(["node", "scripts/test_pdf_gen.js", qid], check=True, timeout=25)
            print(f"  [OK] Generated Master PDF for Q{qid}")
        except Exception as pe:
            print(f"  [Warn] PDF gen: {pe}")

        # Upload to Google Drive
        try:
            subprocess.run(["node", "scripts/upload_single_pdf_to_drive.js", qid, cname], check=True, timeout=25)
            print(f"  [OK] Uploaded to Google Drive for Q{qid}")
        except Exception as de:
            print(f"  [Warn] Drive upload: {de}")

        return True
    except Exception as e:
        print(f"  [Error] Q{qid} failed: {e}")
        return False

def run_batch(max_items=2000):
    print(f"Starting batch scan pipeline (Target: up to {max_items} questions)...")
    page = 1
    processed_count = 0

    while processed_count < max_items and page <= 120:
        url = f"https://ourdiu.com/api/v1/questions?page={page}&pageSize=20"
        try:
            r = requests.get(url, headers={"User-Agent": "Mozilla/5.0"}, timeout=15)
            if not r.ok:
                print(f"Page {page} fetch failed: {r.status_code}")
                page += 1
                time.sleep(2)
                continue
            items = r.json().get("items", [])
            if not items:
                print(f"No more items found at page {page}. Finishing batch.")
                break
        except Exception as pe:
            print(f"Page {page} network error: {pe}")
            page += 1
            time.sleep(3)
            continue

        print(f"\n--- Processing Page {page} ({len(items)} questions) ---")
        for it in items:
            qid = str(it.get("id"))
            json_path = os.path.join(os.getcwd(), "public", "scanned_papers", f"{qid}.json")
            pdf_path = os.path.join(os.getcwd(), "public", "scanned_papers", f"{qid}.pdf")

            # If both JSON and PDF already exist, skip to next
            if os.path.exists(json_path) and os.path.getsize(json_path) > 200 and os.path.exists(pdf_path) and os.path.getsize(pdf_path) > 5000:
                continue

            success = process_single(it)
            if success:
                processed_count += 1
                # Rebuild bundle every 5 papers to keep the app fresh
                if processed_count % 5 == 0:
                    try:
                        print(f"Incremental rebuild of scanned papers bundle ({processed_count} completed)...")
                        subprocess.run(["node", "scripts/build_scanned_papers_data.js"], check=False)
                    except Exception:
                        pass
                time.sleep(2.5) # Clean pacing across 5 round-robin API keys

            if processed_count >= max_items:
                break

        page += 1

    print(f"\nBatch scan completed! {processed_count} questions processed.")
    # Final rebuild of data bundle
    print("Finalizing scanned papers data bundle...")
    subprocess.run(["node", "scripts/build_scanned_papers_data.js"], check=False)
    print("Done!")

if __name__ == "__main__":
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 2000
    run_batch(count)

