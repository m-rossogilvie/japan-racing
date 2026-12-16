from build_common import *
def cpos(r): return r.get("classPos") or r.get("pos")
CLS="v.Granz Ama-Ama"
S=[]
for R in ROUNDS:
    d=R["d"]; me=[x for x in d["results"] if x["no"]==213][0]
    cl=[x for x in d["results"] if x["cls"]==CLS]
    q=[x for x in d["qualifyingVGranz"] if x["no"]==213][0]
    drv={drv_name(a):(b,c) for a,b,c in me["drivers"]}
    ross=drv["Ross Ogilvie"]; co=drv[R["co"]]
    cf=min(sec(x[2]) for r in cl for x in r["drivers"] if x[2])
    cfno=[r["no"] for r in cl for x in r["drivers"] if x[2] and sec(x[2])==cf][0]
    lead=max(x["laps"] for x in cl)
    qby={1:"Kyle Wynne",3:"Kyle Wynne",4:"Haruto Miyake"}.get(R["rd"])
    S.append(dict(R=R, entry=me["team"], pos=cpos(me) if me["classified"] else None, n=len(cl), laps=me["laps"], down=lead-me["laps"],
      q=q["classPos"], qt=q["best"], qby=qby, ross=ross, co=co, cf=cf, cfno=cfno, nv=len([x for x in d["results"] if x["cls"].startswith("VITA")])))
TOT=sum(s["laps"] for s in S); RL=sum(s["ross"][0] for s in S)
def res_txt(s): return f"P{s['pos']}" if s["pos"] else "NC"
IDS={1:"2026-mec120-rd1-suzuka",2:"2026-mec120-rd2-motegi",3:"2026-mec120-rd3-okayama",4:"2026-mec120-rd4-fuji"}
def dlink(s): return f"/races/{IDS[s['R']['rd']]}/dashboard"

# ---------------- HOME ----------------
def home():
    cards=""
    for s in S:
        R=s["R"]; latest=R["rd"]==4; c="latest" if latest else ("nc" if not s["pos"] else "")
        sub=T("of {n} · {laps} laps").format(n=s["n"], laps=s["laps"]) if s["pos"] else T("Not classified · {laps} laps").format(laps=s["laps"])
        cards+=f'''<li class="rcard {c}"><p class="when">{T("Round")} {R["rd"]} · {T(R["date"])}</p><h3><a href="{dlink(s)}">{T(R["circuit"])}</a></h3>
<p class="res"><b>{T(res_txt(s))}</b><span>v.Granz Ama-Ama<br>{sub}</span></p>
<dl class="facts"><dt>{T("Qualified")}</dt><dd>{T("P{n} in class").format(n=s["q"])}</dd><dt>{T("Drivers")}</dt><dd>{R["co"]}, Ross Ogilvie</dd><dt>{T("Entry")}</dt><dd>{E(s["entry"])}</dd></dl>
<span class="go">{T("Race dashboard →")}</span>{'<span class="tag chip213">'+T("Latest")+'</span>' if latest else ""}</li>'''
    Y=lambda p: 8+(p-1)/(20-1)*80; X=lambda i: 14+(i-1)*24
    svg=['<svg class="chart" width="100%" height="300" role="img" aria-labelledby="s-t"><title id="s-t">'+T("Class finishing position by round")+': '+", ".join(T(res_txt(s)) for s in S)+'</title>']
    for p in [1,5,10,15,20]: svg.append(f'<line x1="0" x2="100%" y1="{Y(p)}%" y2="{Y(p)}%" stroke="rgb(61 60 60 / .14)"/><text x="0" y="{Y(p)}%" dy="-6">P{p}</text>')
    for i,s in enumerate(S,1): svg.append(f'<text class="colhead" x="{X(i)}%" y="100%" dy="-2" text-anchor="middle">{T(s["R"]["short"])}</text>')
    svg.append(f'<line x1="{X(3)}%" y1="{Y(13)}%" x2="{X(4)}%" y2="{Y(12)}%" stroke="#fe0043" stroke-width="3"/>')
    for i,s in enumerate(S,1):
        p=s["pos"]
        if p: svg.append(f'<circle cx="{X(i)}%" cy="{Y(p)}%" r="7" fill="#fe0043" stroke="#f9f7f7" stroke-width="2"/><text class="lbl213 halo" x="{X(i)}%" y="{Y(p)}%" dy="-14" text-anchor="middle">P{p}</text>')
        else: svg.append(f'<text class="lbl213 halo" x="{X(i)}%" y="{Y(16)}%" text-anchor="middle">NC</text><line x1="{X(i)}%" x2="{X(i)}%" y1="{Y(14.6)}%" y2="{Y(17.4)}%" stroke="#3d3c3c" stroke-dasharray="2 3"/>')
    svg.append('</svg>')
    body=f'''
<section class="home-hero inverse" aria-labelledby="home-h">
 <span class="bignum" aria-hidden="true">213</span>
 <div class="container grid">
  <div class="copy">
   <p class="kicker">{T("2026 season · MEC120 Japan")}</p>
   <h1 id="home-h">{T("Four rounds. One car.")} <em>#213.</em></h1>
   <p class="lead">{T("Shinkō1 Racing's West Racing v.Granz in the MEC120 two-hour series at Suzuka, Motegi, Okayama and Fuji. Every result, from the official timing sheets.")}</p>
   <div class="cta"><a class="btn btn-primary" href="{dlink(S[3])}">{T("Fuji final: P12 →")}</a><a class="btn btn-ghost" href="{href("/races")}">{T("All races")}</a></div>
  </div>
  {stats_strip([("Best class finish","P12","Fuji · v.Granz Ama-Ama"),("Rounds",'<span class="num">4</span>',"MEC120 2026"),("Classified",'<span class="num">3</span>',"Motegi not classified"),("Race laps",f'<span class="num">{TOT}</span>',"Across four rounds"),("Best qualifying","P4","Fuji · 1'51.262")])}
 </div>
</section>
<section class="section" id="races" aria-labelledby="races-h"><div class="container">
 <div class="section-head"><div><p class="kicker">{T("Results")}</p><h2 id="races-h">{T("The season, round by round")}</h2></div><p>{T("Class position in v.Granz Ama-Ama. Open a round for the full race dashboard.")}</p></div>
 <div class="race-cards-wrap"><ol class="race-cards">{cards}</ol></div>
</div></section>
<section class="section home-end" aria-labelledby="sum-h"><div class="container season">
 <div class="panel"><div class="panel-head"><p class="id">{T("Season trend")}</p><h2 id="sum-h">{T("Class finish by round")}</h2><p>{T("Lower is better. Each classified round improved on the last.")}</p></div>{"".join(svg)}<a class="link-arrow" href="{href("/season")}">{T("Season summary →")}</a></div>
 <div class="panel car-card"><div class="panel-head"><p class="id">{T("The car")}</p><h2>{T("West Racing v.Granz #213")}</h2><p>{T("Entered with Circuit Orange Racing.")}</p></div>
  <dl><dt>{T("Series")}</dt><dd>{T("MEC120 · 120-minute endurance")}</dd><dt>{T("Class")}</dt><dd>v.Granz Ama-Ama</dd><dt>{T("Drivers")}</dt><dd>Ross Ogilvie, Kyle Wynne, Haruto Miyake</dd><dt>{T("Team")}</dt><dd>{T("Circuit Orange Racing (COR)")}</dd></dl>
  <a class="link-arrow" href="{href("/drivers")}">{T("Meet the drivers →")}</a></div>
</div></section>'''
    return page("Shinkō1 Racing · Car #213 · MEC120 2026",body,"Home", path="/")

# ---------------- RACES ----------------
def races():
    rows=""
    for s in S:
        R=s["R"]; c="latest" if R["rd"]==4 else ("nc" if not s["pos"] else "")
        rows+=f'''<li class="rrow {c}"><p class="when">{T("Round")} {R["rd"]}<br>{T(R["date"])}</p>
<h2><a href="{dlink(s)}">{T(R["circuit"])}</a><span class="ja" lang="ja">{R["ja"]}</span></h2>
<div class="mobile-facts"><p class="res"><b>{T(res_txt(s))}</b><span>{T("of {n} · {laps} laps").format(n=s["n"], laps=s["laps"]) if s["pos"] else T("Not classified · {laps} laps").format(laps=s["laps"])}</span></p>
<p class="cell"><span class="lbl">{T("Qualified")}</span>{T("P{n} in class").format(n=s["q"])}<span>{s["qt"]}</span></p>
<p class="cell"><span class="lbl">{T("Drivers")}</span>{R["co"]}, Ross Ogilvie<span>{E(s["entry"])}</span></p></div>
<span class="go">{T("Dashboard →")}<span class="vh"> {T(R["circuit"])}</span> <a class="photos-link" href="{href("/media")}#{ {1:"mec120-rd1",2:"mec120-rd2",3:"mec120-rd3",4:"fuji-mec120-rd4-2026-12"}[R["rd"]] }">{T("Photos")}</a></span></li>'''
    body=inner_hero("MEC120 Japan · 2026","The races",f"Four two-hour rounds, all in v.Granz Ama-Ama. Each dashboard covers both classes: v.Granz and VITA.")+f'''
<div class="page-body"><div class="container grid">
<div><div class="rlist-head" aria-hidden="true"><span>{T("Round")}</span><span>{T("Circuit")}</span><span>{T("Class result")}</span><span>{T("Qualified")}</span><span>{T("Drivers · entry")}</span><span></span></div>
<ol class="rlist">{rows}</ol>
<p class="panel-foot">{T("Class position in v.Granz Ama-Ama from the official race sheets. Motegi: printed below the finishers' line with no reason given on the sheet.")}</p></div>
<div>{ph("Other 2026 races (the v.Granz sprint rounds and Kyle Wynne's VITA races listed on the current site) aren't part of this rebuild yet. Add them here as a second list when their data is ready.")}</div>
</div></div>'''
    return page("The races · Shinkō1 Racing",body,"Races", path="/races")

# ---------------- SEASON ----------------
def season():
    trs=""
    for s in S:
        R=s["R"]
        down=T("−{n} laps").format(n=s["down"]) if s["down"] else T("lead lap")
        trs+=f'''<tr class="{"" if s["pos"] else "nc"}"><td><b>Rd.{R["rd"]} {T(R["short"])}</b><small>{T(R["date"])}</small></td><td class="res"><b>{T(res_txt(s))}</b><small>{T("of {n}").format(n=s["n"])}</small></td>
<td class="r">P{s["q"]}<small>{s["qt"]}</small></td><td class="r">{s["laps"]}<small>{down}</small></td>
<td class="opt">{R["co"]}<small>{T("{n} laps · {t}").format(n=s["co"][0], t=s["co"][1])}</small></td><td class="opt">{T("{n} laps").format(n=s["ross"][0])}<small>{T("best {t}").format(t=s["ross"][1])}</small></td><td class="r opt">{fmt(s["cf"])}<small>#{s["cfno"]}</small></td></tr>'''
    table=f'''<div class="table-wrap" tabindex="0" role="region" aria-label="{T("Season summary table")}"><table class="stable"><caption class="vh">{T("Car #213 round by round, v.Granz Ama-Ama")}</caption>
<thead><tr><th scope="col">{T("Round")}</th><th scope="col">{T("Class result")}</th><th scope="col" class="r">{T("Qualified")}</th><th scope="col" class="r">{T("Laps")}</th><th scope="col" class="opt">{T("Co-driver")}</th><th scope="col" class="opt">Ross Ogilvie</th><th scope="col" class="r opt">{T("Class fastest lap")}</th></tr></thead><tbody>{trs}</tbody></table></div>'''
    # dumbbell q vs finish, scale P1..P21
    M=21; px=lambda p: 2+(p-1)/(M-1)*92
    li=""
    for s in S:
        a=px(s["q"])
        if s["pos"]:
            b=px(s["pos"]); lo,hi=min(a,b),max(a,b)
            li+=f'<li><span class="k">{T(s["R"]["short"])}</span><span class="track"><span class="link" style="left:{lo:.2f}%;width:{hi-lo:.2f}%"></span><span class="q" style="left:{a:.2f}%"></span><span class="lab" style="left:{a:.2f}%">Q{s["q"]}</span><span class="f" style="left:{b:.2f}%"></span><span class="lab f2" style="left:{b:.2f}%">P{s["pos"]}</span></span></li>'
        else:
            li+=f'<li><span class="k">{T(s["R"]["short"])}</span><span class="track"><span class="q" style="left:{a:.2f}%"></span><span class="lab" style="left:{a:.2f}%">Q{s["q"]}</span><span class="ncl" style="left:96%">{T("NC")}</span></span></li>'
    dumb=f'<div class="scale" aria-hidden="true">'+"".join(f'<span style="left:{px(p):.2f}%">P{p}</span>' for p in [1,5,10,15,20])+f'</div><ol class="bars dumb" aria-label="{T("Class qualifying and finishing position by round")}">{li}</ol><p class="key"><span><i class="q"></i>{T("Qualified (class)")}</span><span><i class="f"></i>{T("Finished (class)")}</span></p>'
    # laps share
    sh=""
    for s in S:
        co,ro=s["co"][0],s["ross"][0]; tot=co+ro; mx=max(x["laps"] for x in S)
        sh+=f'<li><span class="k">{T(s["R"]["short"])}</span><span class="track"><span class="seg1" style="flex:0 0 calc({ro/mx*86:.2f}% - 2px)" title="Ross Ogilvie {ro} laps">{ro}</span><span class="seg2" style="flex:0 0 calc({co/mx*86:.2f}% - 2px)" title="{s["R"]["co"]} {co} laps">{co}</span><span class="tot">{tot}</span></span></li>'
    share=f'<ol class="bars stack share" aria-label="{T("Laps by driver per round")}">{sh}</ol><p class="key"><span><i class="ross"></i>Ross Ogilvie</span><span><i class="co"></i>{T("Co-driver (Kyle Wynne Rd.1–3, Haruto Miyake Rd.4)")}</span></p>'
    # pace: % over class fastest
    pc=""; mxp=8
    for s in S:
        rp=(sec(s["ross"][1])/s["cf"]-1)*100; cp=(sec(s["co"][1])/s["cf"]-1)*100
        a=cp/mxp*90; b=rp/mxp*90
        pc+=f'<li><span class="k">{T(s["R"]["short"])}</span><span class="track"><span class="link" style="left:{a:.2f}%;width:{b-a:.2f}%"></span><span class="q" style="left:{a:.2f}%"></span><span class="lab" style="left:{a:.2f}%">+{cp:.1f}%</span><span class="f" style="left:{b:.2f}%;border-radius:0"></span><span class="lab f2" style="left:{b:.2f}%">+{rp:.1f}%</span></span></li>'
    pace=f'<div class="scale" aria-hidden="true">'+"".join(f'<span style="left:{v/mxp*90:.2f}%">{"0" if v==0 else "+"+str(v)}%</span>' for v in [0,2,4,6,8])+f'</div><ol class="bars dumb" aria-label="Best lap as percentage over the class fastest lap">{pc}</ol><p class="key"><span><i class="ross"></i>Ross Ogilvie</span><span><i class="q"></i>Co-driver</span></p>'
    best=min(s["pos"] for s in S if s["pos"])
    body=inner_hero("MEC120 Japan · 2026","Season summary","Car #213 across the four rounds: results, qualifying, who drove what and how the pace moved.",stats_strip([("Best class finish",f"P{best}","Fuji · Round 4"),("Classified",'<span class="num">3 / 4</span>',"Motegi not classified"),("Race laps",f'<span class="num">{TOT}</span>',"All rounds"),("Ross Ogilvie",f'<span class="num">{RL}</span>',f"laps · {RL/TOT*100:.0f}% of the car's total"),("Best qualifying","P4","Fuji · 1'51.262")]))+f'''
<div class="page-body"><div class="container grid">
{panel("","standings","Standings","Series points",None,ph("MEC120 series points and championship standings aren't in the source data (only race, qualifying and grid sheets were collected). Add the official standings table here when it's published."))}
{panel("","rounds","Round by round","Results at a glance","Class position is within v.Granz Ama-Ama. Laps down are to the class winner.",table,"Class fastest lap = quickest driver best lap in the class on the race sheet (derived).")}
{panel("c-6a","qf","Qualifying vs finish","Where #213 started and ended","Hollow = qualified in class, red = finished in class.",dumb,"Fuji: started from the back of the class grid after a stewards-approved tyre change.")}
{panel("c-6b","share","Driver split","Laps per driver, each round",T("Ross's share of the driving went from {a} laps at Suzuka to {b} at Fuji.").format(a=S[0]["ross"][0], b=S[3]["ross"][0]),share)}
{panel("","pace","Pace","Best lap against the class fastest","Each driver's best race lap, as a percentage over the quickest lap in the class that day. Lower is better.",pace,"Percentages are derived from the official race sheets. Different circuits, so compare the gap, not the lap times.")}
</div></div>'''
    return page("Season summary · Shinkō1 Racing",body,"Season", path="/season")

# ---------------- DRIVERS ----------------
def drivers():
    def rtable(rows, cols):
        th="".join(f'<th scope="col"{" class=\"r\"" if i>0 else ""}>{T(c)}</th>' for i,c in enumerate(cols))
        tr="".join("<tr>"+"".join(f'<td{" class=\"r\"" if i>0 else ""}>{v}</td>' for i,v in enumerate(r))+"</tr>" for r in rows)
        return f'<div class="table-wrap"><table class="stable"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'
    ross_rows=[[f'<b>Rd.{s["R"]["rd"]} {s["R"]["short"]}</b>', s["ross"][0], s["ross"][1], f'+{(sec(s["ross"][1])/s["cf"]-1)*100:.1f}%'] for s in S]
    kyle=[s for s in S if s["R"]["co"]=="Kyle Wynne"]
    kyle_rows=[[f'<b>Rd.{s["R"]["rd"]} {s["R"]["short"]}</b>', s["co"][0], s["co"][1], (f'{s["qt"]} · P{s["q"]}' if s["qby"]=="Kyle Wynne" else '<span title="'+T("not stated on the sheet")+'">n/s</span>')] for s in kyle]
    h=S[3]
    cards=f'''
<article class="dcard lead-driver"><p class="role">{T("Driver · all four rounds")}</p><h2>Ross Ogilvie</h2>
<div class="ph photo" role="note"><span class="ph-tag">{T("Placeholder")}</span><span>{T("Driver photo")}</span></div>
<dl class="mini"><div><dt>{T("Rounds")}</dt><dd>4</dd></div><div><dt>{T("Race laps")}</dt><dd>{RL}</dd></div><div><dt>{T("Share")}</dt><dd>{RL/TOT*100:.0f}%</dd></div></dl>
<p class="bio">{T("Drove Car #213 in every MEC120 round of 2026, sharing with Kyle Wynne at Suzuka, Motegi and Okayama and with Haruto Miyake at Fuji.")}</p>
{ph("Short bio: background, licence, racing history (not in the source data)")}
{rtable(ross_rows,["Round","Laps","Best","vs class fastest"])}</article>
<article class="dcard"><p class="role">{T("Co-driver · Rounds 1–3")}</p><h2>Kyle Wynne</h2>
<div class="ph photo" role="note"><span class="ph-tag">{T("Placeholder")}</span><span>{T("Driver photo")}</span></div>
<dl class="mini"><div><dt>{T("Rounds")}</dt><dd>3</dd></div><div><dt>{T("Race laps")}</dt><dd>{sum(s["co"][0] for s in kyle)}</dd></div><div><dt>{T("Set quali")}</dt><dd>{T("2 of 3")}</dd></div></dl>
<p class="bio">{T("Ross's MEC120 co-driver at Suzuka, Motegi and Okayama. Also races a VITA-01 #213 for Circuit Orange Racing in the Suzuka Champion Cup and Fuji Champion Race Series.")}</p>
{ph("Short bio (not in the source data)")}
{rtable(kyle_rows,["Round","Laps","Best","Qualifying"])}
<p class="panel-foot">{T("Qualifying = the car's time where the sheet names Kyle as the driver who set it. n/s = Motegi sheet doesn't name the qualifying driver.")}</p></article>
<article class="dcard"><p class="role">{T("Co-driver · Round 4")}</p><h2>Haruto Miyake<span class="ja" lang="ja">三宅 陽大</span></h2>
<div class="ph photo" role="note"><span class="ph-tag">{T("Placeholder")}</span><span>{T("Driver photo")}</span></div>
<dl class="mini"><div><dt>{T("Rounds")}</dt><dd>1</dd></div><div><dt>{T("Race laps")}</dt><dd>{h["co"][0]}</dd></div><div><dt>{T("Qualified")}</dt><dd>P{h["q"]}</dd></div></dl>
<p class="bio">{T("Shared Car #213 with Ross at the Fuji final. Qualified it fourth in class with a 1'51.262, then drove {driven} of its {laps} race laps.").format(driven=h["co"][0], laps=h["laps"])}</p>
{ph("Short bio (not in the source data)")}
{rtable([[f'<b>Rd.4 Fuji</b>', h["co"][0], h["co"][1], f'{h["qt"]} · P{h["q"]}']],["Round","Laps","Best","Qualifying"])}</article>'''
    body=inner_hero("Car #213 · 2026","Drivers","One owner-driver, two co-drivers across the four MEC120 rounds. Lap counts and best laps are from the official race sheets.")+f'''
<div class="page-body"><div class="container"><div class="race-cards-wrap"><div class="drivers">{cards}</div></div></div></div>'''
    return page("Drivers · Shinkō1 Racing",body,"Drivers", path="/drivers")

# ---------------- ABOUT ----------------
def about():
    body=inner_hero("About","Shinkō1 Racing","The racing side of Shinkō1: one West Racing v.Granz, Car #213, entered with Circuit Orange Racing in the 2026 MEC120 series in Japan.")+f'''
<section class="band-quote" aria-label="{T("Brand line")}"><div class="container"><p class="quote">{T("Belief in what we do. Emerging, rising, new origins.")}<span class="ja" lang="ja">{T("新興1 · Shinkō")}</span></p></div></section>
<div class="page-body"><div class="container grid">
<section class="panel c-7" aria-labelledby="who-h"><div class="panel-head"><p class="id">{T("Who we are")}</p><h2 id="who-h">{T("Born from a passion to create")}</h2></div>
<div class="prose"><p class="lead">{T("Shinko1 is born from a passion to create, to make a difference and help shape the future.")}</p>
<p>{T("We have faith and belief in what we do, in what we produce, and in the power it has to change the world. Our thinking is grounded in experience and knowledge, yet always focused on what comes next. The past informs, refines, and builds our future.")}</p></div>
<div style="margin-top:var(--space-5)">{ph("Why Shinkō1 races: a short paragraph in Ross's words")}</div></section>
<section class="panel car-card c-5" aria-labelledby="car-h"><div class="panel-head"><p class="id">{T("The car")}</p><h2 id="car-h">{T("West Racing v.Granz #213")}</h2></div>
<dl class="facts-list"><dt>{T("Car")}</dt><dd>West Racing v.Granz</dd><dt>{T("Number")}</dt><dd>#213</dd><dt>{T("Entered with")}</dt><dd>{T("Circuit Orange Racing (COR)")}</dd>
<dt>{T("Entry names")}</dt><dd>KATANA1 with COR ({T("Rd.1")}) · shinko1 with COR ({T("Rd.2–4")})</dd><dt>{T("Series")}</dt><dd>{T("MEC120 Minutes Endurance Challenge, 2026")}</dd><dt>{T("Class")}</dt><dd>v.Granz Ama-Ama</dd>
<dt>{T("Drivers")}</dt><dd>Ross Ogilvie, Kyle Wynne, Haruto Miyake</dd></dl>
<div style="margin-top:var(--space-5)">{ph("Car photo and technical specification (engine, weight, tyres) — not in the source data")}</div></section>
<section class="panel c-6a" aria-labelledby="how-h"><div class="panel-head"><p class="id">{T("How this site is made")}</p><h2 id="how-h">{T("From the timing sheets")}</h2></div>
<ol class="steps"><li><span><b>{T("Official sheets")}</b>{T("Results, qualifying and grid sheets from each circuit's official results pages.")}</span></li>
<li><span><b>{T("Transcribed and checked")}</b>{T("Lap counts, gaps and best laps are checked against the published total times.")}</span></li>
<li><span><b>{T("Derived figures are marked")}</b>{T("Class grids, places gained and percentages are calculated, and footnoted where they appear.")}</span></li>
<li><span><b>{T("Japan time")}</b>{T("Session times are in Japan Standard Time (JST).")}</span></li></ol></section>
<section class="panel c-6b" aria-labelledby="team-h"><div class="panel-head"><p class="id">{T("Team & partners")}</p><h2 id="team-h">{T("The people behind #213")}</h2></div>
{ph("Team and crew at Circuit Orange Racing (names and roles)")}<div style="margin-top:var(--space-4)">{ph("Partners and sponsors (logos), and a contact link")}</div></section>
</div></div>'''
    return page("About · Shinkō1 Racing",body,"About", path="/about")

if __name__=="__main__":
    home(); races(); season(); drivers(); about()
    for s in S: print(s["R"]["short"], res_txt(s), s["n"], s["q"], s["qt"], s["laps"], s["down"], s["ross"], s["co"], fmt(s["cf"]), s["cfno"], "VITA rows", s["nv"])
