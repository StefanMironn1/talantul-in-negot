(() => {
  "use strict";
  const {houses, label, wallet, build, levels, villageKey, prefix} = window.TIN_TALENTS;
  const prizes = window.TIN_PRIZES;
  const prizeLabel = () => prizes.delivered() ? "Premiu ridicat" : "Vezi premiul";
  const cut = (name, cls = "") => `<img alt="" class="${cls}" src="/story/${name}.webp">`;
  const coin = cut("coin", "talent-gold");
  const jar = `<img alt="" src="/img/talents-jar.webp" width="100" height="100">`;

  function shortcut() {
    const {balance,count} = wallet();
    return `<a class="village-link" href="#sat">${cut("house-1","village-thumb")}
      <span><b>Satul meu</b><small>${count === houses.length ? prizeLabel() : count + " din " + houses.length + " de case"}</small></span>
      <span class="talent-balance">${coin}${label(balance)}</span></a>`;
  }

  function deposit(amount, animate) {
    if (!amount) return "";
    return `<span class="talent-deposit${animate ? " is-dropping" : ""}">
      <span aria-hidden="true">${jar}${coin}</span>+${label(amount)}</span>`;
  }

  function result(earned, animate) {
    const {balance, paid, count, unavailable} = wallet();
    const next = houses.find(h => !paid[h.id]);
    const tip = unavailable ? "Activează stocarea locală pentru a păstra talanții." : !next ? "Ai construit toate casele. " + prizeLabel() + "." : balance >= next.cost ?
      "Ai destui talanți pentru o casă." : `Îți mai trebuie ${label(next.cost - balance)} pentru următoarea casă.`;
    return `<a href="#sat" class="village-result">
      <span class="talent-pot${animate && earned ? " is-dropping" : ""}" aria-hidden="true">${jar}${coin}</span>
      <span><b>${label(balance)} în borcan</b><small>${tip}</small></span>
      <strong>${next ? "Satul meu" : prizeLabel()} · ${count}/${houses.length} <span aria-hidden="true">→</span></strong>
    </a>`;
  }

  function mount(el, {categories, tests, resume, signal}) {
    let level = -1, choice, buying = false;
    const get = selector => el.querySelector(selector);
    const buttons = [];
    el.addEventListener("error", ({target}) => {
      if (!(target instanceof HTMLImageElement)) return;
      target.hidden = true;
      if (target.classList.contains("lot-house")) target.closest("button").classList.add("missing-house");
    }, {capture:true, signal});
    window.addEventListener("online", () => {
      for (const img of el.querySelectorAll("img[hidden]")) {
        img.closest("button")?.classList.remove("missing-house");
        img.hidden = false;
        img.src = img.src;
      }
    }, {signal});
    function showLevel(index, state) {
      level = index;
      const list = houses.filter(h => h.level === level);
      choice = list.find(h => !state.paid[h.id]) || list[0];
      const map = get(".hamlet-map");
      map.dataset.level = level;
      const scenery = [
        cut("hills","map-hills"),
        cut("market","map-market")+cut("waves-2","map-sea")+cut("boat-1","map-ship")+cut("boat-2","map-ship two")+cut("waves","map-water"),
        cut("market","map-market")+cut("court","map-gate"),
      ];
      map.innerHTML = `<div class="hamlet-sky" aria-hidden="true">${cut("sky","map-day")}${cut("stars","map-stars")}${scenery[level]}</div>
          <div class="hamlet-land" aria-hidden="true"><i></i><i></i><i></i></div>
          ${cut("olive","orchard tree-left")}${cut("olive","orchard tree-right")}
          ${cut("sprig-left","orchard grain-left")}${cut("sprig-right","orchard grain-right")}
          ${list.map(({id,slot,art,cost}) => `<button type="button" class="hamlet-lot lot-${slot+1}" data-house="${id}">
            ${cut("house-" + art,"lot-house")}
            <span class="lot-number">${slot+1}</span><span class="lot-price">${coin}${cost}</span>
            <span class="lot-built" aria-hidden="true">✓</span>
          </button>`).join("")}`;
      buttons.splice(0,buttons.length,...map.querySelectorAll("[data-house]"));
    }
    el.innerHTML = `<section class="hamlet" aria-labelledby="hamlet-title">
        <header class="hamlet-intro">
          <div class="hamlet-jar" data-jar aria-hidden="true">${jar}</div>
          <div><h1 id="hamlet-title">Satul meu</h1>
          <div class="hamlet-balance">${coin}<b data-balance></b></div>
          <span data-count></span></div>
        </header>
        <div class="hamlet-world">
          <div class="hamlet-levels" role="group" aria-label="Nivelurile satului">
            ${levels.map(({title},i)=>`<button type="button" data-world="${i}"><span aria-hidden="true">${i+1}</span> ${title}</button>`).join("")}
          </div>
          <div class="hamlet-map" role="group" aria-label="Alege locul unei case"></div>
        </div>
        <div class="hamlet-controls">
          <button type="button" class="hamlet-next" hidden></button>
          <div class="hamlet-choice"></div>
          <div class="hamlet-message" role="status" aria-live="polite"></div>
          <div class="hamlet-school">${resume}<a class="hamlet-study" href="${tests}">${resume ? "Alege alt test" : "Începe un test"} <span aria-hidden="true">→</span></a></div>
        </div>
        <footer class="hamlet-note"><p>Fiecare răspuns corect îți aduce un talant. Alege o casă și apasă „Construiește”.</p>
          <p data-totals></p><p>Deschizi următorul nivel după 8 case. Construiește toate cele 24 de case pentru a primi un premiu.</p><p>Satul și talanții se salvează automat în acest browser. Folosește același dispozitiv.</p></footer>
      </section>
      <dialog class="prize-dialog" aria-labelledby="prize-heading">
        <div class="prize-art" aria-hidden="true">${cut("stars")}${cut("house-1")}${cut("house-8")}${cut("house-3")}</div>
        <p>3 niveluri · 24 de case construite</p>
        <h2 id="prize-heading">Ai câștigat un premiu!</h2>
        <p data-instructions>Vino personal la <b>${window.CONFIG.author}</b> și arată-i acest ecran ca să îți revendici premiul.</p>
        <div data-ticket role="status" aria-live="polite"></div>
        <form method="dialog"><button autofocus>Înapoi la sat</button></form>
      </dialog>`;

    const openPrize = prizes.watch(get(".prize-dialog"), signal, () => draw());
    function prize() {
      if (wallet().count === houses.length) openPrize();
    }
    function draw(message = "") {
      const state = wallet();
      const {balance, earned, spent, paid, count, unavailable} = state;
      if (level < 0 || level > state.level) showLevel(state.level, state);
      const all = count === houses.length;
      const levelCount = houses.filter(h => h.level === level && paid[h.id]).length;
      const next = get(".hamlet-next");
      next.hidden = !all && level >= state.level;
      next.textContent = all ? (prizes.delivered() ? "Premiu ridicat" : "Vezi premiul tău") : "Continuă în " + (levels[level+1]?.title || "") + " →";
      el.querySelectorAll("[data-world]").forEach((btn, i) => {
        btn.disabled = i > state.level;
        btn.setAttribute("aria-pressed", String(i === level));
        btn.title = `Nivelul ${i+1} · ${levels[i].title}${btn.disabled ? " · termină nivelul anterior" : ""}`;
        btn.firstElementChild.textContent = i < state.level || all ? "✓" : i+1;
      });
      const {id, name, cost} = choice;
      const owned = !!paid[id];
      const category = categories[choice.slot];
      get("b[data-balance]").textContent = label(balance);
      get("[data-count]").textContent = all ? "Toate cele 24 de case sunt gata!" : `${levelCount}/8 case aici · ${count}/24 pentru premiu`;
      get("[data-totals]").textContent = `${label(earned)} în total · ${spent} pentru case`;
      const pot = get("[data-jar]");
      pot.dataset.balance = balance;
      const image = pot.querySelector("img");
      const source = balance > 0 ? "/img/talents-jar-full.webp" : "/img/talents-jar.webp";
      if (image.getAttribute("src") !== source) image.src = source;
      buttons.forEach((b, i) => {
        const h = houses[level * 8 + i];
        const built = !!paid[h.id];
        b.classList.toggle("built",built);
        b.classList.toggle("affordable",!built && balance >= h.cost);
        b.setAttribute("aria-label", h.name + (built ? ", construită" : ", " + label(h.cost)));
        b.setAttribute("aria-pressed", String(h.id === id));
      });
      const remaining = cost - balance;
      const detail = owned ? `Ai construit casa cu ${label(paid[id])}.` :
        remaining > 0 ? `Mai strânge ${label(remaining)}.` : `După construcție ai ${label(balance - cost)}.`;
      const primary = owned
        ? `<a class="house-door" href="#c-${category.id}">Teste · ${category.short} →</a>`
        : `<button type="button" data-buy class="house-buy" ${remaining > 0 || unavailable || buying ? "disabled" : ""}>Construiește · ${coin}${cost}<span class="visually-hidden"> talanți</span></button>`;
      get(".hamlet-choice").innerHTML = `${cut("house-"+choice.art,"choice-icon")}<div><h2>${name}</h2><p>${detail}</p></div>${primary}`;
      get(".hamlet-message").textContent = unavailable ? "Activează stocarea locală pentru a păstra satul." : message;
    }
    el.addEventListener("click", async event => {
      if (buying) return;
      const tab = event.target.closest("[data-world]");
      const advance = event.target.closest(".hamlet-next");
      if (tab || advance) {
        const state = wallet();
        if (advance && state.count === houses.length) return prize();
        const index = tab ? Number(tab.dataset.world) : level+1;
        if (index > state.level) return;
        showLevel(index, state);
        draw();
        if (advance) {
          get(`[data-world="${level}"]`).focus({preventScroll:true});
          get(".hamlet-world").scrollIntoView({block:"nearest"});
        }
        return;
      }
      const lot = event.target.closest("[data-house]");
      if (lot) {
        choice = houses[Number(lot.dataset.house) - 1];
        draw();
        if (event.detail === 0) get(".hamlet-message").textContent = get(".hamlet-choice p").textContent;
        return;
      }
      const buyButton = event.target.closest("[data-buy]");
      if (!buyButton || buyButton.disabled) return;
      buying = true;
      buyButton.disabled = true;
      const success = await build(choice.id);
      buying = false;
      if (signal.aborted) return;
      const anchor = buttons[choice.slot];
      const updated = wallet();
      const complete = updated.count === houses.length;
      const finished = updated.level > level;
      draw(success ? (complete ? "Felicitări! Ai terminat satul." : finished ? `Ai deblocat nivelul ${level + 2} · ${levels[level+1].title}!` : `Ai construit ${choice.name}! Alege următoarea casă.`) :
        success === null ? "Nu am putut salva casa. Verifică spațiul disponibil." : "Soldul sau satul s-a schimbat. Verifică din nou.");
      anchor.focus({preventScroll:true});
      if (success) {
        if (complete) prize();
        anchor.classList.add("just-built");
        get("[data-jar]").dispatchEvent(new Event("spend"));
      }
    }, {signal});
    window.addEventListener("storage", event => {
      if (!event.key || event.key === villageKey || event.key.startsWith(prefix)) draw();
    }, {signal});
    draw();
  }

  window.TIN_VILLAGE = { shortcut, deposit, result, mount };
})();
