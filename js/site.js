/* Thea Promoter · Aandal Nagar (v3). No libraries. Data comes from data/aandal-nagar.json. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, win = window;
  root.classList.remove('no-js');
  var WA = '919159889998', SVGNS = 'http://www.w3.org/2000/svg', RERA = 'TNRERA/22/LO/4262/2026';
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var reduce = !!(win.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var coarse = !!(win.matchMedia && matchMedia('(pointer: coarse)').matches);
  function mobile() { return win.innerWidth < 900; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function fmt(n, d) { return Number(n).toLocaleString('en-IN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function trim(n) { var s = Number(n).toFixed(1); return s.slice(-2) === '.0' ? s.slice(0, -2) : s; }
  function wa(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function icon(id) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#' + id + '"/></svg>'; }

  var data = null, byN = {}, selected = null, unit = 'ft', filter = 'open', shortlist = [];
  var FACE = { N: 'North', S: 'South', E: 'East', W: 'West' };

  /* ───────── toast, lightbox, copy ───────── */
  var toastEl = $('#toast'), toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }
  var lb = $('#lb');
  function openLb(src, cap) {
    $('#lbimg').src = src; $('#lbimg').alt = cap; $('#lbcap').textContent = cap;
    try { lb.showModal(); } catch (e) { lb.setAttribute('open', ''); }
  }
  function closeLb() { try { lb.close(); } catch (e) { lb.removeAttribute('open'); } }
  $('#lbx').addEventListener('click', closeLb);
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.id === 'lbimg') closeLb(); });
  function copy(text, okMsg) {
    try {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { toast(text); });
    } catch (e) { toast(text); }
  }
  $('#copyRera').addEventListener('click', function () { copy(RERA, 'RERA number copied'); });
  $('#copyCoord').addEventListener('click', function () { copy('10.16625, 77.846509', 'Coordinates copied'); });
  $$('[data-wa="general"]').forEach(function (a) { a.href = wa('Hello, I am interested in Aandal Nagar, Nilakottai. Please share the details.'); });

  /* ───────── geometry helpers ───────── */
  function el(name, attrs, parent, text) {
    var n = doc.createElementNS(SVGNS, name);
    for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function pts(a) { return a.map(function (p) { return p[0] + ',' + p[1]; }).join(' '); }
  function stClass(p) { return p.st === 'available' ? 'av' : p.st === 'sold' ? 'so' : 'ew'; }
  function centroid(a) { var x = 0, y = 0; a.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / a.length, y / a.length]; }
  // Group a plot's edges by the side they face, so each side length from the data lands on the right edge.
  function edgeGroups(p) {
    var c = centroid(p.pts), g = {};
    for (var i = 0; i < p.pts.length; i++) {
      var a = p.pts[i], b = p.pts[(i + 1) % p.pts.length];
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
      if (len < 0.05) continue;
      var nx = dy / len, ny = -dx / len, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (nx * (mx - c[0]) + ny * (my - c[1]) < 0) { nx = -nx; ny = -ny; }
      var k;
      if (len > 1.8 && len < 2.4 && Math.abs(dx) > 1 && Math.abs(dy) > 1) k = 'splay';
      else if (Math.abs(nx) > Math.abs(ny)) k = nx > 0 ? 'E' : 'W';
      else k = ny < 0 ? 'N' : 'S';
      if (!g[k] || len > g[k].len) g[k] = { len: len, mx: mx, my: my, nx: nx, ny: ny, all: (g[k] ? g[k].all : []).concat([[a, b]]) };
      else g[k].all.push([a, b]);
    }
    return g;
  }
  function sideOf(p, k) { for (var i = 0; i < p.sides.length; i++) if (p.sides[i].s === k) return p.sides[i]; return null; }
  function isRect(p) {
    var n = sideOf(p, 'N'), s = sideOf(p, 'S'), e = sideOf(p, 'E'), w = sideOf(p, 'W');
    return n && s && e && w && Math.abs(n.m - s.m) < 0.35 && Math.abs(e.m - w.m) < 0.35;
  }
  function sizeText(p) {
    if (isRect(p)) {
      var ns = (p.f === 'N' || p.f === 'S'), front = sideOf(p, ns ? 'N' : 'E'), depth = sideOf(p, ns ? 'E' : 'N');
      return unit === 'ft' ? trim(front.ft) + ' × ' + trim(depth.ft) + ' ft' : front.m.toFixed(2) + ' × ' + depth.m.toFixed(2) + ' m';
    }
    return unit === 'ft' ? fmt(p.sf) + ' sq ft' : fmt(p.a, 1) + ' sq m';
  }
  function areaText(p) { return unit === 'ft' ? fmt(p.sf) + ' sq ft' : fmt(p.a, 1) + ' sq m'; }
  function roadW(w) { return (w % 1 ? w : w.toFixed(0)) + ' m'; }
  function roadText(p) { return p.rd.map(function (r) { return roadW(r[1]) + ' road'; }).join(' + '); }
  function frontage(p) { var s = sideOf(p, p.f); return s ? (unit === 'ft' ? trim(s.ft) + ' ft' : s.m.toFixed(2) + ' m') : ''; }
  function near5(v) { return Math.max(5, Math.round(v / 5) * 5); }
  var POI = {};
  function dist(p, k) { var q = POI[k].at; return near5(Math.hypot(p.ctr[0] - q[0], p.ctr[1] - q[1])); }

  /* ───────── the overlay that sits on the drone view (shared by the film and the explorer) ───────── */
  function buildOverlay(svg, live) {
    svg.classList.add('ov');
    if (live) el('image', { href: 'img/aerial.webp', x: -122, y: -103, width: 212, height: 361, preserveAspectRatio: 'none' }, svg);
    var g = el('g', {}, svg);
    data.outside.forEach(function (o) { el('polygon', { class: 'ov-out', points: pts(o.pts) }, g); });
    el('text', { class: 'ov-outl', x: -14, y: 137 }, g, 'NOT PART OF THE APPROVED LAYOUT');
    el('text', { class: 'ov-outl', x: -75.5, y: 64, transform: 'rotate(-85 -75.5 64)' }, g, 'NOT IN THE LAYOUT');
    var gp = el('g', {}, svg);
    data.plots.forEach(function (p) {
      var n = el('polygon', { class: 'pl ' + stClass(p), points: pts(p.pts), 'data-n': p.n }, gp);
      if (live) el('title', {}, n, 'Plot ' + p.n);
    });
    var edge = 'M' + data.boundary.map(function (q) { return q[0] + ' ' + q[1]; }).join('L') + 'Z';
    el('path', { class: 'ov-edge g', d: edge, pathLength: 1 }, svg);
    el('path', { class: 'ov-edge', d: edge, pathLength: 1 }, svg);
    var gn = el('g', {}, svg);
    data.plots.forEach(function (p) {
      el('text', { class: 'pn ' + stClass(p) + (p.ews ? ' xs' : p.a < 120 ? ' sm' : ''), x: p.ctr[0], y: p.ctr[1], 'data-n': p.n }, gn, p.n);
    });
    var gr = el('g', {}, svg);
    data.roads.forEach(function (r) {
      if (!r.ok || r.id === 'west-arm') return;
      var a = r.line[0], b = r.line[r.line.length - 1], vert = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
      var x = vert ? a[0] : (r.id === 'cross-north' ? -52 : 30), y = vert ? 66 : a[1];
      el('text', { class: 'rd', x: x, y: y, transform: vert ? 'rotate(-90 ' + x + ' ' + y + ')' : null }, gr, roadW(r.w) + ' ROAD');
    });
    var gk = el('g', {}, svg);
    Object.keys(POI).forEach(function (k) {
      var q = POI[k], x = q.at[0], y = q.at[1], pin = el('g', { class: 'pin', 'data-pin': k }, gk);
      el('line', { x1: x, y1: y, x2: x + q.dx, y2: y + q.dy }, pin);
      if (live) el('circle', { cx: x, cy: y, r: 7, style: 'fill:transparent;stroke:none' }, pin);
      el('circle', { cx: x, cy: y, r: 2.1 }, pin);
      el('circle', { class: 'dot', cx: x, cy: y, r: 0.8 }, pin);
      el('text', { x: x + q.dx + (q.dx < 0 ? -1 : 1), y: y + q.dy, 'text-anchor': q.dx < 0 ? 'end' : 'start', 'dominant-baseline': 'central' }, pin, q.label);
    });
    return { plots: gp, nums: gn };
  }

  /* ───────── explorer: pan, zoom, select ───────── */
  var svg = $('#plotmap'), BASE = { x: -122, y: -40, w: 206, h: 236 }, view = { x: BASE.x, y: BASE.y, w: BASE.w, h: BASE.h };
  var gSel, layers, raf = 0;
  function clampView(v) {
    v.w = Math.max(BASE.w / 9, Math.min(BASE.w, v.w)); v.h = v.w * BASE.h / BASE.w;
    v.x = Math.max(BASE.x, Math.min(BASE.x + BASE.w - v.w, v.x));
    v.y = Math.max(BASE.y, Math.min(BASE.y + BASE.h - v.h, v.y));
    return v;
  }
  function applyView() {
    svg.setAttribute('viewBox', view.x.toFixed(2) + ' ' + view.y.toFixed(2) + ' ' + view.w.toFixed(2) + ' ' + view.h.toFixed(2));
    var s = BASE.w / view.w;
    svg.classList.toggle('zoomed', s > 1.02);
    svg.classList.toggle('z2', s >= 1.6);
    svg.classList.toggle('z3', s >= 3.2);
  }
  function setView(v, animate) {
    v = clampView({ x: v.x, y: v.y, w: v.w, h: v.h });
    cancelAnimationFrame(raf);
    if (!animate || reduce) { view = v; applyView(); return; }
    var from = { x: view.x, y: view.y, w: view.w }, t0 = performance.now();
    (function step(now) {
      var k = Math.min(1, (now - t0) / 320); k = 1 - Math.pow(1 - k, 3);
      view = clampView({ x: from.x + (v.x - from.x) * k, y: from.y + (v.y - from.y) * k, w: from.w + (v.w - from.w) * k, h: 0 });
      applyView();
      if (k < 1) raf = requestAnimationFrame(step);
    })(t0);
  }
  function zoomBy(f, cx, cy) {
    if (cx == null) { cx = view.x + view.w / 2; cy = view.y + view.h / 2; }
    var w = Math.max(BASE.w / 9, Math.min(BASE.w, view.w / f)), k = w / view.w;
    setView({ x: cx - (cx - view.x) * k, y: cy - (cy - view.y) * k, w: w, h: 0 }, true);
  }
  function toSvg(cx, cy) {
    var p = svg.createSVGPoint(); p.x = cx; p.y = cy;
    var m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }
  function focusPlot(p) {
    var w = view.w, h = view.h;
    if (mobile()) { w = 80; h = w * BASE.h / BASE.w; setView({ x: p.ctr[0] - w / 2, y: p.ctr[1] - h * 0.27, w: w, h: 0 }, true); return; }
    if (p.ctr[0] > view.x + 8 && p.ctr[0] < view.x + w - 8 && p.ctr[1] > view.y + 8 && p.ctr[1] < view.y + h - 8) return;
    setView({ x: p.ctr[0] - w / 2, y: p.ctr[1] - h / 2, w: w, h: 0 }, true);
  }
  var ptrs = {}, nPtr = 0, gesture = null;
  function hintOff() { var h = $('#hint'); if (h) h.classList.add('gone'); }
  svg.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; nPtr = Object.keys(ptrs).length;
    if (nPtr === 1) gesture = { kind: 'one', x: e.clientX, y: e.clientY, view: { x: view.x, y: view.y, w: view.w }, moved: false };
    else if (nPtr === 2) {
      var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]];
      gesture = { kind: 'two', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: toSvg((a.x + b.x) / 2, (a.y + b.y) / 2), w: view.w, moved: true };
      hintOff();
    }
  });
  svg.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId] || !gesture) return;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var r = svg.getBoundingClientRect();
    if (gesture.kind === 'two' && nPtr >= 2) {
      var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      var w = Math.max(BASE.w / 9, Math.min(BASE.w, gesture.w * gesture.d / d));
      var fx = ((a.x + b.x) / 2 - r.left) / r.width, fy = ((a.y + b.y) / 2 - r.top) / r.height;
      setView({ x: gesture.mid.x - fx * w, y: gesture.mid.y - fy * (w * BASE.h / BASE.w), w: w, h: 0 }, false);
    } else if (gesture.kind === 'one') {
      var dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) {
        if (!gesture.moved) { gesture.moved = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {} }
      }
      if (gesture.moved && view.w < BASE.w - 0.5) {
        svg.classList.add('dragging');
        setView({ x: gesture.view.x - dx * view.w / r.width, y: gesture.view.y - dy * view.w / r.width, w: view.w, h: 0 }, false);
      }
    }
  });
  function endPtr(e, cancelled) {
    if (!ptrs[e.pointerId]) return;
    delete ptrs[e.pointerId]; nPtr = Object.keys(ptrs).length;
    svg.classList.remove('dragging');
    if (gesture && gesture.kind === 'one' && !gesture.moved && !cancelled) {
      var hit = doc.elementFromPoint(e.clientX, e.clientY), pin = hit && hit.closest ? hit.closest('[data-pin]') : null;
      var n = hit && hit.getAttribute && hit.getAttribute('data-n');
      if (pin && svg.contains(pin)) { var q = POI[pin.getAttribute('data-pin')]; openLb(q.img, q.cap); }
      else if (n && svg.contains(hit)) select(+n, true);
      else if (selected && hit && svg.contains(hit)) { select(null); if (mobile()) setView(BASE, true); }
    }
    if (nPtr === 0) gesture = null;
    else if (nPtr === 1) { var k = Object.keys(ptrs)[0]; gesture = { kind: 'one', x: ptrs[k].x, y: ptrs[k].y, view: { x: view.x, y: view.y, w: view.w }, moved: true }; }
  }
  svg.addEventListener('pointerup', function (e) { endPtr(e, false); });
  svg.addEventListener('pointercancel', function (e) { endPtr(e, true); });
  svg.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault(); var p = toSvg(e.clientX, e.clientY); zoomBy(e.deltaY < 0 ? 1.25 : 0.8, p.x, p.y);
  }, { passive: false });
  svg.addEventListener('dblclick', function (e) { var p = toSvg(e.clientX, e.clientY); zoomBy(1.8, p.x, p.y); });
  $('#zin').addEventListener('click', function () { zoomBy(1.6); hintOff(); });
  $('#zout').addEventListener('click', function () { zoomBy(1 / 1.6); });
  $('#zfit').addEventListener('click', function () { setView(BASE, true); });

  /* ───────── filters, cards, units ───────── */
  function matches(p) {
    if (filter === 'all') return true;
    if (p.st !== 'available') return false;
    if (filter === 'open') return true;
    if (filter === 'big') return p.c >= 4.5;
    return p.f === filter;
  }
  var FTITLE = { open: 'Open plots', N: 'Open, north facing', S: 'Open, south facing', E: 'Open, east facing', big: 'Open, 4.5 cents and up', all: 'All plots' };
  function renderCards() {
    var box = $('#cards'), list = data.plots.filter(matches);
    if (filter !== 'all') list.sort(function (a, b) { return (a.ews - b.ews) || (a.n - b.n); });
    $('#listTitle').textContent = FTITLE[filter]; $('#listCount').textContent = list.length;
    box.innerHTML = list.map(function (p) {
      var c = stClass(p), sub = p.st === 'sold' ? 'Sold' : p.st === 'ews' ? 'EWS plot' : (p.ews ? 'EWS · ' : '') + FACE[p.f] + ' · ' + roadText(p);
      return '<button type="button" class="card ' + c + '" data-n="' + p.n + '" aria-pressed="' + (selected && selected.n === p.n) + '">' +
        '<i class="st"></i><span class="n">Plot ' + p.n + '</span><span class="c">' + p.c.toFixed(2) + ' <small>cents</small></span>' +
        '<span class="d">' + sizeText(p) + '</span><span class="f">' + sub + '</span>' +
        (shortlist.indexOf(p.n) >= 0 ? '<span class="star">' + icon('i-star') + '</span>' : '') + '</button>';
    }).join('');
    var dimAll = filter !== 'all' && filter !== 'open';
    $$('.pl,.pn', svg).forEach(function (n) {
      var p = byN[n.getAttribute('data-n')];
      n.classList.toggle('dim', !!(dimAll && p && !matches(p)));
    });
  }
  $('#cards').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.card') : null; if (!b) return;
    select(+b.getAttribute('data-n'), true);
    if (mobile()) $('#xmap').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  });
  $$('.chip[data-f]').forEach(function (b) {
    b.addEventListener('click', function () {
      filter = b.getAttribute('data-f');
      $$('.chip[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderCards();
      var box = $('#cards'); if (box.scrollTo) box.scrollTo({ left: 0 });
    });
  });
  $$('.unit button').forEach(function (b) {
    b.addEventListener('click', function () {
      unit = b.getAttribute('data-u');
      $$('.unit button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderCards(); renderDetail(); renderShort();
    });
  });
  $('#jump').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = parseInt($('#jumpN').value, 10);
    if (!byN[n]) { toast('Plots are numbered 1 to 73'); return; }
    $('#jumpN').blur(); select(n, true);
    if (mobile()) $('#xmap').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ───────── selection and the plot sheet ───────── */
  function select(n, focus) {
    selected = n == null ? null : byN[n] || null;
    while (gSel.firstChild) gSel.removeChild(gSel.firstChild);
    $$('.card').forEach(function (c) { c.setAttribute('aria-pressed', String(!!selected && +c.getAttribute('data-n') === selected.n)); });
    $$('.pn', svg).forEach(function (t) { t.classList.toggle('sel', !!selected && +t.getAttribute('data-n') === selected.n && selected.a >= 120); });
    if (selected) {
      var p = selected;
      el('polygon', { class: 'sel-a', points: pts(p.pts) }, gSel);
      el('polygon', { class: 'sel-b', points: pts(p.pts) }, gSel);
      if (p.a >= 120) {
        var g = edgeGroups(p);
        ['N', 'E', 'S', 'W'].forEach(function (k) {
          var s = sideOf(p, k), e = g[k]; if (!s || !e) return;
          var x = e.mx - e.nx * 2.1, y = e.my - e.ny * 2.1, rot = (k === 'E' || k === 'W') ? -90 : 0;
          el('text', { class: 'm-dim', x: x, y: y, transform: rot ? 'rotate(' + rot + ' ' + x + ' ' + y + ')' : null }, gSel, unit === 'ft' ? trim(s.ft) : s.m.toFixed(2));
        });
      }
      if (focus) focusPlot(p);
      hintOff();
      try { history.replaceState(null, '', '#plot-' + p.n); } catch (e) {}
      var card = $('.card[data-n="' + p.n + '"]');
      if (card && mobile() && card.parentNode.scrollTo) card.parentNode.scrollTo({ left: card.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
    } else {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
    renderDetail();
  }
  function drawing(p) {
    var W = 200, H = 200, pad = 50, xs = p.pts.map(function (q) { return q[0]; }), ys = p.pts.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    var k = Math.min((W - pad * 2) / (x1 - x0), (H - pad * 2) / (y1 - y0));
    var ox = (W - (x1 - x0) * k) / 2 - x0 * k, oy = (H - (y1 - y0) * k) / 2 - y0 * k;
    function P(q) { return [(q[0] * k + ox), (q[1] * k + oy)]; }
    var s = '<svg class="d-draw" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Plot ' + p.n + ' drawn to scale with its side lengths">';
    var g = edgeGroups(p);
    p.rd.forEach(function (r) {
      var e = g[r[0]]; if (!e) return;
      e.all.forEach(function (seg) {
        var a = P(seg[0]), b = P(seg[1]);
        s += '<line class="rdl" x1="' + (a[0] + e.nx * 5.5).toFixed(1) + '" y1="' + (a[1] + e.ny * 5.5).toFixed(1) + '" x2="' + (b[0] + e.nx * 5.5).toFixed(1) + '" y2="' + (b[1] + e.ny * 5.5).toFixed(1) + '"/>';
      });
    });
    s += '<polygon class="shape ' + stClass(p) + '" points="' + p.pts.map(function (q) { var a = P(q); return a[0].toFixed(1) + ',' + a[1].toFixed(1); }).join(' ') + '"/>';
    // a 4.4 m car, to scale, so the size reads at a glance
    if (p.a >= 120) {
      var c = P(p.ctr), deep = (y1 - y0) > (x1 - x0), cw = (deep ? 1.8 : 4.4) * k, ch = (deep ? 4.4 : 1.8) * k;
      s += '<rect class="car" x="' + (c[0] - cw / 2).toFixed(1) + '" y="' + (c[1] - ch / 2).toFixed(1) + '" width="' + cw.toFixed(1) + '" height="' + ch.toFixed(1) + '" rx="' + (0.5 * k).toFixed(1) + '"/>';
    }
    ['N', 'E', 'S', 'W'].forEach(function (key) {
      var sd = sideOf(p, key), e = g[key]; if (!sd || !e) return;
      var m = P([e.mx, e.my]), road = p.rd.some(function (r) { return r[0] === key; });
      var off = road ? 27 : 17, x = m[0] + e.nx * off, y = m[1] + e.ny * off, rot = (key === 'E' || key === 'W') ? ' transform="rotate(-90 ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"' : '';
      s += '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '"' + rot + '>' + (unit === 'ft' ? trim(sd.ft) : sd.m.toFixed(2)) + '</text>';
    });
    s += '<text class="nn" x="' + (W - 22) + '" y="14">N ↑</text><text class="nn" x="16" y="' + (H - 11) + '">' + unit + '</text></svg>';
    return s;
  }
  function plotLine(p) { return 'Plot ' + p.n + ', Aandal Nagar, Nilakottai: ' + p.c.toFixed(2) + ' cents (' + fmt(p.sf) + ' sq ft), ' + FACE[p.f].toLowerCase() + ' facing on the ' + roadText(p) + '.'; }
  function pageLink(n) {
    var h = location.hostname || '';
    if (location.protocol !== 'https:' || /claude|anthropic|usercontent|localhost/.test(h)) return '';
    return ' ' + location.origin + location.pathname + '#plot-' + n;
  }
  function renderDetail() {
    var box = $('#detail'), dock = $('#dock');
    if (!selected) { box.hidden = true; box.innerHTML = ''; dock.classList.remove('sheet'); syncDock(); return; }
    var p = selected, c = stClass(p), badge = { av: 'Open', so: 'Sold', ew: 'EWS' }[c], inShort = shortlist.indexOf(p.n) >= 0;
    var rows = '<div><dt>Facing</dt><dd>' + FACE[p.f] + (p.cor ? ', corner' : '') + '</dd></div>' +
      '<div><dt>Road</dt><dd>' + roadText(p) + '</dd></div>' +
      '<div><dt>Frontage</dt><dd>' + frontage(p) + '</dd></div>' +
      '<div><dt>To park</dt><dd>about ' + dist(p, 'park') + ' m</dd></div>' +
      '<div><dt>To gate</dt><dd>about ' + dist(p, 'gate') + ' m</dd></div>';
    var notes = [];
    if (p.ews) notes.push('Marked as an EWS plot in the approved plan.');
    if (p.n === 6 || p.n === 7) notes.push('The plan marks a 3.0 m strip along the north edge as no-building.');
    if (p.src === 'm') notes.push('Area is worked out from the plan: close, not final.');
    var cta;
    if (p.st === 'available') cta = '<a class="btn btn-ac wide-btn" rel="noopener" href="' + wa('Hello, I am interested in plot ' + p.n + ' at Aandal Nagar (' + p.c.toFixed(2) + ' cents, ' + FACE[p.f].toLowerCase() + ' facing' + (p.ews ? ', EWS plot' : '') + '). Please share the price and details.') + '">' + icon('i-wa') + '<span>Ask the price of plot ' + p.n + '</span></a>';
    else if (p.st === 'ews') cta = '<a class="btn btn-ac wide-btn" rel="noopener" href="' + wa('Hello, I would like to know about plot ' + p.n + ' (EWS) at Aandal Nagar.') + '">' + icon('i-wa') + '<span>Ask about plot ' + p.n + '</span></a>';
    else cta = '<button type="button" class="btn btn-ghost wide-btn" id="seeOpen">Sold. Show the open plots</button>';
    box.innerHTML =
      '<div class="d-head"><p class="d-no">Plot ' + p.n + ' <span class="badge ' + c + '">' + badge + '</span>' + (p.ews && p.st !== 'ews' ? ' <span class="badge ew">EWS</span>' : '') + '</p>' +
      '<div class="d-btns">' +
      (p.st === 'available' ? '<button type="button" class="icon-btn" id="dStar" aria-pressed="' + inShort + '" aria-label="' + (inShort ? 'Remove from shortlist' : 'Add to shortlist') + '">' + icon('i-star') + '</button>' : '') +
      '<a class="icon-btn" id="dShare" rel="noopener" aria-label="Share this plot on WhatsApp" href="https://wa.me/?text=' + encodeURIComponent(plotLine(p) + ' ' + RERA + pageLink(p.n)) + '">' + icon('i-share') + '</a>' +
      '<button type="button" class="icon-btn" id="dX" aria-label="Close">' + icon('i-x') + '</button></div></div>' +
      '<p class="d-big"><span>' + p.c.toFixed(2) + ' <small>cents</small></span><span class="d-size">' + (isRect(p) ? sizeText(p) : 'Irregular shape') + '</span></p>' +
      '<p class="d-sub">' + fmt(p.sf) + ' sq ft · ' + fmt(p.a, 1) + ' sq m</p>' +
      '<div class="d-body">' + drawing(p) + '<dl class="d-list">' + rows + '</dl></div>' +
      '<p class="d-note">' + notes.join(' ') + '</p><div class="d-cta">' + cta + '</div>';
    box.hidden = false; dock.classList.add('sheet'); syncDock();
    $('#dX').addEventListener('click', function () { select(null); if (mobile()) setView(BASE, true); });
    var st = $('#dStar'); if (st) st.addEventListener('click', function () { toggleShort(p.n); });
    var so = $('#seeOpen'); if (so) so.addEventListener('click', function () {
      select(null); setView(BASE, true); $('.chip[data-f="open"]').click();
      if (mobile()) $('#cards').scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ───────── shortlist and compare ───────── */
  function saveShort() { try { localStorage.setItem('an-shortlist', JSON.stringify(shortlist)); } catch (e) {} }
  function loadShort() {
    try { var a = JSON.parse(localStorage.getItem('an-shortlist') || '[]'); if (Array.isArray(a)) shortlist = a.filter(function (n) { return byN[n] && byN[n].st === 'available'; }).slice(0, 4); } catch (e) {}
  }
  function toggleShort(n) {
    var i = shortlist.indexOf(n);
    if (i >= 0) { shortlist.splice(i, 1); toast('Plot ' + n + ' removed from your shortlist'); }
    else if (shortlist.length >= 4) { toast('A shortlist holds four plots. Remove one first.'); return; }
    else { shortlist.push(n); toast('Plot ' + n + ' added to your shortlist'); }
    saveShort(); renderCards(); renderDetail(); renderShort();
  }
  function listWords(a) { return a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function renderShort() {
    var sec = $('#shortlist'), ds = $('#dockShort');
    $('#dockN').textContent = shortlist.length; ds.hidden = !shortlist.length; sec.hidden = !shortlist.length;
    if (!shortlist.length) { $('#cmp').innerHTML = ''; return; }
    var ps = shortlist.map(function (n) { return byN[n]; });
    function row(label, f) { return '<tr><th scope="row">' + label + '</th>' + ps.map(function (p) { return '<td>' + f(p) + '</td>'; }).join('') + '</tr>'; }
    $('#cmp').innerHTML = '<thead><tr><th></th>' + ps.map(function (p) { return '<th scope="col">Plot ' + p.n + '<button type="button" data-rm="' + p.n + '" aria-label="Remove plot ' + p.n + '">' + icon('i-x') + '</button></th>'; }).join('') + '</tr></thead><tbody>' +
      row('Area', function (p) { return p.c.toFixed(2) + ' cents'; }) +
      row(unit === 'ft' ? 'Sq ft' : 'Sq m', function (p) { return unit === 'ft' ? fmt(p.sf) : fmt(p.a, 1); }) +
      row('Size', function (p) { return isRect(p) ? sizeText(p) : 'Irregular'; }) +
      row('Facing', function (p) { return FACE[p.f]; }) +
      row('Road', function (p) { return roadText(p); }) +
      row('To the park', function (p) { return 'about ' + dist(p, 'park') + ' m'; }) +
      row('To the gate', function (p) { return 'about ' + dist(p, 'gate') + ' m'; }) + '</tbody>';
    var one = shortlist.length === 1;
    $('#shortWa').href = wa('Hello, I am interested in Aandal Nagar. My shortlist: plot' + (one ? ' ' : 's ') + listWords(shortlist) + '. Please share the price' + (one ? '' : 's') + ' and details.');
  }
  $('#cmp').addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-rm]') : null; if (b) toggleShort(+b.getAttribute('data-rm')); });
  $('#shortClear').addEventListener('click', function () { shortlist = []; saveShort(); renderCards(); renderDetail(); renderShort(); toast('Shortlist cleared'); });

  /* ───────── the fly-in film ───────── */
  var film = $('#top'), stage = $('#stage'), wide = $('#wide'), skyEl = $('#sky'), hazeEl = $('#haze'), cloudsEl = $('#clouds'), white = $('#white'),
    scrim = $('.scrim', stage), mist = $('#mist'), pw = $('#planewrap'), plane = $('#plane'), fsvg = $('#filmSvg'), caps = $$('.cap', stage), cls = $$('.cl', stage),
    hudStep = $('#hudStep'), hudName = $('#hudName'), rail = $('#railFill'), topbar = $('#topbar'), dock = $('#dock');
  // x, y in % of the stage; s = size; z = how far along the dive the camera passes it
  var CL = [[18, 80, 1.5, .15], [80, 73, 1.35, .19], [50, 93, 2.0, .11], [6, 61, 1.3, .25], [94, 58, 1.4, .29], [38, 68, 1.5, .33], [64, 52, 1.3, .375]];
  var CAPR = [[-1, .085], [.15, .305], [.47, .625], [.645, .72], [.74, .885], [.91, 2]];
  var STEPS = [[.12, 'ABOVE THE CLOUDS'], [.345, 'NILAKOTTAI'], [.635, 'THE LAYOUT'], [.73, 'SOLD'], [.905, 'OPEN NOW'], [9, 'ON THE GROUND']];
  var cshift = 0, SW = 0, SH = 0, PW = 0, PH = 0, fit = 1, filmTop = 0, range = 1, KF = [], lastStep = -1, isStatic = false, filmOn = true;
  function measure() {
    SW = stage.clientWidth; SH = stage.clientHeight; PW = plane.offsetWidth || 1; PH = plane.offsetHeight || 1;
    // the photo plane spans 212 m by 361 m; the layout itself is 206 m wide and about 236 m deep
    fit = Math.min(SW * 0.97 / (PW * 206 / 212), SH * 0.74 / (PH * 236 / 361));
    filmTop = film.offsetTop; range = Math.max(1, film.offsetHeight - SH);
    // how far to lower the cloud deck so it starts under the title block
    cshift = SH ? clamp((caps[0].offsetTop + caps[0].offsetHeight) / SH * 100 + 5 - 44, 0, 34) : 0;
    var Z = Math.max(1.25, fit * 1.8), wideScreen = SW > SH * 1.1;
    // p, scale, focus x, focus y (metres on the plan), tilt, turn
    KF = [
      [.345, 1.05, -5, 120, 60, -9],
      [.56, fit, -19, 64, 0, 0],
      [.70, fit * 1.04, -19, 62, 0, 0],
      [.785, Z, wideScreen ? -19 : -42, 27, 24, -5],
      [.875, Z, wideScreen ? -5 : 36, 31, 24, 5],
      [.95, fit, -19, 64, 0, 0],
      [1, fit, -19, 64, 0, 0]
    ];
  }
  function kf(p) {
    if (p <= KF[0][0]) return KF[0];
    for (var i = 1; i < KF.length; i++) if (p <= KF[i][0]) {
      var a = KF[i - 1], b = KF[i], t = smooth((p - a[0]) / (b[0] - a[0]));
      return [p, a[1] * Math.pow(b[1] / a[1], t), a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t, a[5] + (b[5] - a[5]) * t];
    }
    return KF[KF.length - 1];
  }
  function show(n, on) { var v = on ? 'visible' : 'hidden'; if (n._v !== v) { n._v = v; n.style.visibility = v; } }
  function render(p) {
    var i;
    // sky, real wide photo, haze
    var inSky = p < .375;
    show(skyEl, inSky); show(wide, inSky && p > .06); show(cloudsEl, p < .40); show(hazeEl, inSky && p > .06);
    if (inSky) {
      wide.style.opacity = clamp((p - .07) / .08, 0, 1).toFixed(3);
      var e = clamp((p - .07) / .29, 0, 1);
      wide.style.transform = 'scale(' + (1 + .62 * e * e).toFixed(4) + ')';
      hazeEl.style.opacity = (clamp((p - .07) / .06, 0, 1) * (1 - clamp((p - .2) / .12, 0, 1))).toFixed(3);
    }
    // clouds: the camera dives through them
    if (p < .40) for (i = 0; i < cls.length; i++) {
      var c = CL[i], d = c[3] - p, n = cls[i];
      if (d <= .004) { if (n._o !== 0) { n._o = 0; n.style.opacity = 0; } continue; }
      var k = c[3] / d, sc = c[2] * Math.min(k, 9), far = clamp(1.25 - c[3] * 1.4, .5, 1), op = far * clamp((7 - k) / 4, 0, 1);
      var cw = Math.min(SW * .92, SH * .72), ch = cw * .625, y0 = c[1] + cshift * (1 - (c[1] - 52) / 41 * .6), pv = 58 + cshift * .55, cx = 50 + (c[0] - 50) * k, cy = pv + (y0 - pv) * k;
      n._o = op; n.style.opacity = op.toFixed(3);
      n.style.transform = 'translate3d(' + (cx * SW / 100 - cw / 2).toFixed(1) + 'px,' + (cy * SH / 100 - ch / 2).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
    }
    // the cut through cloud into the straight-down view
    var wo = p < .30 ? 0 : p < .345 ? (p - .30) / .045 : p < .365 ? 1 : p < .44 ? 1 - (p - .365) / .075 : 0;
    show(white, wo > 0); if (wo > 0) white.style.opacity = wo.toFixed(3);
    scrim.style.opacity = clamp((p - .02) / .1, 0, 1).toFixed(3);
    // the site itself
    var onPlane = p >= .34;
    show(pw, onPlane);
    if (onPlane) {
      pw.style.opacity = 1;
      var s = kf(p), tx = -(s[2] + 16) * PW / 212, ty = -(s[3] - 77.5) * PH / 361;
      plane.style.transform = 'translate(-50%,-50%) translate3d(0,' + (-SH * .045).toFixed(1) + 'px,0) rotateX(' + s[4].toFixed(2) + 'deg) rotateZ(' + s[5].toFixed(2) + 'deg) scale(' + s[1].toFixed(4) + ') translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0)';
    }
    var mo = onPlane && p < .6 ? clamp(kf(p)[4] / 30, 0, 1) : 0;
    show(mist, mo > 0); if (mo > 0) mist.style.opacity = mo.toFixed(3);
    fsvg.classList.toggle('s1', p >= .555); fsvg.classList.toggle('s2', p >= .635); fsvg.classList.toggle('s3', p >= .73); fsvg.classList.toggle('s4', p >= .905);
    // captions
    for (i = 0; i < caps.length; i++) {
      var r = CAPR[i], a = clamp((p - r[0]) / .035, 0, 1), b = clamp((r[1] - p) / .035, 0, 1), o = a * b, cap = caps[i];
      show(cap, o > .001);
      if (o > .001) { cap.style.opacity = o.toFixed(3); cap.style.transform = 'translate3d(0,' + ((1 - a) * 28 - (1 - b) * 28).toFixed(1) + 'px,0)'; }
    }
    for (i = 0; i < STEPS.length; i++) if (p < STEPS[i][0]) break;
    if (i !== lastStep) { lastStep = i; hudStep.textContent = '0' + (i + 1) + ' / 06'; hudName.textContent = STEPS[i][1]; }
    rail.style.transform = 'scaleY(' + p.toFixed(4) + ')';
  }
  var target = 0, cur = 0, ticking = false;
  function frame() {
    cur += (target - cur) * 0.16;
    if (Math.abs(target - cur) < .0005) cur = target;
    render(cur);
    if (cur !== target) requestAnimationFrame(frame); else ticking = false;
  }
  function syncDock() {
    var y = win.pageYOffset || 0, inFilm = !isStatic && y < filmTop + range + SH * .4;
    dock.classList.toggle('hide', inFilm || (dock.classList.contains('sheet') && mobile()));
    topbar.classList.toggle('solid', y > filmTop + range - 8 || (isStatic && y > 40));
  }
  /* pinned sideways gallery */
  var hs = $('#ground'), hsPin = $('.hs-pin', hs), track = $('#hsTrack'), hsFill = $('#hsFill'), hsDist = 0;
  function measureHs() {
    if (reduce) return;
    hs.classList.add('on'); hs.style.height = '';
    hsDist = Math.max(0, track.scrollWidth - track.clientWidth);
    hs.style.height = ((hsPin.offsetHeight || win.innerHeight) + hsDist) + 'px';
  }
  function renderHs() {
    if (!hsDist) return;
    var q = clamp(-hs.getBoundingClientRect().top / hsDist, 0, 1);
    track.style.transform = 'translate3d(' + (-q * hsDist).toFixed(1) + 'px,0,0)';
    hsFill.style.transform = 'scaleX(' + q.toFixed(4) + ')';
  }
  function onScroll() {
    var y = win.pageYOffset || 0;
    if (!isStatic) {
      target = clamp((y - filmTop) / range, 0, 1);
      if (!ticking && (cur !== target)) { ticking = true; requestAnimationFrame(frame); }
    }
    renderHs(y); syncDock();
  }
  function setupFilm() {
    buildOverlay(fsvg, false);
    if (reduce) {
      isStatic = true; film.classList.add('static'); measure();
      fsvg.classList.add('s1', 's2', 's3', 's4');
      show(skyEl, false); show(wide, false); show(cloudsEl, false); show(hazeEl, false); show(white, false); show(pw, true); pw.style.opacity = 1;
      plane.style.transform = 'translate(-50%,-50%) translate3d(0,' + (SH * .1).toFixed(1) + 'px,0) scale(' + (fit * .9).toFixed(4) + ') translate3d(' + (-3 * PW / 212).toFixed(1) + 'px,' + (13.5 * PH / 361).toFixed(1) + 'px,0)';
      return;
    }
    measure(); onScroll(); cur = target; render(cur);
  }
  var rsT = 0, lastW = win.innerWidth;
  win.addEventListener('resize', function () {
    clearTimeout(rsT);
    rsT = setTimeout(function () {
      // phones fire resize when the address bar slides; only re-measure the gallery when the width really changes
      measure(); if (win.innerWidth !== lastW) { lastW = win.innerWidth; measureHs(); }
      if (isStatic) return; onScroll(); cur = target; render(cur);
    }, 120);
  });
  win.addEventListener('scroll', onScroll, { passive: true });

  /* ───────── gallery taps, reveals, count-ups, visit planner ───────── */
  $$('#hsTrack img').forEach(function (im) {
    im.addEventListener('click', function () {
      var cap = im.parentNode.querySelector('figcaption'), t = cap ? cap.textContent.replace(/^\d+/, '') : im.alt;
      openLb(im.getAttribute('src').replace('-960', '-1600'), t);
    });
  });
  function countUp(b) {
    var end = parseFloat(b.getAttribute('data-count')), dec = +(b.getAttribute('data-dec') || 0), t0 = performance.now();
    if (reduce) return;
    (function step(now) {
      var k = Math.min(1, (now - t0) / 1100); k = 1 - Math.pow(1 - k, 3);
      b.textContent = fmt(end * k, dec);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  if ('IntersectionObserver' in win) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in'); io.unobserve(e.target);
        var b = e.target.querySelector('[data-count]'); if (b) countUp(b);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    $$('[data-rv]').forEach(function (n, i) { n.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(n); });
    // close the plot sheet when the explorer scrolls away on a phone
    new IntersectionObserver(function (es) {
      if (!selected || !mobile()) return;
      $('#detail').hidden = !es[0].isIntersecting;
      dock.classList.toggle('sheet', es[0].isIntersecting); syncDock();
    }, { threshold: 0 }).observe($('#explore'));
  } else $$('[data-rv]').forEach(function (n) { n.classList.add('in'); });

  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var visitDay = '', visitSlot = 'in the morning';
  function visitLink() { $('#visitWa').href = wa('Hello, I would like to visit Aandal Nagar on ' + visitDay + ', ' + visitSlot + '. Please confirm a time.'); }
  (function () {
    var box = $('#days'), now = new Date(), html = '';
    for (var i = 1; i <= 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), full = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
      if (i === 1) visitDay = full;
      html += '<button type="button" class="day" data-d="' + full + '" aria-pressed="' + (i === 1) + '" aria-label="' + full + '">' + DAYS[d.getDay()].slice(0, 3) + '<b>' + d.getDate() + '</b>' + MONTHS[d.getMonth()].slice(0, 3) + '</button>';
    }
    box.innerHTML = html;
    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.day') : null; if (!b) return;
      $$('.day', box).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      visitDay = b.getAttribute('data-d'); visitLink();
    });
    $$('#slots .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#slots .chip').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        visitSlot = b.getAttribute('data-s'); visitLink();
      });
    });
    visitLink();
  })();

  /* ───────── start ───────── */
  function start(d) {
    data = d;
    data.plots.forEach(function (p) { byN[p.n] = p; });
    var res = {}; data.reserved.forEach(function (r) { res[r.id] = r; });
    POI = {
      park: { at: centroid(res.park.pts), dx: 5, dy: -6, label: 'PARK', img: 'img/g17-1600.webp', cap: 'The park, with paths and play equipment' },
      tank: { at: centroid(res.local.pts), dx: 6, dy: -5, label: 'WATER TANK', img: 'img/g08-1600.webp', cap: 'Tar roads and the overhead water tank' },
      gate: { at: data.gate, dx: 6, dy: -5, label: 'HIGHWAY GATE', img: 'img/g23-1600.webp', cap: 'The entrance arch on the state highway' }
    };
    var counts = { available: 0, sold: 0, ews: 0 };
    data.plots.forEach(function (p) { counts[p.st]++; });
    $('#capSold').textContent = counts.sold; $('#capOpen').textContent = counts.available; $('#cOpen').textContent = counts.available;
    var open = data.plots.filter(function (p) { return p.st === 'available'; }), cs = open.map(function (p) { return p.c; }), rw = {};
    open.forEach(function (p) { p.rd.forEach(function (r) { rw[r[1]] = 1; }); });
    var widths = Object.keys(rw).map(Number).sort(function (a, b) { return a - b; }).map(roadW);
    if (open.length) $('#capRange').textContent = 'From ' + Math.min.apply(0, cs).toFixed(2) + ' to ' + Math.max.apply(0, cs).toFixed(2) + ' cents, on the ' + (widths.length > 1 ? widths.slice(0, -1).join(', ') + ' and ' + widths[widths.length - 1] : widths[0]) + ' roads.';
    var lew = $('#legEws'); if (lew) lew.hidden = !counts.ews;
    layers = buildOverlay(svg, true);
    gSel = el('g', {}, svg);
    loadShort(); renderCards(); renderShort();
    setupFilm(); measureHs(); onScroll();
    var m = /^#plot-(\d+)$/.exec(location.hash || '');
    if (m && byN[+m[1]]) { if (!matches(byN[+m[1]])) { filter = 'all'; $$('.chip[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-f') === 'all')); }); renderCards(); } select(+m[1], true); setTimeout(function () { $('#explore').scrollIntoView(); }, 60); }
    win.addEventListener('load', function () { measure(); measureHs(); onScroll(); if (!isStatic) { cur = target; render(cur); } });
  }
  if (!reduce) { measure(); target = clamp(((win.pageYOffset || 0) - filmTop) / range, 0, 1); cur = target; render(cur); syncDock(); }
  fetch('data/aandal-nagar.json').then(function (r) { return r.json(); }).then(start).catch(function () {
    root.classList.add('no-data');
    var h = $('#hint'); if (h) h.textContent = 'The plot data did not load. Reload the page.';
  });
})();
