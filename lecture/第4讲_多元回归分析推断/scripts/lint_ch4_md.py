"""Lint the generated Chapter 4 markdown file for TeX balance, image links, typos, and stats."""
from pathlib import Path
import re

md_path = Path(__file__).resolve().parents[1] / "精讲文案.md"
text = md_path.read_text(encoding="utf-8")
lines = text.splitlines()

print(f"Total lines: {len(lines)}, Total chars: {len(text)}, Bytes: {len(text.encode('utf-8'))}")

# Check image links
imgs = re.findall(r"!\[[^\]]*\]\(([^)]+)\)", text)
print("Images referenced:", imgs)
for img in imgs:
    target = md_path.parent / img
    print(f"  {img} exists: {target.exists()}")

# Check block $$ balance
dd_count = text.count("$$")
print(f"Double-dollar count: {dd_count} (even: {dd_count % 2 == 0})")

# Check inline $ balance per line (ignoring $$ and code fences)
in_code = False
bad_lines = []
for idx, line in enumerate(lines, 1):
    if line.strip().startswith("```"):
        in_code = not in_code
        continue
    if in_code:
        continue
    stripped = line.replace("$$", "")
    # ignore escaped \$
    stripped = re.sub(r"\\\$", "", stripped)
    if stripped.count("$") % 2 != 0:
        bad_lines.append((idx, line))
print("Lines with odd single-$:", bad_lines)

# Check <details> / </details> balance
print("details open/close:", text.count("<details>"), text.count("</details>"))

# Check visual assets listed
assets = re.findall(r"【视觉资产\s+(4-\d+)", text)
print("Visual assets in body:", assets)

# Check for common typos
for pattern in ["计里", "CML", "虚拟模型", "假定MLR", "  \t"]:
    hits = [(i+1, l) for i, l in enumerate(lines) if pattern in l]
    if hits:
        print(f"Hits for '{pattern}':", hits[:5])
