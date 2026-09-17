from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class CellCoordinate(BaseModel):
    row: int
    col: int

class MergedRegion(BaseModel):
    start_row: int
    end_row: int
    start_col: int
    end_col: int

class Cell(BaseModel):
    row: int
    col: int
    value: str
    is_merged: bool = False
    merged_region: Optional[MergedRegion] = None

class Table(BaseModel):
    id: str
    cells: List[Cell]
    merged_regions: List[MergedRegion] = []
    
class DocumentPage(BaseModel):
    page_number: int
    tables: List[Table]
    text_blocks: List[str] = []

class DocumentModel(BaseModel):
    source_type: str
    filename: str
    pages: List[DocumentPage]
    metadata: Dict[str, Any] = {}
