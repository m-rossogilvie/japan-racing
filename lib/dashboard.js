import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadLapFiles, renderGap, renderLapReplay, renderPits, renderTraces } from "./laps.js";
import { phrase } from "./phrase.js";
import { esc } from "./text.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = path.join(root, "data/race-dashboards");

export const DASHBOARDS = {
  "2026-mec120-rd1-suzuka": { folder: "suzuka-mec120-2026-07-12", circuit: "suzuka", round: 1 },
  "2026-mec120-rd2-motegi": { folder: "motegi-mec120-2026-09-13", circuit: "motegi", round: 2 },
  "2026-mec120-rd3-okayama": { folder: "okayama-mec120-2026-10-11", circuit: "okayama", round: 3 },
  "2026-mec120-rd4-fuji": { folder: "fuji-mec120-2026-12-12", circuit: "fuji", round: 4 },
};

export const DASHBOARD_RACE_ID = "2026-mec120-rd4-fuji";

export function dashboardFor(raceId) {
  return DASHBOARDS[raceId] || null;
}

export function seasonRounds() {
  return Object.entries(DASHBOARDS).map(([id, meta]) => {
    const model = dashboardModel(id);
    const car = model.groups.ama.cars.find((item) => item.no === 213);
    return { id, meta, car, event: model.event, laps: Boolean(model.lapFiles?.hasLaps) };
  });
}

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
const cache = new Map();

export function loadDashboard(raceId = DASHBOARD_RACE_ID) {
  const meta = DASHBOARDS[raceId];
  if (!meta) throw new Error(`No dashboard for ${raceId}`);
  const file = path.join(DATA_DIR, meta.folder, "data.json");
  const mtime = fs.statSync(file).mtimeMs;
  const hit = cache.get(raceId);
  if (!hit || hit.mtime !== mtime) {
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    const lapFiles = loadLapFiles(path.join(DATA_DIR, meta.folder));
    cache.set(raceId, { mtime, data, lapFiles, meta });
  }
  return cache.get(raceId);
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

function slotOrder(grid, groupNos) {
  const slots = grid?.slots;
  if (!slots) return null;
  const rows = Array.isArray(slots)
    ? slots.filter((slot) => slot.no != null).map((slot) => ({ slot: Number(slot.slot), no: Number(slot.no) }))
    : Object.entries(slots).filter(([, no]) => no != null).map(([slot, no]) => ({ slot: Number(slot), no: Number(no) }));
  const set = new Set(groupNos);
  const ordered = rows.filter((row) => set.has(row.no)).sort((a, b) => a.slot - b.slot).map((row) => row.no);
  const missing = groupNos.filter((no) => !ordered.includes(no));
  return [...ordered, ...missing];
}

function buildGroup(data, id) {
  const classes = classesFor(id);
  const results = data.results.filter((row) => classes.includes(row.cls));
  const quali = data.qualifyingVGranz.filter((row) => classes.includes(row.cls)).sort((a, b) => a.pos - b.pos);
  const qualiNos = quali.map((row) => row.no);
  const groupNos = results.map((row) => row.no);
  const fromGrid = slotOrder(data.grid, groupNos);
  const gridNos = fromGrid || qualiNos.filter((no) => no !== OURS).concat(qualiNos.includes(OURS) ? [OURS] : []);
  const classified = results.filter((row) => row.classified);
  const nc = results.filter((row) => !row.classified);
  const finish = id === "all"
    ? [
      ...classified.sort((a, b) => b.laps - a.laps || a.totalSec - b.totalSec),
      ...nc.sort((a, b) => b.laps - a.laps || a.totalSec - b.totalSec),
    ]
    : [
      ...classified.sort((a, b) => (a.classPos ?? a.pos) - (b.classPos ?? b.pos)),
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

export function dashboardModel(raceId = DASHBOARD_RACE_ID) {
  const loaded = typeof raceId === "string" ? loadDashboard(raceId) : { data: raceId, lapFiles: { laps: [], pits: [], hasLaps: false }, meta: DASHBOARDS[DASHBOARD_RACE_ID] };
  const data = loaded.data;
  return {
    raceId: typeof raceId === "string" ? raceId : DASHBOARD_RACE_ID,
    meta: loaded.meta,
    event: data.event,
    groups: Object.fromEntries(GROUPS.map(([id]) => [id, buildGroup(data, id)])),
    qualiNotes: data.qualiNotes || [],
    fastestLaps: data.fastestLaps || [],
    flags: data.blackWhiteFlags || [],
    penalties: data.penalties || [],
    practice: data.practice213,
    sources: data.sources || {},
    gridNote: data.grid?.note || "",
    minPitRule: data.event?.minPitRule || "",
    gaps: [...(data.notPublished || []), ...(data.unavailable || []), ...(data.dataGaps || []), ...(data.lapData?.notes || [])],
    observation: data.notClassifiedObservation?.observation || "",
    lapFiles: loaded.lapFiles,
  };
}

function pick(params, key, allowed, fallback) {
  const value = String(params?.get?.(key) || "");
  return allowed.includes(value) ? value : fallback;
}

function placeCode(n, ja) {
  return ja ? `${n}位` : `P${n}`;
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

function stat(label, value, key = false) {
  return `<div class="stat${key ? " is-key" : ""}"><b>${value}</b><span>${esc(label)}</span></div>`;
}

function foot(text) {
  return `<p class="footnote">${esc(text)}</p>`;
}

function chartKey(text) {
  return `<p class="chart-key">${esc(text)}</p>`;
}

function formatLap(sec) {
  const whole = Math.max(0, Number(sec) || 0);
  const minutes = Math.floor(whole / 60);
  const seconds = (whole - minutes * 60).toFixed(3).padStart(6, "0");
  return `${minutes}'${seconds}`;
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
    const drivers = car.drivers.map((driver) => {
      const who = driverName(driver.name, L.ja);
      const laps = driver.laps == null ? "" : (L.ja ? `${driver.laps}周` : `${driver.laps}`);
      return [who, laps, driver.best || ""].filter(Boolean).join(" · ");
    }).join(" / ");
    return `<li data-no="${car.no}" data-q="${car.q}" data-g="${car.g}" data-f="${car.f}" data-nc="${car.classified ? "0" : "1"}">
      <button type="button" class="tower-row${car.no === OURS ? " is-ours" : ""}" aria-expanded="false">
        <span class="pos">${esc(pos)}</span>
        <span class="no">#${car.no}</span>
        <span class="team">${esc(car.team)}</span>
        <span class="meta"><span class="laps">${esc(String(car.laps))}</span><span class="qtime">${esc(car.qualiTime)}</span><span class="gain">${esc(gain)}</span></span>
      </button>
      <p class="lap-detail" hidden>${esc(drivers)}</p>
    </li>`;
  }).join("");
  const stages = buttons("stage", [["q", L.t("dash_quali")], ["g", L.t("dash_grid")], ["f", L.t("dash_finish")]], "f", L.t("dash_stage"));
  return `${stages}<ol class="tower" data-stage="finish">${rows}</ol>${foot(L.ja ? "* 順位の増減は算出値。" : "* Places gained are derived.")}`;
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
  return `<svg class="star" viewBox="0 0 460 460" role="group" aria-label="${esc(L.t("dash_view_c"))}">${spokes}</svg>${stages}<p class="star-detail">${esc(L.t("dash_follow"))}</p>`;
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
  return `<ol class="movers">${rows}</ol>${nc ? `<ul class="nc-list">${nc}</ul>` : ""}`;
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
  return `<ol class="lap-list">${rows}</ol>`;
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
  return `<ol class="best-list">${rows}</ol>`;
}

function renderScatter(group, L, model) {
  const ja = L.ja;
  const parsed = [];
  let missing = 0;
  for (const car of group.cars) {
    for (const driver of car.drivers) {
      if (driver.laps == null || driver.bestSec == null) missing += 1;
      else parsed.push({ car, driver });
    }
  }
  const pace = parsed.length ? Math.min(...parsed.map((dot) => dot.driver.bestSec)) : 0;
  const cutoff = pace + 20;
  const dots = [];
  let off = 0;
  for (const dot of parsed) {
    if (dot.driver.bestSec > cutoff) off += 1;
    else dots.push(dot);
  }
  if (!dots.length) {
    return `${chartKey(ja ? "この組にベストラップがない。" : "This group has no best laps on the sheet.")}${foot(ja ? "公式結果。" : "Official result.")}`;
  }
  const oursCar = group.cars.find((car) => car.no === OURS);
  const oursDriver = oursCar?.drivers.filter((driver) => driver.bestSec != null).sort((a, b) => a.bestSec - b.bestSec)[0];
  const fastestDot = dots.reduce((best, dot) => (dot.driver.bestSec < best.driver.bestSec ? dot : best));
  const poleCar = group.cars
    .map((car) => ({ car, sec: lapSeconds(car.qualiTime) }))
    .filter((row) => row.sec != null)
    .sort((a, b) => a.sec - b.sec)[0];
  const refs = [
    { kind: "fast", sec: fastestDot.driver.bestSec, label: ja ? `クラス最速 #${fastestDot.car.no} ${fastestDot.driver.best}` : `Class fastest #${fastestDot.car.no} ${fastestDot.driver.best}`, ours: fastestDot.car.no === OURS },
  ];
  if (oursDriver && Math.abs(oursDriver.bestSec - fastestDot.driver.bestSec) > 0.05) {
    refs.push({
      kind: "ours",
      sec: oursDriver.bestSec,
      label: `#213 ${driverName(oursDriver.name, ja)} ${oursDriver.best}`,
      ours: true,
    });
  } else if (oursDriver) {
    refs[0].label = `#213 ${driverName(oursDriver.name, ja)} ${oursDriver.best}`;
    refs[0].ours = true;
    refs[0].kind = "ours";
  }
  if (poleCar && refs.every((row) => Math.abs(row.sec - poleCar.sec) > 0.05)) {
    refs.push({
      kind: "pole",
      sec: poleCar.sec,
      label: ja ? `ポール #${poleCar.car.no} ${poleCar.car.qualiTime}` : `Pole #${poleCar.car.no} ${poleCar.car.qualiTime}`,
      ours: false,
    });
  }
  const maxLaps = Math.max(1, ...dots.map((dot) => dot.driver.laps));
  const yLo = Math.min(...dots.map((dot) => dot.driver.bestSec), ...refs.map((row) => row.sec)) - 0.8;
  const yHi = Math.max(...dots.map((dot) => dot.driver.bestSec), ...refs.map((row) => row.sec)) + 0.8;
  const x0 = 96;
  const y0 = 36;
  const x1 = 448;
  const y1 = 300;
  const xOf = (laps) => x0 + (laps / maxLaps) * (x1 - x0);
  const yOfSec = (sec) => y0 + ((sec - yLo) / Math.max(0.001, yHi - yLo)) * (y1 - y0);
  const guides = refs.map((row) => {
    const y = yOfSec(row.sec);
    const onLeft = row.kind === "pole";
    const x = onLeft ? x0 + 6 : row.kind === "ours" ? (x0 + x1) / 2 : x1 - 6;
    const anchor = onLeft ? "start" : row.kind === "ours" ? "middle" : "end";
    return `<line class="ref${row.ours ? " ours" : ""}" x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}"></line>
      <text class="ref-label${row.ours ? " ours" : ""}" x="${x.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="${anchor}">${esc(row.label)}</text>`;
  }).join("");
  const yTicks = [0, 1, 2, 3, 4].map((step) => {
    const sec = yHi - ((yHi - yLo) * step) / 4;
    const y = yOfSec(sec);
    return `<line class="tick" x1="${x0 - 4}" y1="${y.toFixed(1)}" x2="${x0}" y2="${y.toFixed(1)}"></line><text class="axis-label" x="${x0 - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end">${esc(formatLap(sec))}</text>`;
  }).join("");
  const xTicks = [0, 0.5, 1].map((step) => {
    const laps = Math.round(maxLaps * step);
    const x = xOf(laps);
    return `<line class="tick" x1="${x.toFixed(1)}" y1="${y1}" x2="${x.toFixed(1)}" y2="${y1 + 4}"></line><text class="axis-label" x="${x.toFixed(1)}" y="${y1 + 16}" text-anchor="middle">${laps}</text>`;
  }).join("");
  const oursMarks = dots.filter((dot) => dot.car.no === OURS);
  const marks = dots.map(({ car, driver }) => {
    const cx = xOf(driver.laps);
    const cy = yOfSec(driver.bestSec);
    const who = driverName(driver.name, ja);
    const namedOnLine = oursDriver && driver === oursDriver;
    const oursIndex = oursMarks.findIndex((dot) => dot.driver === driver);
    const label = car.no === OURS && !namedOnLine
      ? `<text class="dot-label ours" x="${(cx + (cx > (x0 + x1) / 2 ? -8 : 8)).toFixed(1)}" y="${(cy + (oursIndex === 0 ? -10 : 16)).toFixed(1)}" text-anchor="${cx > (x0 + x1) / 2 ? "end" : "start"}">${esc(`#213 ${who} ${driver.best}`)}</text>`
      : "";
    return `<g class="sdot${car.no === OURS ? " is-ours" : ""}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${car.no === OURS ? 5 : 3.5}"></circle>${label}<title>#${car.no} ${esc(who)} · ${driver.laps} · ${esc(driver.best)}</title></g>`;
  }).join("");
  const axis = `<line class="axis-line" x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}"></line><line class="axis-line" x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}"></line>
    ${yTicks}${xTicks}
    <text class="axis-label" x="${(x0 + x1) / 2}" y="328" text-anchor="middle">${esc(ja ? "走行周回" : "Laps driven")}</text>
    <text class="axis-label" x="${x0}" y="14">${esc(ja ? "ベストラップ m'ss.000" : "Best lap m'ss.000")}</text>`;
  const key = ja
    ? "点はドライバー1人。横は走行周回、縦は本人のベストラップ（m'ss.000）。赤い点は213号車。破線はクラス最速とポール。赤い破線は213号車のベスト。"
    : "Each dot is one driver. Across: laps driven. Down: that driver's best lap, m'ss.000. The red dot is #213. Dashed lines mark the class fastest lap and class pole. The red dashed line is #213's best lap.";
  const source = model?.lapFiles?.hasLaps
    ? (ja ? "公式結果の周回数と各ドライバーのベストラップ。" : "Official result: laps driven and each driver's best lap.")
    : (ja ? "周回表はない。公式結果の周回数と各ドライバーのベストラップから作図。" : "No lap chart. Built from the official result: laps driven and each driver's best lap.");
  const aside = [off ? (ja ? `${off}人はクラスペースから20秒以上遅い。` : `${off} are more than 20 s off the class pace.`) : "", missing ? (ja ? `${missing}人はタイムなし。` : `${missing} have no time.`) : ""].filter(Boolean).join(" ");
  return `${chartKey(key)}<svg class="scatter" viewBox="0 0 460 340" role="img" aria-label="${esc(L.t("dash_view_g"))}">${axis}${guides}${marks}</svg>${foot(aside ? `${source} ${aside}` : source)}`;
}

function renderPanel(group, chart, L, model) {
  if (chart === "a" && model.lapFiles?.hasLaps) return renderLapReplay(group.cars, model.lapFiles, L, group.id);
  if (chart === "h" && model.lapFiles?.hasLaps) return renderGap(group.cars, model.lapFiles, L, group.id);
  if (chart === "i" && model.lapFiles?.hasLaps) return renderTraces(group.cars, model.lapFiles, L);
  if (chart === "j" && model.lapFiles?.hasLaps) return renderPits(group.cars, model.lapFiles, L);
  if (chart === "a" || chart === "s") {
    const line = model.lapFiles?.hasLaps
      ? (L.ja ? "公式ラップチャート。グリッドは算出値。" : "Official lap chart. Grid places are derived.")
      : (L.ja ? "ラップチャートはない。予選、グリッド、決勝の3点。動きはアニメーション。グリッドは算出値。" : "No lap chart. Three points: qualifying, grid, finish. Motion is animation. Grid places are derived.");
    const key = model.lapFiles?.hasLaps && chart === "a"
      ? ""
      : chartKey(L.ja
        ? "線は1台。左から予選、グリッド、決勝。赤い線は213号車。"
        : "Each line is one car. Across: qualifying, grid, finish. The red line is #213.");
    return `${key}${renderBump(group, L)}${foot(line)}`;
  }
  if (chart === "b") {
    return `${chartKey(L.ja ? "順位、車番、チーム、周回。赤い行は213号車。行を押すとドライバー。" : "Place, car, team, and laps. The red row is #213. Tap a row for the drivers.")}${renderTower(group, L)}`;
  }
  if (chart === "c") {
    return `${chartKey(L.ja ? "放射線は1台。中心からの距離が順位。赤い印は213号車。" : "Each spoke is one car. Distance from the centre is place. The red mark is #213.")}${renderStar(group, L)}`;
  }
  if (chart === "d") {
    return `${chartKey(L.ja ? "棒はグリッドからの順位の増減。赤い棒は213号車。" : "Each bar is places gained or lost from the grid. The red bar is #213.")}${renderMovers(group, L)}`;
  }
  if (chart === "e") {
    return `${chartKey(L.ja ? "棒は走行周回。赤い行は213号車。行を押すとドライバー。" : "Each bar is laps driven. The red row is #213. Tap a row for the drivers.")}${renderLaps(group, L)}`;
  }
  if (chart === "f") {
    return `${chartKey(L.ja ? "行は各車のベストラップ。棒はクラス最速との差。赤い行は213号車。" : "Each row is a car's best lap. The bar is the gap to the class fastest. The red row is #213.")}${renderBest(group, L)}`;
  }
  return renderScatter(group, L, model);
}

function sourceList(sources, L) {
  const labels = {
    raceOfficial: "dash_src_race",
    raceProvisional: "dash_src_prov",
    qualiVGranzOfficial: "dash_src_quali",
    grid: "dash_src_grid",
    practice: "dash_src_practice",
    practiceSat: "dash_src_practice",
    resultsIndex: "dash_src_index",
    folder: "dash_src_folder",
  };
  const items = [];
  for (const [key, value] of Object.entries(sources || {})) {
    const list = Array.isArray(value) ? value : [value];
    for (const entry of list) {
      if (typeof entry !== "string") continue;
      const match = entry.match(/https?:\/\/[^\s)]+/);
      if (!match) continue;
      items.push(`<li><a href="${esc(match[0])}">${esc(L.t(labels[key] || "sources"))}</a></li>`);
    }
  }
  return items.join("");
}

function chartsFor(model) {
  const ids = ["a", "b", "c", "d", "e", "f", "g"];
  if (model.lapFiles?.hasLaps) ids.push("h", "i", "j", "s");
  return ids;
}

export function renderDashboard(L, params, raceId = DASHBOARD_RACE_ID) {
  const model = dashboardModel(raceId);
  const charts = chartsFor(model);
  const groupId = pick(params, "group", GROUPS.map(([id]) => id), "ama");
  const chart = pick(params, "chart", charts, "a");
  const ama = model.groups.ama.cars.find((car) => car.no === OURS);
  const ahead = model.groups.ama.cars.find((car) => car.f === ama.f - 1);
  const behind = model.groups.ama.cars.find((car) => car.f === ama.f + 1);
  const margin = behind ? secs(behind.totalSec - ama.totalSec) : "";
  const gapToAhead = ahead ? secs(ama.totalSec - ahead.totalSec) : "";
  const ja = L.ja;
  const team = ama.team;
  const headline = !ama.classified
    ? (ja
      ? `213号車 ${team} は規定周回未達、${ama.laps}周。公式表に理由はない。`
      : `Car 213, ${team}, was not classified after ${ama.laps} laps. The official sheet does not give a reason.`)
    : (ja
      ? `213号車 ${team} は、v.Granz アマアマの${ama.f}位、${ama.laps}周。`
      : `Car 213, ${team}, finished P${ama.f} in v.Granz Ama-Ama, ${ama.laps} laps.`);
  const story = raceId === DASHBOARD_RACE_ID
    ? (ja
      ? `予選はクラス${ama.q}位、${ama.qualiTime}。タイヤ2本の交換のあと、審査委員会がクラスグリッドの最後尾へのスタートを認めた。クラスグリッドは${ama.g}位（${L.t("dash_derived")}）。そこから${ama.gain}つ順位を上げた（${L.t("dash_derived")}）。`
      : `Qualifying was class P${ama.q}, ${ama.qualiTime}. The stewards sent the car to the back of the class grid after a two-tyre change, so the class grid is P${ama.g} (${L.t("dash_derived").toLowerCase()}). It gained ${ama.gain} places from there (${L.t("dash_derived").toLowerCase()}).`)
    : (ja
      ? `予選はクラス${ama.q}位、${ama.qualiTime}。クラスグリッドは${ama.g}位（${L.t("dash_derived")}）。${ama.gain == null ? "" : `順位の増減は${gainText(ama.gain)}（${L.t("dash_derived")}）。`}`
      : `Qualifying was class P${ama.q}, ${ama.qualiTime}. The class grid is P${ama.g} (${L.t("dash_derived").toLowerCase()}).${ama.gain == null ? "" : ` Places from the grid: ${gainText(ama.gain)} (${L.t("dash_derived").toLowerCase()}).`}`);
  const practice = model.practice;
  const rossBit = practice?.rossTime
    ? (ja ? `Ross ${practice.rossTime}。` : `Ross ${practice.rossTime}.`)
    : (ja ? "Rossのタイムは表にない。" : "Ross's time is not on the sheet.");
  const practiceLine = practice
    ? (ja
      ? `${practice.session}。総合${practice.pos ?? "—"}位、クラス${practice.classPos ?? "—"}位、ベスト ${practice.best}（${practice.by}、${practice.lap}）。${rossBit}`
      : `${practice.session}. P${practice.pos ?? "—"} overall, class P${practice.classPos ?? "—"}, best ${practice.best} by ${practice.by}, lap ${practice.lap}. ${rossBit}`)
    : "";
  const event = model.event;
  const circuitName = L.circuit(model.meta.circuit, event.circuit);
  const when = `${circuitName} · ${event.lengthM.toLocaleString(ja ? "ja-JP" : "en-AU")} m · ${event.start} · ${event.raceDuration} · ${weather(L, event.weather)} · ${weather(L, event.track)}`;
  const chartOptions = charts.map((id) => [id, L.t(`dash_view_${id}`)]);
  const select = chartOptions.map(([id, text]) => `<option value="${id}"${id === chart ? " selected" : ""}>${esc(text)}</option>`).join("");
  const panels = GROUPS.map(([id]) => charts.map((view) => {
    const hidden = id === groupId && view === chart ? "" : " hidden";
    return `<div class="dash-panel" data-panel data-group="${id}" data-chart="${view}"${hidden}>${renderPanel(model.groups[id], view, L, model)}</div>`;
  }).join("")).join("");
  const notes = [...model.groups.ama.cars, ...model.groups.pro.cars].filter((car) => car.note).map((car) => `<li>#${car.no} · ${esc(car.note)}</li>`).join("");
  const flags = model.flags.map(([no, time, reason]) => `<li>#${no} · ${esc(time)} JST · ${esc(reason)}</li>`).join("");
  const fast = model.fastestLaps.map((row) => `<li>${esc(row.cls)} · #${row.no} · ${esc(row.time)} · ${esc(row.lap)} · ${row.kmh} ${esc(L.t("dash_kmh"))}</li>`).join("");
  const qualiNotes = model.qualiNotes.map((note) => `<li>${esc(note)}</li>`).join("");
  const placeStat = ama.classified ? placeCode(ama.f, ja) : (ja ? "未達" : "NC");
  const marginValue = ama.classified && behind ? `${margin} s` : "—";
  const marginLabel = ama.classified && behind
    ? (ja ? `#${behind.no}の前` : `Ahead of #${behind.no}`)
    : L.t("dash_margin");
  const derived = ja
    ? `* クラスグリッドは${placeCode(ama.g, true)}。順位の増減は算出値。`
    : `* Class grid ${placeCode(ama.g, false)}. Places gained are derived.`;
  const penalties = model.penalties.map((item) => `<li>#${item.no} · ${esc(item.type || "")} · ${esc(item.reason || "")}</li>`).join("");
  const sideNotes = [
    story ? `<li>${esc(story)}</li>` : "",
    practiceLine ? `<li>${esc(practiceLine)}</li>` : "",
    model.observation ? `<li>${esc(model.observation)}</li>` : "",
    ...model.gaps.map((item) => `<li>${esc(item)}</li>`),
  ].filter(Boolean).join("");
  const body = `<div class="page"><div class="grid">
      <header class="paper-mast span-12">
        <div class="rule" aria-hidden="true"></div>
        <div class="paper-name">
        <span class="hanko" lang="ja">新興</span>
        <div>
          <h1>${phrase(circuitName)}</h1>
          <p class="dateline">${esc(ja ? `MEC120 第${model.meta.round}戦` : `MEC120 Rd.${model.meta.round}`)} · ${esc(when)}</p>
        </div>
        </div>
      </header>
      <article class="story span-8">
        <div class="stats">
          ${stat(L.t("dash_class_place"), esc(placeStat), true)}
          ${stat(L.t("dash_laps"), esc(String(ama.laps)))}
          ${stat(marginLabel, esc(marginValue))}
        </div>
        <p class="lede">${esc(headline)}</p>
        <p class="footnote">${esc(derived)}</p>
      </article>
      <aside class="side span-4">
        ${sideNotes || notes ? `<section><h2>${esc(L.t("dash_sheet_notes"))}</h2><ul class="notes">${sideNotes}${notes}</ul></section>` : ""}
        ${flags ? `<section><h2>${esc(L.t("dash_flags"))}</h2><ul class="notes">${flags}</ul></section>` : ""}
        ${penalties ? `<section><h2>${esc(ja ? "ペナルティ" : "Penalties")}</h2><ul class="notes">${penalties}</ul></section>` : ""}
        ${qualiNotes ? `<section><h2>${esc(L.t("dash_quali_notes"))}</h2><ul class="notes">${qualiNotes}</ul></section>` : ""}
        ${fast ? `<section><h2>${esc(L.t("dash_fastest_heading"))}</h2><ul class="notes">${fast}</ul></section>` : ""}
      </aside>
      <div class="span-12 dash-controls" data-group="${groupId}" data-chart="${chart}">
        <div>
          <p class="kicker">${esc(L.t("dash_group"))}</p>
          ${buttons("group", GROUPS.map(([id]) => [id, L.t(`dash_${id}`)]), groupId, L.t("dash_group"))}
        </div>
        <div class="dash-chart-field">
          <p class="kicker">${esc(L.t("dash_chart"))}</p>
          <div class="dash-chart-seg">${buttons("chart", chartOptions, chart, L.t("dash_chart"))}</div>
          <label class="dash-chart-select"><select data-dash-select aria-label="${esc(L.t("dash_chart"))}">${select}</select></label>
        </div>
        <button type="button" class="btn dash-replay">${esc(L.t("dash_replay"))}</button>
      </div>
      <div class="chart span-12" data-dash-root>${panels}</div>
      <section class="span-12"><h2>${esc(L.t("sources"))}</h2><ul class="notes">${sourceList(model.sources, L)}</ul></section>
    </div></div>`;
  return {
    title: ja ? `${circuitName} MEC120 第${model.meta.round}戦` : `${circuitName} MEC120 Rd.${model.meta.round}`,
    description: headline,
    body,
  };
}
