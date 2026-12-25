#!/usr/bin/env node
// Read-only check of global Claude Code and Codex rules and skills.
// Prints paths and line numbers, never rule text. Opens only rule files and skill folders.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";

const home = os.homedir();
const claude = process.env.CLAUDE_CONFIG_DIR || path.join(home, ".claude");
const codex = process.env.CODEX_HOME || path.join(home, ".codex");
const show = (p) => (p.startsWith(home + path.sep) ? "~" + p.slice(home.length) : p);
const list = (d) => { try { return fs.readdirSync(d).sort(); } catch { return []; } };
const lstat = (p) => { try { return fs.lstatSync(p); } catch { return null; } };
const real = (p) => { try { return fs.realpathSync(p); } catch { return null; } };
const problems = [], notes = [];

// Rule files, following Claude's @imports.
const rules = new Map(); // real path -> { shown, lines }
function addRule(file, from) {
  if (!lstat(file)) { if (from) problems.push(`missing import: ${from} -> ${show(file)}`); return; }
  const target = real(file);
  if (!target) { problems.push(`broken link: ${show(file)}`); return; }
  if (rules.has(target) || !fs.statSync(target).isFile()) return;
  const text = fs.readFileSync(target, "utf8");
  const lines = text.split("\n");
  rules.set(target, { shown: show(file), lines });
  if (lines.length > 200) notes.push(`long rule file: ${show(file)} (${lines.length} lines)`);
  if (!file.endsWith(".md") || path.basename(file).startsWith("AGENTS")) return;
  let fenced = false;
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) { fenced = !fenced; return; }
    if (fenced) return;
    for (const m of line.replace(/`[^`]*`/g, "").matchAll(/(?:^|\s)@((?:~\/|\.{0,2}\/)?[\w./-]+\.md)\b/g)) {
      const p = m[1].startsWith("~/") ? path.join(home, m[1].slice(2)) : path.resolve(path.dirname(target), m[1]);
      addRule(p, `${show(file)}:${i + 1}`);
    }
  });
}
function addRuleDir(dir) {
  for (const n of list(dir)) {
    const p = path.join(dir, n), t = real(p);
    if (!t) problems.push(`broken link: ${show(p)}`);
    else if (fs.statSync(t).isDirectory()) { if (!lstat(p).isSymbolicLink()) addRuleDir(p); }
    else if (n.endsWith(".md")) addRule(p);
  }
}
addRule(path.join(claude, "CLAUDE.md"));
addRuleDir(path.join(claude, "rules"));
addRule(path.join(codex, "AGENTS.md"));
addRule(path.join(codex, "AGENTS.override.md"));

const seen = new Map();
for (const { shown, lines } of rules.values()) lines.forEach((line, i) => {
  const key = line.trim().replace(/^([-*]|\d+\.)\s+/, "");
  if (key.length < 12 || /^[#|`@<]/.test(key)) return;
  if (!seen.has(key)) seen.set(key, []);
  seen.get(key).push(`${shown}:${i + 1}`);
});
for (const at of seen.values()) if (at.length > 1) notes.push(`same rule repeated: ${at.join(", ")}`);

// Skills. Dot folders (such as Codex's own .system) are skipped.
function digest(dir) {
  const h = createHash("sha256");
  (function walk(d, rel) {
    for (const n of list(d)) {
      if (n === ".DS_Store" || n === ".git" || n === "node_modules") continue;
      const p = path.join(d, n), r = `${rel}/${n}`, s = lstat(p);
      if (s?.isDirectory()) walk(p, r);
      else if (s?.isSymbolicLink()) h.update(`${r}\0link\0${fs.readlinkSync(p)}\0`);
      else if (s?.isFile()) h.update(`${r}\0${s.size}\0`).update(fs.readFileSync(p));
    }
  })(dir, "");
  return h.digest("hex");
}
const skills = new Map(); // name -> [{ shown, target }]
const counts = [];
for (const dir of [path.join(claude, "skills"), path.join(codex, "skills"), path.join(home, ".agents", "skills")]) {
  let n = 0;
  for (const name of list(dir)) {
    if (name.startsWith(".")) continue;
    const p = path.join(dir, name), target = real(p);
    if (!target) { problems.push(`broken link: ${show(p)}`); continue; }
    if (!fs.statSync(target).isDirectory()) continue;
    if (!fs.existsSync(path.join(target, "SKILL.md"))) { notes.push(`no SKILL.md: ${show(p)}`); continue; }
    n++;
    if (!skills.has(name)) skills.set(name, []);
    skills.get(name).push({ shown: show(p), target });
  }
  counts.push(`${show(dir)}: ${lstat(dir) ? n : "not found"}`);
}
let shared = 0;
for (const copies of skills.values()) {
  if (copies.length < 2) continue;
  const at = copies.map((c) => c.shown).join(", ");
  const targets = new Set(copies.map((c) => c.target));
  if (targets.size === 1) { shared++; continue; }
  const same = new Set([...targets].map(digest)).size === 1;
  if (same) notes.push(`skill copied, same content: ${at}`);
  else problems.push(`skill copies differ: ${at}`);
}

const print = (title, items) => console.log(`\n${title}\n${items.length ? items.map((i) => `  ${i}`).join("\n") : "  none"}`);
console.log("Read-only check. Nothing was changed.");
print("Rule files", [...rules.values()].map((r) => `${r.shown} (${r.lines.length} lines)`));
print("Skills", [...counts, `shared through links: ${shared}`]);
print("Problems", problems);
print("Worth a look", notes);
