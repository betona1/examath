#!/usr/bin/env bash
# examath 배포용 dist/ 생성 — 공개 정적 파일만 복사(비밀·빌드산출물 제외)
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf dist
mkdir -p dist

cp index.html style.css manifest.json sw.js dist/
cp -r js dist/js
cp -r icons dist/icons

echo "dist/ 구성:"
find dist -type f | sort
echo
echo "총 $(find dist -type f | wc -l)개 파일, 용량 $(du -sh dist | cut -f1)"
