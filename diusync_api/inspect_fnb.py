import openpyxl

wb = openpyxl.load_workbook(r"C:\Users\nursa\Downloads\CLASS ROIUTINE\f&b Class Routine Fall- 2026 (2).xlsx", data_only=True)
sheet = wb.active

print(f"Sheet dimensions: {sheet.dimensions}")
print(f"Merged cells count: {len(sheet.merged_cells.ranges)}")

for row in sheet.iter_rows(min_row=1, max_row=15, values_only=True):
    print(row)
