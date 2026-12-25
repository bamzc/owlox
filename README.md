# owlox

[中文](README.zh-CN.md)

The owl watches, the ox works. Claude is the owl, Codex is the ox.

A Claude Code plugin. **Claude plans and verifies, Codex writes the code, you approve.**

It is a few Markdown files and two small scripts. No server, no background process.

```mermaid
flowchart LR
  You -- request --> Claude
  Claude -- plan --> You
  You -- approve --> Claude
  Claude -- brief --> Codex
  Codex -- delivery --> Scope[Scope check]
  Scope --> Verify[Claude verifies]
  Verify -- high-risk or large --> Review[Independent review]
  Review -- findings --> Verify
  Verify -- rework, twice at most --> Codex
  Verify -- report --> You
```

## What it adds

- **Plan first.** Medium and large tasks wait for your approval before any code is written.
- **Scope check.** A script compares the files Codex changed with the files it was allowed to change. Your own uncommitted changes are not counted, and changes Codex committed are still found.
- **Independent review** for risky or large tasks, by an agent that did not write the code.
- **A stopping point.** After two failed rounds Claude stops and asks you.
- **You keep control of git.** It does not commit, push or merge unless you ask.

## Install

You need Claude Code, git, Node.js 18.18+ and a ChatGPT account or OpenAI API key. Then, in a terminal:

```bash
git clone https://github.com/bamzc/owlox.git ~/owlox && bash ~/owlox/install.sh
```

The script installs the Codex CLI, OpenAI's [Codex plugin](https://github.com/openai/codex-plugin-cc) and owlox, skips what you already have, and starts the Codex login if needed. It does not touch your rules, skills or model settings. Keep the folder: Claude Code reads the plugin from it.

<details>
<summary>Install by hand</summary>

Install the Codex CLI with `npm install -g @openai/codex`, then in Claude Code:

```
/plugin marketplace add openai/codex-plugin-cc
/plugin install codex@openai-codex
/reload-plugins
/codex:setup
```

Then this one:

```
/plugin marketplace add bamzc/owlox
/plugin install owlox@owlox
/reload-plugins
```

</details>

To remove it: `/plugin uninstall owlox@owlox`. Snapshots are kept in `~/.cache/owlox` and can be deleted. Your own files in `~/.owlox` are left alone.

## Use

```
/owlox:team Add CSV export to the orders page
```

It only starts when you type the command. Say "leave delegation mode" to stop. See a [walkthrough](docs/example.md).

Briefs and reports are saved in `.owlox/<task>/` in your project, ignored by git, so you can pick up a task in a new conversation.

Optional settings go in `~/.owlox/team.md`, in plain language:

```markdown
- Codex model: <model>, effort: high
- At most 3 tasks at once
- Always run an independent review for changes under src/billing/
```

It works best in a project with one command that checks everything (types, lint, tests), named in `AGENTS.md` or `CLAUDE.md`.

## Check your setup

```
/owlox:tidy
```

Looks at your global Claude Code and Codex rules and skills, and reports duplicates, contradictions, broken links and missing imports. It is read-only: nothing is changed. It does not open settings or login files.

## Limits

- The scope check is a script, but Claude has to run it. This is a workflow, not a security boundary.
- The check cannot see git-ignored files, files outside the repository, or changes inside submodules.
- It uses both your Claude and Codex quota.
- macOS and Linux. Windows is untested.
- Early version: the scripts have tests; the full workflow has little real-world use so far.

## Development

```bash
bash tests/scope-check.test.sh
node --test tests/audit.test.mjs
claude --plugin-dir .
```

MIT licensed. Not affiliated with Anthropic or OpenAI.
