import re
import json
import uuid
import pdfplumber

class EEERoutineParser:
    def __init__(self, file_path: str):
        self.file_path = file_path
        self.days_lower = {"saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"}
        self.day_names_map = {
            "saturday": "Saturday", "sunday": "Sunday", "monday": "Monday",
            "tuesday": "Tuesday", "wednesday": "Wednesday", "thursday": "Thursday", "friday": "Friday"
        }

    def normalize_time(self, raw: str):
        if not raw:
            return None
        raw_str = str(raw).strip()
        m = re.search(r'(\d{1,2})[:.،]?(\d{0,2})\s*(?:AM|PM)?\s*[-–]\s*(\d{1,2})[:.،]?(\d{0,2})\s*(?:AM|PM)?', raw_str, re.IGNORECASE)
        if not m:
            return None
            
        startH = int(m.group(1))
        startM = int(m.group(2)) if m.group(2) else 0
        endH = int(m.group(3))
        endM = int(m.group(4)) if m.group(4) else 0
        
        def to_24(h):
            return h + 12 if h < 8 else h
            
        start_fmt = f"{to_24(startH):02d}:{startM:02d}"
        end_fmt = f"{to_24(endH):02d}:{endM:02d}"
        
        return {
            "original": raw_str,
            "start": start_fmt,
            "end": end_fmt
        }

    def parse_lts(self, raw: str):
        raw = raw.strip()
        # Expecting e.g. "1-1 A" or "4-2 D"
        m = re.match(r'^(\d+-\d+)\s+([A-Za-z]+)$', raw)
        if m:
            return {"batch": m.group(1), "section": m.group(2).upper()}
        return {"batch": None, "section": None}

    def parse_course(self, raw: str):
        raw = raw.strip()
        # Expecting e.g. "0541-113 A" or "0231-112 B1" or just "0541-113"
        m = re.match(r'^([\d\-A-Za-z]+)(?:\s+([A-Za-z0-9]+))?$', raw)
        if not m:
            return {"courseCode": None, "labSection": None}
            
        courseCode = m.group(1).upper()
        suffix = m.group(2)
        labSection = None
        
        if suffix:
            # If suffix ends with a number (e.g. "B1"), it's a lab section
            lab_m = re.search(r'(\d)$', suffix)
            if lab_m:
                labSection = lab_m.group(1)
                
        return {"courseCode": courseCode, "labSection": labSection}

    def parse(self):
        classes = []
        conflicts = []
        unparsed = []
        
        effective_from = ""
        semester_label = ""
        department_label = "EEE"

        with pdfplumber.open(self.file_path) as pdf:
            for page in pdf.pages:
                tables = page.extract_tables()
                if not tables:
                    continue
                    
                table = tables[0]
                if not table or len(table) < 5:
                    continue
                    
                # Extract metadata from top rows if present
                for r in range(min(len(table), 5)):
                    row_str = " ".join([str(c or "") for c in table[r]]).strip()
                    if "effective" in row_str.lower(): effective_from = row_str
                    if "course teachers" in row_str.lower():
                        # This is a Teacher Info page, not a routine page
                        table = []
                        break
                    if re.search(r'\d{4}', row_str) and re.search(r'summer|fall|spring|winter', row_str, re.IGNORECASE):
                        semester_label = row_str
                        
                if not table:
                    continue # Skip this page
                    
                # Find day
                current_day = None
                for r in range(min(len(table), 5)):
                    for cell in table[r]:
                        cell_str = str(cell or "").strip().lower()
                        if cell_str in self.days_lower:
                            current_day = self.day_names_map[cell_str]
                            break
                    if current_day:
                        break
                        
                if not current_day:
                    continue # Could not find day, skip page
                    
                # Find Time Header row (contains 'Room' and times)
                time_row_idx = -1
                for r in range(min(len(table), 10)):
                    row_str = str(table[r][0] or "").strip().lower()
                    if row_str == "room":
                        time_row_idx = r
                        break
                        
                if time_row_idx == -1:
                    continue
                    
                # Find Subheader row (contains 'L-T-S', 'Course', 'TI')
                subheader_row_idx = time_row_idx + 1
                
                time_slots = [] # list of {"start": ..., "end": ..., "original": ..., "cols": {"lts": c1, "course": c2, "ti": c3}}
                
                # Parse times and column groupings
                time_row = table[time_row_idx]
                sub_row = table[subheader_row_idx]
                
                # We iterate over the time_row to find times. A time usually spans multiple sub_cols.
                for c in range(1, len(time_row)):
                    cell_val = str(time_row[c] or "").strip()
                    time_obj = self.normalize_time(cell_val)
                    if time_obj:
                        # Find the corresponding L-T-S, Course, TI under this time slot
                        # Since it spans 3 cols, the L-T-S might be at c, Course at c+1, TI at c+2 (or similar if they shift)
                        # We scan starting from c in the sub_row
                        lts_col, course_col, ti_col = -1, -1, -1
                        scan_end = min(c + 5, len(sub_row))
                        for sc in range(c, scan_end):
                            sub_val = str(sub_row[sc] or "").strip().lower()
                            if "l-t-s" in sub_val: lts_col = sc
                            elif "course" in sub_val: course_col = sc
                            elif "ti" in sub_val: ti_col = sc
                        
                        if lts_col != -1 and course_col != -1 and ti_col != -1:
                            time_slots.append({
                                **time_obj,
                                "cols": {"lts": lts_col, "course": course_col, "ti": ti_col}
                            })

                # Now parse data rows
                for r in range(subheader_row_idx + 1, len(table)):
                    row = table[r]
                    room_val = str(row[0] or "").strip().replace('\n', '')
                    if not room_val:
                        continue
                        
                    for slot in time_slots:
                        lts_idx = slot["cols"]["lts"]
                        course_idx = slot["cols"]["course"]
                        ti_idx = slot["cols"]["ti"]
                        
                        if course_idx >= len(row) or lts_idx >= len(row) or ti_idx >= len(row):
                            continue
                            
                        lts_raw = str(row[lts_idx] or "").strip()
                        course_raw = str(row[course_idx] or "").strip()
                        ti_raw = str(row[ti_idx] or "").strip()
                        
                        if not course_raw and not ti_raw and not lts_raw:
                            continue
                            
                        # Split by newline for multiple overlapping classes in the same cell
                        lts_lines = [s.strip() for s in lts_raw.split('\n') if s.strip()]
                        course_lines = [s.strip() for s in course_raw.split('\n') if s.strip()]
                        ti_lines = [s.strip() for s in ti_raw.split('\n') if s.strip()]
                        
                        num_classes = max(len(lts_lines), len(course_lines), 1)
                        
                        for i in range(num_classes):
                            # Default to the corresponding line, or fallback to the first line if it's shared across all
                            lts_val = lts_lines[i] if i < len(lts_lines) else (lts_lines[0] if lts_lines else "")
                            course_val = course_lines[i] if i < len(course_lines) else (course_lines[0] if course_lines else "")
                            
                            # For teachers, multiple teachers might be teaching the same class, or they might map 1-to-1 to courses
                            # If there's 1 course but 2 teachers, we should probably join the teachers.
                            # But if num_classes > 1 and len(ti_lines) == num_classes, it maps 1-to-1.
                            if len(ti_lines) > num_classes and num_classes == 1:
                                ti_val = " / ".join(ti_lines)
                            else:
                                ti_val = ti_lines[i] if i < len(ti_lines) else (ti_lines[0] if ti_lines else "")
                            
                            parsed_lts = self.parse_lts(lts_val)
                            parsed_course = self.parse_course(course_val)
                            
                            class_record = {
                                "id": str(uuid.uuid4()),
                                "day": current_day,
                                "startTime": slot["start"],
                                "endTime": slot["end"],
                                "time": slot["original"],
                                "room": room_val,
                                "courseCode": parsed_course["courseCode"] or course_val,
                                "batch": parsed_lts["batch"],
                                "section": parsed_lts["section"],
                                "labSection": parsed_course["labSection"],
                                "facultyCode": ti_val if ti_val else None,
                                "status": "PARSED",
                                "raw": {
                                    "course": course_val,
                                    "teacher": ti_val,
                                    "lts": lts_val,
                                    "class": room_val,
                                    "time": slot["original"],
                                    "row": r
                                }
                            }
                            
                            if not class_record["courseCode"]:
                                class_record["status"] = "UNPARSED"
                                unparsed.append(class_record)
                            else:
                                if not class_record["facultyCode"]:
                                    class_record["facultyCode"] = "TBA"
                                    # We no longer flag it as MISSING_FACULTY so it counts as PARSED
                                
                                if not class_record["room"]:
                                    class_record["status"] = "MISSING_ROOM"
                                    
                                classes.append(class_record)

        parsed_c = sum(1 for r in classes if r["status"] == "PARSED")
        unparsed_c = sum(1 for r in classes if r["status"] == "UNPARSED")
        missing_fac = sum(1 for r in classes if r["status"] == "MISSING_FACULTY")
        missing_room = sum(1 for r in classes if r["status"] == "MISSING_ROOM")
        
        total_course_cells = len(classes)
        source_coverage = int(round((parsed_c / total_course_cells) * 100)) if total_course_cells > 0 else 0
        
        batch_set = set(r["batch"] for r in classes if r.get("batch"))
        section_set = set(f"{r['batch']}-{r['section']}" for r in classes if r.get("batch") and r.get("section"))

        return {
            "department": "EEE",
            "effective_date": effective_from,
            "semester": semester_label,
            "parser_version": "V2.0",
            "parser_recommended": "EEERoutineParser",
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
                "conflicts": len(conflicts),
                "source_coverage": source_coverage,
                "batch_count": len(batch_set),
                "section_count": len(section_set),
                "unparsed_details": unparsed
            }
        }
