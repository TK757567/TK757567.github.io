/* Blog: writing that draws itself, reading progress, copying code and looking at pictures up close */
(() => {
  const all = (q, from = document) => [...from.querySelectorAll(q)];
  const make = (tag, props) => Object.assign(document.createElement(tag), props);

  // Links glide to their place on a page. Whoever comes from another page is there at once.
  addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('smooth'), 200));

  // Addresses without index.html when the site is online. Opened as files, the full name is needed.
  if (location.protocol !== 'file:') for (const a of all('a[href*="index.html"]:not([href*=":"])')) {
    a.setAttribute('href', a.getAttribute('href').replace(/(^|\/)index\.html(?=#|$)/, '$1').replace(/^(?=#|$)/, './'));
  }

  // Writing appears when you get to it
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seen = new IntersectionObserver(list => {
      for (const e of list) if (e.isIntersecting) { e.target.classList.remove('unread'); seen.unobserve(e.target); }
    }, { threshold: .3 });
    for (const w of all('.writing')) { w.classList.add('unread'); w.getBoundingClientRect(); seen.observe(w); }
  }

  // Once read, it stays translated. This is only remembered in this browser.
  let known = [];
  try { known = [JSON.parse(localStorage.getItem('blog-read')) ?? []].flat(); } catch {}
  for (const li of all('li[data-post]')) if (known.includes(li.dataset.post)) {
    li.classList.add('known');
    li.querySelector('.facts').append(make('span', { textContent: 'Read' }));
  }

  const post = document.querySelector('.post');
  if (!post) return;

  // The spiral next to a post is translated as you read, one branch for every part
  const text = post.querySelector('.text'), told = post.querySelector('.told');
  const links = all('.contents a'), parts = links.map(a => document.getElementById(a.hash.slice(1))), arms = all('.side .arm');
  let due = 0;
  const read = () => {
    due = 0;
    const b = text.getBoundingClientRect(), line = innerHeight * .7;
    const end = document.documentElement.scrollHeight - innerHeight - scrollY < 4;
    const done = end ? 1 : Math.min(1, Math.max(0, (line - b.top) / b.height));
    told.style.strokeDasharray = `${done} 2`;
    const at = parts.findLastIndex(p => p.getBoundingClientRect().top < innerHeight * .4);
    links.forEach((a, i) => i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    arms.forEach((a, i) => a.classList.toggle('lit', done === 1 || i <= at));
    if (done === 1 && !known.includes(post.dataset.post)) {
      known.push(post.dataset.post);
      try { localStorage.setItem('blog-read', JSON.stringify(known)); } catch {}
    }
  };
  const later = () => { due ||= requestAnimationFrame(read); };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
  later();

  // Copy code
  for (const box of all('.code')) {
    const b = make('button', { type: 'button', textContent: 'Copy' }), code = box.querySelector('code');
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(code.textContent); } catch {
        getSelection().selectAllChildren(code);
        document.execCommand('copy');
        getSelection().removeAllRanges();
      }
      b.textContent = 'Copied';
      setTimeout(() => { b.textContent = 'Copy'; }, 1800);
    };
    box.append(b);
  }

  // Moving pictures can be stopped
  for (const p of all('.shot picture')) {
    const s = p.querySelector('source'), b = make('button', { type: 'button' });
    let stopped = matchMedia(s.media).matches;
    const set = () => { s.media = stopped ? 'all' : 'not all'; b.textContent = stopped ? 'Play' : 'Pause'; };
    b.onclick = () => { stopped = !stopped; set(); };
    set();
    p.after(b);
  }

  // Pictures open in full
  const box = make('dialog', { className: 'full' }), shut = make('button', { type: 'button', textContent: 'Close' }), big = make('img', {});
  box.setAttribute('aria-label', 'Picture');
  box.append(shut, big);
  document.body.append(box);
  shut.onclick = () => box.close();
  big.onclick = e => {  // to its real size and back, keeping the spot you pointed at in place
    const spot = () => { const r = big.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, [x, y, w, h] = spot();
    big.classList.toggle('real');
    const [X, Y, W, H] = spot();
    box.scrollBy(X + (e.clientX - x) / w * W - e.clientX, Y + (e.clientY - y) / h * H - e.clientY);
  };
  box.onclick = e => { if (e.target === box) box.close(); };
  text.addEventListener('click', e => {
    const a = e.target.closest('.shot a');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !box.showModal) return;
    e.preventDefault();
    const img = a.querySelector('img');
    big.className = '';
    big.src = a.href;
    big.alt = img.alt;
    box.showModal();
    box.scrollTo(0, 0);
  });
})();
