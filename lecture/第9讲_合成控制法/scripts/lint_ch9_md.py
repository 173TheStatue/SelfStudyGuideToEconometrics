"""Lint the generated Lecture 9 markdown file for TeX balance, links, tags, and visual assets."""
from pathlib import Path
import re

md_path = Path(__file__).resolve().parents[1] / "精讲文案.md"
text = md_path.read_text(encoding="utf-8")
lines = text.splitlines()

print(f"Total lines: {len(lines)}, Total chars: {len(text)}, Bytes: {len(text.encode('utf-8'))}")

# Check image links and relative file links
imgs = re.findall(r"!\[[^\]]*\]\(([^)]+)\)", text)
print("Images referenced:", imgs)
for img in imgs:
    target = md_path.parent / img
    print(f"  img {img} exists: {target.exists()}")

links = re.findall(r"(?<!!)\[[^\]]+\]\(([^)]+)\)", text)
for lnk in links:
    decoded = lnk.replace("%20", " ").replace("%28", "(").replace("%29", ")")
    target = md_path.parent / decoded
    print(f"  link {lnk} exists: {target.exists()}")

# Check block $$ balance
dd_count = text.count("$$")
print(f"Double-dollar count: {dd_count} (even: {dd_count % 2 == 0})")

# Check code fence balance
fence_count = sum(1 for l in lines if l.strip().startswith("```"))
print(f"Code fence count: {fence_count} (even: {fence_count % 2 == 0})")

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
    stripped = re.sub(r"\\\$", "", stripped)
    if stripped.count("$") % 2 != 0:
        bad_lines.append((idx, line))
print("Lines with odd single-$:", bad_lines)

# Check <details> / </details> balance
print("details open/close:", text.count("<details>"), text.count("</details>"))

# Check visual assets listed
assets_body = re.findall(r"【视觉资产\s+(9-\d+)", text)
assets_app = re.findall(r"`(9-\d+)`", text)
print("Visual assets in body:", assets_body)
print("Visual assets in appendix:", assets_app)

# Check directory pollution check
root_items = sorted(p.name for p in md_path.parent.iterdir())
script_items = sorted(p.name for p in (md_path.parent / "scripts").iterdir())
print("Files in 9/:", root_items)
print("Files in 9/scripts/:", script_items)
