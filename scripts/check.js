import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { createServer } from "../server.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const css = fs.readFileSync(path.join(root, "public/css/site.css"), "utf8");
const allowed = new Set(["#030000", "#3d3c3c", "#f9f7f7", "#fe0043"]);
const hexes = css.match(/#[0-9a-fA-F]{3,8}/g) || [];
for (const hex of hexes) assert.ok(allowed.has(hex.toLowerCase()), `unexpected colour ${hex}`);
assert.equal(/rgb\(|hsl\(|oklch\(/i.test(css), false);
assert.match(css, /repeat\(var\(--cols\)/);
assert.match(css, /position: sticky/);
assert.match(css, /Figtree-Light\.woff2/);
assert.match(css, /Figtree-Medium\.woff2/);
assert.match(css, /Figtree-Bold\.woff2/);
assert.match(css, /Figtree-Regular\.woff2/);
assert.match(css, /NotoSansJP-400\.woff2/);
assert.match(css, /NotoSansJP-500\.woff2/);
assert.match(css, /NotoSansJP-700\.woff2/);
assert.equal(/Noto Serif|NotoSansJP-300/.test(css), false);
assert.equal(/font-weight:\s*(100|200|600|800|900)/.test(css), false);
assert.equal(/Hiragino|Yu Gothic|system-ui|ui-sans|ui-monospace|monospace|Arial|Inter|Roboto|Georgia/.test(css), false);
for (const file of ["Figtree-Light.woff2", "Figtree-Regular.woff2", "Figtree-Medium.woff2", "Figtree-Bold.woff2", "NotoSansJP-400.woff2", "NotoSansJP-500.woff2", "NotoSansJP-700.woff2"]) {
  assert.equal(fs.existsSync(path.join(root, "public/fonts", file)), true, file);
}
assert.equal(fs.existsSync(path.join(root, "public/fonts/NotoSansJP-300.woff2")), false);
assert.equal(fs.existsSync(path.join(root, "public/fonts/NotoSerifJP-700.woff2")), false);

const leaks = /fairfield|marriott|dormy|mitsui|peninsula|yunomori|yunogo|mashikokan|accommodation|check_in|\bJL51\b|RO_ICV_|ticket #51293|\/home\/|agent-data|gmail|google calendar/i;

const server = createServer();
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

async function get(pathname) {
  const response = await fetch(base + pathname);
  const text = await response.text();
  return { status: response.status, text };
}

const routes = ["/", "/races", "/races/weekend", "/races/weekend/dashboard", "/drivers/profile", "/about"];
for (const route of routes) {
  for (const prefix of ["", "/ja"]) {
    const path = prefix && route === "/" ? "/ja" : `${prefix}${route}`;
    const page = await get(path);
    assert.equal(page.status, 200, path);
    assert.match(page.text, /新興/);
    assert.match(page.text, /data-slot=/);
    assert.match(page.text, /class="grid"/);
    assert.equal(leaks.test(page.text), false, path);
  }
}
for (const quiet of ["/races/weekend", "/drivers/profile", "/about"]) {
  const page = await get(quiet);
  assert.doesNotMatch(page.text, /KATANA1 with COR|1'51\.898/);
}
const home = await get("/");
assert.match(home.text, /four MEC120 rounds/);
for (const id of ["2026-mec120-rd1-suzuka", "2026-mec120-rd2-motegi", "2026-mec120-rd3-okayama", "2026-mec120-rd4-fuji"]) {
  assert.match(home.text, new RegExp(`/races/${id}/dashboard`));
  const dash = await get(`/races/${id}/dashboard`);
  const jaDash = await get(`/ja/races/${id}/dashboard`);
  assert.equal(dash.status, 200, id);
  assert.equal(jaDash.status, 200, id);
  assert.match(dash.text, /class="chart /);
  assert.match(dash.text, /data-dash-root/);
  assert.match(dash.text, /Derived|derived/);
  assert.match(jaDash.text, /算出値/);
  assert.equal(leaks.test(dash.text), false, id);
  assert.equal(leaks.test(jaDash.text), false, id);
}
const suz = await get("/races/2026-mec120-rd1-suzuka/dashboard");
assert.match(suz.text, /KATANA1 with COR/);
assert.match(suz.text, /class="lap-replay"/);
assert.match(suz.text, /Pit durations are not published/);
const mot = await get("/races/2026-mec120-rd2-motegi/dashboard");
assert.match(mot.text, /not classified/i);
assert.match(mot.text, /class="lap-replay"/);
const fuji = await get("/races/2026-mec120-rd4-fuji/dashboard");
assert.match(fuji.text, /shinko1 with COR/);
assert.match(fuji.text, /class="bump"/);
assert.match(fuji.text, /no lap chart/i);
assert.match(fuji.text, /59 laps/);
assert.doesNotMatch(fuji.text, /finished P12 in v\.Granz Ama-Ama, 2 laps/);
assert.match(fuji.text, /class="stat is-key"/);
assert.match(fuji.text, /class="footnote"/);

const ja = await get("/ja");
assert.match(ja.text, /<html lang="ja">/);
assert.match(ja.text, /日本 2026/);
const missing = await get("/races/2026-mec120-rd4-fuji");
assert.equal(missing.status, 404);
assert.match(missing.text, /Not on this sheet/);

const { webkit } = playwright;
const browser = await webkit.launch();
const overflows = [];
for (const width of [1440, 390]) {
  const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 } });
  const page = await context.newPage();
  const routesAtWidth = ["/", "/ja", "/races", "/ja/races", "/about"];
  for (const id of ["2026-mec120-rd1-suzuka", "2026-mec120-rd2-motegi", "2026-mec120-rd3-okayama", "2026-mec120-rd4-fuji"]) {
    routesAtWidth.push(`/races/${id}/dashboard`, `/ja/races/${id}/dashboard`);
  }
  for (const route of routesAtWidth) {
    await page.goto(base + route, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const snap = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const h1Size = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
      let max = 0;
      for (const el of document.querySelectorAll("body *")) {
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (size > max) max = size;
      }
      const nav = [...document.querySelectorAll(".nav a")];
      const navTops = nav.map((el) => Math.round(el.getBoundingClientRect().top));
      return {
        inner: window.innerWidth,
        scroll: document.documentElement.scrollWidth,
        h1Size,
        max,
        navWrapped: new Set(navTops).size > 1,
      };
    });
    if (snap.scroll > snap.inner) overflows.push(`${route} @${width} ${snap.scroll}>${snap.inner}`);
    if (snap.max > 40.5) overflows.push(`${route} @${width} text ${snap.max}px`);
    if (width === 1440 && snap.navWrapped) overflows.push(`${route} @${width} nav wrapped`);
    const selector = width === 390 ? ".menu summary" : ".nav a";
    const target = await page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().height);
    if (target < 44) overflows.push(`${route} @${width} tap target ${target}`);
  }
  await context.close();
}
await browser.close();
assert.deepEqual(overflows, [], overflows.join("\n"));
server.close();
console.log("check ok");
