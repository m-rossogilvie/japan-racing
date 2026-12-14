# Motegi MEC120 2026 Rd.2 (race Sun 13 Sep 2026, quali Sat 12 Sep 2026)

Built 14 Dec 2026 to /workspace/race-dashboards/DASHBOARD-SPEC.md, matching fuji-mec120-2026-12-12/ (data.json, results.csv, driver_stints.csv, qualifying_vgranz.csv) plus the spec's optional laps.csv and pits.csv.

Only one MEC120 round is held at Motegi in 2026 (series calendar: Suzuka 11-12 Jul, Motegi 12-13 Sep, Okayama 10-11 Oct, Fuji 12 Dec).

## Extras beyond the Fuji layout (see data.json keys)
- qualifyingVITA + qualifying_vita.csv (VITA quali was a separate official sheet)
- practiceSessions213, penalties[], safetyCar[], notClassifiedObservation, entryNotes, unavailable[], lapDataNotes, grid.slots
- lap_sectors.csv (sector times, speed, passing time per lap), pit_lap_sectors_derived.csv (sector times of pit-flagged laps; NOT pit durations)

## Provenance
- The official result/quali/grid sheets are scanned images (OCR text is garbage). Their figures were transcribed by eye from the 200 dpi renders in raw/ and then checked by code against the per-car lap sheets (text layer): laps, on-track totals plus listed penalty seconds equal the official totals for all 43 rows; gaps and class order reconcile; all 43 quali best times and best-lap numbers match the quali lap sheets.
- Anything marked derived is calculated from published figures (avgLapSec_derived, gap_to_leader_sec, position_overall/class from cumulative times).
- raw/ holds every downloaded PDF, the text dumps, the rendered images and the Python scripts (parse_laps.py, quali_check.py, build_part1/2.py, build_all.py) that regenerate the files.
