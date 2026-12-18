(() => {
  "use strict";
  const deviceKey = "tin_prize_device_v1";
  const deliveredKey = "tin_prize_delivered_v1";

  async function rpc(method, body) {
    const {supabaseUrl, supabaseKey} = window.CONFIG;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(supabaseUrl + "/rest/v1/rpc/village_" + method, {
        method: "POST", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json", apikey: supabaseKey, Authorization: "Bearer " + supabaseKey },
        body: JSON.stringify(body), signal: controller.signal,
      });
      if (!response.ok) throw Error("Registrul nu a răspuns.");
      const record = await response.json();
      if (!record?.status) throw Error("Răspuns incomplet.");
      return record;
    } finally { clearTimeout(timeout); }
  }
  function device() {
    let token = localStorage.getItem(deviceKey);
    if (!token) {
      // Random for this installation only. No account or device fingerprint.
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      token = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(deviceKey, token);
    }
    return token;
  }
  function delivered() {
    try { return localStorage.getItem(deliveredKey) === "1"; }
    catch { return false; }
  }
  function watch(dialog, signal, redraw) {
    const title = dialog.querySelector("h2");
    const help = dialog.querySelector("[data-instructions]");
    const status = dialog.querySelector("[data-ticket]");
    let timer, pending = false;
    const stop = () => clearTimeout(timer);
    const active = () => !signal.aborted && dialog.open;
    function showClaimed() {
      stop();
      title.textContent = "Ai primit premiul!";
      help.textContent = "Felicitări pentru cele 24 de case! Poți continua să strângi talanți.";
      status.textContent = "Premiu deja ridicat";
      redraw();
    }
    async function refresh() {
      stop();
      if (!active() || document.hidden || pending) return;
      if (delivered()) return showClaimed();
      const {count, paid, earned, spent} = window.TIN_TALENTS.wallet();
      if (count !== 24 || spent !== 780 || earned < spent) {
        status.textContent = "Verifică dacă toate casele au fost plătite.";
        return;
      }
      pending = true;
      let delay = 8000;
      try {
        if (!navigator.onLine) throw Error();
        const getDevice = () => device();
        const id = navigator.locks ? await navigator.locks.request(deviceKey, getDevice) : getDevice();
        const r = await rpc("ticket", {p_device: id, p_paid: paid, p_earned: Math.min(780, earned)});
        if (r.status === "claimed") {
          try { localStorage.setItem(deliveredKey,"1"); } catch {}
          if (active()) showClaimed();
          return;
        }
        if (r.status !== "ready" || !/^\d{8}$/.test(r.ticket)) throw Error();
        if (active()) {
          const label = "Premiul nr. " + String(r.ticket).replace(/^(....)/, "$1 ");
          if (status.textContent !== label) status.textContent = label;
        }
      } catch {
        if (active()) status.textContent = "Ai nevoie de internet pentru verificare. Reîncercăm automat.";
        delay = 15000;
      } finally { pending = false; }
      if (active() && !delivered()) timer = setTimeout(refresh, delay);
    }
    dialog.addEventListener("close", stop, {signal});
    signal.addEventListener("abort", stop, {once:true});
    document.addEventListener("visibilitychange", refresh, {signal});
    window.addEventListener("online", refresh, {signal});
    window.addEventListener("storage", e => {
      if (e.key === deliveredKey && delivered()) showClaimed();
    }, {signal});
    return () => {
      if (!delivered()) status.textContent = "Verificăm premiul…";
      dialog.showModal();
      refresh();
    };
  }
  window.TIN_PRIZES = {rpc, delivered, watch};
})();
