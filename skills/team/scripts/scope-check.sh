#!/usr/bin/env bash
# Compare what an agent changed with what it was allowed to change.
#   scope-check.sh start <dir> <task> <path>...   snapshot the tree, record allowed paths
#   scope-check.sh allow <dir> <task> <path>...   add allowed paths
#   scope-check.sh check <dir> <task>             list changes since the snapshot
#   scope-check.sh clean <dir> <task>             forget the snapshot
# Paths are literal, relative to the repository root; directories end in "/".
# Exit: 0 in scope, 1 out of scope, 2 usage or environment error.
# Reports only; never restores files. Works with Bash 3.2 (macOS).
set -uo pipefail
umask 077
die() { printf 'error: %s\n' "$*" >&2; exit 2; }
[[ $# -ge 3 ]] || die 'usage: scope-check.sh start|allow|check|clean <dir> <task> [path...]'
cmd=$1 dir=$2 task=$3; shift 3
[[ $task =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]*$ ]] || die "invalid task name: $task"
root=$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null) || die "not a git working tree: $dir"
# Kept outside the repository and /tmp, which an agent sandbox can usually write to.
key=$(printf '%s' "$root" | git hash-object --stdin) || die 'cannot identify directory'
state=${XDG_CACHE_HOME:-$HOME/.cache}/owlox/$key/$task

snapshot() { # uses a temporary index; the real staging area is untouched
  local tmp index tree
  tmp=$(mktemp -d) || return 1
  index=$(git -C "$root" rev-parse --absolute-git-dir)/index
  [[ ! -f $index ]] || cp "$index" "$tmp/index" || { rm -rf "$tmp"; return 1; }
  if GIT_INDEX_FILE=$tmp/index git -C "$root" add -A >/dev/null 2>&1 &&
     tree=$(GIT_INDEX_FILE=$tmp/index git -C "$root" write-tree); then
    rm -rf "$tmp"; printf '%s\n' "$tree"
  else
    rm -rf "$tmp"; return 1
  fi
}
valid_paths() {
  local p
  [[ $# -gt 0 ]] || die 'give at least one allowed path'
  for p in "$@"; do
    case $p in
      ''|/*|./*|../*|*/../*|*/..|..|.|*$'\n'*) die "path must be relative to the repository root: $p" ;;
    esac
    [[ $p == */ || ! -d $root/$p ]] || die "directory must end in /: $p"
  done
}
need_state() { [[ -f $state/tree && -f $state/allow ]] || die "no snapshot for task: $task"; }
show_allowed() { printf 'allowed paths for %s:\n' "$task"; sed 's/^/  /' "$state/allow"; }

case $cmd in
  start)
    valid_paths "$@"
    [[ ! -e $state ]] || die "snapshot exists; rework keeps it, a new task needs 'clean' first: $task"
    tree=$(snapshot) || die 'snapshot failed'
    mkdir -p "$state" && printf '%s\n' "$@" > "$state/allow" && printf '%s\n' "$tree" > "$state/tree" || die 'cannot save snapshot'
    show_allowed ;;
  allow)
    need_state; valid_paths "$@"
    printf '%s\n' "$@" >> "$state/allow" || die 'cannot save paths'
    show_allowed ;;
  check)
    need_state
    old=$(cat "$state/tree")
    new=$(snapshot) || die 'cannot read current changes'
    list=$(mktemp) || die 'cannot create temporary file'
    trap 'rm -f "$list"' EXIT
    # A rename counts as delete + add, so both ends must be allowed.
    git -C "$root" diff-tree -r -z --name-only --no-renames "$old" "$new" > "$list" || die 'comparison failed; the snapshot may have expired'
    total=0 bad=0
    while IFS= read -r -d '' file; do
      total=$((total + 1)) ok=0
      while IFS= read -r p; do
        if [[ $p == */ ]]; then [[ $file != "$p"* ]] || ok=1; else [[ $file != "$p" ]] || ok=1; fi
      done < "$state/allow"
      if [[ $ok == 1 ]]; then printf 'ok            %s\n' "$file"; else printf 'OUT OF SCOPE  %s\n' "$file"; bad=$((bad + 1)); fi
    done < "$list"
    printf '%d changed, %d out of scope\n' "$total" "$bad"
    [[ $bad == 0 ]] || exit 1 ;;
  clean)
    [[ -d $state ]] || die "no snapshot for task: $task"
    rm -f "$state/tree" "$state/allow" && rmdir "$state" || die 'cleanup failed'
    printf 'cleaned %s\n' "$task" ;;
  *) die "unknown command: $cmd" ;;
esac
