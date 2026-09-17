from typing import Dict, Any

# These would ideally be fetched from Firebase in production, but for now we provide fallbacks.

DEFAULT_PROFILES = [
    {
        "parserId": "SWE_ROUTINE_V3",
        "department": "SWE",
        "documentType": "excel",
        "version": 3,
        "layoutType": "multi_table",
        "expectedColumns": 8,
        "keywords": ["Software Engineering", "Saturday", "Sunday", "Routine"],
        "status": "active"
    },
    {
        "parserId": "ENG_ROUTINE_V2",
        "department": "ENG",
        "documentType": "pdf",
        "version": 2,
        "layoutType": "grid",
        "expectedColumns": 6,
        "keywords": ["English", "Semester", "Section"],
        "status": "active"
    }
]
