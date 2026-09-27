import json
from collections import defaultdict
with open('thm_output2.json', 'r', encoding='utf-8') as f:
    data = json.load(f)['preview_data']

conflicts_room = defaultdict(list)
conflicts_faculty = defaultdict(list)
conflicts_batch = defaultdict(list)

for item in data:
    if not item['room'] or item['room'] == 'None': continue
    if item['courseCode'] == 'UNKNOWN': continue
    key = (item['day'], item['startTime'], item['endTime'])
    conflicts_room[(key, item['room'])].append(item)
    if item['facultyCode']:
        conflicts_faculty[(key, item['facultyCode'])].append(item)
    if item['batch'] != '00':
        conflicts_batch[(key, item['batch'], item['section'])].append(item)

print('--- ROOM CONFLICTS ---')
rc_count = 0
for k, v in conflicts_room.items():
    if len(v) > 1:
        course_codes = set(x['courseCode'] for x in v)
        if len(course_codes) > 1:
            rc_count += 1
            print(f'{k}: {len(v)} classes -> {[x["courseCode"] for x in v]}')

print(f'\n--- FACULTY CONFLICTS ---')
fc_count = 0
for k, v in conflicts_faculty.items():
    if len(v) > 1:
        course_codes = set(x['courseCode'] for x in v)
        if len(course_codes) > 1:
            fc_count += 1
            print(f'{k}: {len(v)} classes -> {[x["courseCode"] for x in v]}')

print(f'\n--- BATCH CONFLICTS ---')
bc_count = 0
for k, v in conflicts_batch.items():
    if len(v) > 1:
        course_codes = set(x['courseCode'] for x in v)
        if len(course_codes) > 1:
            bc_count += 1
            print(f'{k}: {len(v)} classes -> {[x["courseCode"] for x in v]}')

print(f'\nTotal Room Conflicts: {rc_count}')
print(f'Total Faculty Conflicts: {fc_count}')
print(f'Total Batch Conflicts: {bc_count}')
