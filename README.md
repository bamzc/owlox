<p align="center"><img src="assets/banner.svg" alt="owlox: the owl watches, the ox works" width="100%"></p>

<p align="center"><b>Claude plans and verifies. Codex writes the code. You approve.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-f2a33a" alt="MIT license">
  <img src="https://img.shields.io/badge/Claude_Code-plugin-23345a" alt="Claude Code plugin">
  <img src="https://img.shields.io/badge/macOS_%7C_Linux-lightgrey" alt="macOS and Linux">
</p>

<p align="center"><b>English</b> · <a href="README.zh-CN.md">中文</a></p>

The owl sees far, so it plans and keeps watch: that is Claude. The ox puts its head down and works: that is Codex. owlox is a small Claude Code plugin that makes them a team. No server, no background process.

<p align="center"><img src="assets/demo.gif" alt="Demo: Claude plans, Codex writes the code, a script checks the scope, and an independent review finds gaps in the tests" width="100%"></p>

## Quick start

You need Claude Code, git, Node.js 18.18+ and a ChatGPT account or OpenAI API key.

```bash
npx owlox
```

Restart Claude Code, open your project and type:

```
/owlox:team Add CSV export to the orders page
```

## How it works

<img src="assets/architecture.svg" alt="owlox architecture" width="100%">

**Follow the blue line:** your request goes to Claude, the brief to Codex, and the delivery comes back through the scope check. Blue boxes come with owlox, yellow ones are yours to add.

| | |
|---|---|
| 🦉 **Plan first** | Medium and large tasks wait for your approval before any code is written |
| 🚧 **Scope check** | A script compares what Codex changed with what it was allowed to change |
| 🔍 **Independent review** | Risky or large tasks are checked by an agent that did not write the code |
| ✋ **Knows when to stop** | After two failed rounds, Claude stops and asks you |
| 🔒 **Git stays yours** | No commit, push or merge unless you ask |

## Commands

| Command | What it does |
|---|---|
| `/owlox:team` | Starts delegation mode for this conversation; then describe tasks as usual |
| `/owlox:team <task>` | Starts it and begins the task |
| `/owlox:tidy` | Checks your global Claude Code and Codex rules and skills for duplicates, contradictions and broken links. Changes nothing |
| `/owlox:tidy fix` | Tidies them: you choose, see a preview, then it backs up and applies |
| `/owlox:tidy undo` | Puts back what the last tidy changed |

Nothing starts on its own. Say "leave delegation mode" to stop. See a [walkthrough](docs/example.md).

## Prepare your project

Two things in your project make the biggest difference:

- **[Agent interface](docs/playbook.md#the-agent-interface):** a small table in `AGENTS.md` with the command that must pass, the risky areas and what not to touch.
- **[Knowledge base](docs/playbook.md#the-knowledge-base):** short notes on what the code cannot show, such as business rules and traps. Claude reads the relevant ones before planning and proposes new ones afterwards.

owlox works without them, but it has to guess more. See both in the [sample project](examples/shop/AGENTS.md).

## Tidy your global setup

If your rules and skills have piled up over time, `/owlox:tidy fix` can:

- **Merge rules** that Claude Code and Codex both follow into one place, `~/.owlox/rules/`
- **Keep one copy** of a duplicated skill and link the others to it
- **Remove broken links**
- **Add a reminder** (optional) to your global `CLAUDE.md`, so Claude asks whether to use `/owlox:team` for bigger tasks. It never starts by itself. `/owlox:tidy on` and `off` change only this

You decide every contradiction. It leaves alone plugins, skills cloned from other repositories, keys and model settings, and does not take over rules linked from another setup, such as dotfiles, unless you agree.

Afterwards, edit your rules in `~/.owlox/rules/` and run `/owlox:tidy sync` so that Codex gets them too.

## Make it yours

```
~/.owlox/                  yours, across projects (create what you need)
├── team.md                settings, in plain language
├── packs/<name>/PACK.md   experience from your team or field
├── rules/, skills/        shared by Claude Code and Codex, made by /owlox:tidy fix
└── backups/               what /owlox:tidy undo restores

<project>/.owlox/<task>/   created per task, ignored by git
├── brief.md               what Codex was asked to do
├── delivery-1.md          what Codex returned
└── report.md              what was verified, and the result
```

**Settings.** For example, in `team.md`:

```markdown
- Codex model: <model>, effort: high
- At most 3 tasks at once
- Always run an independent review for changes under src/billing/
```

**[Packs](docs/packs.md).** Add your team's conventions, risky areas and lessons without touching owlox. Keep company packs in a private repository. There is a [template](packs/template/PACK.md) and a [web frontend sample](packs/web-frontend/PACK.md).

**[Examples](examples/README.md).** A filled-in setup for a made-up company, and a small project you can run owlox on right away.

**[Playbook](docs/playbook.md).** The architecture behind owlox: how to prepare a project for agents, keep a knowledge base that grows with each task, and decide how much to hand over.

**Helper (optional).** [Pi](https://github.com/earendil-works/pi) can take odd jobs such as sorting logs or proofreading, on whichever model you choose. It gets no tools and sees only the files it is given; those go to the provider you picked. Add it with `npx owlox --with-pi`, then say "let Pi sort these failures".

## Install details

The script installs the Codex CLI, OpenAI's [Codex plugin](https://github.com/openai/codex-plugin-cc) and owlox. It skips what you already have and starts the Codex login if needed. The installer does not touch your rules, skills or model settings. Update later with `npx owlox update`, then restart Claude Code.

Without npm, clone this repository and run `bash install.sh` in it. Keep that folder: Claude Code then reads the plugin from it.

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

To remove it: if you used `/owlox:tidy fix` or `on`, first run `/owlox:tidy undo` (once per tidy), or `/owlox:tidy off` to keep the tidied setup without the reminder. Then `/plugin uninstall owlox@owlox`. Snapshots in `~/.cache/owlox` can be deleted. `~/.owlox` is left alone; if you kept the tidied setup, do not delete it, because your rules and skills live there.

## Before you use it

- **The scope check is not a security boundary.** Claude has to run it, and it cannot see git-ignored files (such as `.env`), files outside the repository, or changes inside submodules.
- **It uses both your Claude and Codex quota.**
- **This is an early version.** Used on macOS so far; Linux should work but has not been tried yet, and Windows is untested.

## Get involved

Used it on a real task? A [field report](https://github.com/bamzc/owlox/issues/new?template=field-report.yml) decides what comes next. See the [roadmap](ROADMAP.md) and [how to contribute](CONTRIBUTING.md); new packs are welcome.

## Development

```bash
bash tests/scope-check.test.sh
bash tests/run-pi.test.sh
bash tests/run-codex.test.sh
node --test tests/audit.test.mjs tests/tidy.test.mjs tests/npm.test.mjs
claude --plugin-dir .
```

Thanks to the [LINUX DO](https://linux.do) community for its support of open source.

[MIT](LICENSE). Not affiliated with Anthropic or OpenAI.
