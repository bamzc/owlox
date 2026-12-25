#!/usr/bin/env bash
# Each case gets its own repository and home, so all cases run at the same time.
set -uo pipefail
S=$(cd "$(dirname "$0")/.." && pwd)/skills/team/scripts/scope-check.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
want() { local e=$1 r; shift; "$@" >out 2>&1; r=$?; [[ $r == "$e" ]] || { echo "expected $e, got $r: $*"; cat out; exit 1; }; }
start() { want 0 "$S" start . t 'src/[id]/' docs/a.md; }

c_ignores_earlier_changes() { echo x >> package.json; start; want 0 "$S" check . t; }
c_keeps_staging_area() { echo x > new; git add new; echo y >> package.json; local b; b=$(git status --porcelain); start; [[ $b == "$(git status --porcelain)" ]]; }
c_allows_in_scope() { start; echo x >> 'src/[id]/p.ts'; echo x > 'src/[id]/新 file.ts'; want 0 "$S" check . t; grep -q '2 changed' out; }
c_catches_already_dirty_file() { echo x >> package.json; start; echo y >> package.json; want 1 "$S" check . t; }
c_catches_untracked() { start; echo x > evil; want 1 "$S" check . t; }
c_catches_committed() { start; echo x > evil; git add -A; git commit -qm x; want 1 "$S" check . t; }
c_catches_rename_and_delete() { start; git mv docs/a.md docs/b.md; want 1 "$S" check . t; git rm -q package.json; want 1 "$S" check . t; grep -q 'package.json' out; }
c_brackets_are_literal() { start; mkdir src/i; echo x > src/i/p.ts; want 1 "$S" check . t; }
c_widen_scope() { start; echo x >> package.json; want 1 "$S" check . t; want 0 "$S" allow . t package.json; want 0 "$S" check . t; }
c_rejects_bad_input() { want 2 "$S" start . t docs; want 2 "$S" start . t /etc/x; want 2 "$S" start . t ../x; want 2 "$S" start . ../t docs/; want 2 "$S" start . t; want 2 "$S" check . none; }
c_rejects_second_start() { start; want 2 "$S" start . t docs/; }
c_clean() { start; want 0 "$S" clean . t; want 2 "$S" check . t; }
c_worktrees_are_separate() { start; git worktree add -q -b w ../w HEAD; want 0 "$S" start ../w t docs/; echo x > ../w/top; want 1 "$S" check ../w t; want 0 "$S" check . t; }
c_works_from_subdirectory() { start; cd docs || exit 1; echo x > evil; want 1 "$S" check . t; }

run() (
  mkdir -p "$T/$1/r" "$T/$1/home"; cd "$T/$1/r" || exit 1
  export HOME=$T/$1/home; unset XDG_CACHE_HOME
  git init -q; git config user.email t@example.com; git config user.name t
  mkdir -p 'src/[id]' docs; echo a > 'src/[id]/p.ts'; echo a > docs/a.md; echo a > package.json; echo out > .gitignore
  git add -A; git commit -qm init
  "$1"
)
cases=$(compgen -A function c_)
for c in $cases; do ( run "$c" > "$T/$c.log" 2>&1; echo $? > "$T/$c.rc" ) & done
wait
bad=0
for c in $cases; do
  if [[ $(cat "$T/$c.rc") == 0 ]]; then echo "ok    $c"; else echo "FAIL  $c"; cat "$T/$c.log"; bad=1; fi
done
exit $bad
