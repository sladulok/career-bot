#!/usr/bin/env bash
# Validate the plugin manifest and every skill's frontmatter.
set -euo pipefail
cd "$(dirname "$0")/.."
claude plugin validate . 
for f in skills/*/SKILL.md; do
  dir=$(basename "$(dirname "$f")")
  head -1 "$f" | grep -qx -- '---' || { echo "$f: no frontmatter"; exit 1; }
  grep -q "^name: $dir$" "$f" || { echo "$f: name must be $dir"; exit 1; }
  grep -q '^description: ' "$f" || { echo "$f: no description"; exit 1; }
done
python3 -c "import json;json.load(open('evals/cases.json'))"
echo "ok"
