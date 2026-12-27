import json, html, statistics, math, re, os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),"..",".."))
RD=os.environ.get("RACE_DATA", os.path.join(ROOT,"data","race-dashboards"))
VITA_QUALI=os.path.join(RD,"fuji-mec120-2026-12-12/qualifying-vita.json")
LANG="en"
JA={}
EN_IDS={}
def set_lang(lang):
    global LANG, JA, EN_IDS
    LANG=lang or "en"
    base=os.path.dirname(__file__)
    if not JA:
        p=os.path.join(base,"ja.json")
        if os.path.exists(p): JA=json.load(open(p,encoding="utf-8"))
        q=os.path.join(base,"en-ids.json")
        if os.path.exists(q): EN_IDS=json.load(open(q,encoding="utf-8"))
def T(s):
    if not s: return s
    if LANG=="ja": return JA.get(s, EN_IDS.get(s, s))
    return EN_IDS.get(s, s)
def clean_note(text):
    if text is None: return None
    text=str(text)
    drop=("bestLap'","'bestLap'","B/L column","VITA CLUB","pre-event post","left null","not in data.json")
    if any(k in text for k in drop): return None
    text=re.sub(r"\s*\(see [^)]+\)","",text)
    text=re.sub(r"\s*\[[Rr]uling[^\]]*\]","",text)
    text=text.strip(" ;")
    return text or None
E=lambda s: html.escape(str(s))
def sec(t):
    if not t: return None
    t=str(t).replace("’","'")
    if "'" in t:
        m,s=t.split("'"); return int(m)*60+float(s)
    return float(t)
def fmt(s):
    m=int(s//60); return f"{m}'{s-m*60:06.3f}"
def drv_name(n): return n.replace("三宅 陽大 (Haruto Miyake)","Haruto Miyake")
HEX=["#1f5f99","#c4620a","#2e7d32","#7b4fa0","#00838f","#8d6e00","#6d4c41","#455a64","#3949ab","#827717"]
RED="#fe0043"; INK="#030000"

RACE_ID={"rd1-suzuka":"2026-mec120-rd1-suzuka","rd2-motegi":"2026-mec120-rd2-motegi","rd3-okayama":"2026-mec120-rd3-okayama","rd4-fuji":"2026-mec120-rd4-fuji"}
ROUNDS=[
 dict(key="rd1-suzuka",folder="suzuka-mec120-2026-07-12",rd=1,circuit="Suzuka Circuit",ja="鈴鹿サーキット",date="Sun 12 Jul 2026",short="Suzuka",co="Kyle Wynne",cls_n=19),
 dict(key="rd2-motegi",folder="motegi-mec120-2026-09-13",rd=2,circuit="Mobility Resort Motegi",ja="モビリティリゾートもてぎ",date="Sun 13 Sep 2026",short="Motegi",co="Kyle Wynne",cls_n=21),
 dict(key="rd3-okayama",folder="okayama-mec120-2026-10-11",rd=3,circuit="Okayama International Circuit",ja="岡山国際サーキット",date="Sun 11 Oct 2026",short="Okayama",co="Kyle Wynne",cls_n=19),
 dict(key="rd4-fuji",folder="fuji-mec120-2026-12-12",rd=4,circuit="Fuji Speedway",ja="富士スピードウェイ",date="Sat 12 Dec 2026",short="Fuji",co="Haruto Miyake",cls_n=20)]
def load(r):
    d=json.load(open(f"{RD}/{r['folder']}/data.json"))
    if r["rd"]==4 and not d.get("qualifyingVITA"):
        v=json.load(open(VITA_QUALI,encoding="utf-8"))
        d["qualifyingVITA"]=[dict(pos=a,no=b,cls=c,best=t,bestLap=l) for a,b,c,t,l in v["rows"]]
        d["_vitaQualiDeleted"]=v["deletedLaps"]
    return d
for r in ROUNDS: r["d"]=load(r)

NAV=[("Home","/"),("Races","/races"),("2027 Race Schedule","/schedule"),("Season","/season"),("Drivers","/drivers"),("About","/about")]
def href(path):
    return ("/ja"+path) if LANG=="ja" and path!="/" else ("/ja" if LANG=="ja" and path=="/" else path)
def other_lang(path):
    if LANG=="ja":
        return path
    return "/ja" if path=="/" else "/ja"+path
def header(cur, path="/"):
    items="".join(f'<li><a href="{href(h)}"{" aria-current=\"page\"" if n==cur else ""}>{T(n)}</a></li>' for n,h in NAV)
    en=path; ja="/ja" if path=="/" else "/ja"+path
    return f'''<a class="skip" href="#main">{T("Skip to content")}</a>
<header class="site-header"><div class="container bar">
 <a class="brand" href="{href("/")}" aria-label="{T("Shinkō1 Racing home")}"><img src="/brand/option-b-compact.svg" alt="Shinkō1 Racing" width="210" height="40"></a>
 <nav class="nav" aria-label="{T("Main")}"><ul>{items}</ul></nav>
 <div class="lang" aria-label="{T("Language")}"><a href="{en}" {"aria-current=\"true\" " if LANG=="en" else ""}lang="en">EN</a><a href="{ja}" {"aria-current=\"true\" " if LANG=="ja" else ""}lang="ja">日本語</a></div>
 <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span>{T("Menu")}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5h16M2 10h16M2 15h16" stroke="currentColor" stroke-width="2"/></svg></button>
</div></header>
<div class="menu-sheet" id="menu" hidden>
 <div class="menu-panel" role="dialog" aria-modal="true" aria-label="{T("Menu")}">
  <button class="menu-btn menu-close" type="button"><span>{T("Close")}</span></button>
  <nav aria-label="{T("Main")}"><ul>{items}</ul></nav>
  <div class="lang menu-lang" aria-label="{T("Language")}"><a href="{en}" lang="en">EN</a><a href="{ja}" lang="ja">日本語</a></div>
 </div>
</div>'''
def footer(path="/"):
    return f'''<footer class="site-footer inverse"><div class="container grid">
 <div class="f-brand"><img src="/brand/option-b-compact.svg" alt="Shinkō1 Racing" width="190" height="36"><p>{T("Car #213 · West Racing v.Granz · MEC120 Japan 2026.")}<br>{T("The past informs, refines, and builds our future.")}</p></div>
 <div class="f-col"><h2>{T("Season")}</h2><ul><li><a href="{href("/races")}">{T("All races")}</a></li><li><a href="{href("/schedule")}">{T("2027 Race Schedule")}</a></li><li><a href="{href("/season")}">{T("Season summary")}</a></li><li><a href="{href("/drivers")}">{T("Drivers")}</a></li></ul></div>
 <div class="f-col"><h2>{T("Sources")}</h2><ul><li><a href="https://www.fsw.tv/motorsports/result/race2026.html">{T("Official results (fsw.tv)")}</a></li><li><a href="{other_lang(path)}">{T("日本語") if LANG=="en" else "English"}</a></li><li><a href="{href("/about")}">{T("About the team")}</a></li></ul></div>
 <p class="legal">{T("© 2026 Shinkō1. Results from official timing sheets; derived figures are marked.")}</p>
</div></footer>'''
SCRIPT="""<script>/* notes open on desktop, folded on phones */
const mq=matchMedia('(min-width:64em)');const f=()=>document.querySelectorAll('details.note').forEach((d,i)=>d.open=mq.matches||i===0);f();mq.addEventListener('change',f);</""" + """script>"""
def page(title, body, cur, desc="Shinkō1 Racing, Car #213, MEC120 2026.", path="/"):
    noto=""
    if LANG=="ja":
        noto='''<link rel="preload" href="/fonts/NotoSansJP-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/NotoSansJP-700.woff2" as="font" type="font/woff2" crossorigin>'''
    return f'''<!doctype html><html lang="{LANG}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(T(title))}</title><meta name="description" content="{E(T(desc))}">
<meta name="theme-color" content="#030000"><link rel="icon" href="/favicon.svg">
<link rel="preload" href="/fonts/Figtree.woff2" as="font" type="font/woff2" crossorigin>
{noto}<link rel="stylesheet" href="/css/tokens.css"><link rel="stylesheet" href="/css/site.css"></head>
<body>{header(cur, path)}<main id="main">{body}</main>{footer(path)}
<script src="/js/ui.js" defer></script>
</body></html>'''
def ph(what):
    return f'<div class="ph" role="note"><span class="ph-tag">{T("Placeholder")}</span><span>{T(what)}</span></div>'
def panel(cls, pid, idl, title, desc, body, foot=""):
    desc_html=f'<p>{T(desc)}</p>' if desc else ''
    foot_html=f'<p class="panel-foot">{T(foot)}</p>' if foot else ''
    return f'''<section class="panel {cls}" id="{pid}" aria-labelledby="{pid}-h"><div class="panel-head"><p class="id">{T(idl)}</p><h2 id="{pid}-h">{T(title)}</h2>{desc_html}</div>{body}{foot_html}</section>'''
def inner_hero(kicker, title, lead, extra=""):
    return f'''<section class="race-hero page-hero inverse" aria-labelledby="pg-h"><div class="container">
<div class="grid"><div class="head"><p class="kicker">{T(kicker)}</p><h1 id="pg-h">{T(title)}</h1>{f'<p class="summary">{T(lead)}</p>' if lead else ''}</div></div>{extra}</div></section>'''
def stats_strip(items):
    out=[]
    for i,(lab,val,sub) in enumerate(items):
        out.append(f'<div class="stat{" primary" if i==0 else ""}"><dt>{T(lab)}</dt><dd><span class="v">{val}</span><span class="s">{T(sub)}</span></dd></div>')
    return '<div class="stats"><dl>'+"".join(out)+'</dl></div>'
