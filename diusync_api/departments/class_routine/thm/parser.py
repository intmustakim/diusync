import re
import json
import os
import pdfplumber

class THMRoutineParser:
    def __init__(self, file_path: str):
        self.file_path = file_path
        self.classes = []
        self.department = "THM"

    def normalize_time(self, raw: str):
        if not raw:
            return None
        raw_str = str(raw).strip()
        m = re.search(r'(\d{1,2})[:.،]?(\d{2})?\s*(AM|PM)?\s*[-–]\s*(\d{1,2})[:.،]?(\d{2})?\s*(AM|PM)?', raw_str, re.IGNORECASE)
        if not m:
            return None
            
        startH = int(m.group(1))
        startM = int(m.group(2)) if m.group(2) else 0
        startPeriod = m.group(3).upper() if m.group(3) else None
        
        endH = int(m.group(4))
        endM = int(m.group(5)) if m.group(5) else 0
        endPeriod = m.group(6).upper() if m.group(6) else None
        
        # Heuristics for missing AM/PM
        if not startPeriod and not endPeriod:
            startPeriod = "AM" if startH >= 8 and startH < 12 else "PM"
            endPeriod = "PM" if endH < 8 or endH == 12 else "AM"
        elif not startPeriod and endPeriod:
            startPeriod = "AM" if startH >= 8 and startH < 12 else endPeriod
            
        def to_24(h, p):
            if p == "PM" and h != 12:
                return h + 12
            if p == "AM" and h == 12:
                return 0
            return h

        start_24 = to_24(startH, startPeriod)
        end_24 = to_24(endH, endPeriod)
        
        return {
            "start": f"{start_24:02d}:{startM:02d}",
            "end": f"{end_24:02d}:{endM:02d}"
        }

    def parse_thm_cell(self, cell_text: str):
        if not cell_text: return []
        # Split by '\n[' followed by a number to separate multiple classes, avoiding things like '\n[Lab-1]'
        blocks = re.split(r'\n(?=\[\d)', str(cell_text).strip())
        
        classes = []
        for block in blocks:
            lines = block.split('\n')
            if not lines: continue
            
            line0 = lines[0].strip()
            batch_match = re.search(r'\[(.*?)\]', line0)
            batch_str = batch_match.group(1).strip() if batch_match else "00"
            
            b_match = re.search(r'(\d+)\s*([A-Za-z0-9]*)', batch_str)
            batch = b_match.group(1) if b_match else "00"
            section = b_match.group(2) if b_match and b_match.group(2) else ""
            
            code_match = re.search(r'\]\s*([A-Za-z0-9\-]+)', line0)
            course_code = code_match.group(1).strip() if code_match else "UNKNOWN"
            
            rest = " ".join(lines[1:]).strip()
            
            # Extract Section
            sec_match = re.search(r'\(Sec[.\-]?\s*([A-Za-z0-9]+)\)', rest, re.IGNORECASE)
            if sec_match:
                section = sec_match.group(1).strip()
            elif not section:
                section = "A"
            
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

    def parse(self) -> Dict[str, Any]:
        ext = os.path.splitext(self.file_path)[1].lower()
        if ext != '.pdf':
            return {
                "department": self.department,
                "preview_data": [],
                "records_extracted": 0,
                "conflicts": 0,
                "error": "The THM parser expects a PDF file."
            }

        try:
            with pdfplumber.open(self.file_path) as pdf:
                if len(pdf.pages) == 0:
                    return {"error": "Empty PDF"}
                    
                # IMAGE PDF DETECTION
                # Check if the PDF has virtually zero text characters
                total_chars = sum(len(page.chars) for page in pdf.pages)
                if total_chars < 50:
                    return {
                        "department": self.department,
                        "preview_data": [],
                        "records_extracted": 0,
                        "conflicts": 0,
                        "error": "The provided PDF is an image-based scan (0 text characters). The algorithm is ready, but please provide a valid text-based vector PDF."
                    }

                for page_num, page in enumerate(pdf.pages):
                    # For complex tables with invisible borders, pdfplumber needs tweaked settings
                    table_settings = {
                        "vertical_strategy": "lines",
                        "horizontal_strategy": "lines",
                        "intersection_y_tolerance": 15,
                        "intersection_x_tolerance": 15,
                    }
                    
                    tables = page.extract_tables(table_settings)
                    
                    # If lines strategy fails to find tables (e.g. text-only borders), use text strategy
                    if not tables:
                        table_settings = {
                            "vertical_strategy": "text",
                            "horizontal_strategy": "text",
                        }
                        tables = page.extract_tables(table_settings)

                    for table in tables:
                        # Find Header Row
                        header_row_idx = -1
                        time_slots = []
                        
                        for idx, row in enumerate(table[:10]):
                            if not row: continue
                            row_text = " ".join([str(c) for c in row if c]).lower()
                            if "am" in row_text or "pm" in row_text:
                                header_row_idx = idx
                                # Extract time slots from this row
                                for col_idx, cell in enumerate(row):
                                    times = self.normalize_time(str(cell))
                                    if times:
                                        time_slots.append({
                                            "col_idx": col_idx,
                                            "start_time": times["start"],
                                            "end_time": times["end"]
                                        })
                                break
                                
                        if header_row_idx == -1 or not time_slots:
                            continue
                            
                        current_day = "Unknown"
                        
                        # Process data rows
                        for row_idx in range(header_row_idx + 1, len(table)):
                            row = table[row_idx]
                            if not row or len(row) < 2: continue
                            
                            # Handle Days (could be merged across rows)
                            day_val = str(row[0]).strip() if row[0] else ""
                            if day_val.lower() in ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"]:
                                current_day = day_val.capitalize()
                            
                            room_val = str(row[1]).strip() if len(row) > 1 and row[1] else ""
                            # Sometimes room is in col 0 if day is None (merged)
                            if not room_val and day_val and day_val.lower() not in ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"]:
                                room_val = day_val
                                
                            if not room_val or room_val == "None":
                                continue
                                
                            # Iterate time slots
                            for slot in time_slots:
                                col_idx = slot["col_idx"]
                                if col_idx < len(row):
                                    cell_val = row[col_idx]
                                    if cell_val and str(cell_val).strip() and cell_val != "None":
                                        parsed_classes = self.parse_thm_cell(str(cell_val))
                                        
                                        rooms = [r.strip() for r in room_val.split('/')]
                                        
                                        for i, parsed in enumerate(parsed_classes):
                                            if parsed["courseCode"] != "UNKNOWN":
                                                assigned_room = room_val
                                                if len(parsed_classes) == len(rooms) and len(rooms) > 1:
                                                    assigned_room = rooms[i]
                                                    if rooms[0].startswith("R-") and not assigned_room.startswith("R-") and assigned_room.isdigit():
                                                        assigned_room = f"R-{assigned_room}"
                                                        
                                                self.classes.append({
                                                    "batch": parsed["batch"],
                                                    "section": parsed["section"],
                                                    "day": current_day,
                                                    "startTime": slot["start_time"],
                                                    "endTime": slot["end_time"],
                                                    "courseCode": parsed["courseCode"],
                                                    "courseName": parsed["courseName"],
                                                    "facultyCode": parsed["teacher"],
                                                    "room": assigned_room,
                                                    "confidence": 0.95
                                                })
            
            return {
                "department": self.department,
                "preview_data": self.classes,
                "records_extracted": len(self.classes),
                "conflicts": 0,
                "error": None
            }

        except Exception as e:
            return {
                "department": self.department,
                "preview_data": [],
                "records_extracted": 0,
                "conflicts": 0,
                "error": f"THM pdfplumber Parser Error: {str(e)}"
            }

if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        parser = THMRoutineParser(sys.argv[1])
        print(json.dumps(parser.parse(), indent=2))
