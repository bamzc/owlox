# Acme (made-up company)

**Applies to:** repositories under `~/work/acme/`.

## Skills
Name the skill in the brief when the task matches. Skip it, and say so, if it is not installed.

| Task | Skill | Source |
|---|---|---|
| New pages, visual design | `ui-ux-pro-max` | Public: [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| Admin tables and forms | `acme-admin-ui` | Private: Acme's own repository |
| Telling the team | `acme-notify` | Private. Claude only, after the user has approved the exact message |

When they disagree, Acme's own rules win over public skills.

## Rules
- Amounts are integers in cents. Format them only for display.
- Every list page handles loading, empty, error and no-permission states.

## High-risk areas
- Refunds, amounts, permission checks.

## Verify
- Changes to an API call: test against the staging backend and report it separately from mock results.

## Lessons
- The orders API can return the same page twice while data is changing. Remove duplicates by order ID.
