from typing import Any, Dict
from ..core.document_model import DocumentModel

def calculate_compatibility(doc: DocumentModel, profile: Dict[str, Any]) -> float:
    score = 0.0
    
    # 1. Document Type match
    if profile.get("documentType") == doc.source_type:
        score += 20.0
        
    # 2. Structural checks (simulated)
    # E.g. SWE routine might have 7 columns (Days + times)
    # Check if any table has max col == 7
    if doc.pages and doc.pages[0].tables:
        table = doc.pages[0].tables[0]
        max_col = max([c.col for c in table.cells] + [0])
        
        expected_cols = profile.get("expectedColumns", 0)
        if expected_cols > 0 and max_col == expected_cols:
            score += 40.0
        elif expected_cols > 0:
            score += max(0, 40.0 - abs(expected_cols - max_col) * 10)
            
        # 3. Check for specific keywords
        keywords = profile.get("keywords", [])
        matched_keywords = 0
        all_text = " ".join([c.value.lower() for c in table.cells])
        for kw in keywords:
            if kw.lower() in all_text:
                matched_keywords += 1
                
        if keywords:
            score += (matched_keywords / len(keywords)) * 40.0
            
    return score

def detect_best_parser(doc: DocumentModel, profiles: list[Dict[str, Any]]) -> Dict[str, Any]:
    best_score = 0
    best_profile = None
    
    for profile in profiles:
        score = calculate_compatibility(doc, profile)
        if score > best_score:
            best_score = score
            best_profile = profile
            
    return {
        "profile": best_profile,
        "score": best_score
    }
