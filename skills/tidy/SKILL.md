---
name: tidy
description: Read-only check-up of the user's global Claude Code and Codex rules and skills. Finds duplicates, conflicts, broken links and missing imports. Only starts when the user types the command.
disable-model-invocation: true
---

# Check-up

Report on the user's global rules and skills. **Read-only: do not edit, move, link or delete anything**, even if the fix looks obvious. Reply in the user's language.

1. Run `node "${CLAUDE_SKILL_DIR}/scripts/audit.mjs"`. If it fails, say so and stop.
2. Read only the rule files it lists under "Rule files". Look for what a script cannot judge: rules that contradict each other, rules that say the same thing in different words, and rules that belong to one project rather than to every project.
3. Do not open settings, login or key files (`settings.json`, `config.toml`, `auth.json`, `.env` and similar). If a rule file contains something that looks like a secret, give the file and line but never repeat the value.
4. Report:
   - **Summary**: one or two sentences on the overall state.
   - **Fix**: things that are broken or contradictory, with file and line.
   - **Consider**: duplicates and long files, with a suggestion for each.
   - **Fine as is**: what needs no change.

Skills with the same name but different content may be deliberate; ask, do not assume. Do not invent problems to fill the report. Say that nothing was changed, and that automatic tidying does not exist yet.
