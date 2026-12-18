import './story.css';
import { chapters, spread } from './chapters.js';
import { picture } from './picture.js';
import { soundEffects } from './sound.js';

const content = document.querySelector('#content');
const icons = {
  sound: '<path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
};
const icon = name => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const portions = [5, 2, 1];
const bagNames = ['din stânga', 'din mijloc', 'din dreapta'];
const clamp = n => Math.min(1, Math.max(0, n));
const isNight = () => document.documentElement.dataset.theme === 'dark';

function mount(root, signal) {
  const find = s => root.querySelector(s);
  const on = (el, event, fn, options) => el?.addEventListener(event, fn, { ...options, signal });

  const bar = find('.tale-bar');
  const frame = document.createElement('div');
  frame.className = 'tale-frame';
  frame.append(bar, find('.tale-body'));
  root.append(frame);
  find('.tale-tools').innerHTML = `
    <button type="button" class="tale-icon" data-sound></button>
    <button type="button" class="tale-icon" data-theme-toggle></button>`;
  find('.tale-body').innerHTML = `
    <div class="tale-set" aria-hidden="true">
      <img class="tale-leaf" src="/story/sprig-left.webp" alt="">
      <img class="tale-fruit" src="/story/sprig-right.webp" alt="">
    </div>
    <section class="tale-intro" aria-labelledby="tale-name">
      <div class="tale-book">
        <div class="tale-pages"><i></i></div>
        <div class="tale-lid">
          <img alt="" src="/story/cover.webp" srcset="/story/cover-small.webp 480w, /story/cover.webp 768w" sizes="(max-width: 640px) 220px, 490px" width="768" height="1024" fetchpriority="high">
          <h1 id="tale-name">Cartea<br>talanților</h1>
          <p>Matei 25:14–30</p>
        </div>
      </div>
      <button type="button" class="tale-cta" data-open>${icon('book')}Deschide cartea</button>
    </section>
    <section class="departure" aria-labelledby="tale-chapter" inert>
      <div class="departure-heading">
        <h2 tabindex="-1" id="tale-chapter">Plecarea</h2>
        <p>Înainte să plece la drum, stăpânul și-a chemat cei trei robi.</p>
      </div>
      <div class="tale-stage">
        <div class="tale-picture" aria-hidden="true"></div>
        <div class="tale-canvas" aria-hidden="true"></div>
        ${portions.map((amount,i) => `<button type="button" class="tale-bag" data-bag="${amount}" aria-label="Deschide punga ${bagNames[i]}"><b aria-hidden="true">Punga<br>${bagNames[i]}</b><span aria-hidden="true"></span></button>`).join('')}
      </div>
      <div class="departure-end">
        <p class="tale-instruction" role="status">Atinge o pungă și numără talanții.</p>
        <figure><blockquote>„Unuia i-a dat cinci talanți, altuia doi și altuia unul”</blockquote><figcaption>Matei 25:15, VDC</figcaption></figure>
        <div class="tale-actions">
          <button type="button" class="tale-icon" data-close title="Înapoi la copertă" aria-label="Înapoi la copertă">${icon('back')}</button>
          <span data-number></span><button class="tale-cta" data-forward></button><a class="tale-cta" data-all href="#teste">Vezi toate testele</a>
        </div>
      </div>
    </section>`;
  on(root, 'error', ({ target }) => {
    if (!(target instanceof HTMLImageElement)) return;
    target.hidden = true;
    if (target.closest('.tale-picture')) stage.classList.add('no-art');
  }, { capture: true });
  const sound = soundEffects(signal);
  const soundBtn = find('[data-sound]');
  const themeBtn = find('[data-theme-toggle]');
  const intro = find('.tale-intro');
  const stage = find('.tale-stage');
  const scene = find('.departure');
  const bags = [...root.querySelectorAll('.tale-bag')];
  const status = find('.tale-instruction');
  const instruction = status.textContent;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let player, motion, stopEffects, current = 0, timer, last = null, focusAfter = null;
  let prepare, staticOnly;
  function illustrate() {
    const target = find('.tale-picture');
    if (!target.childElementCount) target.innerHTML = picture;
  }

  function tool(btn, symbol, label) {
    btn.innerHTML = icon(symbol);
    btn.title = label;
    btn.setAttribute('aria-label', label);
  }
  function toggleSound() {
    tool(soundBtn, sound.enabled ? 'sound' : 'mute', sound.enabled ? 'Oprește sunetul' : 'Pornește sunetul');
    soundBtn.setAttribute('aria-pressed', String(sound.enabled));
  }
  function theme() {
    tool(themeBtn, isNight() ? 'sun' : 'moon', isNight() ? 'Treci la zi' : 'Treci la noapte');
    player?.night(isNight());
  }
  toggleSound();
  theme();
  on(themeBtn, 'click', () => window.TIN_THEME.set(isNight() ? 'light' : 'dark'));
  on(window, 'talant:theme', theme);
  on(soundBtn, 'click', () => { sound.toggle(); toggleSound(); });

  let page = 1;
  const layer = document.createElement('div');
  layer.className = 'spread';
  stage.append(layer);
  const forward = find('[data-forward]');
  const back = find('[data-close]');
  function chapter(n) {
    clearInterval(timer);
    last?.classList.remove('counting');
    page = n;
    const [,copy,hint,quote,verse] = chapters[n];
    find('#tale-chapter').textContent = chapters[n][0];
    find('.departure-heading p').textContent = copy;
    status.textContent = hint;
    find('blockquote').textContent = '„'+quote+'”';
    find('figcaption').textContent = 'Matei 25:'+verse+', VDC';
    find('[data-number]').textContent = n+' / 5';
    tool(back,'back',n===1?'Înapoi la copertă':chapters[n-1][0]);
    forward.hidden = n===5;
    find('[data-all]').hidden = n!==5;
    forward.innerHTML = (chapters[n+1]?.[0] || '') + icon('next');
    stage.dataset.page = n;
    layer.innerHTML = n===1 ? '' : spread(n);
    if (!staticOnly && n>1) {
      layer.animate([{transform:'perspective(900px) rotateY(-65deg)',opacity:0}, {transform:'none',opacity:1}],{duration:470,easing:'ease-out'});
    }
  }
  chapter(1);
  on(layer,'click',e=>{
    const button = e.target.closest('[data-answer]');
    if (!button) return;
    button.classList.toggle('lifted');
    status.textContent = page===3 && !button.classList.contains('lifted') ? chapters[3][2] : button.dataset.answer;
    sound.coin(1);
  });
  function show(progress) {
    const n = Math.max(1,Math.min(5,Math.round(progress)));
    if (page!==n) chapter(n);
    current = clamp(progress);
    if (current > 0) illustrate();
    const opening = clamp(current / .64);
    const fold = clamp((current - .29) / .71);
    const visible = current > .55;
    frame.style.setProperty('--open', opening);
    frame.style.setProperty('--words-in', clamp((current - .6) / .32));
    frame.style.setProperty('--fold', fold);
    frame.style.setProperty('--reveal', clamp((current - .2) / .31));
    frame.style.setProperty('--hide-cover', clamp((current - .39) / .24));
    intro.inert = visible;
    scene.inert = !visible;
    frame.classList.toggle('is-open', visible);
    player?.progress(fold);
    if (focusAfter !== null && Math.abs(progress - focusAfter) < .02) {
      find(focusAfter ? '#tale-chapter' : '[data-open]').focus({ preventScroll: true });
      focusAfter = null;
    }
  }

  async function turn(open) {
    const desired = Number(open);
    sound.flip();
    if (open && prepare) {
      // Give a cold connection a short head start without making navigation wait.
      await Promise.race([prepare(), new Promise(resolve => setTimeout(resolve, 270))]);
    }
    if (signal.aborted) return;
    focusAfter = desired;
    if (motion) motion.to(desired);
    else show(desired);
  }
  on(find('[data-open]'), 'click', () => turn(true));
  on(find('.tale-book'), 'click', () => turn(true));
  on(back, 'click', () => turn(page-1));
  on(forward, 'click', () => turn(Math.min(5,page+1)));
  on(document, 'keydown', e => { if (e.key === 'Escape' && current > 0) turn(false); });

  function count(bag, i) {
    clearInterval(timer);
    if (last) last.classList.remove('counting');
    last = bag;
    const total = portions[i];
    let n = player ? 0 : total - 1;
    const step = () => {
      ++n;
      bag.querySelector('span').textContent = n;
      bag.classList.add('counting');
      if (n === total) {
        clearInterval(timer);
        status.textContent = `${total} ${total === 1 ? 'talant' : 'talanți'} în punga ${bagNames[i]}.`;
      }
      sound.coin(n);
    };
    status.textContent = instruction;
    player?.toss(i, total);
    if (player && total > 1) timer = setInterval(step, 360);
    step();
  }
  bags.forEach((bag, i) => on(bag, 'click', () => count(bag, i)));
  on(signal, 'abort', () => { clearInterval(timer); stopEffects?.abort(); });

  // Keep the entire story usable before any animation or WebGL code is fetched.
  function enhance() {
    const useStatic = reduced.matches || !!navigator.connection?.saveData || !window.WebGL2RenderingContext;
    if (staticOnly === useStatic) return;
    staticOnly = useStatic;
    const initial = current >= .55 ? page : 0;
    stopEffects?.abort();
    stopEffects = new AbortController();
    const life = stopEffects.signal;
    player = motion = prepare = null;
    root.classList.remove('tale-moving');
    stage.classList.remove('is-rendered');
    show(initial);
    if (staticOnly) return;

    // On the cover, only the binding and HTML are needed. Do not initialize a
    // graphics context for visitors who go straight to their tests.
    let ready;
    const load = async () => {
      illustrate();
      try {
        const { connectMotion } = await import('./motion.js');
        if (life.aborted) return;
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
        if (!gl) return;
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        motion = connectMotion(root, life, show, current >= .55 ? page : 0);
        const { mountBook } = await import('./book.jsx');
        if (life.aborted) return;
        player = mountBook(find('.tale-canvas'), { signal: life, night: isNight(), progress: clamp((current - .29) / .71),
          onReady: () => { if (!life.aborted) stage.classList.add('is-rendered'); },
          onError: () => { stage.classList.remove('is-rendered'); player = null; },
        });
      } catch {
        // A missing optional chunk (e.g. the first offline visit) leaves the static edition intact.
        stage.classList.remove('is-rendered');
      }
    };
    prepare = () => ready ??= load();
    const intent = { once: true, passive: true, signal: life };
    for (const event of ['pointerdown', 'pointermove', 'focusin']) intro.addEventListener(event, prepare, intent);
    const scrollToOpen = () => {
      if (motion || current || life.aborted) return;
      turn(true);
    };
    root.addEventListener('wheel', e => { if (e.deltaY > 0) scrollToOpen(); }, { signal: life, passive: true });
    let y;
    root.addEventListener('touchstart', e => { y = e.touches[0]?.clientY; }, { signal: life, passive: true });
    root.addEventListener('touchmove', e => {
      if (y - e.touches[0]?.clientY > 22) { y = undefined; scrollToOpen(); }
    }, { signal: life, passive: true });
    document.addEventListener('keydown', e => {
      if (['PageDown', 'ArrowDown', 'End'].includes(e.key)) scrollToOpen();
    }, { signal: life });
    if (initial) prepare();
  }
  on(window, 'online', () => {
    if (stage.classList.contains('no-art')) {
      stage.classList.remove('no-art');
      find('.tale-picture').innerHTML = picture;
    }
  });
  on(reduced, 'change', enhance);
  on(navigator.connection, 'change', enhance);
  enhance();
}

let active, owner;
function sync() {
  const root = content.querySelector('[data-story]');
  if (root === active) return;
  owner?.abort();
  active = root;
  if (!root) return;
  owner = new AbortController();
  mount(root, owner.signal);
}
if (content) {
  new MutationObserver(sync).observe(content, { childList: true });
  sync();
}
