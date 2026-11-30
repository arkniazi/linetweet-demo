#!/usr/bin/env node
// Design check loop: typecheck, lint, unit tests, build, screenshots, DOM bans, text rules, Impeccable detector.
// Usage: node scripts/check.mjs [--skip-build] [--only <name>[,<name>...]] [--routes-file <file>] [--no-queue]
// Pass every screen to one run: tsc, eslint and the browser then start once, not once per screen.
// Runs queue machine-wide. Don't wrap a queued run in `timeout`: the wait would count against it.
// --no-queue skips the machine-wide queue and exits 3 if this folder is already being checked (for the Stop hook).
// Writes .loop/report.md, .loop/report.json and .loop/shots/*.png. Exit 0 = all green, 1 = failures.
import { execFile, spawn, spawnSync } from "node:child_process"
import { promisify } from "node:util"
const execFileP = promisify(execFile)
import { createServer } from "node:http"
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { extname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"
import { FORBID_ALWAYS, PLURALS } from "./labels.mjs"

const ROOT = resolve(fileURLToPath(import.meta.url), "../..")
const LOOP = join(ROOT, ".loop")
const SHOTS = join(LOOP, "shots")
const OUT = join(ROOT, "dist")
const args = process.argv.slice(2)
const skipBuild = args.includes("--skip-build")
const noQueue = args.includes("--no-queue")
const { routes, viewports, themes = ["light"] } = JSON.parse(readFileSync(join(ROOT, "scripts/routes.json"), "utf8"))

// Screen selection. Bad input exits 2 here, so a typo can never check nothing and report PASS.
function usage(msg) { console.error(`check.mjs: ${msg}`); process.exit(2) }
function selectedNames() {
  const names = []
  let given = false
  for (let i = 0; i < args.length; i++) {
    if (args[i] !== "--only" && args[i] !== "--routes-file") continue
    given = true
    const flag = args[i], v = args[++i]
    if (!v || v.startsWith("--")) usage(`${flag} needs a value`)
    let text = v
    if (flag === "--routes-file") { try { text = readFileSync(v, "utf8") } catch (e) { usage(`cannot read ${v}: ${e.message}`) } }
    names.push(...text.split(/[\s,]+/).filter(Boolean))
  }
  if (!given) return null
  if (!names.length) usage("no screen names given")
  const known = new Set(routes.map((r) => r.name))
  const unknown = [...new Set(names)].filter((n) => !known.has(n))
  if (unknown.length) usage(`unknown screen(s): ${unknown.join(", ")}`)
  return new Set(names)
}
const only = selectedNames()

// Machine-wide queue. A helper holds a kernel lock until its stdin closes, so the lock is released however this process dies.
async function acquireMachineLock() {
  const file = process.env.CHECK_QUEUE_LOCK || join(tmpdir(), `design-check-${process.getuid()}.lock`)
  const holder = spawn("flock", [file, "sh", "-c", "echo locked; exec cat >/dev/null"], { stdio: ["pipe", "pipe", "inherit"] })
  const note = setTimeout(() => console.error("Waiting for another design check to finish..."), 1000)
  await new Promise((res, rej) => {
    holder.stdout.once("data", res)
    holder.once("error", rej)
    holder.once("exit", (code) => rej(new Error(`flock exited ${code}`)))
  }).catch((e) => { console.error(`check.mjs: cannot take the machine-wide lock: ${e.message}`); process.exit(2) })
  clearTimeout(note)
}
if (!noQueue) await acquireMachineLock()

// One run per folder: the build writes dist/, so a second run would corrupt the first.
const LOCK = join(LOOP, "check.lock")
mkdirSync(LOOP, { recursive: true })
for (;;) {
  try { writeFileSync(LOCK, String(process.pid), { flag: "wx" }); break } catch (e) { if (e.code !== "EEXIST") throw e }
  let pid = 0, alive = false
  try { pid = Number(readFileSync(LOCK, "utf8")) } catch { /* lock just released */ }
  try { if (pid > 0) { process.kill(pid, 0); alive = true } } catch (e) { alive = e.code === "EPERM" }
  if (!alive) { rmSync(LOCK, { force: true }); continue }
  if (noQueue) { console.log(`Another check is running (pid ${pid}); skipping.`); process.exit(3) }
  await new Promise((r) => setTimeout(r, 1000))
}
process.on("exit", () => { try { if (readFileSync(LOCK, "utf8") === String(process.pid)) rmSync(LOCK) } catch { /* already gone */ } })

// The detector ships with the Impeccable skill. IMPECCABLE_BIN wins; otherwise look in every Claude config folder.
function findDetector() {
  if (process.env.IMPECCABLE_BIN) return process.env.IMPECCABLE_BIN
  const home = homedir()
  const dirs = [ROOT, home].flatMap((base) => readdirSync(base).filter((d) => d.startsWith(".claude")).map((d) => join(base, d)))
  return dirs.map((d) => join(d, "skills/impeccable/scripts/impeccable")).find((f) => existsSync(f))
}
const IMPECCABLE = findDetector()

const shots = []
const failures = [] // { area, where, msg }
const warnings = []
const fail = (area, where, msg) => failures.push({ area, where, msg })
const warn = (area, where, msg) => warnings.push({ area, where, msg })

function run(label, cmd, argv) {
  const r = spawnSync(cmd, argv, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  const out = `${r.stdout || ""}${r.stderr || ""}`
  return { ok: r.status === 0, out, label }
}

// 1. Typecheck and lint
const tsc = run("tsc", "npx", ["tsc", "-b"])
if (!tsc.ok) fail("typecheck", "tsc", tsc.out.split("\n").filter(Boolean).slice(0, 15).join("\n"))
const lint = run("lint", "npx", ["eslint", ".", "--max-warnings=0"])
if (!lint.ok) fail("lint", "eslint", lint.out.split("\n").filter(Boolean).slice(0, 20).join("\n"))

const tests = run("test", "npx", ["vitest", "run"])
if (!tests.ok) fail("test", "vitest", tests.out.split("\n").filter(Boolean).slice(-30).join("\n"))
if (!IMPECCABLE || !existsSync(IMPECCABLE)) fail("impeccable", "setup", "detector not found: install the Impeccable skill or set IMPECCABLE_BIN")

// 2. Build
if (!skipBuild) {
  rmSync(OUT, { recursive: true, force: true })
  const b = run("build", "npx", ["vite", "build"])
  if (!b.ok) {
    fail("build", "vite build", b.out.split("\n").filter(Boolean).slice(-25).join("\n"))
    finish()
  }
}

// 3. Serve dist/, with the same SPA fallback as vercel.json
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".txt": "text/plain", ".ico": "image/x-icon" }
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname)
  let f = join(OUT, p)
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html")
  if (!existsSync(f) && !extname(p)) f = join(OUT, "index.html")
  if (!f.startsWith(OUT + "/") || !existsSync(f)) { res.writeHead(404); res.end("not found"); return }
  res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" })
  res.end(readFileSync(f))
})
await new Promise((r) => server.listen(0, "127.0.0.1", r))
const BASE = `http://127.0.0.1:${server.address().port}`

// 4. Render, screenshot, DOM checks
if (!only) rmSync(SHOTS, { recursive: true, force: true })
mkdirSync(SHOTS, { recursive: true })
const browser = await chromium.launch()

// The detector loads the URL itself and ignores a route's clicks and theme, so one scan per URL and viewport is enough.
const scans = new Map()
function detect(path, vp) {
  const key = `${vp.width}x${vp.height} ${path}`
  if (!scans.has(key)) scans.set(key, runDetector(path, vp).then((r) => { if (!r.list) scans.delete(key); return r })) // a crashed scan is retried by the next screen
  return scans.get(key)
}
async function runDetector(path, vp) {
  let stdout, stderr, code = 0
  try {
    ;({ stdout, stderr } = await execFileP("sh", [IMPECCABLE, "detect", "--json", "--viewport", `${vp.width}x${vp.height}`, BASE + path], { maxBuffer: 32 * 1024 * 1024, timeout: 180000 }))
  } catch (e) { stdout = e.stdout || ""; stderr = e.stderr || ""; code = e.code }
  let list = null
  try { const j = JSON.parse(stdout); if (Array.isArray(j)) list = j } catch { /* reported as "no JSON" by the caller */ }
  return { list, stdout, stderr, code }
}

async function checkRoute(route) {
  for (const theme of themes) for (const vp of viewports.filter((v) => !route.viewports || route.viewports.includes(v.name))) {
    const where = `${route.name} @${vp.width} ${theme}`
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, colorScheme: theme })
    const errors = []
    page.on("pageerror", (e) => errors.push(String(e)))
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()) })
    const resp = await page.goto(BASE + route.path, { waitUntil: "networkidle" })
    if (!resp || resp.status() !== 200) { fail("route", where, `HTTP ${resp && resp.status()}`); await page.close(); continue }
    await page.evaluate(() => document.fonts.ready)
    // The mock API has simulated latency, so a route names what must be on screen before it is judged.
    if (route.waitFor) { try { await page.waitForSelector(route.waitFor, { timeout: 8000 }) } catch { fail("wait", where, `${route.waitFor} never appeared`) } }
    const lang = await page.evaluate(() => document.documentElement.lang)
    if (lang !== (route.lang || "en")) fail("lang", where, `html lang is "${lang}", expected "${route.lang || "en"}"`)
    for (const sel of route.click || []) {
      try { await page.click(sel, { timeout: 5000 }); await page.waitForTimeout(350) } catch (e) { fail("click", where, `${sel}: ${String(e).split("\n")[0]}`) }
    }
    // Clicking may scroll the page; the sticky top bar would then sit over content and trip the overlap rule.
    if (route.click) { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(100) }
    // Selectors that must be fully on screen without scrolling, for example a dialog's save button on a phone.
    for (const sel of route.inView || []) {
      const box = await page.locator(sel).first().boundingBox().catch(() => null)
      if (!box || box.y < 0 || box.x < 0 || box.y + box.height > vp.height || box.x + box.width > vp.width) fail("in-view", where, `${sel} ${box ? `at y ${Math.round(box.y)} to ${Math.round(box.y + box.height)} in a ${vp.height}px viewport` : "not found"}`)
    }
    const isDark = await page.evaluate(() => document.documentElement.classList.contains("dark"))
    if (isDark !== (theme === "dark")) fail("theme", where, `page did not switch to ${theme}`)
    const file = join(SHOTS, `${route.name}-${vp.name}-${theme}.png`)
    await page.screenshot({ path: file, fullPage: true })
    await page.screenshot({ path: file.replace(/\.png$/, "-fold.png") }) // what is visible without scrolling
    shots.push(file)
    for (const e of errors) fail("console", where, e.slice(0, 300))

    const dom = await page.evaluate(() => {
      const out = []
      const add = (rule, el, msg) => {
        const id = el ? (el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.dataset?.slot ? `[${el.dataset.slot}]` : "") + " \"" + (el.innerText || "").trim().slice(0, 40).replace(/\s+/g, " ") + "\"") : ""
        out.push({ rule, el: id, msg })
      }
      const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.slice(0, 4).map(Number) : [0, 0, 0, 1] }
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
      const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if ((c[3] ?? 1) > 0.5) return c } return [255, 255, 255, 1] }
      const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05 }
      const floating = (el) => !!el.closest('[role=dialog],[role=menu],[role=listbox],[role=tooltip],[data-slot$="-content"],[data-sonner-toast],[data-slot=sheet-content]')
      const all = [...document.body.querySelectorAll("*")].filter(visible)

      // fonts
      if (![...document.fonts].some((f) => /source sans 3/i.test(f.family) && f.status === "loaded")) add("font-not-loaded", null, "Source Sans 3 did not load")
      if (document.querySelectorAll("h1").length !== 1) add("h1-count", null, `${document.querySelectorAll("h1").length} h1 elements`)

      for (const el of all) {
        const s = getComputedStyle(el)
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
        const r = el.getBoundingClientRect()
        // banned fonts
        if (hasText) {
          const first = s.fontFamily.split(",")[0].replace(/["']/g, "").trim()
          if (/^(Inter|Geist|Roboto|Arial|Segoe UI|Helvetica)( Variable)?$/i.test(first)) add("banned-font", el, first)
          const fs = parseFloat(s.fontSize)
          if (fs < 14) add("text-too-small", el, `${fs}px`)
          if (s.textTransform === "uppercase" && el.tagName !== "KBD") add("uppercase-label", el, "text-transform uppercase")
          const ls = parseFloat(s.letterSpacing)
          if (!isNaN(ls) && ls / fs > 0.02 && el.tagName !== "KBD") add("letter-spaced-label", el, `letter-spacing ${s.letterSpacing}`)
          // contrast
          const fg = parse(s.color); const bg = bgOf(el)
          const L1 = lum(fg), L2 = lum(bg)
          const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
          const large = fs >= 24 || (fs >= 18.66 && Number(s.fontWeight) >= 600)
          const disabled = el.closest("[disabled],[aria-disabled=true],[data-disabled]")
          if (!disabled && (fg[3] ?? 1) > 0.1 && ratio < (large ? 3 : 4.5)) add("contrast", el, `${ratio.toFixed(2)}:1 (${s.color} on rgb(${bg.slice(0, 3).join(",")}))`)
          // emoji / glyph icons
          if (/\p{Extended_Pictographic}/u.test([...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(""))) add("emoji-icon", el, "emoji or pictographic glyph in text")
        }
        // gradients, glass, blur
        if (/gradient\(/.test(s.backgroundImage)) add("gradient", el, s.backgroundImage.slice(0, 60))
        if (s.backdropFilter && s.backdropFilter !== "none") add("glass-blur", el, `backdrop-filter ${s.backdropFilter}`)
        if (/blur\(/.test(s.filter)) add("blur", el, s.filter)
        // shadows on static surfaces (rings with 0 blur are allowed)
        if (s.boxShadow && s.boxShadow !== "none" && !floating(el)) {
          const blurred = s.boxShadow.split(/,(?![^()]*\))/).some((part) => { const n = part.replace(/rgba?\([^)]*\)|oklch\([^)]*\)/g, "").match(/-?[\d.]+px/g) || []; return n.length >= 3 && parseFloat(n[2]) > 0 && !/inset/.test(part) })
          if (blurred) add("static-shadow", el, s.boxShadow.slice(0, 70))
        }
        // side stripe: one thick side, others thin or none
        const bw = ["Top", "Right", "Bottom", "Left"].map((k) => parseFloat(s[`border${k}Width`]))
        const maxW = Math.max(...bw), minW = Math.min(...bw)
        if (maxW >= 2 && minW < maxW && (bw[1] === maxW || bw[3] === maxW) && r.height > 14) add("side-stripe", el, `border widths ${bw.join("/")}`)
        if (/inset\s+-?[2-9]\d*px\s+0/.test(s.boxShadow) || /\b-?[2-9]px 0px 0px 0px[^,]*inset/.test(s.boxShadow)) add("side-stripe", el, "inset shadow stripe")
        // pills: large radius on non-avatar, non-count elements
        const rad = parseFloat(s.borderTopLeftRadius)
        const isAvatar = el.closest('[data-slot^="avatar"]') || el.dataset.round === "ok"
        if (rad > 12 && r.height >= 16 && !isAvatar && !(rad >= r.height / 2 && r.width <= r.height * 1.2)) add("pill-shape", el, `radius ${rad}px on ${Math.round(r.width)}x${Math.round(r.height)}`)
        // nested bordered boxes (cards in cards)
        const boxed = (e) => { const t = getComputedStyle(e); return ["Top", "Right", "Bottom", "Left"].every((k) => parseFloat(t[`border${k}Width`]) >= 1) && parseFloat(t.borderTopLeftRadius) > 0 }
        if (boxed(el) && r.height >= 48 && r.width >= 160 && !/^(INPUT|TEXTAREA|SELECT|BUTTON|TABLE)$/.test(el.tagName) && !el.closest("[data-slot=input-group],[role=dialog],[role=menu],[data-slot$=-content]") && el.dataset.card !== "ok") {
          for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
            const pr = p.getBoundingClientRect()
            if (boxed(p) && pr.height >= 48 && !p.closest("[role=dialog],[data-slot$=-content]")) { add("nested-card", el, "bordered box inside a bordered box"); break }
          }
        }
        // clipped text without ellipsis
        if (hasText && r.width > 2 && (s.overflow === "hidden" || s.overflowX === "hidden") && el.scrollWidth > el.clientWidth + 1 && s.textOverflow !== "ellipsis") add("text-clipped", el, `scrollWidth ${el.scrollWidth} > ${el.clientWidth}`)
        // hidden sideways scrolling inside the page (tables cut off); opt out with data-scroll="ok"
        if (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1 && !el.closest('[data-scroll="ok"]') && el.tagName !== "TEXTAREA") add("internal-hscroll", el, `content ${el.scrollWidth}px in a ${el.clientWidth}px box scrolls sideways`)
      }
      // touch targets on phones: the control or its label is at least 44px high (links inside a sentence are exempt)
      if (window.innerWidth <= 480) for (const el of all.filter((e) => e.matches("button,a,select,textarea,input:not([type=hidden]),[role=button],[role=radio],[role=switch],[role=tab]"))) {
        if (el.matches("input") && el.getBoundingClientRect().width <= 2) continue // visually hidden native input behind a styled control
        if (el.matches("a") && el.closest("p")) continue
        const target = el.closest("label") || el
        const h = target.getBoundingClientRect().height
        if (h < 43.5) add("touch-target", el, `${Math.round(h)}px high`)
      }
      // overlapping controls and text (leaf elements only)
      const leaves = all.filter((el) => (el.matches("button,a,input,kbd,[role=button]") || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) && el.getBoundingClientRect().width > 2)
      const boxes = leaves.map((el) => [el, [...el.getClientRects()].filter((q) => q.width > 1 && q.height > 1)])
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const [a, la] = boxes[i], [b, lb] = boxes[j]
        if (a.contains(b) || b.contains(a) || floating(a) || floating(b)) continue
        const hit = la.some((ra) => lb.some((rb) => Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left) > 3 && Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top) > 3))
        if (hit) add("overlap", a, `overlaps ${b.tagName.toLowerCase()} "${(b.innerText || b.getAttribute("aria-label") || "").trim().slice(0, 30)}"`)
      }
      if (document.documentElement.scrollWidth > window.innerWidth + 1) add("horizontal-scroll", null, `page is ${document.documentElement.scrollWidth}px wide`)
      return { findings: out, text: document.body.innerText }
    })

    const seen = new Set()
    for (const f of dom.findings) {
      const key = f.rule + f.el
      if (seen.has(key)) continue
      seen.add(key)
      ;(f.rule === "text-clipped" ? warn : fail)(f.rule, where, `${f.el} ${f.msg}`.trim())
    }
    for (const bad of FORBID_ALWAYS) if (dom.text.includes(bad)) fail("forbidden-text", where, JSON.stringify(bad))
    for (const m of dom.text.matchAll(PLURALS)) fail("plural", where, `"${m[0]}"`)
    for (const text of route.text || []) if (!dom.text.includes(text)) fail("missing-text", where, `"${text}"`)
    for (const text of route.absent || []) if (dom.text.includes(text)) fail("unexpected-text", where, `"${text}" should be hidden`)
    await page.close()
  }

  // 5. Impeccable detector on the rendered page (async: our static server lives in this process)
  if (IMPECCABLE && existsSync(IMPECCABLE)) {
    for (const vp of viewports.filter((v) => !route.viewports || route.viewports.includes(v.name))) {
      const { list, stdout, stderr, code } = await detect(route.path, vp)
      if (!list) { fail("impeccable", `${route.name} @${vp.width}`, `detector gave no JSON (exit ${code}): ${(stderr || stdout).slice(0, 200)}`); continue }
      for (const f of list) {
        if ((route.allow || []).some((a) => a.rule === f.antipattern && a.reason)) continue // documented exception, see routes.json
        const msg = `${f.antipattern}: ${f.name}. ${(f.snippet || "").split(".").filter((c) => !c.includes(":") && !c.includes("[")).slice(0, 4).join(".")} ${f.description ? "| " + f.description.slice(0, 120) : ""}`
        ;(f.severity === "info" || f.severity === "advisory" ? warn : fail)("impeccable", `${route.name} @${vp.width}`, msg)
      }
    }
  }
}

// Routes run in parallel; each opens its own pages and detector processes.
const queue = routes.filter((r) => !only || only.has(r.name))
const CONC = Number(process.env.CHECK_CONCURRENCY || 4)
await Promise.all(Array.from({ length: CONC }, async () => { while (queue.length) await checkRoute(queue.shift()) }))

await browser.close()
server.close()
finish()

function finish() {
  mkdirSync(LOOP, { recursive: true })
  for (const l of [failures, warnings]) l.sort((x, y) => (x.area + x.where).localeCompare(y.area + y.where))
  const cap = only ? Infinity : 25 // a batch must not hide findings that single-screen runs would print
  const group = (list) => {
    const m = {}
    for (const f of list) (m[f.area] ||= []).push(`- [${f.where}] ${f.msg}`)
    return Object.entries(m).map(([k, v]) => `### ${k} (${v.length})\n${v.slice(0, cap).join("\n")}${v.length > cap ? `\n- ... ${v.length - cap} more` : ""}`).join("\n\n")
  }
  const status = failures.length ? `FAIL: ${failures.length} failure(s), ${warnings.length} warning(s)` : `PASS: 0 failures, ${warnings.length} warning(s)`
  const md = `# Design check report\n\n${new Date().toISOString()}\n\n**${status}**\n\nScreenshots: ${shots.map((s) => s.replace(ROOT + "/", "")).join(", ") || "none"}\n\n## Failures\n\n${group(failures) || "none"}\n\n## Warnings\n\n${group(warnings) || "none"}\n`
  writeFileSync(join(LOOP, "report.md"), md)
  writeFileSync(join(LOOP, "report.json"), JSON.stringify({ status, failures, warnings, shots }, null, 2))
  console.log(md)
  process.exit(failures.length ? 1 : 0)
}
