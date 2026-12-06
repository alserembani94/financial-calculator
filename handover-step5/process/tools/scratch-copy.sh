#!/bin/bash
# A private copy of the repository for one role: the working tree as it is now (uncommitted change
# included, dist/ and test output left out), with node_modules linked, never copied.
# usage: scratch-copy.sh <dest>          e.g. scratch-copy.sh "$S/qa/repo"
set -euo pipefail
REPO=/home/user/financial-calculator
dest=${1:?usage: scratch-copy.sh <dest>}
[ -e "$dest" ] && { echo "scratch-copy: $dest exists; remove it first" >&2; exit 1; }
mkdir -p "$dest"
tar -C "$REPO" --exclude=./node_modules --exclude=./dist --exclude=./test-results --exclude=./playwright-report -cf - . | tar -xf - -C "$dest"
ln -s "$REPO/node_modules" "$dest/node_modules"
# The pristine state, for restore.sh to compare with after mutations.
git -C "$dest" diff > "$dest.pristine.diff"
git -C "$dest" status --porcelain > "$dest.pristine.status"
echo "copied to $dest ($(git -C "$dest" status --porcelain | wc -l) changed or new files vs HEAD)"
