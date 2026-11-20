import os
import json

base_dir = 'public/figures'
svg_data = {}

# 1. First, scan public/figures for all .svg files
for root, dirs, files in os.walk(base_dir):
    for f in files:
        if f.endswith('.svg'):
            full_path = os.path.join(root, f)
            rel = os.path.relpath(full_path, base_dir)
            parts = rel.split(os.sep)
            if len(parts) == 2:
                qid, filename = parts
                base_name = filename.replace('.svg', '')
                key = f"{qid}_{base_name}"
                with open(full_path, 'r', encoding='utf-8', errors='ignore') as fp:
                    content = fp.read().strip()
                if content.startswith('<svg') and content.endswith('</svg>'):
                    svg_data[key] = content

# 2. Also check public/figures/vectors/ if any
vectors_dir = os.path.join(base_dir, 'vectors')
if os.path.exists(vectors_dir):
    for f in os.listdir(vectors_dir):
        if f.endswith('.svg'):
            full_path = os.path.join(vectors_dir, f)
            base_name = f.replace('.svg', '')
            with open(full_path, 'r', encoding='utf-8', errors='ignore') as fp:
                content = fp.read().strip()
            if content.startswith('<svg') and content.endswith('</svg>'):
                svg_data[base_name] = content

print(f"Total valid complete SVGs collected: {len(svg_data)}")

# Check keys
for k, v in list(svg_data.items())[:10]:
    print(f"  {k}: {len(v)} bytes")

# Write clean TypeScript module
ts_content = f"""/**
 * Precompiled 1:1 Vector SVG Database generated via Gemini Vision from Authentic Exam Scans
 * Auto-synchronized from public/figures/
 */
export const GEMINI_SVG_DATA: Record<string, string> = {json.dumps(svg_data, indent=2)};
"""

with open('src/lib/gemini-svg-data.ts', 'w', encoding='utf-8') as fp:
    fp.write(ts_content)

print("Successfully written clean src/lib/gemini-svg-data.ts!")

