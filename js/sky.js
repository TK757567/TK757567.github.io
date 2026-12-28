// The real night sky over Amman, looking south. The night runs by itself, about three minutes every second.
{
  const LAT = 31.95, LON = 35.93, ZONE = 3 * 36e5; // Amman, UTC+3 all year
  const FIRST = 20 * 60, LENGTH = 480, HOUR = 36e5, DAY = 864e5; // from 20:00 to 04:00
  const PACE = 3; // minutes of night per second
  const $ = id => document.getElementById(id);
  const canvas = $('sky'), ctx = canvas.getContext('2d'), night = canvas.parentElement, slider = $('hour');
  const intro = document.querySelector('.intro'), quote = document.querySelector('.linger'), nav = document.querySelector('nav'), land = document.querySelector('.land');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const R = Math.PI / 180, TILT = 35 * R;
  const FONT = '600 14px Archivo, Arial, sans-serif';
  const PLANETS = { Venus: '#fffbe8', Mars: '#ff8a5c', Jupiter: '#ffe2b0', Saturn: '#f1d493' };
  const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

  // The night in question: this evening, or the one still going if it is before 04:00 in Amman
  const local = Date.now() + ZONE;
  const evening = Math.floor((local - 4 * HOUR) / DAY) * DAY - ZONE + FIRST * 6e4;
  const since = (Date.now() - evening) / 6e4;
  let minute = since >= 0 && since < LENGTH - 60 ? since : 90;

  const project = ({ alt, az }, v) => {
    const a = alt * R, d = (az - 180) * R;
    const k = 2 / (1 + Math.sin(TILT) * Math.sin(a) + Math.cos(TILT) * Math.cos(a) * Math.cos(d));
    return [v.x + v.s * k * Math.cos(a) * Math.sin(d), v.y - v.s * k * (Math.cos(TILT) * Math.sin(a) - Math.sin(TILT) * Math.cos(a) * Math.cos(d))];
  };
  const starColour = bv => bv < 0.1 ? '#d6e6ff' : bv < 0.6 ? '#ffffff' : bv < 1.1 ? '#fff0d0' : '#ffd0a0';
  const vector = ({ alt, az }) => [Math.cos(alt * R) * Math.sin(az * R), Math.cos(alt * R) * Math.cos(az * R), Math.sin(alt * R)];
  const disc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

  // Sizes, measured once and again after every resize
  let view, w, h, ground, words;
  const measure = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2), top = night.getBoundingClientRect().top;
    w = night.clientWidth;
    h = night.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ground = land.getBoundingClientRect().height;
    const skyline = h - ground * 0.24, s = Math.max(w * 0.26, skyline * 0.6); // fits the horizon to just past overhead
    view = { s, x: w > 860 ? w * 0.6 : w / 2, y: skyline - s * 2 * Math.tan(TILT / 2) };
    words = [intro, quote, nav].map(el => {
      const b = el.getBoundingClientRect();
      return { l: b.left - 16, r: b.right + 16, t: b.top - top - 8, b: b.bottom - top + 8 };
    });
  };
  // Keep the sky quiet behind the words
  const behind = (x, y, pad = 0) => words.some(b => x > b.l - pad && x < b.r + pad && y > b.t - pad && y < b.b + pad);

  // As in the game, a star explodes now and then. These are the only invented lights up there.
  const dead = new Map();
  let nextDeath = 9000, launch = -1e9;
  const explode = (now, places) => {
    const pick = places[Math.floor(Math.random() * places.length)];
    if (pick !== undefined) dead.set(pick, now);
    nextDeath = now + 7000 + Math.random() * 8000;
  };
  const flare = (x, y, age) => {
    const size = age < 0.18 ? age / 0.18 : (1 - age) ** 1.6, r = 4 + 30 * size;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.2, 'rgba(190,232,255,.9)');
    g.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.globalAlpha = Math.min(1, size * 1.4);
    ctx.fillStyle = g;
    disc(x, y, r);
  };
  // Every loop opens with a probe fired across the sky
  const probe = age => {
    if (behind(w * (0.74 + 0.3 * age), h * 0.5 - h * 0.55 * age + h * 0.12 * age * age, 30)) return;
    const at = q => [w * (0.74 + 0.3 * q), h * 0.5 - h * 0.55 * q + h * 0.12 * q * q], [x, y] = at(age), [u, v] = at(Math.max(0, age - 0.22));
    const g = ctx.createLinearGradient(x, y, u, v);
    g.addColorStop(0, '#fff3dc');
    g.addColorStop(1, 'rgba(255,148,80,0)');
    ctx.globalAlpha = 1;
    ctx.strokeStyle = g;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v); ctx.stroke();
    ctx.fillStyle = '#fff';
    disc(x, y, 3);
  };

  const shown = new Map(); // label -> how visible it is, so that labels fade instead of blinking
  const draw = (when, now, smooth) => {
    ctx.clearRect(0, 0, w, h);
    const lst = Astro.sidereal(when, LON), { s } = view;
    const see = (ra, dec, r) => Astro.horizon({ ra, dec, r }, lst, LAT);

    ctx.lineWidth = 1;
    ctx.strokeStyle = '#cfe6e2';
    for (const l of LINES) {
      let a = see(l[0], l[1]), p = project(a, view);
      for (let i = 2; i + 1 < l.length; i += 2) {
        const b = see(l[i], l[i + 1]), q = project(b, view);
        if ((a.alt >= 0 || b.alt >= 0) && Math.hypot(p[0] - q[0], p[1] - q[1]) <= s) {
          ctx.globalAlpha = behind(...p) || behind(...q) ? 0.07 : 0.24;
          ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke();
        }
        a = b;
        p = q;
      }
    }

    const labels = [], placed = [], places = [], flares = [];
    STARS.forEach(([ra, dec, mag, bv, name], i) => {
      const at = see(ra, dec);
      if (at.alt < 0) return;
      const [x, y] = project(at, view);
      if (x < -5 || x > w + 5 || y < -5) return;
      const hush = behind(x, y);
      if (dead.has(i)) {
        const age = (now - dead.get(i)) / 5000;
        if (age < 1 && smooth) flares.push([x, y, age]);
        return;
      }
      ctx.globalAlpha = Math.min(1, at.alt / 10 + 0.15) * (hush ? 0.15 : 1);
      ctx.fillStyle = starColour(bv);
      disc(x, y, Math.max(0.6, 3.3 - mag * 0.62));
      if (name && !hush && at.alt > 4) labels.push([x, y, name, 10]);
      if (!name && mag > 2.5 && at.alt > 25 && !behind(x, y, 40)) places.push(i);
    });
    flares.forEach(f => flare(...f));
    if (smooth && now > nextDeath) explode(now, places);

    const up = [];
    for (const name in PLANETS) {
      const b = Astro.body(name, when), at = see(b.ra, b.dec);
      if (at.alt < 3) continue;
      up.push(name);
      const [x, y] = project(at, view), hush = behind(x, y);
      if (x < 8 || x > w - 8 || y < 8) continue;
      ctx.globalAlpha = hush ? 0.15 : 1;
      ctx.fillStyle = PLANETS[name];
      disc(x, y, 5.5);
      if (name === 'Saturn') { ctx.strokeStyle = PLANETS[name]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, 11, 3.5, -0.35, 0, 7); ctx.stroke(); }
      if (!hush) labels.unshift([x, y, name, 14]);
    }

    const moon = Astro.body('Moon', when), at = see(moon.ra, moon.dec, moon.r);
    if (at.alt > 0) {
      const sun = Astro.body('Sun', when), [x, y] = project(at, view), m = Math.max(15, Math.min(24, w / 60));
      // Step a little way along the great circle towards the Sun: that is where the bright side points
      const a = vector(at), b = vector(see(sun.ra, sun.dec)), n = a.map((q, i) => q + 0.01 * b[i]);
      const [sx, sy] = project({ alt: Math.atan2(n[2], Math.hypot(n[0], n[1])) / R, az: Math.atan2(n[0], n[1]) / R }, view);
      const near = Math.max(...words.map(b => Math.min(x - b.l, b.r - x, y - b.t, b.b - y))) + m; // how far it reaches behind the words
      const hush = near > 0, seen = x > -m && x < w + m && y > -m;
      ctx.globalAlpha = 1 - 0.75 * Math.max(0, Math.min(1, (near + 16) / 16));
      const glow = ctx.createRadialGradient(x, y, m, x, y, m * 6);
      glow.addColorStop(0, `rgba(255,240,226,${0.4 * moon.lit})`);
      glow.addColorStop(1, 'rgba(255,240,226,0)');
      ctx.fillStyle = glow;
      disc(x, y, m * 6);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(sy - y, sx - x));
      ctx.fillStyle = '#27474a';
      disc(0, 0, m);
      ctx.fillStyle = '#fff0e2';
      ctx.beginPath();
      ctx.arc(0, 0, m, -Math.PI / 2, Math.PI / 2);
      ctx.ellipse(0, 0, m * Math.abs(1 - 2 * moon.lit), m, 0, Math.PI / 2, -Math.PI / 2, moon.lit < 0.5);
      ctx.fill();
      ctx.restore();
      if (seen) placed.push([x - m, y - m, x + m, y + m]);
      if (seen && !hush) labels.unshift([x, y, 'Moon', m + 8]);
    }

    const flight = (now - launch) / 5200;
    if (smooth && flight > 0 && flight < 1.3) probe(flight);

    ctx.font = FONT;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f3f7f4';
    const current = new Set();
    for (const [x, y, name, gap] of labels) {
      const tw = ctx.measureText(name).width, old = shown.get(name);
      const best = x + gap + tw < w - (old?.right === false ? 40 : 8);
      const right = smooth && old?.on ? old.right : best; // fade out on the old side before moving to the other
      const lx = right ? x + gap : x - gap - tw;
      const r = [lx - 4, y - 11, lx + tw + 4, y + 11];
      const free = right === best && !(r[0] < 0 || r[2] > w || r[1] < 60 || y > h - ground * (x > w * 0.78 ? 1.15 : 0.5)
        || words.some(b => r[0] < b.r && r[2] > b.l && r[1] < b.b && r[3] > b.t)
        || placed.some(p => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1]));
      if (free) placed.push(r);
      const from = old?.on ?? 0, on = smooth ? Math.max(0, Math.min(1, from + (free ? 0.05 : -0.1))) : +free;
      shown.set(name, { on, right });
      current.add(name);
      if (!on) continue;
      ctx.globalAlpha = 0.85 * on;
      ctx.fillText(name, lx, y);
    }
    for (const name of shown.keys()) if (!current.has(name)) shown.delete(name);
    ctx.globalAlpha = 1;
    return { moon, at, up };
  };

  const list = names => names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0];
  const frozen = () => calm.matches || document.documentElement.classList.contains('still');
  const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const render = (now = performance.now(), smooth = false) => {
    const { moon, at, up } = draw(evening + minute * 6e4, now, smooth);
    const when = evening + Math.floor(minute / 5) * 3e5; // the clock moves in steps of five minutes
    const clock = new Date(when + ZONE).toISOString().slice(11, 16);
    const date = new Date(when + ZONE).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    const where = at.alt > 0 ? `in the ${COMPASS[Math.round(at.az / 45) % 8]}` : 'below the horizon';
    const planets = up.length ? `${list(up)} ${up.length > 1 ? 'are' : 'is'} up` : 'no bright planets are up';
    say($('clock'), clock);
    slider.value = minute;
    slider.setAttribute('aria-valuetext', clock);
    say($('skytext'), `This is the real sky over Amman on ${date}${frozen() ? '' : ', sped up'}. The Moon is ${Math.round(moon.lit * 100)}% lit and ${where}, and ${planets}.${frozen() ? '' : ' Only the exploding stars are made up.'}`);
  };

  // Time passes while someone can see it, unless they hold the slider or pause the page
  let last = 0, frame = 0, held = false, seen = true, fade;
  const stay = () => { clearTimeout(fade); canvas.classList.remove('dim'); }; // someone took the slider while the night was ending
  const moving = () => seen && !held && !document.hidden && !frozen();
  const newNight = () => { minute = 0; dead.clear(); launch = performance.now() + 1500; };
  const step = now => {
    frame = moving() ? requestAnimationFrame(step) : 0;
    if (!frame || now - last < 30) return;
    minute += Math.min(now - last, 100) / 1000 * PACE;
    last = now;
    if (minute >= LENGTH) {
      minute = LENGTH;
      if (!canvas.classList.contains('dim')) {
        canvas.classList.add('dim');
        fade = setTimeout(() => { newNight(); canvas.classList.remove('dim'); }, 1300);
      }
    }
    render(now, true);
  };
  const wake = () => { if (!frame && moving()) { last = performance.now(); frame = requestAnimationFrame(step); } };

  const hold = state => { held = state; if (state) stay(); wake(); };
  slider.addEventListener('focus', () => hold(true));
  slider.addEventListener('blur', () => hold(false));
  slider.addEventListener('pointerdown', () => hold(true));
  slider.addEventListener('pointerup', () => { slider.blur(); hold(false); });
  slider.addEventListener('pointercancel', () => { slider.blur(); hold(false); });
  slider.addEventListener('input', () => { stay(); minute = +slider.value; requestAnimationFrame(() => render()); });
  slider.addEventListener('keydown', e => {
    const by = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[e.key];
    if (!by) return;
    e.preventDefault();
    stay();
    minute = Math.max(0, Math.min(LENGTH, minute + by));
    render();
  });
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('motion', () => { render(performance.now(), true); wake(); });
  document.addEventListener('newloop', () => { stay(); newNight(); render(); wake(); });
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
  watch.observe(night);
  const size = new ResizeObserver(() => { measure(); render(performance.now(), !!frame); });
  size.observe(night);
  size.observe(intro);

  $('dial').hidden = false;
  document.fonts?.ready.then(() => { measure(); render(performance.now(), !!frame); });
  measure();
  render();
  launch = performance.now() + 2200;
  wake();
}
