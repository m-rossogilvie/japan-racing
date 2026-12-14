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
    assert.doesNotMatch(page.text, /shinko1 with COR|KATANA1 with COR|Time TBC|1'51\.898/);
  }
}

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
  for (const route of ["/", "/ja", "/races/weekend", "/ja/races/weekend/dashboard", "/about", "/ja/drivers/profile"]) {
    await page.goto(base + route, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const snap = await page.evaluate(() => ({
      inner: window.innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    if (snap.scroll > snap.inner) overflows.push(`${route} @${width} ${snap.scroll}>${snap.inner}`);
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
