---
name: tidy
description: Check the user's global Claude Code and Codex rules and skills for duplicates, conflicts and broken links, and tidy them with a preview, a backup and undo. Only starts when the user types the command.
disable-model-invocation: true
argument-hint: "[fix | on | off | sync | undo]"
---

# Tidy

Argument: $ARGUMENTS

Reply in the user's language. Scripts are in `${CLAUDE_SKILL_DIR}/scripts/`; run them with `node`.

| Argument | Do |
|---|---|
| none | Check-up only. Change nothing |
| `fix` | Check-up, then Fix |
| `on` / `off` | Fix with only `{"reminder": true}` or `{"reminder": false}` in the plan |
| `sync` | `tidy.mjs sync`, after the user has edited `~/.owlox/rules/` |
| `undo` | `tidy.mjs undo`. If it lists files changed since, show them and ask before using `--anyway` |

**All changes go through `tidy.mjs`.** Never edit, move, link or delete global rules or skills yourself. If the script stops, tell the user why; do not work around it.

## Check-up

1. Run `audit.mjs`. If it fails, say so and stop.
2. Read only the rule files it lists under "Rule files". Look for what a script cannot judge: rules that contradict each other, rules that say the same thing in different words, and rules that belong to one project rather than to every project.
3. Do not open settings, login or key files (`settings.json`, `config.toml`, `auth.json`, `.env` and similar). If a rule file contains something that looks like a secret, give the file and line but never repeat the value.
4. Report a one-line summary, then **Fix** (broken or contradictory, with file and line), **Consider** (duplicates, long files) and **Fine as is**. Do not invent problems to fill the report. If something can be tidied, say that `/owlox:tidy fix` can do it.

## Fix

1. **Propose.** Number each change, say what happens to it, and let the user choose. Always ask about: contradictions, skills with the same name but different content (describe the difference), and any rule you would drop or reword. Leave out skills installed from someone else's repository or by a plugin. Offer the reminder as a separate choice: it makes Claude ask, for medium and large tasks, whether to use `/owlox:team`; it never starts by itself. If a rule file contains a secret, stop and have the user move it first.
2. **Draft** in `~/.owlox/plan/`: a `plan.json` with only the parts the user chose, and the rule drafts.

   ```json
   {
     "rules": { "shared": "shared.md", "claude": "claude.md", "codex": "codex.md" },
     "skills": [{ "name": "my-skill", "keep": "~/.claude/skills/my-skill" }],
     "brokenLinks": ["~/.claude/skills/gone"],
     "reminder": true
   }
   ```

   - `rules`: three drafts that together hold every rule from the global `CLAUDE.md` and `AGENTS.md`. Shared is what both should follow. Move rules word for word unless the user agreed to a change; a rule that only one tool had stays with that tool unless the user wants it shared. Drafts may be empty. Leave out `rules` if there is nothing to merge. If a rule file is a link into another setup (such as dotfiles), explain that this setup may put its link back, and add `"takeOver": true` inside `rules` only if the user wants owlox to manage the rules from now on.
   - `skills`: `keep` is the copy to keep; it moves to `~/.owlox/skills/` and every copy becomes a link. Add `"replaceDifferent": true` only when the user picked this copy over a different one.
3. **Preview.** Run `tidy.mjs preview ~/.owlox/plan/plan.json`. Show the changes, the drafts and every note. "Reworded or dropped" lines must all be ones the user agreed to; otherwise fix the draft.
4. **Apply** only after the user has said yes to this preview: `tidy.mjs apply ~/.owlox/plan/plan.json <code>`.
5. **Check.** Run `audit.mjs` again and report what is left. Tell the user: open a new conversation to load the rules; edit rules in `~/.owlox/rules/` and run `/owlox:tidy sync` afterwards so that Codex gets them; `/owlox:tidy undo` puts everything back.
