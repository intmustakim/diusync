import re
import json

def parse_thm_cell(cell_text):
    if not cell_text: return []
    blocks = re.split(r'\n(?=\[)', str(cell_text).strip())
    
    classes = []
    for block in blocks:
        lines = block.split('\n')
        if not lines: continue
        
        line0 = lines[0].strip()
        batch_match = re.search(r'\[(.*?)\]', line0)
        batch_str = batch_match.group(1).strip() if batch_match else "00"
        
        # New Batch & Section extraction from prefix
        b_match = re.search(r'(\d+)\s*([A-Za-z0-9]*)', batch_str)
        batch = b_match.group(1) if b_match else "00"
        section = b_match.group(2) if b_match and b_match.group(2) else ""
        
        code_match = re.search(r'\]\s*([A-Za-z0-9\-]+)', line0)
        course_code = code_match.group(1).strip() if code_match else "UNKNOWN"
        
        rest = " ".join(lines[1:]).strip()
        
        # Extract Section from (Sec. X) if available (overrides prefix if explicitly stated)
        sec_match = re.search(r'\(Sec[.\-]?\s*([A-Za-z0-9]+)\)', rest, re.IGNORECASE)
        if sec_match:
            section = sec_match.group(1).strip()
        elif not section:
            section = "A" # fallback
            
        # Extract Teacher
        teacher = ""
        parts = rest.split(',')
        last_part = parts[-1].strip()
        t_match = re.search(r'\b([A-Z]{2,4})\b', last_part)
        if t_match:
            teacher = t_match.group(1)
        else:
            t_match2 = re.search(r'\b([A-Z]{2,4})$', rest)
            if t_match2:
                teacher = t_match2.group(1)
                
        # Extract Course Name
        name = rest
        name = re.sub(r'\(Sec[.\-]?\s*[A-Za-z0-9]+\)', '', name, flags=re.IGNORECASE)
        if teacher:
            name = re.sub(rf'\b{teacher}\b.*$', '', name)
        name = re.sub(r'\([^)]*\)', '', name)
        name = name.strip(' ,-')
        
        is_lab = "lab" in name.lower() or "lab" in block.lower()
        
        classes.append({
            "courseCode": course_code,
            "batch": batch,
            "section": section,
            "courseName": name,
            "teacher": teacher,
            "is_lab": is_lab
        })
        
    return classes

print(parse_thm_cell("[29 B] 1015-409\nSustainable Tourism, (29 B),\nIM"))
print(parse_thm_cell("[34 A] 1013-208\nFront Office Mgmt Lab (34\nA1), FLY [Lab-3]"))
