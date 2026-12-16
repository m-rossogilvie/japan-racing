import assert from "node:assert/strict";
import fs from "node:fs";
import { createServer } from "../server.js";

const server = createServer();
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

async function get(pathname) {
  const response = await fetch(base + pathname);
  const text = await response.text();
  return { status: response.status, text };
}

const leaks = /fairfield|marriott|dormy|mitsui|peninsula|yunomori|yunogo|mashikokan|accommodation|check_in|\bJL51\b|RO_ICV_|ticket #51293|\/home\/|agent-data|gmail|google calendar/i;
const routes = ["/", "/races", "/season", "/drivers", "/media", "/about", "/ja", "/ja/races", "/ja/season", "/ja/drivers", "/ja/media", "/ja/about"];
for (const id of ["2026-mec120-rd1-suzuka", "2026-mec120-rd2-motegi", "2026-mec120-rd3-okayama", "2026-mec120-rd4-fuji"]) {
  routes.push(`/races/${id}/dashboard`, `/ja/races/${id}/dashboard`, `/races/${id}/dashboard?class=vita&group=ama`);
}
for (const route of routes) {
  const page = await get(route);
  assert.equal(page.status, 200, route);
  assert.match(page.text, /site-header/);
  assert.equal(leaks.test(page.text), false, route);
}
const fuji = await get("/races/2026-mec120-rd4-fuji/dashboard");
assert.match(fuji.text, /P12/);
assert.match(fuji.text, /59/);
const vita = await get("/races/2026-mec120-rd4-fuji/dashboard?class=vita&group=ama");
assert.match(vita.text, /mode-ink/);
const data = vita.text.split('class="dash mode-ink"')[1] || "";
assert.equal(data.includes("#fe0043"), false, "red in VITA data");
const motegi = await get("/races/2026-mec120-rd2-motegi/dashboard");
assert.match(motegi.text, /was not classified/);
assert.doesNotMatch(motegi.text, /finished P16/);
const motegiAll = await get("/races/2026-mec120-rd2-motegi/dashboard?group=all");
assert.match(motegiAll.text, /was not classified/);
assert.doesNotMatch(motegiAll.text, /finished P28/);
const leaksInternal = /notClassifiedObservation|bestLap'|\[ruling/;
for (const route of routes) {
  const page = await get(route);
  assert.equal(leaksInternal.test(page.text), false, `internal note on ${route}`);
  if (!route.includes("/media")) assert.equal(/VITA CLUB/.test(page.text), false, `internal note on ${route}`);
}
const jaDict = JSON.parse(fs.readFileSync(new URL("../lib/design/ja.json", import.meta.url), "utf8"));
const jaPages = ["/", "/races", "/season", "/drivers", "/media", "/about"].flatMap((path) => {
  const pages = [path === "/" ? "/ja" : `/ja${path}`];
  return pages;
});
for (const id of ["2026-mec120-rd1-suzuka", "2026-mec120-rd2-motegi", "2026-mec120-rd3-okayama", "2026-mec120-rd4-fuji"]) {
  for (const q of ["", "?class=vita&group=ama", "?group=all", "?class=vita&group=all", "?group=pro", "?class=vita&group=pro"]) {
    jaPages.push(`/ja/races/${id}/dashboard${q}`);
  }
}
const jaHtml = [];
for (const route of jaPages) {
  const page = await get(route);
  assert.equal(page.status, 200, route);
  jaHtml.push(page.text.replace(/alt="[^"]*"/g, ""));
}
let shown = jaHtml.join("\n");
for (const value of Object.values(jaDict).filter((value) => typeof value === "string" && value.length > 12).sort((a, b) => b.length - a.length)) {
  shown = shown.split(value).join(" ");
}
const untranslated = [];
for (const [en, ja] of Object.entries(jaDict)) {
  if (!en || en === ja || en.includes("{") || en.length < 12) continue;
  const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`).test(shown)) untranslated.push(en);
}
assert.deepEqual(untranslated, [], `English still on /ja/:\n${untranslated.slice(0, 12).join("\n")}`);
const car214 = await get("/races/2026-mec120-rd4-fuji/dashboard?car=214");
assert.equal(car214.status, 200);
assert.match(car214.text, /class="chip-focus">#214/);
assert.match(car214.text, /mode-ink/);
assert.equal((car214.text.split('class="dash mode-ink')[1] || "").includes("#fe0043"), false);
const reset = await get("/races/2026-mec120-rd4-fuji/dashboard?class=vgranz&car=214");
assert.match(reset.text, /id="car-opt-213" aria-selected="true"/);
assert.match(car214.text, /class="combo-btn"/);
assert.equal(car214.text.includes("<select"), false);
assert.match(reset.text, /finished P12/);
const otherGroup = await get("/races/2026-mec120-rd4-fuji/dashboard?class=vgranz&group=ama&car=31");
assert.match(otherGroup.text, /This car ran in v\.Granz Pro-Ama/);
assert.match(otherGroup.text, /finished P12/);
const jaCar = await get("/ja/races/2026-mec120-rd2-motegi/dashboard?car=213");
assert.match(jaCar.text, /注目車両/);
assert.match(jaCar.text, /NC（非完走）/);
const missing = await get("/races/no-such");
assert.equal(missing.status, 404);

server.close();
console.log("check ok");
