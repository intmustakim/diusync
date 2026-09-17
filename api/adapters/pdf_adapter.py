import pdfplumber
from io import BytesIO
from typing import Any
from ..core.document_model import DocumentModel, DocumentPage, Table, Cell, MergedRegion

def parse_pdf(file_bytes: bytes, filename: str) -> DocumentModel:
    pages = []
    
    with pdfplumber.open(BytesIO(file_bytes)) as pdf:
        for page_idx, page in enumerate(pdf.pages):
            text_blocks = [page.extract_text() or ""]
            tables_data = page.extract_tables()
            
            tables = []
            if tables_data:
                for table_idx, table_data in enumerate(tables_data):
                    cells = []
                    # pdfplumber doesn't give merged cells easily in this simple call,
                    # but we can simulate cell extraction.
                    for row_idx, row_data in enumerate(table_data):
                        for col_idx, cell_value in enumerate(row_data):
                            if cell_value:
                                cells.append(
                                    Cell(
                                        row=row_idx + 1,
                                        col=col_idx + 1,
                                        value=str(cell_value).strip().replace("\n", " ")
                                    )
                                )
                    tables.append(Table(id=f"page_{page_idx}_table_{table_idx}", cells=cells))
                    
            pages.append(DocumentPage(page_number=page_idx+1, tables=tables, text_blocks=text_blocks))
            
    return DocumentModel(
        source_type="pdf",
        filename=filename,
        pages=pages,
        metadata={"page_count": len(pages)}
    )
