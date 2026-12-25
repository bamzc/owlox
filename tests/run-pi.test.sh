#!/usr/bin/env bash
# Uses a stand-in for Pi, so it needs no model and no network.
set -uo pipefail
S=$(cd "$(dirname "$0")/.." && pwd)/skills/team/scripts/run-pi.sh
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cd "$T" || exit 1; mkdir bin
cat > bin/pi <<'P'
#!/bin/bash
cat >/dev/null   # hangs unless input is closed
printf '%s\n' "$@" > args
case ${FAKE:-} in fail) exit 3 ;; empty) echo ' ' ;; *) echo answer ;; esac
P
chmod +x bin/pi; export PATH=$T/bin:$PATH
echo '- do it' > prompt; echo x > 'a log.txt'
bad=0
t() { local name=$1 want=$2 got; shift 2; "$@" >log 2>&1; got=$?; if [[ $got == "$want" ]]; then echo "ok    $name"; else echo "FAIL  $name: expected $want, got $got"; cat log; bad=1; fi; }
t saves_answer 0 bash "$S" out x/y prompt 'a log.txt'
t answer_content 0 grep -qx answer out
t tools_are_off 0 grep -qx -- --no-tools args
t passes_model 0 grep -qx x/y args
t passes_file 0 grep -qx '@a log.txt' args
t prompt_may_start_with_dash 0 grep -qx -- '- do it' args
t keeps_existing_output 2 bash "$S" out - prompt
t default_model 0 bash "$S" out2 - prompt
t default_model_omits_flag 1 grep -qx -- --model args
t missing_input 2 bash "$S" out3 - prompt nope
t pi_fails 1 env FAKE=fail bash "$S" out4 - prompt
t empty_answer 1 env FAKE=empty bash "$S" out5 - prompt
t no_file_after_failure 0 test ! -e out4 -a ! -e out5
exit $bad
