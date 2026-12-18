// Keep the original per-attempt receipts. The village records spending separately.
(() => {
  "use strict";
  const prefix = "tin_reward_";
  const villageKey = "tin_village_v1";
  const levels = [
    { title: "Dealurile", names: ["Casa cu boltă", "Casa țesătoarei", "Casa olarului", "Casa cu terasă",
      "Casa brutarului", "Casa negustorului", "Casa cu obloane", "Casa cu cupolă"] },
    { title: "Portul", names: ["Casa pescarului", "Casa corăbierului", "Casa de pe chei", "Casa cu ancoră",
      "Casa vâslașului", "Casa cu pânze", "Casa de pe faleză", "Casa din golf"] },
    { title: "Cetatea", names: ["Casa de la poartă", "Casa cărturarului", "Casa pietrarului", "Casa cu pridvor",
      "Casa din piață", "Casa argintarului", "Casa de pe zid", "Casa de pe culme"] },
  ];
  const houses = levels.flatMap(({names}, level) => names.map((name, slot) => ({
    id: level * 8 + slot + 1, level, slot, name, cost: (slot + 1) * 5 + level * 10,
    art: (slot + level * 3) % 8 + 1,
  })));
  const validCost = (paid, h) => valid(paid[h.id]) && paid[h.id] > 0;
  const unlocked = paid => {
    const next = houses.find(h => !validCost(paid, h));
    return next ? next.level : levels.length - 1;
  };

  const valid = n => Number.isSafeInteger(n) && n >= 0;
  const label = n => `${n} ${n === 1 ? "talant" : (n % 100 >= 20 || (n && n % 100 === 0)) ? "de talanți" : "talanți"}`;
  const units = (item, result) => item.sec === "mt" ? result.pts / 2 : Number(result.pts === result.max);

  // The number is cumulative within an attempt. Checking, reloading and
  // finishing can all describe the same answers, so never add the sum twice.
  function credit(attempt, total) {
    if (!attempt || !valid(total)) return 0;
    try {
      const key = prefix + attempt;
      const saved = Number(localStorage.getItem(key));
      const prior = valid(saved) ? saved : 0;
      if (total <= prior) return 0;
      localStorage.setItem(key, String(total));
      return total - prior;
    } catch { return 0; }
  }

  function wallet() {
    try {
      let earned = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(prefix)) continue;
        const amount = Number(localStorage.getItem(key));
        if (valid(amount)) earned += amount;
      }
      const paid = JSON.parse(localStorage.getItem(villageKey) ?? '{}');
      if (!paid || typeof paid !== "object" || Array.isArray(paid)) throw Error();
      const built = houses.filter(h => validCost(paid,h));
      const spent = built.reduce((sum,h) => sum + paid[h.id], 0);
      return { earned, spent, balance: Math.max(0, earned - spent), count: built.length, level: unlocked(paid), paid };
    } catch {
      return { earned: 0, spent: 0, balance: 0, count: 0, level: 0, paid: {}, unavailable: true };
    }
  }

  function build(id) {
    const house = houses.find(h => h.id === id);
    if (!house) return Promise.resolve(false);
    const purchase = () => {
      const state = wallet();
      if (state.unavailable) return null;
      if (house.level > state.level || state.paid[id] || state.balance < house.cost) return false;
      try {
        localStorage.setItem(villageKey, JSON.stringify({ ...state.paid, [id]: house.cost }));
        return true;
      } catch { return null; }
    };
    // Two tabs may have opened different sites when the same balance was shown.
    return navigator.locks ? navigator.locks.request(villageKey, purchase).catch(() => null) : Promise.resolve(purchase());
  }
  window.TIN_TALENTS = { credit, wallet, build, houses, levels, label, units, villageKey, prefix };
})();
