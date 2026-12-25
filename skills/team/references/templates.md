# Templates

Small tasks need only the goal, the paths and how to verify. Translate headings into the user's language.

## A. Brief (Claude to Codex)

```markdown
# [<task>] <goal in one sentence>

## Goal
What to do and why.

## Background
Facts, decisions and relevant files. Include the knowledge entries that apply, with their paths. Codex cannot see the conversation.

## Paths you may change
- src/foo/
- src/foo.test.ts
If you need to change anything else, do not. Explain why in the report.

## Acceptance criteria
| Criterion | Test that proves it |
|---|---|

## Do it yourself
Write the code in this session. Do not start other AI agents or command-line assistants, and do not hand the task on.

## Before you deliver
Run: <gate command and affected tests>. Do not commit.

## Deliver
Report using template B: <paste template B>
```

## B. Delivery report (Codex to Claude)

```markdown
## Changes
| File | Summary |
|---|---|
## Evidence
| Criterion | Test | New or changed |
|---|---|---|
## Verification
Commands actually run, output summary, exit codes. Say what was not run and why.
## Risks
What is most likely to be wrong, and what was not verified.
```

## C. Final report (Claude to user)

```markdown
## Result: pass / fail
## What was done
## What was verified
Separate what Claude checked from what Codex reported. Include the scope check, the independent review (or why there was none) and the number of rework rounds.
## Remaining risks
## Suggested commit command
```

## D. Rework (Claude to Codex)

```markdown
# [<task>] Rework <N>: <what to fix>

## Current state
The earlier changes are still in the directory. Build on them. Files changed so far: ...

## Problems to fix
| File:line | What goes wrong, and when | How we know it is fixed |
|---|---|---|

## Leave alone, and do it yourself
Do not start other AI agents. Everything that already passed. The allowed paths are unchanged.

## Original brief
<full text>
```
