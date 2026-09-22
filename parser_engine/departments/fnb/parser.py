import json
import re
import openpyxl
from openpyxl.utils import range_boundaries
from typing import Dict, Any, List

class FNBRoutineParser:
    def __init__(self, file_path: str):
        self.file_path = file_path
        self.classes = []
        self.department = "FNB"
        
        # Regex to extract: Code, Name, Teacher, Section
        self.cell_regex = re.compile(
            r'^([A-Z\d]{3,4}-\d{3})[\s,-]+(.*?)(?:,?\s*CT:\s*([A-Za-z\s]+?))?(?:,?\s*Sec:\s*([0-9A-Za-z]+))?\s*,?\s*$',
            re.IGNORECASE
        )

    def parse(self) -> Dict[str, Any]:
        try:
            wb = openpyxl.load_workbook(self.file_path, data_only=True)
            sheet = wb.active
            
            # Step 1: Unmerge all cells by copying the top-left value into all sub-cells
            # Create a dictionary of all merged cell values mapping row,col -> value
            unmerged_values = {}
            for merged_range in list(sheet.merged_cells.ranges):
                min_col, min_row, max_col, max_row = range_boundaries(str(merged_range))
                top_left_val = sheet.cell(row=min_row, column=min_col).value
                
                for r in range(min_row, max_row + 1):
                    for c in range(min_col, max_col + 1):
                        unmerged_values[(r, c)] = top_left_val
            
            # Helper function to get value either from unmerged dict or direct cell
            def get_val(r: int, c: int):
                if (r, c) in unmerged_values:
                    return unmerged_values[(r, c)]
                return sheet.cell(row=r, column=c).value

            # Step 2: Find the header row
            header_row_index = -1
            time_slots = []
            
            for row_idx in range(1, min(sheet.max_row + 1, 30)):
                row_vals = [str(get_val(row_idx, c)).strip().lower() for c in range(1, min(sheet.max_column + 1, 30)) if get_val(row_idx, c) is not None]
                if 'day' in row_vals and 'time' in row_vals:
                    header_row_index = row_idx
                    # Extract time slots
                    for col_idx in range(3, sheet.max_column + 1):
                        val = get_val(row_idx, col_idx)
                        if val and isinstance(val, str) and '-' in val:
                            times = val.split('-')
                            if len(times) == 2:
                                start_time = times[0].strip().upper()
                                end_time = times[1].strip().upper()
                                time_slots.append({
                                    "col_idx": col_idx,
                                    "start_time": start_time,
                                    "end_time": end_time
                                })
                    break
                    
            if header_row_index == -1:
                return {"error": "Could not find 'Day' and 'Time' header row in the Excel file"}
                
            current_day = "Unknown"
            
            # Step 3: Iterate through data rows
            for row_idx in range(header_row_index + 1, sheet.max_row + 1):
                day_val = get_val(row_idx, 1)
                room_val = get_val(row_idx, 2)
                
                if day_val and isinstance(day_val, str) and day_val.strip():
                    day_lower = day_val.strip().lower()
                    if day_lower in ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday']:
                        current_day = day_val.strip().capitalize()
                        
                if not room_val or str(room_val).strip() == "":
                    continue # Skip empty rows
                    
                room_name = str(room_val).strip()
                
                # Iterate columns mapped to time slots
                for slot in time_slots:
                    cell_val = get_val(row_idx, slot["col_idx"])
                    if cell_val and isinstance(cell_val, str) and cell_val.strip():
                        class_text = cell_val.strip()
                        
                        match = self.cell_regex.match(class_text)
                        if match:
                            course_code = match.group(1).strip()
                            course_name = match.group(2).strip().rstrip(',')
                            teacher = match.group(3).strip() if match.group(3) else ""
                            section = match.group(4).strip().upper() if match.group(4) else "A"
                            
                            # Infer batch from section
                            batch_match = re.match(r'(\d+)', section)
                            batch = batch_match.group(1) if batch_match else "00"
                            
                            self.classes.append({
                                "batch": batch,
                                "section": section,
                                "day": current_day,
                                "startTime": slot["start_time"],
                                "endTime": slot["end_time"],
                                "courseCode": course_code,
                                "courseName": course_name,
                                "facultyCode": teacher,
                                "room": room_name,
                                "confidence": 0.95
                            })
                        else:
                            # Fallback for malformed cells
                            parts = class_text.split(',')
                            course_code = parts[0].strip() if len(parts) > 0 else "UNKNOWN"
                            
                            self.classes.append({
                                "batch": "00",
                                "section": "A",
                                "day": current_day,
                                "startTime": slot["start_time"],
                                "endTime": slot["end_time"],
                                "courseCode": course_code,
                                "courseName": class_text,
                                "facultyCode": "TBA",
                                "room": room_name,
                                "confidence": 0.5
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
                "error": f"F&B openpyxl Parser Error: {str(e)}"
            }

if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        parser = FNBRoutineParser(sys.argv[1])
        print(json.dumps(parser.parse(), indent=2))
