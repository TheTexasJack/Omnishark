/* OMNISHARK Mission Map screen on the TV.
   A map-table hologram of the whole mission: the ship (or base, or sector) as glowing line art, every named
   place boxed on it and labeled, the route the party has walked, YOU ARE HERE on the current step, and a
   progress strip of every step along the bottom.  The map is pack data (OMS.MISSION_MAPS, from
   campaigns/<name>/mission-map.js), so any campaign or module can bring its own.
   Places are always shown, because players need to know where things are to get there.  A step marked
   secret shows ??? until the party reaches it. */
(function () {
  'use strict';
  var OMS = window.OMS, CFG = OMS.CONFIG.missionMap, W = OMS.CONTENT.missionMap;
  var MAPS = OMS.MISSION_MAPS || [];
  var SVGNS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function sv(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function mapById(id) {
    for (var i = 0; i < MAPS.length; i++) if (MAPS[i].id === id) return MAPS[i];
    return MAPS[0] || null;
  }
  function zoneById(M, id) {
    for (var i = 0; i < M.zones.length; i++) if (M.zones[i].id === id) return M.zones[i];
    return null;
  }
  function pointOf(M, st) {
    if (st.at) return st.at;
    var z = zoneById(M, st.zone);
    return z ? [z.x + z.w / 2, z.y + z.h / 2] : [0, 0];
  }
  OMS.missionMapAt = function (s) {
    var M = mapById(s.mmap && s.mmap.mapId);
    if (!M) return null;
    var i = Math.max(0, Math.min(M.steps.length - 1, (s.mmap && s.mmap.step) | 0));
    return { map: M, step: i };
  };

  // ---------- Build one map (once per map id) ----------
  var built = null;   // { id, M, zones: {id: {box, brk, lab, lead}}, route, ahead, mark, chips }

  function labelWidth(z) {
    var ch = 0.68;   // monospace glyph width plus letter spacing, as a share of the font size
    var tag = Math.max(W.next.length, W.done.length) + 2;
    return Math.max(z.name.length * CFG.labelNamePx * ch, (z.code.length + tag) * CFG.labelCodePx * ch) + CFG.labelPad * 2;
  }

  // Lay labels out in a row above or below the ship without overlaps: sort by where they want to be,
  // push right past each neighbor, then pull back left if the row ran off the edge.
  function layoutRow(list, minX, maxX) {
    list.sort(function (a, b) { return a.want - b.want; });
    var i, x = -Infinity;
    for (i = 0; i < list.length; i++) {
      list[i].x = Math.max(list[i].want - list[i].w / 2, x);
      x = list[i].x + list[i].w + CFG.labelGap;
    }
    var limit = maxX;
    for (i = list.length - 1; i >= 0; i--) {
      if (list[i].x + list[i].w > limit) list[i].x = limit - list[i].w;
      limit = list[i].x - CFG.labelGap;
    }
    if (list.length && list[0].x < minX) {   // too many for the row: squeeze from the left again
      x = minX;
      for (i = 0; i < list.length; i++) { list[i].x = Math.max(list[i].x, x); x = list[i].x + list[i].w + CFG.labelGap; }
    }
  }

  function bracket(z, len) {
    var x1 = z.x, y1 = z.y, x2 = z.x + z.w, y2 = z.y + z.h, l = Math.min(len, z.w / 2.5, z.h / 2.5);
    return 'M' + x1 + ',' + (y1 + l) + 'V' + y1 + 'H' + (x1 + l) +
      'M' + (x2 - l) + ',' + y1 + 'H' + x2 + 'V' + (y1 + l) +
      'M' + x2 + ',' + (y2 - l) + 'V' + y2 + 'H' + (x2 - l) +
      'M' + (x1 + l) + ',' + y2 + 'H' + x1 + 'V' + (y2 - l);
  }

  function build(M) {
    var root = $('mm');
    root.textContent = '';
    var A = M.art, band = CFG.bandPx;
    var box = $('mmBox');
    // The ship fills the width; the label bands sit above and below.  Same viewBox for art and overlay.
    var vbH = A.h + band * 2;
    var vbW = Math.max(A.w + 40, vbH * box.clientWidth / Math.max(1, box.clientHeight));
    var vb = [-(vbW - A.w) / 2, -band, vbW, vbH].join(' ');

    // Art layer: hull fill and line work, colored through masks.  Static, so its glow is painted once.
    var art = sv('svg', { 'class': 'mm-art', viewBox: vb, preserveAspectRatio: 'xMidYMid meet' });
    var defs = sv('defs', {}, art);
    var mh = sv('mask', { id: 'mmHullA', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: A.w, height: A.h }, defs);
    sv('image', { href: A.hull, x: 0, y: 0, width: A.w, height: A.h }, mh);
    var ml = sv('mask', { id: 'mmLinesA', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: A.w, height: A.h }, defs);
    sv('image', { href: A.lines, x: 0, y: 0, width: A.w, height: A.h }, ml);
    sv('rect', { 'class': 'mm-hull', x: 0, y: 0, width: A.w, height: A.h, mask: 'url(#mmHullA)' }, art);
    sv('rect', { 'class': 'mm-lines', x: 0, y: 0, width: A.w, height: A.h, mask: 'url(#mmLinesA)' }, art);
    root.appendChild(art);

    // Overlay layer: zones, route, labels, the marker.
    var ov = sv('svg', { 'class': 'mm-ov', viewBox: vb, preserveAspectRatio: 'xMidYMid meet' });
    var d2 = sv('defs', {}, ov);
    var mh2 = sv('mask', { id: 'mmHullB', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: A.w, height: A.h }, d2);
    sv('image', { href: A.hull, x: 0, y: 0, width: A.w, height: A.h }, mh2);

    // Hull name tags
    (M.hulls || []).forEach(function (h) {
      var g = sv('g', { 'class': 'mm-hulltag' }, ov);
      sv('path', { d: 'M' + h.x1 + ',' + (h.y + 10) + 'V' + h.y + 'H' + h.x2 + 'V' + (h.y + 10) }, g);
      var t = sv('text', { x: h.x1 + 8, y: h.y - 7 }, g);
      t.textContent = h.label;
    });

    var zoneG = sv('g', { 'class': 'mm-zones', mask: 'url(#mmHullB)' }, ov);
    var brkG = sv('g', { 'class': 'mm-brks' }, ov);
    var leadG = sv('g', { 'class': 'mm-leads' }, ov);
    var routeG = sv('g', { 'class': 'mm-route' }, ov);
    var labG = sv('g', { 'class': 'mm-labels' }, ov);

    var Z = {}, rows = { top: [], bottom: [] };
    M.zones.forEach(function (z) {
      var o = {};
      o.box = sv('rect', { 'class': 'mm-z', x: z.x, y: z.y, width: z.w, height: z.h }, zoneG);
      o.brk = sv('path', { 'class': 'mm-brk', d: bracket(z, 18) }, brkG);
      var side = z.side === 'bottom' ? 'bottom' : 'top';
      var item = { z: z, o: o, want: z.lx != null ? z.lx : z.x + z.w / 2, w: labelWidth(z) };
      rows[side].push(item);
      Z[z.id] = o;
    });
    var minX = -(vbW - A.w) / 2 + 12, maxX = A.w + (vbW - A.w) / 2 - 12;
    ['top', 'bottom'].forEach(function (side) {
      layoutRow(rows[side], minX, maxX);
      var hLab = CFG.labelCodePx + CFG.labelNamePx + CFG.labelPad * 2.2;
      rows[side].forEach(function (it) {
        var z = it.z, o = it.o;
        var ly = side === 'top' ? -CFG.labelRise - hLab : A.h + CFG.labelRise;
        var g = sv('g', { 'class': 'mm-lab', transform: 'translate(' + it.x + ',' + ly + ')' }, labG);
        sv('rect', { 'class': 'mm-lab-bg', x: 0, y: 0, width: it.w, height: hLab }, g);
        sv('rect', { 'class': 'mm-lab-bar', x: 0, y: 0, width: 4, height: hLab }, g);
        var tc = sv('text', { 'class': 'mm-lab-code', x: CFG.labelPad, y: CFG.labelPad + CFG.labelCodePx * 0.85, 'font-size': CFG.labelCodePx }, g);
        tc.textContent = z.code;
        o.tag = sv('text', { 'class': 'mm-lab-tag', x: it.w - CFG.labelPad, y: CFG.labelPad + CFG.labelCodePx * 0.85, 'font-size': CFG.labelCodePx, 'text-anchor': 'end' }, g);
        var tn = sv('text', { 'class': 'mm-lab-name', x: CFG.labelPad, y: CFG.labelPad + CFG.labelCodePx + CFG.labelNamePx * 0.95, 'font-size': CFG.labelNamePx }, g);
        tn.textContent = z.name;
        o.lab = g;
        // Leader: from the label's edge to the zone's nearest edge, with one elbow.
        var lx = Math.max(it.x + 12, Math.min(it.x + it.w - 12, z.x + z.w / 2));
        var zx = Math.max(z.x + 6, Math.min(z.x + z.w - 6, it.x + it.w / 2));
        var y0 = side === 'top' ? ly + hLab : ly, y1 = side === 'top' ? z.y : z.y + z.h;
        var ym = side === 'top' ? -CFG.labelRise / 2 : A.h + CFG.labelRise / 2;
        o.lead = sv('path', { 'class': 'mm-lead', d: 'M' + lx + ',' + y0 + 'V' + ym + 'L' + zx + ',' + (side === 'top' ? Math.min(ym + 10, y1) : Math.max(ym - 10, y1)) + 'V' + y1 }, leadG);
      });
    });

    var route = sv('polyline', { 'class': 'mm-walked' }, routeG);
    var arrive = sv('polyline', { 'class': 'mm-arrive' }, routeG);
    var ahead = sv('line', { 'class': 'mm-ahead' }, routeG);
    var dots = sv('g', { 'class': 'mm-dots' }, routeG);
    var mark = sv('g', { 'class': 'mm-mark' }, ov);
    sv('circle', { 'class': 'mm-ping', r: 34 }, mark);
    sv('circle', { 'class': 'mm-ping mm-ping2', r: 34 }, mark);
    sv('circle', { 'class': 'mm-core', r: 9 }, mark);
    sv('circle', { 'class': 'mm-ring', r: 17 }, mark);
    var hereG = sv('g', { 'class': 'mm-here' }, mark);
    sv('rect', { x: 22, y: -44, width: W.here.length * 15 * 0.6 + 18, height: 26 }, hereG);
    var ht = sv('text', { x: 31, y: -26, 'font-size': 15 }, hereG);
    ht.textContent = W.here;
    root.appendChild(ov);

    var sweep = el('div', 'mm-sweep');
    root.appendChild(sweep);

    // Progress strip
    var chips = $('mmSteps');
    chips.textContent = '';
    var C2 = M.steps.map(function (st, i) {
      var c = el('li', 'mm-chip');
      c.appendChild(el('div', 'mm-chip-n', String(i + 1)));
      var t = el('div', 'mm-chip-t');
      var a = el('div', 'mm-chip-l'), b = el('div', 'mm-chip-p');
      t.appendChild(a); t.appendChild(b);
      c.appendChild(t);
      chips.appendChild(c);
      return { li: c, l: a, p: b };
    });

    $('mmTitle').textContent = M.title;
    $('mmTag').textContent = M.tag || W.tag;
    built = { id: M.id, M: M, Z: Z, route: route, arrive: arrive, ahead: ahead, dots: dots, mark: mark, chips: C2, last: null };
  }

  // ---------- Draw the state ----------
  function pts(list) { return list.map(function (p) { return p[0] + ',' + p[1]; }).join(' '); }
  function lenOf(list) { var n = 0; for (var i = 1; i < list.length; i++) n += Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]); return n; }

  OMS.drawMissionMap = function (s, onScreen) {
    var at = OMS.missionMapAt(s);
    if (!at) return;
    var M = at.map, cur = at.step;
    if (!built || built.id !== M.id) build(M);
    var B = built, cs = M.steps[cur], nx = M.steps[cur + 1];

    // Zone states: done (an earlier step was there), here, next (unless that step is secret).
    var state = {};
    for (var i = 0; i < cur; i++) state[M.steps[i].zone] = 'done';
    if (nx && !nx.secret && nx.zone !== cs.zone) state[nx.zone] = 'next';
    state[cs.zone] = 'here';
    M.zones.forEach(function (z) {
      var o = B.Z[z.id], st = state[z.id] || 'idle';
      ['box', 'brk', 'lab', 'lead'].forEach(function (k) { o[k].setAttribute('class', o[k].getAttribute('class').replace(/ is-\w+/g, '') + ' is-' + st); });
      o.tag.textContent = st === 'next' ? W.next : st === 'done' ? W.done : '';
    });

    // Route: every step walked so far, then a dashed line to the next one.
    var walked = [];
    for (i = 0; i <= cur; i++) walked.push(pointOf(M, M.steps[i]));
    B.route.setAttribute('points', pts(walked.length > 1 ? walked.slice(0, -1) : walked));
    var p = pointOf(M, cs);
    B.mark.setAttribute('transform', 'translate(' + p[0] + ',' + p[1] + ')');
    B.dots.textContent = '';
    for (i = 0; i < cur; i++) { var q = walked[i]; sv('circle', { cx: q[0], cy: q[1], r: 5 }, B.dots); }
    if (nx && !nx.secret) {
      var n = pointOf(M, nx);
      B.ahead.setAttribute('x1', p[0]); B.ahead.setAttribute('y1', p[1]);
      B.ahead.setAttribute('x2', n[0]); B.ahead.setAttribute('y2', n[1]);
      B.ahead.style.display = '';
    } else B.ahead.style.display = 'none';

    // The last leg (previous step to here) draws itself in when the step changes on screen.
    var leg = walked.length > 1 ? walked.slice(-2) : [p, p];
    B.arrive.setAttribute('points', pts(leg));
    var L = Math.max(1, lenOf(leg));
    B.arrive.style.strokeDasharray = L;
    var key = M.id + ':' + cur;
    if (onScreen && B.last !== key) {
      B.arrive.style.transition = 'none';
      B.arrive.style.strokeDashoffset = (B.last && B.last.split(':')[0] === M.id && (B.last.split(':')[1] | 0) > cur) ? -L : L;   // going back draws the other way
      void B.arrive.getBoundingClientRect();
      B.arrive.style.transition = 'stroke-dashoffset ' + CFG.routeDrawMs + 'ms ease-in-out';
      B.arrive.style.strokeDashoffset = 0;
      B.mark.classList.remove('arrive');
      void B.mark.getBoundingClientRect();
      B.mark.classList.add('arrive');
      B.last = key;
    } else if (!onScreen) {
      B.arrive.style.transition = 'none';
      B.arrive.style.strokeDashoffset = 0;
    }

    // Progress strip
    B.chips.forEach(function (c, k) {
      var st = M.steps[k], hidden = st.secret && k > cur;
      c.li.className = 'mm-chip' + (k < cur ? ' done' : k === cur ? ' here' : '') + (hidden ? ' secret' : '');
      c.l.textContent = hidden ? W.secret : st.label;
      c.p.textContent = hidden ? W.secretPlace : st.place;
    });
    $('mmNow').textContent = cs.label;
    $('mmNowPlace').textContent = cs.place;
    $('mmCount').textContent = (cur + 1) + ' / ' + M.steps.length;
    $('mmBar').style.width = (M.steps.length > 1 ? (cur / (M.steps.length - 1)) * 100 : 100) + '%';
  };

  // Tunables into CSS
  var rs = document.documentElement.style;
  rs.setProperty('--mm-sweep', CFG.sweepSeconds + 's');
  rs.setProperty('--mm-ping', CFG.pingSeconds + 's');
  $('mmNowK').textContent = W.now;
  $('mmProgK').textContent = W.progress;
})();
