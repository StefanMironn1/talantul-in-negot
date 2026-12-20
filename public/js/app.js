// Interfața aplicației: dashboard, bibliotecă, test, rezultat, clasament, distribuire.
(() => {
"use strict";
const {CATS, CAT, SECTIONS, ENC, rngFor, SEGS, testsFor, makeSession, makeVerseSession, VERSE_MODES, scoreAll, answered, countItems, shuffle} = window.TIN;
const C = window.CONFIG;
const talents = window.TIN_TALENTS, village = window.TIN_VILLAGE;
const TOTAL = CATS.reduce((a, c) => a + c.tests, 0);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const EMBED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const normName = s => String(s || "").trim().replace(/\s+/g, " ");
const nameKey = s => normName(s).toLowerCase();
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const tile = (c, cls = "") => categorySeal(c, cls);
const shade = color => `color-mix(in srgb, ${color} 72%, var(--art-ink))`;

/* ---------- Supabase (clasament) ---------- */
const RANK_TTL = { get_leaderboard: 30000, get_podium: 40000, get_test_top: 20000 };
const RANK_CACHE_LIMIT = 32;
const rankCache = new Map();
const rankInFlight = new Map();

function saveRankRead(key, read, value) {
  const now = Date.now();
  for (const [id, cached] of rankCache) if (cached.expires <= now) rankCache.delete(id);
  rankCache.set(key, { ...read, value, expires: now + RANK_TTL[read.rpc] });
  if (rankCache.size > RANK_CACHE_LIMIT) rankCache.delete(rankCache.keys().next().value);
}

function readRank(rpc, params, cat, test) {
  const key = JSON.stringify([rpc, params]);
  const cached = rankCache.get(key);
  if (cached?.expires > Date.now()) return Promise.resolve(cached.value);
  const pending = rankInFlight.get(key);
  if (pending) return pending.promise;

  const read = { rpc, cat, test };
  read.promise = API.rpc(rpc, params).then(value => {
    if (rankInFlight.get(key) === read) saveRankRead(key, { rpc, cat, test }, value);
    return value;
  }).finally(() => {
    if (rankInFlight.get(key) === read) rankInFlight.delete(key);
  });
  rankInFlight.set(key, read);
  return read.promise;
}

function invalidateRankReads(cat, test) {
  for (const reads of [rankCache, rankInFlight]) {
    for (const [key, read] of reads) {
      const affected = read.rpc === 'get_podium' || (read.cat === cat && (read.test == null || read.test === test));
      if (affected) reads.delete(key);
    }
  }
}

const API = {
  async rpc(fn, body) {
    const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/${fn}`, {method: "POST",
      headers: {"Content-Type": "application/json", apikey: C.supabaseKey, Authorization: `Bearer ${C.supabaseKey}`}, body: JSON.stringify(body || {})});
    if (!r.ok) { let m = ""; try { m = (await r.json()).message; } catch (e) {} throw new Error(m || ("HTTP " + r.status)); }
    return r.json();
  },
  async submit(o) {
    const result = await API.rpc("submit_result", {p_name: o.name, p_cat: o.cat, p_test: o.n, p_score: o.score, p_secs: o.secs, p_grp: o.grp || null});
    invalidateRankReads(o.cat, o.n);
    return result;
  },
  board: (cat, grp) => readRank("get_leaderboard", {p_cat: cat, p_limit: 100, p_grp: grp || null}, cat),
  podium: () => readRank("get_podium"),
  testTop: (cat, n) => readRank("get_test_top", {p_cat: cat, p_test: n}, cat, n)
};
async function flushQueue() {
  const q = LS.get("tin_queue", []); if (!q.length) return;
  const rest = [];
  for (const o of q) { try { await API.submit(o); } catch (e) { if (!/invalid|prea multe/i.test(e.message)) rest.push(o); } }
  LS.set("tin_queue", rest);
}

/* ---------- Stare ---------- */
const S = {session: null, ans: [], chk: [], idx: 0, start: 0, timer: null, name: LS.get("tin_name", ""), last: null, reviewFilter: "wrong", drawn: -1, practice: false};
const hist = () => LS.get("tin_hist", {});
function saveHist(key, score) { const h = hist(); const o = h[key] || {best: 0, tries: 0}; o.best = Math.max(o.best, score); o.tries++; o.last = score; o.at = Date.now(); h[key] = o; LS.set("tin_hist", h); markDay(); }
const doneIn = (h, c) => Object.keys(h).filter(k => k.startsWith(c.id + ":") && !k.includes(":v")).length;
const prefCat = () => CAT[LS.get("tin_cat", "")] ? LS.get("tin_cat", "") : null;

/* ---------- Simboluri ---------- */
const sv = (d, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const I = {
  back: sv('<path d="M15 18l-6-6 6-6"/>', 2.2), next: sv('<path d="M9 18l6-6-6-6"/>', 2.2), chev: sv('<path d="M9 18l6-6-6-6"/>', 2),
  sun: sv('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: sv('<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>'),
  share: sv('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1"/>'),
  link: sv('<path d="M10 14a5 5 0 007.1 0l3-3a5 5 0 00-7.1-7.1l-1 1"/><path d="M14 10a5 5 0 00-7.1 0l-3 3a5 5 0 007.1 7.1l1-1"/>'),
  img: sv('<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-9 9"/>'),
  msg: sv('<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/>'),
  redo: sv('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  clock: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 2),
  book: sv('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/>'),
  home: sv('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
  grid: sv('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
  trophy: sv('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0z"/><path d="M17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>'),
  info: sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  quote: sv('<path d="M7 7h4v4c0 3-1.5 5-4 6M14 7h4v4c0 3-1.5 5-4 6"/>'),
  q: sv('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 .5c0 1.7-2.5 2-2.5 3.5M12 17v.5"/>'),
  check: sv('<path d="M5 12.5l4.5 4.5L19 7"/>', 2.6), x: sv('<path d="M7 7l10 10M17 7L7 17"/>', 2.6),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 2),
  chart: sv('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  star: sv('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
  play: sv('<path d="M8 5v14l11-7z"/>'),
  mic: sv('<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V22m-3 0h6"/>'),
  edit: sv('<path d="M15 5l4 4M4 20l1-5L16 4a2.1 2.1 0 0 1 4 4L9 19z"/>'),
  fullscreen: sv('<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>'),
  dl: sv('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>')
};
const W = w => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${w}</svg>`;
const OK = W('<path d="M5 12.5l4.5 4.5L19 7"/>'), NO = W('<path d="M7 7l10 10M17 7L7 17"/>'), HALF = W('<path d="M6 12h12"/>');
const ART = `<svg class="art" viewBox="0 0 400 400" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><circle cx="200" cy="200" r="190"/><circle cx="200" cy="200" r="150"/><circle cx="200" cy="200" r="110"/><circle cx="200" cy="200" r="70"/><path d="M200 10v380M10 200h380" stroke-dasharray="2 8"/><path d="M200 120v160M150 175h100" stroke-width="10" stroke-linecap="round"/></svg>`;

/* ---------- Temă ---------- */
const THEME = window.TIN_THEME;
const themeLabels = {light: "Deschisă", dark: "Întunecată", auto: "Automată"};
const themeIcon = () => document.documentElement.dataset.theme === "dark" ? I.moon : I.sun;
function renderThemeControl() {
  const menu = $("#themeMenu");
  if (!menu) return;
  $("#themeBtn", menu).innerHTML = `${themeIcon()}<span class="visually-hidden">Temă: ${themeLabels[THEME.mode]}</span>`;
  $$('input[name="theme-mode"]', menu).forEach(input => { input.checked = input.value === THEME.mode; });
}
window.addEventListener("talant:theme", renderThemeControl);
document.addEventListener("pointerdown", event => {
  const menu = $("#themeMenu[open]");
  if (menu && !menu.contains(event.target)) menu.open = false;
});
document.addEventListener("keydown", event => {
  const menu = $("#themeMenu[open]");
  if (event.key === "Escape" && menu) {
    menu.open = false;
    $("#themeBtn", menu).focus();
  }
});

/* ---------- Schelet ---------- */
const markImg = cls => `<img class="${cls}" src="${C.logo}" alt="">`;
const wordmark = () => `<img class="wm wm-l" src="img/agape-full.svg" alt="${esc(C.church)}"><img class="wm wm-d" src="img/agape-full-dark.svg" alt="${esc(C.church)}">`;
const PRIMARY_NAV = [
  ["home", "#acasa", "Acasă", I.home], ["tests", "#teste", "Teste", I.grid],
  ["ghid", "#ghid", "Ghid", I.book], ["memo", "#memorare", "Memorare", I.quote],
  ["board", "#clasament", "Clasament", I.trophy]
];
let activeNav = "home";
document.getElementById("app").innerHTML = `
<div class="app">
  <a class="skip-link" href="#content" data-native-anchor>Sari la conținut</a>
  <div class="main"><header class="top" id="top"></header><main id="content" tabindex="-1"></main></div>
  <nav class="tabbar" id="tabbar" aria-label="Navigare pe mobil">
    ${PRIMARY_NAV.map(([id, href, label, icon]) => `<a href="${href}" data-t="${id}"><span class="tab-icon" aria-hidden="true">${icon}</span>${label}</a>`).join("")}
  </nav>
</div>`;
const content = $("#content");
$(".skip-link").onclick = event => { event.preventDefault(); content.focus(); };
window.addEventListener("scroll", () => { const t = $("#top"); t && t.classList.toggle("scrolled", scrollY > 4); }, {passive: true});

function renderNav(active) {
  activeNav = CAT[active] ? "tests" : active;
  $$("#tabbar a").forEach(a => {
    const current = a.dataset.t === activeNav;
    a.classList.toggle("on", current);
    if (current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}
function topbar({back, title, sub}) {
  const logo = `<a class="site-brand" href="#acasa">${markImg("mark")}<span><b>${esc(C.appName)}</b><small>${esc(C.church)}</small></span></a>`;
  $("#top").innerHTML = `
    <div class="site-heading">${back ? `<button class="ib nav-back" id="backBtn" type="button" aria-label="Înapoi">${I.back}</button>
      ${title ? `<div class="site-context"><div class="ttl">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ""}</div>` : logo}` : logo}</div>
    <nav class="site-nav" aria-label="Navigare principală">${PRIMARY_NAV.map(([id, href, label]) => `<a href="${href}"${id === activeNav ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
    <div class="site-controls"><details class="theme-menu" id="themeMenu">
      <summary class="ib" id="themeBtn"></summary>
      <fieldset class="theme-options"><legend>Alege tema</legend>${Object.entries(themeLabels).map(([id, label]) => `<label><input type="radio" name="theme-mode" value="${id}">${label}</label>`).join("")}</fieldset>
    </details><button class="ib" id="menuBtn" type="button" aria-label="Meniu">${sv('<path d="M4 7h16M4 12h16M4 17h16"/>', 2)}</button></div>`;
  if (back) $("#backBtn").onclick = typeof back === "function" ? back : () => go(back);
  $("#menuBtn").onclick = openMenu;
  $("#themeMenu").addEventListener("change", event => THEME.set(event.target.value));
  renderThemeControl();
}
function openMenu() {
  const it = (h, ic, t, d) => `<a class="mrow" href="${h}"><span class="mrow-i">${ic}</span><span class="grow"><b>${t}</b>${d ? `<small>${d}</small>` : ""}</span><span class="chev">${I.chev}</span></a>`;
  const sh = sheet(`<div class="eyebrow">Pregătire</div>
    ${it("#versetul-zilei", I.quote, "Versetul zilei", "Biblia Cornilescu, VDC")}
    ${it("#plan", I.check, "Plan de citire", "Capitolele de azi și seria de zile")}
    ${it("#duel", I.star, "Duel cu un prieten", "10 întrebări, trimise pe WhatsApp")}
    ${it("#grupa", I.home, "Cine s-a pregătit", "Toți participanții din biserică")}
    ${it("#sat", I.home, "Satul meu", "Construiește case cu talanții tăi")}
    ${it("#insigne", I.trophy, "Insignele tale", "Ce ai câștigat și ce mai urmează")}
    <div class="eyebrow" style="margin-top:16px">Jocuri</div>
    ${it("#cine", I.quote, "Cine a zis?", "Ghicește cine a rostit citatul")}
    ${it("#prezentare", I.grid, "Mod prezentare", "Concurs pe echipe, pe ecran mare")}
    ${it("#diploma", I.star, "Diplomă", "Cu numele tău și insignele")}
    <div class="eyebrow" style="margin-top:16px">Categorii</div>
    <div class="mcats">${CATS.map(c => `<a href="#c-${c.id}">${categorySeal(c, "s")}${esc(c.short)}</a>`).join("")}</div>
    <div class="eyebrow" style="margin-top:16px">Informații</div>
    ${it("#despre", I.info, "Despre concurs", "Structura testului, etape și date")}
    ${it("#profil", I.home, "Profilul meu", "Numele și semnul tău")}
    <div class="menu-acts"><button class="btn primary" id="mInst">${I.dl}Instalează aplicația</button><button class="btn" id="mUpd">${I.redo}Caută actualizări</button></div>
    <p class="muted" style="text-align:center;font-size:12.5px;margin:10px 0 0">Versiunea ${esc(C.version)}</p>`);
  $("#mInst", sh.el).onclick = () => { sh.close(); installApp(); }; $("#mUpd", sh.el).onclick = () => { sh.close(); checkUpdate(true); };
  $$("a", sh.el).forEach(a => a.addEventListener("click", sh.close));
}
function toast(msg, ms = 2600) {
  $$(".toast").forEach(t => t.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  document.body.appendChild(t);
  requestAnimationFrame(() => { t.textContent = msg; });
  setTimeout(() => t.remove(), ms);
}
const openSheets = [];
function sheet(html, opts = {}) {
  const sc = document.createElement("div"); sc.className = "scrim" + (opts.center ? " center" : "");
  const trigger = document.activeElement;
  const prior = openSheets.at(-1)?.el;
  sc.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  const dialog = sc.firstElementChild;
  dialog.setAttribute("aria-label", opts.label || $("h1,h2,h3", dialog)?.textContent.trim() || "Opțiuni");
  document.body.appendChild(sc);
  $("#app").inert = true;
  if (prior) prior.inert = true;
  const close = (restoreFocus = true) => {
    const index = openSheets.findIndex(item => item.el === sc);
    if (index < 0) return;
    openSheets.splice(index, 1);
    sc.remove();
    const current = openSheets.at(-1)?.el;
    if (current) current.inert = false;
    else $("#app").inert = false;
    if (restoreFocus && trigger?.isConnected && !trigger.closest("[inert]")) trigger.focus({preventScroll: true});
  };
  openSheets.push({el: sc, close});
  sc.addEventListener("click", e => { if (e.target === sc) close(); });
  sc.addEventListener("keydown", event => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (event.key !== "Tab") return;
    const focusable = $$("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])", dialog)
      .filter(el => el.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (!first || document.activeElement === dialog || document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last || dialog : first || dialog).focus();
    }
  });
  // Focus the dialog rather than an input so mobile does not open the keyboard unprompted.
  dialog.focus({preventScroll: true});
  return {el: sc, close};
}
const DISCLOSURE = `Platformă personală, realizată de <b>${esc(C.author)}</b> pentru <b>${esc(C.church)}</b>. Platforma nu este afiliată site-ului oficial sau organizatorilor concursului Talantul în Negoț.`;
const OFFICIAL = 'https://talantulinnegot.com';
const DISCL = `${DISCLOSURE} Pentru regulament, bibliografie și informații oficiale, intră pe <a href="${OFFICIAL}" target="_blank" rel="noopener">talantulinnegot.com</a>.`;
const foot = () => `<footer class="foot site-footer"><div class="site-footer-brand">${wordmark()}<div>© ${C.year} <b>${esc(C.author)}</b></div></div><div class="site-footer-copy"><p>${DISCLOSURE}</p><p>Biblia Cornilescu revizuită (VDC) · versiunea ${esc(C.version)}</p><div class="site-footer-links"><a href="#despre">Despre concurs</a><a href="${OFFICIAL}" target="_blank" rel="noopener">Site-ul oficial</a></div></div></footer>`;

/* ---------- Navigare ---------- */
const firstStory = !EMBED && !location.hash && !LS.get("tin_story_seen", false) && !LS.get("tin_cur", null);
let CUR = location.hash || (firstStory ? "#poveste" : "#acasa");
function go(h, replace) {
  CUR = h;
  if (!EMBED) { try { if (location.hash !== h) history[replace ? "replaceState" : "pushState"](null, "", h); } catch (e) {} }
  route();
  content.focus({preventScroll: true});
  window.dispatchEvent(new Event("talant:navigate"));
}
document.addEventListener("click", e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href^="#"]:not([data-native-anchor])');
  if (a) { e.preventDefault(); go(a.getAttribute("href")); }
});

/* ---------- Componente ---------- */
const DIFF = ["", "Ușor", "Mediu", "Greu"];
const diffHtml = l => `<span class="diff">${[1, 2, 3].map(i => `<i class="${i <= l ? "on" : ""}"></i>`).join("")} ${DIFF[l]}</span>`;
const seriesTab = t => t.book ? "carte" + (t.bookIndex + 1) : t.set === 3 ? "simulari" : "arhiva";
const examName = t => t.book ? t.title : t.set === 3 ? "Simularea " + (t.n - window.TIN.SET2) : "Testul " + t.n;
function examBack(cat, n, verse) {
  return `#c-${cat}-${verse ? "versete" : seriesTab(testsFor(cat)[n - 1])}`;
}
// tin_cur rămâne compatibil cu sesiunile deja începute. Păstrăm separat
// răspunsurile când se deschide un alt test, inclusiv dintr-un link direct.
const hasAnswers = cur => Array.isArray(cur?.ans) && cur.ans.some(x => x != null);
function savedTest(key) {
  const active = LS.get("tin_cur", null);
  return active?.key === key ? active : LS.get("tin_draft:" + key, null);
}
function saveCurrent(next) {
  const active = LS.get("tin_cur", null);
  try {
    if (hasAnswers(active) && active.key !== next.key) {
      localStorage.setItem("tin_draft:" + active.key, JSON.stringify(active));
    }
    localStorage.setItem("tin_cur", JSON.stringify(next));
    LS.del("tin_draft:" + next.key);
    return true;
  } catch {
    toast("Nu am putut salva răspunsurile. Verifică spațiul disponibil în browser.");
    return false;
  }
}
function testCard(cat, t, h) {
  const c = CAT[cat], r = h[`${cat}:${t.n}`], going = hasAnswers(savedTest(`${cat}:${t.n}`));
  return `<button class="card tcard" data-cat="${cat}" data-n="${t.n}">
    <div class="top-l"><span class="tag">${esc(c.short)}</span>${diffHtml(t.lvl)}</div>
    <div><div class="no">${t.book ? "Testul " + t.number : examName(t)}</div><div class="ttl">${t.book ? esc(t.book) : t.set === 3 ? "1 și 2 Samuel · " + esc(c.ntName) : t.seg >= 0 ? esc(SEGS[t.seg].label) : "Recapitulare"}</div></div>
    <div class="meta"><span>${I.q}31 de întrebări</span><span>${t.book ? I.book + (t.set >= 5 ? "Întrebări noi" : "O carte") : I.clock + "60 min"}</span><span>${t.book ? "" : I.book}${t.book ? "" : t.set === 3 ? "Toate cele 3 cărți" : t.seg >= 0 ? esc(c.ntName) : t.books.length === 3 ? "Toate cele 3 cărți" : esc(t.books.join(" · "))}</span></div>
    <div class="pr"><span class="tr"><i style="width:${r ? r.best : 0}%"></i></span><span>${r ? (going ? "În curs · " : "Făcut · ") + r.best + " p" : going ? "În curs" : "Nefăcut"}</span></div>
  </button>`;
}
function verseCard(cat, m, h) {
  const c = CAT[cat], r = h[`${cat}:v${m.k}`];
  return `<button class="card tcard" style="--cc:var(--burg)" data-cat="${cat}" data-v="${m.k}">
    <div class="top-l"><span class="tag burg">${I.quote}Versete · ${esc(c.short)}</span></div>
    <div><div class="ttl">${m.name}</div><div class="muted" style="font-size:14px;margin-top:4px">${m.desc}</div></div>
    <div class="meta"><span>${I.q}10 întrebări</span><span>${I.clock}~10 min</span></div>
    <div class="pr"><span class="tr"><i style="width:${r ? r.best : 0}%"></i></span><span>${r ? r.best + " p" : "nou"}</span></div>
  </button>`;
}
function bindCards(root) {
  $$("button.tcard", root).forEach(b => b.onclick = () => b.dataset.v ? startFlow(b.dataset.cat, +b.dataset.v, true) : startFlow(b.dataset.cat, +b.dataset.n));
}
const SEALS = {
  p: ["M12 52V30a20 20 0 0 1 40 0v22z", "M16 49V30a16 16 0 0 1 32 0v19z", '<path d="M22 38h20l-5 7H27zM25 35c1-5 5-6 7-11 4 4 6 8 5 11M22 46h20"/>'],
  c23: ["M32 6c5 3 9 2 13 5 4 4 6 7 9 11 2 5 1 9 2 14-1 5-4 9-7 13-4 4-9 5-14 8-5-1-10-1-15-5-4-3-7-8-10-12-2-5-1-10 0-15 2-5 5-7 9-12 5-2 8-3 13-7z", "M32 12a20 20 0 1 1 0 40 20 20 0 1 1 0-40z", '<path d="M23 18l9 23 10-21M22 20l5 8M42 20l-5 9M24 42c4 7 13 7 16 1l2-4c-9 3-13 3-20 0z"/>'],
  c45: ["M32 57Q14 49 12 35V17l20-9 20 9v18Q50 49 32 57z", "M32 52q-14-6-16-17V20l16-7 16 7v15q-2 11-16 17z", '<path d="M32 26v17m-7-11h14m-20 5c1 6 8 8 13 8s12-2 13-8m-26 0 4 3m22-3-4 3"/><circle cx="32" cy="22" r="3"/>'],
  c67: ["M32 7a25 25 0 1 1 0 50 25 25 0 1 1 0-50z", "M32 12a20 20 0 1 1 0 40 20 20 0 1 1 0-40z", '<path d="M26 26l18-6-6 18-18 6zm0 0 12 12M32 16v4m0 24v4M16 32h4m24 0h4"/>'],
  c89: ["M32 5 57 32 32 59 7 32z", "M32 11l19 21-19 21-19-21z", '<path d="M19 35q8 3 14-6l-3-7q8 3 10 8l6 1-5 4q-5 9-19 6l4-4"/>'],
  c1011: ["M9 22 17 11h30l8 11v22L44 53H20L9 44z", "M14 24l5-8h26l5 8v17l-8 7H22l-8-7z", '<path d="M20 24l4 15h16l4-15-7 6-5-8-5 8zm5 19h14"/>'],
  a1835: ["M21 7h22l14 14v22L43 57H21L7 43V21z", "M23 12h18l11 11v18L41 52H23L12 41V23z", '<path d="M32 17l3 11 12 4-12 4-3 11-3-11-12-4 12-4z"/>'],
  a35: ["M12 12q10 3 20-5 10 8 20 5v38q-8 0-20 7-12-7-20-7z", "M17 18q7 1 15-5 8 6 15 5v27q-7 1-15 7-8-6-15-7z", '<path d="M20 26q6-2 12 2 6-4 12-2v15q-7-2-12 2-5-4-12-2zm12 2v15m-8-12 5 2m6 0 5-2m-16 5 5 2m6 0 5-2"/>']
};
function categorySeal(c, cls = "") {
  const [outside, rim, mark] = SEALS[c.id];
  return `<span aria-hidden="true" class="category-seal ${cls}"><svg viewBox="0 0 64 64"><path d="${outside}" class="seal-ground"/><path d="${rim}" class="seal-rim"/><g class="seal-mark">${mark}</g></svg></span>`;
}
function catCard(c, h) {
  const done = doneIn(h, c);
  return `<a class="seal-card" href="#c-${c.id}">${categorySeal(c)}<span class="seal-copy"><strong>${esc(c.name)}</strong><small>1 și 2 Samuel · ${esc(c.ntName)}</small></span><span class="seal-progress"><small>${done} din ${c.tests} teste</small>${I.chev}</span></a>`;
}
function verseOfDay() {
  const all = Object.values(window.VERSES).flat(), today = new Date();
  const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 864e5;
  return all[day % all.length];
}

/* ---------- Acasă ---------- */
function resumeStudy(cur) {
  if (!cur?.key || !(cur.ans || []).some(answer => answer != null)) return "";
  const [id, test] = cur.key.split(":");
  const c = CAT[id];
  if (!c || !/^v?\d+$/.test(test)) return "";
  const verse = test.startsWith("v"), number = Number(test.replace("v", ""));
  const title = verse ? VERSE_MODES.find(mode => mode.k === number)?.name : number >= 1 && number <= c.tests && examName(testsFor(id)[number-1]);
  if (!title) return "";
  return `<a class="journey-resume" href="#${verse ? "v" : "t"}-${c.id}-${number}">${I.play}<span><b>Continuă ${verse ? "antrenamentul" : "testul"}</b><small>${esc(c.short)} · ${esc(title)}</small></span>${I.next}</a>`;
}

const storyBook = window.TIN_STORY;

function storyPath(book) {
  const lock = sv('<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>', 2);
  return `<section class="storybook-path" aria-labelledby="book-title">
    <div class="book-summary">
      <div><h2 id="book-title">Cartea talanților</h2>
        <span>${book.label}</span></div>
      <p>${book.hint}</p>
      <a class="open-chapter" href="#poveste-${book.unlocked}">${I.book} ${book.latest.title} ${I.next}</a>
    </div>
    <ol class="chapter-path">${storyBook.chapters.map(({title, at}, i) => {
      const open = i < book.unlocked;
      const number = i + 1;
      const detail = open ? "Deschide" : (at === 1 ? "1 test" : at + " teste");
      const content = `<span class="chapter-medal">${open ? number : lock}</span><b>${title}</b><small>${detail}</small>`;
      return open
        ? `<li><a href="#poveste-${number}">${content}</a></li>`
        : `<li><span class="chapter-locked"><span class="visually-hidden">Se deschide după ${detail}</span>${content}</span></li>`;
    }).join("")}</ol>
    <a class="tale-replay" href="#poveste">${I.redo} Revezi povestea</a>
  </section>`;
}

function resultStory(unlockedNow) {
  const book = storyBook.fromHistory(hist());
  const title = unlockedNow ? `Ai deschis „${book.latest.title}”!` : `Cartea talanților · ${book.label}`;
  return `<a class="result-story${unlockedNow ? " is-new" : ""}" href="#poveste-${book.unlocked}">
    <img alt="" src="/story/cover-small.webp" width="45" height="60">
    <span><b>${title}</b><small>${book.hint}</small></span>
    <strong>${unlockedNow ? "Vezi fila" : "Vezi cartea"} ${I.next}</strong>
  </a>`;
}

function pageStory(requested = 0) {
  const book = storyBook.fromHistory(hist());
  const start = Math.min(requested, book.unlocked);
  document.body.classList.add("story-view");
  LS.set("tin_story_seen", true);
  const category = prefCat();
  const destination = category ? `#c-${category}` : "#teste";
  content.innerHTML = `<div class="tale" data-story data-tests="${book.completed}" data-start="${start}">
    <header class="tale-bar">
      <a href="#acasa" class="tale-brand" aria-label="Talantul în Negoț · Acasă">${markImg("mark")}<span>Talantul în Negoț</span></a>
      <div class="tale-tools"></div>
      <a class="tale-skip" href="${destination}">Sari peste poveste ${I.next}</a>
    </header>
    <div class="tale-body"><h1>Cartea talanților</h1></div>
  </div>`;
}

function pageHome() {
  document.body.classList.add("home-view");
  renderNav("home"); topbar({});
  const h = hist(), pc = prefCat(), vd = verseOfDay();
  const book = storyBook.fromHistory(h);
  const completed = book.completed;
  const treasury = talents.wallet().balance;
  const resumed = resumeStudy(LS.get("tin_cur", null));
  const destination = pc ? `#c-${pc}` : "#teste";
  const newsKey = "tin_news_books";
  content.innerHTML = `<div class="page paper-home">
    <section class="paper-welcome" aria-labelledby="journey-title">
      <div class="welcome-copy">
        <p class="contest-year">Concursul biblic 2027</p>
        <h1 id="journey-title">Talantul <br>în Negoț</h1>
        <p class="welcome-invite">${pc ? `${esc(CAT[pc].name)} · ${doneIn(h,CAT[pc])} din ${CAT[pc].tests} de teste` : `${TOTAL} de teste biblice pentru toate vârstele.`}</p>
        ${resumed}
        <div class="welcome-actions">
          <a class="tale-cta" href="${destination}">${resumed ? "Alege alt test" : "Începe un test"} ${I.next}</a>
          <a class="welcome-link" href="${pc ? "#teste" : "#memorare"}">${pc ? "Schimbă categoria" : "Memorare"}</a>
        </div>
        ${village.shortcut()}
      </div>
      <a class="welcome-art" href="#poveste-${book.unlocked}" aria-label="Deschide fila ${book.latest.title}">
        ${["sky", "stars", "hills", "servant-1", "servant-2", "servant-3", "master", "sprig-left", "sprig-right"].map(file =>
          `<img alt="" class="cut-${file}" src="/story/${file}.webp">`).join("")}
      </a>
    </section>
    ${storyPath(book)}
    <a class="journey-verse-link" href="#versetul-zilei"><span><strong>Versetul zilei</strong><small>${esc(vd.ref)} · Cornilescu, VDC</small></span>${I.next}</a>
    <section class="journey-study" aria-labelledby="journey-study-title">
      <div class="journey-study-title"><h2 id="journey-study-title">Pregătirea ta</h2><a href="#profil" class="journey-study-profile">${I.home} Profilul meu</a></div>
      <dl class="journey-study-progress"><div><dt>Teste finalizate</dt><dd>${completed}<small> din ${TOTAL}</small></dd></div>
        <div><dt>Antrenamente pe versete</dt><dd>${Object.keys(h).filter(key => key.includes(":v")).length}</dd></div></dl>
      <div class="journey-study-links">
        <a href="#ghid">${I.book}<span>Ghid pe capitole</span>${I.next}</a>
        <a href="#memorare">${I.quote}<span>Exersează memorarea</span>${I.next}</a>
        <a href="#plan">${I.book}<span>Plan de citire</span>${I.next}</a>
        <button id="recGo" type="button">${I.redo}<span>Recapitularea greșelilor</span>${I.next}</button>
        <a href="#insigne">${coinIcon()}<span>Insigne și talanți${treasury ? ` · ${treasury}` : ""}</span>${I.next}</a>
        <a href="#clasament">${I.trophy}<span>Clasament</span>${I.next}</a>
      </div>
      ${LS.get(newsKey, false) ? "" : `<div class="journey-news"><span>Alege o carte pentru antrenament sau o simulare din toate cele trei.</span><a id="homeNewsGo" href="${destination}">Vezi testele</a><button type="button" class="ib" id="homeNewsClose" aria-label="Închide anunțul">${I.x}</button></div>`}
    </section>
    <div class="journey-exercise">${countdownCard()}${qotdCard()}</div>
    ${installCard()}${foot()}
  </div>`;
  bindInstall(); bindQotd();
  $("#recGo").onclick = startRecap;
  $("#homeNewsClose")?.addEventListener("click", event => { LS.set(newsKey, true); event.currentTarget.closest(".journey-news").remove(); });
  $("#homeNewsGo")?.addEventListener("click", () => {
    LS.set(newsKey, true);
  });
}

let villageLife;
function pageVillage() {
  document.body.classList.add("home-view", "village-view");
  renderNav("home");
  topbar({back: "#acasa", title: "Acasă"});
  content.innerHTML = '<div class="page village-page"><div id="village-root"></div>' + foot() + '</div>';
  villageLife = new AbortController();
  village.mount($("#village-root"), {
    categories: CATS, tests: prefCat() ? "#c-" + prefCat() : "#teste",
    resume: resumeStudy(LS.get("tin_cur", null)), signal: villageLife.signal,
  });
}

function pageDailyVerse() {
  renderNav("home"); topbar({back: "#acasa", title: "Versetul zilei"});
  const verse = verseOfDay();
  content.innerHTML = `<div class="page journey-verse"><section class="journey-verse-page" aria-labelledby="verse-title">
    <h1 id="verse-title">Versetul zilei</h1><blockquote>${esc(verse.text)}</blockquote><cite>${esc(verse.ref)} · Cornilescu, VDC</cite>
    <div class="journey-actions"><a class="btn primary" href="#memorare">Exersează memorarea ${I.next}</a><a class="journey-hero-link" href="#acasa">Înapoi acasă</a></div>
    </section>${foot()}</div>`;
}

/* ---------- Bibliotecă ---------- */
const F = {q: "", cat: "", diff: 0, st: "all", type: "all", book: "0"};
function pageLibrary() {
  renderNav("tests"); topbar({title: "Biblioteca de teste"});
  if (!F.cat && prefCat()) F.cat = prefCat();
  const categoryHistory = hist();
  const pageSize = 24;
  let visibleCount = pageSize;
  content.innerHTML = `<div class="page journey-library fade">
    <section aria-labelledby="cat-title"><div class="library-intro"><h1 id="cat-title">Alege <em>categoria ta</em></h1><p class="lead">${TOTAL} de teste · ${CATS.length} categorii de vârstă. Categoria se stabilește după clasa sau vârsta de la 1 ianuarie 2027.</p></div>
    <div class="seal-grid" aria-label="Categorii de vârstă">${CATS.map(c => catCard(c, categoryHistory)).join("")}</div></section>
    <section class="library-catalog" aria-labelledby="library-title"><h2 id="library-title">Biblioteca de teste</h2><p class="lead">Caută în toate testele sau alege „Versete” pentru antrenamentele de memorare.</p>
    <div class="toolbar"><label class="search">${I.search}<span class="visually-hidden">Caută un test</span><input id="q" type="search" placeholder="Caută în selecție, de exemplu David…" value="${esc(F.q)}"></label>
      <div class="seg" id="fType"><button data-v="all">Toate</button><button data-v="arhiva">Teste 1–35</button><button data-v="tests">Pe cărți</button><button data-v="simulari">Simulări</button><button data-v="verses">Versete</button></div></div>
    <details class="category-filter"><summary id="catSummary"></summary><div class="chips" id="fCat"><button data-v="">Toate categoriile</button>${CATS.map(c => `<button data-v="${c.id}">${esc(c.short)}</button>`).join("")}</div></details>
    <div class="chips" id="fBook" role="group" aria-label="Cartea pentru test"><button data-v="0">1 Samuel</button><button data-v="1">2 Samuel</button><button data-v="2">Epistole</button></div>
    <div class="toolbar" style="margin:14px 0 20px"><div class="seg" id="fDiff"><button data-v="0">Orice nivel</button><button data-v="1">Ușor</button><button data-v="2">Mediu</button><button data-v="3">Greu</button></div>
      <div class="seg" id="fSt"><button data-v="all">Toate</button><button data-v="done">Făcute</button><button data-v="todo">Nefăcute</button></div></div>
    <div id="libCount" class="note" aria-live="polite"></div>
    <div class="grid g3" id="lib"></div><button class="btn library-more" id="libraryMore" type="button">Vezi mai multe teste</button></section>${foot()}</div>`;
  const draw = () => {
    const h = hist(), q = F.q.trim().toLowerCase();
    for (const [controls, current] of [["#fType", F.type], ["#fBook", F.book], ["#fCat", F.cat], ["#fDiff", String(F.diff)], ["#fSt", F.st]]) {
      $$(`${controls} button`).forEach(button => {
        const selected = button.dataset.v === current;
        button.classList.toggle("on", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }
    $("#catSummary").textContent = F.cat ? "Categoria mea · " + CAT[F.cat].short : "Toate categoriile";
    $("#fDiff").style.display = F.type === "verses" ? "none" : "";
    $("#fBook").hidden = F.type !== "tests";
    $('#fBook [data-v="2"]').textContent = F.cat ? CAT[F.cat].ntName : "Epistole";
    const cats = F.cat ? [CAT[F.cat]] : CATS; let out = [];
    if (F.type !== "verses") {
      cats.forEach(c => testsFor(c.id).forEach(t => {
        if (F.type !== "all" && (F.type === "tests" ? t.bookIndex !== +F.book : seriesTab(t) !== F.type)) return;
        const label = `${examName(t)} ${t.seg >= 0 ? SEGS[t.seg].label : ""} ${t.books.join(" ")} ${t.book ? "" : "setul " + t.set} ${c.name} ${c.short} ${DIFF[t.lvl]}`.toLowerCase();
        const kw = q && ![...t.tf, ...t.mc, t.mt, ...t.ms, ...t.ov].some(x => (x.text + " " + x.ref).toLowerCase().includes(q)) && !label.includes(q);
        if (kw) return; if (F.diff && t.lvl !== F.diff) return;
        const d = !!h[`${c.id}:${t.n}`]; if (F.st === "todo" && d) return; if (F.st === "done" && !d) return;
        out.push(() => testCard(c.id, t, h)); }));
    } else {
      cats.forEach(c => VERSE_MODES.forEach(m => {
        const label = `${m.name} ${m.desc} ${c.name} ${c.short}`.toLowerCase();
        if (q && !label.includes(q) && !window.VERSES[c.verses].some(v => (v.ref + " " + v.text).toLowerCase().includes(q))) return;
        const d = !!h[`${c.id}:v${m.k}`]; if (F.st === "todo" && d) return; if (F.st === "done" && !d) return;
        out.push(() => verseCard(c.id, m, h)); }));
    }
    $("#libCount").textContent = `${out.length} ${out.length === 1 ? "rezultat" : "rezultate"}`;
    $("#lib").innerHTML = out.length ? out.slice(0, visibleCount).map(render => render()).join("") : `<div class="card empty" style="grid-column:1/-1">Niciun rezultat. <button class="btn" id="clearSearch">Șterge filtrele</button></div>`;
    $("#libraryMore").hidden = out.length <= visibleCount;
    $("#libraryMore").textContent = F.type === "verses" ? "Vezi mai multe antrenamente" : "Vezi mai multe teste";
    const clear = $("#clearSearch");
    if (clear) clear.onclick = () => {
      Object.assign(F,{q:"",diff:0,st:"all",type:"all",book:"0"});
      $("#q").value = "";
      filter();
      $("#q").focus();
    };
    bindCards($("#lib"));
  };
  const filter = () => { visibleCount = pageSize; draw(); };
  $("#q").addEventListener("input", e => { F.q = e.target.value; filter(); });
  $$("#fType button").forEach(b => b.onclick = () => { F.type = b.dataset.v; filter(); });
  $$("#fBook button").forEach(b => b.onclick = () => { F.book = b.dataset.v; filter(); });
  $$("#fCat button").forEach(b => b.onclick = () => { F.cat = b.dataset.v; $(".category-filter").open = false; if (F.cat) LS.set("tin_cat", F.cat); filter(); });
  $$("#fDiff button").forEach(b => b.onclick = () => { F.diff = +b.dataset.v; filter(); });
  $$("#fSt button").forEach(b => b.onclick = () => { F.st = b.dataset.v; filter(); });
  $("#libraryMore").onclick = () => { const previous = visibleCount; visibleCount += pageSize; draw(); $$(".tcard", $("#lib"))[previous]?.focus({preventScroll: true}); };
  draw();

}

/* ---------- Categorie ---------- */
const NT_DESC = {iuda: "1 capitol: lupta pentru credință și păzirea în dragostea lui Dumnezeu.", petru1: "5 capitole: nădejdea vie, preoția împărătească, suferința pentru Hristos.", filipeni: "4 capitole: bucuria în Domnul, smerenia lui Hristos, alergarea spre țintă.", galateni: "6 capitole: Evanghelia harului, libertatea în Hristos, roada Duhului.", evrei: "13 capitole: Hristos mai presus de toate, Marele Preot, eroii credinței."};
function pageCat(id, tab = "arhiva") {
  const c = CAT[id]; if (!c) return go("#acasa", true);
  LS.set("tin_cat", id); F.cat = id;
  renderNav(id); topbar({back: "#teste", title: esc(c.name)});
  const tests = testsFor(id), h = hist(), vs = window.VERSES[c.verses], d = doneIn(h, c);
  const names = ["1 Samuel", "2 Samuel", c.ntName];
  const completed = list => list.filter(t=>h[id + ":" + t.n]).length;
  const mixed = tests.slice(0, window.TIN.SET2);
  const simulations = tests.filter(t=>t.set===3);
  const bookTests = tests.filter(t=>t.book);
  const progress = (name,list) => `<strong>${name}</strong><small>${completed(list)} din ${list.length}</small>`;
  const bookIndex = names.findIndex((_, i) => tab === "carte" + (i + 1));
  const link = (key, text, active = tab === key) =>
    `<a href="#c-${id}-${key}"${active ? ' aria-current="page"' : ""}>${text}</a>`;
  content.innerHTML = `<div class="page journey-library fade">
    <section class="category-masthead">${categorySeal(c)}<div><h1>${esc(c.name)}</h1><div class="category-books">${names.map(name=>`<span>${esc(name)}</span>`).join("")}</div></div>
    <div class="category-masthead-progress"><b>${d}/${c.tests}</b> teste finalizate în total</div></section>
    <nav class="study-nav" aria-label="Secțiuni pentru ${esc(c.name)}">
      <div class="study-switch">${link("arhiva",progress("Teste 1–35",mixed))}${link(bookIndex >= 0 ? tab : "carte1",progress("Pe cărți",bookTests),bookIndex >= 0)}${link("simulari",progress("Simulări",simulations))}</div>
      <div class="study-extras">${link("versete","Versete")}${link("clasament","Clasament")}${link("bibliografie","Bibliografie")}</div>
    </nav>
    <div id="body" class="category-content"></div>${foot()}</div>`;
  const body = $("#body");
  const cards = list => `<div class="study-filters seg" role="group" aria-label="Filtrează după progres">
    <button data-filter="all" aria-pressed="true" class="on">Toate (${list.length})</button>
    <button data-filter="done" aria-pressed="false">Făcute (${completed(list)})</button>
    <button data-filter="todo" aria-pressed="false">Nefăcute (${list.length-completed(list)})</button>
    </div><p id="emptySeries" class="note" role="status" hidden></p><div class="grid g3" id="seriesCards">${list.map(t=>testCard(id,t,h)).join("")}</div>`;
  const section = (title, info) => `<div class="sec-h study-head"><div><h2>${title}</h2><p>${info}</p></div>
    <button class="btn" id="rnd">${I.redo}La întâmplare</button></div>`;
  const byBook = i => tests.filter(t=>t.bookIndex === i);
  let pool = [], nextBook;
  if (bookIndex >= 0) {
    pool = byBook(bookIndex);
    const currentKey = LS.get("tin_cur", null)?.key;
    const pending = pool.filter(t=>hasAnswers(savedTest(id + ":" + t.n)));
    const ongoing = pending.find(t=>id + ":" + t.n === currentKey) || pending[0];
    nextBook = ongoing || pool.find(t=>!h[id + ":" + t.n]);
    const action = ongoing ? "Continuă testul " : nextBook ? "Începe testul " : "Reia testul ";
    body.innerHTML = `<nav class="book-picker" aria-label="Alege cartea">${names.map((name,i)=>{
      const list = byBook(i);
      return link("carte" + (i+1), `<span class="book-token" aria-hidden="true">${I.book}</span>
        <span><strong>${esc(name)}</strong><small>${completed(list)} din ${list.length} teste</small></span>`);
    }).join("")}</nav>
    ${section(esc(names[bookIndex]),`<button class="new-book-test" id="newBookTest">${action + (nextBook?.number || 1)} ${I.next}</button>`)}
    ${cards(pool)}`;
  } else if (tab === "simulari") {
    pool = simulations;
    body.innerHTML = `${section("Simulări de concurs",`1 Samuel, 2 Samuel și ${esc(c.ntName)}, plus versetele de memorat. În modul Concurs ai 60 de minute și vezi răspunsurile la final.`)}
      ${cards(pool)}`;
  } else if (tab === "arhiva") {
    pool = mixed;
    body.innerHTML = `${section("Teste mixte",completed(pool) === pool.length ? `Ai terminat toate cele 35 de teste! <a href="#c-${id}-carte1">Exersează pe cărți</a>` : "Aici găsești testele 1–35 și cel mai bun scor al tău la fiecare.")}
      ${cards(pool)}`;
  } else if (tab === "versete") {
      body.innerHTML = `<div class="sec-h" style="margin-top:0"><div><h2>Antrenament pe versete</h2><p>10 întrebări a câte 10 puncte · nu intră în clasament</p></div></div>
        <div class="grid g2">${VERSE_MODES.map(m => verseCard(id, m, h)).join("")}</div>
        <div class="sec-h"><div><h2>Cele 10 versete de memorat</h2><p>Din bibliografia oficială 2027</p></div></div><div class="card">${vs.map(v => `<div class="vitem"><b>${esc(v.ref)}</b><div>${esc(v.text)}</div></div>`).join("")}</div>`;
    } else if (tab === "clasament") { body.innerHTML = `<div id="cb"></div>`; loadBoard($("#cb"), id); }
    else {
      body.innerHTML = `<div class="grid g2" style="align-items:start"><div class="card">
        <div class="vitem"><b>1 SAMUEL</b><div>31 de capitole: Ana și Samuel, chivotul, Saul, David și Goliat, prietenia cu Ionatan, fuga lui David.</div></div>
        <div class="vitem"><b>2 SAMUEL</b><div>24 de capitole: domnia lui David, chivotul la Ierusalim, legământul, Absalom, ultimele cuvinte ale lui David.</div></div>
        <div class="vitem"><b>${esc(c.ntName.toUpperCase())}</b><div>${NT_DESC[c.nt]}</div></div></div>
        <div class="card"><div class="vitem"><b>MEMORAREA SCRIPTURII</b><div>Apocalipsa 1–5, pentru toate categoriile.</div></div>
        <div class="vitem"><b>TRADUCEREA</b><div>Pentru concurs se folosește traducerea Dumitru Cornilescu revizuită ortografic de Societatea Biblică din România, Oradea, Metanoia. <a href="https://talantulinnegot.com/fisiere/bibliografie-2027" target="_blank" rel="noopener">Bibliografia oficială 2027</a></div></div></div></div>`;
    }
  bindCards(body);
  if (bookIndex >= 0) $("#newBookTest").onclick = () => startFlow(id, (nextBook || pool[0]).n);
  let visible = pool;
  const controls = $$(".study-filters button", body);
  controls.forEach(button => button.onclick = () => {
    const filter = button.dataset.filter;
    controls.forEach(b => {
      b.setAttribute("aria-pressed", String(b === button));
      b.classList.toggle("on", b === button);
    });
    visible = pool.filter(t => filter === "all" || !!h[id + ":" + t.n] === (filter === "done"));
    const grid = $("#seriesCards");
    grid.innerHTML = visible.map(t=>testCard(id,t,h)).join("");
    bindCards(grid);
    $("#rnd").disabled = !visible.length;
    const empty = $("#emptySeries");
    empty.hidden = !!visible.length;
    empty.textContent = visible.length ? "" : filter === "done" ? "Încă nu ai terminat niciun test din această serie." : "Ai terminat toate testele din această serie!";
  });
  if (pool.length) $("#rnd").onclick = () => {
    const unfinished = visible.filter(t => !h[id + ":" + t.n]);
    const choices = unfinished.length ? unfinished : visible;
    startFlow(id, choices[Math.floor(Math.random() * choices.length)].n);
  };
}

/* ---------- Clasament ---------- */
const rankNumber = new Intl.NumberFormat("ro-RO", {maximumFractionDigits: 2});
const currentRankPlayer = row => Boolean(S.name && nameKey(S.name) === nameKey(row.name));
const rankPosition = row => Math.max(0, Math.trunc(Number(row.pos))) || "–";
const rankTestCount = row => `${rankNumber.format(Number(row.tests) || 0)} ${Number(row.tests) === 1 ? "test" : "teste"}`;

function rankRow(row, full = false) {
  const me = currentRankPlayer(row);
  const pos = rankPosition(row);
  return `<li class="board-row${me ? " board-self" : ""}">
    <span class="board-row-rank"><span class="visually-hidden">Locul </span>${pos}</span>
    <div class="board-row-player"><strong>${esc(row.name)}</strong>${me ? '<span class="board-you">Tu</span>' : ""}
      <small>${rankTestCount(row)}${full && row.avg_score != null ? ` · media ${rankNumber.format(row.avg_score)}` : ""}</small></div>
    <span class="board-row-points">${rankNumber.format(row.total)} <small aria-hidden="true">p</small><span class="visually-hidden">puncte</span></span>
  </li>`;
}
const errBox = `<div class="card empty">Clasamentul nu se poate încărca acum. Verifică conexiunea la internet.</div>`;
const activeBoardLoads = new WeakMap();
const boardLoading = '<p class="board-message" role="status">Se încarcă clasamentul…</p>';
const boardLoadError = `<div class="board-message" role="status"><p>Clasamentul nu s-a putut încărca. Verifică dacă ești conectat la internet.</p>
  <button type="button" class="btn" data-board-retry>Reîncearcă ${I.redo}</button></div>`;

function boardPodium(rows) {
  const podium = rows.slice(0, 3).map((row, index) => {
    const pos = rankPosition(row);
    const me = currentRankPlayer(row);
    return `<li class="board-place board-slot-${index + 1} board-metal-${pos}${me ? " board-self" : ""}">
      <div class="board-place-name"><strong>${esc(row.name)}</strong>${me ? '<span class="board-you">Tu</span>' : ""}</div>
      <div class="board-place-score">${rankNumber.format(row.total)} <small aria-hidden="true">p</small><span class="visually-hidden">puncte</span></div>
      <span class="board-place-tests">${rankTestCount(row)}</span>
      <div class="board-plinth"><span class="board-medal"><span class="visually-hidden">Locul </span>${pos}</span></div>
    </li>`;
  }).join("");
  return `<section class="board-stage" aria-label="Podium"><ol class="board-podium" role="list">${podium}</ol></section>`;
}

function boardOwnPosition(rows) {
  const own = rows.find(currentRankPlayer);
  if (!own) return S.name ? `<p class="board-personal board-personal-absent">Locul tău nu apare în lista afișată pentru această categorie.</p>` : "";
  return `<div class="board-personal"><span>${I.trophy} Locul tău</span><strong>${rankPosition(own)}</strong>
    <span>${rankNumber.format(own.total)} puncte · ${rankTestCount(own)}</span></div>`;
}

function boardError(el, retry) {
  el.removeAttribute("aria-busy");
  el.innerHTML = boardLoadError;
  $("[data-board-retry]", el).onclick = retry;
}

async function loadBoard(el, cat) {
  if (!el) return;
  const group = myGrp();
  const groupOnly = Boolean(group && LS.get("tin_bgrp", false));
  const refocus = el.contains(document.activeElement) && document.activeElement?.dataset.g != null;
  const version = {};
  activeBoardLoads.set(el, version);
  const stillCurrent = () => el.isConnected && activeBoardLoads.get(el) === version;

  const toggles = group ? `<div class="board-group" role="group" aria-label="Grupă">
    <button class="btn" type="button" data-g="0" aria-pressed="${!groupOnly}">Toți</button>
    <button class="btn" type="button" data-g="1" aria-pressed="${groupOnly}">Doar ${esc(group)}</button></div>` : "";
  el.innerHTML = `${toggles}<div class="board-results" aria-busy="true">${boardLoading}</div>`;
  const results = $(".board-results", el);
  const scopeButtons = $$(".board-group button", el);
  for (const button of scopeButtons) button.onclick = () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    LS.set("tin_bgrp", button.dataset.g === "1");
    loadBoard(el, cat);
  };
  if (refocus) scopeButtons.find(button => button.getAttribute("aria-pressed") === "true")?.focus({preventScroll: true});

  try {
    const rows = await API.board(cat, groupOnly ? group : null);
    if (!stillCurrent()) return;
    results.removeAttribute("aria-busy");
    if (!rows.length) {
      results.innerHTML = `<div class="board-message" role="status"><p>${groupOnly ? `Grupa ${esc(group)} nu are încă scoruri în această categorie.` : "Categoria nu are încă scoruri."}</p>
        <a class="btn primary" href="#c-${cat}">Alege un test ${I.next}</a></div>`;
      return;
    }
    results.innerHTML = boardOwnPosition(rows) + boardPodium(rows) + (rows.length > 3
      ? `<section class="board-standings" aria-labelledby="board-standings-title"><div class="board-list-head"><h2 id="board-standings-title">Locurile următoare</h2><span>Puncte</span></div>
        <ol class="board-rows" start="4" role="list">${rows.slice(3).map(row => rankRow(row, true)).join("")}</ol></section>` : "");
  } catch (e) {
    if (stillCurrent()) boardError(results, () => loadBoard(el, cat));
  }
}

async function loadAllBoards(el) {
  if (!el) return;
  const version = {};
  activeBoardLoads.set(el, version);
  const stillCurrent = () => el.isConnected && activeBoardLoads.get(el) === version;
  el.setAttribute("aria-busy", "true");
  el.innerHTML = boardLoading;
  try {
    const rows = await API.podium();
    if (!stillCurrent()) return;
    const byCategory = new Map(CATS.map(cat => [cat.id, []]));
    rows.forEach(row => byCategory.get(row.cat)?.push(row));
    el.removeAttribute("aria-busy");
    el.innerHTML = `<div class="board-index">${CATS.map(cat => {
      const ranked = byCategory.get(cat.id);
      return `<section class="board-index-category" aria-labelledby="board-name-${cat.id}">
        <h2 id="board-name-${cat.id}"><a class="board-category-link" href="#clasament-${cat.id}">${esc(cat.name)} ${I.next}</a></h2>
        ${ranked.length ? `<ol class="board-rows" role="list">${ranked.map(row => rankRow(row)).join("")}</ol>`
          : '<p class="board-index-empty">Categoria nu are încă scoruri.</p>'}</section>`;
    }).join("")}</div>`;
  } catch (e) {
    if (stillCurrent()) boardError(el, () => loadAllBoards(el));
  }
}

function pageBoard(cat) {
  renderNav("board"); topbar({title: "Clasament", sub: cat ? esc(CAT[cat].name) : ""});
  content.innerHTML = `<div class="page board-page">
    <header class="board-heading"><div><h1>Clasament</h1><p class="lead">Se adună cel mai bun scor de la fiecare test din categorie.</p></div>
      <div class="board-category-filter"><label for="board-category">Categoria de vârstă</label><select class="field" id="board-category">
        <option value=""${cat ? "" : " selected"}>Toate categoriile</option>
        ${CATS.map(category => `<option value="${category.id}"${cat === category.id ? " selected" : ""}>${esc(category.name)}</option>`).join("")}</select></div></header>
    ${cat ? `<h2 class="board-category-title">${esc(CAT[cat].name)}</h2>` : ""}
    <div id="bbody" class="board-body"></div>${foot()}</div>`;
  $("#board-category").onchange = event => {
    const focused = event.currentTarget === document.activeElement;
    const chosen = event.currentTarget.value;
    go(chosen ? `#clasament-${chosen}` : "#clasament", true);
    if (focused) $("#board-category")?.focus({preventScroll: true});
  };
  if (cat) loadBoard($("#bbody"), cat);
  else loadAllBoards($("#bbody"));
}

/* ---------- Despre + instalare ---------- */
let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredPrompt = e; });
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
function installCard() {
  if (isStandalone() || EMBED) return "";
  return `<div class="card" style="margin-top:40px;display:flex;gap:18px;align-items:center;padding:22px 24px;flex-wrap:wrap">${markImg("mark")}
    <div style="flex:1;min-width:220px"><h3>Pune aplicația pe ecranul telefonului</h3><div class="muted" style="font-size:14.5px;margin-top:2px">${isIOS() ? "În Safari apasă butonul Partajează, apoi „Adaugă pe ecranul principal”." : "Se deschide ca o aplicație, pe tot ecranul, și merge și fără internet."}</div></div>
    <button class="btn primary" id="instBtn">Instalează</button></div>`;
}
function bindInstall() { const b = $("#instBtn"); if (b) b.onclick = installApp; }
const ETAPE = [{n: "Faza pe biserică (locală)", d: "2027-03-20"}, {n: "Faza județeană", d: "2027-04-10"}, {n: "Faza regională", d: "2027-05-18"}, {n: "Faza națională", d: "2027-06-05"}, {n: "Faza internațională", d: "2027-08-07", loc: "București"}];
const daysTo = d => { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((new Date(d + "T00:00:00") - t) / 864e5); };
const fmtD = d => new Date(d + "T12:00:00").toLocaleDateString("ro-RO", {weekday: "long", day: "numeric", month: "long", year: "numeric"});
const nextEtapa = () => ETAPE.find(e => daysTo(e.d) >= 0);
function pageAbout() {
  renderNav("about"); topbar({title: "Despre concurs"});
  content.innerHTML = `<div class="page narrow fade">
    <div class="hello"><div><div class="eyebrow">Despre</div><h1 style="margin-top:6px">Talantul în Negoț</h1>
    <p class="lead">Concursul Biblic organizat de Departamentul Familii și Copii al Cultului Creștin Penticostal din România. Scopul lui este cunoașterea Cuvântului lui Dumnezeu și se desfășoară după Biblia Cornilescu, ediția SBR Oradea 2006.</p></div></div>
    <div class="card pad discl"><h3>Despre această platformă</h3><p class="muted" style="margin:6px 0 0;font-size:15px">${DISCL}</p></div>
    <div class="card verse-card" style="margin-top:16px"><q>„Strâng Cuvântul Tău în inima mea, ca să nu păcătuiesc împotriva Ta!”</q><cite>Psalmii 119:11</cite></div>
    <div class="sec-h"><h2>Structura testului</h2></div>
    <div class="card">${SECTIONS.map(s => `<div class="row"><span class="tag navy" style="min-width:40px;justify-content:center">${s.roman}</span><span class="grow"><div class="t">${s.name}</div><div class="d">${s.n} itemi × ${s.per} puncte</div></span><span class="pts">${s.n * s.per} p</span></div>`).join("")}</div>
    <p class="note">Total 100 de puncte, 60 de minute. La alegerea multiplă pot fi 0, 1, 2 sau 3 răspunsuri corecte; punctele se dau doar pentru răspunsul complet.</p>
    <div class="sec-h"><div><h2>Etape și date</h2><p>Anul școlar 2026–2027</p></div></div>
    <div class="card">${ETAPE.map((e, i) => { const z = daysTo(e.d), nx = e === nextEtapa();
      return `<div class="row"><span class="rank ${nx ? "r1" : ""}">${i + 1}</span><span class="grow"><div class="t">${e.n}</div><div class="d">${fmtD(e.d)}${e.loc ? " · " + e.loc : ""}</div></span>${z < 0 ? `<span class="tag">încheiată</span>` : nx ? `<span class="tag burg">${z === 0 ? "azi" : z === 1 ? "mâine" : `în ${z} zile`}</span>` : ""}</div>`; }).join("")}</div>
    <div class="sec-h"><h2>Categorii (secțiunea Clasic)</h2></div>
    <div class="card">${CATS.map(c => `<a class="row" href="#c-${c.id}">${tile(c, "s")}<span class="grow"><div class="t">${esc(c.name)}</div><div class="d">1 Samuel, 2 Samuel, ${esc(c.ntName)}</div></span><span class="chev">${I.chev}</span></a>`).join("")}</div>
    <p class="note">Categoria se stabilește la 1 ianuarie 2027 și nu se schimbă între faze. Elevii din clasa a 11-a concurează la 10–11, iar cei din clasa a 12-a la 18–35 ani.</p>
    <div class="sec-h"><h2>Memorare · Apocalipsa 1–5</h2></div>
    <a class="card row" href="#memorare" style="padding:18px 20px"><span class="ic-tile s" style="background:linear-gradient(145deg,${MEMO_COLOR},${shade(MEMO_COLOR)})">${I.quote}</span><span class="grow"><div class="t">Completează versetele din Apocalipsa 1–5</div><div class="d">Pe capitole, trei niveluri, cu clasament separat</div></span><span class="chev">${I.chev}</span></a>
    <div class="sec-h"><h2>Moduri de lucru în aplicație</h2></div>
    <div class="grid g2"><div class="card pad"><h3>Mod concurs</h3><p class="muted" style="margin:6px 0 0;font-size:15px">Ca la concurs: 60 de minute, vezi răspunsurile abia la final. Scorul intră în clasament.</p></div>
      <div class="card pad"><h3>Mod antrenament</h3><p class="muted" style="margin:6px 0 0;font-size:15px">Verifici fiecare răspuns pe loc și vezi imediat explicația și referința. Fără cronometru.</p></div></div>
    ${installCard()}${foot()}</div>`;
  bindInstall();
}

/* ---------- Începerea testului ---------- */
const curKey = (cat, n, v) => `${cat}:${v ? "v" + n : n}`;
const newAttempt = () => window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
function startFlow(catId, n, verse) {
  const c = CAT[catId], key = curKey(catId, n, verse), cur = savedTest(key);
  LS.set("tin_cat", catId);
  const resume = hasAnswers(cur);
  const test = !verse && testsFor(catId)[n-1];
  const title = verse ? VERSE_MODES.find(m => m.k === n).name : examName(test);
  let mode = test.book ? "antrenament" : test.set === 3 ? "concurs" : LS.get("tin_mode", "concurs");
  const sh = sheet(`
    <div class="trial-dialog-title"><span class="trial-dialog-mark" aria-hidden="true">${I.book}</span><div><h3>${esc(title)}</h3><div class="muted">${esc(c.name)} · ${verse ? "10 întrebări" : "31 de itemi · 100 de puncte"}</div></div></div>
    ${verse ? `<p class="muted" style="font-size:14.5px;margin:18px 0 0">Antrenamentul de versete nu intră în clasament. După fiecare răspuns poți verifica pe loc.</p>` : `
    <label class="lbl" for="nm">Numele și prenumele</label>
    <input class="field" id="nm" maxlength="40" autocomplete="name" placeholder="ex. Maria Popescu" value="${esc(S.name)}">
    <div class="note" style="margin:8px 0 0">Apare în clasament. Scrie-l la fel de fiecare dată, ca să ți se adune punctele; lasă gol dacă nu vrei să apari.</div>
    ${grpField()}
    <fieldset class="trial-mode"><legend class="lbl">Mod de lucru</legend>
      <label class="opt-row ${mode === "concurs" ? "on" : ""}"><input type="radio" name="md" value="concurs" ${mode === "concurs" ? "checked" : ""}><div><b>Concurs</b><span>60 de minute, răspunsurile se văd la final.</span></div></label>
      <label class="opt-row ${mode === "antrenament" ? "on" : ""}"><input type="radio" name="md" value="antrenament" ${mode === "antrenament" ? "checked" : ""}><div><b>Antrenament</b><span>Verifici fiecare răspuns pe loc, fără cronometru.</span></div></label>
    </fieldset>`}
    <div class="acts">${resume ? `<button class="btn primary modeStart" id="rs">Continuă</button><button class="btn modeStart" id="go">Începe din nou</button>` : `<button class="btn" id="cn">Anulează</button><button class="btn primary modeStart" id="go">Începe</button>`}</div>
    ${verse ? "" : `<div style="text-align:center;margin-top:12px"><a class="btn ghost" href="#tipar-${catId}-${n}">${I.dl}Vreau testul pe hârtie (PDF)</a></div>`}`);
  const sc = sh.el;
  $(".sheet", sc).classList.add("trial-dialog");
  $$('input[name="md"]', sc).forEach(r => r.onchange = () => { mode = r.value; $$(".opt-row", sc).forEach(o => o.classList.toggle("on", $("input", o).checked)); });
  $("#cn", sc) && ($("#cn", sc).onclick = sh.close);
  const begin = res => {
    if (resume && !res && !window.confirm("Începi din nou? Răspunsurile din încercarea în curs vor fi înlocuite.")) return;
    if (!verse) { const nm = normName($("#nm", sc).value); if (nm && nm.length < 2) { toast("Numele trebuie să aibă cel puțin 2 litere"); return; }
      S.name = nm; LS.set("tin_name", nm); if (test.n <= window.TIN.SET2) LS.set("tin_mode", mode); readGrp(sc); }
    sh.close();
    if (!res && !saveCurrent({key, ans: [], chk: [], idx: 0, start: Date.now(), attempt: newAttempt(), practice: verse || mode === "antrenament"})) return;
    go(verse ? `#v-${catId}-${n}` : `#t-${catId}-${n}`);
  };
  $("#go", sc).onclick = () => begin(false);
  $("#rs", sc) && ($("#rs", sc).onclick = () => begin(true));
  const nm = $("#nm", sc); nm && nm.addEventListener("keydown", e => { if (e.key === "Enter") begin(resume); });
}

/* ---------- Ecranul de test ---------- */
function pageTest(catId, n, verse) {
  const c = CAT[catId]; if (!c || n < 1 || n > (verse ? VERSE_MODES.length : c.tests)) return go("#acasa", true);
  const key = curKey(catId, n, verse);
  let cur = savedTest(key);
  if (!cur || cur.key !== key) cur = {key, ans: [], chk: [], idx: 0, start: Date.now(), attempt: newAttempt(), practice: verse || n > window.TIN.MIXED_END || (n <= window.TIN.SET2 && LS.get("tin_mode", "concurs") === "antrenament")};
  S.drawn = -1; S.session = verse ? makeVerseSession(catId, n) : makeSession(catId, n); S.session.key = key; S.session.verse = !!verse;
  S.ans = cur.ans || []; S.chk = cur.chk || []; S.practice = !!cur.practice;
  S.idx = Math.min(cur.idx || 0, S.session.items.length - 1); S.start = cur.start || Date.now();
  S.attempt = cur.attempt || `${key}-${S.start}`;
  S.finishing = false;
  persist();
  document.body.classList.add("testing");
  renderNav(catId);
  const title = verse ? S.session.T.title : examName(S.session.T);
  topbar({back: () => { const sh = sheet(`<h3>Ieși din test?</h3><p class="muted" style="margin:6px 0 0;font-size:15px">Răspunsurile rămân salvate pe acest dispozitiv; poți continua mai târziu de unde ai rămas.</p><div class="acts"><button class="btn" id="st">Rămân</button><button class="btn primary" id="lv">Ieși</button></div>`, {center: true});
      $("#st", sh.el).onclick = sh.close; $("#lv", sh.el).onclick = () => { sh.close(); go(examBack(catId, n, verse)); }; },
    title: esc(title), sub: `${esc(c.name)} · ${S.practice ? "antrenament" : "concurs"}`});
  content.innerHTML = `<div class="tw trial" id="tw"></div>`;
  clearInterval(S.timer);
  if (!S.practice) S.timer = setInterval(() => {
    const el = $("#tmr"); if (!el) return clearInterval(S.timer);
    const left = 3600 - Math.floor((Date.now() - S.start) / 1000); el.innerHTML = I.clock + fmt(Math.max(0, left)); el.classList.toggle("low", left < 300);
    if (left <= 0) { clearInterval(S.timer); toast("Timpul a expirat"); finish(); }
  }, 1000);
  drawQ();
}
function persist() { saveCurrent({key: S.session.key, ans: S.ans, chk: S.chk, idx: S.idx, start: S.start, attempt: S.attempt, practice: S.practice}); }
function move(d) {
  const n = S.idx + d;
  if (n < 0 || n >= S.session.items.length) return;
  S.idx = n;
  persist();
  window.scrollTo({top: 0, behavior: "instant"});
  drawQ({focus: "#trial-question", closeIndex: true});
}
const secName = it => S.session.verse ? (it.kind === "fill" ? "Cuvântul care lipsește" : it.kind === "ref" ? "Unde este scris?" : "Ordonează versetul") : SECTIONS.find(s => s.k === it.sec).name;
function correctText(it) {
  const L = ["a", "b", "c"];
  if (it.sec === "tf") return it.q.ans ? "Adevărat" : "Fals";
  if (it.sec === "mc") return `${L[it.correct]}) ${it.q.opts[0]}`;
  if (it.sec === "ms") return it.correct.length ? it.correct.map(i => `${L[i]}) ${it.q.opts[it.order[i]]}`).join("; ") : "niciun răspuns corect";
  if (it.sec === "mt") return it.q.pairs.map((p, i) => `${i + 1}–${it.letters[it.correct[i]]}`).join(", ");
  return it.q.text;
}

function trialBurst(el, count = 9) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const burst = document.createElement("span");
  burst.className = "trial-burst";
  burst.setAttribute("aria-hidden", "true");
  for (let i = 0; i < count; i++) {
    const coin = document.createElement("i");
    const angle = Math.PI * (i / (count - 1) - 1);
    const radius = 30 + (i % 3) * 13;
    coin.style.setProperty("--coin-x", `${Math.cos(angle) * radius}px`);
    coin.style.setProperty("--coin-y", `${Math.sin(angle) * radius - 7}px`);
    coin.style.setProperty("--coin-delay", `${i * 13}ms`);
    burst.append(coin);
  }
  el.append(burst);
  setTimeout(() => burst.remove(), 780);
}

function drawQ({focus, burst = false, closeIndex = false} = {}) {
  const {items} = S.session, it = items[S.idx], a = S.ans[S.idx], V = S.session.verse;
  const checked = S.practice && S.chk[S.idx], res = checked ? scoreAll([it], [a]).res[0] : null;
  const secItems = V ? items : items.filter(x => x.sec === it.sec), pos = secItems.indexOf(it) + 1;
  const left = 3600 - Math.floor((Date.now() - S.start) / 1000), L = ["a", "b", "c"];
  const heading = (t, cls = "") => `<h1 class="qt ${cls}" id="trial-question" tabindex="-1">${esc(t)}</h1>`;
  const choiceState = selected => `aria-pressed="${selected}"${checked ? ' aria-disabled="true"' : ""}`;
  const fbR = `<span class="fb">${I.check}Corect</span>`, fbW = `<span class="fb">${I.info}De revăzut</span>`;
  let body = "";
  if (it.sec === "tf") {
    const cls = v => a === v ? (checked ? (it.q.ans === v ? "right" : "wrong") : "on") : (checked && it.q.ans === v ? "right" : "");
    body = `${heading(it.q.text)}<div class="tf ${checked ? "locked" : ""}" role="group" aria-label="Alege adevărat sau fals">
      <button class="ans ${cls(true)}" data-v="1" ${choiceState(a === true)}><span class="k sq" aria-hidden="true">A</span><span class="lab">Adevărat</span>${checked && it.q.ans ? fbR : checked && a === true ? fbW : ""}</button>
      <button class="ans ${cls(false)}" data-v="0" ${choiceState(a === false)}><span class="k sq" aria-hidden="true">F</span><span class="lab">Fals</span>${checked && !it.q.ans ? fbR : checked && a === false ? fbW : ""}</button></div>`;
  } else if (it.sec === "mc") {
    const q = it.kind === "fill" ? "Care cuvânt lipsește din verset?" : it.kind === "ref" ? "Unde este scris versetul acesta?" : "";
    body = `${q ? `<p class="trial-instruction">${q}</p>` : ""}${heading(it.q.text)}${it.kind === "fill" ? `<p class="ref">${I.book}${esc(it.q.ref)}</p>` : ""}
      <div class="answers ${checked ? "locked" : ""}" role="group" aria-label="Variante de răspuns">${it.order.map((oi, i) => { const c = checked ? (i === it.correct ? "right" : a === i ? "wrong" : "") : (a === i ? "on" : "");
        return `<button class="ans ${c}" data-v="${i}" ${choiceState(a === i)}><span class="k" aria-hidden="true">${L[i].toUpperCase()}</span><span class="lab">${esc(it.q.opts[oi])}</span>${c === "right" ? fbR : c === "wrong" ? fbW : ""}</button>`; }).join("")}</div>`;
  } else if (it.sec === "ms") {
    const s = a || {sel: [], none: false};
    body = `${heading(it.q.text)}<div class="qhint">Pot fi 0, 1, 2 sau 3 răspunsuri corecte. Primești 5 puncte doar dacă alegi exact răspunsurile corecte.</div>
      <div class="answers ${checked ? "locked" : ""}" role="group" aria-label="Variante de răspuns">${it.order.map((oi, i) => { const sel = s.sel.includes(i), cor = it.correct.includes(i);
        const c = checked ? (cor ? "right" : sel ? "wrong" : "") : (sel ? "on" : "");
        return `<button class="ans ${c}" data-v="${i}" ${choiceState(sel)}><span class="k sq" aria-hidden="true">${sel ? `<span style="width:16px;height:16px">${I.check}</span>` : L[i].toUpperCase()}</span><span class="lab">${esc(it.q.opts[oi])}</span>${c === "right" ? fbR : c === "wrong" ? fbW : ""}</button>`; }).join("")}
      <button class="ans ${checked ? (!it.correct.length ? "right" : s.none ? "wrong" : "") : (s.none ? "on" : "")}" data-v="none" ${choiceState(s.none)}><span class="k sq" aria-hidden="true">0</span><span class="lab">Niciun răspuns nu este corect</span>${checked && !it.correct.length ? fbR : checked && s.none ? fbW : ""}</button></div>`;
  } else if (it.sec === "mt") {
    const s = a || [null, null, null, null, null];
    body = `${heading(it.q.text)}<div class="qhint">Pentru fiecare număr alege litera potrivită. Fiecare pereche corectă valorează 2 puncte.</div>
      <div class="mt-grid"><div class="mt-col"><h2>Variante</h2>${it.rorder.map((pi, p) => `<div class="mt-r"><b>${it.letters[p]}</b><span>${esc(it.q.pairs[pi][1])}</span></div>`).join("")}</div>
      <div class="mt-col"><h2>Potrivește</h2>${it.q.pairs.map((p, i) => `<div class="mt-row ${checked ? (s[i] === it.correct[i] ? "right" : "wrong") : s[i] != null ? "set" : ""}"><div class="l" id="trial-pair-${i}"><b>${i + 1}</b>${esc(p[0])}</div>
        <div class="letters" data-row="${i}" role="group" aria-labelledby="trial-pair-${i}">${it.letters.map((l, q) => `<button data-pos="${q}" class="${s[i] === q ? "on" : ""} ${s.includes(q) && s[i] !== q ? "used" : ""}" aria-pressed="${s[i] === q}" ${checked ? "disabled" : ""}>${l}</button>`).join("")}</div></div>`).join("")}</div></div>`;
  } else {
    const s = a || [];
    body = `${heading("Așază fragmentele versetului în ordinea corectă")}<p class="ref">${I.book}${esc(it.q.ref)}</p>
      <div class="ord-ans ${s.length ? "" : "empty"} ${checked ? (res.pts ? "right" : "wrong") : ""}" id="oa">${s.map((pi, k) => `<button class="chip in" data-k="${k}" ${checked ? "disabled" : ""}><span class="i">${k + 1}</span>${esc(it.parts[it.order[pi]])}</button>`).join("")}</div>
      <div class="ord-pool">${it.order.map((pIdx, pi) => `<button class="chip ${s.includes(pi) ? "gone" : ""}" data-pi="${pi}" ${checked ? "disabled" : ""}>${esc(it.parts[pIdx])}</button>`).join("")}</div>
      ${s.length && !checked ? `<button class="btn ghost sm" id="oclr" style="margin-top:12px">Șterge ordinea</button>` : ""}`;
  }
  if (checked) {
    const good = res.pts === res.max;
    body += `<div class="explain ${good ? "ok" : "bad"}" id="trial-feedback" tabindex="-1"><span class="ico" aria-hidden="true">${good ? I.check : I.book}</span><div><b>${good ? "Ai răspuns corect" : res.pts ? `${res.pts} din ${res.max} puncte. Recitește pasajul.` : "Hai să vedem răspunsul"}</b>
      ${good ? "" : `<div>Răspunsul corect: <b style="display:inline">${esc(correctText(it))}</b></div>`}
      ${it.sec === "tf" && !it.q.ans && it.q.fix ? `<div class="s">${esc(it.q.fix)}</div>` : ""}
      ${it.kind ? `<div class="s">${esc(it.q.full)}</div>` : ""}
      <div class="ref" style="margin-top:6px">${I.book}${esc(it.q.ref)}</div>${village.deposit(talents.units(it, res), burst)}</div></div>`;
  }
  const isLast = S.idx === items.length - 1;
  const sec = V ? null : SECTIONS.find(s => s.k === it.sec);
  const cnt = countItems(items, S.ans);
  const fraction = cnt.done / cnt.total * 100;
  const before = $(".trial-thread") ? Number($(".trial-thread").dataset.progress) : fraction;
  const indexOpen = !closeIndex && $(".trial-index")?.open;
  const needCheck = S.practice && !checked && answered(it, a);
  const rightBtn = needCheck ? `<button class="btn lg primary" id="chk">Verifică răspunsul</button>`
    : isLast ? `<button class="btn lg primary" id="fin">Termină testul</button>` : `<button class="btn lg primary" id="next">Următoarea${I.next}</button>`;
  const indexStatus = (x, i) => {
    if (S.practice && S.chk[i]) {
      const r = scoreAll([x], [S.ans[i]]).res[0];
      return r.pts === r.max ? ["ok", "corect"] : ["no", "de revăzut"];
    }
    return answered(x, S.ans[i]) ? ["a", "răspuns dat"] : ["", "fără răspuns"];
  };
  $("#tw").innerHTML = `
    <div class="trial-progress">
      <div class="trial-progress-label"><span><b>${cnt.done} din ${cnt.total}</b> <span>itemi completați</span></span>
        ${S.practice ? `<span class="trial-mode-text">Antrenament</span>` : `<span class="timer ${left < 300 ? "low" : ""}" id="tmr" aria-label="Timp rămas">${I.clock}${fmt(Math.max(0, left))}</span>`}</div>
      <div class="trial-thread" role="progressbar" aria-label="Itemi completați" aria-valuemin="0" aria-valuemax="${cnt.total}" aria-valuenow="${cnt.done}" data-progress="${fraction}" style="--trial-progress:${before}%">
        <svg viewBox="0 0 640 12" preserveAspectRatio="none" aria-hidden="true"><path class="trial-thread-track" d="M0 6H640"/></svg>
        <svg class="trial-thread-overlay" viewBox="0 0 640 12" preserveAspectRatio="none" aria-hidden="true"><path class="trial-thread-fill" d="M0 6H640"/></svg><span aria-hidden="true" class="trial-thread-tip"></span>
      </div>
    </div>
    <article class="card qcard trial-paper ${S.drawn === S.idx ? "" : "trial-turn"}" id="qc" aria-labelledby="trial-question">
      <header class="trial-folio"><span>${V ? esc(secName(it)) : `${sec.roman}. ${sec.name}`}</span><span>${V ? 10 : sec.per} ${it.sec === "mt" ? "p / pereche" : "puncte"}</span></header>
      ${body}
      <footer class="trial-page-index"><span>${it.sec === "mt" ? "Cinci perechi" : `Întrebarea ${pos} din secțiune`}</span><span>${S.idx + 1} / ${items.length}</span></footer>
    </article>
    <nav class="navbtns trial-actions" aria-label="Navigare în test"><button class="btn lg" id="prev" ${S.idx === 0 ? "disabled" : ""}>${I.back}Înapoi</button><span class="sp"></span>${rightBtn}</nav>
    <details class="trial-index" ${indexOpen ? "open" : ""}><summary>Cuprinsul testului <span>${S.idx + 1} din ${items.length}</span></summary>
      <div class="dots">${items.map((x, i) => { const [cls, state] = indexStatus(x, i);
        return `<button type="button" class="${cls} ${i === S.idx ? "cur" : ""}" data-i="${i}" ${i === S.idx ? 'aria-current="step"' : ""} aria-label="Pagina ${i + 1}, ${state}">${i + 1}</button>`;
      }).join("")}</div>
    </details>
    ${isLast ? "" : `<div class="trial-finish-link"><button class="btn ghost" id="fin2">Termină testul acum</button></div>`}`;
  S.drawn = S.idx;
  const thread = $(".trial-thread");
  if (before !== fraction) requestAnimationFrame(() => {
    thread.style.setProperty("--trial-progress", `${fraction}%`);
  });
  const focusTarget = focus && $(focus);
  focusTarget?.focus({preventScroll: true});
  if (focus === "#trial-feedback") focusTarget?.scrollIntoView({block: "nearest", behavior: "instant"});
  const qc = $("#qc"), set = (v, selector) => { if (checked) return; S.ans[S.idx] = v; persist(); drawQ({focus: selector}); };
  if (it.sec === "tf") $$(".ans", qc).forEach(b => b.onclick = () => set(b.dataset.v === "1", `.ans[data-v="${b.dataset.v}"]`));
  if (it.sec === "mc") $$(".ans", qc).forEach(b => b.onclick = () => set(+b.dataset.v, `.ans[data-v="${b.dataset.v}"]`));
  if (it.sec === "ms") $$(".ans", qc).forEach(b => b.onclick = () => {
    const o = S.ans[S.idx] ? {sel: [...S.ans[S.idx].sel], none: S.ans[S.idx].none} : {sel: [], none: false};
    if (b.dataset.v === "none") { o.none = !o.none; if (o.none) o.sel = []; }
    else { const v = +b.dataset.v; o.none = false; o.sel = o.sel.includes(v) ? o.sel.filter(x => x !== v) : [...o.sel, v]; }
    set(o, `.ans[data-v="${b.dataset.v}"]`); });
  if (it.sec === "mt") $$(".letters", qc).forEach(row => $$("button", row).forEach(b => b.onclick = () => {
    const o = (S.ans[S.idx] || [null, null, null, null, null]).slice(), r = +row.dataset.row, p = +b.dataset.pos;
    if (o[r] === p) o[r] = null; else { const j = o.indexOf(p); if (j >= 0) o[j] = null; o[r] = p; }
    set(o, `.letters[data-row="${r}"] [data-pos="${p}"]`); }));
  if (it.sec === "or") {
    $$(".ord-pool .chip", qc).forEach(b => b.onclick = () => { const o = (S.ans[S.idx] || []).slice(); o.push(+b.dataset.pi); set(o, `#oa [data-k="${o.length - 1}"]`); });
    $$("#oa .chip", qc).forEach(b => b.onclick = () => { const o = (S.ans[S.idx] || []).slice(); const [part] = o.splice(+b.dataset.k, 1); set(o.length ? o : null, `.ord-pool [data-pi="${part}"]`); });
    $("#oclr", qc) && ($("#oclr", qc).onclick = () => set(null, ".ord-pool .chip"));
  }
  $("#prev").onclick = () => move(-1);
  $("#next") && ($("#next").onclick = () => move(1));
  $("#chk") && ($("#chk").onclick = () => {
    if (!S.practice || S.chk[S.idx]) return;
    S.chk[S.idx] = true;
    persist();
    const added = talents.credit(S.attempt, checkedTalents());
    drawQ({focus: "#trial-feedback", burst: added > 0});
  });
  $("#fin") && ($("#fin").onclick = askFinish);
  $("#fin2") && ($("#fin2").onclick = askFinish);
  $$(".dots button").forEach(b => b.onclick = () => move(+b.dataset.i - S.idx));
}
document.addEventListener("keydown", e => {
  if (!/^#[tv]-/.test(CUR) || !S.session || $(".scrim") || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("input,textarea,select,[contenteditable]")) return;
  const it = S.session.items[S.idx], k = e.key.toLowerCase();
  if (k === "arrowright" || k === "arrowleft") { e.preventDefault(); move(k === "arrowright" ? 1 : -1); }
  else if (k === "enter" && !e.target.closest?.("button,a,summary") && $("#chk")) { e.preventDefault(); $("#chk").click(); }
  else if (it.sec === "tf" && (k === "a" || k === "f")) { e.preventDefault(); $$("#qc .ans")[k === "a" ? 0 : 1]?.click(); }
  else if ((it.sec === "mc" || it.sec === "ms") && ["1", "2", "3", "a", "b", "c"].includes(k)) { e.preventDefault(); $$("#qc .ans")["123".includes(k) ? +k - 1 : "abc".indexOf(k)]?.click(); }
});
function askFinish() {
  const cnt = countItems(S.session.items, S.ans), miss = cnt.total - cnt.done;
  const sh = sheet(`<h3>Termini testul?</h3><p class="muted" style="margin:6px 0 0;font-size:15px">${miss ? `Mai ai ${miss} ${miss === 1 ? "item necompletat" : "itemi necompletați"}. Itemii fără răspuns primesc 0 puncte.` : "Ai răspuns la toți itemii."}</p>
    <div class="acts"><button class="btn" id="no">Mai verific</button><button class="btn primary" id="yes">Vezi rezultatul</button></div>`, {center: true});
  $("#no", sh.el).onclick = sh.close; $("#yes", sh.el).onclick = () => { sh.close(); finish(); };
}
function finish() {
  if (S.finishing) return;
  S.finishing = true;
  clearInterval(S.timer);
  const {T, items} = S.session, V = S.session.verse, sc = scoreAll(items, S.ans);
  const secs = Math.min(3600, Math.round((Date.now() - S.start) / 1000)), d = new Date().toISOString().slice(0, 10);
  S.last = {cat: T.cat, n: V ? +String(T.n).slice(1) : T.n, verse: V, practice: S.practice, items, ans: S.ans.slice(), sc, secs, name: S.name, d, id: Date.now()};
  S.last.reward = correctCount(S.last);
  S.last.deposited = talents.credit(S.attempt, S.last.reward);
  LS.set("tin_last", {cat: S.last.cat, n: S.last.n, verse: V, practice: S.practice, ans: S.last.ans, secs, name: S.name, d, id: S.last.id, reward: S.last.reward});
  if (!V) items.forEach((it, i) => { if (["tf", "mc", "ms"].includes(it.sec) && it.q.id) wrongMark(it.q.id, sc.res[i].pts === sc.res[i].max); });
  S.last.grp = myGrp();
  const before = storyBook.fromHistory(hist()).unlocked;
  saveHist(S.session.key, sc.total);
  LS.del("tin_draft:" + S.session.key);
  if (LS.get("tin_cur", null)?.key === S.session.key) LS.del("tin_cur");
  S.last.newChapter = !V && storyBook.fromHistory(hist()).unlocked > before;
  S.resultFresh = true;
  go("#rezultat");
}

/* ---------- Rezultat ---------- */
const tier = s => s >= 90 ? "high" : s >= 60 ? "mid" : "low";
function message(s) {
  if (s >= 90) return ["Excelent!", "Ai răspuns bine. Poți continua cu următorul test sau reveni la pasajele de recitit."];
  if (s >= 75) return ["Foarte bine!", "Mai ai puțin până la punctajul maxim. Revizuiește greșelile și încearcă din nou."];
  if (s >= 60) return ["Bine!", "Ești pe drumul cel bun. Recitește capitolele unde ai greșit."];
  if (s >= 40) return ["Nu te descuraja", "Fiecare test te face mai puternic în Cuvânt. Citește din nou și revino."];
  return ["Curaj, încearcă din nou", "Începe cu răspunsurile de revăzut și recitește pasajele biblice care te ajută."];
}
const pickVerse = (score, seed) => { const a = ENC[tier(score)]; return a[Math.floor(rngFor("v" + seed)() * a.length)]; };
const encodePayload = o => [...new TextEncoder().encode([o.c, o.t, o.s, o.m, o.d, o.p.join("."), o.n].join("|"))].map(x => x.toString(16).padStart(2, "0")).join("");
function decodePayload(p) { try { const a = new TextDecoder().decode(new Uint8Array(p.match(/../g).map(h => parseInt(h, 16)))).split("|");
  return {c: a[0], t: +a[1], s: +a[2], m: +a[3], d: a[4], p: a[5].split(".").map(Number), n: a.slice(6).join("|")}; } catch (e) { return null; } }
const shareUrl = L => `${location.origin}/r/${encodePayload({c: L.cat, t: L.n, s: L.sc.total, n: L.name || "", m: L.secs, d: L.d, p: SECTIONS.map(s => L.sc.per[s.k])})}`;
const correctCount = L => L.items.reduce((sum, item, i) => sum + talents.units(item, L.sc.res[i]), 0);

// Only checked practice answers have been revealed. An unchecked answer
// can still change, so it only contributes when the test is finished.
function checkedTalents() {
  return S.session.items.reduce((sum, item, i) => {
    if (!S.chk[i]) return sum;
    return sum + talents.units(item, scoreAll([item], [S.ans[i]]).res[0]);
  }, 0);
}

const coinIcon = () => sv('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5.6"/><path d="M12 9v6M9 12h6"/>', 1.5);
function resultSeal(score) {
  return `<div class="journey-result-seal" role="img" aria-label="${score} din 100 de puncte">
    <svg viewBox="0 0 270 250" aria-hidden="true" fill="none">
      <path class="result-seal-thread" d="M0 125h9c24 0 32-20 32-40 0-35 45-59 86-59"/>
      <circle class="result-seal-face" cx="139" cy="125" r="100"/>
      <circle class="result-seal-edge" cx="139" cy="125" r="91" pathLength="100" stroke-dasharray=".38 1.62"/>
      <circle class="result-seal-inner" cx="139" cy="125" r="78"/>
      <path class="result-seal-star" d="M139 11l5 8-5 8-5-8Zm0 199 5 8-5 8-5-8ZM22 125l8-5 8 5-8 5Zm217 0 8-5 8 5-8 5Z"/>
    </svg>
    <span class="result-seal-value" aria-hidden="true"><b id="sn">${score}</b><span>din 100 de puncte</span></span>
  </div>`;
}

function pageResult() {
  if (!S.last) { const l = LS.get("tin_last", null); if (!l) return go("#acasa", true);
    const ses = l.verse ? makeVerseSession(l.cat, l.n) : makeSession(l.cat, l.n); S.last = {...l, items: ses.items, sc: scoreAll(ses.items, l.ans)}; }
  document.body.classList.remove("testing");
  const L = S.last, c = CAT[L.cat], score = L.sc.total, V = L.verse;
  const test = !V && testsFor(L.cat)[L.n-1], home = examBack(L.cat, L.n, V);
  const tName = V ? VERSE_MODES.find(m => m.k === L.n).name : examName(test);
  renderNav(L.cat); topbar({back: home, title: `Rezultat · ${esc(tName)}`, sub: esc(c.name)});
  const [m1, m2] = message(score), [vr, vt] = pickVerse(score, L.cat + L.n + score);
  const all = L.items.map((it, i) => ({it, i, r: L.sc.res[i]})), wrong = all.filter(x => x.r.pts < x.r.max);
  const next = !V && testsFor(L.cat).find(t => seriesTab(t) === seriesTab(test) && t.n > L.n);
  const nextN = next ? next.n : null, nItems = V ? 10 : 31, corr = correctCount(L);
  const rows = V ? [{n: "Răspunsuri corecte", s: "10 întrebări × 10 p", p: score, m: 100}] : SECTIONS.map(s => ({n: `${s.roman}. ${s.short}`, s: `${s.n} itemi × ${s.per} p`, p: L.sc.per[s.k], m: L.sc.max[s.k]}));
  const fresh = S.resultFresh;
  S.resultFresh = false;
  const badges = checkBadges(false);
  const award = Number.isSafeInteger(L.reward) ? L.reward : null;
  content.innerHTML = `<div class="page journey-result">
    <section class="res-hero journey-result-hero">
      ${resultSeal(score)}
      <div class="journey-result-summary">
        <h1>${m1}</h1><p class="journey-result-meta">${esc(c.name)} · ${esc(tName)}${L.practice && !V ? " · antrenament" : ""}</p><p>${m2}</p>
        <dl class="journey-result-facts"><div><dt>Itemi corecți</dt><dd>${corr} / ${nItems}</dd></div><div><dt>Timp</dt><dd>${fmt(L.secs)}</dd></div>
          ${award === null ? "" : `<div class="journey-result-award"><dt>${coinIcon()}Talanți câștigați</dt><dd><span class="visually-hidden">${award}</span><b id="coin-count" aria-hidden="true">${fresh ? 0 : award}</b></dd></div>`}</dl>
        <div class="acts"><button class="btn primary lg" id="revBtn">Revizuiește răspunsurile</button>${nextN ? `<button class="btn lg" id="nxBtn">${next.set === 3 ? "Următoarea simulare" : "Începe testul " + (next.number || nextN)}${I.next}</button>` : `<a class="btn lg" href="${home}">${V ? "Înapoi la versete" : test.book ? "Înapoi la carte" : test.set === 3 ? "Înapoi la simulări" : "Înapoi la testele 1–35"}${I.next}</a>`}</div>
      </div>
    </section>
    ${V ? "" : resultStory(fresh && L.newChapter)}
    ${village.result(award, fresh && L.deposited > 0)}
    <a class="journey-collection-link" href="#insigne"><span>${coinIcon()}<span><b>Insignele tale</b><small>${badges.length ? esc(badges.map(b => b.n).join(" · ")) : "Vezi colecția de insigne"}</small></span></span>${I.next}</a>
    <div class="grid g2 journey-result-details">
      <section class="chart journey-score-chart"><h2>Punctaj pe secțiuni</h2>${rows.map(r => `<div class="bar"><div class="n">${r.n}<small>${r.s}</small></div><div class="tr"><i data-w="${r.p / r.m * 100}" style="width:${r.p / r.m * 100}%"></i></div><div class="pt">${r.p}/${r.m}</div></div>`).join("")}</section>
      <div class="grid" style="gap:16px">
        ${V ? "" : `<div class="card" id="rank"></div>`}
        ${V ? "" : `<div class="card pad"><h3>Distribuie rezultatul</h3><p class="muted" style="font-size:14px;margin:4px 0 16px">Trimite-l familiei sau prietenilor și provoacă-i să încerce și ei.</p>
          <div class="share"><button class="btn" id="shBtn">${I.share}Trimite</button><button class="btn" id="waBtn">${I.msg}WhatsApp</button><button class="btn" id="imBtn">${I.img}Imagine</button><button class="btn" id="cpBtn">${I.link}Link</button></div></div>`}
        <div class="card verse-card"><q>${esc(vt)}</q><cite>${esc(vr)}</cite></div>
      </div>
    </div>
    <div class="sec-h journey-review-head" id="revH" tabindex="-1"><div><h2>Revizuiește răspunsurile</h2><p>Vezi răspunsul corect și citește pasajul biblic.</p></div><div class="seg" id="rf" role="group" aria-label="Răspunsuri afișate"><button data-f="wrong" aria-pressed="${S.reviewFilter === "wrong"}" class="${S.reviewFilter === "wrong" ? "on" : ""}">De revăzut (${wrong.length})</button><button data-f="all" aria-pressed="${S.reviewFilter === "all"}" class="${S.reviewFilter === "all" ? "on" : ""}">Toate</button></div></div>
    <div class="card" id="rev"></div>
    <div style="display:flex;gap:10px;justify-content:center;margin-top:20px;flex-wrap:wrap"><button class="btn lg" id="rdBtn">${I.redo}Refă testul</button>${nextN ? `<button class="btn lg primary" id="nxBtn2">${esc(examName(next))}${I.next}</button>` : ""}</div>
    ${V ? "" : `<div class="sec-h"><div><h2>Cei mai buni la acest test</h2></div></div><div id="ttop"><div class="card"><div class="skel"></div><div class="skel"></div></div></div>`}
    ${foot()}</div>`;
  if (fresh && award !== null) {
    animateNum($("#coin-count"), award);
  }
  const drawRev = () => { const list = S.reviewFilter === "wrong" ? wrong : all;
    $("#rev").innerHTML = list.length ? list.map(x => reviewItem(x.it, L.ans[x.i], x.r)).join("") : `<div class="empty">Ai răspuns corect la toți itemii!</div>`;
    bindReviewPassages($("#rev"));
  };
  drawRev();
  $$("#rf button").forEach(b => b.onclick = () => { S.reviewFilter = b.dataset.f; $$("#rf button").forEach(x => {
    x.classList.toggle("on", x === b);
    x.setAttribute("aria-pressed", x === b);
  }); drawRev(); });
  $("#revBtn").onclick = () => {
    $("#revH").focus({preventScroll: true});
    $("#revH").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start"});
  };
  $("#rdBtn").onclick = () => startFlow(L.cat, L.n, V);
  $$("#nxBtn,#nxBtn2").forEach(b => b.onclick = () => startFlow(L.cat, nextN));
  if (V) return;
  const url = shareUrl(L);
  const text = `${L.name ? L.name + " a" : "Am"} obținut ${score}/100 la ${tName}, ${c.name} — Talantul în Negoț 2027 (${C.church}). Încearcă și tu:`;
  $("#cpBtn").onclick = () => copy(EMBED ? text : url, EMBED ? "Text copiat" : "Link copiat");
  $("#waBtn").onclick = () => { const u = "https://wa.me/?text=" + encodeURIComponent(text + (EMBED ? "" : " " + url)); const w = window.open(u, "_blank"); if (!w) location.href = u; };
  $("#shBtn").onclick = async () => {
    if (!EMBED && navigator.share) { try { await navigator.share({title: "Talantul în Negoț — rezultat", text, url}); return; } catch (e) { if (e.name === "AbortError") return; } }
    copy(EMBED ? text : text + " " + url, "Copiat. Lipește textul unde vrei să-l trimiți.");
  };
  $("#imBtn").onclick = async () => {
    const blob = await shareImage(L, vr, vt), file = new File([blob], `talant-test${L.n}-${score}p.png`, {type: "image/png"});
    if (!EMBED && navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file], text: text + " " + url}); return; } catch (e) { if (e.name === "AbortError") return; } }
    const src = URL.createObjectURL(blob);
    const sh = sheet(`<img src="${src}" alt="Rezultat" style="width:100%;max-height:60dvh;object-fit:contain;border-radius:14px;box-shadow:var(--sh-2)">
      <p class="muted" style="font-size:13.5px;margin:12px 0 0;text-align:center">Pe telefon, ține apăsat pe imagine pentru a o salva sau trimite.</p>
      <div class="acts">${EMBED ? "" : `<a class="btn" href="${src}" download="${file.name}">${I.dl}Descarcă</a>`}<button class="btn primary" id="ok">Gata</button></div>`, {center: true});
    $("#ok", sh.el).onclick = () => { sh.close(); URL.revokeObjectURL(src); };
  };
  submitAndRank(L);
}
async function submitAndRank(L) {
  syncProfile();
  const box = $("#rank"), done = LS.get("tin_sent", {});
  const show = r => { if (!box) return;
    const imp = r.improved ? (r.previous != null ? `Ai urcat de la ${r.previous} la ${L.sc.total} de puncte la acest test.` : "Primul tău scor la acest test a intrat în clasament.") : `Cel mai bun scor al tău la acest test rămâne ${r.previous} de puncte.`;
    box.innerHTML = `<a class="rank-box" href="#clasament-${L.cat}"><div class="big">#${r.rank}</div><div class="txt"><b>Locul tău în ${esc(CAT[L.cat].name)}</b><br>${r.total} puncte din ${r.tests} ${r.tests == 1 ? "test" : "teste"}. ${imp}</div><span class="chev">${I.chev}</span></a>`; };
  const msg = (big, html) => { if (box) box.innerHTML = `<div class="rank-box"><div class="big" style="font-size:24px">${big}</div><div class="txt">${html}</div></div>`; };
  if (!L.name) msg("–", "<b>Nu apari în clasament</b><br>Scrie-ți numele data viitoare, înainte de test.");
  else if (L.id && done[L.id]) show(done[L.id]);
  else {
    msg("…", "Se trimite rezultatul în clasament…");
    const o = {name: L.name, cat: L.cat, n: L.n, score: L.sc.total, secs: L.secs, grp: L.grp || ""};
    try { const r = await API.submit(o); if (L.id) { done[L.id] = r; const ks = Object.keys(done); if (ks.length > 30) delete done[ks[0]]; LS.set("tin_sent", done); } show(r); }
    catch (e) {
      if (/invalid|prea multe/i.test(e.message)) msg("!", `Rezultatul nu a putut fi trimis (${esc(e.message)}).`);
      else { const q = LS.get("tin_queue", []); q.push(o); LS.set("tin_queue", q); if (L.id) { done[L.id] = {rank: "–", total: "…", tests: "…", improved: true}; LS.set("tin_sent", done); }
        msg("↻", "<b>Fără conexiune la internet</b><br>Rezultatul se trimite automat în clasament când revine conexiunea."); }
    }
  }
  try {
    const top = await API.testTop(L.cat, L.n), el = $("#ttop"); if (!el) return;
    el.innerHTML = `<div class="card">${top.length ? top.map(r => { const me = L.name && nameKey(L.name) === nameKey(r.name);
      return `<div class="row ${me ? "me" : ""}"><span class="rank r${r.pos}">${r.pos}</span>${avPh(r.name)}<span class="grow"><div class="t">${esc(r.name)}</div><div class="d">timp ${fmt(r.secs)}</div></span><span class="pts">${r.score} p</span></div>`; }).join("")
      : `<div class="empty">Încă nimeni la acest test.</div>`}</div>`;
  } catch (e) { const el = $("#ttop"); if (el) el.innerHTML = `<div class="card empty">Nu se poate încărca acum.</div>`; }
}
function copy(t, msg) {
  const fb = () => { const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} ta.remove();
    if (ok) toast(msg); else { const sh = sheet(`<h3>Copiază</h3><textarea class="field" style="height:120px;padding:12px" readonly>${esc(t)}</textarea><div class="acts"><button class="btn primary" id="ok">Gata</button></div>`, {center: true}); $("#ok", sh.el).onclick = sh.close; $("textarea", sh.el).select(); } };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(() => toast(msg), fb); else fb();
}
function animateNum(el, to) {
  if (!el) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = to; return; }
  const start = performance.now();
  const draw = now => {
    if (!el.isConnected) return;
    const progress = Math.min(1, (now - start) / 850);
    el.textContent = Math.round(to * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

function bindReviewPassages(root) {
  const requests = new Map();
  function loadBook(book) {
    if (!requests.has(book)) {
      requests.set(book, gLoad("bib", book).catch(error => { requests.delete(book); throw error; }));
    }
    return requests.get(book);
  }
  $$(".journey-passage", root).forEach(panel => panel.addEventListener("toggle", async () => {
    if (!panel.open || panel.dataset.loaded) return;
    const sections = window.TIN.passages(panel.dataset.ref);
    if (!sections.length) return;
    panel.dataset.loaded = "true";
    const body = $("[data-passage]", panel);
    try {
      const blocks = await Promise.all(sections.map(async ({book, name, chapter, verses}) => {
        const lines = (await loadBook(book))[chapter - 1];
        const indices = verses || lines.map((_, i) => i + 1);
        const heading = sections.length > 1 ? `<b>${esc(name)} ${chapter}</b>` : "";
        return heading + "<blockquote>" + indices.map(v => {
          if (!lines[v - 1]) throw Error("Trimitere incorectă");
          return `<p><sup>${v}</sup>${esc(lines[v - 1])}</p>`;
        }).join("") + "</blockquote>";
      }));
      body.innerHTML = blocks.join("") + `<cite>${esc(panel.dataset.ref)} · VDC</cite>`;
    } catch (e) {
      delete panel.dataset.loaded;
      body.textContent = "Pasajul nu s-a încărcat. Verifică legătura la internet și redeschide-l.";
    }
  }));
}

function reviewItem(it, a, r) {
  const L = ["a", "b", "c"], st = r.pts === r.max ? "ok" : r.pts > 0 ? "part" : "no";
  let q = esc(it.q.text), ans = "", extra = "";
  if (it.sec === "tf") {
    ans = `${a == null ? `<span class="y">Fără răspuns</span>` : `<span class="${a === it.q.ans ? "c" : "y"}">Răspunsul tău: ${a ? "Adevărat" : "Fals"}</span>`}${a !== it.q.ans ? `<span class="c">Corect: ${it.q.ans ? "Adevărat" : "Fals"}</span>` : ""}`;
    if (!it.q.ans && it.q.fix) extra = `<div class="fix">${esc(it.q.fix)}</div>`;
  } else if (it.sec === "mc") {
    if (it.kind) q = it.kind === "fill" ? "Cuvântul care lipsește" : "Unde este scris versetul?";
    ans = `${a == null ? `<span class="y">Fără răspuns</span>` : `<span class="${a === it.correct ? "c" : "y"}">Răspunsul tău: ${L[a]}) ${esc(it.q.opts[it.order[a]])}</span>`}${a !== it.correct ? `<span class="c">Corect: ${L[it.correct]}) ${esc(it.q.opts[0])}</span>` : ""}`;
    if (it.kind) extra = `<div class="fix">${esc(it.q.full)}</div>`;
  } else if (it.sec === "ms") {
    const f = arr => arr.length ? arr.map(i => `${L[i]}) ${esc(it.q.opts[it.order[i]])}`).join("; ") : "niciun răspuns corect";
    const mine = !a || (!a.none && !a.sel.length) ? null : (a.none ? [] : a.sel.slice().sort());
    ans = `${mine == null ? `<span class="y">Fără răspuns</span>` : `<span class="${r.pts ? "c" : "y"}">Răspunsul tău: ${f(mine)}</span>`}${r.pts ? "" : `<span class="c">Corect: ${f(it.correct)}</span>`}`;
  } else if (it.sec === "mt") {
    ans = it.q.pairs.map((p, i) => { const m = a && a[i] != null ? a[i] : null, ok = m === it.correct[i];
      return `<span class="${ok ? "c" : "y"}">${i + 1}. ${esc(p[0])} → ${m == null ? "—" : it.letters[m]}${ok ? "" : ` <span class="c">(corect: ${it.letters[it.correct[i]]}, ${esc(p[1])})</span>`}</span>`; }).join("");
  } else {
    q = "Ordonează versetul";
    ans = a && a.length ? `<span class="${r.pts ? "c" : "y"}">Ordinea ta: ${esc(a.map(pi => it.parts[it.order[pi]]).join(" "))}</span>` : `<span class="y">Fără răspuns</span>`;
    if (!r.pts) extra = `<div class="fix">${esc(it.q.text)}</div>`;
  }
  const passage = st !== "ok" && !it.kind && it.sec !== "or" && window.TIN.passages(it.q.ref).length;
  return `<div class="rev"><span class="st ${st}" aria-hidden="true">${st === "ok" ? I.check : st === "part" ? I.info : I.book}</span><div>
    <div class="rq">${q}</div><div class="ra">${ans}</div>${extra}
    ${passage ? `<details class="journey-passage" data-ref="${esc(it.q.ref)}"><summary>${I.book}Citește ${esc(it.q.ref)}</summary><div data-passage aria-live="polite">Se încarcă pasajul…</div></details>` : ""}
    <div class="rm">${passage ? "" : `<span class="ref">${I.book}${esc(it.q.ref)}</span>`}<span>${r.pts}/${r.max} puncte</span></div></div></div>`;
}

/* ---------- Rezultat distribuit ---------- */
function pageShared(p) {
  const o = decodePayload(p), c = o && CAT[o.c];
  renderNav(""); topbar({title: "Rezultat distribuit"});
  if (!o || !c || !(o.t >= 1 && o.t <= c.tests)) { content.innerHTML = `<div class="page narrow"><div class="card pad" style="text-align:center"><h2>Linkul nu este valid</h2><p><a class="btn primary" href="#acasa">Mergi la teste</a></p></div></div>`; return; }
  const [m1, m2] = message(o.s), [vr, vt] = pickVerse(o.s, o.c + o.t + o.s);
  content.innerHTML = `<div class="page narrow journey-result">
    <section class="res-hero journey-result-hero">${resultSeal(o.s)}
      <div class="journey-result-summary">
        <h1>${o.n ? esc(o.n) : "Un prieten"} a terminat testul</h1><p class="journey-result-meta">${esc(c.name)} · ${esc(examName(testsFor(c.id)[o.t - 1]))}</p><p>${m1} ${m2}</p>
        <div class="acts"><button class="btn primary lg" id="try">${I.play}Fă și tu testul acesta</button><a class="btn lg" href="#teste">Toate testele</a></div></div>
    </section>
    <div class="card chart" style="margin-top:16px"><h3 style="margin-bottom:8px">Punctaj pe secțiuni</h3>${SECTIONS.map((s, i) => `<div class="bar"><div class="n">${s.roman}. ${s.short}<small>${s.n} itemi × ${s.per} p</small></div><div class="tr"><i style="width:${(o.p[i] || 0) / (s.per * s.n) * 100}%"></i></div><div class="pt">${o.p[i] || 0}/${s.per * s.n}</div></div>`).join("")}</div>
    <div class="card verse-card" style="margin-top:16px"><q>${esc(vt)}</q><cite>${esc(vr)}</cite></div>${foot()}</div>`;
  $("#try").onclick = () => startFlow(o.c, o.t);
}

/* ---------- Imaginea pentru distribuire ---------- */
const imgs = {};
[["mark", "img/logo-mark-white.svg"], ["markLight", "img/logo-mark.svg"], ["full", "img/agape-full.svg"]].forEach(([k, src]) => { const im = new Image(); im.onload = () => { imgs[k] = im; }; im.src = src; });
function shareImage(L, vr, vt) {
  const Wd = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = Wd; cv.height = H; const g = cv.getContext("2d");
  const c = CAT[L.cat], score = L.sc.total;
  const palette = getComputedStyle(document.documentElement);
  const token = key => palette.getPropertyValue(key).trim();
  const F = token("--font"), SF = token("--serif");
  g.fillStyle = token("--bg"); g.fillRect(0, 0, Wd, H);
  g.lineWidth = 2; g.strokeStyle = token("--line-2"); g.strokeRect(45, 45, Wd - 90, H - 90);
  g.textAlign = "center";
  const mark = imgs[document.documentElement.dataset.theme === "dark" ? "mark" : "markLight"];
  if (mark) g.drawImage(mark, Wd / 2 - 40, 90, 80, 80);
  g.fillStyle = token("--gold"); g.font = `600 26px ${F}`; g.fillText("TALANTUL ÎN NEGOȚ 2027 · AGAPE ATENA", Wd / 2, 225);
  g.fillStyle = token("--text-2"); g.font = `500 32px ${F}`; g.fillText(`${c.name} · ${examName(testsFor(c.id)[L.n-1])}`, Wd / 2, 285);
  g.fillStyle = token("--text"); g.font = `400 68px ${SF}`; g.fillText(L.name || "Rezultatul meu", Wd / 2, 370, Wd - 190);
  g.strokeStyle = token("--gold"); g.beginPath(); g.moveTo(45, 600); g.bezierCurveTo(220, 600, 230, 482, 399, 482); g.stroke();
  g.fillStyle = token("--gold-soft"); g.beginPath(); g.arc(Wd / 2, 600, 177, 0, 2 * Math.PI); g.fill(); g.stroke();
  g.beginPath(); g.arc(Wd / 2, 600, 162, 0, 2 * Math.PI); g.stroke();
  g.fillStyle = token("--text"); g.font = `400 148px ${SF}`; g.fillText(String(score), Wd / 2, 630);
  g.fillStyle = token("--text-2"); g.font = `500 28px ${F}`; g.fillText("din 100 de puncte", Wd / 2, 685);
  g.fillStyle = token("--text"); g.font = `400 58px ${SF}`; g.fillText(message(score)[0], Wd / 2, 867, Wd - 190);
  g.fillStyle = token("--paper"); g.fillRect(110, 920, Wd - 220, 260);
  g.fillStyle = token("--text"); g.font = `italic 400 38px ${SF}`;
  const words = vt.replace(/^„|”$/g, "").split(" "), lines = []; let line = "";
  words.forEach(w => { const t = line ? line + " " + w : w; if (g.measureText(t).width > Wd - 320) { lines.push(line); line = w; } else line = t; }); if (line) lines.push(line);
  const shown = lines.slice(0, 4); if (lines.length > 4) shown[3] = shown[3].replace(/\s+\S+$/, "") + "…";
  const y0 = 1050 - (shown.length - 1) * 22; shown.forEach((l, i) => g.fillText(l, Wd / 2, y0 + i * 44));
  g.fillStyle = token("--gold"); g.font = `600 26px ${F}`; g.fillText(`${vr} · VDC`, Wd / 2, y0 + shown.length * 44 + 10);
  g.fillStyle = token("--text-2"); g.font = `500 26px ${F}`; g.fillText(location.host || "talantul-agape-atena.vercel.app", Wd / 2, H - 78);
  return new Promise(res => cv.toBlob(res, "image/png"));
}

/* ---------- Confetti ---------- */
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  $(".journey-celebration")?.remove();
  const anchor = document.createElement("span");
  anchor.className = "journey-celebration";
  anchor.setAttribute("aria-hidden", "true");
  document.body.append(anchor);
  trialBurst(anchor, 13);
  setTimeout(() => anchor.remove(), 780);
}

/* ---------- Memorare · Apocalipsa 1–5 ---------- */
const AP = window.APOC;
const MEMO_COLOR = "var(--avatar-ink)";
const MLV = [null,
  {k: 1, name: "Ușor", d: "3 cuvinte lipsă pe verset · 3 variante", opts: 3},
  {k: 2, name: "Mediu", d: "3–5 cuvinte lipsă · 4 variante, sinonime", opts: 4},
  {k: 3, name: "Greu", d: "3–5 cuvinte lipsă · 5 variante, forme foarte apropiate", opts: 5}];
const MCH = ["", "Hristos între sfeșnice", "Scrisorile către Efes, Smirna, Pergam, Tiatira", "Scrisorile către Sardes, Filadelfia, Laodiceea", "Scaunul de domnie din cer", "Cartea cu șapte peceți și Mielul"];
const MSTOP = new Set("care cele celor cel cei ce pentru prin din despre este sunt era erau sau iar dar nici mai lui lor sale său săi sa ale al ai am are au vor voi veți fie fost când cum unde acolo iată tot toate toți asupra până după peste între înaintea către spre fără decât acesta aceasta acestea aceste acela aceea acele acei acestei cine nimic nimeni orice fiecare unui unei unor unul una niște noi ei ele mine tine noastre voastre nostru vostru tău ta tale mei mea mele meu ea el le li ne vă îi îl dacă ca să și în la de pe cu o un nu mă te se că căci fiindcă eu tu iar amin mii".split(" "));
const MW = /([A-Za-zĂÂÎȘȚăâîșț]+(?:-[A-Za-zĂÂÎȘȚăâîșț]+)*)/;
const capLike = (w, ref) => ref[0] === ref[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w;
const isCap = w => w[0] !== w[0].toLowerCase();
const mapi = (ch, lvl) => `${ch}:${lvl}`;
const mhist = () => LS.get("tin_mhist", {});
const MPROP = new Set("isus hristos ioan dumnezeu dumnezeul dumnezeului asia patmos efes smirna pergam tiatira sardes filadelfia laodiceea antipa balaam balac israel izabela david ierusalim iuda satana satanei alfa omega".split(" "));

function memoVerse(ch, vi, lvl, R) {
  const text = AP.text[ch - 1][vi], toks = text.split(MW);
  const pool = []; // cuvinte din capitol, pentru variante
  AP.text[ch - 1].forEach((v, j) => { if (j !== vi) v.split(MW).forEach((t, k) => { if (k % 2 && !t.includes("-") && t.length >= 4 && !MSTOP.has(t.toLowerCase())) pool.push(t); }); });
  const cand = [];
  toks.forEach((t, k) => { if (k % 2 && !t.includes("-") && t.length >= 3 && !MSTOP.has(t.toLowerCase())) cand.push(k); });
  if (cand.length < 3) toks.forEach((t, k) => { if (k % 2 && !t.includes("-") && t.length >= 3 && !cand.includes(k)) cand.push(k); }), cand.sort((x, y) => x - y);
  const wc = toks.filter((t, k) => k % 2).length;
  let n = lvl === 1 ? 3 : wc <= 12 ? 3 : wc <= 24 ? 4 : 5;
  n = Math.min(n, cand.length);
  const known = k => { const w = toks[k].toLowerCase(); return (AP.syn[w] ? 2 : 0) + (AP.morph[w] ? 1 : 0); };
  // împărțim versetul în n zone și alegem câte un cuvânt din fiecare, preferând cuvintele cu sinonime
  const picks = [];
  for (let z = 0; z < n; z++) {
    const lo = Math.floor(z * cand.length / n), hi = Math.floor((z + 1) * cand.length / n);
    const zone = cand.slice(lo, hi).map(k => ({k, s: known(k) * (lvl === 1 ? .3 : 1) + R() * 2}));
    zone.sort((a, b) => b.s - a.s); if (zone.length) picks.push(zone[0].k);
  }
  const blanks = picks.sort((a, b) => a - b).map(k => {
    const ans = toks[k], lw = ans.toLowerCase(), seen = new Set([lw]), out = [];
    const proper = MPROP.has(lw), pl = pool.filter(w => proper ? MPROP.has(w.toLowerCase()) : !isCap(w));
    const add = w => { if (!w || w.includes(" ")) return; if (isCap(w) && !isCap(ans)) return; if (proper && !isCap(w)) return; const x = capLike(w, ans), l = x.toLowerCase(); if (seen.has(l)) return; seen.add(l); out.push(x); };
    const syn = shuffle(AP.syn[lw] || [], R), mor = shuffle(AP.morph[lw] || [], R);
    const near = shuffle(pl.filter(w => Math.abs(w.length - ans.length) <= 3 && w.slice(-2).toLowerCase() === lw.slice(-2)), R);
    const any = shuffle(pl.filter(w => Math.abs(w.length - ans.length) <= 4), R);
    const need = MLV[lvl].opts - 1;
    const order = lvl === 1 ? [syn.slice(0, 1), near, any, syn] : lvl === 2 ? [syn.slice(0, 2), mor.slice(0, 1), near, syn, any] : [mor.slice(0, 2), syn.slice(0, 2), mor, syn, near, any];
    for (const g of order) for (const w of g) { if (out.length >= need) break; add(w); }
    return {k, ans, opts: shuffle([ans, ...out], R)};
  });
  return {ch, v: vi + 1, toks, blanks};
}
function makeMemo(ch, lvl, seed) {
  const R = rngFor(`memo${ch}-${lvl}-${seed}`);
  return AP.text[ch - 1].map((_, i) => memoVerse(ch, i, lvl, R));
}
const memoTotal = items => items.reduce((a, it) => a + it.blanks.length, 0);
function memoScore(items, ans) {
  let ok = 0; const tot = memoTotal(items);
  items.forEach((it, i) => it.blanks.forEach((b, j) => { if ((ans[i] || [])[j] === b.ans) ok++; }));
  return {ok, tot, score: Math.round(ok / tot * 100)};
}

const MAPI = {
  submit: o => API.rpc("submit_memo", {p_name: o.name, p_ch: o.ch, p_lvl: o.lvl, p_score: o.score, p_secs: o.secs, p_grp: o.grp || null}),
  board: ch => API.rpc("get_memo_board", {p_ch: ch || null, p_limit: 100})
};
const M = {items: null, ans: [], idx: 0, slot: 0, ch: 1, lvl: 1, seed: 0, start: 0, last: null, drawn: -1};

function pageMemo() {
  renderNav("memo"); topbar({title: "Memorare", sub: "Apocalipsa 1–5"});
  const h = mhist(), cur = LS.get("tin_mcur", null);
  const done = Object.keys(h).length, sum = Object.values(h).reduce((a, x) => a + x.best, 0);
  content.innerHTML = `<div class="page study-page fade">
    <section class="study-heading memo-hero" aria-labelledby="memo-title"><div>
      <h1 id="memo-title">Memorarea Scripturii</h1>
      <p class="lead">Exersează din Apocalipsa 1–5, verset cu verset. Alege o metodă de învățare sau completează cuvintele lipsă într-un exercițiu cu puncte.</p>
      <div class="journey-actions">${cur ? `<a class="btn primary lg" href="#m-${cur.ch}-${cur.lvl}">${I.play}Continuă capitolul ${cur.ch} · ${MLV[cur.lvl].name}</a>` : `<button class="btn primary lg" id="mGo">${I.play}Începe cu capitolul 1</button>`}<a class="journey-hero-link" href="#m-clasament">Clasament memorare</a></div></div><span class="study-emblem" aria-hidden="true">${glyph("scroll")}</span></section>
    <dl class="study-ledger"><div><dt>Niveluri parcurse</dt><dd>${done}<small> / 15</small></dd></div>
      <div><dt>Punctele tale</dt><dd>${sum}<small> / 1.500</small></dd></div><div><dt>Versete</dt><dd>96</dd></div></dl>
    ${(() => { const due = dueList().length, mc = LS.get("tin_mch", 1);
      return `<div class="sec-h"><div><h2>Învață versetele</h2><p>Alege un capitol și o metodă. Progresul rămâne salvat pe acest dispozitiv.</p></div></div>
      <div class="chips" id="mchips">${[1, 2, 3, 4, 5].map(c => `<button class="${c === mc ? "on" : ""}" data-c="${c}">Apocalipsa ${c}</button>`).join("")}</div>
      <div class="grid g2 study-methods"><div class="card mrep"><div class="mrep-h"><div><h3>Progres în Apocalipsa ${mc}</h3></div>
          <button class="btn primary" id="repGo">${I.redo}Repetarea zilei${due ? ` · ${due}` : ""}</button></div>
          <p class="muted" style="font-size:14px;margin:6px 0 14px">${due ? `Ai ${due} ${due === 1 ? "verset" : "versete"} de repetat azi. Versetele știute revin la 1, 2, 4, 7 și 15 zile, ca să rămână în minte.` : "Fiecare verset exersat primește o culoare. Cele știute revin mai rar, cele greșite mai des. Apasă pe un număr ca să citești versetul."}</p>
          ${memoMastery(mc)}</div>
        <div class="study-method-list">${Object.entries(MMODES).map(([k, x]) => `<button class="mmode" data-m="${k}"><span class="mm-ic" aria-hidden="true">${x.ic}</span><span class="grow"><b>${x.name}</b><span>${x.d}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>
      </div>`; })()}
    <div class="sec-h"><div><h2>Completează versetele · clasament</h2><p>Proba cu puncte: fiecare capitol are trei niveluri, iar în clasament se adună cel mai bun scor la fiecare.</p></div></div>
    <div class="grid g2 study-chapters">${[1, 2, 3, 4, 5].map(ch => `<div class="card mch">
      <div class="mch-h"><span class="ic-tile" style="background:linear-gradient(145deg,${MEMO_COLOR},${shade(MEMO_COLOR)})">${ch}</span><div><h3>Apocalipsa ${ch}</h3><div class="muted" style="font-size:14px">${esc(MCH[ch])} · ${AP.text[ch - 1].length} versete</div></div></div>
      <div class="mlv">${[1, 2, 3].map(l => { const x = h[mapi(ch, l)]; return `<button class="mlvb" data-ch="${ch}" data-l="${l}">${diffHtml(l)}<b>${x ? x.best + " p" : "–"}</b><small>${x ? `${x.tries} ${x.tries == 1 ? "încercare" : "încercări"}` : "neîncercat"}</small></button>`; }).join("")}</div></div>`).join("")}</div>
    <div class="card verse-card" style="margin-top:24px"><q>„Ferice de cine citește și de cei ce ascultă cuvintele acestei prorocii și păzesc lucrurile scrise în ea! Căci vremea este aproape!”</q><cite>Apocalipsa 1:3</cite></div>
    ${foot()}</div>`;
  $$(".mlvb").forEach(b => b.onclick = () => memoStart(+b.dataset.ch, +b.dataset.l));
  $("#mGo") && ($("#mGo").onclick = () => memoStart(1, 1));
  $$("#mchips button").forEach(b => b.onclick = () => { LS.set("tin_mch", +b.dataset.c); const y = scrollY; pageMemo(); window.scrollTo({top: y}); });
  $$(".mmode").forEach(b => b.onclick = () => memoMethodStart(b.dataset.m, LS.get("tin_mch", 1)));
  $("#repGo").onclick = () => memoMethodStart("ini", 0);
  $$(".mgrid .mv").forEach(b => b.onclick = () => { const c = LS.get("tin_mch", 1), v = +b.dataset.v, m = mastOf(c, v);
    const sh = sheet(`<div class="ref">${I.book}Apocalipsa ${c}:${v}</div><p class="serif" style="font-size:20px;line-height:1.6;margin:12px 0 0">${esc(AP.text[c - 1][v - 1])}</p>
      <p class="muted" style="font-size:13.5px;margin:12px 0 0">${m.seen ? `Exersat de ${m.seen} ${m.seen == 1 ? "dată" : "ori"} · nivel ${m.l} din 5` : "Încă neexersat"}</p><div class="acts"><button class="btn primary" id="ok">Închide</button></div>`, {center: true});
    $("#ok", sh.el).onclick = sh.close; });
}

function memoStart(ch, lvl) {
  const cur = LS.get("tin_mcur", null), resume = cur && cur.ch === ch && cur.lvl === lvl;
  const sh = sheet(`
    <div style="display:flex;gap:14px;align-items:center"><span class="ic-tile" style="background:linear-gradient(145deg,${MEMO_COLOR},${shade(MEMO_COLOR)})">${ch}</span><div><h3>Apocalipsa ${ch} · ${MLV[lvl].name}</h3><div class="muted" style="font-size:14px">${AP.text[ch - 1].length} versete · ${MLV[lvl].d}</div></div></div>
    <label class="lbl" for="nm">Numele și prenumele</label>
    <input class="field" id="nm" maxlength="40" autocomplete="name" placeholder="ex. Maria Popescu" value="${esc(S.name)}">
    <div class="note" style="margin:8px 0 0">Apare în clasamentul de memorare. Lasă gol dacă nu vrei să apari. Răspunsurile se văd la final.</div>
    ${grpField()}
    <div class="acts">${resume ? `<button class="btn" id="rs">Continuă</button><button class="btn primary" id="go">Începe din nou</button>` : `<button class="btn" id="cn">Anulează</button><button class="btn primary" id="go">Începe</button>`}</div>`);
  const sc = sh.el;
  $("#cn", sc) && ($("#cn", sc).onclick = sh.close);
  const begin = res => {
    const nm = normName($("#nm", sc).value); if (nm && nm.length < 2) { toast("Numele trebuie să aibă cel puțin 2 litere"); return; }
    S.name = nm; LS.set("tin_name", nm); readGrp(sc); sh.close();
    if (!res) LS.set("tin_mcur", {ch, lvl, seed: Date.now() % 1e9, ans: [], idx: 0, start: Date.now()});
    go(`#m-${ch}-${lvl}`);
  };
  $("#go", sc).onclick = () => begin(false);
  $("#rs", sc) && ($("#rs", sc).onclick = () => begin(true));
  $("#nm", sc).addEventListener("keydown", e => { if (e.key === "Enter") begin(false); });
}
function mPersist() { LS.set("tin_mcur", {ch: M.ch, lvl: M.lvl, seed: M.seed, ans: M.ans, idx: M.idx, start: M.start}); }
function pageMemoTest(ch, lvl) {
  if (ch < 1 || ch > 5 || lvl < 1 || lvl > 3) return go("#memorare", true);
  let cur = LS.get("tin_mcur", null);
  if (!cur || cur.ch !== ch || cur.lvl !== lvl) { cur = {ch, lvl, seed: Date.now() % 1e9, ans: [], idx: 0, start: Date.now()}; LS.set("tin_mcur", cur); }
  Object.assign(M, {ch, lvl, seed: cur.seed, ans: cur.ans || [], idx: Math.min(cur.idx || 0, AP.text[ch - 1].length - 1), start: cur.start || Date.now(), drawn: -1});
  M.items = makeMemo(ch, lvl, M.seed);
  M.slot = firstEmpty();
  document.body.classList.add("testing");
  renderNav("memo");
  topbar({back: () => { const sh = sheet(`<h3>Ieși din exercițiu?</h3><p class="muted" style="margin:6px 0 0;font-size:15px">Răspunsurile rămân salvate pe acest dispozitiv; poți continua mai târziu.</p><div class="acts"><button class="btn" id="st">Rămân</button><button class="btn primary" id="lv">Ieși</button></div>`, {center: true});
      $("#st", sh.el).onclick = sh.close; $("#lv", sh.el).onclick = () => { sh.close(); go("#memorare"); }; },
    title: `Apocalipsa ${ch}`, sub: `Memorare · ${MLV[lvl].name}`});
  content.innerHTML = `<div class="tw" id="tw"></div>`;
  clearInterval(S.timer);
  S.timer = setInterval(() => { const el = $("#tmr"); if (!el) return clearInterval(S.timer); el.innerHTML = I.clock + fmt(Math.min(5999, Math.floor((Date.now() - M.start) / 1000))); }, 1000);
  drawMemo();
}
function firstEmpty() { const it = M.items[M.idx], a = M.ans[M.idx] || []; const j = it.blanks.findIndex((_, i) => !a[i]); return j < 0 ? 0 : j; }
function drawMemo() {
  const items = M.items, it = items[M.idx], a = M.ans[M.idx] || [], b = it.blanks[M.slot];
  const filled = items.reduce((s, x, i) => s + x.blanks.filter((_, j) => (M.ans[i] || [])[j]).length, 0), tot = memoTotal(items);
  const bi = new Map(it.blanks.map((x, j) => [x.k, j]));
  const verse = it.toks.map((t, k) => bi.has(k) ? (j => `<button class="slot ${j === M.slot ? "cur" : ""} ${a[j] ? "fil" : ""}" data-j="${j}"><span class="sn">${j + 1}</span>${a[j] ? esc(a[j]) : "&nbsp;".repeat(9)}</button>`)(bi.get(k)) : esc(t)).join("");
  const isLast = M.idx === items.length - 1;
  const L = "ABCDE";
  $("#tw").innerHTML = `
    <div class="tbar"><div class="segs"><div class="cur"><i style="width:${filled / tot * 100}%"></i></div></div><span class="cnt">${filled}/${tot}</span><span class="timer" id="tmr">${I.clock}${fmt(Math.floor((Date.now() - M.start) / 1000))}</span></div>
    <div class="secl"><span class="tag burg">${I.quote}Completează versetul</span><span class="tag">${MLV[M.lvl].name}</span><span class="no">Versetul ${M.idx + 1} din ${items.length}</span></div>
    <div class="card qcard ${M.drawn === M.idx ? "" : "fade"}" id="qc">
      <div class="ref" style="margin-bottom:14px">${I.book}Apocalipsa ${it.ch}:${it.v}</div>
      <div class="mverse">${verse}</div>
      <div class="eyebrow" style="margin:28px 0 0">Cuvântul ${M.slot + 1} din ${it.blanks.length}</div>
      <div class="answers mopts">${b.opts.map((o, i) => `<button class="ans ${a[M.slot] === o ? "on" : ""}" data-o="${esc(o)}"><span class="k">${L[i]}</span><span class="lab">${esc(o)}</span></button>`).join("")}</div>
    </div>
    <div class="navbtns"><button class="btn lg" id="prev" ${M.idx === 0 ? "disabled" : ""}>${I.back}Înapoi</button><span class="sp"></span>${isLast ? `<button class="btn lg primary" id="fin">Termină</button>` : `<button class="btn lg primary" id="next">Următorul verset${I.next}</button>`}</div>
    <div class="dots">${items.map((x, i) => { const aa = M.ans[i] || [], n = x.blanks.filter((_, j) => aa[j]).length; return `<button class="${n === x.blanks.length ? "a" : ""} ${i === M.idx ? "cur" : ""}" data-i="${i}" aria-label="Versetul ${i + 1}">${i + 1}</button>`; }).join("")}</div>
    ${isLast ? "" : `<div style="text-align:center;margin-top:18px"><button class="btn ghost" id="fin2">Termină acum</button></div>`}`;
  M.drawn = M.idx;
  const qc = $("#qc");
  $$(".slot", qc).forEach(s => s.onclick = () => { M.slot = +s.dataset.j; drawMemo(); });
  $$(".mopts .ans", qc).forEach(btn => btn.onclick = () => {
    const arr = (M.ans[M.idx] || []).slice(); arr[M.slot] = btn.dataset.o; M.ans[M.idx] = arr;
    const nx = it.blanks.findIndex((_, j) => j > M.slot && !arr[j]), nx2 = it.blanks.findIndex((_, j) => !arr[j]);
    if (nx >= 0) M.slot = nx; else if (nx2 >= 0) M.slot = nx2;
    mPersist(); drawMemo();
  });
  const mv = d => { const n = M.idx + d; if (n < 0 || n >= items.length) return; M.idx = n; M.slot = firstEmpty(); mPersist(); drawMemo(); window.scrollTo({top: 0}); };
  $("#prev").onclick = () => mv(-1);
  $("#next") && ($("#next").onclick = () => mv(1));
  $$(".dots button").forEach(x => x.onclick = () => { M.idx = +x.dataset.i; M.slot = firstEmpty(); mPersist(); drawMemo(); });
  const ask = () => { const miss = tot - filled;
    const sh = sheet(`<h3>Termini exercițiul?</h3><p class="muted" style="margin:6px 0 0;font-size:15px">${miss ? `Mai ai ${miss} ${miss === 1 ? "cuvânt necompletat" : "cuvinte necompletate"}. Se notează cu 0.` : "Ai completat toate cuvintele."}</p>
      <div class="acts"><button class="btn" id="no">Mai verific</button><button class="btn primary" id="yes">Vezi rezultatul</button></div>`, {center: true});
    $("#no", sh.el).onclick = sh.close; $("#yes", sh.el).onclick = () => { sh.close(); memoFinish(); }; };
  $("#fin") && ($("#fin").onclick = ask); $("#fin2") && ($("#fin2").onclick = ask);
}
document.addEventListener("keydown", e => {
  if (!/^#m-\d/.test(CUR) || !M.items || $(".scrim") || e.target.tagName === "INPUT") return;
  const k = e.key.toLowerCase(), i = "12345".indexOf(k) >= 0 ? "12345".indexOf(k) : "abcde".indexOf(k);
  if (k === "arrowright") $("#next") && $("#next").click(); else if (k === "arrowleft") $("#prev").click();
  else if (i >= 0) { const b = $$("#qc .mopts .ans")[i]; b && b.click(); }
});
function memoFinish() {
  clearInterval(S.timer);
  const sc = memoScore(M.items, M.ans), secs = Math.min(7200, Math.round((Date.now() - M.start) / 1000));
  M.last = {ch: M.ch, lvl: M.lvl, seed: M.seed, ans: M.ans.slice(), sc, secs, name: S.name, id: Date.now()};
  M.last.reward = sc.ok;
  talents.credit("memo_" + M.ch + "_" + M.lvl + "_" + M.seed + "_" + M.start, sc.ok);
  LS.set("tin_mlast", M.last);
  const h = mhist(), key = mapi(M.ch, M.lvl), o = h[key] || {best: 0, tries: 0}; o.best = Math.max(o.best, sc.score); o.tries++; o.last = sc.score; h[key] = o; LS.set("tin_mhist", h); markDay();
  M.items.forEach((it, i) => mastSet(it.ch, it.v, it.blanks.every((b, j) => (M.ans[i] || [])[j] === b.ans)));
  LS.del("tin_mcur"); go("#m-rezultat");
}
function pageMemoResult() {
  const L = M.last || LS.get("tin_mlast", null); if (!L) return go("#memorare", true);
  document.body.classList.remove("testing");
  const items = makeMemo(L.ch, L.lvl, L.seed), score = L.sc.score;
  renderNav("memo"); topbar({back: "#memorare", title: `Rezultat · Apocalipsa ${L.ch}`, sub: `Memorare · ${MLV[L.lvl].name}`});
  const [m1, m2] = message(score), [vr, vt] = pickVerse(score, "m" + L.ch + L.lvl + score);
  const R = 76, CC = 2 * Math.PI * R;
  const bad = items.map((it, i) => ({it, i})).filter(x => x.it.blanks.some((b, j) => (L.ans[x.i] || [])[j] !== b.ans));
  let filt = "wrong";
  content.innerHTML = `<div class="page fade">
    <section class="res-hero">${ART}
      <div class="ring" style="position:relative"><svg viewBox="0 0 176 176"><circle cx="88" cy="88" r="${R}" fill="none" stroke="var(--on-art)" stroke-opacity=".2" stroke-width="12"/>
        <circle id="arc" cx="88" cy="88" r="${R}" fill="none" stroke="url(#rg)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${CC}" stroke-dashoffset="${CC}" style="transition:stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)"/>
        <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--on-art)"/><stop offset="1" stop-color="var(--gold-bright)"/></linearGradient></defs></svg>
        <div class="v"><div><b id="sn">0</b><span>din 100 de puncte</span></div></div></div>
      <div style="position:relative"><div class="eyebrow" style="color:var(--gold-bright)">Memorare · Apocalipsa ${L.ch} · ${MLV[L.lvl].name}</div>
        <h1 style="margin-top:8px">${m1}</h1><p>${m2}</p>
        <div class="facts"><div><b>${L.sc.ok} / ${L.sc.tot}</b>cuvinte corecte</div><div><b>${bad.length ? items.length - bad.length : items.length} / ${items.length}</b>versete perfecte</div><div><b>${fmt(L.secs)}</b>timp</div></div>
        <div class="acts"><button class="btn white lg" id="rdBtn">${I.redo}Încearcă din nou</button>${L.lvl < 3 ? `<button class="btn light lg" id="upBtn">Nivelul ${MLV[L.lvl + 1].name}${I.next}</button>` : L.ch < 5 ? `<button class="btn light lg" id="upBtn">Apocalipsa ${L.ch + 1}${I.next}</button>` : ""}</div></div>
    </section>
    ${village.result(L.reward, false)}
    <div class="grid g2" style="margin-top:16px;align-items:start">
      <div class="card" id="rank"></div>
      <div class="card pad"><h3>Distribuie</h3><p class="muted" style="font-size:14px;margin:4px 0 16px">Provoacă-ți prietenii să memoreze și ei Apocalipsa.</p>
        <div class="share"><button class="btn" id="shBtn">${I.share}Trimite</button><button class="btn" id="waBtn">${I.msg}WhatsApp</button><button class="btn" id="cpBtn">${I.link}Link</button></div></div>
    </div>
    <div class="card verse-card" style="margin-top:16px"><q>${esc(vt)}</q><cite>${esc(vr)}</cite></div>
    <div class="sec-h"><div><h2>Revizuiește versetele</h2><p>Cuvintele corecte sunt marcate cu verde, alegerile greșite cu roșu.</p></div><div class="seg" id="rf"><button data-f="wrong" class="on">Cu greșeli (${bad.length})</button><button data-f="all">Toate</button></div></div>
    <div class="card" id="rev"></div>
    ${foot()}</div>`;
  setTimeout(() => { $("#arc").style.strokeDashoffset = CC * (1 - score / 100); }, 80);
  animateNum($("#sn"), score); if (score >= 90) confetti();
  const drawRev = () => {
    const list = filt === "wrong" ? bad : items.map((it, i) => ({it, i}));
    $("#rev").innerHTML = list.length ? list.map(({it, i}) => { const aa = L.ans[i] || [], bi = new Map(it.blanks.map((x, j) => [x.k, j]));
      const html = it.toks.map((t, k) => { if (!bi.has(k)) return esc(t); const j = bi.get(k), ok = aa[j] === t;
        return ok ? `<mark class="mk ok">${esc(t)}</mark>` : `${aa[j] ? `<s class="mk no">${esc(aa[j])}</s> ` : `<s class="mk no">—</s> `}<mark class="mk ok">${esc(t)}</mark>`; }).join("");
      return `<div class="rv"><div class="ref">${I.book}Apocalipsa ${it.ch}:${it.v}</div><div class="serif mrev">${html}</div></div>`; }).join("")
      : `<div class="empty">Nicio greșeală. Ai completat totul corect!</div>`; };
  drawRev();
  $$("#rf button").forEach(b => b.onclick = () => { filt = b.dataset.f; $$("#rf button").forEach(x => x.classList.toggle("on", x === b)); drawRev(); });
  $("#rdBtn").onclick = () => memoStart(L.ch, L.lvl);
  $("#upBtn") && ($("#upBtn").onclick = () => L.lvl < 3 ? memoStart(L.ch, L.lvl + 1) : memoStart(L.ch + 1, 1));
  const url = `${location.origin}/#memorare`;
  const text = `${L.name ? L.name + " a" : "Am"} obținut ${score}/100 la memorarea Apocalipsei ${L.ch} (nivel ${MLV[L.lvl].name}) — Talantul în Negoț 2027, ${C.church}. Încearcă și tu:`;
  $("#cpBtn").onclick = () => copy(EMBED ? text : url, EMBED ? "Text copiat" : "Link copiat");
  $("#waBtn").onclick = () => { const u = "https://wa.me/?text=" + encodeURIComponent(text + (EMBED ? "" : " " + url)); const w = window.open(u, "_blank"); if (!w) location.href = u; };
  $("#shBtn").onclick = async () => {
    if (!EMBED && navigator.share) { try { await navigator.share({title: "Memorare Apocalipsa", text, url}); return; } catch (e) { if (e.name === "AbortError") return; } }
    copy(EMBED ? text : text + " " + url, "Copiat. Lipește textul unde vrei să-l trimiți.");
  };
  memoSubmit(L);
}
async function memoSubmit(L) {
  syncProfile();
  const box = $("#rank"), sent = LS.get("tin_msent", {});
  const show = r => { box.innerHTML = `<a class="rank-box" href="#m-clasament"><div class="big">#${r.rank}</div><div class="txt"><b>Locul tău la memorare</b><br>${r.total} puncte din ${r.done} ${r.done == 1 ? "exercițiu" : "exerciții"}. ${r.improved ? (r.previous != null ? `Ai urcat de la ${r.previous} la ${L.sc.score} de puncte aici.` : "Primul tău scor aici a intrat în clasament.") : `Cel mai bun scor al tău aici rămâne ${r.previous} de puncte.`}</div><span class="chev">${I.chev}</span></a>`; };
  const msg = (big, html) => { box.innerHTML = `<div class="rank-box"><div class="big" style="font-size:24px">${big}</div><div class="txt">${html}</div></div>`; };
  if (!L.name) return msg("–", "<b>Nu apari în clasament</b><br>Scrie-ți numele data viitoare, înainte de exercițiu.");
  if (sent[L.id]) return show(sent[L.id]);
  msg("…", "Se trimite rezultatul în clasament…");
  try { const r = await MAPI.submit({name: L.name, ch: L.ch, lvl: L.lvl, score: L.sc.score, secs: L.secs, grp: myGrp()}); sent[L.id] = r; const ks = Object.keys(sent); if (ks.length > 30) delete sent[ks[0]]; LS.set("tin_msent", sent); show(r); }
  catch (e) { msg("!", /invalid|prea multe/i.test(e.message) ? `Rezultatul nu a putut fi trimis (${esc(e.message)}).` : "<b>Fără conexiune</b><br>Rezultatul nu a putut fi trimis acum. Încearcă din nou când ai internet."); }
}
function pageMemoBoard(ch) {
  renderNav("memo"); topbar({back: "#memorare", title: "Clasament memorare", sub: ch ? `Apocalipsa ${ch}` : "Apocalipsa 1–5"});
  content.innerHTML = `<div class="page fade">
    <div class="hello"><div><div class="eyebrow">Clasament separat · Memorare</div><h1 style="margin-top:6px">${ch ? `Apocalipsa ${ch}` : "Apocalipsa 1–5"}</h1><p class="lead">Pentru fiecare capitol și nivel se păstrează cel mai bun scor. Locul se stabilește după suma lor (maximum ${ch ? 300 : 1500} de puncte).</p></div></div>
    <div class="chips" id="bchips"><button class="${!ch ? "on" : ""}" data-c="">Toate capitolele</button>${[1, 2, 3, 4, 5].map(c => `<button class="${ch === c ? "on" : ""}" data-c="${c}">Capitolul ${c}</button>`).join("")}</div>
    <div id="bbody" style="margin-top:20px"><div class="card"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div>${foot()}</div>`;
  $$("#bchips button").forEach(b => b.onclick = () => go(b.dataset.c ? `#m-clasament-${b.dataset.c}` : "#m-clasament", true));
  const el = $("#bbody");
  MAPI.board(ch).then(rows => {
    if (!rows.length) { el.innerHTML = `<div class="card empty">Nimeni în clasament deocamdată. Fii primul!</div>`; return; }
    const ex = r => `${r.done} ${r.done == 1 ? "exercițiu" : "exerciții"}`;
    const pod = [rows[1], rows[0], rows[2]].map(r => r ? `<div class="card pod p${r.pos}"><div class="pl">${r.pos}</div>${avPh(r.name)}<div class="n">${esc(r.name)}</div><div class="s">${r.total} p</div><div class="x">${ex(r)}</div></div>` : `<div></div>`).join("");
    el.innerHTML = `<div class="podium">${pod}</div>${rows.length > 3 ? `<div class="card">${rows.slice(3).map(r => { const me = S.name && nameKey(S.name) === nameKey(r.name);
      return `<div class="row ${me ? "me" : ""}"><span class="rank">${r.pos}</span>${avPh(r.name)}<span class="grow"><div class="t">${esc(r.name)}</div><div class="d">${ex(r)} · media ${Number(r.avg_score).toLocaleString("ro-RO")}</div></span><span class="pts">${r.total} p</span></div>`; }).join("")}</div>` : ""}`;
  }).catch(() => { el.innerHTML = errBox; });
}

/* ---------- Memorare: metode de învățare ---------- */
// Stăpânirea fiecărui verset (repetare la intervale): nivel 0–5, data următoarei repetări
const MAST_GAP = [0, 1, 2, 4, 7, 15];
const mastAll = () => LS.get("tin_mast", {});
const mastOf = (ch, v) => mastAll()[`${ch}:${v}`] || {l: 0, due: 0, seen: 0};
function mastSet(ch, v, ok) {
  const all = mastAll(), k = `${ch}:${v}`, o = all[k] || {l: 0, due: 0, seen: 0};
  o.l = ok ? Math.min(5, o.l + 1) : Math.max(0, o.l - 2); o.seen++;
  o.due = Date.now() + MAST_GAP[o.l] * 864e5 - 36e5; all[k] = o; LS.set("tin_mast", all);
}
const dueList = () => { const now = Date.now(), out = [];
  AP.text.forEach((c, i) => c.forEach((_, j) => { const m = mastOf(i + 1, j + 1); if (m.seen && m.due <= now) out.push({ch: i + 1, v: j + 1, l: m.l}); }));
  return out.sort((a, b) => a.l - b.l); };
const unseen = ch => AP.text[ch - 1].map((_, j) => j + 1).filter(v => !mastOf(ch, v).seen);

const MMODES = {
  voce: {name: "Recită cu glas", ic: I.mic, d: "Recită tot capitolul la microfon, în ritmul tău. Cuvintele se fac verzi pe măsură ce le spui, iar ce sari sau spui greșit se vede pe loc, ca la un ascultător."},
  ini: {name: "Inițialele", ic: "Aa", d: "Vezi doar prima literă a fiecărui cuvânt. Spune versetul, apoi descoperă cuvânt cu cuvânt și verifică-te."},
  puz: {name: "Puzzle de fragmente", ic: I.grid, d: "Versetul e tăiat în bucăți amestecate. Pune-le în ordine, ca să prinzi curgerea textului."},
  lant: {name: "Lanțul versetelor", ic: I.link, d: "Ce verset urmează? Ce verset a fost înainte? Ca să le poți spune pe toate, unul după altul, fără pauză."},
  dict: {name: "Scrie din memorie", ic: I.edit, d: "Scrii versetul din memorie și primești corectura cuvânt cu cuvânt: ce ai scris bine, ce lipsește și ce e în plus."}
};
const fold = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[şș]/g, "s").replace(/[ţț]/g, "t");
const wordsOf = s => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
function diffWords(target, input) {
  const A = wordsOf(target), B = wordsOf(input), n = A.length, m = B.length;
  const T = Array.from({length: n + 1}, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const okA = new Array(n).fill(false), extra = []; let i = 0, j = 0;
  while (i < n && j < m) { if (A[i] === B[j]) { okA[i] = true; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else extra.push(B[j++]); }
  while (j < m) extra.push(B[j++]);
  return {okA, extra, ok: okA.filter(Boolean).length, tot: n, exact: okA.every(Boolean) && !extra.length};
}
// marchează în textul original cuvintele găsite / lipsă
function markVerse(text, okA) {
  let w = 0;
  return text.split(/([A-Za-zĂÂÎȘȚăâîșțŞŢşţ0-9]+)/).map((t, k) => k % 2 ? `<span class="${okA[w++] ? "w-ok" : "w-miss"}">${esc(t)}</span>` : esc(t)).join("");
}
const initials = text => text.split(/([A-Za-zĂÂÎȘȚăâîșț]+)/).map((t, k) => k % 2 ? t[0] : t).join("");

const M2 = {mode: "", ch: 0, list: [], idx: 0, st: {}, res: []};
function memoMethodStart(mode, ch) {
  if (mode === "voce") { if (!ch) ch = LS.get("tin_mch", 1); cvInit(ch, 1); }
  let list;
  if (ch === 0) { list = dueList().slice(0, 12); if (!list.length) { const c = LS.get("tin_mch", 1), u = unseen(c); list = (u.length ? u : AP.text[c - 1].map((_, j) => j + 1)).slice(0, 8).map(v => ({ch: c, v})); } }
  else list = AP.text[ch - 1].map((_, j) => ({ch, v: j + 1}));
  if (mode === "lant") { // 10 întrebări: ce urmează / ce a fost înainte
    const R = rngFor("lant" + Date.now()), chs = ch ? [ch] : [...new Set(list.map(x => x.ch))], qs = [];
    for (let q = 0; q < 10; q++) { const c = chs[q % chs.length], V = AP.text[c - 1], v = 1 + Math.floor(R() * (V.length - 1)), fwd = R() < .6;
      const cut = (s, end) => { const w = s.split(" "); return w.length <= 8 ? s : end ? "… " + w.slice(-7).join(" ") : w.slice(0, 7).join(" ") + " …"; };
      const right = fwd ? v + 1 : v, others = shuffle(V.map((_, j) => j + 1).filter(j => j !== right && j !== (fwd ? v : v + 1)), R).slice(0, 3);
      qs.push({ch: c, show: fwd ? v : v + 1, fwd, right, opts: shuffle([right, ...others], R).map(j => ({v: j, t: cut(V[j - 1], !fwd)}))}); }
    list = qs;
  }
  Object.assign(M2, {mode, ch, list, idx: 0, st: {}, res: [], start: Date.now()});
  go(`#mm-${mode}-${ch}`);
}
function pageMethod(mode, ch) {
  if (!MMODES[mode] || ch < 0 || ch > 5) return go("#memorare", true);
  if (M2.mode !== mode || M2.ch !== ch || !M2.list.length) return memoMethodStart(mode, ch);
  document.body.classList.add("testing"); renderNav("memo");
  topbar({back: "#memorare", title: MMODES[mode].name, sub: ch ? `Apocalipsa ${ch}` : "Repetarea zilei"});
  content.innerHTML = `<div class="tw" id="tw"></div>`;
  drawMethod();
}
function methodNext() { M2.idx++; M2.st = {}; if (M2.idx >= M2.list.length) return methodEnd(); drawMethod(); window.scrollTo({top: 0}); }
function methodEnd() {
  markDay();
  const ok = M2.res.filter(Boolean).length, tot = M2.res.length, pct = tot ? Math.round(ok / tot * 100) : 0, [m1] = message(pct);
  const isLant = M2.mode === "lant";
  $("#tw").innerHTML = `<div class="card qcard fade" style="text-align:center">
    <div class="eyebrow">${esc(MMODES[M2.mode].name)}${M2.ch ? ` · Apocalipsa ${M2.ch}` : " · Repetarea zilei"}</div>
    <h1 style="margin:10px 0 4px">${m1}</h1>
    <p class="muted" style="font-size:16px;margin:0">${ok} din ${tot} ${isLant ? "răspunsuri corecte" : "versete știute"}${M2.mode === "dict" ? ` · la concurs ar fi <b>${ok * 4} p din ${tot * 4}</b> (4 p pe verset scris exact)` : ""}</p>
    ${isLant ? "" : `<div class="mgrid" style="justify-content:center;margin-top:22px">${M2.list.map((x, i) => `<span class="mv ${M2.res[i] ? "l4" : "l0 bad"}" title="Apocalipsa ${x.ch}:${x.v}">${x.v}</span>`).join("")}</div>`}
    <div class="acts" style="justify-content:center;margin-top:26px"><a class="btn lg" href="#memorare">Înapoi la memorare</a><button class="btn lg primary" id="again">${I.redo}Încă o dată</button></div></div>`;
  $("#again").onclick = () => memoMethodStart(M2.mode, M2.ch);
  if (pct >= 90) confetti();
}
function drawMethod() {
  if (M2.mode === "voce") return drawVoice();
  const it = M2.list[M2.idx], mode = M2.mode, st = M2.st, n = M2.list.length;
  const head = `<div class="tbar"><div class="segs"><div class="cur"><i style="width:${M2.idx / n * 100}%"></i></div></div><span class="cnt">${M2.idx + 1}/${n}</span></div>`;
  let body = "", btns = "";
  if (mode === "lant") {
    const V = AP.text[it.ch - 1], picked = st.pick;
    body = `<div class="eyebrow" style="margin-bottom:10px">${it.fwd ? "Ce verset urmează?" : "Ce verset a fost înainte?"}</div>
      <div class="ref" style="margin-bottom:10px">${I.book}Apocalipsa ${it.ch}:${it.show}</div><div class="qt serif">${esc(V[it.show - 1])}</div>
      <div class="answers ${picked != null ? "locked" : ""}">${it.opts.map((o, i) => { const c = picked == null ? "" : o.v === it.right ? "right" : picked === o.v ? "wrong" : "";
        return `<button class="ans ${c}" data-v="${o.v}"><span class="k">${"ABCD"[i]}</span><span class="lab serif">${esc(o.t)}</span>${c === "right" ? `<span class="fb">${I.check}v. ${o.v}</span>` : c === "wrong" ? `<span class="fb">${I.x}v. ${o.v}</span>` : ""}</button>`; }).join("")}</div>
      ${picked != null ? `<div class="explain ${picked === it.right ? "ok" : "bad"}"><span class="ico">${picked === it.right ? I.check : I.x}</span><div><b>${it.fwd ? `Versetul ${it.right} începe așa:` : `Versetul ${it.right} se termină așa:`}</b><div class="s">${esc(V[it.right - 1])}</div></div></div>` : ""}`;
    btns = picked != null ? `<button class="btn lg primary" id="nx">${M2.idx === n - 1 ? "Vezi rezultatul" : "Următoarea"}${I.next}</button>` : "";
  } else {
    const text = AP.text[it.ch - 1][it.v - 1], ref = `<div class="ref" style="margin-bottom:14px">${I.book}Apocalipsa ${it.ch}:${it.v}${it.v > 1 ? `<span class="prevv">după: „…${esc(AP.text[it.ch - 1][it.v - 2].split(" ").slice(-5).join(" "))}”</span>` : ""}</div>`;
    if (mode === "ini") {
      const toks = text.split(/([A-Za-zĂÂÎȘȚăâîșț]+)/); st.open = st.open || []; const nw = toks.filter((_, k) => k % 2).length;
      let w = 0; const html = toks.map((t, k) => { if (!(k % 2)) return esc(t); const i = w++; return `<button class="iw ${st.open[i] || st.all ? "op" : ""}" data-i="${i}">${esc(st.open[i] || st.all ? t : (st.blind ? "＿" : t[0]))}</button>`; }).join("");
      body = `${ref}<div class="mverse ini">${html}</div>
        <div class="qhint">Spune versetul în gând. Apasă pe un cuvânt ca să-l vezi, sau descoperă-le pe rând.</div>
        <div class="seg" style="margin-top:16px"><button class="${st.blind ? "" : "on"}" id="m1">Cu inițiale</button><button class="${st.blind ? "on" : ""}" id="m2">Fără nimic</button></div>`;
      btns = st.all ? `<button class="btn lg" id="bad">${I.x}Am greșit</button><button class="btn lg primary" id="good">${I.check}Am știut</button>`
        : `<button class="btn lg" id="nw">Cuvântul următor</button><button class="btn lg primary" id="all">Arată tot</button>`;
      st.nw = nw;
    } else if (mode === "puz") {
      if (!st.frag) { const w = text.split(" "), k = Math.min(7, Math.max(3, Math.ceil(w.length / 4))), size = Math.ceil(w.length / k), fr = [];
        for (let i = 0; i < w.length; i += size) fr.push(w.slice(i, i + size).join(" "));
        let order; do { order = shuffle(fr.map((_, i) => i), rngFor("pz" + Math.random())); } while (fr.length > 1 && order.every((x, i) => x === i));
        Object.assign(st, {frag: fr, pool: order, ans: [], tries: 0}); }
      const done = st.ans.length === st.frag.length, right = done && st.ans.every((x, i) => st.frag[x] === st.frag[i]);
      body = `${ref}<div class="pz-ans ${done ? (right ? "good" : "bad") : ""}">${st.ans.length ? st.ans.map((x, i) => `<button class="pz on" data-a="${i}">${esc(st.frag[x])}</button>`).join("") : `<span class="muted">Apasă fragmentele în ordinea corectă…</span>`}</div>
        <div class="pz-pool">${st.pool.map(x => `<button class="pz" data-p="${x}">${esc(st.frag[x])}</button>`).join("")}</div>
        ${done ? `<div class="explain ${right ? "ok" : "bad"}"><span class="ico">${right ? I.check : I.x}</span><div><b>${right ? (st.tries ? "Corect, din a doua încercare" : "Corect!") : "Ordinea nu e bună"}</b>${right ? "" : `<div class="s">${esc(text)}</div>`}</div></div>` : ""}`;
      btns = done ? (right ? `<button class="btn lg primary" id="nx">${M2.idx === n - 1 ? "Vezi rezultatul" : "Următorul verset"}${I.next}</button>` : `<button class="btn lg" id="skip">Mai departe</button><button class="btn lg primary" id="retry">${I.redo}Încearcă din nou</button>`) : "";
    } else {
      if (st.r) {
        body = `${ref}<div class="mverse serif mrev">${markVerse(text, st.r.okA)}</div>
          ${st.r.extra.length ? `<div class="qhint">Cuvinte în plus sau greșite: <b>${esc(st.r.extra.join(", "))}</b></div>` : ""}
          <div class="explain ${st.r.exact ? "ok" : "bad"}"><span class="ico">${st.r.exact ? I.check : I.x}</span><div><b>${st.r.exact ? "Scris exact! 4 puncte" : `${st.r.ok} din ${st.r.tot} cuvinte`}</b><div class="s">Verde: cuvinte găsite · roșu: lipsă. Diacriticele și punctuația nu contează.</div></div></div>`;
        btns = `<button class="btn lg" id="redo">${I.redo}Mai încerc</button><button class="btn lg primary" id="nx">${M2.idx === n - 1 ? "Vezi rezultatul" : "Următorul verset"}${I.next}</button>`;
      } else {
        body = `${ref}<textarea class="field dict" id="dt" rows="5" placeholder="Scrie versetul din memorie…">${esc(st.txt || "")}</textarea>
          <div class="dict-tools"><button class="btn ghost" id="hint">Indiciu: următorul cuvânt</button>${st.hints ? `<span class="muted" style="font-size:13px">${st.hints} ${st.hints === 1 ? "indiciu folosit" : "indicii folosite"}</span>` : ""}</div>`;
        btns = `<button class="btn lg" id="skip">Nu știu</button><button class="btn lg primary" id="chk">Verifică</button>`;
      }
    }
  }
  $("#tw").innerHTML = `${head}<div class="secl"><span class="tag burg">${I.quote}${esc(MMODES[mode].name)}</span>${M2.ch ? "" : `<span class="tag">Repetarea zilei</span>`}</div>
    <div class="card qcard ${st.drawn ? "" : "fade"}" id="qc">${body}</div><div class="navbtns"><span class="sp"></span>${btns}</div>`;
  st.drawn = true;
  const q = id => $("#" + id), on = (id, f) => { const e = q(id); if (e) e.onclick = f; };
  if (mode === "lant") {
    if (st.pick == null) $$("#qc .ans").forEach(b => b.onclick = () => { st.pick = +b.dataset.v; M2.res[M2.idx] = st.pick === it.right; drawMethod(); });
    on("nx", methodNext); return;
  }
  const grade = ok => { mastSet(it.ch, it.v, ok); M2.res[M2.idx] = ok; methodNext(); };
  if (mode === "ini") {
    $$("#qc .iw").forEach(b => b.onclick = () => { st.open[+b.dataset.i] = true; st.peek = true; drawMethod(); });
    on("m1", () => { st.blind = false; drawMethod(); }); on("m2", () => { st.blind = true; drawMethod(); });
    on("nw", () => { const i = [...Array(st.nw).keys()].find(x => !st.open[x]); if (i == null) st.all = true; else st.open[i] = true; if (st.open.filter(Boolean).length >= st.nw) st.all = true; drawMethod(); });
    on("all", () => { st.all = true; drawMethod(); }); on("good", () => grade(true)); on("bad", () => grade(false));
  } else if (mode === "puz") {
    $$("#qc .pz[data-p]").forEach(b => b.onclick = () => { const x = +b.dataset.p; st.pool.splice(st.pool.indexOf(x), 1); st.ans.push(x); drawMethod(); });
    $$("#qc .pz[data-a]").forEach(b => b.onclick = () => { if (st.ans.length === st.frag.length) return; const x = st.ans.splice(+b.dataset.a, 1)[0]; st.pool.push(x); drawMethod(); });
    on("nx", () => grade(st.tries === 0)); on("skip", () => grade(false));
    on("retry", () => { st.tries++; st.pool = shuffle(st.ans, rngFor("r" + Math.random())); st.ans = []; drawMethod(); });
  } else {
    const text = AP.text[it.ch - 1][it.v - 1], ta = q("dt");
    if (ta) { ta.oninput = () => st.txt = ta.value; if (!matchMedia("(max-width:860px)").matches) ta.focus(); }
    on("chk", () => { st.r = diffWords(text, st.txt || ""); drawMethod(); });
    on("skip", () => { st.r = diffWords(text, ""); drawMethod(); });
    on("nx", () => grade(st.r.exact && !st.hints)); on("redo", () => { st.r = null; drawMethod(); });
    on("hint", () => { const tw = text.split(/\s+/), have = wordsOf(st.txt || ""); let k = 0; while (k < tw.length && k < have.length && wordsOf(tw[k]).join("") === have[k]) k++;
      const keep = (st.txt || "").trim().split(/\s+/).filter(Boolean).slice(0, k); st.txt = [...keep, tw[k] || ""].join(" ").trim() + " "; st.hints = (st.hints || 0) + 1; drawMethod(); });
  }
}
/* ---------- Spune cu glas: corectare pe loc ---------- */
// Cuvintele versetului se iau după spații: punctuația nu se spune, iar „I-a”, „dat-o” sunt câte un cuvânt.
const vFold = w => fold(w).replace(/[^a-z0-9]/g, "");
const NUMW_RO = {"1": "unu", "2": "doua", "3": "trei", "4": "patru", "5": "cinci", "6": "sase", "7": "sapte", "8": "opt", "9": "noua", "10": "zece", "12": "douasprezece", "20": "douazeci", "24": "douazeci si patru", "1000": "o mie", "10000": "zece mii"};
const vWords = t => String(t || "").replace(/\d+/g, d => " " + (NUMW_RO[d] || d) + " ").split(/\s+/).map(vFold).filter(Boolean);
const lev = (a, b) => { if (a === b) return 0; const m = a.length, n = b.length; if (Math.abs(m - n) > 3) return 9; let p = Array.from({length: n + 1}, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; };
const vSnd = w => w.replace(/([a-z])\1+/g, "$1").replace(/ii$/, "i").replace(/[aeiou]$/, "");
const SAME = [["doi", "doua"], ["unu", "una", "un", "o"], ["si", "shi"]];
function vSim(w, t) {
  if (w === t) return true; if (SAME.some(g => g.includes(w) && g.includes(t))) return true;
  const L = Math.max(w.length, t.length); if (L <= 2) return false;
  if (vSnd(w) === vSnd(t)) return true;
  const d = lev(w, t); return d <= (L >= 9 ? 3 : L >= 5 ? 2 : 1) || (L >= 6 && w.slice(0, 4) === t.slice(0, 4) && Math.abs(w.length - t.length) <= 3);
}
// potrivire exactă: doar diacriticele, literele dublate („proorocii”) și scrierea numerelor nu contează
const vNorm = w => w.replace(/([a-z])\1+/g, "$1");
const vEq = (w, t) => w === t || vNorm(w) === vNorm(t) || SAME.some(g => g.includes(w) && g.includes(t));
const vTight = vEq;
/* ---------- Recitare cu glas, pe tot capitolul, cu corectare pe loc ---------- */
// Tot ce aude microfonul se pune cap la cap și se potrivește cu textul capitolului printr-o aliniere
// care iartă cuvintele auzite greșit, cele în plus și cele sărite. Ce e sigur (frază terminată) se fixează;
// ce e încă în curs de recunoaștere se arată provizoriu, ca să se vadă pe loc.
const CV = {};
// Starea recitării: ce cuvinte din capitol sunt spuse (1), sărite (2), înainte de punctul de pornire (3), nespuse la final (4)
const cvClone = S => ({st: S.st.slice(), ptr: S.ptr, errs: {...S.errs}, lastBad: S.lastBad, said: {...(S.said || {})}, extra: {...(S.extra || {})}});
function cvInit(ch, fromV) {
  const T = [];
  AP.text[ch - 1].forEach((v, vi) => v.split(/\s+/).forEach(raw => { const w = vFold(raw); if (w) T.push({w, raw, v: vi + 1}); }));
  const first = Math.max(0, T.findIndex(t => t.v === fromV));
  const S = {st: T.map((t, i) => i < first ? 3 : 0), ptr: first, errs: {}, lastBad: "", said: {}, extra: {}};
  Object.assign(CV, {ch, fromV, T, S, base: cvClone(S), startPtr: first, snap: [], hist: [], off: 0, hintW: {}, on: false, done: false, start: Date.now(), ini: false, lastScroll: -1, heard: "", log: []});
}
const cvW = w => w.length >= 6 ? 4 : w.length >= 4 ? 3 : 2;
// aliniază cuvintele auzite H cu textul capitolului, pornind de la S.ptr; iartă cuvinte auzite greșit, în plus sau sărite
function cvAlign(S, H) {
  const T = CV.T, p = S.ptr, n = H.length; if (!n) return {pairs: [], subs: [], extra: [], rec: []};
  const m = Math.min(T.length - p, n * 2 + 12); if (m <= 0) return {pairs: [], subs: [], extra: H.map((_, i) => i), rec: []};
  const NEG = -1e9, Sc = Array.from({length: n + 1}, () => new Float64Array(m + 1).fill(NEG)), B = Array.from({length: n + 1}, () => new Int8Array(m + 1));
  Sc[0][0] = 0; for (let j = 1; j <= m; j++) { Sc[0][j] = Sc[0][j - 1] - 1.3; B[0][j] = 2; }
  const rec = []; for (let k = p - 1; k >= 0 && rec.length < 6; k--) if (S.st[k] === 1) rec.push(T[k].w);
  for (let i = 1; i <= n; i++) {
    const h = H[i - 1], cheap = h.length <= 1 || rec.includes(h);
    Sc[i][0] = Sc[i - 1][0] - (cheap ? .1 : .7); B[i][0] = 3;
    for (let j = 1; j <= m; j++) {
      const t = T[p + j - 1].w; let best = Sc[i][j - 1] - 1.3, b = 2;
      const ex = Sc[i - 1][j] - (cheap ? .1 : .7); if (ex > best) { best = ex; b = 3; }
      if (vEq(h, t)) { const v = Sc[i - 1][j - 1] + cvW(t); if (v > best) { best = v; b = 1; } }
      else if (vSim(h, t)) { const v = Sc[i - 1][j - 1] + 1; if (v > best) { best = v; b = 6; } }          // seamănă, dar nu e cuvântul din text: greșeală
      else if (!cheap) { const v = Sc[i - 1][j - 1] - .5; if (v > best) { best = v; b = 6; } }           // alt cuvânt spus în locul celui din text
      if (i >= 2 && vTight(H[i - 2] + h, t)) { const v = Sc[i - 2][j - 1] + cvW(t); if (v > best) { best = v; b = 4; } }
      if (j >= 2 && vTight(h, T[p + j - 2].w + t)) { const v = Sc[i - 1][j - 2] + cvW(t) + 1; if (v > best) { best = v; b = 5; } }
      Sc[i][j] = best; B[i][j] = b;
    }
  }
  let bj = 0; for (let j = 1; j <= m; j++) if (Sc[n][j] > Sc[n][bj]) bj = j;
  const pairs = [], subs = [], used = new Set(); let i = n, j = bj;
  while (i > 0 || j > 0) {
    const b = B[i][j];
    if (b === 1) { pairs.push([i - 1, p + j - 1]); used.add(i - 1); i--; j--; }
    else if (b === 6) { subs.push([i - 1, p + j - 1]); used.add(i - 1); i--; j--; }
    else if (b === 4) { pairs.push([i - 1, p + j - 1]); used.add(i - 1); used.add(i - 2); i -= 2; j--; }
    else if (b === 5) { pairs.push([i - 1, p + j - 1]); pairs.push([i - 1, p + j - 2]); used.add(i - 1); i--; j -= 2; }
    else if (b === 2) j--; else if (b === 3) i--; else break;
  }
  const extra = []; for (let k = 0; k < n; k++) if (!used.has(k)) extra.push(k);
  return {pairs, subs, extra, rec};
}
// aplică cuvintele H peste starea S; „sigur” = ultimele cuvinte nu se mai pot schimba
function cvApply(S0, H, sure) {
  const S = cvClone(S0); if (!H.length) return S;
  const a = cvAlign(S, H), T = CV.T; let subs = a.subs;
  // ultimul cuvânt, încă nerostit până la capăt („de…” pentru „Descoperirea”), nu e greșeală
  if (!sure) subs = subs.filter(([h, t]) => !(h === H.length - 1 && T[t].w.startsWith(H[h])));
  const all = [...a.pairs, ...subs], last = all.length ? Math.max(...all.map(x => x[1])) : -1;
  a.pairs.forEach(([, t]) => S.st[t] = 1);
  subs.forEach(([h, t]) => { S.st[t] = 5; S.said[t] = H[h]; S.errs[T[t].v] = (S.errs[T[t].v] || 0) + 1; });
  if (last >= 0) { for (let k = S.ptr; k < last; k++) if (S.st[k] === 0) S.st[k] = 2; S.ptr = last + 1; }
  a.extra.forEach(k => {
    const h = H[k]; if (h.length <= 1 || a.rec.some(r => vEq(h, r)) || a.pairs.some(([, t]) => vEq(h, T[t].w))) return;
    if (!sure && k === H.length - 1) return;
    let near = -1, at = S0.ptr; all.forEach(([hh, tt]) => { if (hh < k && hh > near) { near = hh; at = tt + 1; } });
    S.extra[at] = (S.extra[at] ? S.extra[at] + " " : "") + h;
    const v = (T[Math.min(at, T.length - 1)] || {}).v; S.errs[v] = (S.errs[v] || 0) + 1;
  });
  return S;
}
// fixează tot ce s-a auzit până acum și pornește o frază nouă
// fraza s-a terminat: o ținem minte, dar o mai putem repotrivi cu ce urmează
function cvFreeze() { CV.hist.push(...CV.snap.slice(CV.off)); CV.snap = []; CV.off = 0; CV.snapFinal = false; cvCompact(); CV.S = cvApply(CV.base, CV.hist, true); }
function cvCompact() { if (CV.hist.length > 40) { const cut = CV.hist.splice(0, CV.hist.length - 20); CV.base = cvApply(CV.base, cut, true); } }
function cvFlush() { if (CV.snap.length) cvFreeze(); CV.base = cvApply(CV.base, CV.hist, true); CV.hist = []; CV.S = cvClone(CV.base); }
const cvSame = (a, b) => a === b || vSim(a, b);
function cvContinues(P, W, prevFinal) {
  if (!P.length) return true; if (!W.length) return false;
  if (W.length < P.length - (prevFinal ? 0 : 1) || (prevFinal && W.length === P.length)) return false;   // frază nouă, nu continuarea celei vechi
  if (P[0] !== W[0] && !(P[0].length >= 5 && vSim(P[0], W[0]))) return false;
  const k = Math.min(3, P.length, W.length); let ok = 0; for (let i = 0; i < k; i++) if (cvSame(P[i], W[i])) ok++; return ok >= Math.max(1, k - 1);
}
// tot textul auzit în sesiunea curentă, oricum l-ar trimite telefonul
function cvEventWords(results) {
  const list = [];
  for (const r of results) { const w = vWords(r.text); if (!w.length) continue; const prev = list[list.length - 1];
    if (prev && w.length > prev.length && cvContinues(prev, w, false)) list[list.length - 1] = w; else list.push(w); }
  return list.flat();
}
function cvHear(results) {
  const W = cvEventWords(results);
  if (CV.log.length < 60) CV.log.push(results.map(r => (r.final ? "F:" : "i:") + r.text).join(" | "));
  if (!W.length) return;
  const rev = CV.snap.length && !CV.snapFinal && W.join(" ").slice(0, 2) === CV.snap.join(" ").slice(0, 2);   // telefonul și-a corectat începutul frazei
  if (!rev && !cvContinues(CV.snap, W, CV.snapFinal)) cvFreeze();                     // telefonul a început o frază nouă
  CV.snap = W; CV.snapFinal = results.every(r => r.final);
  if (W.length - CV.off > 40) { const cut = W.length - CV.off - 20; CV.hist.push(...W.slice(CV.off, CV.off + cut)); CV.off += cut; cvCompact(); }
  CV.S = cvApply(CV.base, [...CV.hist, ...W.slice(CV.off)], false);
  CV.heard = W.slice(-12).join(" ");
  if (CV.S.ptr >= CV.T.length) return cvFinish();
  cvPaint();
}
let CVR = null;
function cvStop() { CV.on = false; if (CVR) { const r = CVR; CVR = null; try { r.onend = null; r.onresult = null; r.abort(); } catch (e) {} } if (CV.T) cvFlush(); }
function cvStart() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
  const r = new SR(); r.lang = "ro-RO"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
  r.onresult = e => { const out = []; for (let k = 0; k < e.results.length; k++) { const x = e.results[k]; if (x && x[0]) out.push({text: x[0].transcript || "", final: !!x.isFinal}); } cvHear(out); };
  r.onerror = e => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { toast("Permite accesul la microfon din setările browserului"); cvStop(); drawVoice(); } else if (e.error === "language-not-supported") { toast("Telefonul nu recunoaște limba română la dictare"); cvStop(); drawVoice(); } };
  r.onend = () => { if (CVR !== r) return; CVR = null; if (CV.snap.length) cvFreeze();
    if (CV.S.ptr >= CV.T.length) return cvFinish();
    if (CV.on && /^#mm-voce/.test(CUR)) { try { cvStart(); } catch (e) { setTimeout(() => CV.on && cvStart(), 300); } } cvPaint(); };
  try { r.start(); CVR = r; CV.on = true; } catch (e) { toast("Microfonul nu a pornit"); }
  cvPaint();
}
const vStop = cvStop;
function cvPaint() {
  const box = $("#cvText"); if (!box) return;
  const S = CV.S, cur = S.ptr;
  let html = "", lastV = 0;
  CV.T.forEach((t, i) => {
    if (t.v !== lastV) { if (lastV) html += "</p>"; const cls = S.st[i] === 3 ? "skip" : t.v === (CV.T[cur] || {}).v ? "now" : ""; html += `<p class="cvv ${cls}" data-v="${t.v}"><sup>${t.v}</sup>`; lastV = t.v; }
    const s = S.st[i];
    if (s === 3) html += `<span class="vnext">•</span> `;
    else if (s === 4) html += `<span class="vpend">${esc(t.raw)}</span> `;
    if (S.extra[i] && i !== cur) html += `<s class="vbad">${esc(S.extra[i])}</s> `;
    if (s === 3 || s === 4) {}
    else if (s === 5) html += `<s class="vbad">${esc(S.said[i])}</s><span class="vmiss fix">${esc(t.raw)}</span> `;
    else if (s === 1) html += `<span class="vok ${CV.hintW[i] ? "hint" : ""}">${esc(t.raw)}</span> `;
    else if (s === 2) html += `<span class="vmiss">${esc(t.raw)}</span> `;
    else if (i === cur) html += `${S.extra[i] ? `<s class="vbad">${esc(S.extra[i])}</s> ` : ""}<span class="vcur" id="cvCur">${CV.ini ? esc(t.w[0]) + "…" : "?"}</span> `;
    else html += `<span class="vnext">${CV.ini ? esc(t.raw.replace(/[^\p{L}-]/gu, "")[0] || "•") : "•"}</span> `;
  });
  box.innerHTML = html + "</p>";
  const done = CV.T.slice(CV.startPtr).filter((_, k) => S.st[CV.startPtr + k] === 1).length, tot = CV.T.length - CV.startPtr;
  const bar = $("#cvBar"); if (bar) bar.style.width = (done / tot * 100) + "%";
  const stt = $("#cvSt"); if (stt) stt.innerHTML = CV.on ? `<b>Te ascult…</b> <span class="muted">versetul ${(CV.T[cur] || CV.T[CV.T.length - 1]).v} · ${done} din ${tot} cuvinte</span>${CV.heard ? `<div class="vheard">aud: ${esc(CV.heard)}</div>` : ""}`
    : `<span class="muted">${done ? "Pauză. Apasă pe microfon ca să continui." : "Apasă pe microfon și recită capitolul în ritmul tău."}</span>`;
  const mic = $("#cvMic"); if (mic) { mic.classList.toggle("on", CV.on); mic.innerHTML = CV.on ? '<span class="vwave"><i></i><i></i><i></i></span>' : I.mic; }
  const c = $("#cvCur"); if (c && cur !== CV.lastScroll) { CV.lastScroll = cur; const r = c.getBoundingClientRect(); if (r.top < 120 || r.bottom > innerHeight - 220) c.scrollIntoView({block: "center", behavior: "smooth"}); }
}
function cvFinish() {
  cvStop(); if (CV.done) return; CV.done = true; const S = CV.S;
  for (let k = S.ptr; k < CV.T.length; k++) if (S.st[k] === 0) S.st[k] = 4;
  const verses = [...new Set(CV.T.filter(t => t.v >= CV.fromV).map(t => t.v))];
  const res = verses.map(v => { const idx = CV.T.map((t, i) => t.v === v ? i : -1).filter(i => i >= 0), miss = idx.filter(i => S.st[i] === 2 || S.st[i] === 4).length + 0, hint = idx.filter(i => CV.hintW[i]).length, err = S.errs[v] || 0;
    return {v, ok: !miss && !hint && !err, miss, err, hint}; });
  res.forEach(r => mastSet(CV.ch, r.v, r.ok)); markDay();
  const ok = res.filter(r => r.ok).length, secs = Math.round((Date.now() - CV.start) / 1000);
  talents.credit("voice_" + CV.ch + "_" + CV.start, ok);
  CV.res = {res, ok, secs}; if (ok === res.length) confetti();
  drawVoice();
}
function drawVoice() {
  const ch = M2.ch || LS.get("tin_mch", 1), SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (CV.ch !== ch || !CV.T) cvInit(ch, 1);
  document.body.classList.add("testing");
  if (!SR) {
    $("#tw").innerHTML = `<div class="card qcard"><div class="explain bad"><span class="ico">${I.x}</span><div><b>Browserul acesta nu are recunoaștere a vorbirii</b><div class="s">Merge în Chrome (Android, calculator) și în Safari (iPhone). Până atunci poți folosi „Scrie din memorie”.</div></div></div></div><div class="navbtns"><span class="sp"></span><button class="btn lg primary" id="toDict">Scrie din memorie${I.next}</button></div>`;
    $("#toDict").onclick = () => memoMethodStart("dict", ch); return;
  }
  if (CV.done && CV.res) {
    const {res, ok, secs} = CV.res;
    $("#tw").innerHTML = `<div class="card qcard fade" style="text-align:center"><div class="eyebrow">Recitare · Apocalipsa ${ch}</div><h1 style="margin:10px 0 4px">${ok === res.length ? "Capitol spus fără greșeală!" : `${ok} din ${res.length} versete spuse exact`}</h1>
      <p class="muted" style="margin:0;font-size:16px">La concurs ar fi <b>${ok * 4} p din ${res.length * 4}</b> (4 p pe verset spus exact) · timp ${fmt(secs)}</p>
      ${village.result(ok, false)}
      <div class="cv-sum">${res.map(r => `<span class="mv ${r.ok ? "l5" : "bad"}" title="${r.ok ? "exact" : [r.miss ? r.miss + " sărite" : "", r.err ? r.err + " greșite" : "", r.hint ? r.hint + " indicii" : ""].filter(Boolean).join(", ")}">${r.v}</span>`).join("")}</div>
      <div class="cvtext done" id="cvText"></div>
      <div class="acts" style="justify-content:center;margin-top:20px"><a class="btn lg" href="#memorare">Înapoi la memorare</a><button class="btn lg primary" id="cvAgain">${I.redo}Încă o dată</button></div></div>`;
    cvPaint(); $("#cvAgain").onclick = () => { cvInit(ch, 1); drawVoice(); }; return;
  }
  const V = AP.text[ch - 1].length;
  $("#tw").innerHTML = `
    <div class="tbar"><div class="segs"><div class="cur"><i id="cvBar" style="width:0"></i></div></div><select class="cv-from" id="cvFrom" aria-label="Începe de la versetul">${Array.from({length: V}, (_, i) => `<option value="${i + 1}" ${CV.fromV === i + 1 ? "selected" : ""}>de la v. ${i + 1}</option>`).join("")}</select></div>
    <div class="card qcard cv-card"><div class="ref" style="margin-bottom:10px">${I.book}Apocalipsa ${ch} · recită tot capitolul, verset după verset</div><div class="cvtext" id="cvText"></div></div>
    <div class="cv-dock"><button class="vmic" id="cvMic" aria-label="Microfon">${I.mic}</button><div class="vst" id="cvSt"></div>
      <div class="cv-tools"><button class="btn ghost sm" id="cvHint" title="Arată cuvântul următor">Cuvântul</button><button class="btn ghost sm" id="cvIni">${CV.ini ? "Fără inițiale" : "Inițiale"}</button><button class="btn sm" id="cvEnd">Termină</button></div></div>`;
  cvPaint();
  $("#cvMic").onclick = () => { if (CV.on) { cvStop(); cvPaint(); } else cvStart(); };
  $("#cvIni").onclick = () => { CV.ini = !CV.ini; $("#cvIni").textContent = CV.ini ? "Fără inițiale" : "Inițiale"; cvPaint(); };
  $("#cvHint").onclick = () => { cvFlush(); const B = CV.base; if (B.ptr >= CV.T.length) return; CV.hintW[B.ptr] = 1; B.st[B.ptr] = 1; B.ptr++; B.lastBad = ""; CV.S = cvClone(B); if (B.ptr >= CV.T.length) cvFinish(); else cvPaint(); };
  $("#cvSt").addEventListener("dblclick", () => copy(JSON.stringify(CV.log.slice(-40)), "Jurnalul microfonului a fost copiat"));
  $("#cvEnd").onclick = () => { const sh = sheet(`<h3>Termini recitarea?</h3><p class="muted" style="margin:6px 0 0;font-size:15px">Versetele nespuse se socotesc greșite.</p><div class="acts"><button class="btn" id="no">Continui</button><button class="btn primary" id="yes">Vezi rezultatul</button></div>`, {center: true});
    $("#no", sh.el).onclick = sh.close; $("#yes", sh.el).onclick = () => { sh.close(); cvFinish(); }; };
  $("#cvFrom").onchange = e => { cvStop(); cvInit(ch, +e.target.value); drawVoice(); };
}

function memoMastery(ch) {
  const V = AP.text[ch - 1], now = Date.now();
  return `<div class="mgrid">${V.map((_, j) => { const m = mastOf(ch, j + 1); return `<button class="mv l${m.l} ${m.seen && m.due <= now ? "due" : ""}" data-v="${j + 1}" title="Apocalipsa ${ch}:${j + 1}">${j + 1}</button>`; }).join("")}</div>
    <div class="mleg"><span><i class="mv l0"></i>nou</span><span><i class="mv l1"></i>început</span><span><i class="mv l3"></i>aproape</span><span><i class="mv l5"></i>știut bine</span><span><i class="mv l1 due"></i>de repetat azi</span></div>`;
}

/* ---------- Ghid de studiu ---------- */
const G = window.GHID;
const GC = {notes: {}, bib: {}};
const gCat = () => { const c = LS.get("tin_gcat", "") || prefCat() || "p"; return CAT[c] ? c : "p"; };
const gRead = () => LS.get("tin_gread", {});
async function gLoad(kind, key) {
  if (GC[kind][key]) return GC[kind][key];
  const r = await fetch(`js/data/${kind === "notes" ? "ghid" : "bib"}/${key}.json?v=${C.version}`); if (!r.ok) throw new Error("load");
  return (GC[kind][key] = await r.json());
}
const gPart = (b, ch) => G.books[b].parts.find(p => ch >= p[0] && ch <= p[1]);
// peisaj generat pentru fiecare capitol
// peisaj desenat pentru fiecare capitol: ora din zi și siluetele se schimbă după ce se petrece
function gTheme(b, ch) {
  const T = {
    "1sam": [[1, 3, "silo", "dawn"], [4, 7, "ark", "day"], [8, 12, "king", "day"], [13, 15, "camp", "sunset"], [16, 20, "shepherd", "morning"], [21, 27, "desert", "sunset"], [28, 31, "camp", "night"]],
    "2sam": [[1, 4, "hebron", "dawn"], [5, 10, "jerusalem", "day"], [11, 12, "palace", "night"], [13, 18, "flight", "sunset"], [19, 20, "river", "morning"], [21, 24, "altar", "sunset"]],
    "iuda": [[1, 1, "camp", "night"]], "petru1": [[1, 5, "coast", "morning"]], "filipeni": [[1, 4, "roman", "day"]],
    "galateni": [[1, 6, "road", "morning"]], "evrei": [[1, 4, "silo", "dawn"], [5, 10, "altar", "sunset"], [11, 13, "road", "night"]]
  }[b] || [];
  const t = T.find(x => ch >= x[0] && ch <= x[1]) || [0, 0, "silo", "day"]; return {scene: t[2], time: t[3]};
}
function gScene(b, ch, opt = {}) {
  const B = G.books[b], R = rngFor("scene" + b + ch), W = 1200, H = opt.h || 280, col = B.color, th = opt.theme || gTheme(b, ch);
  const SKY = {dawn: ["var(--scene-dawn)", "var(--scene-horizon)"], morning: ["var(--scene-day)", "var(--scene-air)"], day: B.sky, sunset: ["var(--scene-dusk)", "var(--scene-twilight)"], night: ["var(--scene-night-ridge)", "var(--scene-night-ground)"]}[th.time];
  const night = th.time === "night", dark = night ? "var(--scene-cave)" : shade(col);
  const mkHill = (base, amp) => { const ph = R() * 6, f1 = 1.5 + R() * 2.5, f2 = 4 + R() * 4; return x => base - amp * (Math.sin(x / W * f1 * Math.PI + ph) * .65 + Math.sin(x / W * f2 * Math.PI + ph * 2) * .35); };
  const path = f => { let d = `M0 ${H} L0 ${f(0).toFixed(1)}`; for (let x = 0; x <= W; x += 20) d += ` L${x} ${f(x).toFixed(1)}`; return d + ` L${W} ${H}Z`; };
  const h1 = mkHill(H * .6, 40), h2 = mkHill(H * .73, 32), h3 = mkHill(H * .86, 22);
  const sx = W * (.46 + .26 * ch / Math.max(1, B.ch)), sy = th.time === "sunset" ? H * .5 : 64 + R() * 36, id = "g" + b + ch + (opt.k || "");
  const g = (x, f) => f(x);
  // siluete
  const olive = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 0 C-1 -10 -4 -16 -1 -22 L2 -22 C4 -16 1 -10 3 0Z"/><ellipse cx="0" cy="-30" rx="18" ry="11"/><ellipse cx="-11" cy="-24" rx="10" ry="7"/><ellipse cx="11" cy="-25" rx="11" ry="7"/></g>`;
  const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 0 Q-4 -24 3 -46 L6 -46 Q1 -24 2 0Z"/><path d="M4 -46 Q-14 -52 -26 -40 Q-12 -46 4 -44Z M4 -46 Q22 -54 32 -40 Q18 -46 4 -44Z M4 -47 Q-4 -64 -18 -64 Q-6 -58 3 -45Z M4 -47 Q14 -64 26 -60 Q14 -56 5 -45Z"/></g>`;
  const tent = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-24 0 L0 -26 L24 0Z"/><path d="M-4 0 L0 -12 L4 0Z" fill="${SKY[0]}" opacity=".55"/></g>`;
  const tab = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-46" y="-6" width="92" height="6"/><path d="M-30 -6 V-26 H30 V-6Z"/><path d="M-34 -26 L0 -36 L34 -26Z"/>${[-44, -32, -20, -8, 4, 16, 28, 40].map(px => `<rect x="${px}" y="-14" width="2" height="8"/>`).join("")}<path d="M0 -36 Q4 -50 -2 -60 Q8 -50 4 -36Z" opacity=".7"/></g>`;
  const city = (x, y, s, dome) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 0 V-26 h8 v-5 h6 v5 h8 v-5 h6 v5 h8 v-5 h6 v5 h8 V-26 H-6 V-44 h4 v-6 h5 v6 h5 v-6 h4 v6 h4 V-26 H30 v-5 h6 v5 h8 v-5 h6 v5 h8 V-32 h6 V0Z"/>${dome ? `<path d="M-40 -26 V-36 a12 12 0 0 1 24 0 V-26Z"/>` : ""}<rect x="-2" y="-14" width="10" height="14" fill="${SKY[0]}" opacity=".45" rx="5"/></g>`;
  const sheep = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-7" rx="9" ry="6"/><ellipse cx="9" cy="-10" rx="3.5" ry="3"/><rect x="-6" y="-3" width="1.8" height="4"/><rect x="4" y="-3" width="1.8" height="4"/></g>`;
  const shep = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-30" r="4"/><path d="M-6 0 L-5 -18 Q0 -26 5 -18 L6 0Z"/><path d="M8 0 V-34 Q8 -40 13 -38" fill="none" stroke="${dark}" stroke-width="2"/></g>`;
  const cave = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 0 Q-40 -46 0 -50 Q44 -48 64 0Z"/><path d="M-14 0 Q-12 -22 2 -24 Q16 -22 16 0Z" fill="var(--scene-cave)" opacity=".55"/></g>`;
  const altar = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-16" y="-16" width="32" height="16"/><rect x="-20" y="-20" width="40" height="5"/><path d="M-2 -20 C-10 -34 8 -40 -2 -56 C10 -46 10 -34 4 -20Z" fill="var(--scene-sun)" opacity=".9"/><path d="M0 -58 C-14 -80 18 -92 2 -120" fill="none" stroke="${dark}" stroke-width="3" opacity=".35"/></g>`;
  const cols = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-44" y="-4" width="88" height="4"/><rect x="-40" y="-8" width="80" height="4"/>${[-34, -20, -6, 8, 22].map(px => `<rect x="${px}" y="-40" width="6" height="32"/>`).join("")}<rect x="-42" y="-46" width="84" height="6"/><path d="M-44 -46 L0 -62 L44 -46Z"/></g>`;
  const ship = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 0 L30 0 L22 10 L-22 10Z"/><path d="M0 0 V-40"/><rect x="-1.5" y="-40" width="3" height="40"/><path d="M2 -38 L24 -8 L2 -8Z"/></g>`;
  const birds = n => Array.from({length: n}, () => { const x = R() * W * .8 + W * .1, y = 30 + R() * H * .3, s = .6 + R() * .6; return `<path d="M${x} ${y} q${6 * s} ${-5 * s} ${12 * s} 0 q${6 * s} ${-5 * s} ${12 * s} 0" fill="none" stroke="${night ? "var(--on-art)" : dark}" stroke-width="1.6" opacity=".55"/>`; }).join("");
  const items = [], at = fx => [fx * W, h3(fx * W)];
  const add = (fn, fx, s, extra) => { const [x, y] = at(fx); items.push(fn(x, y + 3, s * 1.55, extra)); };
  const sc = th.scene;
  if (sc === "silo") { add(tab, .42, 1.3); add(olive, .2, 1.1); add(olive, .26, .8); add(olive, .78, 1); add(tent, .62, .9); add(tent, .68, .7); }
  else if (sc === "ark") { add(city, .74, 1); add(olive, .2, 1); add(palm, .32, 1); add(palm, .9, .9); }
  else if (sc === "king") { add(city, .5, 1.3, true); add(palm, .22, 1.1); add(palm, .8, 1); add(olive, .9, .8); }
  else if (sc === "camp") { [.18, .26, .34, .62, .7, .78].forEach((f, i) => add(tent, f, .8 + (i % 2) * .25)); add(palm, .48, .9); }
  else if (sc === "shepherd") { add(olive, .72, 1.2); add(shep, .62, 1.1); [.3, .36, .42, .47, .53, .4].forEach((f, i) => add(sheep, f + (i === 5 ? .02 : 0), .9 + R() * .3)); add(city, .14, .6); }
  else if (sc === "desert") { add(cave, .35, 1.2); add(palm, .7, .9); add(palm, .76, .7); add(cave, .9, .7); }
  else if (sc === "hebron") { add(city, .3, 1.1); add(olive, .6, 1); add(olive, .66, .8); add(tent, .82, .9); }
  else if (sc === "jerusalem") { add(city, .55, 1.6, true); add(olive, .2, 1); add(palm, .88, 1.1); }
  else if (sc === "palace") { add(city, .5, 1.5, true); add(palm, .2, 1); add(palm, .82, .9); }
  else if (sc === "flight") { add(palm, .25, 1); add(tent, .58, .9); add(tent, .64, .7); add(olive, .85, .9); }
  else if (sc === "river") { add(palm, .2, 1.1); add(city, .72, 1); add(olive, .5, .9); }
  else if (sc === "altar") { add(altar, .5, 1.4); add(olive, .25, 1); add(olive, .8, .9); }
  else if (sc === "coast") { add(city, .78, .9, true); add(palm, .62, 1); }
  else if (sc === "roman") { add(cols, .5, 1.4); add(olive, .2, 1); add(palm, .82, 1); }
  else if (sc === "road") { add(olive, .2, 1); add(palm, .78, 1); add(city, .9, .6); }
  const water = (sc === "river" || sc === "flight") ? `<path d="M${W * .32} ${H} C${W * .38} ${H * .9} ${W * .3} ${H * .86} ${W * .4} ${H * .8} L${W * .44} ${H * .8} C${W * .36} ${H * .88} ${W * .46} ${H * .92} ${W * .42} ${H}Z" fill="var(--scene-stream)" opacity=".8"/>` : "";
  const sea = sc === "coast" ? `<rect x="0" y="${H * .8}" width="${W * .55}" height="${H * .2}" fill="var(--scene-sea)" opacity=".85"/>${ship(W * .22, H * .82, 1.2)}` : "";
  const road = sc === "road" ? `<path d="M${W * .38} ${H} Q${W * .48} ${H * .9} ${W * .52} ${H * .8} L${W * .54} ${H * .8} Q${W * .56} ${H * .9} ${W * .62} ${H}Z" fill="${SKY[0]}" opacity=".5"/>` : "";
  const stars = night ? Array.from({length: 60}, () => `<circle cx="${(R() * W).toFixed(0)}" cy="${(R() * H * .55).toFixed(0)}" r="${(R() * 1.4 + .3).toFixed(1)}" fill="var(--on-art)" opacity="${(R() * .6 + .25).toFixed(2)}"/>`).join("") : "";
  const sun = night ? `<circle cx="${sx}" cy="${sy}" r="70" fill="url(#${id}u)" opacity=".35"/><circle cx="${sx}" cy="${sy}" r="22" fill="var(--on-art)"/><circle cx="${sx + 9}" cy="${sy - 6}" r="19" fill="${SKY[1]}"/>`
    : `<circle cx="${sx}" cy="${sy}" r="${th.time === "sunset" ? 130 : 95}" fill="url(#${id}u)"/><circle cx="${sx}" cy="${sy}" r="${th.time === "sunset" ? 34 : 26}" fill="${th.time === "sunset" ? "var(--scene-sun)" : "var(--on-art)"}"/>`;
  return `<svg class="gscene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[1]}"/><stop offset="1" stop-color="${SKY[0]}"/></linearGradient>
    <radialGradient id="${id}u"><stop offset="0" stop-color="var(--on-art)"/><stop offset=".55" stop-color="var(--scene-halo)" stop-opacity=".9"/><stop offset="1" stop-color="var(--scene-halo)" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#${id}s)"/>${stars}${sun}${night ? "" : birds(3)}
    <path d="${path(h1)}" fill="${night ? "var(--scene-night-ridge)" : col}" opacity="${night ? .9 : .2}"/><path d="${path(h2)}" fill="${night ? "var(--scene-night-slope)" : col}" opacity="${night ? .95 : .38}"/>
    ${sea}<path d="${path(h3)}" fill="${night ? "var(--scene-night-ground)" : col}" opacity="${night ? 1 : .7}"/>${water}${road}
    <g fill="${dark}" opacity="${night ? .95 : .82}">${items.join("")}</g>
    ${opt.extra || ""}</svg>`;
}
const gNode = n => n.q ? `<blockquote class="gq">${esc(n.q)}</blockquote>`
  : `<li class="${n.d ? "gb" : ""}"><span>${esc(n.t)}</span>${n.k ? `<ul>${n.k.map(gNode).join("")}</ul>` : ""}</li>`;
function gNotesHtml(nodes) {
  // fiecare titlu de rând devine o fișă; citatele rămân între fișe
  return nodes.map(n => n.q ? `<blockquote class="gq">${esc(n.q)}</blockquote>`
    : `<div class="gcard">${(n.t || "").length > 90 ? `<p class="gprose">${esc(n.t)}</p>` : `<div class="gh">${esc(n.t || "•")}</div>`}${n.k ? `<ul class="gtree">${n.k.map(gNode).join("")}</ul>` : ""}</div>`).join("");
}
const gNameRe = n => new RegExp(`(^|[^A-Za-zĂÂÎȘȚăâîșț-])${n.replace(/-/g, "\\-")}(ei|i|ul|ului)?(?=[^A-Za-zĂÂÎȘȚăâîșț-]|$)`);
function gPeople(b, verses) {
  return (G.persons[b] || []).map(n => { const re = gNameRe(n); return {n, c: verses.filter(v => re.test(v)).length}; }).filter(x => x.c).sort((a, b) => b.c - a.c);
}
function gPlaces(verses) { const txt = verses.join(" "); return Object.keys(G.places).filter(p => gNameRe(p).test(txt)); }
const NUMW = "doi|două|trei|patru|cinci|șase|șapte|opt|nouă|zece|unsprezece|douăsprezece|doisprezece|douăzeci|treizeci|patruzeci|cincizeci|șaizeci|șaptezeci|o sută|două sute|trei sute|patru sute|șase sute|o mie|două mii|trei mii|zece mii|treizeci de mii";
function gNumbers(verses) {
  const re = new RegExp(`(^|[\\s„(])((?:\\d[\\d.]*)|(?:${NUMW}))(?:\\s+de)?\\s+([A-Za-zĂÂÎȘȚăâîșț-]{3,})`, "gi"), out = [], seen = new Set();
  verses.forEach((v, i) => { let m; re.lastIndex = 0; while ((m = re.exec(v))) { const t = m[0].trim().replace(/^[„(]/, ""), k = t.toLowerCase(); if (seen.has(k)) continue; seen.add(k); out.push({t, v: i + 1}); } });
  return out.slice(0, 14);
}
function gMap(hl, opt = {}) {
  const W = 340, H = 470, x = lon => ((lon - 34.25) / 1.85 * W).toFixed(1), y = lat => ((33.4 - lat) / 2.3 * H).toFixed(1), P = (a, b) => `${x(a)},${y(b)}`;
  const coast = [[35.2, 33.4], [35.19, 33.27], [35.1, 33.05], [35.07, 32.93], [34.96, 32.83], [34.92, 32.61], [34.85, 32.3], [34.75, 32.05], [34.64, 31.8], [34.55, 31.67], [34.45, 31.5], [34.3, 31.32], [34.25, 31.25]];
  const sea = `M0,0 L${coast.map(c => P(...c)).join(" L")} L0,${H}Z`;
  const jordan = [[35.6, 33.1], [35.62, 32.95], [35.6, 32.86], [35.57, 32.7], [35.56, 32.5], [35.6, 32.3], [35.55, 32.1], [35.55, 31.9], [35.53, 31.78]];
  const all = Object.entries(G.places), set = new Set(hl || []);
  return `<svg class="gmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="Harta locurilor">
    <rect width="${W}" height="${H}" fill="var(--g-land)"/><path d="${sea}" fill="var(--g-sea)"/>
    <ellipse cx="${x(35.58)}" cy="${y(32.82)}" rx="8" ry="13" fill="var(--g-sea)"/><ellipse cx="${x(35.48)}" cy="${y(31.53)}" rx="10" ry="34" fill="var(--g-sea)"/>
    <polyline points="${jordan.map(c => P(...c)).join(" ")}" fill="none" stroke="var(--g-sea2)" stroke-width="2.2"/>
    <text x="${x(34.42)}" y="${y(32.3)}" class="gm-sea">Marea Mare</text><text x="${x(35.62)}" y="${y(31.35)}" class="gm-sea" text-anchor="middle">Marea Moartă</text><text x="${x(35.66)}" y="${y(32.95)}" class="gm-sea">Chineret</text><text x="${x(35.62)}" y="${y(32.15)}" class="gm-sea" transform="rotate(-80 ${x(35.62)} ${y(32.15)})">Iordanul</text>
    ${all.map(([n, [lo, la]]) => { const on = set.has(n), big = opt.all || on; return `<g class="gm-p ${on ? "on" : ""}"><circle cx="${x(lo)}" cy="${y(la)}" r="${on ? 5.5 : 3}"/>${big ? `<text x="${+x(lo) + 8}" y="${+y(la) + 4}">${esc(n)}</text>` : ""}</g>`; }).join("")}
  </svg>`;
}
function gTree(nodes) {
  return `<ul class="ftree">${nodes.map(([n, d, k]) => `<li><span class="fn"><b>${esc(n)}</b>${d ? `<small>${esc(d)}</small>` : ""}</span>${k ? gTree(k) : ""}</li>`).join("")}</ul>`;
}
function catChips(cur) {
  return `<div class="chips" id="gchips">${CATS.map(c => `<button class="${c.id === cur ? "on" : ""}" data-c="${c.id}"><span class="dot"></span>${esc(c.short)}</button>`).join("")}</div>`;
}
function pageGhid() {
  renderNav("ghid"); topbar({title: "Ghid de studiu", sub: "Samuel și cartea categoriei tale"});
  const cat = gCat(), c = CAT[cat], books = G.catBooks[cat], rd = gRead();
  const done = books.reduce((a, b) => a + Object.keys(rd).filter(k => k.startsWith(b + "-")).length, 0), tot = books.reduce((a, b) => a + G.books[b].ch, 0);
  content.innerHTML = `<div class="page study-page fade">
    <section class="study-heading" aria-labelledby="study-title"><div>
      <h1 id="study-title">Ghid de studiu</h1><p class="lead">Rezumat, personaje, locuri pe hartă și textul biblic pentru fiecare capitol din bibliografia categoriei ${esc(c.name)}.</p>
      <div class="study-guide-progress">${I.check} ${done} din ${tot} capitole studiate</div></div><span class="study-emblem" aria-hidden="true">${glyph("book")}</span></section>
    <div class="sec-h"><div><h2>Categoria ta</h2><p>Notițele și cartea din Noul Testament se schimbă după categorie</p></div></div>
    ${catChips(cat)}
    ${books.map(b => { const B = G.books[b];
      const marks = Array.from({length: B.ch}, (_, i) => `<a class="gdot ${rd[`${b}-${i + 1}`] ? "on" : ""}" href="#ghid-${b}-${i + 1}" title="${esc(B.t[i])}">${i + 1}</a>`).join("");
      return `<section class="gbook">
      <div class="gbook-ban">${gScene(b, Math.ceil(B.ch / 2), {h: 250, k: "b"})}<div class="gdots-w hs"><div class="gdots ${B.ch === 1 ? "one" : ""}">${marks}</div></div>
        <div class="gbook-gl">${glyph(chGlyph(b, b === "1sam" ? 17 : b === "2sam" ? 6 : 1))}</div><div class="gbook-t"><div class="eyebrow" style="color:var(--on-art);opacity:.85">${B.ch} ${B.ch === 1 ? "capitol" : "capitole"}</div><h2>${esc(B.name)}</h2></div></div>
      <div class="gbook-body"><p class="lead" style="margin:0">${esc(B.intro)}</p>
        <div class="hs"><div class="gparts">${B.parts.map(p => `<a href="#ghid-${b}-${p[0]}" style="flex:${p[1] - p[0] + 1}"><b>${esc(p[2])}</b><small>${p[0] === p[1] ? p[0] : `${p[0]}–${p[1]}`} · ${esc(p[3])}</small></a>`).join("")}</div></div>
        <div class="gchs">${B.t.map((t, i) => `<a class="gch ${rd[`${b}-${i + 1}`] ? "on" : ""}" href="#ghid-${b}-${i + 1}"><span class="n">${i + 1}</span><span class="gi" style="color:${B.color}">${glyph(chGlyph(b, i + 1))}</span><span class="tt">${esc(t)}</span>${rd[`${b}-${i + 1}`] ? `<span class="ok">${I.check}</span>` : ""}</a>`).join("")}</div></div></section>`; }).join("")}
    <div class="sec-h"><div><h2>Pe lângă capitole</h2><p>Privire de ansamblu peste 1 și 2 Samuel</p></div></div>
    <div class="grid g3">
      <a class="card gov" href="#ghid-harta"><div class="gov-art">${gMap([], {})}</div><div class="pad"><h3>Harta locurilor</h3><p class="muted">${Object.keys(G.places).length} de locuri din cărțile lui Samuel, de la Silo la Țiclag</p></div></a>
      <a class="card gov" href="#ghid-familii"><div class="gov-art fam-art">${gTree(G.trees[1].nodes.slice(0, 1))}</div><div class="pad"><h3>Familiile</h3><p class="muted">Casa lui Eli, casa lui Saul, casa lui Isai și fiii lui David</p></div></a>
      <a class="card gov" href="#ghid-familii"><div class="gov-art tl-art">${G.timeline.map(t => `<span><b>${esc(t[0])}</b></span>`).join("<i></i>")}</div><div class="pad"><h3>Linia timpului</h3><p class="muted">De la Eli la Solomon: cine conduce Israelul și când</p></div></a>
    </div>
    <p class="note">Notițele sunt din caietul de pregătire al categoriei și nu înlocuiesc Biblia. Citește întâi capitolul, apoi fișa. Rezumatele și desenele sunt făcute pentru această platformă.</p>
    ${foot()}</div>`;
  $$("#gchips button").forEach(b => b.onclick = () => { LS.set("tin_gcat", b.dataset.c); const y = scrollY; pageGhid(); window.scrollTo({top: y}); });
}
async function pageGhidCh(b, ch) {
  const B = G.books[b]; if (!B || ch < 1 || ch > B.ch) return go("#ghid", true);
  const cat = gCat(); if (!G.catBooks[cat].includes(b)) { const c2 = Object.keys(G.catBooks).find(k => G.catBooks[k].includes(b)); LS.set("tin_gcat", c2); }
  const c = CAT[gCat()], part = gPart(b, ch), key = `${b}-${ch}`, rd = gRead();
  renderNav("ghid"); topbar({back: "#ghid", title: `${esc(B.name)} ${B.ch > 1 ? ch : ""}`, sub: esc(B.t[ch - 1])});
  const tab = LS.get("tin_gtab", "ghid");
  content.innerHTML = `<div class="page fade">
    <section class="gch-hero ${["night", "sunset"].includes(gTheme(b, ch).time) ? "dk" : ""}">${gScene(b, ch, {h: 300})}<div class="gch-glyph">${glyph(chGlyph(b, ch))}</div><div class="gch-hero-in"><div class="eyebrow">${esc(B.name)} · ${esc(part[2])}</div><h1>${esc(B.t[ch - 1])}</h1><div class="gnum">${B.ch > 1 ? ch : ""}</div></div></section>
    <div class="card gsum"><p class="serif">${esc(B.s[ch - 1])}</p><div class="gsum-f"><span class="tag">${part[0] === part[1] ? `Cap. ${part[0]}` : `Cap. ${part[0]}–${part[1]}`}: ${esc(part[3])}</span><span class="tag" id="gvc">…</span><span class="sp"></span>
      ${(() => { const n = Math.min(10, chapPool(b, ch).length); return n ? `<button class="btn" id="gqz">${I.q}Verifică-te · ${n} întrebări</button>` : ""; })()}<button class="btn ghost noprint" id="gpr" title="Printează fișa">${I.dl}</button>
      <button class="btn ${rd[key] ? "" : "primary"}" id="gdone">${rd[key] ? `${I.check}Studiat` : "Marchează ca studiat"}</button></div></div>
    <div class="seg gtabs" id="gtabs"><button data-t="ghid" class="${tab === "ghid" ? "on" : ""}">Fișa capitolului</button><button data-t="text" class="${tab === "text" ? "on" : ""}">Textul biblic</button></div>
    <div id="gbody"><div class="card"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div>
    <div class="gnav">${ch > 1 ? `<a class="btn lg" href="#ghid-${b}-${ch - 1}">${I.back}${ch - 1}. ${esc(B.t[ch - 2])}</a>` : "<span></span>"}${ch < B.ch ? `<a class="btn lg primary" href="#ghid-${b}-${ch + 1}">${ch + 1}. ${esc(B.t[ch])}${I.next}</a>` : `<a class="btn lg primary" href="#ghid">Înapoi la ghid${I.next}</a>`}</div>
    ${foot()}</div>`;
  $("#gdone").onclick = () => { const r = gRead(); if (r[key]) delete r[key]; else { r[key] = Date.now(); markDay(); } LS.set("tin_gread", r); const btn = $("#gdone"); btn.className = "btn " + (r[key] ? "" : "primary"); btn.innerHTML = r[key] ? `${I.check}Studiat` : "Marchează ca studiat"; if (r[key]) toast("Capitol marcat ca studiat"); };
  $("#gqz") && ($("#gqz").onclick = () => startChapQuiz(b, ch));
  $("#gpr").onclick = () => window.print();
  $$("#gtabs button").forEach(x => x.onclick = () => { LS.set("tin_gtab", x.dataset.t); $$("#gtabs button").forEach(y => y.classList.toggle("on", y === x)); draw(); });
  let bib, notes;
  try { [bib, notes] = await Promise.all([gLoad("bib", b), gLoad("notes", G.notesFile[gCat()])]); }
  catch (e) { $("#gbody").innerHTML = `<div class="card empty">Ghidul nu se poate încărca acum. Verifică conexiunea la internet.</div>`; return; }
  if (CUR !== `#ghid-${b}-${ch}`) return;
  const verses = bib[ch - 1] || [], nts = notes[key] || [];
  $("#gvc").textContent = `${verses.length} versete`;
  const ppl = gPeople(b, verses), plc = gPlaces(verses), nums = gNumbers(verses);
  function draw() {
    const t = LS.get("tin_gtab", "ghid");
    if (t === "text") {
      $("#gbody").innerHTML = `<div class="card gtext"><div class="eyebrow" style="margin-bottom:14px">${esc(B.name)} ${B.ch > 1 ? ch : ""} · Biblia Cornilescu revizuită (VDC)</div>${verses.map((v, i) => `<p><sup>${i + 1}</sup>${esc(v)}</p>`).join("")}</div>`;
      return;
    }
    $("#gbody").innerHTML = `
      <div class="ginfo">
        ${ppl.length ? `<div class="card pad"><h3>Cine apare</h3><p class="muted gsmall">În câte versete este numit fiecare</p><div class="gppl">${ppl.slice(0, 10).map(p => `<span class="gp"><span class="av" style="background:${B.color}">${esc(p.n[0])}</span><b>${esc(p.n)}</b><small>${p.c}</small></span>`).join("")}</div></div>` : ""}
        ${plc.length ? `<div class="card pad gplc"><div><h3>Unde se petrece</h3><div class="gtags">${plc.map(p => `<span class="tag navy">${esc(p)}</span>`).join("")}</div></div><div class="gmini">${gMap(plc)}</div></div>` : ""}
        ${nums.length ? `<div class="card pad"><h3>Ce se numără</h3><p class="muted gsmall">Numerele din capitol, cu versetul</p><div class="gnums">${nums.map(x => `<span class="gnm"><b>${esc(x.t)}</b><small>v. ${x.v}</small></span>`).join("")}</div></div>` : ""}
      </div>
      <div class="sec-h"><div><h2>Notițele capitolului</h2><p>Din caietul de pregătire, categoria ${esc(c.name)}</p></div></div>
      ${nts.length ? `<div class="gnotes">${gNotesHtml(nts)}</div>` : `<div class="card empty">Pentru acest capitol caietul nu are notițe. Citește textul biblic.</div>`}
      ${chapPool(b, ch).length ? `<button class="card memo-band noprint" id="gqz2" style="width:100%;text-align:left;font:inherit;cursor:pointer"><span class="ic-tile" style="background:linear-gradient(145deg,var(--avatar-earth),var(--avatar-earth))">${I.q}</span><span class="grow"><span class="eyebrow">Pasul următor</span><b>Vezi ce ai reținut din capitol</b><span class="muted">Întrebări doar din acest capitol, cu răspunsul și referința pe loc.</span></span><span class="btn primary">Începe${I.next}</span></button>` : ""}`;
    $("#gqz2") && ($("#gqz2").onclick = () => startChapQuiz(b, ch));
  }
  draw();
}
function pageGhidMap() {
  renderNav("ghid"); topbar({back: "#ghid", title: "Harta locurilor", sub: "1 și 2 Samuel"});
  const pl = Object.keys(G.places);
  content.innerHTML = `<div class="page fade"><div class="hello"><div><div class="eyebrow">Pe lângă capitole</div><h1 style="margin-top:6px">Harta locurilor</h1><p class="lead">Apasă pe un loc ca să vezi capitolele în care apare. Pozițiile sunt aproximative, desenate pentru studiu.</p></div></div>
    <div class="gmapwrap"><div class="card gbigmap">${gMap(pl, {all: true})}</div><div class="card pad" id="gpl"><h3>Alege un loc</h3><div class="gtags" style="margin-top:12px">${pl.map(p => `<button class="tag navy gpb" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div><div id="gplr" style="margin-top:18px"></div></div></div>${foot()}</div>`;
  const show = async p => {
    $$(".gpb").forEach(x => x.classList.toggle("on", x.dataset.p === p));
    $$(".gbigmap .gm-p").forEach((g, i) => g.classList.toggle("on", pl[i] === p));
    const el = $("#gplr"); el.innerHTML = `<div class="skel"></div>`;
    try { const re = gNameRe(p), rows = [];
      for (const b of ["1sam", "2sam"]) { const bib = await gLoad("bib", b); bib.forEach((vs, i) => { const n = vs.filter(v => re.test(v)).length; if (n) rows.push({b, ch: i + 1, n}); }); }
      el.innerHTML = `<h3>${esc(p)}</h3><p class="muted gsmall">${rows.length ? `Apare în ${rows.length} ${rows.length === 1 ? "capitol" : "capitole"}` : "Nu apare cu acest nume în text"}</p>${rows.map(r => `<a class="row" href="#ghid-${r.b}-${r.ch}"><span class="rank">${r.ch}</span><span class="grow"><div class="t">${esc(G.books[r.b].name)} ${r.ch} · ${esc(G.books[r.b].t[r.ch - 1])}</div><div class="d">${r.n} ${r.n === 1 ? "verset" : "versete"}</div></span><span class="chev">${I.chev}</span></a>`).join("")}`;
    } catch (e) { el.innerHTML = `<div class="empty">Nu se poate încărca acum.</div>`; }
  };
  $$(".gpb").forEach(x => x.onclick = () => show(x.dataset.p));
  $$(".gbigmap .gm-p").forEach((g, i) => g.addEventListener("click", () => show(pl[i])));
}
function pageGhidFam() {
  renderNav("ghid"); topbar({back: "#ghid", title: "Familiile și linia timpului", sub: "1 și 2 Samuel"});
  content.innerHTML = `<div class="page fade"><div class="hello"><div><div class="eyebrow">Pe lângă capitole</div><h1 style="margin-top:6px">Familiile și linia timpului</h1><p class="lead">Cine cu cine se înrudește și cine conduce Israelul, pe rând.</p></div></div>
    <div class="card pad"><h3>Linia timpului</h3><div class="gtl">${G.timeline.map((t, i) => `<div class="gtl-i"><span class="gtl-d">${i + 1}</span><b>${esc(t[0])}</b><span>${esc(t[1])}</span><small>${esc(t[2])}</small></div>`).join("")}</div></div>
    ${G.trees.map(t => `<div class="card pad" style="margin-top:16px"><div class="eyebrow">${esc(t.ref)}</div><h3 style="margin-top:4px">${esc(t.title)}</h3><div class="hs"><div class="ftree-wrap">${gTree(t.nodes)}</div></div></div>`).join("")}
    ${foot()}</div>`;
}

/* ---------- Zile active și seria ---------- */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function markDay() { const d = LS.get("tin_days", []), t = dayKey(); if (!d.includes(t)) { d.push(t); if (d.length > 500) d.shift(); LS.set("tin_days", d); } }
function streak() {
  const s = new Set(LS.get("tin_days", [])), d = new Date(); let n = 0;
  if (!s.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (s.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return {n, today: s.has(dayKey())};
}
const daysWord = n => n === 1 ? "o zi" : `${n} ${n % 100 >= 20 || n % 100 === 0 ? "de " : ""}zile`;

/* ---------- Greșelile de recapitulat ---------- */
const wrongAll = () => LS.get("tin_wrong", {});
function wrongMark(id, ok) {
  if (!id) return; const w = wrongAll();
  if (ok) { if (w[id]) { w[id].ok = (w[id].ok || 0) + 1; if (w[id].ok >= 1) delete w[id]; } }
  else w[id] = {n: ((w[id] && w[id].n) || 0) + 1, at: Date.now(), ok: 0};
  LS.set("tin_wrong", w);
}
function bankById(id) { const [src, type] = id.split("."); try { return ((window.TIN.prep(src) || {})[type] || []).find(q => q.id === id); } catch (e) { return null; } }

/* ---------- Mini-test cu verificare pe loc ---------- */
const QZ = {list: [], idx: 0, res: [], st: {}};
function fromBank(q, R) {
  if (q.type === "tf") return {id: q.id, type: "tf", text: q.text, opts: ["Adevărat", "Fals"], cor: [q.ans ? 0 : 1], ref: q.ref, fix: q.fix};
  const order = shuffle([0, 1, 2], R), opts = order.map(i => q.opts[i]);
  return q.type === "mc" ? {id: q.id, type: "mc", text: q.text, opts, cor: [order.indexOf(0)], ref: q.ref}
    : {id: q.id, type: "ms", text: q.text, opts, cor: q.cor.map(c => order.indexOf(c)).sort(), ref: q.ref};
}
function runQuiz(o) { Object.assign(QZ, {attempt: newAttempt(), idx: 0, res: [], st: {}, start: Date.now()}, o); go("#qz"); }
const BOOK_SRC = b => (b === "1sam" || b === "2sam") ? "sam" : b;
function chapPool(b, ch) {
  const src = BOOK_SRC(b), P = window.TIN.prep(src), name = G.books[b].name;
  const all = [...P.tf, ...P.mc, ...P.ms], at = c => all.filter(q => { const m = String(q.ref).match(/^(.+?)\s+(\d+)/); return m && m[1] === name && +m[2] === c; });
  let pool = at(ch); if (pool.length < 6) pool = pool.concat(at(ch - 1), at(ch + 1));
  return pool;
}
function startChapQuiz(b, ch) {
  const R = rngFor("cq" + Date.now()), pool = shuffle(chapPool(b, ch), R).slice(0, 10);
  if (!pool.length) return toast("Încă nu sunt întrebări pentru acest capitol");
  runQuiz({kind: "chap", title: `${G.books[b].name} ${G.books[b].ch > 1 ? ch : ""}`.trim(), sub: "Verifică ce ai reținut", back: `#ghid-${b}-${ch}`, list: pool.map(q => fromBank(q, R)), meta: {b, ch}});
}
function startRecap() {
  const w = wrongAll(), ids = Object.keys(w).sort((a, b) => w[b].n - w[a].n || w[b].at - w[a].at).slice(0, 15), R = rngFor("rc" + Date.now());
  const list = ids.map(bankById).filter(Boolean).map(q => fromBank(q, R));
  if (!list.length) return toast("Nu ai greșeli de recapitulat. Bravo!");
  runQuiz({kind: "rec", title: "Recapitularea greșelilor", sub: `${list.length} întrebări`, back: "#acasa", list: shuffle(list, R)});
}
function pageQuiz() {
  if (!QZ.list.length) return go("#acasa", true);
  document.body.classList.add("testing"); renderNav(QZ.kind === "chap" ? "ghid" : "home");
  topbar({back: QZ.back, title: esc(QZ.title), sub: esc(QZ.sub)});
  content.innerHTML = `<div class="tw" id="tw"></div>`; drawQuiz();
}
function drawQuiz() {
  if (QZ.idx >= QZ.list.length) return quizEnd();
  const q = QZ.list[QZ.idx], st = QZ.st, n = QZ.list.length, L = "ABCDE";
  const chk = st.chk, sel = st.sel || [];
  const ok = chk && sel.length === q.cor.length && sel.every(x => q.cor.includes(x));
  const cls = i => chk ? (q.cor.includes(i) ? "right" : sel.includes(i) ? "wrong" : "") : sel.includes(i) ? "on" : "";
  const body = q.type === "tf"
    ? `<div class="qt">${esc(q.text)}</div><div class="tf ${chk ? "locked" : ""}">${q.opts.map((o, i) => `<button class="ans ${cls(i)}" data-i="${i}"><span class="k sq">${o[0]}</span>${o}</button>`).join("")}</div>`
    : `<div class="qt">${esc(q.text)}</div>${q.type === "ms" ? `<div class="qhint">Pot fi 0, 1, 2 sau 3 răspunsuri corecte. Bifează-le pe toate, apoi verifică.</div>` : ""}
      <div class="answers ${chk ? "locked" : ""}">${q.opts.map((o, i) => `<button class="ans ${cls(i)}" data-i="${i}"><span class="k ${q.type === "ms" ? "sq" : ""}">${L[i]}</span><span class="lab">${esc(o)}</span></button>`).join("")}</div>`;
  const exp = chk ? `<div class="explain ${ok ? "ok" : "bad"}"><span class="ico">${ok ? I.check : I.x}</span><div><b>${ok ? "Corect" : "Greșit"}</b>
      ${ok ? "" : `<div>Răspunsul corect: <b style="display:inline">${esc(q.cor.length ? q.cor.map(i => q.opts[i]).join(", ") : "niciunul")}</b></div>`}
      ${q.type === "tf" && q.cor[0] === 1 && q.fix ? `<div class="s">${esc(q.fix)}</div>` : ""}<div class="ref" style="margin-top:6px">${I.book}${esc(q.ref)}</div></div></div>` : "";
  const btn = chk ? `<button class="btn lg primary" id="nx">${QZ.idx === n - 1 ? "Vezi rezultatul" : "Următoarea"}${I.next}</button>` : q.type === "ms" ? `<button class="btn lg primary" id="ck">Verifică</button>` : "";
  $("#tw").innerHTML = `<div class="tbar"><div class="segs"><div class="cur"><i style="width:${QZ.idx / n * 100}%"></i></div></div><span class="cnt">${QZ.idx + 1}/${n}</span>${QZ.kind === "duel" ? `<span class="timer" id="tmr">${I.clock}${fmt(Math.floor((Date.now() - QZ.start) / 1000))}</span>` : ""}</div>
    <div class="secl"><span class="tag ${QZ.kind === "rec" ? "burg" : "navy"}">${QZ.kind === "rec" ? "Recapitulare" : QZ.kind === "duel" ? "Duel" : QZ.kind === "cine" ? "Cine a zis?" : "Verifică-te"}</span><span class="tag">${QZ.kind === "cine" ? "Alege cine a spus" : q.type === "tf" ? "Adevărat sau fals" : q.type === "mc" ? "Alegere unică" : "Alegere multiplă"}</span></div>
    <div class="card qcard ${QZ.kind === "cine" ? "cine" : ""} ${st.drawn ? "" : "fade"}" id="qc">${body}${exp}${chk && ok ? village.deposit(1, true) : ""}</div><div class="navbtns"><span class="sp"></span>${btn}</div>`;
  st.drawn = true;
  const check = () => { st.chk = true; const s = st.sel || [], good = s.length === q.cor.length && s.every(x => q.cor.includes(x)); QZ.res[QZ.idx] = good; talents.credit(QZ.attempt, QZ.res.filter(Boolean).length); if (QZ.kind !== "duel") wrongMark(q.id, good); drawQuiz(); };
  if (!chk) $$("#qc .ans").forEach(b => b.onclick = () => { const i = +b.dataset.i;
    if (q.type === "ms") { const s = (st.sel || []).slice(), j = s.indexOf(i); j >= 0 ? s.splice(j, 1) : s.push(i); st.sel = s; drawQuiz(); }
    else { st.sel = [i]; check(); } });
  $("#ck") && ($("#ck").onclick = check);
  $("#nx") && ($("#nx").onclick = () => { QZ.idx++; QZ.st = {}; drawQuiz(); window.scrollTo({top: 0}); });
}
let QZT = null;
function quizEnd() {
  markDay();
  const ok = QZ.res.filter(Boolean).length, n = QZ.list.length, pct = Math.round(ok / n * 100), secs = Math.round((Date.now() - QZ.start) / 1000);
  if (QZ.kind === "chap" && ok === n && n >= 5) LS.set("tin_f_qz", true);
  if (QZ.kind === "rec" && !Object.keys(wrongAll()).length) LS.set("tin_f_rec", true);
  if (QZ.kind === "duel") LS.set("tin_f_duel", true);
  if (QZ.kind === "cine" && ok === n) LS.set("tin_f_cine", true);
  setTimeout(checkBadges, 900);
  if (QZ.kind === "duel") return duelEnd(ok, secs);
  const [m1, m2] = message(pct), wrong = QZ.list.filter((_, i) => !QZ.res[i]);
  $("#tw").innerHTML = `<div class="card qcard fade" style="text-align:center"><div class="eyebrow">${esc(QZ.title)}</div><h1 style="margin:10px 0 4px">${m1}</h1>
      <p class="muted" style="font-size:16px;margin:0">${ok} din ${n} răspunsuri corecte. ${esc(m2)}</p>
      <div class="acts" style="justify-content:center;margin-top:24px"><a class="btn lg" href="${QZ.back}">Înapoi</a><button class="btn lg primary" id="again">${I.redo}Alte întrebări</button></div></div>
    ${village.result(ok, false)}
    ${wrong.length ? `<div class="sec-h"><div><h2>De reținut</h2><p>Întrebările greșite intră la „Recapitularea greșelilor”, pe pagina principală.</p></div></div>
      <div class="card">${wrong.map(q => `<div class="rv"><div class="t" style="font-weight:600">${esc(q.text)}</div><div style="margin-top:6px;color:var(--ok);font-weight:600">${esc(q.cor.length ? q.cor.map(i => q.opts[i]).join(", ") : "niciunul")}</div><div class="ref" style="margin-top:6px">${I.book}${esc(q.ref)}</div></div>`).join("")}</div>` : ""}`;
  if (pct >= 90) confetti();
  $("#again").onclick = () => QZ.kind === "chap" ? startChapQuiz(QZ.meta.b, QZ.meta.ch) : QZ.kind === "cine" ? startCine() : startRecap();
}

/* ---------- Duel ---------- */
const duelEnc = o => [...new TextEncoder().encode([o.s, o.c, o.n, o.p ?? "", o.t ?? ""].join("|"))].map(x => x.toString(16).padStart(2, "0")).join("");
function duelDec(h) { try { const a = new TextDecoder().decode(new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)))).split("|"); if (!CAT[a[1]]) return null; return {s: a[0], c: a[1], n: a[2], p: a[3] === "" ? null : +a[3], t: a[4] === "" ? null : +a[4]}; } catch (e) { return null; } }
function duelQs(seed, cat) {
  const R = rngFor(`duel:${seed}:${cat}`), c = CAT[cat], sam = window.TIN.prep("sam"), nt = window.TIN.prep(c.nt), okD = q => q.w < 5 && q.d <= c.maxD + 1;
  const pick = (arr, k) => shuffle(arr.filter(okD), R).slice(0, k);
  return shuffle([...pick([...sam.tf, ...sam.mc], 7), ...pick([...nt.tf, ...nt.mc], 3)], R).map(q => fromBank(q, R));
}
let DUEL = null;
function pageDuel(hex) {
  renderNav("home"); topbar({back: "#acasa", title: "Duel biblic", sub: "10 întrebări, aceleași pentru amândoi"});
  const ch = hex ? duelDec(hex) : null, cat = ch ? ch.c : (prefCat() || "c45"), c = CAT[cat];
  content.innerHTML = `<div class="page narrow fade">
    <section class="hero duel-hero">${ART}<div style="position:relative">
      <div class="eyebrow">${ch && ch.p != null ? "Ai fost provocat" : "Duel biblic"}</div>
      <h2>${ch && ch.p != null ? `${esc(ch.n || "Un prieten")} te provoacă!` : "Provoacă un prieten"}</h2>
      <p>${ch && ch.p != null ? `A răspuns corect la <b>${ch.p} din 10</b> întrebări în ${fmt(ch.t)}. Primești exact aceleași întrebări. Poți mai bine?` : "Răspunzi la 10 întrebări, apoi trimiți linkul pe WhatsApp. Celălalt primește exact aceleași întrebări și vedeți cine a câștigat."}</p>
      <div class="acts"><button class="btn white lg" id="dGo">${I.play}${ch && ch.p != null ? "Primesc provocarea" : "Începe duelul"}</button></div></div></section>
    <div class="card pad" style="margin-top:16px"><label class="lbl" for="dn" style="margin-top:0">Numele tău</label><input class="field" id="dn" maxlength="40" placeholder="ex. Maria" value="${esc(S.name)}">
      <div class="lbl">Categoria întrebărilor</div>${ch ? `<div class="tag navy">${esc(c.name)}</div>` : `<div class="chips" id="dch">${CATS.map(x => `<button class="${x.id === cat ? "on" : ""}" data-c="${x.id}">${esc(x.short)}</button>`).join("")}</div>`}</div>
    ${foot()}</div>`;
  let selCat = cat;
  $$("#dch button").forEach(b => b.onclick = () => { selCat = b.dataset.c; $$("#dch button").forEach(x => x.classList.toggle("on", x === b)); });
  $("#dGo").onclick = () => { const nm = normName($("#dn").value); if (nm.length < 2) { toast("Scrie-ți numele, ca să apară în duel"); $("#dn").focus(); return; }
    S.name = nm; LS.set("tin_name", nm);
    const seed = ch ? ch.s : String(Date.now() % 1e8);
    DUEL = {seed, cat: ch ? ch.c : selCat, rival: ch && ch.p != null ? ch : null};
    runQuiz({kind: "duel", title: "Duel biblic", sub: CAT[DUEL.cat].name, back: "#duel", list: duelQs(seed, DUEL.cat)}); };
}
function duelEnd(ok, secs) {
  const D = DUEL || {}, me = S.name, r = D.rival;
  const link = `${location.origin}/#duel-${duelEnc({s: D.seed, c: D.cat, n: me, p: ok, t: secs})}`;
  let verdict = "";
  if (r) { const win = ok > r.p || (ok === r.p && secs < r.t), tie = ok === r.p && secs === r.t;
    verdict = tie ? "Egalitate perfectă!" : win ? `Ai câștigat duelul cu ${esc(r.n)}!` : `${esc(r.n)} a câștigat de data aceasta`; if (win) confetti(); }
  $("#tw").innerHTML = `<div class="card qcard fade" style="text-align:center"><div class="eyebrow">Duel · ${esc(CAT[D.cat].name)}</div>
    <h1 style="margin:10px 0 6px">${r ? verdict : `${ok} din 10!`}</h1>
    ${village.result(ok, false)}
    ${r ? `<div class="duel-vs"><div><b>${esc(me)}</b><span>${ok}/10</span><small>${fmt(secs)}</small></div><i>vs</i><div><b>${esc(r.n)}</b><span>${r.p}/10</span><small>${fmt(r.t)}</small></div></div>`
      : `<p class="muted" style="font-size:16px;margin:0">Timp: ${fmt(secs)}. Acum trimite provocarea cuiva!</p>`}
    <div class="duel-share"><button class="btn primary lg" id="dwa">${I.msg}${r ? "Trimite răspunsul pe WhatsApp" : "Trimite pe WhatsApp"}</button><button class="btn lg" id="dcp">${I.link}Copiază linkul</button></div>
    <div class="acts" style="justify-content:center;margin-top:12px"><a class="btn ghost" href="#duel">Duel nou</a></div></div>`;
  const text = r ? `Am primit provocarea ta: ${ok}/10 în ${fmt(secs)} (tu: ${r.p}/10). Încearcă din nou aceleași întrebări:` : `${me} te provoacă la un duel biblic Talantul în Negoț: ${ok} din 10 în ${fmt(secs)}. Poți mai bine?`;
  $("#dwa").onclick = () => { const u = "https://wa.me/?text=" + encodeURIComponent(text + " " + link); const w = window.open(u, "_blank"); if (!w) location.href = u; };
  $("#dcp").onclick = () => copy(text + " " + link, "Link copiat");
}

/* ---------- Planul de citire ---------- */
const PLAN_END = [["2027-03-13", "Cu o săptămână înainte de faza pe biserică (20 martie)"], ["2027-03-19", "Până la faza pe biserică (20 martie)"], ["2027-02-28", "Până la sfârșitul lui februarie"], ["2027-01-31", "Până la sfârșitul lui ianuarie"]];
function planList(cat) {
  const bs = G.catBooks[cat], sam = [], nt = [];
  bs.forEach(b => { for (let i = 1; i <= G.books[b].ch; i++) (b === "1sam" || b === "2sam" ? sam : nt).push({b, ch: i}); });
  const out = [], step = sam.length / (nt.length + 1); let j = 0;
  sam.forEach((x, i) => { out.push(x); if (j < nt.length && i + 1 >= Math.round(step * (j + 1))) out.push(nt[j++]); });
  while (j < nt.length) out.push(nt[j++]);
  return out;
}
const dParse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
function planGet() {
  const cat = prefCat() || gCat(); let p = LS.get("tin_plan", null);
  if (!p) return {cat, active: false};
  const list = planList(p.cat), st = dParse(p.start), en = dParse(p.end), days = Math.max(1, Math.round((en - st) / 864e5) + 1);
  const rd = gRead(), today = Math.floor((dParse(dayKey()) - st) / 864e5);
  const sched = list.map((x, i) => ({...x, day: Math.floor(i * days / list.length), done: !!rd[`${x.b}-${x.ch}`]}));
  const due = sched.filter(x => !x.done && x.day <= today), next = sched.find(x => !x.done);
  return {...p, active: true, list: sched, days, today, due, next, done: sched.filter(x => x.done).length};
}
const dLabel = (p, day) => { const d = dParse(p.start); d.setDate(d.getDate() + day); return d.toLocaleDateString("ro-RO", {weekday: "short", day: "numeric", month: "short"}); };
function planCardHtml() {
  const P = planGet(), sk = streak();
  if (!P.active) return `<a class="card plan-card" href="#plan"><span class="ic-tile" style="background:linear-gradient(145deg,var(--avatar-ochre),var(--avatar-umber))">${I.book}</span><span class="grow"><span class="eyebrow">Plan de citire</span><b>Citește toată bibliografia până la concurs</b><span class="muted">Îți împărțim capitolele pe zile până la faza pe biserică. Câteva minute pe zi.</span></span><span class="btn primary">Fă-mi planul${I.next}</span></a>`;
  const today = P.due.slice(0, 3), x = P.next;
  return `<div class="card plan-card on"><div class="plan-top"><div><span class="eyebrow">Planul tău de azi</span><b>${P.due.length ? `${P.due.length === 1 ? "Un capitol" : P.due.length + " capitole"} de citit${P.due.length > 3 ? " (ai rămas puțin în urmă)" : ""}` : x ? "Ești la zi!" : "Ai citit tot!"}</b></div>
      <div class="streak ${sk.today ? "on" : ""}"><span aria-hidden="true">${glyph("flame")}</span><b>${sk.n}</b><small>${sk.n === 1 ? "zi" : "zile"} la rând</small></div></div>
    <div class="plan-items">${(today.length ? today : x ? [x] : []).map(y => `<a class="gch" href="#ghid-${y.b}-${y.ch}"><span class="n">${y.ch}</span><span class="gi" style="color:${G.books[y.b].color}">${glyph(chGlyph(y.b, y.ch))}</span><span class="tt">${esc(G.books[y.b].name)} ${G.books[y.b].ch > 1 ? y.ch : ""} · ${esc(G.books[y.b].t[y.ch - 1])}</span><span class="chev">${I.chev}</span></a>`).join("")}</div>
    <div class="plan-f"><span class="tr"><i style="width:${P.done / P.list.length * 100}%"></i></span><span class="muted">${P.done} din ${P.list.length} capitole</span><a href="#plan">Tot planul</a></div></div>`;
}
function pagePlan() {
  renderNav("home"); topbar({back: "#acasa", title: "Plan de citire", sub: "Până la concurs"});
  const P = planGet(), sk = streak();
  if (!P.active) {
    let cat = P.cat, end = PLAN_END[0][0];
    content.innerHTML = `<div class="page narrow fade"><div class="hello"><div><div class="eyebrow">Plan de citire</div><h1 style="margin-top:6px">Toată bibliografia, pe zile</h1><p class="lead">Alege categoria și până când vrei să termini. Capitolele se împart pe zile, iar cartea din Noul Testament se intercalează printre capitolele din Samuel. Când marchezi un capitol ca studiat în ghid, se bifează și aici.</p></div></div>
      <div class="card pad"><div class="lbl" style="margin-top:0">Categoria</div>${catChips(cat)}
        <div class="lbl">Termin până</div>${PLAN_END.map((e, i) => `<label class="opt-row ${i === 0 ? "on" : ""}"><input type="radio" name="pe" value="${e[0]}" ${i === 0 ? "checked" : ""}><div><b>${new Date(e[0]).toLocaleDateString("ro-RO", {day: "numeric", month: "long", year: "numeric"})}</b><span>${e[1]}</span></div></label>`).join("")}
        <div class="acts"><button class="btn primary lg" id="pGo">${I.play}Pornește planul</button></div></div>${foot()}</div>`;
    $$("#gchips button").forEach(b => b.onclick = () => { cat = b.dataset.c; $$("#gchips button").forEach(x => x.classList.toggle("on", x === b)); });
    $$('input[name="pe"]').forEach(r => r.onchange = () => { end = r.value; $$(".opt-row").forEach(o => o.classList.toggle("on", $("input", o).checked)); });
    $("#pGo").onclick = () => { LS.set("tin_plan", {cat, start: dayKey(), end}); LS.set("tin_gcat", cat); LS.set("tin_cat", cat); toast("Planul a pornit. Spor la citit!"); pagePlan(); };
    return;
  }
  const weeks = []; P.list.forEach(x => { const w = Math.floor(x.day / 7); (weeks[w] = weeks[w] || []).push(x); });
  content.innerHTML = `<div class="page narrow fade">
    <div class="hello"><div><div class="eyebrow">Plan de citire · ${esc(CAT[P.cat].name)}</div><h1 style="margin-top:6px">${P.done} din ${P.list.length} capitole</h1><p class="lead">Până pe ${new Date(P.end).toLocaleDateString("ro-RO", {day: "numeric", month: "long"})}. ${P.due.length ? `Azi ai de citit ${P.due.length === 1 ? "un capitol" : P.due.length + " capitole"}.` : "Ești la zi."}</p></div>
      <div class="streak big ${sk.today ? "on" : ""}"><span aria-hidden="true">${glyph("flame")}</span><b>${sk.n}</b><small>${sk.n === 1 ? "zi" : "zile"} la rând</small></div></div>
    <div class="plan-bar"><i style="width:${P.done / P.list.length * 100}%"></i><b style="left:${Math.min(100, Math.max(0, (P.today + .5) / P.days * 100))}%" title="azi"></b></div>
    ${weeks.map((w, i) => w ? `<div class="sec-h" style="margin-top:22px"><div><h2 style="font-size:17px">Săptămâna ${i + 1}</h2><p>${dLabel(P, i * 7)} – ${dLabel(P, Math.min(P.days - 1, i * 7 + 6))}</p></div></div>
      <div class="card">${w.map(x => { const late = !x.done && x.day < P.today, now = !x.done && x.day === P.today;
        return `<a class="row" href="#ghid-${x.b}-${x.ch}"><span class="rank ${x.done ? "r1" : ""}">${x.done ? "✓" : x.ch}</span><span class="grow"><div class="t">${esc(G.books[x.b].name)} ${G.books[x.b].ch > 1 ? x.ch : ""} · ${esc(G.books[x.b].t[x.ch - 1])}</div><div class="d">${dLabel(P, x.day)}</div></span>${x.done ? `<span class="tag" style="background:var(--ok-t);color:var(--ok)">citit</span>` : now ? `<span class="tag burg">azi</span>` : late ? `<span class="tag" style="background:var(--bad-t);color:var(--bad)">de recuperat</span>` : ""}</a>`; }).join("")}</div>` : "").join("")}
    <div style="text-align:center;margin-top:24px"><button class="btn ghost" id="pRs">Schimbă planul</button></div>${foot()}</div>`;
  $("#pRs").onclick = () => { const sh = sheet(`<h3>Faci alt plan?</h3><p class="muted" style="margin:6px 0 0;font-size:15px">Capitolele citite rămân bifate. Se schimbă doar împărțirea pe zile.</p><div class="acts"><button class="btn" id="no">Renunț</button><button class="btn primary" id="yes">Plan nou</button></div>`, {center: true});
    $("#no", sh.el).onclick = sh.close; $("#yes", sh.el).onclick = () => { sh.close(); LS.del("tin_plan"); pagePlan(); }; };
}

/* ---------- Grupa (biserica) ---------- */
const myGrp = () => "";
const grpField = () => "";
const readGrp = () => "";
const ago = t => { if (!t) return "–"; const m = Math.round((Date.now() - new Date(t)) / 6e4); if (m < 60) return m <= 1 ? "acum" : `acum ${m} min`; const h = Math.round(m / 60); if (h < 24) return `acum ${h} ${h === 1 ? "oră" : "ore"}`; const d = Math.round(h / 24); return d === 1 ? "ieri" : `acum ${d} zile`; };
function pageGroup() {
  renderNav("group"); topbar({title: "Cine s-a pregătit", sub: C.church});
  content.innerHTML = `<div class="page fade">
    <div class="hello"><div><div class="eyebrow">${esc(C.church)}</div><h1 style="margin-top:6px">Cine s-a pregătit</h1><p class="lead">Toți cei care și-au scris numele la un test sau la memorare: categoria, testele făcute, punctele și când au intrat ultima dată.</p></div></div>
    <div id="gbody2"><div class="card"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div>${foot()}</div>`;
  API.rpc("get_members").then(rows => {
    const el = $("#gbody2"); if (!el) return;
    if (!rows.length) { el.innerHTML = `<div class="card empty">Nimeni nu a trimis încă un rezultat. Primul test cu numele scris va apărea aici.</div>`; return; }
    const wk = rows.filter(r => r.last_at && Date.now() - new Date(r.last_at) < 7 * 864e5).length, tt = rows.reduce((a, r) => a + +r.tests, 0), mt = rows.reduce((a, r) => a + +r.memo_done, 0);
    el.innerHTML = `<div class="grid g4 stats"><div class="card stat"><div class="k">${I.home}Participanți</div><b>${rows.length}</b><small>cu numele scris</small></div>
      <div class="card stat"><div class="k">${I.check}Activi</div><b>${wk}</b><small>în ultimele 7 zile</small></div>
      <div class="card stat"><div class="k">${I.grid}Teste</div><b>${tt}</b><small>teste diferite făcute</small></div>
      <div class="card stat"><div class="k">${I.quote}Memorare</div><b>${mt}</b><small>exerciții Apocalipsa</small></div></div>
      <div class="card hs" style="margin-top:16px"><div class="hs-in"><table class="gtab"><thead><tr><th>Nume</th><th>Categoria</th><th>Teste</th><th>Puncte</th><th>Media</th><th>Memorare</th><th>Ultima dată</th></tr></thead><tbody>
      ${rows.map(r => { const me = S.name && nameKey(S.name) === nameKey(r.name), cats = (r.cats || "").split(",").filter(Boolean).map(c => CAT[c] ? `<span class="dot"></span>${esc(CAT[c].short)}` : "").join(" ");
        const old = !r.last_at || Date.now() - new Date(r.last_at) > 14 * 864e5;
        return `<tr class="${me ? "me" : ""}"><td><span class="tdn">${avPh(r.name)}<b>${esc(r.name)}</b></span></td><td>${cats || "–"}</td><td>${r.tests}</td><td>${r.total}</td><td>${r.avg_score != null ? Number(r.avg_score).toLocaleString("ro-RO") : "–"}</td><td>${r.memo_done ? `${r.memo_total} p` : "–"}</td><td class="${old ? "old" : ""}">${ago(r.last_at)}</td></tr>`; }).join("")}</tbody></table></div></div>
      <p class="note">Cei care nu au mai intrat de două săptămâni apar cu roșu, ca să știi pe cine să încurajezi.</p>`;
  }).catch(() => { const el = $("#gbody2"); if (el) el.innerHTML = errBox; });
}

/* ---------- Test pentru tipărit ---------- */
function pagePrint(catId, n) {
  const c = CAT[catId]; if (!c || n < 1 || n > c.tests) return go("#acasa", true);
  const {T, items} = makeSession(catId, n), L = "abc", Lu = "ABCDE";
  renderNav(catId); topbar({back: examBack(catId,n,false), title: `${examName(T)} de tipărit`, sub: esc(c.name)});
  let q = 0;
  const sec = k => items.filter(i => i.sec === k);
  const head = (r, t, p) => `<h3 class="pr-h">${r}. ${t} <small>${p}</small></h3>`;
  const html = `
    <div class="pr-paper"><div class="pr-top"><div><b>Talantul în Negoț 2027</b> · ${esc(c.name)} · ${esc(examName(T))}</div><div>Nume: ______________________ &nbsp; Punctaj: ____ / 100</div></div>
    <p class="pr-i">60 de minute. Citește cu atenție fiecare întrebare. ${esc(T.title)}</p>
    ${head("I", "Adevărat sau fals", "10 × 2 p")}${sec("tf").map(it => `<div class="pr-q"><span class="pr-n">${++q}.</span><span class="pr-box">A</span><span class="pr-box">F</span> ${esc(it.q.text)}</div>`).join("")}
    ${head("II", "Alegere unică", "10 × 4 p")}${sec("mc").map(it => `<div class="pr-q"><span class="pr-n">${++q}.</span>${esc(it.q.text)}<div class="pr-o">${it.order.map((oi, i) => `<span>${L[i]}) ${esc(it.q.opts[oi])}</span>`).join("")}</div></div>`).join("")}
    ${head("III", "Potrivește", "5 × 2 p")}${sec("mt").map(it => `<div class="pr-q"><span class="pr-n">${++q}.</span>${esc(it.q.text)}<div class="pr-mt"><div>${it.q.pairs.map((p, i) => `<div>${i + 1}. ${esc(p[0])} <span class="pr-line">___</span></div>`).join("")}</div><div>${it.rorder.map((pi, k) => `<div>${Lu[k]}. ${esc(it.q.pairs[pi][1])}</div>`).join("")}</div></div></div>`).join("")}
    ${head("IV", "Alegere multiplă (0–3 răspunsuri corecte)", "3 × 5 p")}${sec("ms").map(it => `<div class="pr-q"><span class="pr-n">${++q}.</span>${esc(it.q.text)}<div class="pr-o">${it.order.map((oi, i) => `<span>☐ ${L[i]}) ${esc(it.q.opts[oi])}</span>`).join("")}</div></div>`).join("")}
    ${head("V", "Ordonează versetul", "3 × 5 p")}${sec("or").map(it => `<div class="pr-q"><span class="pr-n">${++q}.</span>${esc(it.q.ref)}<div class="pr-or">${it.order.map((pi, k) => `<span><b>${Lu[k] || k + 1}</b> ${esc(it.parts[pi])}</span>`).join("")}</div><div class="pr-i">Ordinea: ____________________</div></div>`).join("")}
    </div>
    <div class="pr-paper pr-key"><h3 class="pr-h">Răspunsuri · ${esc(examName(T))}, ${esc(c.name)}</h3>
    ${(() => { let k = 0; const out = [];
      sec("tf").forEach(it => out.push(`${++k}. ${it.q.ans ? "A" : "F"}`));
      sec("mc").forEach(it => out.push(`${++k}. ${L[it.correct]}`));
      sec("mt").forEach(it => out.push(`${++k}. ${it.correct.map((p, i) => `${i + 1}–${Lu[p]}`).join(", ")}`));
      sec("ms").forEach(it => out.push(`${++k}. ${it.correct.length ? it.correct.map(i => L[i]).join(", ") : "niciunul"}`));
      sec("or").forEach(it => out.push(`${++k}. ${it.parts.map((_, i) => Lu[it.order.indexOf(i)] || it.order.indexOf(i) + 1).join(" ")}`));
      return `<div class="pr-keys">${out.map(x => `<span>${x}</span>`).join("")}</div>`; })()}</div>`;
  content.innerHTML = `<div class="page fade"><div class="pr-bar noprint"><p class="muted" style="margin:0">Foaia de test și, pe pagina următoare, răspunsurile. Pe telefon poți alege „Salvează ca PDF”.</p><button class="btn primary" id="prB">${I.dl}Printează / PDF</button></div>${html}</div>`;
  $("#prB").onclick = () => window.print();
}

/* ---------- Desene: simboluri biblice (desenate pentru platformă) ---------- */
const GL = {
  ark: '<rect x="14" y="30" width="36" height="20" rx="2"/><path d="M10 30h44M18 30l-4-8M46 30l4-8M14 22c6-4 10-4 18 0 8-4 12-4 18 0"/><path d="M14 50l-4 6M50 50l4 6"/>',
  crown: '<path d="M10 46l4-24 12 12 6-18 6 18 12-12 4 24z"/><path d="M10 52h44"/><circle cx="32" cy="14" r="2.5"/>',
  harp: '<path d="M18 54V12c14 2 26 12 30 26l-6 16z"/><path d="M24 16v36M30 19v34M36 24v29M42 32v20"/>',
  sling: '<circle cx="44" cy="22" r="6"/><path d="M8 50c8-4 16-14 22-22 4-5 8-8 14-6M30 28c-2 10-8 20-16 24"/>',
  tent: '<path d="M6 52L32 14l26 38z"/><path d="M32 14v38M24 52l8-14 8 14"/>',
  scroll: '<rect x="14" y="14" width="36" height="36" rx="3"/><path d="M10 14h8M46 50h8M20 24h24M20 31h24M20 38h18"/>',
  lamp: '<path d="M14 40c6 6 22 6 32 0l4-6H18z"/><path d="M50 34c4 0 6-2 6-4M24 34c0-8 8-10 6-20 6 6 8 12 4 20"/>',
  sword: '<path d="M32 6v38M24 44h16M32 44v12M28 56h8"/><path d="M28 10l4-4 4 4"/>',
  spear: '<path d="M10 54L48 16M48 16l6-8-8 2z"/><path d="M40 40c0 6 4 12 10 12s8-6 6-12z"/>',
  cave: '<path d="M4 54c4-26 14-40 28-40s24 14 28 40z"/><path d="M20 54c0-12 6-20 12-20s12 8 12 20"/>',
  altar: '<rect x="16" y="32" width="32" height="20"/><path d="M12 32h40M22 24c2-6 6-8 4-14 6 4 8 10 6 14M36 26c2-4 4-6 2-10 4 3 5 7 4 10"/>',
  dove: '<path d="M8 34c10-2 16-8 20-16 2 8 8 12 16 12l12-6-6 10c-6 10-18 14-30 10z"/><path d="M28 18c-4-4-10-6-16-4"/>',
  heart: '<path d="M32 52S10 38 10 24a10 10 0 0 1 22-4 10 10 0 0 1 22 4c0 14-22 28-22 28z"/>',
  anchor: '<circle cx="32" cy="12" r="5"/><path d="M32 17v36M22 26h20M12 38c2 10 10 15 20 15s18-5 20-15M12 38l-4 4M52 38l4 4"/>',
  cross: '<path d="M32 6v50M18 20h28"/>',
  key: '<circle cx="20" cy="22" r="10"/><path d="M28 28l24 24M42 42l6-6M48 48l6-6"/>',
  oil: '<path d="M24 10h16M26 10v8c-8 4-12 12-12 20 0 10 8 16 18 16s18-6 18-16c0-8-4-16-12-20v-8"/><path d="M32 30c-4 6-4 10 0 12 4-2 4-6 0-12z"/>',
  bread: '<ellipse cx="32" cy="36" rx="24" ry="12"/><path d="M18 32c2-4 4-6 6-6M30 30c2-4 4-6 6-6M42 32c2-4 4-6 6-6"/>',
  shield: '<path d="M32 6l20 8v14c0 14-10 22-20 28-10-6-20-14-20-28V14z"/><path d="M32 6v50"/>',
  water: '<path d="M32 8c-10 14-16 22-16 30a16 16 0 0 0 32 0c0-8-6-16-16-30z"/><path d="M24 40c0 4 4 8 8 8"/>',
  star: '<path d="M32 6l7 16 17 2-13 12 4 17-15-9-15 9 4-17L8 24l17-2z"/>',
  flame: '<path d="M32 56c-12 0-18-8-18-18 0-12 12-18 10-32 8 6 12 12 12 20 4-4 4-8 4-12 6 6 8 14 8 24 0 10-6 18-16 18z"/>',
  book: '<path d="M8 14c8-4 16-4 24 2 8-6 16-6 24-2v38c-8-4-16-4-24 2-8-6-16-6-24-2z"/><path d="M32 16v38"/>',
  run: '<circle cx="38" cy="10" r="5"/><path d="M34 18l-8 14 10 6-4 16M26 32l-10 2M34 22l10 8 8-2M36 38l10 6"/>',
  trumpet: '<path d="M8 28h30l14-10v28L38 36H8z"/><path d="M16 36v8"/>',
  eye: '<path d="M4 32c8-12 18-18 28-18s20 6 28 18c-8 12-18 18-28 18S12 44 4 32z"/><circle cx="32" cy="32" r="8"/>'
};
const glyph = (k, cls = "") => `<svg class="glyph ${cls}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GL[k] || GL.book}</svg>`;
const CH_GLYPH = {
  "1sam": ["altar", "harp", "lamp", "ark", "ark", "ark", "altar", "crown", "key", "oil", "sword", "trumpet", "altar", "sword", "sword", "oil", "sling", "heart", "spear", "run", "bread", "cave", "shield", "cave", "bread", "spear", "tent", "eye", "tent", "flame", "shield"],
  "2sam": ["harp", "crown", "sword", "sword", "crown", "ark", "star", "shield", "bread", "shield", "eye", "lamp", "run", "key", "run", "dove", "water", "tent", "water", "trumpet", "water", "harp", "water", "altar"],
  "iuda": ["shield"], "petru1": ["anchor", "key", "dove", "flame", "crown"], "filipeni": ["heart", "cross", "run", "star"],
  "galateni": ["scroll", "book", "cross", "heart", "dove", "bread"], "evrei": ["crown", "star", "tent", "key", "altar", "anchor", "crown", "scroll", "tent", "cross", "flame", "run", "heart"]
};
const chGlyph = (b, ch) => (CH_GLYPH[b] || [])[ch - 1] || "book";

/* ---------- Insigne ---------- */
function bestStreak() { const d = LS.get("tin_days", []).slice().sort(); let best = 0, cur = 0, prev = null;
  d.forEach(k => { const t = dParse(k); cur = prev && Math.round((t - prev) / 864e5) === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = t; }); return best; }
const BADGES = [
  {k: "start", g: "star", c: "var(--avatar-ochre)", n: "Primul pas", d: "Termină primul test", t: s => s.tests >= 1},
  {k: "t10", g: "scroll", c: "var(--avatar-slate)", n: "Ucenic harnic", d: "Termină 10 teste diferite", t: s => s.tests >= 10},
  {k: "t40", g: "book", c: "var(--avatar-ink)", n: "Cărturar", d: "Termină 40 de teste diferite", t: s => s.tests >= 40},
  {k: "s90", g: "crown", c: "var(--avatar-earth)", n: "Cunună de aur", d: "Ia cel puțin 90 de puncte la un test", t: s => s.best >= 90},
  {k: "s100", g: "harp", c: "var(--avatar-umber)", n: "Fără greșeală", d: "Ia 100 de puncte la un test", t: s => s.best >= 100},
  {k: "z3", g: "flame", c: "var(--avatar-earth)", n: "Flacără", d: "Învață 3 zile la rând", t: s => s.streak >= 3},
  {k: "z7", g: "lamp", c: "var(--avatar-ochre)", n: "Candela aprinsă", d: "Învață 7 zile la rând", t: s => s.streak >= 7},
  {k: "z30", g: "sun", c: "var(--avatar-umber)", n: "Credincios în puțin", d: "Învață 30 de zile la rând", t: s => s.streak >= 30, gl: "star"},
  {k: "r10", g: "key", c: "var(--avatar-iron)", n: "Cititor", d: "Studiază 10 capitole în ghid", t: s => s.read >= 10},
  {k: "r1s", g: "ark", c: "var(--avatar-slate)", n: "1 Samuel citit", d: "Studiază toate cele 31 de capitole", t: s => s.r1 >= 31},
  {k: "r2s", g: "crown", c: "var(--avatar-iron)", n: "2 Samuel citit", d: "Studiază toate cele 24 de capitole", t: s => s.r2 >= 24},
  {k: "qz", g: "eye", c: "var(--avatar-iron)", n: "Ochi ager", d: "Răspunde corect la tot la „Verifică-te”", t: s => s.qz},
  {k: "m1", g: "dove", c: "var(--avatar-ink)", n: "Primul verset", d: "Fă un exercițiu de memorare", t: s => s.memo >= 1},
  {k: "m90", g: "sling", c: "var(--avatar-iron)", n: "Ca David", d: "Ia 90+ la nivelul Greu, la memorare", t: s => s.memoHard},
  {k: "duel", g: "shield", c: "var(--avatar-ink)", n: "Viteaz", d: "Joacă un duel cu un prieten", t: s => s.duel},
  {k: "rec", g: "water", c: "var(--avatar-slate)", n: "Curățit", d: "Lămurește toate greșelile de recapitulat", t: s => s.recClean},
  {k: "qd7", g: "star", c: "var(--avatar-earth)", n: "Steaua dimineții", d: "Răspunde la 7 întrebări ale zilei", t: s => s.qotd >= 7},
  {k: "cine", g: "trumpet", c: "var(--avatar-iron)", n: "Ureche ascultătoare", d: "10 din 10 la „Cine a zis?”", t: s => s.cine},
  {k: "av", g: "heart", c: "var(--avatar-umber)", n: "Semnul meu", d: "Alege-ți semnul în profil", t: s => s.av}
];
function badgeStats() {
  const h = hist(), keys = Object.keys(h).filter(k => !k.includes(":v")), rd = gRead(), mh = mhist();
  return {tests: keys.length, best: keys.length ? Math.max(...keys.map(k => h[k].best)) : 0, streak: Math.max(bestStreak(), streak().n),
    read: Object.keys(rd).length, r1: Object.keys(rd).filter(k => k.startsWith("1sam-")).length, r2: Object.keys(rd).filter(k => k.startsWith("2sam-")).length,
    qz: !!LS.get("tin_f_qz", false), memo: Object.keys(mh).length, memoHard: Object.keys(mh).some(k => k.endsWith(":3") && mh[k].best >= 90),
    duel: !!LS.get("tin_f_duel", false), recClean: !!LS.get("tin_f_rec", false), qotd: Object.keys(LS.get("tin_qotd", {})).length, cine: !!LS.get("tin_f_cine", false), av: !!myAv()};
}
const badgeArt = (b, on) => `<span class="badge journey-badge ${on ? "on" : ""}">${glyph(b.gl || b.g)}</span>`;
function checkBadges(announce = true) {
  const s = badgeStats(), got = LS.get("tin_badges", {}), fresh = BADGES.filter(b => !got[b.k] && b.t(s));
  if (!fresh.length) return fresh;
  fresh.forEach(b => got[b.k] = Date.now()); LS.set("tin_badges", got);
  if (announce) toast(fresh.length === 1 ? `Insignă nouă · ${fresh[0].n}` : `${fresh.length} insigne noi. Le găsești în colecție.`);
  return fresh;
}
function badgesStrip() {
  const got = LS.get("tin_badges", {}), n = BADGES.filter(b => got[b.k]).length;
  return `<div class="sec-h"><div><h2>Insignele tale</h2><p>${n} din ${BADGES.length} câștigate. Fiecare are un desen al ei.</p></div><a href="#insigne">Vezi toate</a></div>
    <div class="hs"><div class="bstrip">${BADGES.map(b => `<a class="bitem ${got[b.k] ? "on" : ""}" href="#insigne">${badgeArt(b, got[b.k])}<b>${esc(b.n)}</b></a>`).join("")}</div></div>`;
}
function pageBadges() {
  renderNav("home"); topbar({back: "#acasa", title: "Colecția ta"});
  checkBadges(false);
  const got = LS.get("tin_badges", {}), stats = badgeStats(), current = streak().n;
  const count = BADGES.filter(b => got[b.k]).length;
  content.innerHTML = `<div class="page journey-collection">
    <header class="journey-collection-intro"><h1>Colecția ta</h1><p class="lead">Câștigi un talant pentru fiecare răspuns corect. Folosește talanții în satul tău. Progresul rămâne în acest browser.</p></header>
    ${village.shortcut()}
    <dl class="journey-collection-stats">
      <div><dt>${coinIcon()}Talanți disponibili</dt><dd>${talents.wallet().balance}</dd></div>
      <div><dt>${glyph("flame")}Zile la rând</dt><dd>${current}</dd></div>
      <div><dt>${I.star}Insigne</dt><dd>${count}<small> / ${BADGES.length}</small></dd></div>
    </dl>
    <p class="note">Seria cea mai lungă: ${stats.streak} ${stats.streak === 1 ? "zi" : "zile"}.</p>
    <h2>Insigne de studiu</h2>
    <ul class="journey-badge-list">${BADGES.map(b => `<li class="bcard ${got[b.k] ? "on" : ""}">${badgeArt(b, got[b.k])}<div><b>${esc(b.n)}</b><p>${esc(b.d)}</p>${got[b.k] ? `<small class="ok">${I.check}Obținută pe ${new Date(got[b.k]).toLocaleDateString("ro-RO", {day: "numeric", month: "short"})}</small>` : `<small>De câștigat</small>`}</div></li>`).join("")}</ul>
    ${foot()}</div>`;
}

/* ---------- Săgeți pentru rândurile care se derulează orizontal ---------- */
function hsEnhance(root = document) {
  $$(".hs", root).forEach(w => {
    const sc = w.firstElementChild; if (!sc || w.dataset.hs) return; w.dataset.hs = 1;
    const L = document.createElement("button"), R = document.createElement("button");
    L.className = "hs-b l"; R.className = "hs-b r"; L.setAttribute("aria-label", "Înapoi"); R.setAttribute("aria-label", "Înainte");
    L.innerHTML = I.back; R.innerHTML = I.next; w.append(L, R);
    const upd = () => { const max = sc.scrollWidth - sc.clientWidth; w.classList.toggle("can-l", sc.scrollLeft > 4); w.classList.toggle("can-r", sc.scrollLeft < max - 4); };
    L.onclick = () => sc.scrollBy({left: -sc.clientWidth * .8, behavior: "smooth"}); R.onclick = () => sc.scrollBy({left: sc.clientWidth * .8, behavior: "smooth"});
    sc.addEventListener("scroll", upd, {passive: true}); window.addEventListener("resize", upd); setTimeout(upd, 50); upd();
  });
}
new MutationObserver(() => { clearTimeout(hsEnhance.t); hsEnhance.t = setTimeout(() => { hsEnhance(); fillAvatars(document); }, 30); }).observe(document.getElementById("content"), {childList: true, subtree: true});

/* ---------- Avatar ---------- */
const AV_G = ["sling", "harp", "crown", "dove", "lamp", "shield", "star", "anchor", "heart", "key", "tent", "book", "flame", "trumpet", "oil", "sword"];
const AV_C = ["var(--avatar-ink)", "var(--avatar-earth)", "var(--avatar-ochre)", "var(--avatar-iron)", "var(--avatar-iron)", "var(--avatar-iron)", "var(--avatar-slate)", "var(--avatar-umber)"];
const myAv = () => LS.get("tin_av", "");
const avHtml = (av, cls = "") => { if (!av) return `<span class="av0 ${cls}">${I.home}</span>`; const [g, c] = av.split("-"); return `<span class="avt ${cls}" style="--ac:${AV_C[+c] || AV_C[0]}">${glyph(AV_G.includes(g) ? g : "star")}</span>`; };
const avPh = name => `<span class="av-ph" data-n="${esc(name)}"></span>`;
const AVC = {};
async function fillAvatars(root) {
  const els = $$(".av-ph:not(.done)", root); if (!els.length) return;
  const names = [...new Set(els.map(e => e.dataset.n))], need = names.filter(n => !(nameKey(n) in AVC));
  if (need.length) { try { (await API.rpc("get_avatars", {p_names: need})).forEach(r => AVC[r.name_key] = r.av); need.forEach(n => { if (!(nameKey(n) in AVC)) AVC[nameKey(n)] = ""; }); } catch (e) { return; } }
  els.forEach(e => { e.classList.add("done"); e.innerHTML = avHtml(AVC[nameKey(e.dataset.n)] || "", "sm"); });
}
const profileWrites = new Map();
function syncProfile() {
  const name = S.name, avatar = myAv(), key = nameKey(name);
  if (!name || !avatar || profileWrites.get(key) === avatar) return;
  profileWrites.set(key, avatar);
  API.rpc("set_profile", {p_name: name, p_av: avatar}).catch(() => {
    if (profileWrites.get(key) === avatar) profileWrites.delete(key);
  });
}
function pageProfile() {
  renderNav("profile"); topbar({back: "#acasa", title: "Profilul meu"});
  let av = myAv() || "sling-0";
  content.innerHTML = `<div class="page narrow fade">
    <div class="prof-top"><div id="pAv">${avHtml(av, "xl")}</div><div><div class="eyebrow">Profilul meu</div><h1 style="margin-top:6px" id="pNm">${esc(S.name || "Fără nume")}</h1><p class="muted" style="margin:4px 0 0">${esc(C.church)}</p></div></div>
    <div class="card pad"><label class="lbl" for="nm" style="margin-top:0">Numele și prenumele</label><input class="field" id="nm" maxlength="40" value="${esc(S.name)}" placeholder="ex. Maria Popescu">
      ${grpField()}
      <div class="lbl">Alege-ți semnul</div><div class="avg" id="avg">${AV_G.map(g => `<button data-g="${g}" class="${av.split("-")[0] === g ? "on" : ""}">${glyph(g)}</button>`).join("")}</div>
      <div class="lbl">Culoarea</div><div class="avc" id="avc">${AV_C.map((c, i) => `<button data-c="${i}" style="background:${c}" class="${+av.split("-")[1] === i ? "on" : ""}" aria-label="Culoare ${i + 1}"></button>`).join("")}</div>
      <div class="acts"><button class="btn primary lg" id="pSave">${I.check}Salvează</button></div></div>
    <p class="note">Semnul apare lângă numele tău în clasamente și în lista „Cine s-a pregătit”.</p>${foot()}</div>`;
  const redraw = () => { $("#pAv").innerHTML = avHtml(av, "xl"); $$("#avg button").forEach(b => b.classList.toggle("on", b.dataset.g === av.split("-")[0])); $$("#avc button").forEach(b => b.classList.toggle("on", +b.dataset.c === +av.split("-")[1])); };
  $$("#avg button").forEach(b => b.onclick = () => { av = `${b.dataset.g}-${av.split("-")[1]}`; redraw(); });
  $$("#avc button").forEach(b => b.onclick = () => { av = `${av.split("-")[0]}-${b.dataset.c}`; redraw(); });
  $("#pSave").onclick = () => { const nm = normName($("#nm").value); if (nm && nm.length < 2) return toast("Numele trebuie să aibă cel puțin 2 litere");
    S.name = nm; LS.set("tin_name", nm); readGrp(content); LS.set("tin_av", av); AVC[nameKey(nm)] = av; syncProfile(); toast("Profil salvat"); go("#acasa"); };
}

/* ---------- Întrebarea zilei ---------- */
function qotdQ() {
  const cat = prefCat() || "c45", c = CAT[cat], d = dayKey(), R = rngFor("qotd" + d + cat), P = window.TIN.prep(R() < .75 ? "sam" : c.nt);
  const pool = [...P.tf, ...P.mc].filter(q => q.d <= c.maxD + 1); return fromBank(pool[Math.floor(R() * pool.length)], R);
}
function qotdCard() {
  const d = dayKey(), done = LS.get("tin_qotd", {})[d], q = qotdQ(), L = "ABC";
  return `<div class="card qotd" id="qotd"><div class="qotd-h"><span class="qd-ic">${glyph("star")}</span><div><div class="eyebrow">Întrebarea zilei</div><small class="muted">${new Date().toLocaleDateString("ro-RO", {day: "numeric", month: "long"})} · aceeași pentru toți</small></div></div>
    <div class="qotd-q">${esc(q.text)}</div>
    <div class="qotd-o">${q.opts.map((o, i) => { const c = done ? (q.cor.includes(i) ? "right" : done.a === i ? "wrong" : "") : ""; return `<button class="${c}" data-i="${i}" ${done ? "disabled" : ""}><b>${q.type === "tf" ? o[0] : L[i]}</b>${esc(o)}</button>`; }).join("")}</div>
    <div class="qotd-f" id="qotdF">${done ? `${done.ok ? "Corect! +1 talant" : "Mai încearcă mâine."} <span class="muted">${esc(q.ref)}</span>` : `<span class="muted">Un singur răspuns pe zi. Mâine vine alta.</span>`}</div></div>`;
}
function bindQotd() {
  const box = $("#qotd"); if (!box) return; const q = qotdQ(), d = dayKey();
  const stats = r => { const f = $("#qotdF"); if (!f || !r) return; f.insertAdjacentHTML("beforeend", `<div class="qotd-s">Azi au răspuns ${r.total} ${r.total == 1 ? "copil" : "copii"}, ${r.ok} corect${r.gtotal ? ` · din ${esc(myGrp())}: ${r.gok} din ${r.gtotal}` : ""}.</div>`); };
  if (LS.get("tin_qotd", {})[d]) { API.rpc("get_qotd", {p_day: d, p_grp: myGrp() || null}).then(stats).catch(() => {}); return; }
  $$(".qotd-o button", box).forEach(b => b.onclick = () => {
    const i = +b.dataset.i, ok = q.cor.includes(i), all = LS.get("tin_qotd", {}); all[d] = {a: i, ok}; LS.set("tin_qotd", all); markDay();
    if (ok) talents.credit("daily_" + d, 1);
    box.outerHTML = qotdCard(); if (ok) confetti(); setTimeout(checkBadges, 800);
    if (S.name) API.rpc("submit_qotd", {p_name: S.name, p_grp: myGrp() || null, p_day: d, p_ok: ok}).then(stats).catch(() => {});
    else { const f = $("#qotdF"); f && f.insertAdjacentHTML("beforeend", `<div class="qotd-s"><a href="#profil">Scrie-ți numele</a> ca să intri în statistica zilei.</div>`); }
  });
}

/* ---------- Numărătoarea inversă ---------- */
function countdownCard() {
  const e = nextEtapa(); if (!e) return "";
  const z = daysTo(e.d), start = new Date(2026, 9, 1), endD = new Date(e.d + "T00:00:00"), pct = Math.max(0, Math.min(1, (Date.now() - start) / (endD - start)));
  const all = [...ENC.high, ...ENC.mid, ...ENC.low], wk = Math.floor(Date.now() / (7 * 864e5)), v = all[wk % all.length];
  const R = 46, CC = 2 * Math.PI * R;
  return `<div class="card cdown"><div class="cd-ring"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="${R}" fill="none" stroke="var(--fill)" stroke-width="9"/><circle cx="55" cy="55" r="${R}" fill="none" stroke="url(#cdg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${CC}" stroke-dashoffset="${CC * (1 - pct)}" transform="rotate(-90 55 55)"/><defs><linearGradient id="cdg"><stop offset="0" stop-color="var(--avatar-ink)"/><stop offset="1" stop-color="var(--avatar-umber)"/></linearGradient></defs></svg><div><b>${z}</b><small>${z === 1 ? "zi" : "zile"}</small></div></div>
    <div class="cd-t"><div class="eyebrow">Până la ${esc(e.n.toLowerCase())}</div><b>${esc(fmtD(e.d))}</b><q>${esc(v[1])}</q><cite>${esc(v[0])} · versetul săptămânii</cite></div></div>`;
}

/* ---------- Cine a zis? ---------- */
function startCine() {
  const R = rngFor("cine" + Date.now()), Q = shuffle(G.quotes, R).slice(0, 10);
  const list = Q.map(([t, who, to, ref]) => { const others = shuffle(G.speakers.filter(s => s !== who), R).slice(0, 3), opts = shuffle([who, ...others], R);
    return {type: "mc", text: `„${t}”`, opts, cor: [opts.indexOf(who)], ref: `${ref} · spus ${to}`}; });
  runQuiz({kind: "cine", title: "Cine a zis?", sub: "Citate din 1 și 2 Samuel", back: "#acasa", list});
}

/* ---------- Prezentare pentru grupă ---------- */
const PZ = {};
function pagePresent() {
  renderNav("present"); topbar({back: "#acasa", title: "Mod prezentare", sub: "Pentru biserică"});
  const cat = prefCat() || "c45";
  content.innerHTML = `<div class="page narrow fade"><div class="hello"><div><div class="eyebrow">Mod prezentare</div><h1 style="margin-top:6px">Concurs pe echipe, pe ecran mare</h1><p class="lead">Pune laptopul la proiector sau la televizor. Întrebările apar mari, tu arăți răspunsul și dai puncte echipei care a răspuns corect.</p></div></div>
    <div class="card pad"><div class="lbl" style="margin-top:0">Categoria</div>${catChips(cat)}
      <div class="lbl">Câte întrebări</div><div class="seg" id="pzn"><button data-n="10">10</button><button data-n="20" class="on">20</button><button data-n="30">30</button></div>
      <div class="lbl">Echipele</div><div id="pzt">${["Echipa 1", "Echipa 2"].map((t, i) => `<input class="field pzt" maxlength="20" value="${t}">`).join("")}</div>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="pzAdd">+ Adaugă echipă</button><button class="btn ghost" id="pzDel">− Scoate</button></div>
      <div class="acts"><button class="btn primary lg" id="pzGo">${I.play}Pornește</button></div></div>
    <p class="note">Taste utile: Spațiu arată răspunsul, săgețile merg înainte și înapoi, cifrele 1–4 dau un punct echipei, Shift + cifra scade un punct, iar Backspace sau Ctrl+Z anulează ultima schimbare.</p>${foot()}</div>`;
  let sel = cat, n = 20;
  $$("#gchips button").forEach(b => b.onclick = () => { sel = b.dataset.c; $$("#gchips button").forEach(x => x.classList.toggle("on", x === b)); });
  $$("#pzn button").forEach(b => b.onclick = () => { n = +b.dataset.n; $$("#pzn button").forEach(x => x.classList.toggle("on", x === b)); });
  $("#pzAdd").onclick = () => { if ($$(".pzt").length < 4) $("#pzt").insertAdjacentHTML("beforeend", `<input class="field pzt" maxlength="20" value="Echipa ${$$(".pzt").length + 1}">`); };
  $("#pzDel").onclick = () => { const t = $$(".pzt"); if (t.length > 2) t[t.length - 1].remove(); };
  $("#pzGo").onclick = () => {
    const c = CAT[sel], R = rngFor("pz" + Date.now()), sam = window.TIN.prep("sam"), nt = window.TIN.prep(c.nt), ok = q => q.d <= c.maxD + 1;
    const qs = shuffle([...shuffle([...sam.tf, ...sam.mc, ...sam.ms].filter(ok), R).slice(0, Math.round(n * .7)), ...shuffle([...nt.tf, ...nt.mc, ...nt.ms].filter(ok), R).slice(0, n - Math.round(n * .7))], R).map(q => fromBank(q, R));
    Object.assign(PZ, {qs, i: 0, show: false, teams: $$(".pzt").map(e => ({n: e.value.trim() || "Echipă", p: 0})), cat: sel});
    go("#prezentare-joc");
  };
}
function pagePresentRun() {
  if (!PZ.qs) return go("#prezentare", true);
  document.body.classList.add("testing", "present");
  renderNav("present"); topbar({back: () => { document.body.classList.remove("present"); go("#prezentare"); }, title: "Mod prezentare", sub: esc(CAT[PZ.cat].name)});
  content.innerHTML = `<div class="pzx" id="pz"></div>`; drawPZ();
}
function drawPZ() {
  const el = $("#pz"); if (!el) return;
  const T = PZ.teams, top = Math.max(...T.map(t => t.p));
  PZ.hist = PZ.hist || [];
  const board = `<div class="pz-board">${T.map((t, i) => `<div class="pz-team ${t.p === top && top > 0 ? "lead" : ""}"><small>${i + 1}</small><b>${esc(t.n)}</b>
      <button class="pz-pm" data-t="${i}" data-d="-1" aria-label="Scade un punct" ${t.p <= 0 ? "disabled" : ""}>−</button><span>${t.p}</span><button class="pz-pm plus" data-t="${i}" data-d="1" aria-label="Adaugă un punct">+</button></div>`).join("")}
    <button class="btn pz-undo" id="pzUndo" ${PZ.hist.length ? "" : "disabled"} title="Anulează ultima schimbare de punctaj">${I.redo}Anulează</button></div>`;
  if (PZ.i >= PZ.qs.length) {
    const win = T.filter(t => t.p === top);
    setTimeout(() => { $$(".pz-pm", el).forEach(b => b.onclick = () => pzPoint(+b.dataset.t, +b.dataset.d)); $("#pzUndo", el).onclick = pzUndo; $("#pzBk2") && ($("#pzBk2").onclick = () => { PZ.i--; PZ.show = true; drawPZ(); }); });
    el.innerHTML = `${board}<div class="pz-card pz-end">${glyph("crown")}<h1>${win.length > 1 ? "Egalitate!" : `Câștigă ${esc(win[0].n)}!`}</h1><p>${T.map(t => `${esc(t.n)}: ${t.p}`).join(" · ")}</p><div class="acts" style="justify-content:center"><button class="btn lg" id="pzBk2">${I.back}Înapoi la ultima întrebare</button><a class="btn lg primary" href="#prezentare">Joc nou</a></div></div>`;
    confetti(); return;
  }
  const q = PZ.qs[PZ.i], L = "ABC";
  el.innerHTML = `${board}<div class="pz-card"><div class="pz-meta"><span>Întrebarea ${PZ.i + 1} / ${PZ.qs.length}</span><span>${q.type === "tf" ? "Adevărat sau fals" : q.type === "mc" ? "Alegere unică" : "Alegere multiplă (0–3)"}</span></div>
    <div class="pz-q">${esc(q.text)}</div>
    <div class="pz-o ${q.type === "tf" ? "tf2" : ""}">${q.opts.map((o, i) => `<div class="${PZ.show ? (q.cor.includes(i) ? "right" : "dim") : ""}"><b>${q.type === "tf" ? o[0] : L[i]}</b>${esc(o)}</div>`).join("")}</div>
    ${PZ.show ? `<div class="pz-ref">${I.book}${esc(q.ref)}${q.type === "ms" && !q.cor.length ? " · niciun răspuns corect" : ""}</div>` : ""}
    <div class="pz-acts">${PZ.i > 0 ? `<button class="btn ghost" id="pzBk">${I.back}Înapoi</button>` : ""}${PZ.show ? `<span class="muted">Apasă <b>+</b> la echipa care a răspuns corect. Ai greșit? Apasă <b>−</b> sau „Anulează”.</span><button class="btn primary lg" id="pzNx">Următoarea${I.next}</button>` : `<button class="btn primary lg" id="pzSh">Arată răspunsul</button>`}<button class="btn ghost" id="pzFs">${I.fullscreen}Ecran complet</button></div></div>`;
  $$(".pz-pm", el).forEach(b => b.onclick = () => pzPoint(+b.dataset.t, +b.dataset.d));
  $("#pzUndo", el).onclick = pzUndo;
  $("#pzBk") && ($("#pzBk").onclick = () => { PZ.i--; PZ.show = true; drawPZ(); });
  $("#pzSh") && ($("#pzSh").onclick = () => { PZ.show = true; drawPZ(); });
  $("#pzNx") && ($("#pzNx").onclick = () => { PZ.i++; PZ.show = false; drawPZ(); });
  $("#pzFs").onclick = () => { const d = document.documentElement; document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen && d.requestFullscreen().catch(() => {}); };
}
function pzPoint(t, d) { const tm = PZ.teams[t]; if (!tm || (d < 0 && tm.p <= 0)) return; tm.p += d; PZ.hist.push([t, d]); drawPZ(); }
function pzUndo() { const h = (PZ.hist || []).pop(); if (!h) return; PZ.teams[h[0]].p -= h[1]; drawPZ(); toast("Am anulat ultima schimbare"); }
document.addEventListener("keydown", e => {
  if (CUR !== "#prezentare-joc" || !PZ.qs || e.target.tagName === "INPUT") return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" || e.key === "Backspace") { e.preventDefault(); pzUndo(); return; }
  if (e.key === "ArrowLeft" && PZ.i > 0) { PZ.i--; PZ.show = true; drawPZ(); return; }
  if (e.shiftKey && /^Digit[1-4]$/.test(e.code)) { pzPoint(+e.code.slice(5) - 1, -1); return; }
  if (e.key === " ") { e.preventDefault(); if (!PZ.show) { PZ.show = true; drawPZ(); } }
  else if (e.key === "ArrowRight" && PZ.show) { PZ.i++; PZ.show = false; drawPZ(); }
  else if (/^[1-4]$/.test(e.key) && PZ.teams[+e.key - 1]) pzPoint(+e.key - 1, 1);
});

/* ---------- Diploma ---------- */
function pageDiploma() {
  renderNav("diploma"); topbar({back: "#acasa", title: "Diplomă", sub: "De printat după concurs"});
  const s = badgeStats(), got = LS.get("tin_badges", {}), bs = BADGES.filter(b => got[b.k]), cat = prefCat() || "c45";
  const draw = () => {
    const nm = $("#dpN").value.trim() || "Numele concurentului", c = CAT[$("#dpC").value];
    $("#dip").innerHTML = `<div class="dip-in"><svg class="dip-frame" viewBox="0 0 1000 700" preserveAspectRatio="none"><rect x="14" y="14" width="972" height="672" rx="18" fill="none" stroke="var(--avatar-ochre)" stroke-width="3"/><rect x="28" y="28" width="944" height="644" rx="12" fill="none" stroke="var(--avatar-ink)" stroke-width="1.5"/>${[[40, 40], [960, 40], [40, 660], [960, 660]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="var(--avatar-ochre)"/>`).join("")}</svg>
      <img class="dip-logo" src="img/agape-full.svg" alt=""><div class="dip-k">Diplomă de pregătire</div>
      <div class="dip-sub">se acordă lui</div><div class="dip-n">${esc(nm)}</div>
      <div class="dip-t">pentru râvna cu care s-a pregătit pentru Concursul Biblic <b>Talantul în Negoț 2027</b>, categoria <b>${esc(c.name)}</b>,<br>studiind 1 Samuel, 2 Samuel, ${esc(c.ntName)} și Apocalipsa 1–5.</div>
      <div class="dip-st"><span><b>${s.tests}</b>teste</span><span><b>${s.best || "–"}</b>cel mai bun scor</span><span><b>${s.read}</b>capitole studiate</span><span><b>${s.streak}</b>zile la rând</span></div>
      ${bs.length ? `<div class="dip-b">${bs.slice(0, 10).map(b => badgeArt(b, true)).join("")}</div>` : ""}
      <div class="dip-v">„Bine, rob bun și credincios; ai fost credincios în puține lucruri, te voi pune peste multe lucruri.” <i>Matei 25:21</i></div>
      <div class="dip-sig"><div><span></span>${esc(C.author)}<small>${esc(C.church)}</small></div><div><span></span>${new Date().toLocaleDateString("ro-RO", {day: "numeric", month: "long", year: "numeric"})}<small>data</small></div></div></div>`;
  };
  content.innerHTML = `<div class="page fade"><div class="card pad noprint dip-ctl"><div><label class="lbl" for="dpN" style="margin-top:0">Numele pe diplomă</label><input class="field" id="dpN" maxlength="40" value="${esc(S.name)}"></div>
      <div><label class="lbl" for="dpC" style="margin-top:0">Categoria</label><select class="field" id="dpC">${CATS.map(c => `<option value="${c.id}" ${c.id === cat ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
      <button class="btn primary lg" id="dpP">${I.dl}Printează / PDF</button></div>
    <div class="dip" id="dip"></div><p class="note noprint">Se printează pe o foaie A4 așezată orizontal. Insignele și cifrele sunt cele de pe acest telefon.</p></div>`;
  draw(); $("#dpN").oninput = draw; $("#dpC").onchange = draw; $("#dpP").onclick = () => { document.body.classList.add("print-dip"); window.print(); setTimeout(() => document.body.classList.remove("print-dip"), 500); };
}

/* ---------- Instalare și actualizare ---------- */
function installApp() {
  if (isStandalone()) return toast("Aplicația este deja instalată");
  if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.then(() => { deferredPrompt = null; }); return; }
  const ios = isIOS(), and = /android/i.test(navigator.userAgent);
  const st = (n, t) => `<div class="inst-s"><span>${n}</span><div>${t}</div></div>`;
  const sh = sheet(`<div style="text-align:center"><img src="icons/icon-192.png" alt="" style="width:72px;height:72px;border-radius:18px;box-shadow:var(--sh-2)"><h3 style="margin-top:12px">Instalează aplicația</h3><p class="muted" style="margin:4px 0 14px;font-size:14.5px">Se deschide de pe ecran, pe tot ecranul, și merge și fără internet.</p></div>
    ${ios ? st(1, "Deschide site-ul în <b>Safari</b>.") + st(2, "Apasă butonul <b>Partajează</b> (pătratul cu săgeata în sus), jos pe ecran.") + st(3, "Alege <b>„Adaugă pe ecranul principal”</b>, apoi <b>Adaugă</b>.")
      : and ? st(1, "Deschide site-ul în <b>Chrome</b>.") + st(2, "Apasă cele <b>trei puncte ⋮</b> din dreapta sus.") + st(3, "Alege <b>„Instalează aplicația”</b> sau <b>„Adaugă pe ecranul de pornire”</b>.")
      : st(1, "În <b>Chrome</b> sau <b>Edge</b>, uită-te în bara de adrese, în dreapta.") + st(2, "Apasă iconița <b>Instalează</b> (un ecran cu o săgeată în jos).") + st(3, "Sau din meniul <b>⋮</b> alege <b>„Instalează Talantul în Negoț”</b>.")}
    <div class="acts"><button class="btn primary" id="iOk">Am înțeles</button></div>`, {center: true});
  $("#iOk", sh.el).onclick = sh.close;
}
let UPD = {last: 0, ver: null};
async function checkUpdate(manual) {
  if (!manual && Date.now() - UPD.last < 10 * 6e4) return; UPD.last = Date.now();
  try {
    const t = await (await fetch(`js/config.js?t=${Date.now()}`, {cache: "no-store"})).text(), m = t.match(/version:\s*"([^"]+)"/);
    if (m && m[1] !== C.version) { UPD.ver = m[1]; showUpdBar(); return; }
    if (manual) toast(`Ai deja ultima versiune (${C.version})`);
  } catch (e) { if (manual) toast("Nu pot verifica acum. Verifică internetul."); }
}
function showUpdBar() {
  if ($("#updBar")) return;
  document.body.insertAdjacentHTML("beforeend", `<div class="upd-bar" id="updBar"><span>Este o versiune nouă a aplicației</span><button class="btn white" id="updGo">Actualizează</button><button class="ib" id="updX" aria-label="Închide">${I.x}</button></div>`);
  $("#updGo").onclick = doUpdate; $("#updX").onclick = () => $("#updBar").remove();
}
async function doUpdate() {
  toast("Se actualizează…");
  try { if ("caches" in window) await Promise.all((await caches.keys()).map(k => caches.delete(k))); } catch (e) {}
  try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch (e) {}
  location.reload();
}
setTimeout(() => checkUpdate(false), 4000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkUpdate(false); });

/* ---------- Router ---------- */
function route() {
  const h = CUR || "#acasa";
  villageLife?.abort();
  villageLife = null;
  document.body.classList.remove("home-view", "story-view", "village-view");
  clearInterval(S.timer);
  while (openSheets.length) openSheets.at(-1).close(false);
  vStop();
  if (!/^#([tv]-|m-\d|mm-|qz|prezentare-joc)/.test(h)) document.body.classList.remove("testing");
  if (h !== "#prezentare-joc") document.body.classList.remove("present");
  let m;
  if ((m = h.match(/^#c-(\w+)(?:-(carte[123]|simulari|arhiva|versete|clasament|bibliografie))?$/))) pageCat(m[1], m[2]);
  else if ((m = h.match(/^#t-(\w+)-(\d+)$/))) pageTest(m[1], +m[2], false);
  else if ((m = h.match(/^#v-(\w+)-(\d+)$/))) pageTest(m[1], +m[2], true);
  else if (h === "#rezultat") pageResult();
  else if ((m = h.match(/^#r-([0-9a-f]+)$/))) pageShared(m[1]);
  else if ((m = h.match(/^#clasament(?:-(\w+))?$/))) pageBoard(m[1] && CAT[m[1]] ? m[1] : null);
  else if ((m = h.match(/^#m-(\d)-(\d)$/))) pageMemoTest(+m[1], +m[2]);
  else if (h === "#m-rezultat") pageMemoResult();
  else if ((m = h.match(/^#mm-(\w+)-(\d)$/))) pageMethod(m[1], +m[2]);
  else if ((m = h.match(/^#m-clasament(?:-(\d))?$/))) pageMemoBoard(m[1] ? +m[1] : null);
  else if (h === "#memorare") pageMemo();
  else if (h === "#ghid") pageGhid();
  else if (h === "#versetul-zilei") pageDailyVerse();
  else if (h === "#qz") pageQuiz();
  else if ((m = h.match(/^#duel(?:-([0-9a-f]+))?$/))) pageDuel(m[1]);
  else if (h === "#plan") pagePlan();
  else if (h === "#profil") pageProfile();
  else if (h === "#cine") startCine();
  else if (h === "#prezentare") pagePresent();
  else if (h === "#prezentare-joc") pagePresentRun();
  else if (h === "#diploma") pageDiploma();
  else if (h === "#sat") pageVillage();
  else if (h === "#insigne") pageBadges();
  else if (h === "#grupa") pageGroup();
  else if ((m = h.match(/^#tipar-(\w+)-(\d+)$/))) pagePrint(m[1], +m[2]);
  else if (h === "#ghid-harta") pageGhidMap();
  else if (h === "#ghid-familii") pageGhidFam();
  else if ((m = h.match(/^#ghid-(\w+)-(\d+)$/))) pageGhidCh(m[1], +m[2]);
  else if ((m = h.match(/^#poveste(?:-([1-5]))?$/))) pageStory(Number(m[1] || 0));
  else if (h === "#teste") pageLibrary();
  else if (h === "#despre") pageAbout();
  else pageHome();
  window.scrollTo({top: 0});
  if (!document.body.classList.contains("testing")) setTimeout(checkBadges, 400);
}

const fromUrl = () => { CUR = location.hash || "#acasa"; route(); };
window.addEventListener("popstate", fromUrl);
window.addEventListener("hashchange", fromUrl);
window.addEventListener("online", flushQueue);
route(); flushQueue();

/* ---------- Aplicație instalabilă + actualizare automată ---------- */
if ("serviceWorker" in navigator && !EMBED && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").then(reg => { setInterval(() => reg.update(), 30 * 60 * 1000); }).catch(() => {});
  let shown = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (shown || /^#([tv]-|m-\d|mm-)/.test(CUR)) return; shown = true; toast("Aplicația a fost actualizată"); });
}
})();
