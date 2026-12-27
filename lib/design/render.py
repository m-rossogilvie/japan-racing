"""Render one page to stdout. argv[1] is JSON: {page, lang, race, class, group}."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import build_common
import build_pages
import build_dash
import build_schedule

def main():
    req = json.loads(sys.argv[1])
    build_common.set_lang(req.get("lang") or "en")
    page = req.get("page")
    if page == "home":
        html = build_pages.home()
    elif page == "races":
        html = build_pages.races()
    elif page == "season":
        html = build_pages.season()
    elif page == "drivers":
        html = build_pages.drivers()
    elif page == "about":
        html = build_pages.about()
    elif page == "schedule":
        html = build_schedule.schedule()
    elif page == "dash":
        race = req.get("race")
        R = next(r for r in build_common.ROUNDS if build_common.RACE_ID[r["key"]] == race or r["key"] == race)
        raw = req.get("class") or ""
        fam = "vita" if raw in ("vita", "VITA") else ("vgranz" if raw in ("vgranz", "v.Granz") else "")
        group = {"ama": "Ama-Ama", "pro": "Pro-Ama", "all": "All", "ama-ama": "Ama-Ama", "pro-ama": "Pro-Ama", "Ama-Ama": "Ama-Ama", "Pro-Ama": "Pro-Ama", "All": "All"}.get(req.get("group") or "ama", "Ama-Ama")
        html = build_dash.dash(R, fam, group, req.get("car"))
    else:
        html = build_common.page(build_common.T("Not on this sheet"), f'<div class="page-body"><div class="container"><p><a href="{build_common.href("/")}">{build_common.T("Back to home")}</a></p></div></div>', "", path=req.get("path") or "/")
    sys.stdout.write(html)

if __name__ == "__main__":
    main()
