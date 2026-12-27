(function () {
  const board = document.querySelector("#sched-board");
  if (!board) return;

  const chrono = document.querySelector("#sched-chrono");
  const groups = document.querySelector("#sched-groups");
  const empty = document.querySelector("#sched-empty");
  const count = document.querySelector("#sched-count");
  const filterBtns = [...document.querySelectorAll("[data-filter]")];
  const viewBtns = [...document.querySelectorAll("[data-view]")];
  const rows = [...board.querySelectorAll(".sched-row")];
  const labels = {
    shown: board.dataset.shown || "{n} meetings",
    one: board.dataset.one || "1 meeting",
  };

  function params() {
    const url = new URL(location.href);
    return {
      filter: url.searchParams.get("class") || "all",
      view: url.searchParams.get("view") || "date",
    };
  }

  function writeParams(filter, view) {
    const url = new URL(location.href);
    if (filter === "all") url.searchParams.delete("class");
    else url.searchParams.set("class", filter);
    if (view === "date") url.searchParams.delete("view");
    else url.searchParams.set("view", view);
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  function matches(row, filter) {
    if (filter === "all") return true;
    return (row.dataset.flags || "").split(/\s+/).includes(filter);
  }

  function apply() {
    const state = params();
    const filter = ["all", "vgranz", "vita", "mec120"].includes(state.filter) ? state.filter : "all";
    const view = state.view === "series" ? "series" : "date";
    let visible = 0;
    rows.forEach((row) => {
      const on = matches(row, filter);
      row.hidden = !on;
      if (on && ((view === "date" && chrono.contains(row)) || (view === "series" && groups.contains(row)))) visible += 1;
    });
    document.querySelectorAll(".sched-group").forEach((group) => {
      const any = [...group.querySelectorAll(".sched-row")].some((row) => !row.hidden);
      group.hidden = !any;
    });
    chrono.hidden = view !== "date";
    groups.hidden = view !== "series";
    empty.hidden = visible !== 0;
    if (count) count.textContent = visible === 1 ? labels.one : labels.shown.replace("{n}", String(visible));
    filterBtns.forEach((btn) => btn.setAttribute("aria-pressed", btn.dataset.filter === filter ? "true" : "false"));
    viewBtns.forEach((btn) => btn.setAttribute("aria-pressed", btn.dataset.view === view ? "true" : "false"));
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      writeParams(btn.dataset.filter, params().view === "series" ? "series" : "date");
      apply();
    });
  });
  viewBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      writeParams(params().filter || "all", btn.dataset.view);
      apply();
    });
  });

  apply();
})();
