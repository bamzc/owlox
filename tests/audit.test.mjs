import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../skills/tidy/scripts/audit.mjs", import.meta.url));
function setup(t, files, links = {}) {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "owlox-")));
  t.after(() => fs.rmSync(home, { recursive: true }));
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(home, f)), { recursive: true });
    fs.writeFileSync(path.join(home, f), text);
  }
  for (const [f, to] of Object.entries(links)) {
    fs.mkdirSync(path.dirname(path.join(home, f)), { recursive: true });
    fs.symlinkSync(to, path.join(home, f));
  }
  return home;
}
function run(home, extra = {}) {
  const env = { ...process.env, HOME: home, ...extra };
  if (!extra.CLAUDE_CONFIG_DIR) delete env.CLAUDE_CONFIG_DIR;
  delete env.CODEX_HOME;
  return execFileSync(process.execPath, [script], { env, encoding: "utf8" });
}
const state = (d) => fs.readdirSync(d, { recursive: true }).sort().map((f) => {
  const s = fs.lstatSync(path.join(d, f));
  return [f, s.mode, s.size, s.mtimeMs];
});

test("empty home", (t) => {
  assert.match(run(setup(t, {})), /Problems\n  none\n\nWorth a look\n  none/);
});
test("repeated rules are reported by line, without their text", (t) => {
  const out = run(setup(t, { ".claude/CLAUDE.md": "# A\n- never commit without asking\n", ".codex/AGENTS.md": "never commit without asking\n" }));
  assert.match(out, /same rule repeated: ~\/\.claude\/CLAUDE\.md:2, ~\/\.codex\/AGENTS\.md:1/);
  assert.doesNotMatch(out, /never commit/);
});
test("imports are followed, missing ones reported, code ignored", (t) => {
  const out = run(setup(t, { ".claude/CLAUDE.md": "@~/x/shared.md\n@gone.md\n`@inline.md`\n```\n@fenced.md\n```\n", "x/shared.md": "hi\n@../.claude/CLAUDE.md\n" }));
  assert.match(out, /~\/x\/shared\.md \(/);
  assert.match(out, /missing import: ~\/\.claude\/CLAUDE\.md:2 -> ~\/\.claude\/gone\.md/);
  assert.doesNotMatch(out, /inline|fenced/);
});
test("skills: linked, copied, different, broken, incomplete", (t) => {
  const out = run(setup(t, {
    "src/linked/SKILL.md": "x",
    ".claude/skills/copied/SKILL.md": "x", ".codex/skills/copied/SKILL.md": "x",
    ".claude/skills/differs/SKILL.md": "x", ".agents/skills/differs/SKILL.md": "y",
    ".claude/skills/empty/notes.md": "x", ".codex/skills/.system/a/SKILL.md": "x",
  }, { ".claude/skills/linked": "../../src/linked", ".codex/skills/linked": "../../src/linked", ".claude/skills/broken": "nowhere" }));
  assert.match(out, /shared through links: 1/);
  assert.match(out, /same content: .*copied/);
  assert.match(out, /copies differ: .*differs/);
  assert.match(out, /broken link: ~\/\.claude\/skills\/broken/);
  assert.match(out, /no SKILL\.md: ~\/\.claude\/skills\/empty/);
  assert.doesNotMatch(out, /\.system/);
});
test("respects CLAUDE_CONFIG_DIR", (t) => {
  const home = setup(t, { "alt/CLAUDE.md": "a\n", ".claude/CLAUDE.md": "b\n" });
  const out = run(home, { CLAUDE_CONFIG_DIR: path.join(home, "alt") });
  assert.match(out, /~\/alt\/CLAUDE\.md/);
  assert.doesNotMatch(out, /~\/\.claude\/CLAUDE/);
});
test("changes nothing", (t) => {
  const home = setup(t, { ".claude/CLAUDE.md": "a\n", ".claude/skills/a/SKILL.md": "x", ".codex/auth.json": "secret-value" });
  const before = state(home);
  assert.doesNotMatch(run(home), /secret-value|auth\.json/);
  assert.deepEqual(state(home), before);
});
