import sys
import json
import os

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided."}))
        sys.exit(1)
        
    file_path = sys.argv[1]
    department = sys.argv[2] if len(sys.argv) > 2 else "Auto Detect"
    routine_type = sys.argv[3].lower() if len(sys.argv) > 3 else "class"
    
    # Normalize routine_type to 'class' or 'exam'
    if routine_type not in ["class", "exam"]:
        routine_type = "class"

    AVAILABLE_PARSERS = {}

    if routine_type == "exam":
        # Load Exam Routine Parsers
        try:
            from departments.exam_routine.cse.parser import CSERoutineParser as CSEExamParser
            AVAILABLE_PARSERS['cse'] = CSEExamParser
        except ImportError:
            pass

        try:
            from departments.exam_routine.eee.parser import EEERoutineParser as EEEExamParser
            AVAILABLE_PARSERS['eee'] = EEEExamParser
        except ImportError:
            pass

        try:
            from departments.exam_routine.fnb.parser import FNBRoutineParser as FNBExamParser
            AVAILABLE_PARSERS['fnb'] = FNBExamParser
        except ImportError:
            pass

        try:
            from departments.exam_routine.thm.parser import THMRoutineParser as THMExamParser
            AVAILABLE_PARSERS['thm'] = THMExamParser
        except ImportError:
            pass

        try:
            from departments.exam_routine.mct.parser import MCTRoutineParser as MCTExamParser
            AVAILABLE_PARSERS['mct'] = MCTExamParser
        except ImportError:
            pass

    else:
        # Load Class Routine Parsers (class_routine folder with fallback)
        try:
            from departments.class_routine.swe.parser import SWERoutineParserV5
            AVAILABLE_PARSERS['swe'] = SWERoutineParserV5
        except ImportError:
            try:
                from departments.swe.parser import SWERoutineParserV5
                AVAILABLE_PARSERS['swe'] = SWERoutineParserV5
            except ImportError:
                pass

        try:
            from departments.class_routine.fnb.parser import FNBRoutineParser
            AVAILABLE_PARSERS['fnb'] = FNBRoutineParser
        except ImportError:
            try:
                from departments.fnb.parser import FNBRoutineParser
                AVAILABLE_PARSERS['fnb'] = FNBRoutineParser
            except ImportError:
                pass
            
        try:
            from departments.class_routine.thm.parser import THMRoutineParser
            AVAILABLE_PARSERS['thm'] = THMRoutineParser
        except ImportError:
            try:
                from departments.thm.parser import THMRoutineParser
                AVAILABLE_PARSERS['thm'] = THMRoutineParser
            except ImportError:
                pass
            
        try:
            from departments.class_routine.cse.parser import CSERoutineParser
            AVAILABLE_PARSERS['cse'] = CSERoutineParser
        except ImportError:
            try:
                from departments.cse.parser import CSERoutineParser
                AVAILABLE_PARSERS['cse'] = CSERoutineParser
            except ImportError:
                pass
            
        try:
            from departments.class_routine.eee.parser import EEERoutineParser
            AVAILABLE_PARSERS['eee'] = EEERoutineParser
        except ImportError:
            try:
                from departments.eee.parser import EEERoutineParser
                AVAILABLE_PARSERS['eee'] = EEERoutineParser
            except ImportError as e:
                import traceback
                print(json.dumps({"error": f"EEE Import Error: {str(e)}", "traceback": traceback.format_exc()}))
                sys.exit(1)

    try:
        if department == "Auto Detect":
            if not AVAILABLE_PARSERS:
                msg = f"No {routine_type} routine parsers implemented yet. Please add a parser in departments/{routine_type}_routine/"
                print(json.dumps({"error": msg}))
                sys.exit(1)

            # Detect department from PDF text
            ordered_parsers = list(AVAILABLE_PARSERS.items())
            try:
                import pdfplumber
                with pdfplumber.open(file_path) as pdf:
                    header_text = (pdf.pages[0].extract_text() or "").lower()
                    detected = None
                    if "tourism" in header_text or "hospitality" in header_text or "bthm" in header_text:
                        detected = "thm"
                    elif "software engineering" in header_text or "department of swe" in header_text:
                        detected = "swe"
                    elif "computer science" in header_text or "department of cse" in header_text:
                        detected = "cse"
                    elif "electrical" in header_text or "department of eee" in header_text:
                        detected = "eee"
                    elif "finance" in header_text or "department of fnb" in header_text:
                        detected = "fnb"
                    elif "multimedia" in header_text or "department of mct" in header_text:
                        detected = "mct"

                    if detected and detected in AVAILABLE_PARSERS:
                        # Put detected parser first
                        detected_item = (detected, AVAILABLE_PARSERS[detected])
                        ordered_parsers = [detected_item] + [item for item in ordered_parsers if item[0] != detected]
            except Exception:
                pass

            errors = []
            for dept_key, parser_class in ordered_parsers:
                try:
                    parser = parser_class(file_path)
                    result = parser.parse()
                    # Assign department if it was auto-detected
                    if "department" not in result or result["department"] == "Unknown":
                        result["department"] = dept_key.upper()
                    result["routineType"] = routine_type
                    print(json.dumps(result))
                    return
                except Exception as e:
                    errors.append(f"{dept_key.upper()} Engine failed: {str(e)}")
                    
            print(json.dumps({
                "error": f"Auto Detect failed for {routine_type} routine. All parser engines failed to process this document.", 
                "details": errors
            }))
            sys.exit(1)
        else:
            dept_map = {
                "software engineering": "swe",
                "swe": "swe",
                "computer science": "cse",
                "computer science and engineering": "cse",
                "cse": "cse",
                "electrical and electronics": "eee",
                "electrical and electronic engineering": "eee",
                "eee": "eee",
                "finance and banking": "fnb",
                "fnb": "fnb",
                "finance": "fnb",
                "tourism and hospitality management": "thm",
                "thm": "thm",
                "tourism": "thm",
                "multimedia and creative technology": "mct",
                "mct": "mct"
            }
            dept_key = dept_map.get(department.lower(), department.lower())
            
            if dept_key == "swe" and routine_type == "exam":
                print(json.dumps({
                    "error": "SWE Department exam routine is automated directly via live official API (https://swe-exam.vercel.app / /api/seatplan). Manual exam file parsing for SWE is disabled."
                }))
                sys.exit(1)

            if dept_key in AVAILABLE_PARSERS:
                parser_class = AVAILABLE_PARSERS[dept_key]
                parser = parser_class(file_path)
                result = parser.parse()
                if "department" not in result or result["department"] == "Unknown":
                    result["department"] = dept_key.upper()
                result["routineType"] = routine_type
                print(json.dumps(result))
            else:
                target_dir = f"departments/{routine_type}_routine/{dept_key}"
                print(json.dumps({
                    "error": f"No {routine_type} routine parser implemented for department: {department}. Engine ready for implementation in {target_dir}."
                }))
                sys.exit(1)
                
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)

if __name__ == "__main__":
    main()
