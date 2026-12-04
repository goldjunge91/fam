#!/usr/bin/env bash
set -euo pipefail

exec npx --yes @openai/codex@latest exec \
  --sandbox danger-full-access \
  --skip-git-repo-check \
  - < "$1"
