import sys
import pdfplumber

def test():
    pdf = pdfplumber.open(sys.argv[1])
    for r in range(5, 10):
        print(f"Row {r}:")
        tables = pdf.pages[0].extract_tables()
        if not tables: continue
        row = tables[0][r]
        for c in row:
            if c and '\n' in str(c):
                print(repr(c))

if __name__ == '__main__':
    test()
