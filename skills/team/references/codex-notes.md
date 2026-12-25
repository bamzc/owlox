# Codex field notes

From real use, last checked in December 2026 with the Codex plugin 1.0.6. Later versions may differ.

- **Send the brief as a file.** In a trial, the plugin's `codex-rescue` subagent reworded one sentence around the brief, and Codex started `claude -p` instead of writing the code itself. `run-codex.sh` passes the file unchanged and warns if another agent was started.
- **No network in the sandbox.** With `--write`, Codex can edit the workspace but usually cannot go online. Installing dependencies, calling real services and browser tests against them are Claude's job.
- **Stuck jobs.** A job can show `running` after its connection has dropped. If `delivery-<round>.md.log`, or its log under `plugins/data/codex-openai-codex/state/*/jobs/` in the Claude config directory has not changed for more than ten minutes, tell the user, cancel it with `/codex:cancel`, look at what is already in the directory, then dispatch again.
- **Prefer `--fresh` over `--resume`.** Resuming has been unreliable. Start fresh and say in the brief what the last round left behind.
- **Pass `--effort` explicitly** when it matters. The desktop app can rewrite the default in Codex's config.
- **After upgrading Codex**, an old background `app-server-broker.mjs` may keep running the previous version. Tell the user; do not kill processes without asking.
