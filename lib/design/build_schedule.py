"""2027 VITA CLUB provisional national race schedule."""
import json
import os
from datetime import date

import build_common
from build_common import E, T, page, stats_strip

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATA = json.load(open(os.path.join(ROOT, "data", "schedule-2027.json"), encoding="utf-8"))
SERIES = {item["id"]: item for item in DATA["series"]}
MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def _parse(iso):
    y, m, d = (int(part) for part in iso.split("-"))
    return date(y, m, d)


def format_dates(start, end):
    a, b = _parse(start), _parse(end)
    if build_common.LANG == "ja":
        if a == b:
            return f"{a.year}年{a.month}月{a.day}日"
        if a.month == b.month:
            return f"{a.year}年{a.month}月{a.day}–{b.day}日"
        return f"{a.year}年{a.month}月{a.day}日–{b.month}月{b.day}日"
    if a == b:
        return f"{a.day} {MONTHS_EN[a.month - 1]} {a.year}"
    if a.month == b.month:
        return f"{a.day}–{b.day} {MONTHS_EN[a.month - 1]} {a.year}"
    return f"{a.day} {MONTHS_EN[a.month - 1]} – {b.day} {MONTHS_EN[b.month - 1]} {a.year}"


def series_name(series_id):
    item = SERIES[series_id]
    return item["name_ja"] if build_common.LANG == "ja" else item["name_en"]


def circuit_name(event):
    return event["circuit_ja"] if build_common.LANG == "ja" else event["circuit_en"]


def circuit_heading(event):
    name = E(circuit_name(event))
    if build_common.LANG == "ja" or event["circuit_ja"] == event["circuit_en"]:
        return name
    return f'{name}<span class="ja" lang="ja">{E(event["circuit_ja"])}</span>'


def series_heading(series_id):
    name = E(series_name(series_id))
    item = SERIES[series_id]
    if build_common.LANG == "ja" or item["name_ja"] == item["name_en"]:
        return name
    return f'{name}<span class="ja" lang="ja">{E(item["name_ja"])}</span>'


def event_note(event):
    return event["event_ja"] if build_common.LANG == "ja" else event["event_en"]


def round_label(event):
    if event["round"] is None:
        return T("Standalone")
    n = event["round"]
    return f"第{n}戦" if build_common.LANG == "ja" else f"Rd. {n:02d}"


def class_badges(event):
    bits = []
    if event["vita"]:
        label = "VITA" if event["vita"] == 1 else T("VITA · {n} races").format(n=event["vita"])
        bits.append(f'<span class="cls-badge vita">{E(label)}</span>')
    if event["vgranz"]:
        label = "v.Granz" if event["vgranz"] == 1 else T("v.Granz · {n} races").format(n=event["vgranz"])
        bits.append(f'<span class="cls-badge granz">{E(label)}</span>')
    if event["series"] == "mec120":
        bits.append(f'<span class="cls-badge mec">{E(T("MEC120"))}</span>')
    return "".join(bits)


def event_row(event, grouped=False):
    flags = []
    if event["vita"]:
        flags.append("vita")
    if event["vgranz"]:
        flags.append("vgranz")
    if event["series"] == "mec120":
        flags.append("mec120")
    note = event_note(event)
    series = ""
    if not grouped and series_name(event["series"]) not in {event["circuit_en"], event["circuit_ja"], circuit_name(event)}:
        series = f'<p class="sched-series">{series_heading(event["series"])}</p>'
    note_html = f'<p class="sched-note">{E(note)}</p>' if note else ""
    if build_common.LANG != "ja" and note and event["event_ja"] and event["event_ja"] != note:
        note_html += f'<p class="sched-note ja" lang="ja">{E(event["event_ja"])}</p>'
    highlight = " is-mec" if event["series"] == "mec120" else (" is-granz" if event["vgranz"] else "")
    return f'''<li class="sched-row{highlight}" data-event="{E(event["id"])}" data-flags="{" ".join(flags)}" data-series="{E(event["series"])}">
  <p class="sched-when"><span class="sched-round">{E(round_label(event))}</span><span class="sched-date">{E(format_dates(event["start"], event["end"]))}</span></p>
  <div class="sched-main">
    {series}
    <h3>{circuit_heading(event)}</h3>
    {note_html}
  </div>
  <p class="sched-classes">{class_badges(event)}</p>
</li>'''


def chrono_list():
    events = sorted(DATA["events"], key=lambda item: (item["start"], item["end"], SERIES[item["series"]]["order"], item["round"] or 0))
    rows = "".join(event_row(event) for event in events)
    return f'<ol class="sched-list" id="sched-chrono">{rows}</ol>'


def grouped_lists():
    blocks = []
    for series in sorted(DATA["series"], key=lambda item: item["order"]):
        events = [event for event in DATA["events"] if event["series"] == series["id"]]
        events.sort(key=lambda item: (item["start"], item["round"] or 0))
        rows = "".join(event_row(event, grouped=True) for event in events)
        vita = sum(event["vita"] for event in events)
        granz = sum(event["vgranz"] for event in events)
        meta = []
        if vita:
            meta.append(T("{n} VITA").format(n=vita) if vita != 1 else T("1 VITA"))
        if granz:
            meta.append(T("{n} v.Granz").format(n=granz) if granz != 1 else T("1 v.Granz"))
        blocks.append(
            f'''<section class="sched-group" data-series="{E(series["id"])}" aria-labelledby="series-{E(series["id"])}">
  <header class="sched-group-head">
    <h2 id="series-{E(series["id"])}">{series_heading(series["id"])}</h2>
    <p>{" · ".join(E(part) for part in meta)}</p>
  </header>
  <ol class="sched-list">{rows}</ol>
</section>'''
        )
    return f'<div class="sched-groups" id="sched-groups" hidden>{"".join(blocks)}</div>'


def controls():
    filters = [
        ("all", T("All")),
        ("vgranz", "v.Granz"),
        ("vita", "VITA"),
        ("mec120", "MEC120"),
    ]
    views = [
        ("date", T("By date")),
        ("series", T("By series")),
    ]
    filter_btns = "".join(
        f'<button type="button" data-filter="{key}" aria-pressed="{"true" if key == "all" else "false"}">{E(label)}</button>'
        for key, label in filters
    )
    view_btns = "".join(
        f'<button type="button" data-view="{key}" aria-pressed="{"true" if key == "date" else "false"}">{E(label)}</button>'
        for key, label in views
    )
    return f'''<div class="sched-controls" id="sched-controls">
  <div class="seg-wrap"><p class="label" id="filter-label">{E(T("Class"))}</p>
    <div class="seg" role="group" aria-labelledby="filter-label">{filter_btns}</div></div>
  <div class="seg-wrap"><p class="label" id="view-label">{E(T("View"))}</p>
    <div class="seg" role="group" aria-labelledby="view-label">{view_btns}</div></div>
  <p class="sched-count" id="sched-count" aria-live="polite"></p>
</div>'''


def schedule():
    src = DATA["source"]
    vita = src["vita_races"]
    granz = src["vgranz_races"]
    weekends = len(DATA["events"])
    series_n = len(DATA["series"])
    lead = T("Provisional national calendar for VITA and v.Granz. Updated {date}.").format(date=T("26 Dec 2026"))
    source = T("Source: {account}.").format(account=src["account"])
    stats = stats_strip([
        ("VITA", f'<span class="num">{vita}</span>', "races"),
        ("v.Granz", f'<span class="num">{granz}</span>', "races"),
        ("Weekends", f'<span class="num">{weekends}</span>', "listed meetings"),
        ("Series", f'<span class="num">{series_n}</span>', "circuits and championships"),
        ("Updated", f'<span class="num sched-updated">{E(src["updated_label"])}</span>', "26 Dec 2026"),
    ])
    body = f'''<section class="race-hero page-hero inverse" aria-labelledby="pg-h"><div class="container">
<div class="grid"><div class="head"><p class="kicker">{T("VITA CLUB · 2027")}</p><h1 id="pg-h">{T("2027 Race Schedule")}</h1>
<p class="summary">{E(lead)}<br>{E(source)}</p></div></div>{stats}</div></section>'''
    body += f'''
<div class="page-body sched-page"><div class="container">
  <p class="sched-provisional">{E(T("Provisional dates. Check each organiser's official announcement for the final calendar."))}</p>
  <p class="sched-ja-title" lang="ja">{E(src["title_ja"])} · {E(src["updated_label"])} 更新</p>
  {controls()}
  <div class="sched-board" id="sched-board" data-shown="{E(T("{n} meetings"))}" data-one="{E(T("1 meeting"))}">
    {chrono_list()}
    {grouped_lists()}
    <p class="sched-empty" id="sched-empty" hidden>{E(T("No races match this filter."))}</p>
  </div>
  <p class="panel-foot">{E(T("Race counts follow the published class marks: [2] means two races. The 27 Jun Fuji meeting is v.Granz only and has no round number on the source sheet."))}</p>
  <p class="panel-foot">{E(T("Final dates: please check each organiser's official announcement."))}</p>
</div></div>'''
    html = page(
        "2027 Race Schedule · Shinkō1 Racing",
        body,
        "2027 Race Schedule",
        desc="VITA CLUB 2027 provisional national race schedule for VITA and v.Granz.",
        path="/schedule",
    )
    return html.replace(
        '<script src="/js/ui.js" defer></script>',
        '<script src="/js/ui.js" defer></script>\n<script src="/js/schedule.js" defer></script>',
    )
