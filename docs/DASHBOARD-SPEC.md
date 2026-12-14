# Race Dashboard Spec (v1, 14 Dec 2026)

This is the reusable recipe for building a per-race dashboard for Ross Ogilvie's races (car #213 v.Granz, Circuit Orange Racing / "shinko1 with COR", plus COR's VITA cars). Reference build: Fuji MEC120 Rd.4, 12 Dec 2026, in `/workspace/race-dashboards/fuji-mec120-2026-12-12/`.

## 0. Ground rules
- **Never invent data.** Every number comes from an official sheet, a timing export or the team's own logger. Anything you calculate gets a "derived" label (for example: gaps from total times, average lap including stops, class grid after a penalty).
- **Leave out a chart rather than fake it.** If there's no lap chart, don't draw a position-by-lap chart. Say what's missing in a "What the data doesn't cover" callout instead.
- **Keep it read-only.** Don't email organisers or post anywhere without Ross's approval.
- **Report times in the circuit's local time**, labelled (for example JST).

## 1. Data sources (check them all, in this order)
| # | Source | What it usually has | Notes |
|---|---|---|---|
| 1 | **Circuit's official results folder** | Provisional and official race classification, qualifying per class, grid sheet, practice ("専有走行") results, penalty notes | Fuji: index https://www.fsw.tv/motorsports/result/race2026.html, which links to a public Google Drive folder per round (Fuji Rd.7 2026: https://drive.google.com/drive/folders/1jG5eiDF2W3Rk9gq8eK8C4DEPTzuI2Q_j). List the folder with `https://drive.google.com/embeddedfolderview?id=<FOLDER_ID>` and download with `https://drive.google.com/uc?export=download&id=<FILE_ID>`. Suzuka (suzukacircuit.jp), Motegi (mobilityresorts.jp/motegi) and Okayama publish similar PDFs. |
| 2 | **Series organiser** | Entry list, sporting regs, special rules (pit-time minimums, fuel caps), series points | MEC120: https://vita-club.co.jp/mec120/ |
| 3 | **Live-timing archives** | Lap-by-lap times, position per lap, pit in/out | Try Speedhive (speedhive.mylaps.com, event results), Orbits, motorlap.com/live, and the circuit's own live-timing page. For Fuji 2026 MEC120 nothing public turned up. |
| 4 | **Race live stream** | Timing screen (positions, gaps, pit flags) | Example: YouTube "’26 MEC120 【Rd.x …】 LIVE配信". It's a manual source of last resort. Label anything taken from it as "from stream timing screen". |
| 5 | **Team's own data** | #213 logger (AiM etc.) lap times, sector times, stint order, pit times | The best source for stint order and pit durations. Ask the team or West Racing Desk. |
| 6 | **Ross's Gmail** (user-gmail, user-gmail-ross-ogilvie-shinko1-ai) | Results emails and attachments from organisers or the team | Read-only. Search `(MEC120 OR <circuit> OR リザルト OR 結果 OR ラップ OR speedhive OR orbits) after:<race-2d>`. |
| 7 | **Other bots' transcripts** | Results already found, links, Ross's own account of the race | Circuit bots (Fuji Speedway 986fc7d3…, Suzuka, Motegi, Okayama), Circuit Orange Racing (76671f72…) and West Racing Desk (0c35ee81…). |

Search in Japanese too: `<series> <circuit> リザルト <year> <month>月`, `決勝 正式結果`, `ラップチャート`, `予選 正式`, `グリッド表`.

## 2. Extraction
1. Download every relevant PDF to `/workspace/race-dashboards/<circuit>-<series>-<yyyy-mm-dd>/raw/`.
2. Run `pdftotext -layout`. If it returns nothing, check `pdfimages -list`: Fuji's race and qualifying sheets are **scanned images**. Render them with `pdftoppm -r 250 -png`, crop them into left and right strips of about 330 px (see `fuji-mec120-2026-12-12/raw/crop.py`) and transcribe by eye. There's no tesseract on the box.
3. **Read the Fuji sheet columns correctly.** In the race result, each "Driver n / Lap / B Time" group is *laps driven by that driver* and their best lap. They add up to the car's lap total, so check that every row adds up. The "Fastest Lap" block's "(36/61)" is the lap number out of total laps. Qualifying "Lap" is the lap the best time was set on.
4. Capture the footnotes (*1, *2 …: penalties) and the black-and-white flag log with times.
5. Validate: per-driver laps add up to the car total, the gap column matches the total-time differences, and class counts match the Entry/Start/Finish lines.

## 3. Data schema (files in the race folder)
- `data.json` with:
  - `event` {name, date, circuit, lengthM, start, weather, track, raceDuration, minPitRule}
  - `results[]` {cls, pos|null (null = not classified), no, team, laps, total, totalSec, gap, kmh, drivers:[[name, lapsDriven, bestLap]], note (penalty), classified, avgLapSec_derived}
  - `qualifyingVGranz[]` (or one list per class) {pos, no, cls, classPos, best, bestLap}
  - `qualiNotes[]`, `grid`, `practice213`, `fastestLaps[]`, `blackWhiteFlags[]`, `sources{}`
- `results.csv`: class,pos,no,team,laps,total_time,total_sec,gap,avg_kmh,avg_lap_sec_derived,classified,note
- `driver_stints.csv`: class,no,team,driver,laps_driven,best_lap,best_lap_sec
- `qualifying_<class>.csv`: pos,no,class,class_pos,best,best_on_lap
- Optional, only when a source exists:
  - `laps.csv`: no,lap,lap_time_sec,driver,position_overall,position_class,gap_to_leader_sec,in_pit
  - `pits.csv`: no,stop,in_lap,out_lap,duration_sec,driver_out,driver_in

## 4. Dashboard (Grok Page via WriteCanvas, `width="wide"`)
Use the Shinko1 accent palette `["#E10600", "#9AA0A6", "#F5B700"]` (red for #213, gray for the field) and kit theme tokens for text. Build these sections, in order, only where the data supports them:
1. **The result**: one sentence on the headline, then Metrics (class finish, places gained [derived], best race lap, margin to the nearest rival [derived], laps, laps per driver, qualifying).
2. **Race story**: Steps from practice → qualifying → incidents and penalties → start → race → flag, plus team notes (other COR cars).
3. **Qualifying → grid → finish slope chart** for #213's class (custom SVG, #213 in red).
4. **Who drove what**: stacked laps-per-driver bars per class, with a class switch.
5. **Best race lap per car** (Bars, emphasis #213) and **driver scatter** (laps driven against best lap).
6. **The finish around #213**: the cars just ahead and behind, with derived gaps.
7. **Full classification table** per class (Segmented), with penalties marked.
8. **Class fastest laps and black-and-white flag log.**
9. **When lap data exists**: position-by-lap line chart (#213 highlighted), gap-to-leader chart, lap-time distribution (histogram per driver), pit-stop timeline (Gantt of in/out laps), and stint pace (rolling 5-lap average).
10. **What the data doesn't cover**: a callout.
11. **Sources**: LinkCards to every sheet.

## 5. Hand-off checklist for circuit bots
- [ ] Results folder found, and every MEC/class sheet downloaded (practice, qualifying, grid, provisional, official)
- [ ] Gmail and transcripts checked
- [ ] Live timing, Speedhive and Orbits checked for a lap chart
- [ ] CSV/JSON written and validated (lap sums, gaps)
- [ ] Page written, every derived figure labelled, missing data stated
- [ ] Report: Page link, #213 result (class pos, laps, best lap per driver), sources, gaps
