// MIT. Pointer path: CursorSwarm, © 2026 ZhengLinLei (see CursorSwarm-LICENSE.txt).
(() => {
  const root = document.body;
  if (!root?.matches('[data-build-mode]') || root.querySelector('.ab-layer')) return;
  const layer = document.createElement('div');
  layer.className = 'ab-layer';
  layer.setAttribute('aria-hidden', 'true');
  root.append(layer);
  if (getComputedStyle(layer).getPropertyValue('--ab-ready').trim() !== 'yes') {
    layer.remove();
    return;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const jobs = new Map();
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  let frame, last = performance.now(), moved = -Infinity, y = scrollY, jump = false;

  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function collect() {
    for (const [el, job] of jobs) {
      if (root.contains(el) && el.hasAttribute('data-build')) continue;
      el.style.removeProperty('--ab-mask');
      job.badge.remove();
      jobs.delete(el);
    }
    for (const el of root.querySelectorAll('[data-build]')) {
      if (jobs.has(el)) continue;
      const badge = document.createElement('div');
      badge.className = 'ab-job';
      badge.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 2l7.6 19.2 2.7-8 7.9-2.8z" stroke-width="1.3" stroke-linejoin="round"/></svg><span></span>';
      layer.append(badge);
      jobs.set(el, { el, badge, progress: 0 });
    }
    queue();
  }

  function obstacles() {
    const boxes = [];
    for (const el of root.querySelectorAll('input,textarea,select,button,a,summary,[contenteditable],[role="tab"],[data-build-protect]'))
      boxes.push(...el.getClientRects());
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.data.trim() || layer.contains(node)) continue;
      range.selectNodeContents(node);
      boxes.push(...range.getClientRects());
    }
    return boxes;
  }

  function draw(now) {
    frame = 0;
    const dt = clamp(now - last, 1, 48);
    last = now;
    const home = root.dataset.buildMode === 'home';
    const motion = !reduced.matches && getComputedStyle(layer).getPropertyValue('--ab-ready').trim() === 'yes';
    const recent = motion && now - moved < 155;
    const doc = document.documentElement;
    const view = doc.clientHeight;
    const bounds = layer.getBoundingClientRect();
    const left = Math.max(0, bounds.left), right = Math.min(doc.clientWidth, bounds.right);
    const tasks = [];
    for (const job of jobs.values()) {
      const { el, badge } = job;
      const r = el.getBoundingClientRect();
      const closed = el.closest('details:not([open])');
      const visible = r.width && r.height && r.bottom > 0 && r.top < view &&
        r.right > left && r.left < right && (!closed || closed.querySelector('summary')?.contains(el));
      if (!visible || !motion || el.matches(':focus-within')) {
        job.progress = visible ? 1 : 0;
        job.active = job.entering = false;
        badge.style.visibility = 'hidden';
        el.style.removeProperty('--ab-mask');
        continue;
      }
      if (job.started == null || !job.progress && !job.entering) job.started = now;
      if (!job.progress) job.entering = true;
      const band = clamp(r.height * .8, 78, 200);
      const target = recent ? Math.min(scrollY < 2 ? 1 : clamp(r.bottom / band),
        scrollY + view >= doc.scrollHeight - 2 ? 1 : clamp((view - r.top) / band)) : 1;
      const pace = target < job.progress ? 165 : job.entering ? 540 : 300;
      const step = dt / pace;
      const next = !home && !recent && now - Math.max(job.started, moved) > 2100
        ? 1 : job.progress + clamp(target - job.progress, -step, step);
      if (next === 1 || next === job.progress) {
        job.progress = next;
        if (next === 1) {
          job.entering = false;
          el.style.removeProperty('--ab-mask');
        }
        job.active = false;
        badge.style.visibility = 'hidden';
        continue;
      }
      const [en, bn] = el.dataset.build.split('|');
      const name = /^bn\b/i.test(doc.lang) && bn || en;
      if (badge.lastChild.textContent !== name) badge.lastChild.textContent = name;
      badge.style.setProperty('--ab-color', el.dataset.buildColor || '#225875');
      const priority = (job.active && !jump ? 4 : 0) + (el.matches('[data-build-lead],h1,img') ? 2 : 0)
        + (jump && r.top < view * .7 && r.bottom > view * .3 ? 8 : 0);
      tasks.push({ job, r, next, name, priority });
    }
    jump = false;
    const boxes = home || !tasks.length ? [] : obstacles();
    const names = new Set();
    const gaps = home ? [] : [...new Set(boxes.flatMap(b => [b.top, b.bottom]))]
      .filter(y => y >= 0 && y <= view);
    tasks.sort((a,b) => b.priority - a.priority);
    for (const { job, r, next, name } of tasks) {
      const { badge, el } = job;
      const { width: w, height: h } = badge.getBoundingClientRect();
      const tip = clamp(r.left + r.width * next - 2.5, left, right - 20);
      const flip = tip + w > right;
      const x = flip ? Math.max(left, tip + 20 - w) : tip;
      const center = (Math.max(0, r.top) + Math.min(view, r.bottom)) / 2;
      let slot;
      const waiting = names.size >= (home ? 4 : 1) || names.has(name);
      if (!waiting && w <= right - left && h <= view) {
        const rows = home ? [clamp(center - h/2, 0, view - h), center + 8, center - h - 8]
          : [r.top - h - 5, r.bottom + 5, ...gaps.filter(y => Math.abs(y-center) < 180)
            .sort((a,b) => Math.abs(a-center) - Math.abs(b-center)).flatMap(y => [y-h-5,y+5])];
        slot = rows.find(t => t >= 0 && t + h <= view && !boxes.some(b =>
          x < b.right + 2 && x + w > b.left - 2 && t < b.bottom + 2 && t + h > b.top - 2));
      }
      job.active = slot !== undefined;
      if (job.active) {
        names.add(name);
        badge.firstChild.style.transform = 'translateX(' + (tip-x) + 'px)';
        badge.lastChild.style.transform = flip ? 'translateX(-22px)' : '';
        boxes.push({ left:x, right:x+w, top:slot, bottom:slot+h });
        badge.style.transform = 'translate(' + (x-bounds.left) + 'px,' + (slot-bounds.top) + 'px)';
      }
      badge.style.visibility = job.active ? 'visible' : 'hidden';
      if (job.active || (!home && (!waiting || recent)) || !name || w > right-left || h > view)
        job.progress = next;
      if (home) el.style.setProperty('--ab-mask', 'linear-gradient(90deg,black ' + job.progress*100 + '%,transparent 0)');
      else el.style.removeProperty('--ab-mask');
    }
    if (tasks.length || recent) queue();
  }

  let mode = root.dataset.buildMode;
  new MutationObserver(records => {
    if (mode !== root.dataset.buildMode) {
      mode = root.dataset.buildMode;
      for (const job of jobs.values()) {
        job.el.style.removeProperty('--ab-mask');
        job.progress = 0;
        job.active = job.entering = false;
      }
    }
    if (records.some(r => !layer.contains(r.target))) collect();
  }).observe(root, { subtree:true, childList:true, characterData:true, attributes:true,
    attributeFilter:['data-build','data-build-mode','hidden','open'] });
  new MutationObserver(queue).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  new ResizeObserver(queue).observe(root);
  addEventListener('scroll', () => {
    if (y !== scrollY) {
      jump ||= Math.abs(y-scrollY) > innerHeight*.65;
      moved = performance.now();
      y = scrollY;
    }
    queue();
  }, { passive:true });
  for (const event of ['resize','focusin','focusout','toggle','load']) addEventListener(event, queue, true);
  reduced.addEventListener('change', queue);
  collect();
})();
