#!/usr/bin/env bash
set -euo pipefail
export GIT_INDEX_FILE="$RUNNER_TEMP/canva-review.index"
export GIT_AUTHOR_NAME='github-actions[bot]'
export GIT_AUTHOR_EMAIL='41898282+github-actions[bot]@users.noreply.github.com'
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME"
export GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
exec node scripts/review.mjs "$1"
