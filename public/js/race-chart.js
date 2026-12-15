(function () {
  const root = document.querySelector("[data-dash-root]");
  const controls = document.querySelector(".dash-controls");
  if (!root || !controls) return;

  const XS = [92, 230, 368];
  const Y0 = 62;
  const ROW = 22;
  const ja = document.documentElement.lang === "ja";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const runs = new WeakMap();

  function metrics(svg) {
    return {
      y0: Number(svg.dataset.y0) || Y0,
      row: Number(svg.dataset.row) || ROW,
    };
  }

  function yOf(svg, place) {
    const m = metrics(svg);
    return m.y0 + (place - 1) * m.row;
  }

  function bumpPoint(p0, p1, u) {
    return [
      p0[0] + (p1[0] - p0[0]) * (1.5 * u - 1.5 * u * u + u * u * u),
      p0[1] + (p1[1] - p0[1]) * (3 * u * u - 2 * u * u * u),
    ];
  }

  function travelU(local) {
    if (local <= 0.12) return 0;
    if (local >= 0.88) return 1;
    return (local - 0.12) / 0.76;
  }

  function stageAndU(t) {
    const clamped = Math.max(0, Math.min(2, t));
    if (clamped >= 2) return { stage: 1, u: 1 };
    const stage = clamped >= 1 ? 1 : 0;
    return { stage, u: travelU(stage === 0 ? clamped : clamped - 1) };
  }

  function samples(p0, p1, u) {
    const steps = 13;
    const pts = [p0];
    const last = Math.max(1, Math.round(u * steps));
    for (let i = 1; i <= last; i += 1) pts.push(bumpPoint(p0, p1, Math.min(u, i / steps)));
    pts[pts.length - 1] = bumpPoint(p0, p1, u);
    return pts;
  }

  function coords(svg, car) {
    return {
      q: [XS[0], yOf(svg, Number(car.dataset.q))],
      g: [XS[1], yOf(svg, Number(car.dataset.g))],
      f: [XS[2], yOf(svg, Number(car.dataset.f))],
    };
  }

  function pathFor(svg, car, t) {
    const c = coords(svg, car);
    const { stage, u } = stageAndU(t);
    if (stage === 0) return samples(c.q, c.g, u);
    return samples(c.q, c.g, 1).concat(samples(c.g, c.f, u).slice(1));
  }

  function placeCode(n) {
    return ja ? `${n}位` : `P${n}`;
  }

  function setTime(svg, t) {
    const { stage } = stageAndU(t);
    svg.querySelectorAll(".car").forEach((car) => {
      const pts = pathFor(svg, car, t);
      const end = pts[pts.length - 1];
      car.querySelector(".trail").setAttribute("points", pts.map((p) => `${Math.round(p[0] * 10) / 10},${Math.round(p[1] * 10) / 10}`).join(" "));
      const dot = car.querySelector(".dot");
      dot.setAttribute("cx", String(Math.round(end[0] * 10) / 10));
      dot.setAttribute("cy", String(Math.round(end[1] * 10) / 10));
      const flag = car.querySelector(".flag");
      if (flag) flag.setAttribute("transform", `translate(${Math.round(end[0] - 18)} ${Math.round(end[1] - 22)})`);
    });
    svg.querySelectorAll(".fin").forEach((label) => {
      label.setAttribute("opacity", t > 1.6 ? String(Math.min(1, (t - 1.6) / 0.4)) : "0");
    });
    const note = svg.querySelector(".back-note");
    if (note) {
      note.setAttribute("opacity", t >= 0.88 && t <= 1.25 ? "1" : "0");
      svg.appendChild(note);
    }
    const col = t < 0.88 ? 0 : t < 1.88 ? 1 : 2;
    svg.querySelectorAll(".guide").forEach((line) => {
      line.classList.toggle("is-now", Number(line.dataset.col) === col);
    });
    const stageName = svg.querySelector(".stage-name");
    if (stageName) stageName.textContent = svg.dataset[`s${t < 0.88 ? 0 : t < 1.88 ? 1 : 2}`] || "";
    const read = svg.querySelector(".place-read");
    const subjectNo = svg.dataset.hasOurs === "1" ? "213" : (svg.dataset.follow || "");
    const subject = subjectNo ? svg.querySelector(`.car[data-no="${subjectNo}"]`) : null;
    if (read) {
      if (!subject) read.textContent = "";
      else {
        const y = Number(subject.querySelector(".dot").getAttribute("cy"));
        const m = metrics(svg);
        const place = Math.round(1 + (y - m.y0) / m.row);
        const prefix = svg.dataset.placeLabel || "";
        read.textContent = `#${subjectNo} ${prefix} ${placeCode(place)}`;
      }
    }
    svg.dataset.t = String(t);
  }

  function setLaps(svg, fraction) {
    const total = Number(svg.dataset.laps) || 1;
    const count = Math.max(1, Math.min(total, Math.round(fraction * total)));
    svg.querySelectorAll(".lap-line").forEach((line) => {
      const pts = (line.dataset.pts || "").split(" ").filter(Boolean);
      const shown = pts.slice(0, Math.max(1, Math.round((count / total) * pts.length)));
      line.setAttribute("points", shown.join(" "));
      const dot = line.parentElement.querySelector(".dot");
      const last = shown[shown.length - 1];
      if (dot && last) {
        const parts = last.split(",");
        dot.setAttribute("cx", parts[0]);
        dot.setAttribute("cy", parts[1]);
      }
    });
    const stage = svg.querySelector(".stage-name");
    if (stage) stage.textContent = ja ? `周回 ${count}` : `Lap ${count}`;
    const ours = svg.querySelector(".is-ours .dot");
    const read = svg.querySelector(".place-read");
    if (ours && read) {
      const place = Math.round(1 + (Number(ours.getAttribute("cy")) - 36) / 16);
      read.textContent = `#213 ${ja ? `${place}位` : `P${place}`}`;
    }
    svg.dataset.t = String(fraction * 2);
  }

  function play(svg) {
    if (svg.classList.contains("lap-replay")) return playLaps(svg);
    const id = (runs.get(svg) || 0) + 1;
    runs.set(svg, id);
    if (reduced) {
      setTime(svg, 2);
      svg.dataset.played = "1";
      return;
    }
    const start = performance.now();
    function frame(now) {
      if (runs.get(svg) !== id) return;
      const t = Math.min(2, ((now - start) / 7000) * 2);
      setTime(svg, t);
      if (t < 2) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function playLaps(svg) {
    const id = (runs.get(svg) || 0) + 1;
    runs.set(svg, id);
    if (reduced) {
      setLaps(svg, 1);
      svg.dataset.played = "1";
      return;
    }
    const start = performance.now();
    function frame(now) {
      if (runs.get(svg) !== id) return;
      const t = Math.min(1, (now - start) / 8000);
      setLaps(svg, t);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function maybePlay(svg) {
    if (!svg || svg.dataset.played === "1") return;
    if (reduced) {
      setTime(svg, 2);
      svg.dataset.played = "1";
      return;
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width < 2 || rect.bottom < 0 || rect.top > window.innerHeight * 0.92) return;
    svg.dataset.played = "1";
    play(svg);
  }

  function press(group, value) {
    group.querySelectorAll("button[data-value]").forEach((button) => {
      button.setAttribute("aria-pressed", button.getAttribute("data-value") === value ? "true" : "false");
    });
  }

  function writeUrl(group, chart) {
    const url = new URL(location.href);
    if (group === "ama") url.searchParams.delete("group");
    else url.searchParams.set("group", group);
    if (chart === "a") url.searchParams.delete("chart");
    else url.searchParams.set("chart", chart);
    const next = `${url.pathname}${url.search}${url.hash}`;
    if (next !== `${location.pathname}${location.search}${location.hash}`) history.replaceState(null, "", next);
    document.querySelectorAll(".langs a").forEach((link) => {
      const target = new URL(link.getAttribute("href"), location.origin);
      ["group", "chart"].forEach((key) => {
        const value = url.searchParams.get(key);
        if (value) target.searchParams.set(key, value);
        else target.searchParams.delete(key);
      });
      link.setAttribute("href", `${target.pathname}${target.search}${target.hash}`);
    });
  }

  let layingOut = false;
  function layoutCharts() {
    if (layingOut) return;
    layingOut = true;
    root.querySelectorAll("svg.bump, svg.scatter, svg.lap-replay, svg.gap-chart, svg.trace-chart").forEach((svg) => {
      const box = svg.viewBox && svg.viewBox.baseVal;
      const width = svg.getBoundingClientRect().width;
      if (!box || !box.width || width < 8) return;
      const raw = width * (box.height / box.width);
      const height = Math.max(160, Math.min(1400, raw));
      const next = `${Math.round(height)}px`;
      if (svg.style.height !== next) svg.style.height = next;
      svg.style.width = "100%";
    });
    fitType();
    layingOut = false;
  }

  function fitType() {
    root.querySelectorAll("svg").forEach((svg) => {
      const box = svg.viewBox && svg.viewBox.baseVal;
      const width = svg.getBoundingClientRect().width;
      if (!box || !box.width || width < 8) return;
      const svgScale = width / box.width;
      svg.querySelectorAll("text").forEach((node) => {
        const small = node.classList.contains("axis-label") || node.classList.contains("col") || node.classList.contains("stage-name") || node.closest(".flag");
        const size = small ? 11 : 12;
        const room = 16 * svgScale;
        const target = svg.classList.contains("scatter") ? size : Math.min(size, Math.max(8, room * 0.72));
        const counter = target / (size * svgScale);
        node.setAttribute("font-size", String(size));
        const x = Number(node.getAttribute("x") || 0);
        const y = Number(node.getAttribute("y") || 0);
        node.setAttribute("transform", `translate(${x} ${y}) scale(${counter}) translate(${-x} ${-y})`);
      });
      if (svg.classList.contains("scatter")) {
        const unit = box.width / width;
        svg.querySelectorAll(".sdot circle").forEach((circle) => {
          const ring = circle.dataset.ring === "1";
          circle.setAttribute("r", (4.5 * unit).toFixed(2));
          circle.setAttribute("stroke-width", ((ring ? 2 : 1) * unit).toFixed(2));
        });
      }
    });
  }

  function show(group, chart, replay) {
    controls.dataset.group = group;
    controls.dataset.chart = chart;
    root.querySelectorAll("[data-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.group !== group || panel.dataset.chart !== chart;
    });
    press(controls.querySelector('[data-dash="group"]'), group);
    press(controls.querySelector('[data-dash="chart"]'), chart);
    const select = controls.querySelector("[data-dash-select]");
    if (select) select.value = chart;
    writeUrl(group, chart);
    const svg = root.querySelector(`[data-panel][data-group="${group}"][data-chart="a"] .bump, [data-panel][data-group="${group}"][data-chart="a"] .lap-replay`);
    if (chart === "a" && svg) {
      if (replay) {
        svg.dataset.played = "";
        runs.set(svg, (runs.get(svg) || 0) + 1);
        if (!reduced) {
          if (svg.classList.contains("lap-replay")) setLaps(svg, 1 / Number(svg.dataset.laps || 1));
          else setTime(svg, 0);
        }
      }
      maybePlay(svg);
    }
    fitType();
  }

  function follow(svg, no) {
    const current = svg.dataset.follow || "";
    const next = current === no || no === "213" ? "" : no;
    svg.dataset.follow = next;
    svg.querySelectorAll(".car").forEach((car) => {
      car.classList.toggle("is-follow", car.dataset.no === next);
    });
    const ours = svg.querySelector(".is-ours");
    const followed = svg.querySelector(".is-follow");
    svg.querySelectorAll(".car").forEach((car) => {
      if (!car.classList.contains("is-ours") && !car.classList.contains("is-follow")) svg.appendChild(car);
    });
    if (followed) svg.appendChild(followed);
    if (ours) svg.appendChild(ours);
    const note = svg.querySelector(".back-note");
    if (note) svg.appendChild(note);
    setTime(svg, Number(svg.dataset.t || 2));
  }

  root.addEventListener("click", (event) => {
    const car = event.target.closest(".bump .car, .bump .tag");
    if (car) {
      const svg = car.closest(".bump");
      follow(svg, car.dataset.no);
      return;
    }
    const dot = event.target.closest(".sdot");
    const chip = event.target.closest(".legend-chip");
    if (dot || chip) {
      const block = (dot || chip).closest(".chart-block");
      const id = (dot || chip).dataset.id;
      block.dataset.stick = block.dataset.stick === id ? "" : id;
      markScatter(block.dataset.stick);
      return;
    }
    const lap = event.target.closest(".lap-row, .tower-row");
    if (lap) {
      const detail = lap.nextElementSibling;
      if (!detail) return;
      const open = detail.hidden;
      const list = lap.closest(".lap-list, .tower");
      list.querySelectorAll(".lap-detail").forEach((item) => { item.hidden = true; });
      list.querySelectorAll(".lap-row, .tower-row").forEach((item) => item.setAttribute("aria-expanded", "false"));
      detail.hidden = !open;
      lap.setAttribute("aria-expanded", open ? "true" : "false");
    }
  });

  function markScatter(id) {
    const on = Boolean(id);
    root.querySelectorAll(".scatter").forEach((svg) => svg.classList.toggle("is-filtering", on));
    root.querySelectorAll(".scatter-legend").forEach((list) => list.classList.toggle("is-filtering", on));
    root.querySelectorAll(".sdot, .legend-chip").forEach((el) => {
      el.classList.toggle("is-hot", on && el.dataset.id === id);
    });
    const dot = id ? root.querySelector(`.sdot[data-id="${id}"]`) : null;
    const tip = (dot || root).closest(".chart-block")?.querySelector(".scatter-tip") || root.querySelector(".scatter-tip");
    if (!tip) return;
    if (!dot) {
      tip.textContent = "";
      return;
    }
    const laps = ja ? `${dot.dataset.laps}周` : `${dot.dataset.laps} laps`;
    tip.textContent = `#${dot.dataset.no} ${dot.dataset.driver} · ${dot.dataset.best} · ${laps}`;
    const own = dot.closest(".chart-block")?.querySelector(".scatter-tip");
    if (own) own.textContent = tip.textContent;
  }

  root.addEventListener("pointerover", (event) => {
    const hit = event.target.closest(".sdot, .legend-chip");
    if (hit) markScatter(hit.dataset.id);
  });
  root.addEventListener("pointerout", (event) => {
    const block = event.target.closest(".chart-block");
    if (!block || (event.relatedTarget && block.contains(event.relatedTarget))) return;
    if (block.dataset.stick) return;
    markScatter("");
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest('.dash-panel [data-dash="stage"] button');
    if (!button) return;
    const panel = button.closest(".dash-panel");
    const key = button.dataset.value;
    press(button.parentElement, key);
    const tower = panel.querySelector(".tower");
    if (tower) reorder(tower, key);
  });

  function reorder(list, key) {
    const rows = [...list.children];
    const first = new Map(rows.map((row) => [row, row.getBoundingClientRect()]));
    rows.sort((a, b) => Number(a.dataset[key]) - Number(b.dataset[key]));
    rows.forEach((row) => list.appendChild(row));
    list.dataset.stage = key === "q" ? "quali" : key === "g" ? "grid" : "finish";
    rows.forEach((row) => {
      const nc = row.dataset.nc === "1" && key === "f";
      row.querySelector(".pos").textContent = nc ? "NC" : row.dataset[key];
      if (reduced) return;
      const dy = first.get(row).top - row.getBoundingClientRect().top;
      if (!dy) return;
      row.style.transition = "none";
      row.style.transform = `translateY(${dy}px)`;
      requestAnimationFrame(() => {
        row.style.transition = "transform 1s linear";
        row.style.transform = "";
      });
    });
  }

  const replay = root.querySelector(".dash-replay");
  if (replay) {
    replay.addEventListener("click", () => {
      const group = controls.dataset.group || "ama";
      const svg = root.querySelector(`[data-panel][data-group="${group}"][data-chart="a"] .bump, [data-panel][data-group="${group}"][data-chart="a"] .lap-replay`);
      if (!svg) return;
      svg.dataset.played = "";
      runs.set(svg, (runs.get(svg) || 0) + 1);
      if (reduced) {
        if (svg.classList.contains("lap-replay")) setLaps(svg, 1);
        else setTime(svg, 2);
        svg.dataset.played = "1";
        return;
      }
      if (svg.classList.contains("lap-replay")) setLaps(svg, 1 / Number(svg.dataset.laps || 1));
      else setTime(svg, 0);
      svg.dataset.played = "1";
      play(svg);
    });
  }

  if (window.matchMedia("(min-width: 720px)").matches) {
    document.querySelectorAll(".race-notes details").forEach((node) => { node.open = true; });
  }
  const initialGroup = controls.dataset.group || "ama";
  document.querySelectorAll(".lang-switch a").forEach((link) => {
    const target = new URL(link.getAttribute("href"), location.origin);
    if (initialGroup === "ama") target.searchParams.delete("group");
    else target.searchParams.set("group", initialGroup);
    link.setAttribute("href", `${target.pathname}${target.search}${target.hash}`);
  });
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      fitType();
      if (entry.target.matches(".bump, .lap-replay")) fitType();
    });
  }, { rootMargin: "240px", threshold: 0.15 });
  root.querySelectorAll("svg").forEach((svg) => seen.observe(svg));
  const chartSizes = new ResizeObserver(() => layoutCharts());
  root.querySelectorAll(".chart-block").forEach((block) => chartSizes.observe(block));
  layoutCharts();
  window.addEventListener("resize", layoutCharts);
})();
