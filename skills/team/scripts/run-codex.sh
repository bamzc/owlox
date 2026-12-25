#!/usr/bin/env bash
# Send a brief to Codex exactly as written, through OpenAI's Codex plugin, and save the answer.
#   run-codex.sh --check
#   run-codex.sh <dir> <brief-file> <output-file> [--read-only] [--model <model>] [--effort <effort>]
# Progress goes to <output-file>.log. No agent sits in between, so nothing rewrites the brief.
# Exit: 0 answer saved, 1 Codex failed or returned nothing, 2 usage or environment error,
#       3 answer saved, but Codex seems to have started another AI agent.
set -uo pipefail
die() { printf 'error: %s\n' "$*" >&2; exit 2; }
command -v node >/dev/null || die 'Node.js is missing'
command -v codex >/dev/null || die 'the Codex CLI is missing: npm install -g @openai/codex'
config=${CLAUDE_CONFIG_DIR:-$HOME/.claude}
plugin=$(node -e '
  const all = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).plugins["codex@openai-codex"];
  console.log([].concat(all)[0].installPath);' "$config/plugins/installed_plugins.json" 2>/dev/null) ||
  die "the Codex plugin is not installed in $config"
companion=$plugin/scripts/codex-companion.mjs
[[ -f $companion ]] || die "the Codex plugin has no codex-companion.mjs: $plugin"
if [[ ${1:-} == --check ]]; then echo 'ok: Codex plugin found'; exit 0; fi

[[ $# -ge 3 ]] || die 'usage: run-codex.sh <dir> <brief-file> <output-file> [--read-only] [--model <model>] [--effort <effort>]'
dir=$1 brief=$2 out=$3; shift 3
args=(--write)
while [[ $# -gt 0 ]]; do
  case $1 in
    --read-only) args=("${args[@]:1}"); shift ;;
    --model|--effort) [[ -n ${2:-} ]] || die "$1 needs a value"; args+=("$1" "$2"); shift 2 ;;
    *) die "unknown option: $1" ;;
  esac
done
[[ -d $dir ]] || die "directory not found: $dir"
[[ -s $brief ]] || die "brief is missing or empty: $brief"
[[ -d $(dirname "$out") ]] || die "output directory does not exist: $(dirname "$out")"
[[ ! -e $out ]] || die "output file exists: $out"
brief=$(cd "$(dirname "$brief")" && pwd)/$(basename "$brief")
tmp=$(mktemp) || die 'cannot create temporary file'
trap 'rm -f "$tmp"' EXIT
node "$companion" task --fresh --cwd "$dir" --prompt-file "$brief" ${args[@]+"${args[@]}"} </dev/null >"$tmp" 2>"$out.log" ||
  { tail -5 "$out.log" "$tmp" >&2; echo 'error: Codex failed; this is not a delivery' >&2; exit 1; }
grep -q '[^[:space:]]' "$tmp" || { echo 'error: Codex returned nothing; this is not a delivery' >&2; exit 1; }
cp "$tmp" "$out" || die "cannot write: $out"
printf 'saved %s\n' "$out"
if grep -E 'Running command:' "$out.log" | grep -qE "(^|[^a-zA-Z0-9_.-])(claude|gemini|pi) +(-p|--print)|(^|[^a-zA-Z0-9_.-])codex +exec"; then
  echo "warning: Codex seems to have started another AI agent; see $out.log" >&2; exit 3
fi
