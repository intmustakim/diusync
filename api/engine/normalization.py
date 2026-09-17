import re
from typing import Dict, Any, Optional

def normalize_course(course: str) -> str:
    # SE 212 -> SE212, SE-212 -> SE212
    return re.sub(r'[\s-]', '', course).upper()

def normalize_room(room: str) -> str:
    # Room 802 -> 802, Rm 802 -> 802
    match = re.search(r'\d+[A-Za-z]?', room)
    if match:
        return match.group(0)
    return room.strip()

def normalize_batch_section(text: str) -> Dict[str, str]:
    # 48K, 48-K, 48 K, Batch 48 Section K, 48/K
    # We want batch=48, section=K
    match = re.search(r'(?i)(?:batch\s*)?(\d+)\s*(?:section|/|-)?\s*([a-z]+)', text)
    if match:
        return {
            "batch": match.group(1),
            "section": match.group(2).upper()
        }
    return {"batch": "", "section": ""}

def handle_conflict(cell_values: list[str]) -> Dict[str, Any]:
    """
    If multiple pieces of information conflict inside a routine cell:
    DO NOT print the conflicting course/faculty data.
    For routine rendering, the room number has priority.
    """
    # Simple heuristic: find a room number across all conflicts.
    # Return it as the definitive room, and set others to None.
    
    room = None
    for val in cell_values:
        rm = normalize_room(val)
        if rm and rm != val.strip(): 
            room = rm
            break
            
    if not room:
        # fallback: look for exactly 3 digits
        for val in cell_values:
            match = re.search(r'\b\d{3}\b', val)
            if match:
                room = match.group(0)
                break

    return {
        "status": "conflict",
        "room": room,
        "course": None,
        "faculty": None,
        "sourceValues": cell_values
    }
