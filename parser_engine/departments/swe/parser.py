import re
import json
from openpyxl import load_workbook
from openpyxl.cell import MergedCell

class SWERoutineParserV5:
    def __init__(self, file_path: str):
        self.file_path = file_path
        self.days_lower = {"saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"}
        self.day_names_map = {
            "saturday": "Saturday", "sunday": "Sunday", "monday": "Monday",
            "tuesday": "Tuesday", "wednesday": "Wednesday", "thursday": "Thursday", "friday": "Friday"
        }
        
    def _get_effective_cell_value(self, sheet, row, col):
        cell = sheet.cell(row=row, column=col)
        if isinstance(cell, MergedCell):
            for merged_range in sheet.merged_cells.ranges:
                if cell.coordinate in merged_range:
                    top_left_cell = sheet.cell(row=merged_range.min_row, column=merged_range.min_col)
                    return top_left_cell.value
        return cell.value

    def _get_cell_coord(self, sheet, row, col):
        return sheet.cell(row=row, column=col).coordinate

    def parse_course_assignment(self, raw: str):
        cleaned = re.sub(r'\s+', ' ', raw.strip())
        cleaned = re.sub(r'-+', '-', cleaned)
        
        # We handle: COURSE-BATCH-SECTION, COURSE BATCH SECTION, COURSE/BATCH/SECTION, COURSE-BATCH
        # Matches: SE331-41-DSG1 or SE331 41 A or GE324-43-C or SE331-41 or SE221-UC-A
        
        # Pattern 1: COURSE - BATCH - SECTION
        m = re.match(r'^([A-Z]{2,5}\s*\d{2,3})\s*[\-/\s]\s*([A-Z0-9]+)(?:\s*[\-/\s]\s*([A-Z0-9]+))?$', cleaned, re.IGNORECASE)
        
        if not m:
            return None
        
        courseCode = re.sub(r'\s+', '', m.group(1).upper())
        batch = m.group(2)
        
        major = None
        section = None
        labSection = None
        
        if m.group(3):
            full_section = m.group(3).upper().replace("-", "")
            major_match = re.match(r'^([A-Z]{2})([A-Z])(\d)?$', full_section)
            if major_match and major_match.group(1) in ("CS", "DS", "NM", "ST"):
                major = major_match.group(1)
                section = major_match.group(2)
                labSection = major_match.group(3)
            else:
                lab_match = re.match(r'^([A-Z]+)(\d)$', full_section)
                if lab_match and lab_match.group(2) in ("1", "2"):
                    section = lab_match.group(1)
                    labSection = lab_match.group(2)
                else:
                    section = full_section
                    
        # Extract major from course code if it's implicitly part of the course prefix
        if not major and courseCode:
            for m_candidate in ["CS", "DS", "NM", "ST"]:
                if courseCode.startswith(m_candidate):
                    major = m_candidate
                    break
                
        return {
            "courseCode": courseCode,
            "batch": batch,
            "major": major,
            "section": section,
            "labSection": labSection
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
        wb = load_workbook(self.file_path, data_only=False)
        
        sheet_name = None
        for name in wb.sheetnames:
            if "student" in name.lower():
                sheet_name = name
                break
        if not sheet_name:
            sheet_name = wb.sheetnames[0]
            
        sheet = wb[sheet_name]
        max_row = sheet.max_row
        max_col = sheet.max_column
        
        # 1. Metadata
        effective_from = ""
        semester_label = ""
        department_label = ""
        session_label = ""
        
        for r in range(1, min(max_row + 1, 10)):
            for c in range(1, max_col + 1):
                cell_val = str(self._get_effective_cell_value(sheet, r, c) or "").strip()
                if not cell_val: continue
                
                # Split cell text by newline and check each line to avoid combining disjoint text
                for line in cell_val.split('\n'):
                    line = line.strip()
                    if not line: continue
                    if "effective" in line.lower() and not effective_from:
                        effective_from = line
                    elif ("department" in line.lower() or "dept" in line.lower()) and not department_label:
                        department_label = line
                    elif re.search(r'\d{4}', line) and re.search(r'summer|fall|spring|winter', line, re.IGNORECASE) and not semester_label:
                        semester_label = line
                    elif "session" in line.lower() and not session_label:
                        session_label = line
                
        # 2. Header Row
        col_header_row_index = -1
        col_role = {}
        for r in range(1, min(max_row + 1, 25)):
            class_c, course_c, teacher_c = 0, 0, 0
            for c in range(1, max_col + 1):
                val = str(self._get_effective_cell_value(sheet, r, c) or "").strip().lower()
                if val == "class":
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
            raise Exception("Could not find column header row (Class / Course / Teacher).")
            
        room_col = next((c for c, role in col_role.items() if role == "room"), -1)
        course_cols = sorted([c for c, role in col_role.items() if role == "course"])
        teacher_cols = sorted([c for c, role in col_role.items() if role == "teacher"])
        
        pairs = [{"courseCol": cc, "teacherCol": teacher_cols[i] if i < len(teacher_cols) else -1} for i, cc in enumerate(course_cols)]
        
        # 3. Time Headers
        time_for_pair = {}
        scan_range = [col_header_row_index - 3, col_header_row_index - 2, col_header_row_index - 1, col_header_row_index + 1]
        for r in [x for x in scan_range if x >= 1]:
            hits = 0
            temp_map = {}
            for pair in pairs:
                for dc in [0, -1, 1, -2, 2]:
                    ci = pair["courseCol"] + dc
                    if ci < 1 or ci > max_col: continue
                    val = self._get_effective_cell_value(sheet, r, ci)
                    if not val: continue
                    t = self.normalize_time(str(val))
                    if t:
                        temp_map[pair["courseCol"]] = {
                            "start": t["start"], "end": t["end"], "original": t["original"],
                            "cell": self._get_cell_coord(sheet, r, ci)
                        }
                        hits += 1
                        break
            if hits >= 2:
                time_for_pair = temp_map
                break
                
        # 4. Parse Records
        records = []
        total_course_cells = 0
        current_day = None
        current_room = None
        current_room_cell = ""
        
        for r in range(col_header_row_index + 1, max_row + 1):
            # Check day
            for c in range(1, min(max_col + 1, 4)):
                val = str(self._get_effective_cell_value(sheet, r, c) or "").strip().lower()
                if val in self.days_lower:
                    current_day = self.day_names_map[val]
                    current_room = None
                    break
                    
            if room_col != -1:
                raw_room = str(self._get_effective_cell_value(sheet, r, room_col) or "").strip()
                if raw_room and raw_room.lower() not in self.days_lower:
                    current_room = raw_room
                    current_room_cell = self._get_cell_coord(sheet, r, room_col)
                    
            if not current_day:
                continue
                
            for pair in pairs:
                cc = pair["courseCol"]
                tc = pair["teacherCol"]
                
                raw_course_val = str(self._get_effective_cell_value(sheet, r, cc) or "").strip()
                raw_teacher_val = str(self._get_effective_cell_value(sheet, r, tc) or "").strip() if tc != -1 else ""
                
                if not raw_course_val or raw_course_val.lower() in self.days_lower:
                    continue
                
                total_course_cells += 1
                course_cell = self._get_cell_coord(sheet, r, cc)
                teacher_cell = self._get_cell_coord(sheet, r, tc) if tc != -1 else ""
                time_info = time_for_pair.get(cc)
                
                # Support multiple courses separated by \n or ,
                raw_courses = [x.strip() for x in re.split(r'[\n,]', raw_course_val) if x.strip()]
                
                for idx, raw_course in enumerate(raw_courses):
                    parsed_course = self.parse_course_assignment(raw_course)
                    
                    facultyCode = raw_teacher_val if raw_teacher_val else None
                    room = current_room if current_room else None
                    
                    if not facultyCode:
                        facultyCode = "TBA"
                    
                    # Strict Semantic Validation
                    status = "PARSED"
                    if facultyCode and facultyCode.lower() in self.days_lower:
                        status = "DAY_AS_FACULTY"
                    elif room and room.lower() in self.days_lower:
                        status = "DAY_AS_ROOM"
                    elif parsed_course and parsed_course["courseCode"] and parsed_course["courseCode"].lower() in self.days_lower:
                        status = "DAY_AS_COURSE"
                    elif parsed_course and parsed_course["batch"] and (parsed_course["batch"].lower() in self.days_lower or not parsed_course["batch"].isnumeric()):
                        status = "INVALID_BATCH"
                    elif parsed_course and parsed_course["section"] and parsed_course["section"].lower() in self.days_lower:
                        status = "INVALID_SECTION"
                    elif not parsed_course or not parsed_course["courseCode"] or not parsed_course["batch"]:
                        status = "UNPARSED"
                    elif not room:
                        status = "MISSING_ROOM"
                    elif not time_info:
                        status = "MISSING_TIME"
                        
                    records.append({
                        "day": current_day,
                        "room": room,
                        "courseCode": parsed_course["courseCode"] if parsed_course else None,
                        "batch": parsed_course["batch"] if parsed_course else None,
                        "major": parsed_course["major"] if parsed_course else None,
                        "section": parsed_course["section"] if parsed_course else None,
                        "labSection": parsed_course["labSection"] if parsed_course else None,
                        "facultyCode": facultyCode,
                        "startTime": time_info["start"] if time_info else None,
                        "endTime": time_info["end"] if time_info else None,
                        
                        "teacherInitials": facultyCode,
                        "teacher": None,
                        "rawRoom": room,
                        
                        "time": {
                            "original": time_info["original"],
                            "start": time_info["start"],
                            "end": time_info["end"]
                        } if time_info else None,
                        
                        "source": {
                            "sheet": sheet_name,
                            "classCell": current_room_cell,
                            "courseCell": course_cell,
                            "teacherCell": teacher_cell,
                            "timeHeaderCell": time_info["cell"] if time_info else ""
                        },
                        
                        "raw": {
                            "class": current_room or "",
                            "course": raw_course,
                            "teacher": raw_teacher_val
                        },
                        
                        "status": status,
                        "id": f"cls_{r}_{cc}_{len(records)}"
                    })
                
        if len(records) == 0:
            raise Exception("No class records found. Confirm the file is the SWE Student Routine Excel.")
            
        parsed_c = sum(1 for r in records if r["status"] == "PARSED")
        unparsed_c = sum(1 for r in records if r["status"] == "UNPARSED")
        missing_fac = sum(1 for r in records if r["status"] == "MISSING_FACULTY")
        missing_room = sum(1 for r in records if r["status"] == "MISSING_ROOM")
        missing_time = sum(1 for r in records if r["status"] == "MISSING_TIME")
        
        source_coverage = int(round((len(records) / total_course_cells) * 100)) if total_course_cells > 0 else 0
        
        batch_set = set(r["batch"] for r in records if r.get("batch"))
        section_set = set(f"{r['batch']}-{r['section']}" for r in records if r.get("batch") and r.get("section"))
        
        return {
            "parser_recommended": "SWE_STUDENT_ROUTINE_V4",
            "match_confidence": 99,
            "department": "SWE",
            "effective_date": effective_from,
            "semester": semester_label,
            "session": session_label,
            "metadata": {
                "sheet": sheet_name,
                "effectiveFrom": effective_from,
                "semester": semester_label,
                "session": session_label,
                "department": department_label,
                "columnHeaderRow": col_header_row_index
            },
            "parse_report": {
                "total_course_cells": total_course_cells,
                "records_extracted": len(records),
                "parsed": parsed_c,
                "unparsed": unparsed_c,
                "missing_faculty": missing_fac,
                "missing_room": missing_room,
                "missing_time": missing_time,
                "conflicts": 0,
                "source_coverage": source_coverage,
                "batch_count": len(batch_set),
                "section_count": len(section_set)
            },
            "records_extracted": len(records),
            "conflicts": 0,
            "preview_data": records
        }

    def run(self):
        return self.parse()
