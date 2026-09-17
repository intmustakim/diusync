import pandas as pd
df = pd.read_excel(r'C:\Users\nursa\Downloads\swe-routine-fall-2026-v1-4908564fbe.xlsx', header=None)
df_str = df.astype(str)

mask = df_str.apply(lambda col: col.str.contains('41', case=False, na=False))
rows_with_41 = df[mask.any(axis=1)]

print(f"Total rows containing '41': {len(rows_with_41)}")
for idx, row in rows_with_41.iterrows():
    vals = [str(x) for x in row.values if pd.notnull(x) and str(x).strip() != '']
    print(f"Row {idx}: {vals}")
