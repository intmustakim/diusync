import openpyxl
from io import BytesIO
from typing import Any
from ..core.document_model import DocumentModel, DocumentPage, Table, Cell, MergedRegion

def parse_excel(file_bytes: bytes, filename: str) -> DocumentModel:
    wb = openpyxl.load_workbook(filename=BytesIO(file_bytes), data_only=True)
    pages = []
    
    for sheet_idx, sheet_name in enumerate(wb.sheetnames):
        sheet = wb[sheet_name]
        
        cells = []
        merged_regions = []
        
        for merged_cell in sheet.merged_cells.ranges:
            merged_regions.append(
                MergedRegion(
                    start_row=merged_cell.min_row,
                    end_row=merged_cell.max_row,
                    start_col=merged_cell.min_col,
                    end_col=merged_cell.max_col
                )
            )
            
        for row in sheet.iter_rows():
            for cell in row:
                if cell.value is not None:
                    # check if this cell is in a merged region
                    in_region = None
                    for region in merged_regions:
                        if region.start_row <= cell.row <= region.end_row and region.start_col <= cell.column <= region.end_col:
                            in_region = region
                            break
                            
                    cells.append(
                        Cell(
                            row=cell.row,
                            col=cell.column,
                            value=str(cell.value).strip(),
                            is_merged=in_region is not None,
                            merged_region=in_region
                        )
                    )
        
        table = Table(id=f"sheet_{sheet_idx}", cells=cells, merged_regions=merged_regions)
        pages.append(DocumentPage(page_number=sheet_idx+1, tables=[table]))
        
    return DocumentModel(
        source_type="excel",
        filename=filename,
        pages=pages,
        metadata={"sheet_count": len(wb.sheetnames)}
    )
