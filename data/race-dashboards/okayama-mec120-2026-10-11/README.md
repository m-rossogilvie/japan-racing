# MEC120 Rd.3 — Okayama International Circuit — Sat/Sun 10–11 Oct 2026 (race Sun 11 Oct, 14:28:20–16:28:46 JST)

Built for Ross Ogilvie's race dashboards to the layout of /workspace/race-dashboards/fuji-mec120-2026-12-12/ (spec: ../DASHBOARD-SPEC.md). Car #213 "shinko1 with COR" (v.Granz Ama-Ama): Driver A Kyle Wynne, Driver B Ross Ogilvie.

## Files
- data.json — event, results[] (all 50 entries), qualifyingVGranz[], qualifyingVITA[], grid, practice213 / practiceSessions[], fastestLaps[], blackWhiteFlags[], penalties[], penaltyDerived[], derived213, notPublished[], teamReports_unofficial[], sources{}
- results.csv, driver_stints.csv, qualifying_vgranz.csv, qualifying_vita.csv, grid.csv
- raw/ — downloaded official PDFs, rendered page images, crops, team-blog text
- NOT created (no source exists): laps.csv, pits.csv

## Headline (official race sheet, 4287 final)
#2 TMR v.Granz won overall (64 laps, 2h00'25.368). GAA winner #75 ファイブコアジャパン (3rd overall, +35.465). #213: 21st overall, GAA 13th of 19, 62 laps (-2), 2h00'58.476; Kyle 42 laps best 1'39.646, Ross 20 laps best 1'42.931. Qualifying: #213 P18 of 28 v.Granz, GAA P9, 1'37.572 (Kyle, class course record 'R').

## How the sheet reads
- Race sheet: "time n/m" under a driver = that driver's best lap, set on his n-th lap of m laps driven (not the race lap number). Driver m values sum to the car's laps — verified for every car.
- Behind = to leader (stored as results[].gap); Gap = to the car ahead (gapToAhead). Both recomputed from the total times: all match.
- The sheet has no km/h column; avgKmh_derived is laps × 3.703 km / total time (derived).
- Penalty times (+30/+32/+35 s) are described as added to the result. penaltyDerived assumes the published totals include them (not stated) — on that basis #18 loses a Ama-Ama podium (3rd) by 0.562 s.
- Names/teams were read by eye from scanned sheets (no OCR on the box); kanji could differ slightly from the originals.

## Discrepancies noted
- VITA CLUB's pre-event post lists qualifying on 10/10 (Sat); the official qualifying sheets are dated 2026.10.11 and the team reports describe a one-day qualifying + race format, so qualifying is on 11 Oct (v.Granz 08:50–09:05, VITA 09:15–09:30 JST). Practice (特別スポーツ走行 10:00–11:00 and 専有走行 from 13:50) was Sat 10 Oct.
- Race start: VITA CLUB's post says 14:25; the official sheet says 14:28:20 JST.
- The briefing sheet header is dated 11 Oct; the file was issued/signed 10 Oct.
- Ross's earlier note says the winner #2 TMR 64 laps; ✔ confirmed. Earlier note said "#18 and #529 had pit penalties" ✔ (also #102 tyre rule +30 s, #82/#714 start-procedure drive-throughs).

## Not published (searched: circuit results index, notice page, VITA CLUB, VITA CLUB Drive folders, web search for Speedhive/lap charts/Japanese reports)
- Lap chart, lap-by-lap times, position per lap, pit-in/out laps, stop durations, stint order. Only the footnoted penalty log and each driver's lap totals exist officially.
- Official Notices No.2 / 7 / 8 (and other MEC120 notices): the notice page now lists only upcoming events.
- Unofficial team/blog reports: see data.json teamReports_unofficial.
