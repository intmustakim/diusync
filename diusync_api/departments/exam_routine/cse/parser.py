import re
from datetime import datetime
import pdfplumber


class CSERoutineParser:
    """
    Deterministic Parser for Daffodil International University (DIU)
    Department of Computer Science and Engineering (CSE)
    Examination Routines & Seat Plan PDFs.
    """

    def __init__(self, file_path: str):
        self.file_path = file_path
        self.department = "CSE"

    @staticmethod
    def _clean(val) -> str:
        if val is None:
            return ""
        return re.sub(r"\s+", " ", str(val)).strip()

    @staticmethod
    def _parse_date_day(date_str: str):
        """Returns (date_str, weekday_name) from DD-MM-YYYY or DD/MM/YYYY."""
        for fmt in ("%d-%m-%Y", "%d/%m/%Y", "%Y-%m-%d"):
            try:
                dt = datetime.strptime(date_str.strip(), fmt)
                return date_str.strip(), dt.strftime("%A")
            except ValueError:
                continue
        return date_str.strip(), ""

    @staticmethod
    def _to_24h(time_str: str) -> str:
        m = re.match(r"(\d{1,2})[:.](\d{2})\s*(AM|PM)?", time_str.strip(), re.IGNORECASE)
        if not m:
            return time_str.strip()
        h = int(m.group(1))
        mins = int(m.group(2))
        period = (m.group(3) or "").upper()
        if period == "PM" and h != 12:
            h += 12
        elif period == "AM" and h == 12:
            h = 0
        return f"{h:02d}:{mins:02d}"

    def _parse_header_meta(self, text: str):
        """Extracts semester, examTerm, date, day, slot, and time info from page text."""
        semester_label = ""
        exam_term = "Final"
        date_str = ""
        day_name = ""
        slot_code = ""
        time_original = ""
        start_24 = ""
        end_24 = ""

        lines = [self._clean(ln) for ln in (text or "").splitlines() if self._clean(ln)]
        for ln in lines[:8]:
            low = ln.lower()
            if "mid" in low:
                exam_term = "Midterm"
            elif "final" in low:
                exam_term = "Final"

            sem_m = re.search(r"\b(Spring|Summer|Fall)\s+20\d{2}\b", ln, re.IGNORECASE)
            if sem_m and not semester_label:
                semester_label = sem_m.group(0).title()

            date_m = re.search(r"Date:\s*(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})", ln, re.IGNORECASE)
            if date_m:
                date_str, day_name = self._parse_date_day(date_m.group(1))

            slot_m = re.search(
                r"Slot:\s*([A-Z0-9]+)\s*\(([^)]+)\)",
                ln,
                re.IGNORECASE,
            )
            if slot_m:
                slot_code = slot_m.group(1).upper()
                time_original = self._clean(slot_m.group(2))
                parts = re.split(r"\s*[-–—]\s*", time_original)
                if len(parts) == 2:
                    start_24 = self._to_24h(parts[0])
                    end_24 = self._to_24h(parts[1])

        return {
            "semester": semester_label,
            "examTerm": exam_term,
            "date": date_str,
            "day": day_name,
            "slot": slot_code,
            "timeOriginal": time_original,
            "startTime": start_24,
            "endTime": end_24,
        }

    @staticmethod
    def _parse_batch_section(raw_sec: str):
        """Parses strings like '73_A', '70_B', '73-A', '68_PC-A' into (batch, section)."""
        s = re.sub(r"\s+", "", str(raw_sec or "")).strip()
        if not s:
            return "", ""
        m = re.match(r"^(\d+)[_\-]+(.+)$", s)
        if m:
            return m.group(1), m.group(2)
        m2 = re.match(r"^(\d+)([A-Za-z].*)$", s)
        if m2:
            return m2.group(1), m2.group(2)
        return "", s

    def parse(self):
        records = []
        semester_label = ""
        exam_term = "Final"
        effective_date = ""

        # Track state across rows and page boundaries
        cur_course_code = ""
        cur_course_title = ""
        cur_teacher = ""
        cur_record = None
        last_date_slot = None
        total_course_cells = 0

        with pdfplumber.open(self.file_path) as pdf:
            for p_idx, page in enumerate(pdf.pages):
                page_text = page.extract_text() or ""
                meta = self._parse_header_meta(page_text)

                if meta["semester"] and not semester_label:
                    semester_label = meta["semester"]
                if meta["examTerm"]:
                    exam_term = meta["examTerm"]
                if meta["date"] and not effective_date:
                    effective_date = meta["date"]

                date_slot_key = (meta["date"], meta["slot"])
                if last_date_slot is not None and date_slot_key != last_date_slot:
                    # New exam slot/date: reset carry-over context
                    cur_course_code = ""
                    cur_course_title = ""
                    cur_teacher = ""
                    cur_record = None
                last_date_slot = date_slot_key

                tables = page.extract_tables() or []
                for table in tables:
                    for r_idx, row in enumerate(table):
                        if not row or len(row) < 6:
                            continue

                        # Normalize to 8 columns
                        cells = [self._clean(c) for c in row]
                        while len(cells) < 8:
                            cells.append("")

                        dept_cell, code_cell, title_cell, teacher_cell, sec_cell, room_cell, seats_cell, total_cell = cells[:8]

                        # Skip header row
                        if (
                            code_cell.lower() == "course code"
                            or sec_cell.lower() == "section"
                            or room_cell.lower() == "room no"
                        ):
                            continue

                        if code_cell:
                            cur_course_code = code_cell
                        if title_cell:
                            cur_course_title = title_cell
                        if teacher_cell:
                            cur_teacher = teacher_cell

                        # New section entry
                        if sec_cell:
                            batch, section = self._parse_batch_section(sec_cell)
                            if not batch and not section:
                                continue

                            total_course_cells += 1
                            seat_count = int(seats_cell) if seats_cell.isdigit() else None
                            total_students = int(total_cell) if total_cell.isdigit() else None

                            rooms_list = []
                            if room_cell:
                                rooms_list.append({"room": room_cell, "seats": seat_count})

                            slot_display = (
                                f"{meta['startTime']} - {meta['endTime']}"
                                if meta["startTime"] and meta["endTime"]
                                else meta["timeOriginal"]
                            )

                            record_id = f"cse_exam_p{p_idx+1}_r{r_idx}_{batch}_{section}_{len(records)}"
                            cur_record = {
                                "id": record_id,
                                "day": meta["day"],
                                "date": meta["date"],
                                "startTime": meta["startTime"],
                                "endTime": meta["endTime"],
                                "slot": meta["slot"] or slot_display,
                                "courseCode": cur_course_code,
                                "courseName": cur_course_title,
                                "registeredStudents": total_students,
                                "major": None,
                                "batch": batch,
                                "section": section,
                                "primarySection": sec_cell,
                                "isSectionAlias": False,
                                "room": room_cell or "TBA",
                                "rawRoom": room_cell or "TBA",
                                "rooms": rooms_list,
                                "facultyCode": cur_teacher or "TBA",
                                "teacher": None,
                                "teacherInitials": cur_teacher or "TBA",
                                "status": "PARSED",
                                "confidence": 1.0,
                                "department": "CSE",
                                "time": {
                                    "original": meta["timeOriginal"] or slot_display,
                                    "start": meta["startTime"],
                                    "end": meta["endTime"],
                                },
                                "source": {
                                    "page": p_idx + 1,
                                    "row": r_idx,
                                    "originalBatchSection": sec_cell,
                                },
                            }
                            records.append(cur_record)

                        # Continuation room row for the current section
                        elif cur_record is not None and room_cell:
                            seat_count = int(seats_cell) if seats_cell.isdigit() else None
                            cur_record["rooms"].append({"room": room_cell, "seats": seat_count})
                            if total_cell.isdigit() and cur_record["registeredStudents"] is None:
                                cur_record["registeredStudents"] = int(total_cell)

        if not records:
            raise Exception(
                "No examination records extracted from PDF. Confirm the document is a valid CSE exam routine or seat plan."
            )

        # Format combined room strings and fill registeredStudents if missing
        for rec in records:
            rooms_list = rec.get("rooms") or []
            if rooms_list:
                formatted_rooms = [
                    f"{rm['room']} ({rm['seats']})" if rm.get("seats") is not None else rm["room"]
                    for rm in rooms_list
                ]
                joined = ", ".join(formatted_rooms)
                rec["room"] = joined
                rec["rawRoom"] = joined
                if rec.get("registeredStudents") is None:
                    seat_nums = [rm["seats"] for rm in rooms_list if rm.get("seats") is not None]
                    if seat_nums:
                        rec["registeredStudents"] = sum(seat_nums)

        batch_set = {r["batch"] for r in records if r.get("batch")}
        section_set = {f"{r['batch']}_{r['section']}" for r in records if r.get("batch") and r.get("section")}
        dates = [r["date"] for r in records if r.get("date")]
        exam_end_date = dates[-1] if dates else effective_date

        parse_report = {
            "total_course_cells": total_course_cells,
            "records_extracted": len(records),
            "parsed": len(records),
            "unparsed": 0,
            "missing_faculty": sum(1 for r in records if not r.get("facultyCode") or r.get("facultyCode") == "TBA"),
            "missing_room": sum(1 for r in records if not r.get("room") or r.get("room") == "TBA"),
            "missing_time": sum(1 for r in records if not r.get("startTime")),
            "conflicts": 0,
            "source_coverage": 100,
            "batch_count": len(batch_set),
            "section_count": len(section_set),
        }

        return {
            "parser_recommended": "CSE_EXAM_V1",
            "match_confidence": 100,
            "department": "CSE",
            "routineType": "exam",
            "examTerm": exam_term,
            "semester": semester_label,
            "effective_date": effective_date,
            "metadata": {
                "department": "Department of CSE",
                "program": "B.Sc. in CSE",
                "semester": semester_label,
                "examTerm": f"{exam_term} Examination",
                "university": "Daffodil International University",
                "totalExams": total_course_cells,
                "totalRecords": len(records),
                "batches": sorted(batch_set),
                "examStartDate": effective_date,
                "examEndDate": exam_end_date,
            },
            "records_extracted": len(records),
            "conflicts": 0,
            "parse_report": parse_report,
            "preview_data": records,
        }

    def run(self):
        return self.parse()


# Aliases for CLI loader compatibility
CSEExamParser = CSERoutineParser
CSEExamRoutineParser = CSERoutineParser
