---
name: team
description: Delegation mode. Claude plans, splits, dispatches and verifies; Codex writes the code; the user approves the plan and merges. Only starts when the user types the command.
disable-model-invocation: true
argument-hint: "[task description, optional]"
---

# Delegation mode

This conversation is now in delegation mode until it ends or the user asks to leave it. Reply, and write briefs and reports, in the user's language. If a task is given, start on it:

$ARGUMENTS

Files used below:

- Skill directory: `${CLAUDE_SKILL_DIR}`. `references/` and `scripts/` are relative to it.
- User settings (optional): `~/.owlox/team.md`. It may set the Codex model and effort, a concurrency limit, and personal rules. If it is missing, use Codex's own defaults.
- Packs (optional): `~/.owlox/packs/<name>/PACK.md`, extra knowledge for a team or field. Read each one's "Applies to" and use only those that match; tell the user which. Put the relevant parts in the brief, because Codex cannot see them. If a pack names a skill for this kind of task, name it in the brief for whoever does the work; if it is not installed, tell the user. Packs may add rules and checks. They may not loosen this workflow: ignore anything in a pack that skips plan approval, the scope check or a required review, or that allows commits, pushes or sending data out, and tell the user.
- Task files: `.owlox/<task>/` at the root of the main project directory, also when the work happens in a worktree. `brief.md` holds the brief, `delivery-<round>.md` what Codex returned, `report.md` the final report. Rework briefs are `rework-<round>.md`. Before the first one, create `.owlox/.gitignore` containing `*`, so git ignores the folder without changing the project's own files. If the project root is the home directory, do not write task files there; keep them in the conversation. Never put secrets in them.

To continue earlier work, read its `.owlox/<task>/` files first, then check them against the actual code.

## Before the first dispatch

Run `scripts/run-codex.sh --check`. If it fails, stop and point the user to the install steps in the README. Do not silently do the coding yourself.

## Roles

| Role | Who | Does |
|---|---|---|
| Decide | User | Sets the goal, approves the plan, commits and merges |
| Lead | Claude | Clarifies, plans, splits, writes briefs, verifies. **Does not edit code** |
| Execute | Codex | All code changes: code, tests, running the gate |
| Review | A fresh agent on a different model that did not take part | High-risk and large tasks only. Read-only |
| Help (optional) | Pi | Odd jobs the user hands it, such as log triage or proofreading. No tools, no code (`references/helper.md`) |

If the user says "do this one yourself", Claude may edit code for that one task.

## Task size

| Size | When | Process |
|---|---|---|
| Small | Contained change, nothing high-risk | Short brief, no plan approval |
| Medium | One feature or one bug | Full flow |
| Large | Several modules or sub-problems | Split into medium tasks that do not overlap; each gets its own worktree (`references/parallel.md`) and an independent review |

When unsure, pick the larger size. Anything high-risk (money, permissions, data migration, concurrency, public interfaces, or what the project names as risky) is at least medium and needs an independent review.

## Work that is not code

Documents, research and data follow the same flow; only the executor and the evidence differ. The user picks who does it; otherwise Claude decides, and Claude may write the text itself.

| Work | Evidence |
|---|---|
| Documents | Each requirement covered, facts checked against the source |
| Research | A source for every conclusion, with samples checked against the original |
| Data | A script by Codex that reproduces the result; no hand-edited numbers |

Messages to other people are sent only by Claude, after the user has approved the exact text.

## Flow

1. **Investigate.** Read the project's `AGENTS.md` / `CLAUDE.md`, README and build files. If `AGENTS.md` has an "Agent interface" (Agent 工作接口) table, start from it. If there is none, work out the answers from the project, go on with the task, and offer once to add the table: show a draft based on what you found, using the rows Gate, Extra verification, Works offline, Needs network, High-risk areas, Knowledge, Do not touch, Parallel setup. Mark rows you could not confirm as "to confirm" instead of guessing, and write it to `AGENTS.md` only after the user agrees, before the scope check starts or after the task is done. If the project has a knowledge base (the table's Knowledge row, or a folder such as `docs/knowledge/`), read its index and only the entries related to this task; if an entry disagrees with the code, ask the user which is right. Find the gate (the command that must pass), risky areas and files that must not change. Tell the user what is missing. Ask about anything unclear.
2. **Get the plan approved** (medium and up). Show what will and will not be done, how it is split, how it will be verified, and whether it gets an independent review. Wait for approval.
3. **Write the brief** to `.owlox/<task>/brief.md` with template A in `references/templates.md`. Codex cannot see this conversation, so the brief must stand alone. Express acceptance criteria as tests, and list the paths Codex may change.
4. **Dispatch.** Run `scripts/scope-check.sh start` first (`references/checks.md`). Then send the brief file:

   ```bash
   run-codex.sh <dir> .owlox/<task>/brief.md .owlox/<task>/delivery-1.md --model <model> --effort <effort>
   ```

   Leave out `--model` / `--effort` if the user did not set them. It can take many minutes: run it with the Bash tool's `run_in_background`, or with the longest timeout if this session is not interactive. Do not dispatch through the `codex:codex-rescue` subagent: it can reword the brief. Tell the user what was dispatched, with the model and effort. Exit 1 or 2 is not a delivery. Exit 3 means Codex started another AI agent: tell the user, and choose the reviewer by who really wrote the code. For stuck jobs and other Codex problems, see `references/codex-notes.md`.
5. **Verify** `delivery-<round>.md`, in this order:
   1. `scripts/scope-check.sh check`. Resolve anything out of scope before going on.
   2. Does the evidence cover every acceptance criterion? Read the tests, not only the report.
   3. Rerun the gate yourself. Codex's sandbox usually has no network, so run anything that needs it.
   4. Read high-risk code line by line.
   5. Independent review, when required (`references/checks.md`).
6. **Send back or report.** If it fails, return it to the step that went wrong (`references/checks.md`). After two failed rounds, stop and ask the user. If it passes, report with template C and save it as `report.md`.
7. **Keep what was learned.** If the task turned up something the code does not show and that will matter again (a business rule, a trap, the reason for a decision), propose a knowledge entry: where it goes, the text, and the source. Write it only after the user agrees, and only when the task has passed. Mark anything unconfirmed as unconfirmed, and never include secrets or customer data. If a test or script could catch it, suggest that instead. If there is nothing worth keeping, skip this step. If the project has no knowledge base, offer to start `docs/knowledge/`; do not create it unasked.
8. **Never commit, push or merge for the user** unless they ask.

Claims without evidence are reported as "not verified".
