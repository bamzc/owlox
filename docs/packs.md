# Packs

[中文](packs.zh-CN.md)

A pack adds your team's or field's experience to owlox without changing owlox. It is a folder with one `PACK.md`: when it applies, rules, high-risk areas, checks and lessons.

```
~/.owlox/packs/
├── web-frontend/PACK.md
└── my-company/PACK.md
```

Start from the template or the sample:

```bash
mkdir -p ~/.owlox/packs
cp -R ~/owlox/packs/template ~/.owlox/packs/my-team
```

`/owlox:team` reads the packs, uses the ones that match the task and tells you which. The relevant parts go into the brief, so Codex follows them too.

- **Packs can name skills** for a kind of task, both public ones and your company's own. The skill itself stays where it is installed. See the [example company pack](../examples/dot-owlox/packs/acme/PACK.md).
- **Packs add, they do not loosen.** A pack cannot skip plan approval, the scope check or a required review, or allow commits and pushes.
- **Longer material** can sit next to `PACK.md`; link to it and it is read when needed.
- **Company packs belong in a private repository**, cloned into `~/.owlox/packs/`. Leave out passwords and keys.
- **Only install packs you trust.** They are instructions your agents will follow, so read them first.

To share a general pack, open a pull request that adds a folder under `packs/`. Leave out company names, internal addresses and customer data.
