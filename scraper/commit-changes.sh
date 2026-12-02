#!/usr/bin/env bash
# Commits today's changed snapshots and the change log straight to main, with the report
# as the commit message. Pushes made with the workflow's token start no new workflow run.
set -euo pipefail

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

git add scraper/snapshots scraper/CHANGES.md
if git diff --cached --quiet; then
  echo "Nothing to commit."
  exit 0
fi

{
  echo "chore(robot): venue pages changed ($(date -u +%Y-%m-%d))"
  echo
  cat scraper/out/report.md
} > "$RUNNER_TEMP/message.txt"
git commit -q -F "$RUNNER_TEMP/message.txt"

for attempt in 1 2 3; do
  if git push -q origin HEAD:main; then
    echo "Committed to main."
    exit 0
  fi
  git pull -q --rebase origin main
done
echo "Could not push after 3 attempts." >&2
exit 1
