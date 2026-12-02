#!/usr/bin/env bash
# Puts today's changed snapshots on the robot's review branch and opens a pull request,
# or updates the open one. A reviewer may have edited site/data/venues.json on that
# branch, so an open pull request's branch is only ever added to, never reset.
set -euo pipefail

BRANCH="robot/page-changes"
REPO="$GITHUB_REPOSITORY"
REPORT="scraper/out/report.md"
TITLE="Venue pages changed: review the timetables"

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

# Keep today's snapshots aside, then put the working tree back to main.
TMP="$(mktemp -d)"
cp -r scraper/snapshots "$TMP/"
git checkout -q -- scraper/snapshots
git clean -qfd scraper/snapshots

OPEN_PR="$(gh api "repos/$REPO/pulls?state=open&head=${GITHUB_REPOSITORY_OWNER}:${BRANCH}" --jq '.[0].number // empty')"

if [ -n "$OPEN_PR" ]; then
  git fetch -q origin "$BRANCH"
  git checkout -q -B "$BRANCH" "origin/$BRANCH"
else
  git checkout -q -B "$BRANCH"
fi

cp -r "$TMP/snapshots/." scraper/snapshots/
git add scraper/snapshots
if git diff --cached --quiet; then
  echo "Review branch already has these snapshots."
else
  git commit -q -m "chore(robot): record changed venue pages"
fi

if [ -n "$OPEN_PR" ]; then
  git push -q origin "$BRANCH"
  gh api -X PATCH "repos/$REPO/pulls/$OPEN_PR" -F body=@"$REPORT" > /dev/null
  echo "Updated pull request #$OPEN_PR"
else
  git push -q --force origin "$BRANCH"
  gh api "repos/$REPO/pulls" -f title="$TITLE" -f head="$BRANCH" -f base=main -F body=@"$REPORT" --jq '"Opened pull request #\(.number)"'
fi

# Back to main so the site is built from reviewed data.
git checkout -q main
