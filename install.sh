#!/usr/bin/env bash
# Install owlox and what it needs: the Codex CLI, OpenAI's Codex plugin, and owlox itself.
# With --with-pi it also installs Pi, the optional helper.
# Skips anything already installed. Does not touch your rules, skills or model settings.
# Uses the Claude config directory in $CLAUDE_CONFIG_DIR, or ~/.claude when unset.
set -euo pipefail
main() {
  say() { printf '%s\n' "$*"; }
  die() { printf 'error: %s\n' "$*" >&2; exit 1; }
  has_plugin() { local l; l=$(claude plugin list 2>/dev/null) || die 'cannot list Claude Code plugins'; [[ $l == *"$1"* ]]; }
  has_market() { local l; l=$(claude plugin marketplace list 2>/dev/null) || die 'cannot list Claude Code marketplaces'; [[ $l =~ (^|[^a-zA-Z0-9_/-])$1([^a-zA-Z0-9_/-]|$) ]]; }
  add_plugin() { # <plugin> <marketplace> <source>
    if has_plugin "$1@$2"; then say "ok       $1 plugin"; return; fi
    say "install  $1 plugin"
    has_market "$2" || claude plugin marketplace add "$3" </dev/null || die "cannot add marketplace: $3"
    claude plugin install "$1@$2" </dev/null || die "cannot install plugin: $1"
    has_plugin "$1@$2" || die "plugin is not listed after install: $1"
  }

  local with_pi=0
  case ${1:-} in '') ;; --with-pi) with_pi=1 ;; *) die 'usage: install.sh [--with-pi]' ;; esac
  command -v git >/dev/null || die 'git is missing'
  command -v claude >/dev/null || die 'Claude Code is missing: https://code.claude.com/docs'
  command -v node >/dev/null || die 'Node.js 18.18 or later is missing: https://nodejs.org'
  node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>18||(a===18&&b>=18)?0:1)' ||
    die "Node.js 18.18 or later is needed, found $(node -v)"
  say "Claude config: ${CLAUDE_CONFIG_DIR:-$HOME/.claude}"

  if command -v codex >/dev/null; then say 'ok       Codex CLI'; else
    command -v npm >/dev/null || die 'npm is missing, cannot install the Codex CLI'
    say 'install  Codex CLI (npm install -g @openai/codex)'
    npm install -g @openai/codex </dev/null || die 'cannot install the Codex CLI; run: npm install -g @openai/codex'
    command -v codex >/dev/null || die "Codex CLI was installed but is not on PATH; check: npm prefix -g"
  fi

  add_plugin codex openai-codex https://github.com/openai/codex-plugin-cc.git
  # From a clone, install that copy; otherwise install from GitHub.
  local here='' source=https://github.com/bamzc/owlox.git
  [[ -z ${BASH_SOURCE[0]:-} ]] || here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
  [[ -z $here || ! -f $here/.claude-plugin/marketplace.json ]] || source=$here
  add_plugin owlox owlox "$source"

  if codex login status </dev/null >/dev/null 2>&1; then say 'ok       Codex login'
  elif grep -qsE '^[[:space:]]*model_provider[[:space:]]*=' "${CODEX_HOME:-$HOME/.codex}/config.toml"; then
    say 'ok       Codex uses a custom provider, login skipped'
  elif [[ -t 1 ]] && { : </dev/tty; } 2>/dev/null; then
    say 'Codex needs you to log in:'
    codex login </dev/tty || die 'login did not finish; run: codex login'
  else say 'TO DO    log in to Codex: codex login'; fi

  if [[ $with_pi == 1 ]]; then
    if command -v pi >/dev/null; then say 'ok       Pi'; else
      node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=19)?0:1)' ||
        die "owlox is installed, but Pi needs Node.js 22.19 or later, found $(node -v)"
      say 'install  Pi (npm install -g @earendil-works/pi-coding-agent)'
      npm install -g @earendil-works/pi-coding-agent </dev/null || die 'owlox is installed, but Pi is not'
      say 'TO DO    run pi once and set up a model'
    fi
  fi

  printf '%s\n' '' 'Done. Restart Claude Code (or run /reload-plugins), then:' '  /owlox:team <your task>'
}
main "$@"
