#!/usr/bin/env bash
# Run one read-only helper job with Pi and save the answer.
#   run-pi.sh <output-file> <provider/model or -> <prompt-file> [input-file...]
# "-" uses Pi's default model. Pi gets no tools: it sees only the files named here.
# Exit: 0 answer saved, 1 Pi failed or returned nothing, 2 usage or environment error.
set -uo pipefail
die() { printf 'error: %s\n' "$*" >&2; exit 2; }
[[ $# -ge 3 ]] || die 'usage: run-pi.sh <output-file> <provider/model or -> <prompt-file> [input-file...]'
out=$1 model=$2 prompt=$3; shift 3
command -v pi >/dev/null || die 'Pi is not installed: npm install -g @earendil-works/pi-coding-agent'
[[ ! -e $out ]] || die "output file exists: $out"
[[ -d $(dirname "$out") ]] || die "output directory does not exist: $(dirname "$out")"
[[ -s $prompt ]] || die "prompt file is missing or empty: $prompt"
args=(-p --no-session --no-tools --no-extensions --no-mcp --no-skills --no-context-files --no-approve)
[[ $model == - ]] || args+=(--model "$model")
for f in "$@"; do
  [[ -f $f ]] || die "input file not found: $f"
  args+=("@$f")
done
tmp=$(mktemp) || die 'cannot create temporary file'
trap 'rm -f "$tmp"' EXIT
# Without </dev/null, Pi can wait for input forever.
if ! pi "${args[@]}" -- "$(cat "$prompt")" </dev/null >"$tmp"; then echo 'error: Pi failed' >&2; exit 1; fi
grep -q '[^[:space:]]' "$tmp" || { echo 'error: Pi returned nothing; try a smaller batch' >&2; exit 1; }
cp "$tmp" "$out" || die "cannot write: $out"
printf 'saved %s\n' "$out"
