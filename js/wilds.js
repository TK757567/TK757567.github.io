// Ship log threads, contact spirals, the campfire, the music and the 22-minute loop.
{
  const $ = id => document.getElementById(id);
  const map = $('map'), svg = $('threads'), readout = $('readout');
  const cards = Object.fromEntries([...map.querySelectorAll('.card')].map(c => [c.dataset.log, c]));
  const title = key => cards[key].querySelector('h3').textContent;

  // [from, to, why they connect]
  const THREADS = [
    ['u12', 'u3', 'The same series. Part 3 picks up where the first two leave off.'],
    ['u3', 'rude', 'Both apps hunt for Frida by searching for its name in memory.'],
    ['rude', 'patch', 'Frida-Patcher removes the name that RudeFrida searches for.'],
    ['patch', 'ios', 'Both support Frida on iOS.'],
    ['labs', 'rude', 'The RudeFrida app is in this collection, ready to try.'],
    ['p24', 'rude', 'The same competition, one year apart.'],
    ['chal', 'p24', 'The write-up solves the challenges stored here.'],
    ['chal', 'fire', 'The article breaks into an app from this repository.'],
    ['man', 'labs', 'Both exist to be broken, for practice.'],
    ['meta', 'man', 'Both are Python, and both reward careful reading.'],
    ['man', 'more', ''],
    ['chal', 'more', ''],
  ];

  const lines = THREADS.map(([, , why]) => {
    const p = svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
    if (!why) p.classList.add('guess');
    return p;
  });

  const layout = () => THREADS.forEach(([a, b], i) => {
    const [p, q] = [cards[a], cards[b]].map(c => [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2]);
    lines[i].setAttribute('d', `M${p}L${q}`);
  });

  const follow = key => {
    const found = [];
    THREADS.forEach(([a, b, why], i) => {
      const on = a === key || b === key;
      lines[i].classList.toggle('on', on);
      if (on) found.push([a === key ? b : a, why]);
    });
    const near = found.map(([k]) => k);
    for (const k in cards) {
      cards[k].classList.toggle('near', near.includes(k));
      cards[k].classList.toggle('sel', k === key);
    }
    const told = found.filter(([, why]) => why);
    readout.textContent = told.length
      ? told.map(([k, why]) => `${title(k)}: ${why}`).join('\n')
      : 'There is more out there than fits in this log.';
  };
  for (const key in cards) {
    cards[key].addEventListener('pointerenter', () => follow(key));
    cards[key].addEventListener('focusin', () => follow(key));
  }
  // Narrower screens get their own arrangement, so that no thread runs behind an unrelated card
  const list = map.querySelector('ul'), wide = [...list.children].map(c => c.dataset.log);
  const narrow = ['u12', 'u3', 'ios', 'labs', 'rude', 'patch', 'man', 'p24', 'chal', 'meta', 'more', 'fire'];
  const medium = matchMedia('(min-width: 661px) and (max-width: 1000px)');
  const arrange = () => { (medium.matches ? narrow : wide).forEach(k => list.append(cards[k])); layout(); };
  medium.addEventListener('change', arrange);
  if (medium.matches) arrange();

  const size = new ResizeObserver(layout);
  size.observe(map);
  layout();
  follow('rude');

  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Each way to reach me is one branch of the spiral. It writes itself when it first comes into view.
  const mural = document.querySelector('.mural');
  for (const li of document.querySelectorAll('[data-to]')) {
    const arm = mural.querySelector(`[data-arm="${li.dataset.to}"]`), link = li.querySelector('a');
    const light = on => () => { arm.classList.toggle('lit', on); li.classList.toggle('lit', on); };
    for (const el of [li, arm]) {
      el.addEventListener('pointerenter', light(true));
      el.addEventListener('pointerleave', light(false));
    }
    li.addEventListener('focusin', light(true));
    li.addEventListener('focusout', light(false));
    arm.addEventListener('click', () => link.click());
  }
  if (!calm.matches) {
    mural.classList.add('unread');
    const reader = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      mural.classList.remove('unread');
      reader.disconnect();
    }, { threshold: 0.3 });
    reader.observe(mural);
  }

  // The moon picks another planet each time the planets leave the screen
  const planets = $('planets'), worlds = [...planets.children], moon = planets.querySelector('.quantum');
  let home = Math.floor(Math.random() * worlds.length);
  worlds[home].append(moon);
  const watcher = new IntersectionObserver(([seen]) => {
    if (seen.isIntersecting || moon.matches(':focus-visible')) return;
    home = (home + 1 + Math.floor(Math.random() * (worlds.length - 1))) % worlds.length;
    worlds[home].append(moon);
  });
  watcher.observe(planets);
  const comet = Object.assign(document.createElement('span'), { className: 'comet' });
  comet.setAttribute('aria-hidden', 'true');
  planets.before(comet);

  // The marshmallow: click to roast, click again to eat
  const night = document.querySelector('.night'), toast = $('toast'), taste = $('taste'), mallow = $('mallow');
  const STAGES = [
    [0, '#fff6e8', 'Still cold in the middle.'],
    [2500, '#f2cf9b', 'Warm, but it needed longer.'],
    [4500, '#d08a3c', 'Perfect. Golden all the way around.'],
    [8000, '#6b3a1e', 'Crispy. Some people like it that way.'],
    [10500, '#1a1212', 'That is charcoal.'],
  ];
  let stage = -1, timers = [], quiet;
  const speak = (text, time) => { clearTimeout(quiet); taste.textContent = text; if (time) quiet = setTimeout(() => { taste.textContent = ''; }, time); };
  const settle = () => {
    const m = mallow.getBoundingClientRect(), n = night.getBoundingClientRect(), x = m.left + m.width / 2 - n.left, y = m.top + m.height / 2 - n.top;
    Object.assign(toast.style, { left: `${x}px`, top: `${y}px` });
    Object.assign(taste.style, { left: `${Math.max(150, Math.min(n.width - 150, x))}px`, top: `${y - 34}px` });
  };
  toast.addEventListener('click', () => {
    if (stage < 0) {
      timers = STAGES.map(([at, colour], i) => setTimeout(() => {
        stage = i;
        mallow.setAttribute('fill', colour);
        night.classList.toggle('burnt', i === STAGES.length - 1);
      }, at));
      stage = 0;
      toast.setAttribute('aria-label', 'Eat the marshmallow');
      speak('Roasting. Click again to eat it.');
    } else {
      timers.forEach(clearTimeout);
      speak(STAGES[stage][2], 4000);
      stage = -1;
      night.classList.remove('burnt');
      mallow.setAttribute('fill', STAGES[0][1]);
      toast.setAttribute('aria-label', 'Roast the marshmallow');
    }
  });
  toast.addEventListener('pointerenter', () => { if (stage < 0 && !taste.textContent) speak('Roast a marshmallow?', 2500); });
  toast.hidden = false;
  const camp = new ResizeObserver(settle);
  camp.observe(night);

  // "Travelers", in YouTube's own player. Nothing is requested from YouTube until someone asks for it.
  // The whole song is one video. The planets share another, which holds all 63 mixes of the six parts back to back:
  // starting or stopping a part jumps to the same beat of a different mix, so the parts can never drift apart.
  const HOST = 'https://www.youtube-nocookie.com', SONG = 'YR_wIb_n4ZU', MIXES = 'McXfBDL2xtc';
  const PARTS = ['banjo', 'whistle', 'harmonica', 'flute', 'drums', 'piano'];
  const ORDER = `b bw bh bf bd bp bwh bwf bwd bwp bwfd bwfp bwdp bwfdp bwhf bwhd bwhp bwhfd bwhfp bwhdp bhf bhd bhp bhfd bhfp bhdp bhfdp
    bfd bfp bfdp bdp w wh wf wd wp whf whd whp whfd whfp whdp whfdp wfd wfp wfdp wdp h hf hd hp hfd hfp hfdp hdp f fd fp fdp d dp p
    bwhfdp`.split(/\s+/);
  const LENGTH = 41.739; // seconds each mix lasts
  const JOINS = { banjo: 0, harmonica: 20, flute: 41, whistle: 64, drums: 86, piano: 105 }; // seconds into the whole song
  const radio = $('radio'), tube = $('tube'), links = [...document.querySelectorAll('[data-part]')];
  const place = link => (link === moon ? link : link.closest('#planets > li'));
  const chosen = new Set();
  let mode = '', ready = false, sounding = false, state = null, time = 0, from = 0, jumped = 0, turn, starter;

  const perform = () => {
    root.classList.toggle('playing', sounding);
    for (const link of links) {
      const { part } = link.dataset, plays = mode === 'song' ? time >= JOINS[part] : chosen.has(part);
      place(link)?.classList.toggle('on', sounding && plays);
    }
  };
  const label = () => {
    const full = chosen.size === PARTS.length;
    for (const link of links) {
      const { part } = link.dataset;
      const [live, off, on] = part === 'song' ? [mode === 'song', 'Play “Travelers”', 'Stop the music']
        : part === 'all' ? [full, 'Play them all together', 'Stop them all']
        : [chosen.has(part), `Play the ${part}`, `Stop the ${part}`];
      link.classList.toggle('live', live);
      if (link === moon) link.setAttribute('aria-label', live ? on : off);
      else link.textContent = live ? on : off;
    }
    const names = PARTS.filter(part => chosen.has(part));
    $('solo').textContent = !names.length ? '' : full ? ': all six parts' : names.length > 2 ? `: ${names.length} parts together` : `: ${names.join(' and ')}`;
    $('source').href = `https://www.youtube.com/watch?v=${mode === 'mix' ? `${MIXES}&t=${Math.ceil(from)}s` : SONG}`;
  };
  const tell = what => tube.firstElementChild?.contentWindow.postMessage(JSON.stringify(what), HOST);
  const ask = (func, ...args) => { if (ready) tell({ event: 'command', func, args }); };
  const jump = to => {
    time = to;
    if (ready) jumped = performance.now();
    ask('seekTo', to, true);
  };
  const load = (video, second) => {
    const frame = Object.assign(document.createElement('iframe'), {
      title: 'Travelers, on YouTube',
      allow: 'autoplay; encrypted-media; picture-in-picture',
      referrerPolicy: 'strict-origin-when-cross-origin', // YouTube refuses to play without knowing the site
      src: `${HOST}/embed/${video}?autoplay=1&playsinline=1&rel=0&start=${second}&loop=1&playlist=${video}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`,
    });
    frame.addEventListener('load', () => {
      if (frame !== tube.firstElementChild) return;
      tell({ event: 'listening', id: video });
      tell({ event: 'command', func: 'addEventListener', args: ['onError'] });
    });
    ready = sounding = false;
    state = null;
    jumped = -Infinity;
    tube.replaceChildren(frame);
    time = second;
  };
  // No sound to follow any more. When the player failed, say why instead of leaving a black box.
  const silence = (why = '') => {
    clearTimeout(turn);
    tube.textContent = why;
    sounding = false;
    perform();
  };
  const hush = () => {
    const inside = radio.contains(document.activeElement), spot = starter.getBoundingClientRect();
    chosen.clear();
    mode = '';
    silence();
    label();
    radio.hidden = true;
    if (!inside) return;
    // The player is gone, so hand the focus back, or to the section on screen if the visitor has moved on
    let here = starter;
    if (spot.bottom < 0 || spot.top > innerHeight) {
      here = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('section, footer, .soil, .hero') ?? starter;
      if (here !== starter) here.tabIndex = -1;
    }
    here.focus({ preventScroll: true });
  };
  const press = link => {
    const { part } = link.dataset, opening = radio.hidden;
    starter = link;
    if (part === 'song') {
      if (mode === 'song') return hush();
      chosen.clear();
      mode = 'song';
      load(SONG, 0);
    } else {
      if (part !== 'all') chosen.delete(part) || chosen.add(part);
      else if (chosen.size === PARTS.length) chosen.clear();
      else PARTS.forEach(one => chosen.add(one));
      if (!chosen.size) return hush();
      const beat = Math.max(0, time - from) % LENGTH; // taken before the mix changes
      from = ORDER.indexOf(PARTS.filter(one => chosen.has(one)).map(one => one[0]).join('')) * LENGTH;
      if (mode === 'mix' && tube.firstElementChild) {
        jump(from + beat);
        ask('playVideo');
      } else load(MIXES, Math.ceil(from));
      mode = 'mix';
    }
    radio.hidden = false;
    label();
    perform();
    // Make room if the player has just opened over the planets, or over the link that started it
    if (!opening) return;
    const row = part !== 'song' && innerWidth > 860, b = radio.getBoundingClientRect();
    const a = (row ? planets : place(link) ?? link).getBoundingClientRect(), shift = Math.min(a.bottom - b.top + 12, a.top - 8);
    if (a.right > b.left && a.bottom > b.top && shift > 0) scrollBy({ top: shift });
  };
  if (location.protocol.startsWith('http')) {
    for (const link of links) {
      link.setAttribute('role', 'button');
      link.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); link.click(); } });
      link.addEventListener('click', e => { e.preventDefault(); press(link); });
      if (link !== moon) place(link)?.querySelector('svg').addEventListener('click', () => link.click());
    }
    planets.classList.add('ready');
    $('hush').addEventListener('click', hush);
    // The player reports its state and position, and the planets follow
    addEventListener('message', e => {
      if (e.origin !== HOST || !mode || e.source !== tube.firstElementChild?.contentWindow) return;
      let event, info;
      try { ({ event, info } = JSON.parse(e.data)); } catch { return; }
      if (event === 'onError') return silence('YouTube stopped playing this here. Try the link below.');
      const { playerState, currentTime: at } = info ?? {}, since = performance.now() - jumped;
      ready = true;
      if (typeof playerState === 'number') state = playerState;
      // 1 is playing. 3 is loading, which only quiets the planets when it takes long.
      if (state !== 3 || since > 2000) sounding = state === 1;
      if (typeof at === 'number') {
        const right = mode === 'song' || (at > from - 0.3 && at < from + LENGTH);
        if (!right && state === 1 && since > 1500) jump(time > from + LENGTH - 1 ? from : time); // chosen before the player was ready, or a loop that came late
        else if (right && since > 700) time = at;
      }
      clearTimeout(turn);
      if (mode === 'mix' && sounding) turn = setTimeout(() => jump(from), (from + LENGTH - time) * 1000); // every mix loops
      perform();
    });
    document.addEventListener('securitypolicyviolation', e => {
      if (e.effectiveDirective === 'frame-src' && mode) silence('The player can’t load here. Try the link below.');
    });
  } else {
    for (const link of links) {
      link.target = '_blank'; // YouTube won't play inside a page opened straight from disk
      link.rel = 'noopener';
    }
  }

  // Twenty-two minutes, then the Sun explodes and you wake up again
  const LOOP = 22 * 60, blast = $('blast');
  let began = performance.now(), fading;
  const dying = () => root.classList.contains('nova');
  const wakeUp = () => {
    clearTimeout(fading);
    began = performance.now();
    root.classList.remove('nova');
    tick();
  };
  // You always wake up at the camp, so the page goes back to its start
  const startOver = () => {
    try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch { /* some previews forbid it */ }
    const up = () => scrollTo({ top: 0, behavior: 'instant' });
    up();
    requestAnimationFrame(() => { up(); requestAnimationFrame(up); }); // a menu link may still be scrolling the page
    $('main').focus({ preventScroll: true });
  };
  const explode = () => {
    if (dying()) return;
    const box = planets.getBoundingClientRect(), corner = planets.offsetParent.getBoundingClientRect(), inView = box.top < innerHeight && box.bottom > 0;
    const sun = innerWidth > 860 ? [box.left - box.width * 0.08, box.top + Math.min(113, innerWidth * 0.082)] : [corner.right, corner.top - 18];
    blast.style.setProperty('--x', inView ? `${sun[0]}px` : '50%');
    blast.style.setProperty('--y', inView ? `${sun[1]}px` : '-30px');
    root.classList.add('nova');
    fading = setTimeout(() => {
      wakeUp();
      root.classList.toggle('again'); // replays the opening eyes
      startOver();
      document.dispatchEvent(new Event('newloop'));
    }, 5400);
  };
  let stopped = 0; // when the page was paused
  const tick = () => {
    if (stopped) return;
    const gone = Math.floor((performance.now() - began) / 1000), left = Math.max(0, LOOP - gone);
    $('left').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    planets.style.setProperty('--age', dying() ? 1 : Math.min(1, gone / LOOP).toFixed(3));
    if (left || dying()) return;
    if (calm.matches || document.hidden) began = performance.now();
    else explode();
  };
  $('now').addEventListener('click', explode);
  $('loop').hidden = calm.matches;
  tick();
  setInterval(tick, 1000);

  const pause = document.querySelector('[data-still]');
  pause.hidden = calm.matches;
  pause.addEventListener('click', () => {
    const on = root.classList.toggle('still');
    pause.setAttribute('aria-pressed', on);
    $('now').hidden = on;
    if (dying()) wakeUp();
    if (on) stopped = performance.now();
    else { began += performance.now() - stopped; stopped = 0; tick(); }
    document.dispatchEvent(new Event('motion'));
  });
}
