#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

if ! command -v typst >/dev/null 2>&1; then
  echo "Error: 'typst' no está instalado o no está en PATH." >&2
  echo "Instálalo (https://typst.app) y vuelve a ejecutar este script." >&2
  exit 1
fi

CMD="compile"
[[ "${1:-}" == "watch" ]] && CMD="watch"

typst "$CMD" \
  --root ../.. \
  --format png --ppi 72 \
  social-preview.typ \
  social-preview.png
