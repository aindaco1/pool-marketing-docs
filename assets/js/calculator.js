(() => {
  const byId = id => document.getElementById(id);
  const fields = ["goal", "pledge", "audience"].map(byId);
  const [goal, pledge, audience] = fields;
  const share = byId("share");
  const manual = byId("manual");
  let revision = 0;

  function calculate() {
    revision++;
    manual.hidden = byId("copied").hidden = true;
    const valid = fields.every(el => el.validity.valid);
    byId("valid").hidden = share.disabled = !valid;
    byId("invalid").hidden = valid;
    if (!valid) return;
    const locale = document.documentElement.lang === "es" ? "es-US" : "en-US";
    const money = new Intl.NumberFormat(locale, { style: "currency", currency: "USD" });
    const cents = field => BigInt(Math.round(field.valueAsNumber * 100));
    const price = cents(pledge);
    const target = cents(goal);
    const backers = BigInt(audience.valueAsNumber);
    const needed = (target + price - 1n) / price;
    const total = backers * price;
    const format = amount => money.format((amount / 100n).toString() + "." + String(amount % 100n).padStart(2, "0"));
    byId("required").textContent = needed.toLocaleString(locale);
    byId("raised").textContent = format(total);
    byId("gap").textContent = format(target > total ? target - total : 0n);
    byId("more").textContent = (needed > backers ? needed - backers : 0n).toLocaleString(locale);
    byId("fill").style.width = Math.min(100, Number(total * 10000n / target) / 100) + "%";
  }

  const params = new URLSearchParams(location.hash.slice(1));
  fields.forEach(field => {
    const value = params.get(field.id);
    if (value && /^\d{1,9}(\.\d{1,2})?$/.test(value)) {
      field.value = value;
      if (!field.validity.valid) field.value = field.defaultValue;
    }
    field.addEventListener("input", calculate);
  });
  document.querySelectorAll("[data-goal]").forEach(button => {
    button.addEventListener("click", () => {
      goal.value = button.dataset.goal;
      calculate();
      goal.focus();
    });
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
