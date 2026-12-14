# Race dashboard design brief: Option A hero chart and chart selector

Status: design brief only. Nothing here is built or deployed on the site yet.
Reference prototype (a Grok Page, neon look, for behaviour only): https://cursor.com/canvas/store-576752b2-3cc7-498d-a043-ab668a856689/b3b834f4-8bae-48d8-aac7-79b8fe62ceae
First dataset: Fuji MEC120 Rd.4, Sat 12 Dec 2026, `data/race-dashboards/fuji-mec120-2026-12-12/`. The extraction recipe is in `docs/DASHBOARD-SPEC.md`.

## 0. Where this goes (read first)
- `main` currently holds only `README.md`. The site's code (Node server, `server.js`, `lib/render.js`, `lib/i18n.js`, `public/css/site.css`, `data/season.json`, `data/results.json`) is on branch `cursor/japan-season-site-9ecd` (open PR #1 into `main`). Build this on top of that code, after PR #1 lands or branching from it. This branch (`race-dashboards-data`) carries the data and docs only.
- The site is a dependency-free Node server with no build step. English is at `/`, Japanese at `/ja/...`. So: no chart library, no framework. Render the charts as **server-rendered inline SVG plus a small vanilla JS file** (`public/js/race-chart.js`, in the style of the existing `public/js/*.js`). The server reads the JSON in `data/race-dashboards/<event>/` the same way it reads `data/results.json`.
- Suggested routes: `/races/fuji-mec120-2026-12-12` and `/ja/races/fuji-mec120-2026-12-12`, linked from the existing results area.

## 1. Brand: follow the existing Shinkō1 kit, not the prototype's neon
The prototype is dark with neon red, cyan and glow. **Do not copy that look.** Use the site's own kit (tokens in `public/css/site.css`):
- **Type:** Figtree (300, 500, 700; already self-hosted in `public/fonts`). Japanese falls back through the site's `--sans` stack (Hiragino, Noto Sans JP). The kanji mark 新興 sits in Noto Serif JP 600 exactly as the site does it. Numbers (positions, lap counts, times) use Figtree 700 with tabular numerals; no monospace.
- **Colour:** ink `#030000`, charcoal `#3D3C3C`, paper `#F9F7F7`, red `#FE0043` (`--red`). Nothing else. No cyan, no green/orange gain-loss colours, no gradients, no glow, no drop shadows.
- **Newspaper layout:** hairline rules, small-caps kicker labels (the site's `.kicker` / `.section-kicker` pattern), a headline sentence above the chart and a caption and source line below it, like a results page in a paper. The chart sits on paper (or on the site's ink panel if the surrounding section is ink), never in a rounded neon card.
- **Reuse the site's components** for controls and tables: the segmented control (`.seg`) for the class switch and chart selector, `.sheet` for the classification table, and the existing section and kicker styles.
- **Translating "glow" into the brand:** #213 is the only red thing on the chart. Rivals are charcoal at 35% opacity with a 1.5 px line. #213 is solid `#FE0043`, 4 px, round caps, with a red flag label (a filled red rectangle with white Figtree 700 text) that travels with the dot. The idea of "glowing" becomes weight and a single saturated colour.

## 2. Data used
All from `data.json` (derived fields are marked ⟂ and explained in section 6).
- `results[]`: `cls` (class), `pos` (class position, null = not classified), `no`, `team`, `laps`, `total`, `totalSec`, `gap`, `kmh`, `drivers[] = [name, lapsDriven, bestLap]`, `note` (penalty text).
- `qualifyingVGranz[]`: `pos` (overall v.Granz), `classPos` ⟂ (position within class), `no`, `cls`, `best`, `bestLap` (the lap the best was set on).
- `grid`: grid rule note. The v.Granz grid is the qualifying order with #213 moved to last by the stewards' ruling (tyre change).
- `fastestLaps[]`, `blackWhiteFlags[]`, `qualiNotes[]`, `practice213`, `sources`.
- Not available for this race, and **must not be drawn or estimated**: lap-by-lap times, position per lap, gap to leader per lap, pit in/out laps, stint order. If a later event has `laps.csv` / `pits.csv` (see the spec), the chart gains real per-lap data and the "motion is animation only" caption is replaced.

## 3. Hero chart (Option A): race replay bump chart
**What it shows:** every car in the chosen group as a line across three real snapshots: **Qualifying → Grid → Finish** (JA: 予選 → グリッド → 決勝). Position is the vertical axis (P1 at top). #213 is the highlighted line.

**Geometry** (viewBox 460 wide; height = 62 + rows × 22 + 22; columns at x = 92, 230, 368; row y = 62 + (place − 1) × 22):
- Each car is one path: two cubic Béziers, one per segment, with horizontal control handles at the segment's mid-x. A dot at parameter u is at x = x0 + (x1 − x0)(1.5u − 1.5u² + u³), y = y0 + (y1 − y0)(3u² − 2u³).
- Left labels "P{qualifying place} #{no}" right-aligned at x = 78; right labels "#{no} P{finish place}" (or "NC") at x = 382. Column headers 予選/QUALI, グリッド/GRID, 決勝/FINISH with a dotted vertical guide; the current column's guide is solid ink.
- Cars not classified show "NC" (JA: 規定周回未達), drawn below the classified cars, ordered by laps completed.

**Animation:**
- Auto-plays once when the chart scrolls into view. Total 7 s. Time t runs 0 → 2 (stage 0→1, then 1→2). Within each stage: 12% hold, 76% travel (linear in u; the Bézier supplies the easing), 12% hold.
- Rivals' trails draw behind the dots at 42% opacity; #213's trail is full opacity. The trail is the path sampled up to the dot (14 samples per segment), so the line and dot never disagree.
- Header readout, top left: the stage name; top right: "#213 class place P{n}" updating live as the dot moves (rounded interpolated place).
- The finish labels fade in at t > 1.6. A small note "sent to the back" (JA: 最後尾へ) appears by #213 near the grid column.
- **Replay** button re-runs from t = 0. **Reduced motion:** jump straight to t = 2 (final state), no animation. No looping; no autoplay on re-render.

**#213 highlight:** always on, in every group where #213 is present. Red `#FE0043`, 4 px, 6 px dot with a slow opacity pulse (1 → 0.55 → 1, 1.2 s) only when motion is allowed; it is drawn last (on top). The red flag label follows the dot. In the Pro-Ama group (where #213 is absent) no car is red; the followed car takes the ink colour.

**Tap to follow:** tapping (or clicking) a car number on either side selects that car. The followed car is drawn in ink `#030000` at 3 px with a charcoal flag label and sits above the rivals but below #213. Tapping again deselects. The readout shows the followed car if #213 is not in the group. The tap target is at least 44 px tall (extend the invisible hit-rect to the full row width).

**Class switch:** a segmented control with three options: **Ama-Ama** (default), **Pro-Ama**, **All v.Granz** (JA: アマアマ / プロアマ / v.Granz全体). Switching re-renders and replays. VITA classes are out of scope for this chart (the qualifying sheet used here is v.Granz only).

## 4. Chart selector
A segmented control above the hero area; on phones where it will not fit in one row it becomes a native `<select>`. The default is **A**. The group switch (section 3) applies to every view. Views, in order:
1. **A · Race replay** (hero, default): section 3.
2. **B · Timing tower** (タイミングタワー): leaderboard that re-sorts between Qualifying / Grid / Finish with a 1 s transition. Rows: position block, #number, team, laps or qualifying time, and ▲/▼ places gained/lost at Finish ⟂. #213 row has a red left rule and a red position block.
3. **C · Place starburst** (順位スターバースト): radial chart; one spoke per car in qualifying order; rim = P1, centre = last. Hollow dot = qualifying place, solid dot = current stage; tap a spoke for a detail line.
4. **D · Mover board** (順位変動): diverging bars of places gained/lost from grid to finish ⟂, biggest mover first, NC cars listed separately and left out of the bars.
5. **E · Laps per driver** (ドライバー別周回数): horizontal bars per car in finish order, split into one segment per driver (laps driven), tap a row to read each driver's laps and best lap. Segment order follows the sheet's driver order, **not** stint order.
6. **F · Best lap per car** (ベストラップ): bars of the gap to the fastest car's best; each car's value is its quickest driver's best.
7. **G · Lap-time scatter** (ラップタイム散布図): x = laps driven, y = best lap, one dot per driver (laps slower than 2'05 are off the chart, with a count shown). #213's two dots are red and labelled.
All of B to G follow the same brand rules as section 1 (no neon).

## 5. Mobile behaviour
- Design at 375 px first. The chart is `width: 100%` with a fixed viewBox, `max-width: 640px` and centred on wider screens; text inside the SVG is at least 11 px rendered (so labels are 12–13 px in viewBox units at 460 wide).
- Long groups (All v.Granz, 34 cars) make the chart tall (about 830 px). That is fine; do not shrink row height below 22 px. No horizontal scrolling anywhere (the site's iOS overflow rules in `site.css` apply).
- Controls wrap to two rows; selector and Replay are at least 44 px tall.
- Taps, not hover, drive every interaction. Nothing may depend on hover.
- Respect `prefers-reduced-motion`. Keep the page stable while the chart animates (reserve the SVG height up front, no layout shift).

## 6. Derived figures and how they are labelled
Every derived number carries the word "derived" (JA: 算出値) in the caption or tooltip for the view that shows it; none is presented as official.
- **Class qualifying place** (`classPos`): rank within class from the qualifying sheet order. Derived.
- **Grid place** within the group: the qualifying order with #213 moved to last, per the stewards' ruling on the official qualifying and grid sheets. Derived from those sheets.
- **Places gained or lost** (▲/▼, mover board, "+8"): grid place minus finish place, within the group. Derived. NC cars have none.
- **All v.Granz finish order:** classified cars ranked by laps (more first), then total time; NC cars after, by laps. Derived, because the sheet ranks Pro-Ama and Ama-Ama separately.
- **Gaps to fastest** (view F), **margins between cars** (for example 0.086 s from #213 to #18): from total times. Derived.
- **Not drawn:** anything per lap, pit stops, stint order. State this in the page footer: "Fuji published no lap chart for this race."
Standard caption under the hero chart (EN): "Source: official MEC120 Rd.4 result, qualifying and grid sheets, Fuji Speedway, 12 Dec 2026. Motion between the three stages is animation; there is no lap-by-lap data. Grid places and places gained are derived."

## 7. Japanese (language switch)
Every label, caption, button, tooltip, aria-label and number format needs a Japanese equivalent served at `/ja/...` and wired into `lib/i18n.js` like the existing UI strings. The language switch must keep the chart state (group and view) via the URL query string. Provisional JA, to be reviewed by the Japanese Localisation bot before release:
| EN | JA |
|---|---|
| Qualifying / Grid / Finish | 予選 / グリッド / 決勝 |
| Replay | リプレイ |
| Class place | クラス順位 |
| Gained / lost (derived) | 獲得／失った順位（算出値） |
| Laps | 周回 |
| Best lap | ベストラップ |
| Fastest lap | ファステストラップ |
| Not classified (NC) | 規定周回未達 |
| Sent to the back | 最後尾へ |
| Group: Ama-Ama / Pro-Ama / All v.Granz | クラス：アマアマ / プロアマ / v.Granz全体 |
| Chart view | グラフ表示 |
| Laps per driver | ドライバー別周回数 |
| Official result | 公式結果 |
| Derived | 算出値 |
| Motion is animation; no lap-by-lap data | 動きはアニメーションです。周回ごとのデータはありません |
- Team names and driver names are shown as printed on the official sheet (in Japanese on `/ja/`, with the sheet's romanisation where it exists on `/`). Haruto Miyake is 三宅 陽大. Do not translate team names.
- Times stay in the sheet's format (1'51.262); use "2:01'47.106" style for totals in both languages. JST labels on any clock times.

## 8. Acceptance checklist
- [ ] Looks like the rest of the site: Figtree, ink/charcoal/paper/red only, newspaper rules and kickers, kanji mark intact. No neon, no glow, no gradient.
- [ ] A is the default view; B to G reachable from the selector; group switch works on all of them.
- [ ] #213 is the only red element on the hero chart; tap-to-follow works on a phone.
- [ ] Replay works; reduced motion shows the final state.
- [ ] EN and JA both complete; the language switch keeps view and group.
- [ ] Every derived figure labelled; no per-lap, pit or stint data anywhere.
- [ ] 375 px wide: no horizontal scroll, labels readable, taps at least 44 px.
- [ ] `npm run check` passes; deploy only on Ross's go-ahead, via PR.
