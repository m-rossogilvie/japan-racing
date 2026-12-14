import { seasonRounds } from "./dashboard.js";
import { esc } from "./text.js";

const NAV = [
  ["home", "/"],
  ["races", "/races"],
  ["weekend", "/races/weekend"],
  ["dashboard", "/races/weekend/dashboard"],
  ["driver", "/drivers/profile"],
  ["about", "/about"],
];

const COPY = {
  en: {
    skip: "Skip to content",
    menu: "Menu",
    close: "Close",
    language: "Language",
    car: "Car",
    home: "Home",
    races: "Races",
    weekend: "Weekend",
    dashboard: "Dashboard",
    driver: "Driver",
    about: "About",
    belief: "The past informs, refines, and builds our future.",
    slot: "Empty slot",
    homeKicker: "Season",
    homeTitle: "Japan 2026",
    homeLede: "Car 213 contested four MEC120 rounds. Three were classified. Motegi was not.",
    homePrimary: "Open the season",
    racesKicker: "Index",
    racesTitle: "The weekends",
    racesLede: "Each card opens that round's dashboard.",
    weekendKicker: "Race weekend",
    weekendTitle: "Weekend",
    weekendLede: "The timetable, the sheet, and the notes for one round.",
    dashKicker: "Chart",
    dashTitle: "Race dashboard",
    dashLede: "The chart sits in one frame. The race data is still in the repo and is not drawn here.",
    driverKicker: "Driver",
    driverTitle: "Profile",
    driverLede: "A portrait, the season stats, and the rounds for one driver.",
    aboutKicker: "Shinkō1",
    aboutTitle: "About",
    aboutLede: "The mark, the car, and how this sheet is made.",
    statLabel: "Stat",
    statValue: "00",
    cardTitle: "Card",
    cardBody: "A short line for this card.",
    colA: "Column",
    colB: "Detail",
    row: "Row",
    chartLabel: "Chart frame",
    chartBody: "A chart will be drawn inside this frame.",
    tag: "Tag",
    notFoundTitle: "Not on this sheet",
    notFoundLede: "That page is not part of the template.",
    back: "Back to the home page",
  },
  ja: {
    skip: "本文へ",
    menu: "メニュー",
    close: "閉じる",
    language: "言語",
    car: "カー",
    home: "ホーム",
    races: "レース",
    weekend: "週末",
    dashboard: "ダッシュボード",
    driver: "ドライバー",
    about: "概要",
    belief: "過去が、未来を知らせ、磨き、築く。",
    slot: "空の枠",
    homeKicker: "シーズン",
    homeTitle: "日本 2026",
    homeLede: "213号車はMEC120を4戦走った。3戦は完走扱い。もてぎは規定周回未達。",
    homePrimary: "シーズンを開く",
    racesKicker: "一覧",
    racesTitle: "週末",
    racesLede: "各カードから、そのラウンドのダッシュボードを開く。",
    weekendKicker: "レース週末",
    weekendTitle: "週末",
    weekendLede: "1つのラウンドの時刻、シート、注記。",
    dashKicker: "グラフ",
    dashTitle: "レースダッシュボード",
    dashLede: "グラフはこの枠の中。レースのデータはリポジトリに残してあり、ここでは描かない。",
    driverKicker: "ドライバー",
    driverTitle: "プロフィール",
    driverLede: "1人のドライバーの紹介、数字、ラウンド。",
    aboutKicker: "新興",
    aboutTitle: "概要",
    aboutLede: "印、車両、そしてこのシートの作り方。",
    statLabel: "数字",
    statValue: "00",
    cardTitle: "カード",
    cardBody: "このカードの短い一文。",
    colA: "列",
    colB: "内容",
    row: "行",
    chartLabel: "グラフの枠",
    chartBody: "グラフはこの枠の中に描く。",
    tag: "タグ",
    notFoundTitle: "このシートにない",
    notFoundLede: "そのページはテンプレートにない。",
    back: "ホームに戻る",
  },
};

function href(lang, path) {
  if (lang !== "ja") return path;
  return path === "/" ? "/ja" : `/ja${path}`;
}

export function frame({ lang, path, title, current, main, scripts = [] }) {
  const t = COPY[lang] || COPY.en;
  const enPath = path || "/";
  const jaPath = enPath === "/" ? "/ja" : `/ja${enPath}`;
  const links = NAV.map(([key, to]) => {
    const here = current === key ? ' aria-current="page"' : "";
    return `<a href="${esc(href(lang, to))}"${here}>${esc(t[key])}</a>`;
  }).join("");
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#030000">
  <title>${esc(title)} · Shinkō1</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/fonts/Figtree.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/site.css?v=stack">
</head>
<body>
  <a class="skip" href="#content">${esc(t.skip)}</a>
  <header>
    <div class="strip"><div class="wrap">
      <span>Shinkō1</span>
      <span class="hide-sm">Japan 2026</span>
    </div></div>
    <div class="masthead"><div class="wrap mast-grid">
      <div class="mast-side"><strong>${esc(t.car)}</strong><b class="carno">213</b></div>
      <a class="brand mast-logo" href="${esc(href(lang, "/"))}">
        <img class="logo-full" src="/brand/option-b-on-dark.svg" alt="Shinkō1 Racing">
        <img class="logo-compact" src="/brand/option-b-compact.svg" alt="Shinkō1 Racing">
        <span class="visually-hidden" lang="ja">新興</span>
      </a>
      <nav class="lang-switch mast-lang" aria-label="${esc(t.language)}">
        <a href="${esc(enPath)}" hreflang="en" lang="en" ${lang === "en" ? 'aria-current="true"' : ""}>EN</a>
        <span class="lang-sep" aria-hidden="true">|</span>
        <a href="${esc(jaPath)}" hreflang="ja" lang="ja" ${lang === "ja" ? 'aria-current="true"' : ""}>日本語</a>
      </nav>
    </div></div>
    <div class="band"><div class="wrap band-row">
      <nav class="nav" aria-label="${esc(t.home)}">${links}</nav>
      <details class="menu nav-fold" id="site-menu">
        <summary class="menu-label" aria-expanded="false">${esc(t.menu)}</summary>
        <div class="menu-panel" id="menu-panel">${links}</div>
      </details>
    </div></div>
  </header>
  <main id="content">${main}</main>
  <footer>
    <div class="wrap foot">
      <a class="brand foot-logo" href="${esc(href(lang, "/"))}"><img src="/brand/option-b-compact.svg" alt="Shinkō1 Racing"></a>
      <p>${esc(t.belief)}</p>
    </div>
  </footer>
  <script src="/js/shell.js" defer></script>
  ${scripts.map((src) => `<script src="${esc(src)}" defer></script>`).join("\n  ")}
</body>
</html>`;
}

function head(t, kicker, title, lede) {
  return `<header class="page-head span-12">
    <div class="rule" aria-hidden="true"></div>
    <p class="kicker">${esc(kicker)}</p>
    <h1>${esc(title)}</h1>
    <p class="standfirst">${esc(lede)}</p>
  </header>`;
}

function slot(t, name, title, body, span = "span-4") {
  return `<article class="slot ${span}" data-slot="${esc(name)}">
    <p class="slot-label">${esc(t.slot)}</p>
    <h3>${esc(title)}</h3>
    <p>${esc(body)}</p>
  </article>`;
}

function stats(t) {
  return `<div class="stats span-12" data-slot="stats">${[1, 2, 3].map((n) => `<div class="stat"><b>${esc(t.statValue)}</b><span>${esc(t.statLabel)} ${n}</span></div>`).join("")}</div>`;
}

function page(lang, path, current, key, inner) {
  const t = COPY[lang] || COPY.en;
  return frame({
    lang,
    path,
    current,
    title: t[`${key}Title`] || t.notFoundTitle,
    main: `<div class="page"><div class="grid">${inner}</div></div>`,
  });
}

function roundCards(lang) {
  const ja = lang === "ja";
  return seasonRounds().map((round) => {
    const name = ja
      ? { suzuka: "鈴鹿", motegi: "もてぎ", okayama: "岡山", fuji: "富士" }[round.meta.circuit]
      : { suzuka: "Suzuka", motegi: "Motegi", okayama: "Okayama", fuji: "Fuji" }[round.meta.circuit];
    const place = round.car.classified
      ? (ja ? `${round.car.f}位` : `P${round.car.f}`)
      : (ja ? "規定周回未達" : "Not classified");
    const laps = ja ? `${round.car.laps}周` : `${round.car.laps} laps`;
    const label = ja ? `第${round.meta.round}戦` : `Rd.${round.meta.round}`;
    return `<a class="card span-6" data-slot="race-${round.meta.round}" href="${esc(href(lang, `/races/${round.id}/dashboard`))}">
      <p class="slot-label">${esc(label)} · ${esc(round.event.date)}</p>
      <h3>${esc(name)}</h3>
      <p>${esc(round.car.team)} · ${esc(place)} · ${esc(laps)}</p>
    </a>`;
  }).join("");
}

function seasonStats(lang) {
  const rounds = seasonRounds();
  const classified = rounds.filter((round) => round.car.classified);
  const best = classified.reduce((top, round) => (round.car.f < top.car.f ? round : top));
  const ja = lang === "ja";
  const items = [
    [String(rounds.length), ja ? "MEC120" : "MEC120 rounds"],
    [String(classified.length), ja ? "完走扱い" : "Classified"],
    [ja ? `${best.car.f}位` : `P${best.car.f}`, ja ? "最高クラス順位" : "Best class finish"],
  ];
  return `<div class="stats span-12" data-slot="stats">${items.map(([value, label]) => `<div class="stat"><b>${esc(value)}</b><span>${esc(label)}</span></div>`).join("")}</div>`;
}

export function renderShell(name, lang = "en", path = "/") {
  const t = COPY[lang] || COPY.en;
  if (name === "home") {
    return page(lang, path, "home", "home", `
      ${head(t, t.homeKicker, t.homeTitle, t.homeLede)}
      <div class="span-12 tags"><a class="btn btn-primary" href="${esc(href(lang, "/races"))}">${esc(t.homePrimary)}</a></div>
      ${seasonStats(lang)}
      <section class="section span-12"><p class="kicker">${esc(t.racesKicker)}</p><div class="grid">${roundCards(lang)}</div></section>`);
  }
  if (name === "races") {
    return page(lang, path, "races", "races", `
      ${head(t, t.racesKicker, t.racesTitle, t.racesLede)}
      ${roundCards(lang)}`);
  }
  if (name === "weekend") {
    return page(lang, path, "weekend", "weekend", `
      ${head(t, t.weekendKicker, t.weekendTitle, t.weekendLede)}
      ${stats(t)}
      ${slot(t, "timetable", t.weekend, t.cardBody, "span-8")}
      ${slot(t, "notes", t.about, t.cardBody, "span-4")}
      <div class="span-12" data-slot="sheet">
        <table class="sheet">
          <thead><tr><th>${esc(t.colA)}</th><th>${esc(t.colB)}</th></tr></thead>
          <tbody><tr><td>${esc(t.row)} 1</td><td>${esc(t.slot)}</td></tr><tr><td>${esc(t.row)} 2</td><td>${esc(t.slot)}</td></tr></tbody>
        </table>
      </div>`);
  }
  if (name === "dashboard") {
    return page(lang, path, "dashboard", "dash", `
      ${head(t, t.dashKicker, t.dashTitle, t.dashLede)}
      <div class="chart span-12" data-slot="chart">
        <p class="slot-label">${esc(t.chartLabel)}</p>
        <p>${esc(t.chartBody)}</p>
      </div>
      ${slot(t, "chart-note", t.dashKicker, t.chartBody, "span-12")}`);
  }
  if (name === "driver") {
    return page(lang, path, "driver", "driver", `
      ${head(t, t.driverKicker, t.driverTitle, t.driverLede)}
      ${stats(t)}
      ${slot(t, "portrait", t.driver, t.cardBody, "span-4")}
      ${slot(t, "bio", t.about, t.cardBody, "span-8")}`);
  }
  if (name === "about") {
    return page(lang, path, "about", "about", `
      ${head(t, t.aboutKicker, t.aboutTitle, t.aboutLede)}
      ${slot(t, "mark", t.aboutKicker, t.belief, "span-6")}
      ${slot(t, "method", t.about, t.cardBody, "span-6")}`);
  }
  return page(lang, path, "", "notFound", `
    ${head(t, t.aboutKicker, t.notFoundTitle, t.notFoundLede)}
    <p class="span-12"><a class="btn" href="${esc(href(lang, "/"))}">${esc(t.back)}</a></p>`);
}
