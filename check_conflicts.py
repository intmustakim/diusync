import json
from collections import defaultdict
import datetime

with open('test_output_2.json', 'r', encoding='utf-16') as f:
    data = json.load(f)

records = [r for r in data['preview_data'] if r['status'] in ('PARSED', 'DAY_AS_FACULTY', 'DAY_AS_ROOM')]

# Group by batch-major-section-day
grouped = defaultdict(list)
for r in records:
    if not r.get('batch') or not r.get('section'): continue
    key = f"{r['batch']}-{r.get('major', 'None')}-{r['section']}-{r['day']}"
    grouped[key].append(r)

def time_to_min(t_str):
    if not t_str: return 0
    parts = t_str.split(':')
    return int(parts[0]) * 60 + int(parts[1])

conflicts = []
for key, cls_list in grouped.items():
    cls_list.sort(key=lambda x: time_to_min(x.get('startTime', '00:00')))
    for i in range(len(cls_list)):
        for j in range(i+1, len(cls_list)):
            c1 = cls_list[i]
            c2 = cls_list[j]
            if not c1.get('startTime') or not c1.get('endTime') or not c2.get('startTime'):
                continue
            
            s1 = time_to_min(c1['startTime'])
            e1 = time_to_min(c1['endTime'])
            s2 = time_to_min(c2['startTime'])
            e2 = time_to_min(c2.get('endTime', '23:59'))
            
            # Check overlap
            if s1 < e2 and s2 < e1:
                # Same lab section or one is missing lab section (theory class) -> real conflict
                lab1 = c1.get('labSection')
                lab2 = c2.get('labSection')
                if lab1 == lab2 or not lab1 or not lab2:
                    conflicts.append((key, c1, c2))

print(f'Found {len(conflicts)} overlaps.')
for key, c1, c2 in conflicts[:10]:
    print(f"{key}: {c1['courseCode']} ({c1['startTime']}-{c1['endTime']}) vs {c2['courseCode']} ({c2['startTime']}-{c2['endTime']}) - cells: {c1['source']['courseCell']} vs {c2['source']['courseCell']}")
