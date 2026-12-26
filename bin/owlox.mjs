#!/usr/bin/env node
// Entry point for `npx owlox`. The npm package holds only the installer;
// Claude Code gets the plugin itself from GitHub.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const usage = `usage:
  npx owlox             install owlox, the Codex CLI and the Codex plugin
  npx owlox --with-pi   also install Pi, the optional helper
  npx owlox update      update the owlox plugin`;
function run(command, args) {
  const r = spawnSync(command, args, { stdio: "inherit" });
  if (r.error) { console.error(`error: cannot run ${command}: ${r.error.message}`); process.exit(1); }
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const args = process.argv.slice(2), is = (...names) => args.length === 1 && names.includes(args[0]);
if (is("--help", "-h")) console.log(usage);
else if (is("--version", "-v")) console.log(JSON.parse(fs.readFileSync(new URL("package.json", root), "utf8")).version);
else if (args.length && !is("--with-pi", "update")) { console.error(usage); process.exit(2); }
else if (process.platform === "win32") { console.error("error: owlox needs macOS or Linux; on Windows, try it inside WSL"); process.exit(1); }
else if (is("update")) {
  run("claude", ["plugin", "marketplace", "update", "owlox"]);
  run("claude", ["plugin", "update", "owlox@owlox"]);
} else run("bash", [fileURLToPath(new URL("install.sh", root)), ...args]);
