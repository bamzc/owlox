# Parallel tasks

Use one worktree per task, and only for tasks that change different files. Anything sharing an interface, lockfile, migration or generated output runs in sequence. Do not dispatch more than you can verify; two or three at a time is a sensible start.

Use one task name everywhere, such as `field-order`:

```bash
git worktree add -b agent/<task> ../<project>.worktrees/<task> HEAD
```

- Do not put worktrees in `/tmp`; the system may clean it.
- Uncommitted changes in the main directory are not carried over. Tell the user if there are any.
- Follow the project's own setup for dependencies and local files. Ask before copying `.env` files.
- Run `scope-check.sh start` in each worktree.

Dispatch each one with its own directory, each as a background Bash call:

```bash
run-codex.sh <worktree> <project>/.owlox/<task>/brief.md <project>/.owlox/<task>/delivery-1.md
```

Keep a table of task, worktree, branch and status. Verify each task as soon as it finishes.

When done, give the user the paths, branches and a suggested merge order. After they have merged, and with their agreement: `scope-check.sh clean`, `git worktree remove`, then `git branch -d`.
