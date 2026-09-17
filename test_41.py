import pandas as pd
import re
df = pd.read_excel(r'C:\Users\nursa\Downloads\swe-routine-fall-2026-v1-4908564fbe.xlsx', header=None)
df_str = df.astype(str)
count = 0
for val in df_str.values.flatten():
    if re.search(r'-41-', str(val)):
        count += 1
print(f'Total occurrences of -41- in sheet: {count}')
