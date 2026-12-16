from build_common import *
import csv
FAM={"vgranz":("v.Granz",["v.Granz Pro-Ama","v.Granz Ama-Ama"]),"vita":("VITA",["VITA Pro-Ama","VITA Ama-Ama"])}
def cpos(r): return r.get("classPos") or r.get("pos") or 999
def csv_notes(R):
    p=f"{RD}/{R['folder']}/results.csv"; out={}
    if not os.path.exists(p): return out
    for row in csv.DictReader(open(p,encoding="utf-8")):
        n=(row.get("note") or "").strip()
        if n: out[int(row["no"])]=re.sub(r"^\*\d+\s*","",n).split("; printed")[0]
    return out

def state_href(R, f, g, car_no=None):
    base=f"/races/{RACE_ID[R['key']]}/dashboard"
    slug={"Ama-Ama":"ama","Pro-Ama":"pro","All":"all"}[g]
    q=["class="+("vita" if f=="vita" else "vgranz"), "group="+slug]
    if car_no: q.append("car="+str(car_no))
    return href(base+"?"+"&".join(q))

def dash(R, fam, group, car=None):
    d=R["d"]
    def is_cor(r):
        return re.sub(r"\s","",(r.get("team") or "")).lower().startswith("circuitorange")
    def class_rows(f):
        return [r for r in d["results"] if r.get("cls") in FAM[f][1]]
    asked=None
    if car not in (None,""):
        try: asked=int(str(car).lstrip("#"))
        except ValueError: asked=None
    if fam not in FAM:
        in_vita=asked and any(r["no"]==asked for r in class_rows("vita"))
        in_vg=asked and any(r["no"]==asked for r in class_rows("vgranz"))
        fam="vita" if in_vita and not in_vg else "vgranz"
    roster=sorted(class_rows(fam), key=lambda r: r["no"])
    if asked not in {r["no"] for r in roster}: asked=None
    def default_no(rows):
        nums=[r["no"] for r in rows]
        if fam=="vgranz" and 213 in nums: return 213
        cor=sorted(r["no"] for r in rows if is_cor(r))
        return cor[0] if cor else sorted(nums)[0]
    focus=asked if asked is not None else default_no(roster)
    focus_row=next(r for r in roster if r["no"]==focus)
    famname,fcls=FAM[fam]
    classes=fcls if group=="All" else [f"{famname} {group}"]
    res=[r for r in d["results"] if r["cls"] in classes]
    fin=[r for r in res if r["classified"]]; nc=[r for r in res if not r["classified"]]
    if group=="All": fin.sort(key=lambda r:(-r["laps"], r.get("totalSec") or 1e9))
    else: fin.sort(key=cpos)
    pos={r["no"]:i+1 for i,r in enumerate(fin)}
    for i,r in enumerate(nc): pos[r["no"]]=len(fin)+1+i
    qsrc=d.get("qualifyingVGranz" if fam=="vgranz" else "qualifyingVITA",[])
    q=sorted([x for x in qsrc if x["cls"] in classes], key=lambda x:x["pos"])
    qpos={x["no"]:i+1 for i,x in enumerate(q)}
    order=[x["no"] for x in q]; moved=None
    if fam=="vgranz" and R["rd"]==4 and 213 in order:
        order.remove(213); order.append(213); moved=213
    for r in res:
        if r["no"] not in order: order.append(r["no"])
    grid={n:i+1 for i,n in enumerate(order)}
    in_view=any(r["no"]==focus for r in res)
    chart_focus=focus if in_view else None
    if chart_focus is not None:
        me={chart_focus} if chart_focus==213 else set()
        em=set() if chart_focus==213 else {chart_focus}
    else:
        me={213} if fam=="vgranz" and any(r["no"]==213 for r in res) else set()
        em=set() if fam=="vgranz" else {r["no"] for r in res if is_cor(r)}
    hl=me|em; ink=fam=="vita"
    colour={}; shape={}; k=0
    for r in res:
        n=r["no"]
        if n==213: colour[n]=RED; shape[n]="c"
        elif n in em: colour[n]=INK; shape[n]="c"
        else: colour[n]=HEX[k%10]; shape[n]="c" if k<10 else "s"; k+=1
    def mk(n):
        base="me" if n in me else ("em" if n in em else "")
        if chart_focus is not None and n==chart_focus: base=(base+" focus").strip()
        return base
    def best(r): return min([sec(x[2]) for x in r["drivers"] if x[2]], default=None)
    lead=fin[0]
    hl_sorted=sorted(hl,key=lambda n:pos[n])
    ncs={r["no"] for r in nc}
    def fin_code(n):
        return "NC" if n in ncs else f"P{pos[n]}"
    def path(n): return f"#{n} P{qpos.get(n,'–')} → P{grid[n]} → {fin_code(n)}"
    who = "Circuit Orange Racing's VITA "+("cars are" if len(em)>1 else "car is")+" in black" if ink else ""
    # ---------- A replay
    def replay():
        rowH=32; top=44; n=len(res); H=top+n*rowH+8; X=[18,50,82]
        y=lambda p: top+(p-0.5)*rowH
        s=[f'<svg class="chart replay" width="100%" height="{H}" role="img" aria-labelledby="a-t"><title id="a-t">{T("Race replay")}, {famname} {group}: '+"; ".join(path(n) for n in hl_sorted)+'</title>']
        for x,lab in zip(X,[T("replay.col.qualifying"),T("replay.col.grid"),T("replay.col.finish")]):
            s.append(f'<text class="colhead" x="{x}%" y="18" text-anchor="middle">{lab}</text><line x1="{x}%" x2="{x}%" y1="30" y2="{H-4}" stroke="rgb(61 60 60 / .18)"/>')
        ncs={r["no"] for r in nc}
        def car(no):
            m=mk(no); a=y(qpos.get(no,len(q)+1)); b=y(grid[no]); c=y(pos[no])
            on="focus" in m
            if on: col,w,op=colour[no], (3.5 if no==213 else 3), 1
            elif no==213: col,w,op=RED, 1.75, .45
            else: col,w,op="rgb(61 60 60 / .38)", 1.5, 1
            st=f'stroke="{col}" stroke-width="{w}" stroke-opacity="{op}"'
            o=f'<line x1="{X[0]}%" y1="{a}" x2="{X[1]}%" y2="{b}" {st}/><line x1="{X[1]}%" y1="{b}" x2="{X[2]}%" y2="{c}" {st}{" stroke-dasharray=\"3 4\"" if no in ncs else ""}/>'
            r_=6.5 if on else 3.5; fill=colour[no] if (on or no==213) else "#3d3c3c"; fo="1" if on else (".4" if no==213 else ".55")
            for x,yy in zip(X,[a,b,c]): o+=f'<circle cx="{x}%" cy="{yy}" r="{r_}" fill="{fill}" fill-opacity="{fo}" stroke="#f9f7f7" stroke-width="{2 if on else 1}"/>'
            cl="lbl213 halo" if on else "halo"
            fl="NC" if no in ncs else f"P{pos[no]}"
            o+=f'<text class="{cl}" fill-opacity="{fo}" x="{X[0]}%" dx="-12" y="{a+4}" text-anchor="end">#{no}</text><text class="{cl}" fill-opacity="{fo}" x="{X[2]}%" dx="12" y="{c+4}">{fl} #{no}</text>'
            return o
        for r in res:
            if r["no"] not in hl: s.append(car(r["no"]))
        for n in hl_sorted: s.append(car(n))
        if moved: s.append(f'<text class="lbl213 halo" x="{X[1]}%" dx="-10" y="{y(grid[moved])+4}" text-anchor="end">{T("replay.label.back-of-grid")}</text>')
        s.append('</svg>'); return "".join(s)
    # ---------- B tower
    gapderived=[]
    def tower():
        rows=[]
        for r in fin+nc:
            no=r["no"]; m=mk(no)
            p=T("NC") if not r["classified"] else pos[no]
            if r is lead: gap="—"
            else:
                gap=r.get("gap") or ""
                if not gap and r["classified"] and r["laps"]==lead["laps"] and r.get("totalSec") and lead.get("totalSec"):
                    gap=f'{r["totalSec"]-lead["totalSec"]:.3f}†'; gapderived.append(no)
                laps_m=re.match(r"(\d+)\s*laps", str(gap), re.I)
                if laps_m: gap=T("{n} laps").format(n=laps_m.group(1))
            b=best(r)
            chg=(grid[no]-pos[no]) if r["classified"] else None
            ch="" if chg is None else (f'<span class="up">▲{chg}</span>' if chg>0 else (f'<span class="down">▼{-chg}</span>' if chg<0 else "–"))
            sq=' class="sq"' if shape[no]=="s" else ""
            cor=' <span class="chip-cor">COR</span>' if no in em else ""
            rows.append(f'<tr class="{m}{" nc" if not r["classified"] else ""}"><td class="pos">{p}</td><td class="car"><i{sq} style="background:{colour[no]}"></i>#{no}<span class="team-sub" lang="ja">{E(r["team"])}</span></td><td class="team c-team" lang="ja" title="{E(r["team"])}">{E(r["team"])}{cor}</td><td class="r">{r["laps"]}</td><td class="r">{E(gap)}</td><td class="r c-best">{fmt(b) if b else "—"}</td><td class="r">{ch}</td></tr>')
        return f'''<div class="table-wrap" tabindex="0" role="region" aria-label="{T("Timing tower")}"><table class="tower"><caption class="vh">{T("Finishing order")}, {famname} {group}</caption>
<thead><tr><th scope="col">{T("Pos")}</th><th scope="col">{T("Car")}</th><th scope="col" class="c-team">{T("Team")}</th><th scope="col" class="r">{T("Laps")}</th><th scope="col" class="r">{T("Gap")}</th><th scope="col" class="r c-best">{T("Best")}</th><th scope="col" class="r"><abbr title="{T("Places gained from grid")}">+/−</abbr></th></tr></thead>
<tbody>{"".join(rows)}</tbody></table></div>'''
    # ---------- D mover
    def mover():
        ch=sorted([(grid[r["no"]]-pos[r["no"]], r["no"]) for r in fin], key=lambda x:(-x[0],x[1]))
        mx=max([abs(c) for c,_ in ch]+[1]); sc=40/mx; li=[]
        for c,no in ch:
            w=abs(c)*sc
            if c>=0: bar=f'<span class="bar" style="left:50%;width:{w:.2f}%"></span><span class="val" style="left:{50+w:.2f}%">{"+" if c>0 else ""}{c}</span>'
            else: bar=f'<span class="bar loss" style="right:50%;width:{w:.2f}%"></span><span class="val" style="right:{50+w:.2f}%">−{-c}</span>'
            li.append(f'<li class="{mk(no)}"><span class="k">#{no}</span><span class="track">{bar}</span></li>')
        return f'<div class="bars-axis" aria-hidden="true"><span>{T("movers.axis.lost")}</span><span>{T("movers.axis.gained")}</span></div><ol class="bars mover" aria-label="{T("Places gained or lost, grid to finish")}">{"".join(li)}</ol>'
    # ---------- E stacked
    def stack():
        mx=max(r["laps"] for r in fin); li=[]
        for r in fin:
            ds=[x for x in r["drivers"] if x[1]]; segs=""
            for i,x in enumerate(ds):
                w=x[1]/mx*100*0.86
                segs+=f'<span class="seg{min(i+1,3)}" style="flex:0 0 calc({w:.2f}% - 2px)" title="{E(drv_name(x[0]))}: {x[1]} laps">{x[1]}</span>'
            segs+=f'<span class="tot">{r["laps"]}</span>'
            li.append(f'<li class="{mk(r["no"])}"><span class="k">#{r["no"]}</span><span class="track">{segs}</span></li>')
        whos=[]
        for n in hl_sorted:
            r=[x for x in res if x["no"]==n][0]
            parts=[]
            for i,x in enumerate([x for x in r["drivers"] if x[1]]):
                sw="var(--c-accent)" if n in me else INK
                op=["1",".28" if n in me else ".3",".15"][min(i,2)]
                who=T("laps.legend.driver").format(driver=E(drv_name(x[0])), n=x[1])
                parts.append(f'<span><i style="background:{sw};opacity:{op}"></i>{"" if n in me else "#"+str(n)+" "}<b>{who}</b></span>')
            whos.append("".join(parts))
        return f'<div class="bars-axis" aria-hidden="true"><span>{T("laps.head.stint-order")}</span><span>{T("laps.col.total")}</span></div><ol class="bars stack">{"".join(li)}</ol><p class="who213">{"".join(whos)}</p>'
    # ---------- F lollipop
    def lolli():
        rows=sorted([(best(r),r["no"]) for r in fin+nc if best(r)])
        b0=rows[0][0]; mxg=max(2,min(8,math.ceil(rows[-1][0]-b0))); li=[]
        for b,no in rows:
            g=b-b0; w=min(g,mxg)/mxg*82
            lab=fmt(b) if g==0 else (f"+{g:.3f}" if g<=mxg else f"+{g:.3f} ›")
            li.append(f'<li class="{mk(no)}"><span class="k">#{no}</span><span class="track" style="--ticks:{mxg}"><span class="stem" style="width:{w:.2f}%"></span><span class="dot" style="left:{w:.2f}%"></span><span class="val" style="left:{w:.2f}%">{lab}</span></span></li>')
        step=1 if mxg<=5 else 2
        ticks="".join(f'<span style="left:{i/mxg*82:.2f}%">{"0" if i==0 else "+"+str(i)+" s"}</span>' for i in range(0,mxg+1,step))
        return f'<div class="lolli"><div class="ticks" aria-hidden="true">{ticks}</div><ol class="bars lolli" aria-label="Best lap per car, gap to class fastest">{"".join(li)}</ol></div>', b0, rows[0][1], mxg
    # ---------- G scatter
    def scatter():
        pts=[(r["no"],drv_name(x[0]),x[1],sec(x[2])) for r in res for x in r["drivers"] if x[1] and x[2]]
        bests=sorted(p[3] for p in pts)
        y0=math.floor(bests[0]*2)/2; q95=bests[int(0.95*(len(bests)-1))]; y1=y0+max(8.5, math.ceil(q95-y0+1))
        x0=5; x1=math.ceil((max(p[2] for p in pts)+3)/10)*10
        X=lambda l: 3+(l-x0)/(x1-x0)*93; Y=lambda t: 6+(t-y0)/(y1-y0)*82
        off=[p for p in pts if p[3]>y1]; pts=[p for p in pts if p[3]<=y1]
        s=[f'<svg class="chart scatter" width="100%" role="img" aria-labelledby="g-t"><title id="g-t">{T("Lap-time scatter, {cls}: laps driven against best lap, one dot per driver").format(cls=famname+" "+group)}</title>']
        stp=2 if (y1-y0)>6 else 1
        t=math.ceil(y0)
        while t<=y1:
            s.append(f'<line x1="0" x2="100%" y1="{Y(t):.2f}%" y2="{Y(t):.2f}%" stroke="rgb(61 60 60 / .14)"/><text x="0" y="{Y(t):.2f}%" dy="-6">{fmt(t)[:-4]}</text>'); t+=stp
        for l in range(10,x1+1,10):
            lab=T("scatter.axis.laps").format(n=l) if l==x1 else str(l)
            s.append(f'<line x1="{X(l):.2f}%" x2="{X(l):.2f}%" y1="4%" y2="88%" stroke="rgb(61 60 60 / .08)"/><text x="{X(l):.2f}%" y="95%" text-anchor="middle">{lab}</text>')
        fastest=min(p[3] for p in pts); med=statistics.median(p[3] for p in pts)
        s.append(f'<line x1="0" x2="100%" y1="{Y(fastest):.2f}%" y2="{Y(fastest):.2f}%" stroke="#3d3c3c" stroke-dasharray="4 4"/><text class="halo" x="100%" y="{Y(fastest):.2f}%" dy="-6" text-anchor="end">{T("scatter.axis.class-fastest").format(t=fmt(fastest))}</text>')
        s.append(f'<line x1="0" x2="100%" y1="{Y(med):.2f}%" y2="{Y(med):.2f}%" stroke="#3d3c3c" stroke-dasharray="1 4" stroke-linecap="round"/>')
        by={}
        for p in pts: by.setdefault(p[0],[]).append(p)
        for no,ps in by.items():
            if no in hl: continue
            c=colour[no]
            for a,b in zip(ps,ps[1:]): s.append(f'<line x1="{X(a[2]):.2f}%" y1="{Y(a[3]):.2f}%" x2="{X(b[2]):.2f}%" y2="{Y(b[3]):.2f}%" stroke="{c}" stroke-opacity=".35" stroke-width="1.5"/>')
            for p in ps:
                tt=f'<title>{T("scatter.tooltip.driver").format(no=no, driver=E(p[1]), n=p[2], t=fmt(p[3]))}</title>'
                if shape[no]=="s": s.append(f'<svg x="{X(p[2]):.2f}%" y="{Y(p[3]):.2f}%" overflow="visible"><rect x="-4.5" y="-4.5" width="9" height="9" fill="{c}" stroke="#f9f7f7">{tt}</rect></svg>')
                else: s.append(f'<circle cx="{X(p[2]):.2f}%" cy="{Y(p[3]):.2f}%" r="5" fill="{c}" stroke="#f9f7f7">{tt}</circle>')
        for no in hl_sorted:
            ps=by.get(no,[]); c=colour[no]
            for a,b in zip(ps,ps[1:]): s.append(f'<line x1="{X(a[2]):.2f}%" y1="{Y(a[3]):.2f}%" x2="{X(b[2]):.2f}%" y2="{Y(b[3]):.2f}%" stroke="{c}" stroke-width="2"/>')
            lab_pts = ps if no in me else [min(ps,key=lambda p:p[3])] if ps else []
            for p in ps: s.append(f'<circle cx="{X(p[2]):.2f}%" cy="{Y(p[3]):.2f}%" r="{7.5 if no in me else 6.5}" fill="{c}" stroke="#f9f7f7" stroke-width="2.5"><title>{T("scatter.tooltip.driver").format(no=no, driver=E(p[1]), n=p[2], t=fmt(p[3]))}</title></circle>')
            for p in lab_pts:
                right=X(p[2])>60; anc='end' if right else 'start'; dx=-14 if right else 14
                name=E(p[1]) if no in me else f"#{no} {E(p[1])}"
                short=E(p[1].split()[0]) if no in me else f"#{no}"
                laps=T("{n} laps").format(n=p[2])
                s.append(f'<g class="lab-w"><text class="lbl213 halo" x="{X(p[2]):.2f}%" y="{Y(p[3]):.2f}%" dx="{dx}" dy="22" text-anchor="{anc}">{name}</text><text class="halo" x="{X(p[2]):.2f}%" y="{Y(p[3]):.2f}%" dx="{dx}" dy="38" text-anchor="{anc}">{laps} · {fmt(p[3])}</text></g><g class="lab-n"><text class="lbl213 halo" x="{X(p[2]):.2f}%" y="{Y(p[3]):.2f}%" dy="24" text-anchor="middle">{short}</text><text class="halo" x="{X(p[2]):.2f}%" y="{Y(p[3]):.2f}%" dy="39" text-anchor="middle">{p[2]} · {fmt(p[3])}</text></g>')
        s.append('</svg>')
        return "".join(s), off, fastest, med, y1
    # ---------- notes
    cn=csv_notes(R); nos={r["no"] for r in res}
    pen=[]
    for n,t in cn.items():
        if n not in nos: continue
        cleaned=clean_note(t)
        if not cleaned: continue
        if cleaned.startswith("Not classified:"):
            cleaned=T("Not classified: printed below the finishers' line with no gap, no penalty footnote and no reason on the official sheet.")
        if cleaned: pen.append((f"#{n}",E(cleaned)))
    bw=[(f"#{a}",f'<span class="t">{b} JST</span> · {c}') for a,b,c in d.get("blackWhiteFlags",[]) if a in nos]
    if fam=="vgranz":
        qn=[]
        for t in d.get("qualiNotes",[]):
            cleaned=clean_note(t)
            if not cleaned: continue
            cars=re.findall(r"#(\d+)",cleaned); t2=re.sub(r"^\*\d+\s*","",cleaned)
            qn.append((" ".join("#"+c for c in cars) if cars else T("Session"), E(t2)))
    else:
        qn=[(f"#{n}",f"Lap {l.replace('lap ','')} deleted for track limits ({t})") for n,t,l in d.get("_vitaQualiDeleted",[]) if int(n) in nos]
    fl=[(f'#{x["no"]}', f'<b>{x["time"]}</b> · {x["cls"]} · lap {x.get("lap","")}'+(f' · {x["kmh"]} km/h' if x.get("kmh") else "")) for x in d.get("fastestLaps",[]) if x["cls"] in fcls]
    def note(title, items, empty):
        lis="".join(f'<li><b>{a}</b><span>{b}</span></li>' for a,b in items) or f'<li class="none"><span>{T(empty)}</span></li>'
        return f'<details class="note" open><summary>{T(title)}<span class="n">{len(items)}</span></summary><ul>{lis}</ul></details>'
    F_html,b0,bno,mxg=lolli(); G_svg,off,fastest,med,y1=scatter()
    T_html=tower()
    # ---------- class summary line
    fbest=[x for x in d.get("fastestLaps",[]) if x["cls"] in classes]
    fbest=min(fbest,key=lambda x:sec(x["time"])) if fbest else None
    hlv=" · ".join(f'#{n} {"P"+str(pos[n]) if pos[n]<=len(fin) else "NC"}' for n in hl_sorted)
    ctx=f'''<div class="ctx"><dl>
<div><dt>{T("Showing")}</dt><dd>{famname} · {T("all classes") if group=="All" else T(group)}</dd></div>
<div><dt>{T("Starters")}</dt><dd>{T("{n} cars · {c} classified").format(n=len(res), c=len(fin))}</dd></div>
<div><dt>{T("Winner")}</dt><dd>#{lead["no"]} <span lang="ja">{E(lead["team"])}</span> · {T("{n} laps").format(n=lead["laps"])}</dd></div>
<div><dt>{T("Fastest lap")}</dt><dd>{(fbest["time"]+" · #"+str(fbest["no"])) if fbest else "—"}</dd></div>
<div><dt>{T("Car #213") if fam=="vgranz" and any(r["no"]==213 for r in res) else T("Circuit Orange Racing")}</dt><dd>{hlv or T("Not entered")}</dd></div>
</dl>{'<p class="ctx-note"><span class="chip-cor">COR</span> '+T("Car #213 races in v.Granz, so nothing in this view is red. Circuit Orange Racing’s VITA entries are marked in black.")+' <a href="'+state_href(R,"vgranz", group)+'">'+T("Back to v.Granz →")+'</a></p>' if fam=="vita" else ''}</div>'''
    # ---------- selector bar
    def car_for(f):
        return focus if any(r["no"]==focus for r in class_rows(f)) else None
    cnt=lambda cl: len([r for r in d["results"] if r["cls"] in cl])
    fam_btn="".join(f'<a href="{state_href(R,f,group,car_for(f))}"{" aria-current=\"true\"" if f==fam else ""}>{T(FAM[f][0])}<span class="n">{cnt(FAM[f][1])}</span></a>' for f in ["vgranz","vita"])
    grp_btn="".join(f'<a href="{state_href(R,fam,g,focus)}"{" aria-current=\"true\"" if g==group else ""}>{T(g if g!="All" else "All")}<span class="n">{cnt(fcls if g=="All" else [famname+" "+g])}</span></a>' for g in ["Ama-Ama","Pro-Ama","All"])
    def opt(r):
        href=state_href(R,fam,group,r["no"])
        on=r["no"]==focus
        cor='<span class="chip-cor">COR</span>' if is_cor(r) else ""
        chip="chip213" if r["no"]==213 else "chip-num"
        tick='<span class="tick" aria-hidden="true">✓</span>' if on else ""
        return f'<li role="option" id="car-opt-{r["no"]}" aria-selected="{"true" if on else "false"}" data-href="{href}" data-q="{r["no"]} {E(r["team"])}"><a href="{href}"><span class="{chip}">#{r["no"]}</span><span class="nm">{E(r["team"])}</span>{cor}{tick}</a></li>'
    longest=max((f"#{r['no']} {r['team']}" for r in roster), key=len)
    combo_min=min(320, max(180, int(len(longest)*8.6)+56))
    car_select=f'''<div class="seg-wrap focus-car-wrap" style="--combo-min:{combo_min}px"><span class="label" id="car-l">{T("Focus car")}</span>
<div class="combo" data-combo style="--combo-min:{combo_min}px">
<button type="button" class="combo-btn" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="car-list" aria-labelledby="car-l"><span class="combo-val">#{focus} {E(focus_row["team"])}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
<div class="combo-pop" hidden><input class="combo-q" type="text" aria-autocomplete="list" aria-expanded="true" aria-controls="car-list" aria-label="{T("Filter cars")}" placeholder="{T("Filter cars")}" autocomplete="off">
<ul class="combo-list" id="car-list" role="listbox" aria-labelledby="car-l">{"".join(opt(r) for r in roster)}</ul></div>
</div></div>'''
    bar=f'''<div class="section-bar"><div class="container">
 <nav class="jump" aria-label="{T("On this page")}"><ul><li><a href="#replay">{T("Replay")}</a></li><li><a href="#tower">{T("Timing tower")}</a></li><li><a href="#movers">{T("Movers")}</a></li><li><a href="#laps">{T("Laps")}</a></li><li><a href="#best">{T("Best lap")}</a></li><li><a href="#scatter">{T("Lap-time scatter")}</a></li><li><a href="#notes">{T("Race notes")}</a></li></ul></nav>
 <div class="sel"><div class="seg-wrap"><span class="label" id="cls-l">{T("Class")}</span><div class="seg seg-cls" role="group" aria-labelledby="cls-l">{fam_btn}</div></div>
 <div class="seg-wrap"><span class="label" id="grp-l">{T("Group")}</span><div class="seg" role="group" aria-labelledby="grp-l">{grp_btn}</div></div>
 {car_select}</div>
</div></div>'''
    # ---------- descriptions
    if me and 213 in pos:
        back=T(" (back of the grid)") if moved and group=="All" else (T(" (back of the class grid)") if moved else "")
        if 213 in ncs:
            dA=T("Each line is one car. #213 qualified P{q}, started P{g}{back} and was not classified.").format(q=qpos.get(213,"–"), g=grid[213], back=back)
        else:
            dA=T("Each line is one car. #213 qualified P{q}, started P{g}{back} and finished {fin}.").format(q=qpos.get(213,"–"), g=grid[213], back=back, fin=f"P{pos[213]}")
        dD=T("Grid to finish, classified cars, biggest gain first.")
        dG=T("scatter.head.dots")
    elif chart_focus and chart_focus!=213:
        dA=T("Each line is one car. The bold line is #{no}.").format(no=chart_focus)
        dD=T("Grid to finish, classified cars, biggest gain first.")
        dG=T("scatter.head.dots-cor")
    elif em:
        dA=T("Each line is one car. Circuit Orange Racing's VITA cars are in black: {paths}.").format(paths="; ".join(path(n) for n in hl_sorted))
        dD=T("movers.head.cor")
        dG=T("scatter.head.dots-cor")
    else:
        dA=T("replay.takeaway.generic")
        dD=T("Grid to finish, classified cars, biggest gain first.")
        dG=T("scatter.head.dots-cor")
    if off:
        key="scatter.offscale.one" if len(off)==1 else "scatter.offscale.many"
        gfoot=T(key).format(n=len(off), t=fmt(y1))
    else:
        gfoot=T("scatter.offscale.none")
    if moved:
        afoot=T("replay.foot.grid-derived-fuji")
    elif fam=="vita" and R["rd"]==4:
        afoot=T("replay.foot.grid-derived-vita-fuji")
    elif fam=="vita":
        afoot=T("replay.foot.grid-derived-vita")
    else:
        afoot=T("replay.foot.grid-derived")
    tfoot=T("tower.foot.places-dagger") if gapderived else T("tower.foot.places")
    if chart_focus==213 or (chart_focus is None and me):
        legend_me='<span><svg aria-hidden="true"><circle cx="12" cy="6" r="5" fill="#fe0043"/></svg>'+T("Car #213")+'</span>'
    elif chart_focus:
        legend_me='<span><svg aria-hidden="true"><circle cx="12" cy="6" r="5" fill="#030000"/></svg>#'+str(chart_focus)+' '+E(focus_row["team"])+'</span>'
        if any(r["no"]==213 for r in res):
            legend_me+='<span><svg aria-hidden="true"><circle cx="12" cy="6" r="5" fill="#fe0043"/></svg>'+T("Car #213")+'</span>'
    else:
        legend_me='<span><svg aria-hidden="true"><circle cx="12" cy="6" r="5" fill="#030000"/></svg>'+T("Circuit Orange Racing")+'</span>'
    legend=f'<div class="legend-inline">{legend_me}<span><svg aria-hidden="true"><circle cx="6" cy="6" r="4" fill="#1f5f99"/><rect x="14" y="2" width="8" height="8" fill="#c4620a"/></svg>{T("scatter.legend.other")}</span><span><svg aria-hidden="true"><line x1="0" x2="24" y1="6" y2="6" stroke="#3d3c3c" stroke-dasharray="1 4" stroke-linecap="round" stroke-width="1.5"/></svg>{T("scatter.legend.median").format(t=fmt(med))}</span></div>'
    def placement(class_list):
        subset=[r for r in d["results"] if r.get("cls") in class_list]
        here="vgranz" if any(str(c).startswith("v.Granz") for c in class_list) else "vita"
        qsrc=d.get("qualifyingVGranz" if here=="vgranz" else "qualifyingVITA",[])
        q=sorted([x for x in qsrc if x.get("cls") in class_list], key=lambda x:x["pos"])
        have={r["no"] for r in subset}
        order=[x["no"] for x in q if x["no"] in have]
        if here=="vgranz" and R["rd"]==4 and 213 in order:
            order.remove(213); order.append(213)
        for r in subset:
            if r["no"] not in order: order.append(r["no"])
        gridm={n:i+1 for i,n in enumerate(order)}
        finr=[r for r in subset if r.get("classified")]
        if len(class_list)>1: finr.sort(key=lambda r:(-r["laps"], r.get("totalSec") or 1e9))
        else: finr.sort(key=cpos)
        fpos={r["no"]:i+1 for i,r in enumerate(finr)}
        return gridm.get(focus), fpos.get(focus)
    g_start,g_fin=placement([focus_row["cls"]])
    c_start,c_fin=placement(fcls)
    def pos_sub(n):
        return T("P{n} in class").format(n=n) if n else ""
    stint_bits=[]
    for a,b,c in (focus_row.get("drivers") or []):
        if not b: continue
        stint_bits.append(f'<span class="stint"><span class="who">{E(drv_name(a))}</span><span class="s">{T("{n} laps").format(n=b)}</span></span>')
    stints="".join(stint_bits) or "—"
    avg=focus_row.get("avgLapSec_derived")
    avg_v=fmt(avg) if avg else "—"
    best_v=fmt(best(focus_row)) if best(focus_row) else "—"
    pnote=clean_note(cn.get(focus))
    if pnote and pnote.startswith("Not classified:"):
        pnote=T("Not classified: printed below the finishers' line with no gap, no penalty footnote and no reason on the official sheet.")
    pen_v=E(pnote) if pnote else "—"
    bits=[T("† derived from total time. Pit stops and stint order are not on the sheet.")]
    if focus_row["cls"] not in classes:
        view=famname+" · "+(T("all classes") if group=="All" else T(group))
        bits.append(T("Charts are showing {view}. This car ran in {cls}.").format(view=view, cls=E(focus_row["cls"])))
    chip="chip213" if focus==213 else "chip-focus"
    finish_v=(f"P{g_fin}" if focus_row.get("classified") and g_fin else T("Not classified"))
    def tile(label, value, sub="", kind="", raw=False):
        sub_html=f'<span class="s">{sub}</span>' if sub else ""
        body=value if raw else f'<span class="v">{value}</span>{sub_html}'
        return f'<div class="tile {kind}"><p class="k">{T(label)}</p>{body}</div>'
    card=f'''<section class="focus-card" aria-live="polite" aria-labelledby="focus-h"><div class="focus-head"><h2 id="focus-h"><span class="{chip}">#{focus}</span> <span lang="ja">{E(focus_row["team"])}</span></h2></div>
<div class="focus-stats">
{tile("Finish", finish_v, pos_sub(c_fin), "finish")}
{tile("Start", f"P{g_start}" if g_start else "—", pos_sub(c_start), "start")}
{tile("Laps", focus_row.get("laps","—"), "", "laps")}
{tile("Best lap", best_v, "", "best")}
{tile("Average lap", avg_v, "†", "avg")}
{tile("Status", T("Classified") if focus_row.get("classified") else T("Not classified"), "", "status")}
{tile("Stints", stints, "", "stints", stints!="—")}
{tile("Pit stops", "—", "", "pits")}
{tile("Penalties", pen_v, "", "pens")}
</div>
<p class="focus-foot">{" ".join(bits)}</p></section>'''
    body=hero(R)+bar+f'''<div class="dash{' mode-ink' if ink else ''}{' focus-on' if chart_focus else ''}"><div class="container grid">
{card}
{ctx}
{panel("p-a","replay","A · Race replay","Qualifying, grid and finish",dA,replay(),afoot)}
{panel("p-b","tower","B · Timing tower","Finishing order","Classified cars, then non-classified. Colour dots match the lap-time scatter.",T_html,tfoot)}
{panel("p-d","movers","D · Mover board","Places gained and lost",dD,mover())}
{panel("p-e","laps","E · Laps per driver","Who drove how much","Each segment is one driver's laps.",stack())}
{panel("p-f","best","F · Best lap per car","Gap to the class fastest",T("best.head.measured").format(t=fmt(b0), no=bno),F_html,T("best.foot.scale").format(n=mxg))}
{panel("p-g","scatter","G · Lap-time scatter","Laps driven against best lap",dG,G_svg+legend,gfoot)}
<section class="notes" id="notes" aria-labelledby="notes-h"><p class="id">{T("Officials")} · {famname}{"" if group=="All" else " "+T(group)}</p><h2 id="notes-h">{T("Race notes")}</h2>
<div class="notes-grid">{note("Penalties",pen,"No penalties for this class on the sheet.")}{note("Black-and-white flags",bw,"None shown for this class.")}{note("Qualifying",qn,"No qualifying notes for this class.")}{note("Fastest laps",fl,"—")}</div></section>
</div></div>'''
    title=f"{T(R['circuit'])} · {famname} {T(group)} · MEC120 {T('Round')} {R['rd']} · {T('Shinkō1 Racing')}"
    return page(title, body, "Races", path=f"/races/{RACE_ID[R['key']]}/dashboard")

def hero(R):
    d=R["d"]; ev=d.get("event") or {}
    me=[x for x in d["results"] if x["no"]==213][0]
    cls="v.Granz Ama-Ama"
    cl=[x for x in d["results"] if x.get("cls")==cls]
    fin=sorted([x for x in cl if x.get("classified")], key=lambda r: r.get("classPos") or r.get("pos") or 999)
    place=next((i+1 for i,r in enumerate(fin) if r["no"]==213), None) if me.get("classified") else None
    q=sorted([x for x in d.get("qualifyingVGranz",[]) if x.get("cls")==cls], key=lambda x:x["pos"])
    order=[x["no"] for x in q]
    if R["rd"]==4 and 213 in order:
        order.remove(213); order.append(213)
    for r in cl:
        if r["no"] not in order: order.append(r["no"])
    grid={n:i+1 for i,n in enumerate(order)}
    qrec=next((x for x in q if x["no"]==213), None)
    lead=fin[0]["laps"] if fin else me["laps"]
    down=max(0, lead-me["laps"])
    gain=(grid.get(213,0)-place) if place else None
    behind=fin[place] if place and place < len(fin) else None
    margin=None
    if behind and behind.get("totalSec") and me.get("totalSec") and behind.get("laps")==me.get("laps"):
        margin=behind["totalSec"]-me["totalSec"]
    start=str(ev.get("start") or "").split("(")[0].strip()
    length=f'{(ev.get("lengthM") or 0)/1000:.3f}'.rstrip("0").rstrip(".")
    weather=" · ".join(T(part) for part in (ev.get("weather"), ev.get("track")) if part)
    if R["rd"]==4:
        summary=T("Sent to the back of the class grid after a stewards-approved tyre change, Car #213 climbed eight places to finish P12 in Ama-Ama.")
        kicker="MEC120 · Round 4 of 4 · Season final"
    elif not place:
        summary=T("Car #213 was not classified after {laps} laps. The official sheet does not give a reason.").format(laps=me["laps"])
        kicker=f'MEC120 · Round {R["rd"]} of 4'
    else:
        summary=T("Car #213 finished P{place} in v.Granz Ama-Ama, {laps} laps.").format(place=place, laps=me["laps"])
        kicker=f'MEC120 · Round {R["rd"]} of 4'
    crew="".join(f'<li>{E(drv_name(a))} <span>{b} {T("laps")}</span><b class="num">{c or "—"}</b></li>' for a,b,c in me["drivers"])
    place_v = f"P{place}" if place else "NC"
    laps_sub = T("On the class lead lap") if down==0 else T("{n} laps down on the class winner").format(n=down)
    if gain is None:
        gained, gsub = "—", T("Not classified")
    else:
        gained, gsub = f"{gain:+d}", f'{T("Grid")} P{grid.get(213,"–")} → {place_v}'
    qsub = f'{qrec["best"]} · {drv_name(qrec.get("driver") or R["co"]).split()[-1]}' if qrec else "—"
    if margin is not None:
        mval=f'{margin:.3f}<small style="font-size:.5em"> s</small>'
        msub=T("Ahead of #{no} at the flag").format(no=behind["no"])
        mlab=T("Margin to P{n}").format(n=place+1)
    else:
        mval, msub, mlab = "—", T("Not on the same lap"), T("Margin")
    return f'''
<section class="race-hero inverse" aria-labelledby="race-h">
 <div class="container">
  <nav class="crumbs" aria-label="{T("Breadcrumb")}"><ol><li><a href="{href("/races")}">{T("Races")}</a></li><li aria-current="page">{T("Round")} {R["rd"]} · {T(R["short"])}</li></ol></nav>
  <div class="grid">
   <div class="head">
    <p class="kicker">{T(kicker)}</p>
    <h1 id="race-h">{T(R["circuit"])}<span class="ja" lang="ja">{R["ja"]}</span></h1>
    <ul class="meta"><li>{T(R["date"])}</li><li>{T("Start")} {E(start)}</li><li>{E(ev.get("raceDuration") or "120 min")}</li><li>{length} km</li><li>{E(weather)}</li></ul>
    <p class="summary">{T(summary)}</p>
    <p class="photos-link"><a href="{href("/media")}#{ {1:"mec120-rd1",2:"mec120-rd2",3:"mec120-rd3",4:"fuji-mec120-rd4-2026-12"}[R["rd"]] }">{T("Photos")}</a></p>
   </div>
   <aside class="crew" aria-labelledby="crew-h">
    <h2 id="crew-h">{T("Car & crew")}</h2>
    <p class="car"><span class="chip213">#213</span> {E(me["team"])}</p>
    <ul>{crew}</ul>
   </aside>
  </div>
  <div class="stats"><dl>
   <div class="stat primary"><dt>{T("Class finish")}</dt><dd><span class="v">{place_v}</span><span class="s">v.Granz Ama-Ama · {len(cl)} {T("starters")}</span></dd></div>
   <div class="stat"><dt>{T("Laps")}</dt><dd><span class="v num">{me["laps"]}</span><span class="s">{laps_sub}</span></dd></div>
   <div class="stat"><dt>{T("Places gained")}</dt><dd><span class="v num">{gained}</span><span class="s">{gsub}</span></dd></div>
   <div class="stat"><dt>{T("Qualified")}</dt><dd><span class="v">P{qrec["classPos"] if qrec else "—"}</span><span class="s">{qsub}</span></dd></div>
   <div class="stat"><dt>{mlab}</dt><dd><span class="v num">{mval}</span><span class="s">{msub}</span></dd></div>
  </dl></div>
 </div>
</section>'''

if __name__=="__main__":
    F=ROUNDS[3]
    print("vgranz", dash(F,"vgranz","Ama-Ama","dashboard.html"))
    print("vita", dash(F,"vita","Ama-Ama","dashboard-vita.html"))
