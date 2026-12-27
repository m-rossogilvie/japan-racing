import fs from "node:fs";
import path from "node:path";
import { esc } from "./text.js";

const OURS = 213;

export function readCsv(file) {
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, "utf8").trim().split(/\n/);
  if (lines.length < 2) return [];
  const head = lines[0].split(",");
  return lines.slice(1).filter(Boolean).map((line) => {
    const cells = line.split(",");
    const row = {};
    head.forEach((key, index) => {
      row[key] = cells[index] ?? "";
    });
    return row;
  });
}

export function loadLapFiles(dir) {
  const laps = readCsv(path.join(dir, "laps.csv")).map((row) => ({
    no: Number(row.no),
    lap: Number(row.lap),
    sec: Number(row.lap_time_sec),
    driver: row.driver || "",
    overall: row.position_overall === "" ? null : Number(row.position_overall),
    cls: row.position_class === "" ? null : Number(row.position_class),
    gap: row.gap_to_leader_sec === "" ? null : Number(row.gap_to_leader_sec),
    pit: row.in_pit === "true",
  })).filter((row) => Number.isFinite(row.no) && Number.isFinite(row.lap));
  const pits = readCsv(path.join(dir, "pits.csv")).map((row) => ({
    no: Number(row.no),
    stop: Number(row.stop),
    inLap: Number(row.in_lap),
    outLap: Number(row.out_lap),
    duration: row.duration_sec === "" ? null : Number(row.duration_sec),
    out: row.driver_out || "",
    inn: row.driver_in || "",
  })).filter((row) => Number.isFinite(row.no));
  return { laps, pits, hasLaps: laps.length > 0 };
}

function byNo(rows) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.no)) map.set(row.no, []);
    map.get(row.no).push(row);
  }
  for (const list of map.values()) list.sort((a, b) => a.lap - b.lap);
  return map;
}

export function renderLapReplay(cars, pack, L, mode) {
  const laps = byNo(pack.laps);
  const nos = new Set(cars.map((car) => car.no));
  const series = [...laps.entries()].filter(([no]) => nos.has(no));
  const maxLap = Math.max(1, ...series.flatMap(([, rows]) => rows.map((row) => row.lap)));
  const maxPlace = Math.max(1, ...series.flatMap(([, rows]) => rows.map((row) => (mode === "all" ? row.overall : row.cls) || 0)));
  const y0 = 32;
  const rowH = maxPlace > 26 ? 7 : 8;
  const height = Math.round(y0 + maxPlace * rowH + 16);
  const x0 = 36;
  const x1 = 448;
  const xOf = (lap) => x0 + ((lap - 1) / Math.max(1, maxLap - 1)) * (x1 - x0);
  const yOf = (place) => y0 + (place - 1) * rowH;
  const lines = series.map(([no, rows]) => {
    const pts = rows.map((row) => {
      const place = mode === "all" ? row.overall : row.cls;
      if (!place) return null;
      return `${xOf(row.lap).toFixed(1)},${yOf(place).toFixed(1)}`;
    }).filter(Boolean);
    if (!pts.length) return "";
    const ours = no === OURS ? " is-ours" : "";
    const last = pts[pts.length - 1].split(",");
    return `<g class="car${ours}" data-no="${no}">
      <polyline class="lap-line" data-pts="${pts.join(" ")}" points="${pts.join(" ")}"></polyline>
      <circle class="dot" cx="${last[0]}" cy="${last[1]}" r="${no === OURS ? 3.2 : 1.8}"></circle>
    </g>`;
  }).join("");
  const oursRows = laps.get(OURS) || [];
  const lastPlace = oursRows.length ? (mode === "all" ? oursRows.at(-1).overall : oursRows.at(-1).cls) : "";
  return `<svg class="lap-replay" viewBox="0 0 460 ${height}" data-laps="${maxLap}" role="group" aria-label="${esc(L.t("dash_view_a"))}">
    <text class="stage-name" x="8" y="18">${esc(L.ja ? `周回 ${maxLap}` : `Lap ${maxLap}`)}</text>
    <text class="place-read" x="452" y="18" text-anchor="end">${lastPlace ? esc(`#213 ${L.ja ? `${lastPlace}位` : `P${lastPlace}`}`) : ""}</text>
    <text class="axis-label" x="8" y="${y0 + 4}">P1</text>
    <text class="axis-label" x="${x1}" y="${height - 8}" text-anchor="end">${esc(L.t("dash_laps"))} ${maxLap}</text>
    ${lines}
  </svg><p class="footnote">${esc(L.ja ? "公式ラップチャート。横は周回、縦は順位。赤い線は213号車。" : "Official lap chart. Across: lap number. Down: place. The red line is #213.")}</p>`;
}

export function renderGap(cars, pack, L, mode) {
  const laps = byNo(pack.laps);
  const nos = new Set(cars.map((car) => car.no));
  const clean = [];
  let off = 0;
  for (const [no, rows] of laps) {
    if (!nos.has(no)) continue;
    for (const row of rows) {
      if (row.gap == null) continue;
      if (row.pit || row.gap > 180) off += 1;
      else clean.push(row);
    }
  }
  const maxLap = Math.max(1, ...[...laps.values()].flat().filter((row) => nos.has(row.no)).map((row) => row.lap));
  const maxGap = Math.max(1, ...clean.map((row) => row.gap));
  const x0 = 36;
  const y0 = 16;
  const y1 = 220;
  const x1 = 448;
  const xOf = (lap) => x0 + ((lap - 1) / Math.max(1, maxLap - 1)) * (x1 - x0);
  const yOf = (gap) => y0 + (gap / maxGap) * (y1 - y0);
  const lines = [...laps.entries()].filter(([no]) => nos.has(no)).map(([no, rows]) => {
    const pts = rows.filter((row) => row.gap != null && !row.pit && row.gap <= 180).map((row) => `${xOf(row.lap).toFixed(1)},${yOf(row.gap).toFixed(1)}`);
    if (pts.length < 2) return "";
    return `<polyline class="gap-line${no === OURS ? " is-ours" : ""}" points="${pts.join(" ")}"></polyline>`;
  }).join("");
  return `<svg class="gap-chart" viewBox="0 0 460 250" role="img" aria-label="${esc(L.t("dash_view_h"))}">
    <text class="axis-label" x="8" y="14">0</text>
    <text class="axis-label" x="8" y="228">${Math.round(maxGap)}s</text>
    ${lines}
  </svg><p class="footnote">${esc(off ? (L.ja ? `${off}台は目盛り外。` : `${off} off the scale.`) : (L.ja ? "先頭との差。" : "Gap to the leader."))}</p>`;
}

export function renderTraces(cars, pack, L) {
  const laps = byNo(pack.laps);
  const nos = new Set(cars.map((car) => car.no));
  const racing = [];
  let off = 0;
  for (const [no, rows] of laps) {
    if (!nos.has(no)) continue;
    for (const row of rows) {
      if (!Number.isFinite(row.sec)) continue;
      if (row.pit || row.sec > 240) off += 1;
      else racing.push(row);
    }
  }
  const min = Math.min(...racing.map((row) => row.sec));
  const max = Math.max(...racing.map((row) => row.sec));
  const maxLap = Math.max(1, ...racing.map((row) => row.lap));
  const x0 = 36;
  const y0 = 16;
  const y1 = 240;
  const x1 = 448;
  const xOf = (lap) => x0 + ((lap - 1) / Math.max(1, maxLap - 1)) * (x1 - x0);
  const yOf = (sec) => y0 + ((sec - min) / Math.max(0.001, max - min)) * (y1 - y0);
  const lines = [...laps.entries()].filter(([no]) => nos.has(no)).map(([no, rows]) => {
    const pts = rows.filter((row) => Number.isFinite(row.sec) && !row.pit && row.sec <= 240).map((row) => `${xOf(row.lap).toFixed(1)},${yOf(row.sec).toFixed(1)}`);
    if (pts.length < 2) return "";
    return `<polyline class="trace${no === OURS ? " is-ours" : ""}" points="${pts.join(" ")}"></polyline>`;
  }).join("");
  return `<svg class="trace-chart" viewBox="0 0 460 260" role="img" aria-label="${esc(L.t("dash_view_i"))}">${lines}</svg><p class="footnote">${esc(off ? (L.ja ? `${off}周は目盛り外。` : `${off} laps off the scale.`) : (L.ja ? "周回タイム。" : "Lap times."))}</p>`;
}

export function renderPits(cars, pack, L) {
  const nos = new Set(cars.map((car) => car.no));
  const stops = pack.pits.filter((row) => nos.has(row.no));
  const maxLap = Math.max(1, ...pack.laps.filter((row) => nos.has(row.no)).map((row) => row.lap), ...stops.map((row) => row.outLap || row.inLap || 1));
  const byCar = new Map();
  for (const car of cars) byCar.set(car.no, []);
  for (const stop of stops) byCar.get(stop.no)?.push(stop);
  const rows = [...byCar.entries()].filter(([, list]) => list.length).map(([no, list]) => {
    const marks = list.map((stop) => {
      const left = ((stop.inLap - 1) / maxLap) * 100;
      const width = Math.max(1.2, ((Math.max(stop.outLap, stop.inLap) - stop.inLap) / maxLap) * 100);
      const title = `#${no} ${stop.inLap}–${stop.outLap} ${stop.out} → ${stop.inn}`;
      return `<span class="pit-mark" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%" title="${esc(title)}"></span>`;
    }).join("");
    return `<li class="pit-row${no === OURS ? " is-ours" : ""}"><span class="no">#${no}</span><span class="pit-lane">${marks}</span><span class="laps">${list.length}</span></li>`;
  }).join("");
  const durations = stops.some((stop) => stop.duration != null);
  return `<ol class="pit-list">${rows}</ol><p class="footnote">${esc(durations ? (L.ja ? "ピットの所要時間は表にある。" : "Pit durations are on the sheet.") : (L.ja ? "ピットの所要時間は公表されていない。" : "Pit durations are not published."))}</p>`;
}
