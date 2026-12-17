#!/bin/sh
# Writes page.min.js (and page.min.css) beside each page's readable page.js / page.css: the page loads
# the .min file. Run it after changing a page.js or page.css, and commit both.
# Only spaces and syntax are made smaller, never names: azadbilik.org's shared/theme.js reads the
# `dark ? 'x' : 'y'` colour pairs in the script's text for the theme switch.
set -eu
cd "$(dirname "$0")/.."
for f in $(git ls-files '*page.js' '*page.css'); do
  npx --yes esbuild@0.27.7 "$f" --minify-whitespace --minify-syntax --charset=utf8 --log-level=warning --outfile="${f%.*}.min.${f##*.}"
done
