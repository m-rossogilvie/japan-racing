import assert from "node:assert/strict";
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
const routes = ["/", "/races", "/season", "/drivers", "/about", "/ja", "/ja/races", "/ja/season", "/ja/drivers", "/ja/about"];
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
const missing = await get("/races/no-such");
assert.equal(missing.status, 404);

server.close();
console.log("check ok");
