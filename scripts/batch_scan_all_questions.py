import time
import requests
import json
import os
import subprocess
from auto_scan_pipeline import process_question

def get_all_math_course_question_ids():
    headers = {"User-Agent": "Mozilla/5.0"}
    try:
        r = requests.get("https://ourdiu.com/questions/search-index", headers=headers, timeout=15)
        courses = r.json()
    except Exception as e:
        print(f"Failed to fetch search-index: {e}")
        return []

    # Prioritize Mathematics, Calculus, Algebra, Differential, etc.
    math_courses = [
        c for c in courses 
        if any(term in c.get("name", "").lower() for term in ["math", "calculus", "algebra", "differential", "geometry", "discrete", "statistics", "numerical"])
    ]
    print(f"Found {len(math_courses)} Mathematics & Quantitative courses in DIUSync QuestionBank.")

    all_qids = []
    for c in math_courses:
        cid = c.get("id")
        try:
            res = requests.get(f"https://ourdiu.com/api/v1/questions?courseId={cid}&page=1&pageSize=100", headers=headers, timeout=15)
            if res.ok:
                items = res.json().get("items") or []
                for it in items:
                    qid = str(it.get("id"))
                    if qid not in all_qids:
                        all_qids.append(qid)
        except Exception as err:
            print(f"Error fetching questions for course {cid}: {err}")

    print(f"Total unique Mathematics questions found: {len(all_qids)}")
    return all_qids

def main():
    qids = get_all_math_course_question_ids()
    scanned_dir = os.path.join(os.getcwd(), "public", "scanned_papers")
    os.makedirs(scanned_dir, exist_ok=True)

    print(f"Starting auto-scan for {len(qids)} Math examination papers...")
    success_count = 0
    skip_count = 0

    for qid in qids:
        json_file = os.path.join(scanned_dir, f"{qid}.json")
        pdf_file = os.path.join(scanned_dir, f"{qid}.pdf")

        if os.path.exists(json_file) and os.path.exists(pdf_file):
            skip_count += 1
            continue

        try:
            process_question(qid)
            success_count += 1
            # Auto-rebuild precompiled dataset
            try:
                subprocess.run(["node", "scripts/build_scanned_papers_data.js"], check=False)
            except Exception:
                pass
            time.sleep(2)
        except Exception as e:
            print(f"Skipping Q{qid} due to error: {e}")
            time.sleep(2)

    print(f"\nProcessing summary: {success_count} newly scanned, {skip_count} already cached.")

if __name__ == "__main__":
    main()
