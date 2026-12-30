#!/usr/bin/env bash
set -euo pipefail
testdir=$(mktemp -d)
trap 'rm -rf "$testdir"' EXIT
mkdir -p screenshots
cp *.js lab.css tests/browser.js "$testdir/"
sed 's|</body>|<script src="browser.js"></script></body>|' Transformer-Lab-v2.html > "$testdir/index.html"
for width in 1440 390; do
  args=(--headless --disable-gpu --no-first-run --user-data-dir="$testdir/profile" --window-size="$width,1200" --virtual-time-budget=1200)
  url="file://$testdir/index.html"
  google-chrome "${args[@]}" --dump-dom "$url" > "$testdir/out"
  grep -q 'data-result="pass"' "$testdir/out" || { grep '<body' "$testdir/out" | cut -c1-120; exit 1; }
  google-chrome "${args[@]}" --screenshot="$PWD/screenshots/$width.png" "$url"
done
