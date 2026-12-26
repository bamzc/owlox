# Contributing

中文 issue 和 PR 都欢迎。

**The most useful thing you can send is a [field report](https://github.com/bamzc/owlox/issues/new?template=field-report.yml):** what you ran and where it got in the way.

- **Packs:** add a folder under `packs/` from [the template](packs/template/PACK.md). Write lessons from real work, without company names, internal addresses or customer data.
- **Workflow changes:** describe the real task that went wrong. Prefer a script over another rule, and removing a rule over adding one.
- **Before a pull request:** run the tests listed in the README, and update both the English and Chinese docs when user-facing text changes.

## Releasing

Users get plugin changes only when the version goes up. Set the same new version in `package.json` and `.claude-plugin/plugin.json`, push, wait for the tests, then run `npm publish`.

What owlox stays: small, no background process, starts only when asked, never commits on its own.
