from typing import Any
from io import BytesIO
import docx
from ..core.document_model import DocumentModel, DocumentPage, Table, Cell

def parse_docx(file_bytes: bytes, filename: str) -> DocumentModel:
    doc = docx.Document(BytesIO(file_bytes))
    pages = []
    
    # Docx doesn't have strict pages in python-docx, we simulate it
    tables = []
    for table_idx, doc_table in enumerate(doc.tables):
        cells = []
        for row_idx, row in enumerate(doc_table.rows):
            for col_idx, cell in enumerate(row.cells):
                if cell.text.strip():
                    cells.append(
                        Cell(
                            row=row_idx + 1,
                            col=col_idx + 1,
                            value=cell.text.strip()
                        )
                    )
        tables.append(Table(id=f"docx_table_{table_idx}", cells=cells))
        
    pages.append(DocumentPage(page_number=1, tables=tables))
    
    return DocumentModel(
        source_type="docx",
        filename=filename,
        pages=pages,
        metadata={"table_count": len(doc.tables)}
    )
