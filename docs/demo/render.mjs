#!/usr/bin/env node
// Render demo.html to a video. Needs Chrome, ffmpeg and Node 22+.
// Add --en for the English version.
//   node render.mjs <out.mp4>            the whole video
//   node render.mjs <out-dir> 1.5 20 …   single frames as PNG, to check the layout
// Set CHROME to the browser's path if it is not in the usual macOS place.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const EN = process.argv.includes("--en"), [out, ...times] = process.argv.slice(2).filter((a) => a !== "--en");
if (!out) { console.error("usage: render.mjs <out.mp4> | <out-dir> <seconds>..."); process.exit(2); }
const FPS = 30, PAGES = 4;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "owlox-demo-"));
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${tmp}/profile`, "--hide-scrollbars", "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
try {
  const base = await new Promise((ok, no) => {
    let s = ""; chrome.on("error", no); chrome.on("exit", () => no(new Error("Chrome stopped")));
    chrome.stderr.on("data", (d) => { s += d; const m = s.match(/ws:\/\/([^/]+)\//); if (m) ok(`http://${m[1]}`); });
  });
  const url = pathToFileURL(path.join(import.meta.dirname, "demo.html")) + (EN ? "#render&lang=en" : "#render");
  async function open() {
    const target = await (await fetch(`${base}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map(); let id = 0;
    await new Promise((ok) => (ws.onopen = ok));
    ws.onmessage = (e) => { const m = JSON.parse(e.data), w = waiting.get(m.id); if (!w) return; waiting.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); };
    const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
    await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    for (let i = 0; !(await run("Boolean(window.seek) && document.readyState === 'complete'")); i++) { if (i > 200) throw new Error("demo.html did not load; open it in a browser to see why"); await new Promise((r) => setTimeout(r, 50)); }
    await run("document.fonts.ready.then(() => 1)");
    const shot = async (t, file, format) => { await run(`seek(${t})`); fs.writeFileSync(file, Buffer.from((await send("Page.captureScreenshot", { format, ...(format === "jpeg" && { quality: 95 }) })).data, "base64")); };
    return { run, shot };
  }
  if (times.length) {
    fs.mkdirSync(out, { recursive: true });
    const page = await open();
    for (const t of times) await page.shot(Number(t), path.join(out, `${t}.png`), "png");
  } else {
    const pages = await Promise.all(Array.from({ length: PAGES }, open));
    const total = Math.round((await pages[0].run("DURATION")) * FPS);
    let next = 0;
    await Promise.all(pages.map(async (p) => { while (next < total) { const i = next++; await p.shot(i / FPS, path.join(tmp, `${String(i).padStart(5, "0")}.jpg`), "jpeg"); } }));
    const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(tmp, "%05d.jpg"), "-c:v", "libx264", "-crf", "20", "-preset", "slow", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", out], { stdio: "inherit" });
    if (r.status !== 0) throw new Error("ffmpeg failed");
    console.log(`${total} frames -> ${out}`);
  }
} finally {
  const gone = new Promise((r) => chrome.once("exit", r));
  if (chrome.exitCode === null && chrome.kill()) await gone;
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(0); // open connections to Chrome can keep Node waiting
