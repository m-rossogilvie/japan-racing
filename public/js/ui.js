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

  document.addEventListener("change", (event) => {
    const sel = event.target.closest("select.focus-car");
    const href = sel?.selectedOptions?.[0]?.dataset.href;
    if (href) window.location.assign(href);
  });

  const focusRow = document.querySelector(".tower tr.focus");
  if (focusRow) focusRow.scrollIntoView({ block: "nearest", inline: "nearest" });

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
