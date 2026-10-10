import re

def parse_cell(cell_text):
    if not cell_text: return []
    # Split by '\n[' to separate multiple classes in one cell
    blocks = re.split(r'\n(?=\[)', str(cell_text).strip())
    
    classes = []
    for block in blocks:
        lines = block.split('\n')
        if not lines: continue
        
        # Line 0 usually: "[36 B] 0413-101"
        line0 = lines[0].strip()
        batch_match = re.search(r'\[(.*?)\]', line0)
        batch_str = batch_match.group(1).strip() if batch_match else "00"
        batch = re.search(r'(\d+)', batch_str).group(1) if re.search(r'(\d+)', batch_str) else "00"
        
        code_match = re.search(r'\]\s*([A-Za-z0-9\-]+)', line0)
        course_code = code_match.group(1).strip() if code_match else "UNKNOWN"
        
        # The rest of the lines contain course name, section, teacher
        rest = " ".join(lines[1:]).strip()
        
        # Extract Section
        sec_match = re.search(r'\(Sec[.\-]?\s*([A-Za-z0-9]+)\)', rest, re.IGNORECASE)
        section = sec_match.group(1).strip() if sec_match else "A"
        
        # Extract Teacher
        teacher = ""
        # Teacher is usually at the very end after a comma, or just the last word
        parts = rest.split(',')
        last_part = parts[-1].strip()
        t_match = re.search(r'\b([A-Z]{2,4})\b', last_part)
        if t_match:
            teacher = t_match.group(1)
        else:
            # try finding it at the end of the string
            t_match2 = re.search(r'\b([A-Z]{2,4})$', rest)
            if t_match2:
                teacher = t_match2.group(1)
                
        # Course Name
        name = rest
        name = re.sub(r'\(Sec[.\-]?\s*[A-Za-z0-9]+\)', '', name, flags=re.IGNORECASE)
        if teacher:
            name = re.sub(rf'\b{teacher}\b.*$', '', name)
        name = re.sub(r'\([^)]*\)', '', name)
        name = name.strip(' ,-')
        
        is_lab = "lab" in name.lower() or "lab" in block.lower()
        
        classes.append({
            "batch": batch,
            "section": section,
            "courseCode": course_code,
            "courseName": name,
            "teacher": teacher,
            "is_lab": is_lab
        })
        
    return classes

print(parse_cell("[36 B] 0413-101\nIntroduction to Business,\n(Sec. B) (36 B) AHM"))
print(parse_cell("[31 A] 1017-302\nReservation & Ticketing Lab,\n(31 A), (Sec-A2), MNA\n[32 A] 1013-312\nBakery & Pastry Production\nLab (32 A), (Sec-A2), MAN"))
print(parse_cell("[36 A] 0612-101\nNetworking and Information\nTechnology (Sec. A) (36 A)\nIJP"))
