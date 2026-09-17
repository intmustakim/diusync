import json

with open("output_eee.json", "r", encoding="utf-16") as f:
    data = json.load(f)

report = data.get('parse_report', {})
print(f"Total cells: {report.get('total_course_cells')}")
print(f"Parsed: {report.get('parsed')}")
print(f"Unparsed: {report.get('unparsed')}")

print("\n--- Example Unparsed Details ---")
for i, item in enumerate(report.get('unparsed_details', [])[:20]):
    print(item.get('raw'))
