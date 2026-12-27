(function () {
  const menu = document.querySelector("#site-menu");
  const summary = menu?.querySelector("summary");
  if (!menu || !summary) return;

  function sync() {
    summary.setAttribute("aria-expanded", menu.open ? "true" : "false");
    document.body.classList.toggle("menu-open", menu.open);
  }

  menu.addEventListener("toggle", sync);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      summary.focus();
    }
  });
})();
