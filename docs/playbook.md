# Playbook

[中文](playbook.zh-CN.md)

The thinking behind owlox, taken from a personal setup. Use what fits.

## Four ideas

1. **The setup outlasts the model.** Models change every few months. A way of working, plus each project's own instructions, knowledge and checks, stays useful.
2. **Verification sets the ceiling, not the number of agents.** The more a project can check automatically, the more an agent can prove on its own.
3. **Tasks and tools matter more than personas.** A clear brief and a test beat "you are a senior engineer".
4. **Make each mistake once.** Turn it into a rule, a test or a script. Prefer a script when it can catch the problem.

## Three layers

![owlox](../assets/architecture.svg)

| Layer | Holds | Where |
|---|---|---|
| Personal | How you like to work | `~/.owlox/team.md`, your global rules |
| Team or domain (optional) | Conventions, risky areas, lessons | [Packs](packs.md) in `~/.owlox/packs/` |
| Project | What it does, how to verify it, what not to touch | The project's `AGENTS.md` |

Keep them apart. owlox knows nothing about your company, and your project does not need to know about owlox.

## The agent interface

A small table in the project's `AGENTS.md`. Any agent can read it and know how to work there.

```markdown
## Agent interface

| Item | Content |
|---|---|
| Gate | `pnpm check` (types, lint, unit tests) |
| Extra verification | Run the affected end-to-end tests |
| Works offline | End-to-end tests with local mock data |
| Needs network | Testing against the real backend |
| High-risk areas | Payments, permissions, amounts |
| Knowledge | `docs/knowledge/` |
| Do not touch | Build config, CI scripts, lockfiles |
| Parallel setup | Install dependencies after creating a worktree |
```

How to fill it in:

- **Gate:** one command that must pass. For writing or research, a checklist works too.
- **Extra verification:** what the gate does not prove, and when it is needed.
- **Works offline / Needs network:** Codex's sandbox usually has no network, so this decides who runs what. Passing against mock data is not proof that the real backend works.
- **High-risk areas:** name modules or folders, not "be careful". These get an independent review.
- **Knowledge:** the path of the index, so agents read only what they need.
- **Do not touch:** exact paths, such as lockfiles, build config and CI scripts.
- **Parallel setup:** what a fresh worktree lacks, such as dependencies or local config. Write "None" if nothing.

A row you cannot fill in shows you what to build next.

## The knowledge base

What the code cannot tell an agent: business rules, traps, and why something was decided. It is plain Markdown in the project's own repository, so the team shares and reviews it like code.

```
docs/knowledge/
├── README.md      index: one line per file, saying when to read it
├── orders.md      one file per business area
└── payments.md
```

An entry is short and says where it came from:

```markdown
## Refunded orders still count towards the export limit
- Why: finance reconciles against the original order count
- Source: confirmed by the product owner, 2026-12
- Affects: `src/orders/export.ts`
```

How `/owlox:team` uses it:

1. **Before planning,** Claude reads the index, then only the entries that matter for the task.
2. **In the brief,** the relevant entries are passed on, so Codex knows them too.
3. **After the task passes,** Claude proposes new entries. They are written only if you agree.

Leave out what the code already shows, task progress (that is in `.owlox/<task>/`), secrets and customer data. Fix or delete an entry as soon as it is wrong: agents will believe it.

## How much to hand over

| Level | The project has | Reasonable to delegate |
|---|---|---|
| L0 | Nothing | Small tasks, confirming each step |
| L1 | `AGENTS.md` with the interface | Medium tasks, reading every line |
| L2 | A gate that passes, and tests where you change things | The normal flow: read evidence and high-risk code |
| L3 | Automated regression for key flows, and a knowledge base | Large tasks and parallel work |

**New project:** write the interface and get the gate passing on day one.

**Old project:** let an agent draft `AGENTS.md`, then correct it yourself. Before changing a module, add tests that lock in what it does today.

## Where a lesson goes

| Lesson | Put it in |
|---|---|
| True everywhere | Your global rules; keep them short |
| True for a team or a kind of work | A pack |
| True for one project | That project's docs |
| Can be checked by a machine | A test or a script |

Remove rules that never make a difference.

## Credit

The small-setup approach was inspired by Peter Steinberger's [agent-scripts](https://github.com/steipete/agent-scripts).
