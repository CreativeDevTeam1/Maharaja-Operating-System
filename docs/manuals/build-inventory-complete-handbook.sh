#!/usr/bin/env bash
set -euo pipefail

manual_dir="$(cd "$(dirname "$0")" && pwd)"
brief_html="$manual_dir/inventory-complete-ai-brief.html"
brief_pdf="$manual_dir/.inventory-complete-ai-brief.pdf"
output_pdf="$manual_dir/maharaja-inventory-complete-business-user-testing-manual.pdf"

google-chrome \
  --headless \
  --disable-gpu \
  --no-pdf-header-footer \
  --print-to-pdf="$brief_pdf" \
  "file://$brief_html"

pdfunite \
  "$brief_pdf" \
  "$manual_dir/main-inventory-user-manual.pdf" \
  "$manual_dir/factory-os-complete-manual-test-handbook.pdf" \
  "$output_pdf"

rm "$brief_pdf"
pdfinfo "$output_pdf" | sed -n '1,20p'
