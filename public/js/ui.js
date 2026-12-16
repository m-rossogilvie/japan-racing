(function () {
  const menuBtn = document.querySelector(".site-header .menu-btn");
  const sheet = document.querySelector(".menu-sheet");
  let lastFocus = null;

  function openMenu() {
    if (!sheet || !menuBtn) return;
    lastFocus = document.activeElement;
    sheet.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    const close = sheet.querySelector(".menu-close");
    if (close) close.focus();
  }
  function closeMenu() {
    if (!sheet || !menuBtn) return;
    sheet.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (menuBtn && sheet) {
    menuBtn.addEventListener("click", () => (sheet.hidden ? openMenu() : closeMenu()));
    sheet.querySelector(".menu-close")?.addEventListener("click", closeMenu);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !sheet.hidden) closeMenu();
    });
  }

  const combo = document.querySelector("[data-combo]");
  if (combo) {
    const btn = combo.querySelector(".combo-btn");
    const pop = combo.querySelector(".combo-pop");
    const input = combo.querySelector(".combo-q");
    const list = combo.querySelector(".combo-list");
    const opts = () => [...list.querySelectorAll('[role="option"]')];
    const visible = () => opts().filter((opt) => !opt.hidden);
    function setActive(opt) {
      opts().forEach((item) => item.classList.toggle("is-active", item === opt));
      if (opt) input.setAttribute("aria-activedescendant", opt.id);
      else input.removeAttribute("aria-activedescendant");
      if (opt && list.contains(opt)) {
        const edge = () => list.getBoundingClientRect().top;
        list.scrollTop += opt.getBoundingClientRect().top - edge();
        const first = [...list.querySelectorAll("[role=option]")].find((item) => !item.hidden && item.getBoundingClientRect().bottom > edge() + 1);
        if (first) {
          const over = edge() - first.getBoundingClientRect().top;
          if (over > 1) list.scrollTop -= over;
        }
      }
    }
    function open() {
      pop.hidden = false;
      combo.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      input.value = "";
      opts().forEach((opt) => { opt.hidden = false; });
      setActive(list.querySelector('[aria-selected="true"]'));
      input.focus();
    }
    function close(returnFocus) {
      pop.hidden = true;
      combo.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
      if (returnFocus) btn.focus();
    }
    function choose(opt) {
      const href = opt?.dataset.href;
      if (href) window.location.assign(href);
    }
    btn.addEventListener("click", () => (pop.hidden ? open() : close(false)));
    btn.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      opts().forEach((opt) => { opt.hidden = q && !opt.dataset.q.toLowerCase().includes(q); });
      setActive(visible()[0] || null);
    });
    input.addEventListener("keydown", (event) => {
      const items = visible();
      const index = items.findIndex((opt) => opt.classList.contains("is-active"));
      if (event.key === "Escape") { event.preventDefault(); close(true); }
      else if (event.key === "ArrowDown") { event.preventDefault(); setActive(items[Math.min(items.length - 1, index + 1)] || items[0]); }
      else if (event.key === "ArrowUp") { event.preventDefault(); setActive(items[Math.max(0, index - 1)] || items[0]); }
      else if (event.key === "Home") { event.preventDefault(); setActive(items[0]); }
      else if (event.key === "End") { event.preventDefault(); setActive(items[items.length - 1]); }
      else if (event.key === "Enter") {
        event.preventDefault();
        choose(items.find((opt) => opt.classList.contains("is-active")) || items.find((opt) => opt.getAttribute("aria-selected") === "true"));
      }
    });
    list.addEventListener("mousemove", (event) => {
      const opt = event.target.closest('[role="option"]');
      if (opt && !opt.hidden) setActive(opt);
    });
    document.addEventListener("click", (event) => {
      if (!pop.hidden && !combo.contains(event.target)) close(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !pop.hidden) close(true);
    });
  }

  const bar = document.querySelector(".section-bar .container");
  function fitBar() {
    if (!bar) return;
    bar.classList.remove("bar-row");
    if (bar.getBoundingClientRect().width <= 1440) return;
    bar.classList.add("bar-row");
    const jump = bar.querySelector(".jump");
    const val = bar.querySelector(".combo-val");
    const sel = bar.querySelector(".sel");
    const jumpBox = jump.getBoundingClientRect();
    const linksFit = [...jump.querySelectorAll("a")].every((link) => {
      const box = link.getBoundingClientRect();
      return box.left >= jumpBox.left - 1 && box.right <= jumpBox.right + 1;
    });
    const nameFits = !val || val.scrollWidth <= val.clientWidth + 1;
    const wrapped = sel.scrollHeight > sel.clientHeight + 8;
    const overflow = bar.scrollWidth > bar.clientWidth + 1;
    if (!linksFit || !nameFits || wrapped || overflow) bar.classList.remove("bar-row");
  }
  fitBar();
  window.addEventListener("resize", fitBar);
  document.fonts?.ready.then(fitBar);

  const focusRow = document.querySelector(".tower tr.focus");
  const towerWrap = focusRow?.closest(".table-wrap");
  if (focusRow && towerWrap && towerWrap.scrollHeight > towerWrap.clientHeight + 8) {
    towerWrap.scrollTop = focusRow.offsetTop - towerWrap.clientHeight / 2;
  }

  const compact = document.querySelector(".sel-compact");
  if (compact) {
    compact.addEventListener("click", () => {
      let dialog = document.querySelector(".picker");
      if (!dialog) {
        dialog = document.createElement("div");
        dialog.className = "picker";
        dialog.innerHTML = `<form><p class="kicker">Showing</p>${document.querySelector(".sel")?.innerHTML || ""}<div class="cta"><button type="button" class="btn btn-primary picker-close">Close</button></div></form>`;
        document.body.appendChild(dialog);
        dialog.querySelector(".picker-close").addEventListener("click", () => { dialog.hidden = true; });
      }
      dialog.hidden = false;
    });
  }

  const tip = document.createElement("p");
  tip.className = "tip";
  tip.hidden = true;
  document.body.appendChild(tip);
  function showTip(text, x, y) {
    if (!text) return;
    tip.textContent = text;
    tip.hidden = false;
    tip.style.left = Math.min(x + 12, window.innerWidth - tip.offsetWidth - 8) + "px";
    tip.style.top = Math.min(y + 16, window.innerHeight - 40) + "px";
  }
  document.addEventListener("pointerover", (event) => {
    const node = event.target.closest("svg title");
    const host = event.target.closest("circle, rect, .seg, .bar");
    const title = host?.querySelector("title")?.textContent || host?.getAttribute("title");
    if (title) showTip(title, event.clientX, event.clientY);
  });
  document.addEventListener("pointermove", (event) => {
    if (!tip.hidden) showTip(tip.textContent, event.clientX, event.clientY);
  });
  document.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget || !event.relatedTarget.closest?.("circle, rect, .seg")) tip.hidden = true;
  });
  document.addEventListener("click", (event) => {
    const host = event.target.closest("circle, rect");
    const title = host?.querySelector("title")?.textContent;
    if (title) showTip(title, event.clientX, event.clientY);
  });

  const notes = () => {
    const wide = matchMedia("(min-width:64em)").matches;
    document.querySelectorAll("details.note").forEach((node, index) => { node.open = wide || index === 0; });
  };
  notes();
  matchMedia("(min-width:64em)").addEventListener("change", notes);

  const packedWidth = new WeakMap();
  function layoutGalleries(force) {
    document.querySelectorAll(".gallery").forEach((gallery) => {
      const container = gallery.clientWidth;
      if (!container) return;
      if (!force && packedWidth.get(gallery) === container) return;
      packedWidth.set(gallery, container);
      const gap = parseFloat(getComputedStyle(gallery).rowGap) || 0;
      const shots = [...gallery.querySelectorAll(".shot")];
      shots.forEach((shot) => gallery.appendChild(shot));
      gallery.querySelectorAll(".grow").forEach((row) => row.remove());
      const visible = shots.filter((shot) => !shot.hidden);
      const featured = visible.filter((shot) => shot.classList.contains("featured"));
      const rest = visible.filter((shot) => !shot.classList.contains("featured"));
      const lines = [];
      const per = container < 560 ? 1 : 2;
      for (let i = 0; i < featured.length; i += per) lines.push(featured.slice(i, i + per));
      const target = container < 560 ? 220 : Math.min(300, Math.max(180, container / 4.6));
      lines.push(...pack(rest, container, gap, target));
      const full = lines.reduce((max, line) => Math.max(max, line.length), 0);
      lines.forEach((line) => {
        const row = document.createElement("div");
        row.className = "grow";
        line.forEach((shot) => row.appendChild(shot));
        gallery.appendChild(row);
        const fill = (container - gap * (line.length - 1)) / sumAr(line);
        const featuredRow = line.some((shot) => shot.classList.contains("featured"));
        const capSingle = featuredRow && line.length === 1 && container >= 560 && fill > 640;
        const capTail = !featuredRow && line.length < full && lines.length > 1 && fill > target * 1.25;
        placeRow(line, container, gap, capSingle ? 640 : capTail ? target : fill);
      });
    });
  }
  function sumAr(row) {
    return row.reduce((sum, shot) => sum + Number(shot.dataset.ar), 0);
  }
  function placeRow(row, container, gap, height) {
    if (!row.length) return;
    const fill = (container - gap * (row.length - 1)) / sumAr(row);
    const h = Math.min(fill, height);
    const stretch = Math.abs(h - fill) < 0.5;
    const px = Math.max(1, Math.round(h));
    let used = 0;
    row.forEach((shot, i) => {
      const width = stretch && i === row.length - 1
        ? Math.max(1, container - gap * (row.length - 1) - used)
        : Math.max(1, Math.round(px * Number(shot.dataset.ar)));
      used += width;
      shot.style.flex = "0 0 auto";
      shot.style.width = width + "px";
      shot.style.height = px + "px";
    });
  }
  function pack(items, container, gap, target) {
    const rows = [];
    let row = [];
    let aspect = 0;
    items.forEach((shot) => {
      const ar = Number(shot.dataset.ar);
      const width = (aspect + ar) * target + gap * row.length;
      if (row.length && width > container + 1) {
        rows.push(row);
        row = [];
        aspect = 0;
      }
      row.push(shot);
      aspect += ar;
    });
    if (row.length) rows.push(row);
    if (rows.length > 1 && rows.at(-1).length < rows.at(-2).length) {
      const merged = rows.at(-2).concat(rows.at(-1));
      const mergedH = (container - gap * (merged.length - 1)) / sumAr(merged);
      if (mergedH >= 150) rows.splice(-2, 2, merged);
    }
    return rows;
  }

  const filters = document.querySelector(".filters");
  const lightbox = document.querySelector(".lightbox");
  if (document.querySelector(".gallery")) {
    layoutGalleries(true);
    if ("ResizeObserver" in window) {
      let frame = 0;
      const relayout = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => layoutGalleries(false));
      };
      document.querySelectorAll(".gallery").forEach((gallery) => new ResizeObserver(relayout).observe(gallery));
    }
  }
  if (filters && lightbox) {
    const shots = () => [...document.querySelectorAll(".shot")].filter((shot) => !shot.hidden);
    let index = 0;
    const img = lightbox.querySelector("#lb-img");
    const cap = lightbox.querySelector("#lb-cap");
    const credit = lightbox.querySelector("#lb-credit");
    function show(i) {
      const items = shots();
      if (!items.length) return;
      index = (i + items.length) % items.length;
      const shot = items[index];
      img.src = shot.dataset.full;
      img.width = shot.dataset.w;
      img.height = shot.dataset.h;
      img.alt = shot.dataset.cap;
      cap.textContent = shot.dataset.cap;
      credit.textContent = shot.dataset.credit;
    }
    function openAt(shot) {
      const items = shots();
      show(items.indexOf(shot));
      lightbox.showModal();
      lightbox.querySelector(".lb-close").focus();
    }
    document.querySelectorAll(".shot-open").forEach((button) => {
      button.addEventListener("click", () => openAt(button.closest(".shot")));
    });
    lightbox.querySelector(".lb-close").addEventListener("click", () => lightbox.close());
    lightbox.querySelector(".lb-prev").addEventListener("click", () => show(index - 1));
    lightbox.querySelector(".lb-next").addEventListener("click", () => show(index + 1));
    lightbox.addEventListener("cancel", (event) => { event.preventDefault(); lightbox.close(); });
    lightbox.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") { event.preventDefault(); show(index - 1); }
      else if (event.key === "ArrowRight") { event.preventDefault(); show(index + 1); }
      else if (event.key === "Tab") {
        const nodes = [...lightbox.querySelectorAll("button")];
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    let touchX = 0;
    lightbox.addEventListener("touchstart", (event) => { touchX = event.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", (event) => {
      const dx = event.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
    filters.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-filter]");
      if (!button) return;
      const filter = button.dataset.filter;
      filters.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", item === button ? "true" : "false"));
      document.querySelectorAll(".gallery").forEach((gallery) => {
        let shown = 0;
        gallery.querySelectorAll(".shot").forEach((shot) => {
          const cars = (shot.dataset.cars || "").split(/\s+/);
          const keep = filter === "all" || cars.includes(filter);
          shot.hidden = !keep;
          if (keep) shown += 1;
        });
        const note = gallery.nextElementSibling;
        if (note && note.classList.contains("none-photos")) note.hidden = shown !== 0;
      });
      layoutGalleries(true);
    });
  }

  const root = document.querySelector(".dash");
  if (root && "ResizeObserver" in window) {
    let frame = 0;
    const redraw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        root.querySelectorAll("svg.chart").forEach((svg) => {
          svg.style.width = "100%";
        });
      });
    };
    new ResizeObserver(redraw).observe(root);
    window.addEventListener("resize", redraw);
  }
})();
