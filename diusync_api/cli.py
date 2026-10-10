import sys
import json
import os

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided."}))
        sys.exit(1)
        
    file_path = sys.argv[1]
    department = sys.argv[2] if len(sys.argv) > 2 else "Auto Detect"
    
    # Registry of available parsers
    AVAILABLE_PARSERS = {}
    
    try:
        from departments.swe.parser import SWERoutineParserV5
        AVAILABLE_PARSERS['swe'] = SWERoutineParserV5
    except ImportError:
        pass
        
    try:
        from departments.fnb.parser import FNBRoutineParser
        AVAILABLE_PARSERS['fnb'] = FNBRoutineParser
    except ImportError:
        pass
        
    try:
        from departments.thm.parser import THMRoutineParser
        AVAILABLE_PARSERS['thm'] = THMRoutineParser
    except ImportError:
        pass
        
    try:
        from departments.cse.parser import CSERoutineParser
        AVAILABLE_PARSERS['cse'] = CSERoutineParser
    except ImportError:
        pass
        
    try:
        from departments.eee.parser import EEERoutineParser
        AVAILABLE_PARSERS['eee'] = EEERoutineParser
    except ImportError as e:
        import traceback
        print(json.dumps({"error": f"EEE Import Error: {str(e)}", "traceback": traceback.format_exc()}))
        sys.exit(1)
        

    try:
        if department == "Auto Detect":
            errors = []
            for dept_key, parser_class in AVAILABLE_PARSERS.items():
                try:
                    parser = parser_class(file_path)
                    result = parser.parse()
                    # Assign department if it was auto-detected
                    if "department" not in result or result["department"] == "Unknown":
                        result["department"] = dept_key.upper()
                    print(json.dumps(result))
                    return
                except Exception as e:
                    errors.append(f"{dept_key.upper()} Engine failed: {str(e)}")
                    
            print(json.dumps({
                "error": "Auto Detect failed. All parser engines failed to process this document.", 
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
                "tourism": "thm"
            }
            dept_key = dept_map.get(department.lower(), department.lower())
            
            if dept_key in AVAILABLE_PARSERS:
                parser_class = AVAILABLE_PARSERS[dept_key]
                parser = parser_class(file_path)
                result = parser.parse()
                if "department" not in result or result["department"] == "Unknown":
                    result["department"] = dept_key.upper()
                print(json.dumps(result))
            else:
                print(json.dumps({"error": f"No parser implemented for department: {department}"}))
                sys.exit(1)
                
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)

if __name__ == "__main__":
    main()
