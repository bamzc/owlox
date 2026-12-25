#!/usr/bin/env node
// Tidy global Claude Code and Codex rules and skills. See ../SKILL.md for the plan format.
//   tidy.mjs preview <plan.json>          show what would change, and a code for apply
//   tidy.mjs apply <plan.json> <code>     back up, then make exactly the previewed changes
//   tidy.mjs undo [--anyway]              restore the state before the latest apply
//   tidy.mjs sync                         rebuild Codex's AGENTS.md from ~/.owlox/rules
// Exit: 0 done, 1 refused or failed. Prints paths and line numbers, never rule text.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { claude, codex, digest, generatedMark, home, list, lstat, real, ruleKey, show, skillRoots } from "./common.mjs";

const base = path.join(home, ".owlox");
const rulesDir = path.join(base, "rules"), skillsDir = path.join(base, "skills"), backups = path.join(base, "backups");
const claudeFile = path.join(claude, "CLAUDE.md"), codexFile = path.join(codex, "AGENTS.md");
const imports = ["@~/.owlox/rules/shared.md", "@~/.owlox/rules/claude.md"];
const block = `<!-- owlox:start -->
For a medium or large code change, ask the user once, in their language, whether they want to use \`/owlox:team\`; they start it by typing the command. Do not ask for small tasks, do not ask again in the same conversation after a no, and never start delegating on your own.
<!-- owlox:end -->`;
const blockPattern = /\n*<!-- owlox:start -->[\s\S]*?<!-- owlox:end -->\n*/;

class Refused extends Error {}
const refuse = (m) => { throw new Refused(m); };
const sha = (s) => createHash("sha256").update(s).digest("hex");
const read = (p) => (real(p) ? fs.readFileSync(p, "utf8") : "");
const expand = (p) => (p.startsWith("~/") ? path.join(home, p.slice(2)) : path.resolve(p));
// The same entry can be reached through a linked parent folder; use one spelling.
const canonical = (p) => path.join(real(path.dirname(p)) ?? path.dirname(p), path.basename(p));

function state(p) {
  const s = lstat(p);
  if (!s) return "absent";
  if (s.isSymbolicLink()) return `link:${fs.readlinkSync(p)}`;
  if (s.isDirectory()) return `dir:${digest(p)}`;
  return `file:${sha(fs.readFileSync(p))}`;
}
const wanted = (c) => ({ absent: () => "absent", link: () => `link:${c.target}`, dir: () => `dir:${digest(c.from)}`, file: () => `file:${sha(c.text)}` })[c.type]();
const copyDir = (from, to) => fs.cpSync(from, to, { recursive: true, verbatimSymlinks: true, preserveTimestamps: true });

// Build the new entry beside the old one, then swap, so a failure never leaves the old one half deleted.
function put(p, c) {
  const mode = lstat(p)?.isFile() ? fs.statSync(p).mode & 0o777 : 0o644;
  const fresh = `${p}.owlox-new-${process.pid}`, old = `${p}.owlox-old-${process.pid}`;
  fs.mkdirSync(path.dirname(p), { recursive: true });
  let moved = false;
  try {
    if (c.type === "link") fs.symlinkSync(c.target, fresh);
    if (c.type === "dir") copyDir(c.from, fresh);
    if (c.type === "file") { fs.writeFileSync(fresh, c.text ?? fs.readFileSync(c.from), { mode: 0o600 }); fs.chmodSync(fresh, c.mode ?? mode); }
    if (lstat(p)) { fs.renameSync(p, old); moved = true; } // moves a link itself, not what it points to
    if (c.type !== "absent") fs.renameSync(fresh, p);
  } catch (error) {
    if (moved && !lstat(p)) fs.renameSync(old, p);
    if (lstat(fresh)) fs.rmSync(fresh, { recursive: true, force: true });
    throw error;
  }
  if (moved) fs.rmSync(old, { recursive: true, force: true });
}
function save(p, copy) {
  const s = lstat(p);
  if (!s) return { type: "absent" };
  if (s.isSymbolicLink()) return { type: "link", target: fs.readlinkSync(p) };
  fs.mkdirSync(path.dirname(copy), { recursive: true, mode: 0o700 });
  if (s.isDirectory()) { copyDir(p, copy); return { type: "dir", from: copy }; }
  fs.copyFileSync(p, copy);
  return { type: "file", from: copy, mode: s.mode & 0o777 };
}

const generate = (shared, own) => {
  const body = `${shared.trim()}\n\n${own.trim()}`.trim() + "\n";
  return `${generatedMark} from ~/.owlox/rules. Edit there, then run /owlox:tidy sync. ${sha(body).slice(0, 16)} -->\n${body}`;
};
const isIntact = (text) => {
  const i = text.indexOf("\n");
  return text.startsWith(generatedMark) && text.slice(0, i).includes(sha(text.slice(i + 1)).slice(0, 16));
};
function requireOwn(file, other) {
  if (!lstat(file)?.isSymbolicLink()) return;
  if (other && real(file) && real(file) === real(other) && !lstat(other).isSymbolicLink()) return;
  refuse(`${show(file)} is a link, so another setup manages it. Change it there, or take it over with rules.takeOver`);
}

// Turn a plan into changes: [{ path, type, ... }]. Reads only.
function build(planFile) {
  const plan = JSON.parse(fs.readFileSync(planFile, "utf8")), here = path.dirname(path.resolve(planFile));
  const unknown = Object.keys(plan).filter((k) => !["rules", "skills", "brokenLinks", "reminder"].includes(k));
  if (unknown.length) refuse(`unknown plan entries: ${unknown.join(", ")}`);
  const changes = [], notes = [], hasCodex = Boolean(lstat(codex));

  let claudeText = read(claudeFile);
  if (plan.rules) {
    const draft = {};
    for (const k of ["shared", "claude", "codex"]) {
      if (typeof plan.rules[k] !== "string") refuse(`rules.${k} must name a draft file (it may be empty)`);
      draft[k] = fs.readFileSync(path.resolve(here, plan.rules[k]), "utf8");
    }
    if (/(?:^|\s)@[\w~./-]+\.md\b/m.test(draft.shared + "\n" + draft.codex)) refuse("shared and codex drafts cannot use @imports; Codex does not follow them");
    if (/(?:^|\s)@(?!~\/|\/)[\w./-]+\.md\b/m.test(draft.claude)) refuse("the claude draft has a relative @import, which breaks when moved; start it with ~/");
    const links = [claudeFile, ...(hasCodex ? [codexFile] : [])].filter((f) => lstat(f)?.isSymbolicLink());
    if (plan.rules.takeOver === true) for (const f of links) notes.push(`${show(f)} stops being a link to ${show(real(f) ?? fs.readlinkSync(f))}; that file is not deleted, but its own setup may put the link back`);
    else requireOwn(claudeFile, codexFile);
    if (hasCodex) {
      if (plan.rules.takeOver !== true) requireOwn(codexFile, claudeFile);
      if (read(path.join(codex, "AGENTS.override.md")).trim()) refuse(`${show(codex)}/AGENTS.override.md replaces AGENTS.md; merge or remove it first`);
    } else notes.push("Codex has no config folder here, so no AGENTS.md is written");
    const kept = new Set(Object.values(draft).flatMap((t) => t.split("\n").map(ruleKey)));
    const sources = [claudeFile, ...(hasCodex ? [codexFile] : []), ...["shared", "claude", "codex"].map((k) => path.join(rulesDir, `${k}.md`))];
    for (const file of sources) {
      const missing = [];
      read(file).replace(blockPattern, (m) => "\n".repeat(m.split("\n").length - 1)).split("\n").forEach((line, i) => {
        const key = ruleKey(line);
        if (key && !kept.has(key) && !imports.includes(key) && !line.startsWith(generatedMark)) missing.push(i + 1);
      });
      if (missing.length) notes.push(`reworded or dropped: ${show(file)} lines ${missing.join(", ")}`);
    }
    for (const k of ["shared", "claude", "codex"]) changes.push({ path: path.join(rulesDir, `${k}.md`), type: "file", text: draft[k].trim() + "\n" });
    if (hasCodex) changes.push({ path: codexFile, type: "file", text: generate(draft.shared, draft.codex) });
    const old = claudeText.match(blockPattern)?.[0].trim();
    claudeText = imports.join("\n") + "\n" + (old ? `\n${old}\n` : "");
  }
  if (plan.reminder !== undefined) {
    if (typeof plan.reminder !== "boolean") refuse("reminder must be true or false");
    if (!plan.rules) requireOwn(claudeFile);
    const rest = claudeText.replace(blockPattern, "\n").trim();
    claudeText = [rest, plan.reminder ? block : ""].filter(Boolean).join("\n\n");
    if (claudeText) claudeText += "\n";
  }
  if (plan.rules || (plan.reminder !== undefined && (claudeText || lstat(claudeFile)))) changes.push({ path: claudeFile, type: "file", text: claudeText });

  const roots = skillRoots.map((r) => real(r)).filter(Boolean);
  for (const s of plan.skills ?? []) {
    if (!/^[A-Za-z0-9_][\w.-]*$/.test(s.name ?? "")) refuse(`invalid skill name: ${s.name}`);
    const keep = canonical(expand(s.keep ?? "")), dest = canonical(path.join(skillsDir, s.name));
    if (path.basename(keep) !== s.name || (keep !== dest && !roots.includes(path.dirname(keep)))) refuse(`not a global skill: ${s.keep}`);
    if (!lstat(keep)?.isDirectory()) refuse(`${show(keep)} is not a folder of its own; another setup may manage it`);
    if (!lstat(path.join(keep, "SKILL.md"))) refuse(`no SKILL.md in ${show(keep)}`);
    if (lstat(path.join(keep, ".git"))) refuse(`${show(keep)} is a git clone; leave it where it can be updated`);
    if (keep !== dest && lstat(dest)) refuse(`${show(dest)} already exists`);
    (function check(d) {
      for (const n of list(d)) {
        const p = path.join(d, n), st = lstat(p);
        if (st.isDirectory()) check(p);
        else if (st.isSymbolicLink()) {
          const t = fs.readlinkSync(p);
          if (!path.isAbsolute(t) && !path.resolve(d, t).startsWith(keep + path.sep)) refuse(`${show(p)} links outside the skill and would break`);
        }
      }
    })(keep);
    if (keep !== dest) changes.push({ path: dest, type: "dir", from: keep });
    for (const p of new Set(roots.map((r) => path.join(r, s.name)))) {
      const st = lstat(p);
      if (!st || p === dest) continue;
      if (st.isSymbolicLink()) {
        if (real(p) !== real(keep)) refuse(`${show(p)} links somewhere else; another setup may manage it`);
        continue; // still works: the kept folder's old place becomes a link
      }
      if (p !== keep && digest(p) !== digest(keep)) {
        if (s.replaceDifferent !== true) refuse(`${show(p)} differs from ${show(keep)}; ask the user which to keep`);
        notes.push(`different content will be replaced: ${show(p)}`);
      }
      changes.push({ path: p, type: "link", target: path.join(skillsDir, s.name) });
    }
  }
  const linkRoots = [...roots, real(path.join(claude, "rules"))];
  for (const raw of plan.brokenLinks ?? []) {
    const p = canonical(expand(raw));
    if (!linkRoots.includes(path.dirname(p)) || !lstat(p)?.isSymbolicLink() || real(p)) refuse(`not a broken link in a rules or skills folder: ${raw}`);
    changes.push({ path: p, type: "absent" });
  }
  const paths = changes.map((c) => c.path);
  if (new Set(paths).size !== paths.length) refuse("the plan changes the same path twice");
  const todo = changes.filter((c) => state(c.path) !== wanted(c));
  const code = sha(JSON.stringify(todo.map((c) => [c.path, state(c.path), wanted(c)]))).slice(0, 8);
  return { todo, notes, code };
}

function restore(entries) {
  const failed = [];
  for (const e of [...entries].reverse()) {
    try { if (state(e.path) !== e.was) put(e.path, e.before); }
    catch (error) { failed.push(`${show(e.path)}: ${error.message}`); }
  }
  if (failed.length) throw new Error(`could not restore ${failed.join("; ")}`);
}
const manifestOf = (dir) => path.join(dir, "manifest.json");
const store = (dir, m) => fs.writeFileSync(manifestOf(dir), JSON.stringify(m, null, 2), { mode: 0o600 });

function apply(planFile, code) {
  const plan = build(planFile);
  if (!plan.todo.length) { console.log("Nothing to change."); return; }
  if (plan.code !== code) refuse("the plan or the files changed since the preview; preview again");
  fs.mkdirSync(backups, { recursive: true, mode: 0o700 });
  const ignore = path.join(base, ".gitignore");
  if (!lstat(ignore)) fs.writeFileSync(ignore, "backups/\nplan/\n");
  const dir = path.join(backups, `tidy-${new Date().toISOString().replace(/\D/g, "").slice(0, 17)}`);
  fs.mkdirSync(dir, { mode: 0o700 });
  const entries = plan.todo.map((c, i) => ({ path: c.path, was: state(c.path), before: save(c.path, path.join(dir, "before", String(i))) }));
  store(dir, { status: "started", entries });
  try {
    for (const c of plan.todo) put(c.path, c);
    for (const e of entries) e.after = state(e.path);
    store(dir, { status: "applied", entries });
  } catch (error) {
    try { restore(entries); store(dir, { status: "undone", entries }); }
    catch (second) { refuse(`failed: ${error.message}. Restoring also failed: ${second.message}. Originals are in ${show(dir)}`); }
    refuse(`failed, everything was put back: ${error.message}`);
  }
  console.log(`Changed ${entries.length} paths. Backup: ${show(dir)}`);
}

function undo(anyway) {
  const dir = list(backups).filter((n) => n.startsWith("tidy-")).reverse().map((n) => path.join(backups, n))
    .find((d) => lstat(manifestOf(d)) && JSON.parse(read(manifestOf(d))).status !== "undone");
  if (!dir) refuse("nothing to undo");
  const m = JSON.parse(read(manifestOf(dir)));
  const changed = m.entries.filter((e) => state(e.path) !== e.after);
  if (changed.length && !anyway) refuse(`changed since tidying:\n${changed.map((e) => `  ${show(e.path)}`).join("\n")}\nUse --anyway to restore the old versions; the current ones are saved first`);
  const now = fs.mkdtempSync(path.join(dir, "current-"));
  const current = m.entries.map((e, i) => ({ path: e.path, was: state(e.path), before: save(e.path, path.join(now, String(i))) }));
  fs.writeFileSync(path.join(now, "paths.json"), JSON.stringify(current, null, 2), { mode: 0o600 });
  try { restore(m.entries); } catch (error) {
    try { restore(current); } catch (second) { refuse(`failed: ${error.message}. Going back also failed: ${second.message}. Originals are in ${show(dir)}`); }
    refuse(`failed, nothing was undone: ${error.message}`);
  }
  store(dir, { ...m, status: "undone" });
  console.log(`Restored ${m.entries.length} paths. The versions before undo are in ${show(now)}`);
}

function sync() {
  const [shared, own] = ["shared", "codex"].map((k) => path.join(rulesDir, `${k}.md`));
  if (!lstat(shared) || !lstat(own)) refuse("no rules in ~/.owlox/rules; tidy first");
  if (!lstat(codex)) refuse("Codex has no config folder");
  requireOwn(codexFile);
  const now = read(codexFile), next = generate(read(shared), read(own));
  if (now === next) { console.log("Already up to date."); return; }
  if (now && !isIntact(now)) refuse(`${show(codexFile)} was edited by hand; move those edits to ~/.owlox/rules first`);
  put(codexFile, { type: "file", text: next });
  console.log(`Updated ${show(codexFile)}`);
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === "preview" && args.length === 1) {
    const { todo, notes, code } = build(args[0]);
    const verb = (c) => (c.type === "absent" ? "remove link" : c.type === "link" ? "make link  " : lstat(c.path) ? "rewrite    " : "create     ");
    console.log(todo.length ? "Would change:" : "Nothing to change.");
    for (const c of todo) console.log(`  ${verb(c)} ${show(c.path)}${c.type === "link" ? ` -> ${show(c.target)}` : ""}`);
    for (const n of notes) console.log(`Note: ${n}`);
    if (todo.length) console.log(`Code: ${code}`);
  } else if (command === "apply" && args.length === 2) apply(...args);
  else if (command === "undo" && (!args.length || (args.length === 1 && args[0] === "--anyway"))) undo(args.length === 1);
  else if (command === "sync" && !args.length) sync();
  else refuse("usage: tidy.mjs preview <plan.json> | apply <plan.json> <code> | undo [--anyway] | sync");
} catch (error) {
  console.error(`stopped: ${error.message}`);
  process.exitCode = 1;
}
