#!/usr/bin/env bash
# Saves everything on GitHub: code, and the notes in .qa (git ignores new files there, so -f).
# Usage: bash .qa/cloud/save.sh "feat: what changed"
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[ "$(git branch --show-current)" = build/product ] || { echo "not on build/product: stop"; exit 1; }
git add -A
git add -f .qa .claude/skills
git reset -q -- ':(glob).qa/**/*.log' 2>/dev/null || true
git diff --cached --quiet || git commit -m "${1:?say what changed}" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01WEwYs8RbES1KcQP2yKVH5B"
git push -u origin build/product
git status -sb | head -3
