/* OMNISHARK Planetary Scan screen on the TV.
   The GM picks a world on the control page.  This draws one compact scan of it: the rotating
   wireframe reconstruction, the planetary data, hazard flags, and the survey text, all on one screen.
   Ported from OMNISLATE's Deep Scan (app/display.html).  The wireframe geometry is OMNISLATE's, unchanged,
   so a world looks the same in both.  Scan depth, distance gating, and media feeds are left out on purpose. */
(function () {
  'use strict';
  var OMS = window.OMS, CFG = OMS.CONFIG.scan, C = OMS.CONTENT.scan;
  var WORLDS = OMS.WORLDS || [];
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function bySlug(slug) {
    for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i].fields.slug === slug) return WORLDS[i];
    return WORLDS[0] || null;
  }
  // "Remote: text" -> ["Remote", "text"]  (the importer already turned OMNISLATE's dashes into colons)
  function splitLead(t) {
    if (!t) return [null, t];
    var m = t.match(/^([^:]{1,48}?):\s+([\s\S]+)$/);
    return m ? [m[1], m[2]] : [null, t];
  }
  function short(t) { return splitLead(t)[0] || t; }
  function cssv(name, fallback) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; }

  // ---------- Wireframe geometry (OMNISLATE, unchanged) ----------
  function hash32(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function noise3(seed) {
    var r = rng(seed), P = new Uint16Array(512), V = new Float32Array(256), p = [], i;
    for (i = 0; i < 256; i++) p.push(i);
    for (i = 255; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 512; i++) P[i] = p[i & 255];
    for (i = 0; i < 256; i++) V[i] = r();
    var h = function (x, y, z) { return V[P[P[P[x & 255] + (y & 255)] + (z & 255)]]; };
    var sm = function (t) { return t * t * (3 - 2 * t); }, L = function (a, b, t) { return a + (b - a) * t; };
    function vn(x, y, z) {
      var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      var u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
      return L(L(L(h(xi, yi, zi), h(xi + 1, yi, zi), u), L(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
        L(L(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), L(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
    }
    return function (x, y, z, oct) { var s = 0, a = 1, t = 0; for (var o = 0; o < (oct || 4); o++) { var f = 1 << o; s += a * vn(x * f + 40 + o * 17, y * f + 40, z * f + 40); t += a; a *= 0.5; } return s / t; };
  }
  function vec(latD, lonD) { var la = latD * Math.PI / 180, lo = lonD * Math.PI / 180; return [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]; }
  function basis(c) {
    var a = Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    var u = [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]];
    var n = Math.hypot(u[0], u[1], u[2]); u = u.map(function (x) { return x / n; });
    var v = [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]];
    return [u, v];
  }
  function push(out, a, b) { out.push(a[0], a[1], a[2], b[0], b[1], b[2]); }
  function circleOn(c, ang, steps, out) {
    var B = basis(c), u = B[0], v = B[1], prev = null;
    for (var k = 0; k <= steps; k++) {
      var t = k / steps * Math.PI * 2;
      var p = [0, 1, 2].map(function (i) { return Math.cos(ang) * c[i] + Math.sin(ang) * (Math.cos(t) * u[i] + Math.sin(t) * v[i]); });
      if (prev) push(out, prev, p); prev = p;
    }
  }
  function arcOn(c, dir, len, steps, jitter, R, out) {
    var prev = null;
    for (var k = 0; k <= steps; k++) {
      var t = k / steps * len, j = (R() - 0.5) * jitter;
      var p = [0, 1, 2].map(function (i) { return Math.cos(t) * c[i] + Math.sin(t) * dir[i]; });
      var n = Math.hypot(p[0] + j, p[1] - j, p[2]); var q = [(p[0] + j) / n, (p[1] - j) / n, p[2] / n];
      if (prev) push(out, prev, q); prev = q;
    }
  }
  var GEOM = {};
  function geometry(w) {
    var d = w.deep || {}, key = d.seed || w.name;
    if (GEOM[key]) return GEOM[key];
    var seed = hash32(key), R = rng(seed ^ 0x9e3779b9), N = noise3(seed);
    var cls = d.degraded ? null : d.cls;
    var grat = [], layers = [], dots = [], lat, lo, la, prev, p, i, j, k;
    for (lat = -60; lat <= 60; lat += 30) { prev = null; for (lo = 0; lo <= 360; lo += 5) { p = vec(lat, lo); if (prev) push(grat, prev, p); prev = p; } }
    for (lo = 0; lo < 360; lo += 30) { prev = null; for (la = -90; la <= 90; la += 5) { p = vec(la, lo); if (prev) push(grat, prev, p); prev = p; } }
    // Height field on a lat/lon grid, sampled in 3D so it wraps cleanly.
    var NL = 96, NT = 48, F = [], fl = Infinity, fh = -Infinity;
    for (j = 0; j <= NT; j++) { var row = []; for (i = 0; i < NL; i++) {
      p = vec(90 - j / NT * 180, i / NL * 360); var hv = N(p[0] * 1.8, p[1] * 1.8, p[2] * 1.8, 5);
      row.push(hv); fl = Math.min(fl, hv); fh = Math.max(fh, hv); } F.push(row); }
    F.forEach(function (r) { for (var x = 0; x < NL; x++) r[x] = (r[x] - fl) / (fh - fl || 1); });
    var toVec = function (u, v) { return vec(90 - v / NT * 180, u / NL * 360); };
    function contour(th) {
      var out = [];
      for (var jj = 0; jj < NT; jj++) for (var ii = 0; ii < NL; ii++) {
        var i2 = (ii + 1) % NL, c = [[ii, jj, F[jj][ii]], [ii + 1, jj, F[jj][i2]], [ii + 1, jj + 1, F[jj + 1][i2]], [ii, jj + 1, F[jj + 1][ii]]];
        var pts = [];
        for (var e = 0; e < 4; e++) {
          var a = c[e], b = c[(e + 1) % 4];
          if ((a[2] > th) !== (b[2] > th)) { var t = (th - a[2]) / (b[2] - a[2]); pts.push(toVec(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); }
        }
        if (pts.length >= 2) push(out, pts[0], pts[1]);
        if (pts.length === 4) push(out, pts[2], pts[3]);
      }
      return out;
    }
    var randDir = function () { var z = R() * 2 - 1, t = R() * Math.PI * 2, r = Math.sqrt(1 - z * z); return [r * Math.cos(t), z, r * Math.sin(t)]; };
    var perp = function (c) { var B = basis(c), t = R() * Math.PI * 2; return [0, 1, 2].map(function (x) { return Math.cos(t) * B[0][x] + Math.sin(t) * B[1][x]; }); };
    var add = function (segs, kind, width, alpha, dash) { layers.push({ segs: new Float32Array(segs), kind: kind, width: width, alpha: alpha, dash: dash }); };
    var craters = function (n, min, max) { var s = []; for (var q = 0; q < n; q++) circleOn(randDir(), min + R() * (max - min), 18, s); return s; };
    var fractures = function (n, len, jit) { var s = []; for (var q = 0; q < n; q++) { var c = randDir(); arcOn(c, perp(c), len * (0.5 + R()), 24, jit, R, s); } return s; };
    var landTh = { terrestrial: .52, ocean: .70, ice: .50, desert: .42, furnace: .55, barren: .50, tainted: .50, grave: .50, shattered: .50 }[cls];
    if (cls === 'jovian') {
      var s = [];
      for (k = 0; k < 9; k++) { var base = -72 + k * 18, amp = 1.5 + R() * 3, fr = 2 + Math.floor(R() * 4), ph = R() * 6.3; prev = null;
        for (var l = 0; l <= 360; l += 4) { p = vec(base + amp * Math.sin(l * Math.PI / 180 * fr + ph), l); if (prev) push(s, prev, p); prev = p; } }
      add(s, 'contour', 1.4, .9);
      var st = [], c0 = vec(-20 - R() * 15, R() * 360), B = basis(c0); prev = null;
      for (k = 0; k <= 28; k++) { var t = k / 28 * Math.PI * 2;
        p = [0, 1, 2].map(function (x) { return Math.cos(.12) * c0[x] + Math.sin(.12) * (2 * Math.cos(t) * B[0][x] + Math.sin(t) * B[1][x]); });
        var n = Math.hypot(p[0], p[1], p[2]); var q = p.map(function (x) { return x / n; }); if (prev) push(st, prev, q); prev = q; }
      add(st, 'accent', 1.6, 1);
    } else if (cls) {
      add(contour(landTh), 'contour', 1.5, .95);
      if (cls === 'terrestrial') add(contour(.70), 'contour', 1, .5);
      if (cls === 'desert') { add(contour(.62), 'contour', .9, .45); add(fractures(4, .6, .02), 'contour', 1.2, .8); }
      if (cls === 'ice') add(fractures(10, .9, .03), 'contour', 1, .7);
      if (cls === 'tainted') add(contour(.64), 'accent', 1, .6, [3, 4]);
      if (cls === 'barren') add(craters(16, .04, .16), 'contour', 1, .8);
      if (cls === 'grave') {
        add(craters(5, .05, .12), 'contour', 1, .7);
        var g = [], cg = [R() * 120 - 60, R() * 360];
        for (k = -3; k <= 3; k++) {
          prev = null; for (var t1 = -12; t1 <= 12; t1 += 3) { p = vec(cg[0] + k * 4, cg[1] + t1); if (prev) push(g, prev, p); prev = p; }
          prev = null; for (var t2 = -12; t2 <= 12; t2 += 3) { p = vec(cg[0] + t2, cg[1] + k * 4); if (prev) push(g, prev, p); prev = p; }
        }
        add(g, 'dim', 1, .8, [2, 3]);
      }
      if (cls === 'shattered') add(fractures(6, 1.6, .05), 'alert', 2, .9);
      if (cls === 'furnace') for (k = 0; k < 7; k++) dots.push({ p: randDir(), kind: 'alert', blink: .4 + R() });
    }
    // Settlement signatures: dots on land where the height field allows.
    var count = d.orbitalOnly ? 0 : (d.abandoned ? 4 : [0, 2, 5, 9, 16][d.settle] || 0);
    for (k = 0, i = 0; k < count && i < 400; i++) {
      p = randDir(); var pla = Math.asin(p[1]) * 180 / Math.PI, plo = (Math.atan2(p[2], p[0]) * 180 / Math.PI + 360) % 360;
      var hv2 = F[Math.round((90 - pla) / 180 * NT)][Math.round(plo / 360 * NL) % NL];
      if (cls && cls !== 'jovian' && cls !== 'ocean' && landTh && hv2 < landTh && i < 300) continue;
      dots.push({ p: p, kind: d.abandoned ? 'dim' : 'ok', blink: R() * 2 }); k++;
    }
    var frags = []; if (cls === 'shattered') for (k = 0; k < 6; k++) frags.push({ a: R() * 6.3, r: 1.15 + R() * .25, s: .04 + R() * .05 });
    return (GEOM[key] = { grat: new Float32Array(grat), layers: layers, dots: dots, frags: frags, phase: R() * 6.3 });
  }

  // ---------- Wireframe drawing ----------
  var wire = null;   // { world, canvas, ctx, G }
  function drawWire(time) {
    if (!wire) return;
    var w = wire.world, d = w.deep || {}, G = wire.G, canvas = wire.canvas, ctx = wire.ctx, box = canvas.parentNode;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = Math.max(1, box.clientWidth * dpr | 0), H = Math.max(1, box.clientHeight * dpr | 0);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    var mcount = Math.min(d.moons || 0, CFG.maxMoons);
    var ext = Math.max(1.16, d.rings ? 1.72 : 0, mcount ? (d.rings ? 1.9 : 1.45) + 0.12 * (mcount - 1) + 0.06 : 0, G.frags.length ? 1.45 : 0);
    var cx = W / 2, cy = H / 2, Rp = Math.min(W, H) * 0.47 / ext;
    var Cl = wire.colors;
    var tint = d.temp == null ? null : (d.temp <= -40 ? '#8fd3ff' : (d.temp >= 50 ? '#ffae5c' : null));
    var col = function (k) { return ({ contour: tint || Cl.hi, accent: Cl.accent, alert: Cl.alert, dim: Cl.dim, ok: Cl.ok })[k] || Cl.hi; };
    var yaw = time * CFG.spinRadPerSec + G.phase, tilt = (d.tilt || 12) * Math.PI / 180, pitch = 0.32;
    var cyw = Math.cos(yaw), syw = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var obl = d.cls === 'jovian' ? 0.93 : 1;
    var A = new Float32Array(3), B = new Float32Array(3);
    function X(x, y, z, out) {
      y *= obl;
      var x1 = x * cyw - z * syw, z1 = x * syw + z * cyw;
      var x2 = x1 * ct - y * st, y2 = x1 * st + y * ct;
      var y3 = y2 * cp - z1 * sp, z3 = y2 * sp + z1 * cp;
      out[0] = cx + x2 * Rp; out[1] = cy - y3 * Rp; out[2] = z3;
    }
    function segs(arr, front) {
      ctx.beginPath();
      for (var i = 0; i < arr.length; i += 6) {
        X(arr[i], arr[i + 1], arr[i + 2], A); X(arr[i + 3], arr[i + 4], arr[i + 5], B);
        if (front ? (A[2] >= 0 && B[2] >= 0) : (A[2] < 0 && B[2] < 0)) { ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); }
      }
      ctx.stroke();
    }
    var lw = Math.max(1, dpr) * 1.5;   // the TV sits across the room: lines a touch heavier than OMNISLATE's
    // Atmosphere halo
    var halo = { breathable: [Cl.ok, .55, 2, null], ideal: [Cl.ok, .7, 2.5, null], marginal: [Cl.hi, .55, 1.5, [4, 6]],
      toxic: ['#b8d84a', .7, 3, null], corrosive: ['#ff7a4a', .7, 2, [2, 3]] }[d.atmo];
    if (halo) {
      ctx.save(); ctx.strokeStyle = halo[0]; ctx.globalAlpha = halo[1]; ctx.lineWidth = halo[2] * lw; ctx.setLineDash((halo[3] || []).map(function (x) { return x * dpr * 1.5; }));
      ctx.beginPath(); ctx.ellipse(cx, cy, Rp * 1.07, Rp * 1.07 * obl, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = halo[1] * .3; ctx.lineWidth = halo[2] * 3 * lw; ctx.beginPath(); ctx.ellipse(cx, cy, Rp * 1.13, Rp * 1.13 * obl, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // Parent body for moons
    if (d.moonOf) {
      ctx.save(); ctx.strokeStyle = Cl.dim; ctx.globalAlpha = .5; ctx.lineWidth = lw; ctx.setLineDash([6 * dpr, 6 * dpr]);
      ctx.beginPath(); ctx.arc(cx + Rp * 4.6, cy - Rp * 3.6, Rp * 4.2, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // Rings in the equatorial plane
    var ringPts = [];
    if (d.rings) [1.35, 1.5, 1.68].forEach(function (rr) { var s = [], prev = null; for (var k = 0; k <= 96; k++) { var a = k / 96 * Math.PI * 2, p = [Math.cos(a) * rr, 0, Math.sin(a) * rr]; if (prev) push(s, prev, p); prev = p; } ringPts.push(new Float32Array(s)); });
    ctx.strokeStyle = Cl.accent; ctx.globalAlpha = .55; ctx.lineWidth = 1.2 * lw; ringPts.forEach(function (r) { segs(r, false); });
    // Disc, limb, grid
    ctx.globalAlpha = 1; ctx.fillStyle = Cl.bg; ctx.beginPath(); ctx.ellipse(cx, cy, Rp, Rp * obl, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = Cl.line; ctx.globalAlpha = .25; ctx.lineWidth = lw; segs(G.grat, false);
    ctx.strokeStyle = Cl.hi; ctx.globalAlpha = .28; segs(G.grat, true);
    G.layers.forEach(function (L) { ctx.strokeStyle = col(L.kind); ctx.globalAlpha = L.alpha; ctx.lineWidth = L.width * lw; ctx.setLineDash((L.dash || []).map(function (x) { return x * dpr * 1.5; })); segs(L.segs, true); });
    ctx.setLineDash([]);
    ctx.globalAlpha = 1; ctx.strokeStyle = tint || Cl.hi; ctx.lineWidth = 1.6 * lw; ctx.beginPath(); ctx.ellipse(cx, cy, Rp, Rp * obl, 0, 0, Math.PI * 2); ctx.stroke();
    // Surface signatures
    G.dots.forEach(function (D) {
      X(D.p[0], D.p[1], D.p[2], A); if (A[2] < 0.05) return;
      if (Math.sin(time * 3 + D.blink * 6) <= -0.3) return;
      ctx.fillStyle = col(D.kind); ctx.globalAlpha = .95; ctx.beginPath(); ctx.arc(A[0], A[1], 2.6 * lw, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = Cl.accent; ctx.globalAlpha = .9; ctx.lineWidth = 1.2 * lw; ringPts.forEach(function (r) { segs(r, true); });
    // Orbital station blip, fragments, moons
    var orbiters = [];
    if (d.orbitalOnly && d.settle) orbiters.push({ r: 1.25, a: time * .9, size: 2.2, kind: 'ok', box: true });
    G.frags.forEach(function (f) { orbiters.push({ r: f.r, a: f.a + time * .05, size: f.s * Rp / lw, kind: 'alert', frag: true }); });
    for (var k = 0; k < mcount; k++) {
      var rr = (d.rings ? 1.9 : 1.45) + k * 0.12, a = G.phase * (k + 1) + time * CFG.moonRadPerSec / (k + 1);
      ctx.strokeStyle = Cl.dim; ctx.globalAlpha = .3; ctx.lineWidth = lw; ctx.beginPath();
      for (var s = 0; s <= 64; s++) { var b = s / 64 * Math.PI * 2; X(Math.cos(b) * rr, 0, Math.sin(b) * rr, A); if (s) ctx.lineTo(A[0], A[1]); else ctx.moveTo(A[0], A[1]); }
      ctx.stroke();
      orbiters.push({ r: rr, a: a, size: 3.2, kind: 'hi' });
    }
    orbiters.forEach(function (o) {
      X(Math.cos(o.a) * o.r, 0, Math.sin(o.a) * o.r, A);
      if (A[2] < 0 && Math.hypot(A[0] - cx, (A[1] - cy) / obl) < Rp) return;
      ctx.globalAlpha = 1; ctx.fillStyle = o.kind === 'hi' ? Cl.hi : col(o.kind); ctx.strokeStyle = ctx.fillStyle;
      if (o.box) ctx.strokeRect(A[0] - 4 * lw, A[1] - 4 * lw, 8 * lw, 8 * lw);
      else if (o.frag) { var sz = o.size * lw; ctx.beginPath(); ctx.moveTo(A[0], A[1] - sz); ctx.lineTo(A[0] + sz, A[1] + sz * .6); ctx.lineTo(A[0] - sz * .8, A[1] + sz * .4); ctx.closePath(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(A[0], A[1], o.size * lw, 0, Math.PI * 2); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
  }

  // Spin only while the scan screen is up.
  var raf = 0, lastFrame = 0;
  function loop(t) {
    raf = 0;
    var on = $('scanScreen').classList.contains('on');
    if (!on || !wire) return;
    if (t - lastFrame >= CFG.frameMs) { lastFrame = t; drawWire(t / 1000); }
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }

  // ---------- Text fit: shrink the survey text until the whole screen fits ----------
  function fitText() {
    var box = $('psText');
    if (!box || !box.offsetParent) return;
    for (var px = CFG.textMaxPx; px >= CFG.textMinPx; px--) {
      box.style.setProperty('--ps-fs', px + 'px');
      if (box.scrollHeight <= box.clientHeight + 1) return;
    }
  }

  // ---------- Build the screen for one world ----------
  var shownKey = null, completeTimer = null;
  function val(w, key) { return w.fields[key] || (w.glitch && w.glitch[key]) || C.noReturn; }

  function build(w) {
    var f = w.fields, d = w.deep || {}, i = 0;
    var root = $('ps');
    root.textContent = '';
    var r = function (node) { node.classList.add('r'); node.style.setProperty('--i', String(i++)); return node; };

    // Left: name and globe
    var left = el('div', 'ps-left');
    var head = r(el('div', 'ps-head'));
    var kick = el('div', 'ps-kicker');
    kick.appendChild(document.createTextNode(C.kicker + w.number + '  //  '));
    var stat = el('span', 'ps-status', C.scanning); stat.id = 'psStatus';
    kick.appendChild(stat);
    head.appendChild(kick);
    head.appendChild(el('h1', 'ps-name', w.name));
    var type = val(w, 'type'), showCls = d.cls && type.toLowerCase().indexOf(d.cls) === -1;
    head.appendChild(el('div', 'ps-type', type + (showCls ? '  //  CLASS: ' + d.cls : '')));
    head.appendChild(el('div', 'ps-tag', val(w, 'tagline')));
    left.appendChild(head);

    var globe = r(el('div', 'ps-globe'));
    globe.appendChild(el('div', 'ps-label', C.globe));
    var cbox = el('div', 'ps-canvas'), canvas = el('canvas');
    canvas.setAttribute('aria-label', w.name + ' sensor reconstruction');
    cbox.appendChild(canvas);
    globe.appendChild(cbox);
    globe.appendChild(el('div', 'ps-sweep'));
    var cap = [];
    if (d.radius != null) cap.push('RADIUS ' + Math.round(d.radius).toLocaleString('en-US') + ' KM');
    if (d.tilt != null) cap.push('TILT ' + d.tilt + '°');
    cap.push('MOONS ' + (d.moons || 0));
    if (d.rings) cap.push('RINGED');
    globe.appendChild(el('div', 'ps-cap', cap.join('  //  ')));
    left.appendChild(globe);

    // Right: strip, data, hazards, survey text
    var right = el('div', 'ps-right');
    var strip = r(el('div', 'ps-strip'));
    C.strip.forEach(function (pair) {
      var v = pair[0] === 'life' ? short(f.life) : f[pair[0]];
      var c = el('div', 'ps-cell');
      c.appendChild(el('div', 'ps-k', pair[1]));
      c.appendChild(el('div', 'ps-v', v || C.noReturn));
      strip.appendChild(c);
    });
    var hab = el('div', 'ps-cell ps-hab');
    hab.appendChild(el('div', 'ps-k', C.habitability));
    hab.appendChild(el('div', 'ps-v', d.hab != null ? String(d.hab).padStart(2, '0') : '--'));
    strip.appendChild(hab);
    right.appendChild(strip);

    var mid = el('div', 'ps-mid');
    var data = r(el('div', 'ps-data'));
    C.data.forEach(function (pair) {
      var c = el('div', 'ps-dc');
      c.appendChild(el('div', 'ps-k', pair[1]));
      c.appendChild(el('div', 'ps-dv', val(w, pair[0])));
      data.appendChild(c);
    });
    mid.appendChild(data);
    var hz = r(el('div', 'ps-hz'));
    hz.appendChild(el('div', 'ps-label', C.hazards));
    var hl = el('div', 'ps-hz-list');
    (d.hazards || []).forEach(function (h) { hl.appendChild(el('span', 'ps-flag', h)); });
    if (!(d.hazards || []).length) hl.appendChild(el('span', 'ps-flag ok', C.noHazards));
    hz.appendChild(hl);
    mid.appendChild(hz);
    right.appendChild(mid);

    var text = el('div', 'ps-text'); text.id = 'psText';
    C.text.forEach(function (pair, n) {
      var t = f[pair[0]];
      var p = r(el('div', 'ps-p' + (n === 0 ? ' full' : '')));
      p.appendChild(el('div', 'ps-k', pair[1]));
      var body = el('div', 'ps-pt');
      if (!t) { body.textContent = C.noReturn; body.classList.add('gv'); }
      else {
        var sl = pair[0] === 'description' ? [null, t] : splitLead(t);
        if (sl[0]) body.appendChild(el('b', 'ps-lead', sl[0] + '.  '));
        body.appendChild(document.createTextNode(sl[0] ? sl[1].charAt(0).toUpperCase() + sl[1].slice(1) : sl[1]));
      }
      p.appendChild(body);
      text.appendChild(p);
    });
    right.appendChild(text);

    root.appendChild(left);
    root.appendChild(right);

    wire = { world: w, canvas: canvas, ctx: canvas.getContext('2d'), G: geometry(w),
      colors: { line: cssv('--line', '#1f5a2a'), hi: cssv('--line-hi', '#66e07a'), accent: cssv('--accent', '#ffb000'),
        alert: cssv('--alert', '#ff4b3e'), ok: cssv('--ok', '#66e07a'), dim: cssv('--dim', '#79a57f'), bg: cssv('--panel', '#050b06') } };
  }

  function play() {
    var root = $('ps');
    root.classList.remove('go');
    void root.offsetWidth;   // restart the reveal
    root.classList.add('go');
    clearTimeout(completeTimer);
    completeTimer = setTimeout(function () {
      var s = $('psStatus');
      if (s) { s.textContent = C.complete; s.classList.add('done'); }
    }, CFG.completeMs);
  }

  // Called on every state.  Rebuilds only when the world or the scan counter changes.
  OMS.drawScan = function (s) {
    var sc = s.scan || {}, on = s.screen === 'scan';
    var w = bySlug(sc.slug);
    if (!w) return;
    var key = w.fields.slug + ':' + (sc.id || 0);
    if (key !== shownKey) { build(w); shownKey = key; if (on) play(); }
    else if (on && !$('ps').classList.contains('go')) play();
    if (!on) $('ps').classList.remove('go');
    if (on) requestAnimationFrame(function () { fitText(); drawWire(performance.now() / 1000); kick(); });
  };

  window.addEventListener('resize', function () { fitText(); if (wire) drawWire(performance.now() / 1000); });
  $('ps').style.setProperty('--step', CFG.revealStepMs + 'ms');
  $('ps').style.setProperty('--sweep', CFG.sweepMs + 'ms');
})();
