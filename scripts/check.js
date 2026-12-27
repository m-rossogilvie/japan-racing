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
const routes = ["/", "/races", "/season", "/drivers", "/about", "/schedule", "/ja", "/ja/races", "/ja/season", "/ja/drivers", "/ja/about", "/ja/schedule"];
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
const leaksInternal = /notClassifiedObservation|bestLap'|\[ruling|VITA CLUB/;
for (const route of routes) {
  if (route === "/schedule" || route === "/ja/schedule") continue;
  const page = await get(route);
  assert.equal(leaksInternal.test(page.text), false, `internal note on ${route}`);
}
const schedule = await get("/schedule");
assert.match(schedule.text, /2027 Race Schedule/);
assert.match(schedule.text, /40/);
assert.match(schedule.text, /15/);
assert.match(schedule.text, /MEC120 Endurance Series/);
assert.match(schedule.text, /22–23 May 2027/);
assert.match(schedule.text, /27 Jun 2027/);
assert.match(schedule.text, /data-filter="vgranz"/);
assert.match(schedule.text, /data-view="series"/);
assert.equal(schedule.text.includes("<select"), false);
assert.match(schedule.text, /@vitaclub.west/);
const jaSchedule = await get("/ja/schedule");
assert.match(jaSchedule.text, /2027 レーススケジュール/);
assert.match(jaSchedule.text, /全国 暫定レーススケジュール/);
assert.match(jaSchedule.text, /鈴鹿サーキット/);
assert.match(jaSchedule.text, /富士スピードウェイ/);
assert.match(jaSchedule.text, /十勝スピードウェイ/);
assert.match(jaSchedule.text, /モビリティリゾートもてぎ × スポーツランドSUGO/);
assert.match(jaSchedule.text, /岡山国際サーキット/);
assert.match(jaSchedule.text, /オートポリス/);
assert.match(jaSchedule.text, /筑波シリーズ/);
assert.match(jaSchedule.text, /最終的な日程は、各主催者の公式発表をご確認ください。/);
assert.match(jaSchedule.text, /VITA・v.Granz 各2レース/);
assert.match(jaSchedule.text, /SUGO\/VITAは日曜/);
assert.match(jaSchedule.text, /VOA \(2レース\)/);
assert.match(jaSchedule.text, /VICIC 2H耐久/);
assert.equal((jaSchedule.text.match(/data-event="/g) || []).length, 76);
const jaDict = JSON.parse(fs.readFileSync(new URL("../lib/design/ja.json", import.meta.url), "utf8"));
const jaPages = ["/", "/races", "/season", "/drivers", "/about", "/schedule"].flatMap((path) => {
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
const shown = jaHtml.join("\n");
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
