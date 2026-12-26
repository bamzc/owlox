// Packs the npm package and runs it with stand-ins for claude and codex. No network.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const json = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "owlox-npm-")));
test.after(() => fs.rmSync(T, { recursive: true, force: true }));
const [pack] = JSON.parse(execFileSync("npm", ["pack", "--json", "--pack-destination", T, "--cache", path.join(T, "cache")], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
execFileSync("tar", ["xzf", path.join(T, pack.filename), "-C", T]);

fs.mkdirSync(path.join(T, "bin"));
const fake = (name, body) => fs.writeFileSync(path.join(T, "bin", name), `#!/bin/bash\n${body}\n`, { mode: 0o755 });
fake("codex", "exit 0");
fake("claude", `echo "$*" >> "$LOG"
[[ "$*" != "$FAIL" ]] || exit 7
case "$*" in "plugin list") cat "$LOG.have" 2>/dev/null ;; "plugin install "*) echo "$3" >> "$LOG.have" ;; esac
exit 0`);
let n = 0;
function owlox(args, extra = {}) {
  const log = path.join(T, `log${n++}`);
  const r = spawnSync(process.execPath, [path.join(T, "package/bin/owlox.mjs"), ...args], { encoding: "utf8", env: { ...process.env, PATH: `${T}/bin:${process.env.PATH}`, LOG: log, ...extra } });
  return { code: r.status, out: r.stdout + r.stderr, calls: fs.existsSync(log) ? fs.readFileSync(log, "utf8") : "" };
}

test("package holds only the installer", () => {
  assert.deepEqual(pack.files.map((f) => f.path).sort(), ["LICENSE", "README.md", "README.zh-CN.md", "bin/owlox.mjs", "install.sh", "package.json"]);
});
test("npm and plugin versions match", () => assert.equal(json("package.json").version, json(".claude-plugin/plugin.json").version));
test("installs the plugin from GitHub, not from the npm cache", () => {
  const r = owlox([]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.calls, /marketplace add https:\/\/github\.com\/bamzc\/owlox\.git\n/);
  assert.match(r.calls, /plugin install owlox@owlox\n/);
  assert.ok(!r.calls.includes(T), r.calls);
});
test("update refreshes the marketplace, then the plugin", () => {
  const r = owlox(["update"]);
  assert.equal(r.code, 0, r.out);
  assert.equal(r.calls, "plugin marketplace update owlox\nplugin update owlox@owlox\n");
});
test("failures are passed on", () => {
  assert.equal(owlox(["update"], { FAIL: "plugin update owlox@owlox" }).code, 7);
  assert.notEqual(owlox([], { FAIL: "plugin install owlox@owlox" }).code, 0);
});
test("help, version and unknown options change nothing", () => {
  for (const [arg, code] of [["--help", 0], ["--version", 0], ["nope", 2]]) { const r = owlox([arg]); assert.equal(r.code, code, arg); assert.equal(r.calls, ""); }
});
