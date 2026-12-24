#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

CMD="compile"
[[ "${1:-}" == "watch" ]] && CMD="watch"

typst "$CMD" \
  --root ../.. \
  --font-path fonts \
  --format png --ppi 72 \
  social-preview.typ \
  social-preview.png
