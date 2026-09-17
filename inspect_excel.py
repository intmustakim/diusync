from openpyxl import load_workbook

wb = load_workbook('C:\\Users\\nursa\\Downloads\\swe-routine-fall-2026-v1-4908564fbe.xlsx', data_only=False)
sheet = wb['Student Version']

# Print headers
for col in range(1, 15):
    print(f"Col {col} (Row 4): {sheet.cell(row=4, column=col).value}")

# Print row 12 (H12)
print("--- Row 12 (701B) ---")
for col in range(1, 15):
    print(f"Col {col}: {sheet.cell(row=12, column=col).value}")

# Print row 40 (601)
print("--- Row 40 (601) ---")
for col in range(1, 15):
    print(f"Col {col}: {sheet.cell(row=40, column=col).value}")
