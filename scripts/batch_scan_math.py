import time
from auto_scan_pipeline import process_question

MATH_QUESTIONS = [
    "1133",  # Mathematics I Midterm
    "955",   # Mathematics I Final
    "1885",  # Mathematics II Midterm
    "91",    # Mathematics II Final
    "972",   # Mathematics II Midterm
    "1470",  # Mathematics II Final
    "1081",  # Mathematics I Midterm
    "1012",  # Mathematics I Final
    "1007",  # Mathematics II Final
    "234"    # Mathematics II Midterm
]

print(f"Starting batch scanning for {len(MATH_QUESTIONS)} Mathematics papers...")
for qid in MATH_QUESTIONS:
    try:
        process_question(qid)
        time.sleep(2)
    except Exception as e:
        print(f"Failed scanning Question {qid}: {e}")
        time.sleep(3)

print("Batch processing finished!")

