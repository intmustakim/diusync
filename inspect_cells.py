import json

with open('test_output_2.json', 'r', encoding='utf-16') as f:
    data = json.load(f)

for r in data['preview_data']:
    if r['source']['courseCell'] in ('H12', 'H40'):
        print(f"{r['source']['courseCell']} -> {r['courseCode']} (Batch: {r['batch']}, Major: {r.get('major')}, Sec: {r['section']}, Lab: {r.get('labSection')}) - Room: {r['room']}")
