"""Media page: own photographs plus text-only links to West Racing galleries."""
import json, os
from build_common import *

HERE=os.path.dirname(__file__)
ROOT=os.path.abspath(os.path.join(HERE,"..",".."))
MANIFEST=json.load(open(os.path.join(ROOT,"data","media","manifest.json"),encoding="utf-8"))
LINKS=json.load(open(os.path.join(ROOT,"data","media","links.json"),encoding="utf-8"))

def credit_name(credit):
    return credit.split(":",1)[1].strip() if ":" in credit else credit

def photo_html(p, eager=False):
    f=p["files"]
    src=f"/media/{f['600']['file']}"
    variants=[f[s] for s in f if isinstance(f[s], dict) and "file" in f[s]]
    srcset=", ".join(f"/media/{v['file']} {v['width']}w" for v in sorted(variants, key=lambda v: v["width"]))
    w,h=f["1200"]["width"], f["1200"]["height"]
    cap=T(p["caption_en"])
    credit=T("Photo: {name}").format(name=credit_name(p["credit"]))
    cars=" ".join(p.get("cars") or [])
    feat=" featured" if p.get("featured") else ""
    badge=f'<span class="feat">{T("Featured")}</span>' if p.get("featured") else ""
    loading="eager" if eager else "lazy"
    priority=' fetchpriority="high"' if eager else ""
    decoding="auto" if eager else "async"
    sizes="(min-width: 80em) 46vw, 92vw" if p.get("featured") else "(min-width: 80em) 22vw, (min-width: 48em) 30vw, 46vw"
    return f'''<figure class="shot{feat}" data-cars="{E(cars)}" data-full="/media/{f['2400']['file']}" data-w="{f['2400']['width']}" data-h="{f['2400']['height']}" data-cap="{E(cap)}" data-credit="{E(credit)}">
<button type="button" class="shot-open">{badge}<img src="{src}" srcset="{srcset}" sizes="{sizes}" width="{w}" height="{h}" alt="{E(cap)}" loading="{loading}" decoding="{decoding}"{priority}></button>
</figure>'''

def gallery(photos, eager_first=False):
    ordered=sorted(photos, key=lambda p: (not p.get("featured"), p["id"]))
    bits=[]
    eager=eager_first
    for p in ordered:
        bits.append(photo_html(p, eager=eager))
        eager=False
    return f'<div class="gallery" data-gallery>{"".join(bits)}</div><p class="none-photos" hidden>{T("No photos of this car in this set.")}</p>'

def link_card(link):
    n=link.get("image_count")
    count=T("{n} photos").format(n=n) if n else "—"
    return f'''<a class="vita-card" href="{E(link["url"])}" target="_blank" rel="noopener"><span class="k">{T(link["title_en"])}</span><span class="count">{count}</span><span class="ext">{T("Opens the West Racing site")}</span></a>'''

def link_block(links):
    if not links: return ""
    cards="".join(link_card(l) for l in links)
    return f'''<div class="vita"><p class="kicker">{T("Official galleries on VITA CLUB (West Racing)")}</p><div class="vita-grid">{cards}</div></div>'''

def filters():
    return f'''<div class="filters" role="group" aria-label="{T("Filter photos")}"><button type="button" aria-pressed="true" data-filter="all">{T("All photos")}</button><button type="button" aria-pressed="false" data-filter="213">#213</button><button type="button" aria-pressed="false" data-filter="214">#214</button></div>'''

def media():
    by={}
    for p in MANIFEST["photos"]:
        by.setdefault(p["event"], []).append(p)
    rounds={r["round"]: r for r in LINKS["rounds"]}
    related=LINKS["related_events"][0]
    fuji=by["fuji-mec120-rd4-2026-12"]
    suzu=by["suzuka-final-2026-12"]
    sections=[]
    sections.append(f'''<section class="media-event" id="fuji-mec120-rd4-2026-12">
<div class="section-head"><div><p class="kicker">{T("12 Dec 2026")} · {T("Photo: {name}").format(name="Ross Ogilvie")}</p><h2>{T("MEC120 Rd.4 Fuji")}</h2></div><p>{T("{n} photos").format(n=len(fuji))}</p></div>
{gallery(fuji, eager_first=True)}
<p class="soon">{T("Official photos coming soon")}</p>
</section>''')
    sections.append(f'''<section class="media-event" id="suzuka-final-2026-12">
<div class="section-head"><div><p class="kicker">{T("6 Dec 2026")} · {T("Photo: {name}").format(name="Filip Zahradnik")}</p><h2>{T("Suzuka Final")}</h2></div></div>
{gallery(suzu)}
{link_block(related["links"])}
</section>''')
    for rd, anchor, date in ((3,"mec120-rd3","10–11 Oct 2026"),(2,"mec120-rd2","12–13 Sep 2026"),(1,"mec120-rd1","11–12 Jul 2026")):
        block=rounds[rd]
        sections.append(f'''<section class="media-event" id="{anchor}">
<div class="section-head"><div><p class="kicker">{T(date)}</p><h2>{T(block["event_en"])}</h2></div></div>
<p class="soon">{T("Photos coming soon")}</p>
{link_block(block["links"])}
</section>''')
    lightbox=f'''<dialog class="lightbox" aria-labelledby="lb-cap"><div class="lb-frame">
<button type="button" class="lb-close">{T("Close photo")}</button>
<button type="button" class="lb-prev" aria-label="{T("Previous photo")}">‹</button>
<img id="lb-img" alt="" width="2400" height="1800">
<button type="button" class="lb-next" aria-label="{T("Next photo")}">›</button>
<p id="lb-cap"></p><p id="lb-credit"></p>
</div></dialog>'''
    body=inner_hero("2026","Media","Photographs from the 2026 season, plus links to the official West Racing galleries.")+f'''
<div class="page-body media-page"><div class="container">
<p class="kicker media-label">{T("Photo galleries")}</p>
{filters()}
{"".join(sections)}
</div></div>
{lightbox}'''
    return page("Media · Shinkō1 Racing", body, "Media", path="/media")
