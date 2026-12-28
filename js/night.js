/* For browsers that force a dark mode of their own on every page, above all Samsung Internet. It turns dark shapes light,
   so the camp became grey, and it ignores pages that say they are dark already. Pictures keep their colours, so this
   notices the change. Large drawings are replaced by pictures, which web-site-admin/night.py makes. Everything that moves
   is painted here on canvases, and style.css goes on moving it. */
(() => {
  const here = new URL('../night/', document.currentScript.src).href, SVG = 'http://www.w3.org/2000/svg';
  const LIVE = '.wave,.flame,.beacon,.embers,.notes,.steam,.sand,#mallow';  // not in the pictures, because they move
  const $$ = q => document.querySelectorAll(q);
  const sheet = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

  /** Load a picture and hand it over on a canvas, where that browser does not even dim it. */
  const load = (name, use) => {
    const picture = new Image();
    picture.onload = () => {
      const canvas = sheet(picture.naturalWidth, picture.naturalHeight);
      canvas.getContext('2d').drawImage(picture, 0, 0);
      use(canvas);
    };
    picture.src = here + name + '.webp';
  };
  /** A place for a canvas inside a drawing, in the drawing's own units. */
  const frame = (canvas, x, y, width, height) => {
    const place = document.createElementNS(SVG, 'foreignObject');
    for (const [k, v] of Object.entries({ x, y, width, height })) place.setAttribute(k, v);
    Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%' });
    place.append(canvas);
    return place;
  };
  const hide = drawing => {
    for (const part of drawing.children) {
      if (part.matches(LIVE)) continue;
      if (part.querySelector(LIVE)) hide(part); else part.setAttribute('display', 'none');
    }
  };

  const DRAWN = /^(g|path|circle|ellipse|rect)$/;
  const group = () => document.createElementNS(SVG, 'g');
  /** What fill="url(#fog)" and the like point to */
  const target = value => document.getElementById(value.match(/#([\w-]+)/)?.[1]);
  const outline = shape => {
    const line = new Path2D(shape.getAttribute('d') ?? ''), at = name => shape[name].baseVal.value;
    if (shape.localName === 'circle') line.arc(at('cx'), at('cy'), at('r'), 0, 7);
    if (shape.localName === 'ellipse') line.ellipse(at('cx'), at('cy'), at('rx'), at('ry'), 0, 0, 7);
    if (shape.localName === 'rect') line.roundRect(at('x'), at('y'), at('width'), at('height'), at('rx'));
    return line;
  };
  const colour = (pen, value, shape) => {
    const gradient = target(value);
    if (!gradient) return value;
    const { x, y, width, height } = shape.getBBox(), middle = [x + width / 2, y + height / 2], light = pen.createRadialGradient(...middle, 0, ...middle, width / 2);
    for (const stop of gradient.children) {
      const { stopColor, stopOpacity } = getComputedStyle(stop);
      light.addColorStop(stop.offset.baseVal, `rgb(${stopColor.match(/\d+/g).slice(0, 3).join(' ')}/${stopOpacity})`);
    }
    return light;
  };
  /** Paint a part of a drawing with everything in it */
  const paint = (pen, part) => {
    if (!DRAWN.test(part.localName)) return;
    const look = getComputedStyle(part), clip = target(look.clipPath);
    pen.save();
    for (const { matrix: m } of Array.from(part.transform.baseVal)) pen.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    if (clip) pen.clip(outline(clip.firstElementChild));
    pen.globalAlpha *= look.opacity;
    if (part.localName === 'g') for (const child of part.children) paint(pen, child);
    else {
      const line = outline(part);
      if (look.fill !== 'none') {
        pen.fillStyle = colour(pen, look.fill, part);
        pen.fill(line);
      }
      if (look.stroke !== 'none') {
        Object.assign(pen, { strokeStyle: colour(pen, look.stroke, part), lineWidth: parseFloat(look.strokeWidth), lineCap: look.strokeLinecap, lineJoin: look.strokeLinejoin, miterLimit: look.strokeMiterlimit });
        pen.stroke(line);
      }
    }
    pen.restore();
  };
  /** Put parts that stand next to each other on one canvas, which takes their place */
  const settle = parts => {
    const all = group();
    parts[0].before(all);
    all.append(...parts);
    const box = all.getBBox(), m = all.getScreenCTM(), sharp = Math.min(6, Math.max(3, Math.hypot(m.a, m.b) * devicePixelRatio));
    const edge = 1 + Math.max(0, ...Array.from(all.querySelectorAll('[stroke-width]'), line => +line.getAttribute('stroke-width')));
    const x = Math.floor(box.x - edge), y = Math.floor(box.y - edge), width = Math.ceil(box.x + box.width + edge) - x, height = Math.ceil(box.y + box.height + edge) - y;
    const canvas = sheet(Math.ceil(width * sharp), Math.ceil(height * sharp)), pen = canvas.getContext('2d');
    pen.scale(canvas.width / width, canvas.height / height);
    pen.translate(-x, -y);
    paint(pen, all);
    all.replaceWith(frame(canvas, x, y, width, height));
  };
  /** One shape that moves: a group around it moves instead */
  const lift = shape => {
    const mover = group();
    for (const name of ['class', 'transform']) {
      if (shape.hasAttribute(name)) mover.setAttribute(name, shape.getAttribute(name));
      shape.removeAttribute(name);
    }
    shape.before(mover);
    mover.append(shape);
    settle([shape]);
  };
  const moves = part => part.matches(LIVE) || getComputedStyle(part).animationName !== 'none';
  /** Paint a drawing in as many pieces as it takes to let every part move like before */
  const pieces = drawing => {
    let still = [];
    const done = () => {
      if (still.length) settle(still);
      still = [];
    };
    for (const part of [...drawing.children]) {
      if (!DRAWN.test(part.localName)) continue;
      if (![part, ...part.querySelectorAll('*')].some(moves)) {
        still.push(part);
        continue;
      }
      done();
      if (part.matches(LIVE)) continue;
      if (part.localName === 'g') pieces(part); else lift(part);
    }
    done();
  };
  const swap = (drawing, name, ...box) => drawing && load(name, canvas => {
    hide(drawing);
    drawing.prepend(frame(canvas, ...box));
    drawing.querySelectorAll('.flame,.beacon').forEach(lift);
  });

  /** Fill a round canvas like a radial-gradient() in style.css: [where, colour], ... */
  const glow = (canvas, ...stops) => {
    const half = canvas.width / 2, pen = canvas.getContext('2d'), light = pen.createRadialGradient(half, half, 0, half, half, half * Math.SQRT2);
    for (const stop of stops) light.addColorStop(...stop);
    pen.fillStyle = light;
    pen.fillRect(0, 0, canvas.width, canvas.height);
  };
  /** The Sun, which reddens with age, and the light of its explosion. Same colours as .planets::before and .blast::before. */
  const sunAndFlash = (planets, blast) => {
    const sun = sheet(480, 480), flash = sheet(512, 512);
    const mix = (young, old, age) => `rgb(${young.map((v, i) => Math.round(v + (old[i] - v) * age))})`;
    const paint = () => {
      const age = +planets.style.getPropertyValue('--age') || 0;
      const core = mix([255, 244, 216], [255, 179, 107], age), body = mix([255, 194, 122], [244, 81, 44], age), rim = mix([255, 143, 77], [179, 32, 26], age);
      glow(sun, [0.3, core], [0.31, body], [0.62, body], [0.63, rim]);
    };
    glow(flash, [0.3, '#f2fbff'], [0.6, '#cfefff'], [1, '#7fcfff']);
    paint();
    new MutationObserver(paint).observe(planets, { attributes: true, attributeFilter: ['style'] });
    sun.className = 'sun';
    flash.className = 'flash';
    sun.setAttribute('aria-hidden', 'true');
    planets.append(sun);
    blast.append(flash);
  };

  /** The stars of the PwnSec chart, like .plot li::before */
  const star = li => {
    const size = 36 * Math.max(1, Math.round(devicePixelRatio)), canvas = sheet(size, size), pen = canvas.getContext('2d');
    pen.fillStyle = '#fff4d8';
    [[50, 0], [58, 42], [100, 50], [58, 58], [50, 100], [42, 58], [0, 50], [42, 42]].forEach(([x, y]) => pen.lineTo(x / 100 * size, y / 100 * size));
    pen.fill();
    canvas.className = 'star';
    li.prepend(canvas);
  };
  /** The slider keeps working underneath. This only shows it in its own colours, like input[type=range] */
  const knob = slider => {
    const canvas = sheet(0, 0), pen = canvas.getContext('2d');
    let shown = '';
    const paint = () => {
      const wide = slider.clientWidth, sharp = Math.max(2, devicePixelRatio), now = [slider.value, wide, sharp, slider.offsetTop].join();
      if (now === shown || !wide) return;
      shown = now;
      canvas.width = wide * sharp;
      canvas.height = 44 * sharp;
      canvas.style.top = slider.offsetTop + 'px';
      pen.scale(sharp, sharp);
      const x = 14 + (wide - 28) * (slider.value - slider.min) / (slider.max - slider.min);
      const line = (colour, width, from, to) => {
        pen.strokeStyle = colour;
        pen.lineWidth = width;
        pen.lineCap = 'round';
        pen.beginPath();
        pen.moveTo(from, 22);
        pen.lineTo(to, 22);
        pen.stroke();
      };
      line('#a5806c', 6, 3, wide - 3);
      line('#f9e7d3', 28, x, x);
      line('#ff9450', 20, x, x);
    };
    canvas.className = 'knob';
    slider.after(canvas);
    paint();
    slider.addEventListener('input', paint);
    new MutationObserver(paint).observe(slider, { attributes: true }); // sky.js moves it and says so in an attribute
    new ResizeObserver(paint).observe(slider);
  };
  const tail = comet => {
    const canvas = sheet(300, 28), pen = canvas.getContext('2d'), light = pen.createLinearGradient(0, 0, 300, 0);
    [[0, 'rgb(150 225 255/0)'], [0.78, 'rgb(150 225 255/.55)'], [0.92, '#e9fbff']].forEach(stop => light.addColorStop(...stop));
    pen.fillStyle = light;
    pen.fillRect(0, 0, 300, 28);
    comet.append(canvas);
  };

  function repaint() {
    $$('.plot li').forEach(star);
    $$('#hour').forEach(knob);
    $$('.comet').forEach(tail);
    document.documentElement.classList.add('repainted');  // the moon, in style.css
    const planets = document.getElementById('planets');
    if (planets) sunAndFlash(planets, document.getElementById('blast'));
    swap(document.querySelector('.night .land'), 'camp', 0, -40, 1600, 600);
    swap(document.querySelector('.low'), 'hills', 0, 220, 1600, 330);
    $$('.planets li > svg').forEach(pieces);
    $$('.years svg').forEach((drawing, i) => swap(drawing, 'roast' + (i + 1), -14, -28, 160, 168));
    for (const hills of $$('img.range')) load('hills', canvas => { canvas.className = hills.className; hills.replaceWith(canvas); });
  }

  if (location.search === '?repaint') return repaint();  // to look at it in any browser

  // A dark tree in front of a dark sky, next to a fire. Did the tree come out light while the rest stayed as it was?
  const probe = new Image();
  probe.onload = () => {
    const pen = sheet(810, 174).getContext('2d');
    pen.drawImage(probe, 0, 0, 810, 174);
    let at;
    try {
      at = [[150, 110], [150, 90], [20, 20], [400, 20], [705, 87]].map(([x, y]) => [...pen.getImageData(x, y, 1, 1).data]);
    } catch { return; }  // opened as a file, where a page may not look at its own pictures
    const [tree, tree2, sky, sky2, fire] = at, sum = c => c[0] + c[1] + c[2];
    if (sum(tree) > 240 && `${tree}` === `${tree2}` && sum(sky) < 260 && `${sky}` === `${sky2}` && fire[0] > 170 && fire[2] < 140) repaint();
  };
  probe.src = here + 'probe.svg';
})();
