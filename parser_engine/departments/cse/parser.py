import re
import json
import uuid
import pdfplumber

class CSERoutineParser:
    def __init__(self, file_path: str):
        self.file_path = file_path
        self.days_lower = {"saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"}
        self.day_names_map = {
            "saturday": "Saturday", "sunday": "Sunday", "monday": "Monday",
            "tuesday": "Tuesday", "wednesday": "Wednesday", "thursday": "Thursday", "friday": "Friday"
        }

    def parse_course_assignment(self, raw: str):
        cleaned = re.sub(r'\s+', ' ', raw.strip())
        # Matches: COURSE(BATCH_SECTION) e.g., CSE224(68_B2) or SWE111(42_A) or CSE491(63_RE_B) or CSE315(RE_A(3C)(SE))
        # This regex relaxes the end matching to allow trailing info like (3C) or missing parenthesis
        m = re.match(r'^([A-Z]{2,5}\s*\d{2,4})\s*\(\s*([A-Za-z0-9]+(?:_[A-Za-z0-9]+)*)\s*[_.\-]\s*([A-Z0-9]+)', cleaned, re.IGNORECASE)
        
        # If it doesn't match the parens format, try the old hyphens format just in case
        if not m:
            m = re.match(r'^([A-Z]{2,5}\s*\d{2,4})\s*[-\s]\s*([A-Za-z0-9]+(?:_[A-Za-z0-9]+)*)\s*[-\s]\s*([A-Z][A-Z0-9\-]*)', cleaned, re.IGNORECASE)
            
        if not m:
            return {"courseCode": None, "batch": None, "section": None, "labSection": None}
        
        courseCode = re.sub(r'\s+', '', m.group(1).upper())
        batch = m.group(2)
        full_section = m.group(3).upper().replace("-", "")
        
        lab_match = re.match(r'^([A-Z]+)(\d)$', full_section)
        if lab_match and lab_match.group(2) in ("1", "2"):
            return {
                "courseCode": courseCode,
                "batch": batch,
                "section": lab_match.group(1),
                "labSection": lab_match.group(2)
            }
            
        return {
            "courseCode": courseCode,
            "batch": batch,
            "section": full_section,
            "labSection": None
        }

    def normalize_time(self, raw: str):
        if not raw:
            return None
        raw_str = str(raw).strip()
        m = re.search(r'(\d{1,2})[:.،](\d{2})\s*(?:AM|PM)?\s*[-–]\s*(\d{1,2})[:.،](\d{2})\s*(?:AM|PM)?', raw_str, re.IGNORECASE)
        if not m:
            return None
            
        startH, startM = int(m.group(1)), int(m.group(2))
        endH, endM = int(m.group(3)), int(m.group(4))
        
        def to_24(h):
            return h + 12 if h < 8 else h
            
        start_fmt = f"{to_24(startH):02d}:{startM:02d}"
        end_fmt = f"{to_24(endH):02d}:{endM:02d}"
        
        return {
            "original": raw_str,
            "start": start_fmt,
            "end": end_fmt
        }

    def parse(self):
        # Extract tables from PDF
        all_rows = []
        with pdfplumber.open(self.file_path) as pdf:
            for page in pdf.pages:
                tables = page.extract_tables()
                for table in tables:
                    for row in table:
                        all_rows.append(row)
        
        if not all_rows:
            raise Exception("No tables found in the PDF document.")

        # 1. Metadata
        effective_from = ""
        semester_label = ""
        department_label = ""
        
        for r in range(min(len(all_rows), 10)):
            row_str = " ".join([str(c or "") for c in all_rows[r]]).strip()
            if "effective" in row_str.lower(): effective_from = row_str
            if "department" in row_str.lower() or "dept" in row_str.lower(): department_label = row_str
            if re.search(r'\d{4}', row_str) and re.search(r'summer|fall|spring|winter', row_str, re.IGNORECASE):
                semester_label = row_str
                
        # 2. Header Row
        col_header_row_index = -1
        col_role = {}
        for r in range(min(len(all_rows), 30)):
            class_c, course_c, teacher_c = 0, 0, 0
            for c, val in enumerate(all_rows[r]):
                val = str(val or "").strip().lower()
                if "room" in val or "class" in val:
                    col_role[c] = "room"
                    class_c += 1
                elif val == "course":
                    col_role[c] = "course"
                    course_c += 1
                elif val == "teacher":
                    col_role[c] = "teacher"
                    teacher_c += 1
            if class_c >= 1 and course_c >= 2 and teacher_c >= 2:
                col_header_row_index = r
                break
                
        if col_header_row_index == -1:
            raise Exception("Could not find column header row (Room / Course / Teacher).")
            
        room_col = next((c for c, role in col_role.items() if role == "room"), -1)
        course_cols = sorted([c for c, role in col_role.items() if role == "course"])
        teacher_cols = sorted([c for c, role in col_role.items() if role == "teacher"])
        
        pairs = [{"courseCol": cc, "teacherCol": teacher_cols[i] if i < len(teacher_cols) else -1} for i, cc in enumerate(course_cols)]
        
        # 3. Time Headers
        time_for_pair = {}
        scan_range = [col_header_row_index - 3, col_header_row_index - 2, col_header_row_index - 1, col_header_row_index + 1]
        for r in [x for x in scan_range if x >= 0]:
            hits = 0
            temp_map = {}
            for pair in pairs:
                c_idx = pair["courseCol"]
                val = str(all_rows[r][c_idx] or "").strip()
                t_obj = self.normalize_time(val)
                if not t_obj:
                    # Sometimes the time header is in the room column above it
                    val_left = str(all_rows[r][c_idx - 1] or "").strip()
                    t_obj = self.normalize_time(val_left)
                if t_obj:
                    temp_map[c_idx] = t_obj
                    hits += 1
            if hits >= 2:
                time_for_pair = temp_map
                break
                
        if len(time_for_pair) < 2:
            raise Exception("Could not reliably detect time slots above Course columns.")

        # 4. Extract Classes
        classes = []
        conflicts = []
        unparsed = []
        
        current_day = None
        # Pre-scan rows before the header to catch the first day (usually Saturday)
        for r in range(col_header_row_index + 1):
            for cell in all_rows[r]:
                cell_str = str(cell or "").strip().lower()
                if cell_str in self.days_lower:
                    current_day = self.day_names_map[cell_str]
                    
        for r in range(col_header_row_index + 1, len(all_rows)):
            row = all_rows[r]
            
            # Check for Day row (e.g., SATURDAY, SUNDAY)
            row_text = " ".join([str(c or "") for c in row]).strip()
            
            day_match = None
            for cell in row:
                cell_str = str(cell or "").strip().lower()
                if cell_str in self.days_lower:
                    day_match = self.day_names_map[cell_str]
                    break
            
            if day_match:
                current_day = day_match
                continue
                
            if not current_day:
                continue
                
            # If the row is just empty or headers repeated
            if "room" in row_text.lower() and "course" in row_text.lower():
                continue
                
            room_val = str(row[room_col] or "").strip()
            if not room_val:
                # Sometimes a row is split, but let's just skip empty room lines if they don't have courses
                pass
                
            for pair in pairs:
                c_idx = pair["courseCol"]
                t_idx = pair["teacherCol"]
                
                course_val = str(row[c_idx] or "").strip()
                teacher_val = str(row[t_idx] or "").strip() if t_idx != -1 else ""
                
                # Strip newlines from pdfplumber
                course_val = course_val.replace('\n', '')
                teacher_val = teacher_val.replace('\n', '')
                room_val_clean = room_val.replace('\n', '')
                
                if not course_val and not teacher_val:
                    continue
                    
                if course_val == "#ERROR!":
                    continue
                    
                parsed_course = self.parse_course_assignment(course_val)
                time_obj = time_for_pair.get(c_idx)
                
                class_record = {
                    "id": str(uuid.uuid4()),
                    "day": current_day,
                    "startTime": time_obj["start"] if time_obj else None,
                    "endTime": time_obj["end"] if time_obj else None,
                    "time": time_obj["original"] if time_obj else None,
                    "room": room_val_clean if room_val_clean else None,
                    "courseCode": parsed_course["courseCode"],
                    "batch": parsed_course["batch"],
                    "section": parsed_course["section"],
                    "labSection": parsed_course["labSection"],
                    "facultyCode": teacher_val if teacher_val else None,
                    "status": "PARSED",
                    "raw": {
                        "course": course_val,
                        "teacher": teacher_val,
                        "class": room_val_clean,
                        "time": time_obj["original"] if time_obj else None,
                        "row": r
                    }
                }
                
                if not class_record["facultyCode"]:
                    class_record["facultyCode"] = "TBA"
                
                if not class_record["courseCode"]:
                    class_record["status"] = "UNPARSED"
                    unparsed.append(class_record)
                elif not class_record["room"]:
                    class_record["status"] = "MISSING_ROOM"
                elif not class_record["startTime"]:
                    class_record["status"] = "MISSING_TIME"
                    
                classes.append(class_record)

        parsed_c = sum(1 for r in classes if r["status"] == "PARSED")
        unparsed_c = sum(1 for r in classes if r["status"] == "UNPARSED")
        missing_fac = sum(1 for r in classes if r["status"] == "MISSING_FACULTY")
        missing_room = sum(1 for r in classes if r["status"] == "MISSING_ROOM")
        missing_time = sum(1 for r in classes if r["status"] == "MISSING_TIME")
        
        total_course_cells = len(classes)
        source_coverage = int(round((parsed_c / total_course_cells) * 100)) if total_course_cells > 0 else 0
        
        batch_set = set(r["batch"] for r in classes if r.get("batch"))
        section_set = set(f"{r['batch']}-{r['section']}" for r in classes if r.get("batch") and r.get("section"))

        return {
            "department": "CSE",
            "effective_date": effective_from,
            "semester": semester_label,
            "parser_version": "V1",
            "parser_recommended": "CSERoutineParser",
            "match_confidence": 100,
            "total_extracted": len(classes),
            "preview_data": classes,
            "records_extracted": len(classes),
            "unparsed_count": unparsed_c,
            "conflicts": len(conflicts),
            "parse_report": {
                "total_course_cells": total_course_cells,
                "records_extracted": len(classes),
                "parsed": parsed_c,
                "unparsed": unparsed_c,
                "missing_faculty": missing_fac,
                "missing_room": missing_room,
                "missing_time": missing_time,
                "conflicts": len(conflicts),
                "source_coverage": source_coverage,
                "batch_count": len(batch_set),
                "section_count": len(section_set),
                "unparsed_details": unparsed
            }
        }
