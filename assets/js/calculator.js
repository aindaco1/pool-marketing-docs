(() => {
  const byId = id => document.getElementById(id);
  const fields = Array.from(document.querySelectorAll(".entries input"));
  const goal = byId("goal");
  const share = byId("share");
  const manual = byId("manual");
  let revision = 0;

  function calculate() {
    revision++;
    manual.hidden = byId("copied").hidden = true;
    const valid = fields.every(el => el.validity.valid);
    byId("valid").hidden = share.disabled = !valid;
    byId("invalid").hidden = valid;
    byId("exampleFee").textContent = byId("compactNet").textContent = "—";
    for (const button of document.querySelectorAll("[data-fee]")) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.fee) === byId("platform").valueAsNumber));
    }
    if (!valid) return;
    const locale = document.documentElement.lang === "es" ? "es-US" : "en-US";
    const money = new Intl.NumberFormat(locale, { style: "currency", currency: "USD" });
    const data = Object.fromEntries(fields.map(field => [
      field.id, BigInt(Math.round(field.valueAsNumber * (field.id === "audience" ? 1 : 100)))
    ]));
    const plan = campaignPlan(data);
    function format(value) {
      const n = value < 0n ? -value : value;
      return money.format((value < 0n ? "-" : "") + (n / 100n).toString() + "." + String(n % 100n).padStart(2, "0"));
    }
    const count = n => n.toLocaleString(locale);
    byId("required").textContent = count(plan.needed);
    byId("more").textContent = count(plan.more);
    byId("packages").textContent = count(plan.packages);
    byId("raised").textContent = format(plan.gross);
    for (const id of ["gap", "net", "atGoal", "unit", "making", "packing", "postage", "fees", "commission",
                      "taxes", "reserve", "overhead", "costs", "exampleFee"]) {
      byId(id).textContent = format(plan[id]);
    }
    byId("compactNet").textContent = format(plan.net);
    byId("net").classList.toggle("negative", plan.net < 0n);
    byId("reverse").hidden = plan.netGoal === null;
    byId("shortfall").hidden = plan.netGoal !== null;
    byId("netGoal").textContent = plan.netGoal === null ? "" : format(plan.netGoal);
    byId("netGoalCount").textContent = plan.netGoalCount === null ? "" : count(plan.netGoalCount);
    byId("targetAmount").textContent = format(data.goal);
    byId("fill").style.width = Math.min(100, Number(plan.gross * 10000n / data.goal) / 100) + "%";
  }

  function loadPlan() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (!fields.some(f => params.has(f.id))) return;
    for (const field of fields) {
      const value = params.get(field.id);
      field.value = field.defaultValue;
      if (value && /^\d{1,9}(\.\d{1,2})?$/.test(value)) {
        field.value = value;
        if (!field.validity.valid) field.value = field.defaultValue;
      }
      if (field.value !== field.defaultValue && field.closest("details")) field.closest("details").open = true;
    }
    calculate();
  }
  fields.forEach(field => field.addEventListener("input", calculate));
  window.addEventListener("hashchange", loadPlan);
  loadPlan();
  document.querySelectorAll("[data-goal]").forEach(button => {
    button.addEventListener("click", () => {
      goal.value = button.dataset.goal;
      calculate();
      goal.focus();
    });
  });
  document.querySelectorAll("[data-fee]").forEach(button => {
    button.addEventListener("click", () => {
      byId("platform").value = button.dataset.fee;
      calculate();
    });
  });
  byId("reset").addEventListener("click", () => {
    fields.forEach(field => { field.value = field.defaultValue; });
    history.replaceState(null, "", location.pathname + location.search);
    calculate();
    goal.focus();
  });
  share.addEventListener("click", async () => {
    const current = revision;
    const url = new URL(location.pathname, location.origin);
    if (document.documentElement.lang === "es") url.searchParams.set("lang", "es");
    url.hash = new URLSearchParams(fields.map(f => [f.id, String(f.valueAsNumber)]));
    try {
      await navigator.clipboard.writeText(url.href);
      if (revision === current) byId("copied").hidden = false;
    } catch {
      if (revision !== current) return;
      manual.hidden = false;
      const input = manual.querySelector("input");
      input.value = url.href;
      input.select();
    }
  });
  new MutationObserver(calculate).observe(document.documentElement, {attributeFilter: ["lang"]});
  calculate();
})();
