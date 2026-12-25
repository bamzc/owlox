#!/usr/bin/env bash
# Uses a stand-in for the Codex plugin, so it needs no model and no network.
set -uo pipefail
S=$(cd "$(dirname "$0")/.." && pwd)/skills/team/scripts/run-codex.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cd "$T" || exit 1; mkdir -p bin work cfg/plugins "plug in/scripts" empty
printf '#!/bin/bash\n' > bin/codex; chmod +x bin/codex; export PATH=$T/bin:$PATH CLAUDE_CONFIG_DIR=$T/cfg
printf '{"plugins":{"codex@openai-codex":[{"installPath":"%s"}]}}' "$T/plug in" > cfg/plugins/installed_plugins.json
cat > "plug in/scripts/codex-companion.mjs" <<'P'
import fs from "node:fs";
const a = process.argv.slice(2), dir = process.env.T_DIR;
fs.writeFileSync(`${dir}/args`, a.join("\n") + "\n");
fs.copyFileSync(a[a.indexOf("--prompt-file") + 1], `${dir}/received`);
const f = process.env.FAKE;
if (f === "agent") console.error("[codex] Running command: /bin/zsh -lc 'claude -p --output-format text'");
else console.error("[codex] Running command: /bin/zsh -lc 'rg claude docs'");
if (f === "fail") process.exit(1);
console.log(f === "empty" ? "" : "report");
P
export T_DIR=$T
printf 'Say "Codex" $HOME `x`\n中文\n' > brief.md
bad=0
t() { local name=$1 want=$2 got; shift 2; "$@" >log 2>&1; got=$?; if [[ $got == "$want" ]]; then echo "ok    $name"; else echo "FAIL  $name: expected $want, got $got"; cat log; bad=1; fi; }
t check 0 bash "$S" --check
t check_without_plugin 2 env CLAUDE_CONFIG_DIR="$T/empty" bash "$S" --check
t saves_answer 0 bash "$S" work brief.md out --model m1 --effort high
t answer_content 0 grep -qx report out
t brief_is_unchanged 0 cmp brief.md received
t can_write 0 grep -qx -- --write args
t passes_model 0 grep -qx m1 args
t keeps_existing_output 2 bash "$S" work brief.md out
t read_only 0 bash "$S" work brief.md out2 --read-only
t read_only_cannot_write 1 grep -qx -- --write args
t missing_brief 2 bash "$S" work nope out3
t codex_fails 1 env FAKE=fail bash "$S" work brief.md out4
t empty_answer 1 env FAKE=empty bash "$S" work brief.md out5
t no_file_after_failure 0 test ! -e out4 -a ! -e out5
t notices_other_agent 3 env FAKE=agent bash "$S" work brief.md out6
exit $bad
