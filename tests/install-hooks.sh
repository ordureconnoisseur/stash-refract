#!/bin/sh
# Install Refract's git hooks into this repository (shared by every worktree).
# Copies rather than links, so removing the worktree it came from cannot break it.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
hooks="$(git rev-parse --path-format=absolute --git-common-dir)/hooks"
mkdir -p "$hooks"
cp "$here/hooks/pre-push" "$hooks/pre-push"
chmod +x "$hooks/pre-push"
echo "installed $hooks/pre-push"
