# Checks: scope, independent review, sending work back

## Scope check (every code task)

`SCOPE` is `scripts/scope-check.sh` in the skill directory.

```bash
"$SCOPE" start <dir> <task> src/foo/ src/bar.ts   # before dispatch
"$SCOPE" check <dir> <task>                       # first thing after each delivery
"$SCOPE" allow <dir> <task> src/extra.ts          # after the user agrees to widen the scope
"$SCOPE" clean <dir> <task>                       # after the user has committed
```

- Paths come from "Paths you may change" in the brief. They are literal and relative to the repository root; directories end in `/`; no wildcards. Include test files.
- Changes that existed before `start` are ignored. Changes Codex committed are still found.
- Rework keeps the original snapshot; do not run `start` again.
- Only one task may work in a directory at a time. Use worktrees for parallel tasks.
- Exit 1 means something is out of scope. If the change is needed, explain why to the user and use `allow` once they agree. If not, send it back for Codex to undo. Do not revert files yourself; they may contain the user's work.
- Exit 2 means the check did not run. That is not a pass.
- It cannot see files ignored by git (such as `.env`), files outside the repository, or changes inside submodules.

## Independent review

**Required** for high-risk tasks and for every code task split from a large one. The user may skip it; say so in the final report. Not used for other tasks.

**When:** after the scope check and the gate pass.

**Who:** a new Claude subagent (`general-purpose`), not a fork, because a fork inherits this conversation's opinions. If Claude wrote the code, use `run-codex.sh` with `--read-only`; put the prompt below in a file.

**Give it** the original brief, the directory, the list of changed files and the gate result. Leave out your own opinion and Codex's self-assessment.

**Prompt:**

```markdown
Read-only review. Do not edit files, commit, or send anything outside.
1. For each acceptance criterion: is there a test, and would it fail if the behaviour were wrong?
2. Read high-risk code line by line.
3. Look for concrete failures: edge cases, error paths, concurrency, permissions.
Report only problems that cause wrong behaviour, not style. If there are none, say so.
For each: file:line, the input or state, what goes wrong, and must-fix or should-fix.
```

Reviewers can be wrong. Check each finding against the code, and send back only the ones that hold. Run the scope check again afterwards.

## Sending work back

| Problem | Return to |
|---|---|
| Requirement misunderstood, or the plan does not work | Plan approval, with the user |
| Brief was incomplete or ambiguous | The brief; fix it and dispatch again |
| Bug, weak tests, failing gate, out of scope | Codex, with template D |

After rework, start again from the scope check. A second review only covers the earlier findings and the new changes. After two failed rounds, stop and give the user the options.
