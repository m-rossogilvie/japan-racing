import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { phrase } from "./phrase.js";
import { esc } from "./text.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(root, "data/race-dashboards/fuji-mec120-2026-12-12/data.json");

export const DASHBOARD_RACE_ID = "2026-mec120-rd4-fuji";

const OURS = 213;
const GROUPS = [
  ["ama", "v.Granz Ama-Ama"],
  ["pro", "v.Granz Pro-Ama"],
  ["all", "v.Granz"],
];
const CHARTS = ["a", "b", "c", "d", "e", "f", "g"];
const XS = [92, 230, 368];
const Y0 = 62;
const ROW = 22;
const VW = 460;
const OFF_CHART = 125;

let cached;

export function loadDashboard() {
  const mtime = fs.statSync(FILE).mtimeMs;
  if (!cached || cached.mtime !== mtime) cached = { mtime, data: JSON.parse(fs.readFileSync(FILE, "utf8")) };
  return cached.data;
}

export function lapSeconds(value) {
  const match = String(value || "").match(/^(\d+)'(\d+(?:\.\d+)?)$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function driverName(name, ja) {
  const text = String(name || "");
  const match = text.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (!match) return text;
  return ja ? match[1].trim() : match[2].trim();
}

function yOf(place) {
  return Y0 + (place - 1) * ROW;
}

function bumpPoint(p0, p1, u) {
  return [
    p0[0] + (p1[0] - p0[0]) * (1.5 * u - 1.5 * u * u + u * u * u),
    p0[1] + (p1[1] - p0[1]) * (3 * u * u - 2 * u * u * u),
  ];
}

function trailPoints(a, b, c) {
  const pts = [];
  for (let i = 0; i <= 13; i += 1) pts.push(bumpPoint(a, b, i / 13));
  for (let i = 1; i <= 13; i += 1) pts.push(bumpPoint(b, c, i / 13));
  return pts.map((p) => p.map((n) => Math.round(n * 10) / 10).join(",")).join(" ");
}

function classesFor(id) {
  if (id === "pro") return ["v.Granz Pro-Ama"];
  if (id === "all") return ["v.Granz Pro-Ama", "v.Granz Ama-Ama"];
  return ["v.Granz Ama-Ama"];
}

function buildGroup(data, id) {
  const classes = classesFor(id);
  const results = data.results.filter((row) => classes.includes(row.cls));
  const quali = data.qualifyingVGranz.filter((row) => classes.includes(row.cls)).sort((a, b) => a.pos - b.pos);
  const qualiNos = quali.map((row) => row.no);
  const gridNos = qualiNos.filter((no) => no !== OURS);
  if (qualiNos.includes(OURS)) gridNos.push(OURS);
  const classified = results.filter((row) => row.classified);
  const nc = results.filter((row) => !row.classified);
  const finish = id === "all"
    ? [
      ...classified.sort((a, b) => b.laps - a.laps || a.totalSec - b.totalSec),
      ...nc.sort((a, b) => b.laps - a.laps || a.totalSec - b.totalSec),
    ]
    : [
      ...classified.sort((a, b) => a.pos - b.pos),
      ...nc.sort((a, b) => b.laps - a.laps || a.totalSec - b.totalSec),
    ];
  const qPlace = new Map(qualiNos.map((no, index) => [no, index + 1]));
  const gPlace = new Map(gridNos.map((no, index) => [no, index + 1]));
  const fPlace = new Map(finish.map((row, index) => [row.no, index + 1]));
  const qualiByNo = new Map(quali.map((row) => [row.no, row]));
  const cars = finish.map((row) => {
    const drivers = (row.drivers || []).map(([name, laps, best]) => ({
      name,
      laps: laps == null ? null : laps,
      best: best || null,
      bestSec: lapSeconds(best),
    }));
    const known = drivers.map((driver) => driver.bestSec).filter((sec) => sec != null);
    const sheet = qualiByNo.get(row.no);
    const q = qPlace.get(row.no);
    const g = gPlace.get(row.no);
    const f = fPlace.get(row.no);
    return {
      no: row.no,
      team: row.team,
      cls: row.cls,
      classified: row.classified,
      laps: row.laps,
      total: row.total,
      totalSec: row.totalSec,
      gap: row.gap,
      kmh: row.kmh,
      note: row.note || "",
      drivers,
      best: known.length ? drivers.find((driver) => driver.bestSec === Math.min(...known)).best : null,
      bestSec: known.length ? Math.min(...known) : null,
      qualiTime: sheet?.best || "",
      q, g, f,
      gain: row.classified ? g - f : null,
    };
  });
  if (cars.some((car) => car.q == null || car.g == null || car.f == null)) {
    throw new Error(`v.Granz group ${id} is missing a qualifying or grid place`);
  }
  return { id, cars };
}

export function dashboardModel(data = loadDashboard()) {
  return {
    event: data.event,
    groups: Object.fromEntries(GROUPS.map(([id]) => [id, buildGroup(data, id)])),
    qualiNotes: data.qualiNotes || [],
    fastestLaps: data.fastestLaps || [],
    flags: data.blackWhiteFlags || [],
    practice: data.practice213,
    sources: data.sources || {},
    gridNote: data.grid?.note || "",
    minPitRule: data.event?.minPitRule || "",
  };
}

function pick(params, key, allowed, fallback) {
  const value = String(params?.get?.(key) || "");
  return allowed.includes(value) ? value : fallback;
}

function placeCode(n, ja) {
  return ja ? `${n}位` : `P${n}`;
}

function gapPhrase(gap, ja) {
  const laps = String(gap || "").match(/^(\d+) laps?$/);
  if (laps && ja) return `${laps[1]}周遅れ`;
  return gap || "";
}

function gainText(n) {
  if (n > 0) return `▲ ${n}`;
  if (n < 0) return `▼ ${Math.abs(n)}`;
  return "0";
}

function secs(n) {
  return (Math.round(Number(n) * 1000) / 1000).toFixed(3);
}

function weather(L, value) {
  if (value === "Cloudy") return L.t("dash_weather_cloudy");
  if (value === "Dry") return L.t("dash_weather_dry");
  return value || "";
}

function fact(label, value) {
  return `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`;
}

function buttons(name, options, current, label) {
  const items = options.map(([value, text]) => {
    const pressed = value === current ? "true" : "false";
    return `<button type="button" data-value="${esc(value)}" aria-pressed="${pressed}">${esc(text)}</button>`;
  }).join("");
  return `<div class="dash-seg" role="group" aria-label="${esc(label)}" data-dash="${esc(name)}">${items}</div>`;
}

function renderBump(group, L) {
  const cars = group.cars;
  const height = Y0 + cars.length * ROW + ROW;
  const ja = L.ja;
  const ours = cars.some((car) => car.no === OURS);
  const headers = [
    [XS[0], L.t("dash_col_quali")],
    [XS[1], L.t("dash_col_grid")],
    [XS[2], L.t("dash_col_finish")],
  ];
  const ordered = [...cars.filter((car) => car.no !== OURS), ...cars.filter((car) => car.no === OURS)];
  const rows = ordered.map((car) => {
    const a = [XS[0], yOf(car.q)];
    const b = [XS[1], yOf(car.g)];
    const c = [XS[2], yOf(car.f)];
    const points = trailPoints(a, b, c);
    const oursClass = car.no === OURS ? " is-ours" : "";
    const finish = car.classified ? `#${car.no} ${placeCode(car.f, ja)}` : `#${car.no} NC`;
    const finishLabel = car.classified ? finish : `#${car.no} ${L.t("dash_nc_long")}`;
    return `<g class="car${oursClass}" data-no="${car.no}" data-q="${car.q}" data-g="${car.g}" data-f="${car.f}">
      <rect class="hit" x="0" y="${yOf(car.q) - 11}" width="92" height="22"></rect>
      <rect class="hit" x="368" y="${yOf(car.f) - 11}" width="92" height="22"></rect>
      <polyline class="trail" points="${points}"></polyline>
      <circle class="dot" cx="${c[0]}" cy="${c[1]}" r="${car.no === OURS ? 3 : 2.2}"></circle>
      <g class="flag" transform="translate(${c[0] - 18} ${c[1] - 22})">
        <rect width="36" height="16"></rect>
        <text x="18" y="12">${car.no}</text>
      </g>
      <text class="tag left" data-no="${car.no}" x="78" y="${yOf(car.q) + 4}" text-anchor="end">${esc(`${placeCode(car.q, ja)} #${car.no}`)}</text>
      <text class="tag fin right" data-no="${car.no}" x="382" y="${yOf(car.f) + 4}">${esc(finish)}<title>${esc(finishLabel)}</title></text>
    </g>`;
  }).join("");
  const oursCar = cars.find((car) => car.no === OURS);
  const placeLabel = group.id === "all" ? L.t("dash_place") : L.t("dash_class_place");
  const readout = oursCar
    ? `#${OURS} ${placeLabel} ${placeCode(oursCar.f, ja)}`
    : "";
  return `<svg class="bump" viewBox="0 0 ${VW} ${height}" role="group" aria-label="${esc(L.t("dash_view_a"))}" data-place-label="${esc(placeLabel)}" data-has-ours="${ours ? "1" : "0"}" data-s0="${esc(L.t("dash_quali"))}" data-s1="${esc(L.t("dash_grid"))}" data-s2="${esc(L.t("dash_finish"))}">
    <text class="stage-name" x="8" y="22">${esc(L.t("dash_finish"))}</text>
    <text class="place-read" x="${VW - 8}" y="22" text-anchor="end">${esc(readout)}</text>
    ${headers.map(([x, label], index) => `<line class="guide${index === 2 ? " is-now" : ""}" data-col="${index}" x1="${x}" y1="40" x2="${x}" y2="${height - 8}"></line><text class="col" x="${x}" y="42" text-anchor="middle">${esc(label)}</text>`).join("")}
    ${oursCar ? `<text class="back-note" data-no="${OURS}" x="242" y="${yOf(oursCar.g) - 6}" opacity="0">${esc(L.t("dash_back"))}</text>` : ""}
    ${rows}
  </svg>`;
}

function renderTower(group, L) {
  const rows = [...group.cars].sort((a, b) => a.f - b.f).map((car) => {
    const pos = car.classified ? String(car.f) : "NC";
    const gain = car.gain == null ? "" : gainText(car.gain);
    return `<li class="tower-row${car.no === OURS ? " is-ours" : ""}" data-no="${car.no}" data-q="${car.q}" data-g="${car.g}" data-f="${car.f}" data-nc="${car.classified ? "0" : "1"}">
      <span class="pos">${esc(pos)}</span>
      <span class="no">#${car.no}</span>
      <span class="team">${esc(car.team)}</span>
      <span class="meta"><span class="laps">${esc(String(car.laps))}</span><span class="qtime">${esc(car.qualiTime)}</span><span class="gain" title="${esc(L.t("dash_derived"))}">${esc(gain)}</span></span>
    </li>`;
  }).join("");
  const stages = buttons("stage", [["q", L.t("dash_quali")], ["g", L.t("dash_grid")], ["f", L.t("dash_finish")]], "f", L.t("dash_stage"));
  return `${stages}<ol class="tower" data-stage="finish">${rows}</ol><p class="dash-note">${esc(L.t("dash_tower_caption"))}</p>`;
}

function renderStar(group, L) {
  const cars = [...group.cars].sort((a, b) => a.q - b.q);
  const n = cars.length;
  const cx = 230;
  const cy = 230;
  const rim = 188;
  const inner = 36;
  const radius = (place) => (n <= 1 ? rim : rim - ((place - 1) / (n - 1)) * (rim - inner));
  const spokes = cars.map((car, index) => {
    const ang = -Math.PI / 2 + (index / n) * Math.PI * 2;
    const qx = cx + Math.cos(ang) * radius(car.q);
    const qy = cy + Math.sin(ang) * radius(car.q);
    const fx = cx + Math.cos(ang) * radius(car.f);
    const fy = cy + Math.sin(ang) * radius(car.f);
    const ex = cx + Math.cos(ang) * rim;
    const ey = cy + Math.sin(ang) * rim;
    const ix = cx + Math.cos(ang) * inner;
    const iy = cy + Math.sin(ang) * inner;
    const finish = car.classified ? placeCode(car.f, L.ja) : L.t("dash_nc_long");
    const gain = car.gain == null ? "" : ` · ${gainText(car.gain)} ${L.t("dash_derived")}`;
    const detail = `#${car.no} ${car.team} · ${L.t("dash_quali")} ${placeCode(car.q, L.ja)} · ${L.t("dash_grid")} ${placeCode(car.g, L.ja)} · ${L.t("dash_finish")} ${finish}${gain}`;
    const gx = cx + Math.cos(ang) * radius(car.g);
    const gy = cy + Math.sin(ang) * radius(car.g);
    return `<g class="spoke${car.no === OURS ? " is-ours" : ""}" data-no="${car.no}" data-detail="${esc(detail)}" tabindex="0" role="button" aria-label="${esc(detail)}">
      <line class="hit" x1="${ix.toFixed(1)}" y1="${iy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"></line>
      <line class="ray" x1="${ix.toFixed(1)}" y1="${iy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"></line>
      <circle class="hollow" cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="4"></circle>
      <circle class="solid" data-qx="${qx.toFixed(1)}" data-qy="${qy.toFixed(1)}" data-gx="${gx.toFixed(1)}" data-gy="${gy.toFixed(1)}" data-fx="${fx.toFixed(1)}" data-fy="${fy.toFixed(1)}" cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="${car.no === OURS ? 5 : 3.5}"></circle>
    </g>`;
  }).join("");
  const stages = buttons("stage", [["q", L.t("dash_quali")], ["g", L.t("dash_grid")], ["f", L.t("dash_finish")]], "f", L.t("dash_stage"));
  return `<svg class="star" viewBox="0 0 460 460" role="group" aria-label="${esc(L.t("dash_view_c"))}">${spokes}</svg>${stages}<p class="star-detail">${esc(L.t("dash_follow"))}</p><p class="dash-note">${esc(L.t("dash_star_caption"))}</p>`;
}

function renderMovers(group, L) {
  const movers = group.cars.filter((car) => car.gain != null);
  const max = Math.max(1, ...movers.map((car) => Math.abs(car.gain)));
  const rows = [...movers].sort((a, b) => Math.abs(b.gain) - Math.abs(a.gain) || b.gain - a.gain).map((car) => {
    const width = (Math.abs(car.gain) / max) * 100;
    const gainWidth = car.gain > 0 ? width : 0;
    const lossWidth = car.gain < 0 ? width : 0;
    return `<li class="mover${car.no === OURS ? " is-ours" : ""}">
      <span class="no">#${car.no}</span>
      <span class="axis" aria-hidden="true"><span class="loss-side"><span class="loss" style="width:${lossWidth.toFixed(2)}%"></span></span><span class="gain-side"><span class="gain" style="width:${gainWidth.toFixed(2)}%"></span></span></span>
      <span class="delta">${esc(gainText(car.gain))}</span>
    </li>`;
  }).join("");
  const nc = group.cars.filter((car) => !car.classified).map((car) => {
    const laps = L.ja ? `${car.laps}周` : `${car.laps} laps`;
    return `<li>#${car.no} · ${esc(L.t("dash_nc_long"))} · ${esc(laps)}</li>`;
  }).join("");
  return `<ol class="movers">${rows}</ol>${nc ? `<ul class="nc-list">${nc}</ul>` : ""}<p class="dash-note">${esc(L.t("dash_move_caption"))}</p>`;
}

function renderLaps(group, L) {
  const max = Math.max(...group.cars.map((car) => car.laps));
  const rows = [...group.cars].sort((a, b) => a.f - b.f).map((car) => {
    const segs = car.drivers.filter((driver) => driver.laps).map((driver, index) => {
      const width = (driver.laps / max) * 100;
      return `<span class="bit bit-${index % 3}" style="width:${width.toFixed(2)}%"></span>`;
    }).join("");
    const detail = car.drivers.map((driver) => {
      const who = driverName(driver.name, L.ja);
      const laps = driver.laps == null ? L.t("dash_no_time") : (L.ja ? `${driver.laps}周` : `${driver.laps}`);
      const best = driver.best || L.t("dash_no_time");
      return `${who} · ${laps} · ${best}`;
    }).join(" / ");
    return `<li>
      <button type="button" class="lap-row${car.no === OURS ? " is-ours" : ""}" aria-expanded="false">
        <span class="no">#${car.no}</span>
        <span class="bits">${segs}</span>
        <span class="laps">${car.laps}</span>
      </button>
      <p class="lap-detail" hidden>${esc(detail)}</p>
    </li>`;
  }).join("");
  return `<ol class="lap-list">${rows}</ol><p class="dash-note">${esc(L.t("dash_stint_caption"))}</p>`;
}

function renderBest(group, L) {
  const timed = group.cars.filter((car) => car.bestSec != null);
  const fastest = Math.min(...timed.map((car) => car.bestSec));
  const maxGap = Math.max(0.001, ...timed.map((car) => car.bestSec - fastest));
  const rows = [...timed].sort((a, b) => a.bestSec - b.bestSec).map((car) => {
    const gap = car.bestSec - fastest;
    const width = (gap / maxGap) * 100;
    return `<li class="best-row${car.no === OURS ? " is-ours" : ""}">
      <span class="no">#${car.no}</span>
      <span class="time">${esc(car.best)}</span>
      <span class="track"><span class="fill" style="width:${width.toFixed(2)}%"></span></span>
      <span class="delta">+${secs(gap)}</span>
    </li>`;
  }).join("");
  return `<ol class="best-list">${rows}</ol><p class="dash-note">${esc(L.t("dash_gap_caption"))}</p>`;
}

function renderScatter(group, L) {
  const dots = [];
  let off = 0;
  let missing = 0;
  for (const car of group.cars) {
    for (const driver of car.drivers) {
      if (driver.laps == null || driver.bestSec == null) {
        missing += 1;
        continue;
      }
      if (driver.bestSec > OFF_CHART) {
        off += 1;
        continue;
      }
      dots.push({ car, driver });
    }
  }
  const maxLaps = Math.max(1, ...dots.map((dot) => dot.driver.laps));
  const minSec = Math.min(...dots.map((dot) => dot.driver.bestSec));
  const x0 = 48;
  const y0 = 28;
  const x1 = 444;
  const y1 = 300;
  const xOf = (laps) => x0 + (laps / maxLaps) * (x1 - x0);
  const yOfSec = (sec) => y0 + ((sec - minSec) / (OFF_CHART - minSec)) * (y1 - y0);
  const marks = dots.map(({ car, driver }) => {
    const cx = xOf(driver.laps);
    const cy = yOfSec(driver.bestSec);
    const who = driverName(driver.name, L.ja);
    const label = car.no === OURS ? `<text class="dot-label" x="${(cx + 7).toFixed(1)}" y="${(cy - 6).toFixed(1)}">${esc(who)}</text>` : "";
    return `<g class="sdot${car.no === OURS ? " is-ours" : ""}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${car.no === OURS ? 5 : 3.5}"></circle>${label}<title>#${car.no} ${esc(who)} · ${driver.laps} · ${esc(driver.best)}</title></g>`;
  }).join("");
  const axis = `<line class="axis" x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}"></line><line class="axis" x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}"></line>
    <text class="axis-label" x="${x1}" y="324" text-anchor="end">${esc(L.t("dash_laps"))}</text>
    <text class="axis-label" x="8" y="24">${esc(L.t("dash_best"))}</text>`;
  const extra = [
    off ? L.t("dash_offchart", off) : "",
    missing ? L.t("dash_missing_best", missing) : "",
  ].filter(Boolean).join(" ");
  return `<svg class="scatter" viewBox="0 0 460 340" role="img" aria-label="${esc(L.t("dash_view_g"))}">${axis}${marks}</svg><p class="dash-note">${esc(L.t("dash_scatter_caption"))}${extra ? ` ${esc(extra)}` : ""}</p>`;
}

function renderPanel(group, chart, L) {
  if (chart === "a") return `${renderBump(group, L)}<p class="dash-note">${esc(L.t("dash_caption"))}</p><p class="dash-note">${esc(L.t("dash_legend_nc"))}</p>`;
  if (chart === "b") return renderTower(group, L);
  if (chart === "c") return renderStar(group, L);
  if (chart === "d") return renderMovers(group, L);
  if (chart === "e") return renderLaps(group, L);
  if (chart === "f") return renderBest(group, L);
  return renderScatter(group, L);
}

function sourceList(sources, L) {
  const items = [
    ["raceOfficial", "dash_src_race"],
    ["raceProvisional", "dash_src_prov"],
    ["qualiVGranzOfficial", "dash_src_quali"],
    ["grid", "dash_src_grid"],
    ["practice", "dash_src_practice"],
    ["resultsIndex", "dash_src_index"],
    ["folder", "dash_src_folder"],
  ];
  return items.filter(([key]) => sources[key]).map(([key, label]) => `<li><a href="${esc(sources[key])}">${esc(L.t(label))}</a></li>`).join("");
}

export function renderDashboard(L, params) {
  const model = dashboardModel();
  const groupId = pick(params, "group", GROUPS.map(([id]) => id), "ama");
  const chart = pick(params, "chart", CHARTS, "a");
  const ama = model.groups.ama.cars.find((car) => car.no === OURS);
  const ahead = model.groups.ama.cars.find((car) => car.f === ama.f - 1);
  const behind = model.groups.ama.cars.find((car) => car.f === ama.f + 1);
  const margin = behind ? secs(behind.totalSec - ama.totalSec) : "";
  const gapToAhead = ahead ? secs(ama.totalSec - ahead.totalSec) : "";
  const ja = L.ja;
  const names = ama.drivers.map((driver) => `${driverName(driver.name, ja)} ${driver.best || ""}`.trim()).join(" · ");
  const headline = ja
    ? `213号車 shinko1 with COR は、v.Granz アマアマの${ama.f}位、${gapPhrase(ama.gap, true)}。`
    : `Car 213, shinko1 with COR, finished P${ama.f} in v.Granz Ama-Ama, ${ama.gap}.`;
  const story = ja
    ? `予選はクラス${ama.q}位、${model.groups.ama.cars.find((car) => car.no === OURS).qualiTime}。タイヤ2本の交換のあと、審査委員会がクラスグリッドの最後尾へのスタートを認めた。クラスグリッドは${ama.g}位（${L.t("dash_derived")}）。そこから${ama.gain}つ順位を上げた（${L.t("dash_derived")}）。`
    : `Qualifying was class P${ama.q}, ${ama.qualiTime}. The stewards sent the car to the back of the class grid after a two-tyre change, so the class grid is P${ama.g} (${L.t("dash_derived").toLowerCase()}). It gained ${ama.gain} places from there (${L.t("dash_derived").toLowerCase()}).`;
  const practice = model.practice;
  const practiceLine = ja
    ? `${practice.session}。総合${practice.pos}位、クラス${practice.classPos}位、ベスト ${practice.best}（${practice.by}、${practice.lap}周）。Rossのタイムは表にない。`
    : `${practice.session}. P${practice.pos} overall, class P${practice.classPos}, best ${practice.best} by ${practice.by}, lap ${practice.lap}. Ross's time is not on the sheet.`;
  const event = model.event;
  const when = ja
    ? `富士スピードウェイ · ${event.lengthM.toLocaleString("ja-JP")} m · ${event.start} · ${event.raceDuration} · ${weather(L, event.weather)} · ${weather(L, event.track)}`
    : `Fuji Speedway · ${event.lengthM.toLocaleString("en-AU")} m · ${event.start} · ${event.raceDuration} · ${weather(L, event.weather)} · ${weather(L, event.track)}`;
  const chartOptions = CHARTS.map((id) => [id, L.t(`dash_view_${id}`)]);
  const select = chartOptions.map(([id, text]) => `<option value="${id}"${id === chart ? " selected" : ""}>${esc(text)}</option>`).join("");
  const panels = GROUPS.map(([id]) => CHARTS.map((view) => {
    const hidden = id === groupId && view === chart ? "" : " hidden";
    return `<div class="dash-panel" data-panel data-group="${id}" data-chart="${view}"${hidden}>${renderPanel(model.groups[id], view, L)}</div>`;
  }).join("")).join("");
  const notes = [...model.groups.ama.cars, ...model.groups.pro.cars].filter((car) => car.note).map((car) => `<li>#${car.no} · ${esc(car.note)}</li>`).join("");
  const flags = model.flags.map(([no, time, reason]) => `<li>#${no} · ${esc(time)} JST · ${esc(reason)}</li>`).join("");
  const fast = model.fastestLaps.map((row) => `<li>${esc(row.cls)} · #${row.no} · ${esc(row.time)} · ${esc(row.lap)} · ${row.kmh} ${esc(L.t("dash_kmh"))}</li>`).join("");
  const qualiNotes = model.qualiNotes.map((note) => `<li>${esc(note)}</li>`).join("");
  const body = `<article class="dash">
    <div class="wrap">
      <p class="crumb"><a href="${esc(L.href("/"))}">${esc(L.t("season"))}</a> · <a href="${esc(L.href(`/races/${DASHBOARD_RACE_ID}`))}">${esc(L.t("dash_h1"))}</a></p>
      <header class="race-head">
        <p class="kicker">${esc(L.t("dash_kicker"))}</p>
        <h1>${phrase(L.t("dash_h1"))}</h1>
        <p class="deck">${esc(headline)}</p>
        <p class="when-lg">${esc(when)}</p>
      </header>
      <dl class="facts">
        ${fact(L.t("dash_class_place"), esc(placeCode(ama.f, ja)))}
        ${fact(L.t("dash_laps"), esc(String(ama.laps)))}
        ${fact(L.t("dash_best"), esc(names))}
        ${fact(L.t("dash_grid_place"), `${esc(placeCode(ama.g, ja))} <span class="derived">${esc(L.t("dash_derived"))}</span>`)}
        ${fact(L.t("dash_gained"), `${esc(gainText(ama.gain))} <span class="derived">${esc(L.t("dash_derived"))}</span>`)}
        ${fact(L.t("dash_margin"), esc(ja ? `#${behind.no}の${margin}秒前（算出値）。前の#${ahead.no}まで${gapToAhead}秒（算出値）。` : `${margin} s ahead of #${behind.no} (derived). ${gapToAhead} s behind #${ahead.no} (derived).`))}
      </dl>
      <p class="prose">${esc(story)}</p>
      <p class="prose">${esc(practiceLine)}</p>
      <p class="prose">${esc(model.minPitRule)}</p>
      <div class="dash-controls" data-group="${groupId}" data-chart="${chart}">
        <div class="dash-field">
          <p class="kicker">${esc(L.t("dash_group"))}</p>
          ${buttons("group", GROUPS.map(([id]) => [id, L.t(`dash_${id}`)]), groupId, L.t("dash_group"))}
        </div>
        <div class="dash-field dash-chart-field">
          <p class="kicker">${esc(L.t("dash_chart"))}</p>
          <div class="dash-chart-seg">${buttons("chart", chartOptions, chart, L.t("dash_chart"))}</div>
          <label class="dash-chart-select">
            <select data-dash-select aria-label="${esc(L.t("dash_chart"))}">${select}</select>
          </label>
        </div>
        <button type="button" class="dash-replay">${esc(L.t("dash_replay"))}</button>
      </div>
      <p class="prose">${esc(L.t("dash_vita"))}</p>
      <div class="dash-stage" data-dash-root>${panels}</div>
      <p class="dash-callout">${esc(L.t("dash_missing"))} ${esc(L.t("dash_motion"))}</p>
      <section class="block"><h2>${esc(L.t("dash_sheet_notes"))}</h2><ul class="notes" data-notes>${notes}</ul></section>
      <section class="block"><h2>${esc(L.t("dash_quali_notes"))}</h2><ul class="notes">${qualiNotes}</ul></section>
      <section class="block"><h2>${esc(L.t("dash_flags"))}</h2><ul class="notes">${flags}</ul></section>
      <section class="block"><h2>${esc(L.t("dash_fastest_heading"))}</h2><ul class="notes">${fast}</ul></section>
      <section class="block sources"><h2>${esc(L.t("sources"))}</h2><ul>${sourceList(model.sources, L)}</ul></section>
    </div>
  </article>`;
  return {
    title: ja ? `富士 MEC120 第4戦 · 213号車 · Shinkō1` : `Fuji MEC120 Rd.4 · Car 213 · Shinkō1`,
    description: headline,
    body,
  };
}
