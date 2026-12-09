/* OMNISHARK stage effects, TV side: the fade, the HOLD screen, and the logo wipe.
   display.js decides when to use them.  Every timing lives in js/config.js. */
(function () {
  'use strict';
  var OMS = window.OMS, CFG = OMS.CONFIG, C = OMS.CONTENT;
  var $ = function (id) { return document.getElementById(id); };
  var ROCK = 'assets/shark-logo.png';
  var W = CFG.stage.width, H = CFG.stage.height;
  var rs = document.documentElement.style;
  rs.setProperty('--fade', CFG.fade.screenMs + 'ms');
  rs.setProperty('--fade-rock', CFG.fade.rockSize + 'px');
  rs.setProperty('--hold-rock', CFG.hold.rockSize + 'px');
  rs.setProperty('--hold-m', CFG.hold.marginPx + 'px');

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  // ---------- Fade: black with a tiny shark logo, so it never looks like a dropped signal ----------
  function veil(on) { $('veil').classList.toggle('on', on); }

  // ---------- HOLD ----------
  var hold = { on: false, since: 0, blinkT: null, gagT: null };
  function blink() {
    var r = $('holdRock');
    r.classList.remove('blink'); void r.offsetWidth; r.classList.add('blink');
    hold.blinkT = setTimeout(blink, rand(CFG.hold.blinkMinSeconds, CFG.hold.blinkMaxSeconds) * 1000);
  }
  function gag() {
    if (!C.holdGags.length) return;   // a plain logo: no gags
    var r = $('holdRock'), g = pick(C.holdGags);
    C.holdGags.forEach(function (x) { r.classList.remove('gag-' + x); });
    void r.offsetWidth;
    r.classList.add('gag-' + g);
    hold.gagT = setTimeout(gag, rand(CFG.hold.gagMinSeconds, CFG.hold.gagMaxSeconds) * 1000);
  }
  function setHold(on) {
    if (on === hold.on) return;
    hold.on = on;
    $('hold').classList.toggle('on', on);
    clearTimeout(hold.blinkT); clearTimeout(hold.gagT);
    if (on && CFG.hold.blink) {
      hold.blinkT = setTimeout(blink, rand(CFG.hold.blinkMinSeconds, CFG.hold.blinkMaxSeconds) * 1000);
    }
    if (on) hold.gagT = setTimeout(gag, CFG.hold.gagAfterSeconds * 1000);
  }

  // ---------- The logo wipe ----------
  // The word comes up, the logo swims in from a corner and straight through the letters
  // (they scatter), and leaves.  onMid runs on the blank, so the new screen is ready when the black lifts.
  function wipe(onMid, onDone) {
    var X = CFG.wipe, box = $('wipe'), word = $('wipeWord'), rock = $('wipeRock');
    word.textContent = '';
    var letters = C.wipeWord.split('').map(function (ch) {
      var s = document.createElement('span');
      s.textContent = ch === ' ' ? ' ' : ch;
      word.appendChild(s);
      return s;
    });
    box.style.transition = 'none';
    box.classList.add('on');
    box.style.opacity = '0';
    void box.offsetWidth;
    box.style.transition = 'opacity ' + X.fadeInMs + 'ms linear';
    box.style.opacity = '1';

    var size = X.rockSize, wr = word.getBoundingClientRect(), br = box.getBoundingClientRect();
    var k = br.width / W;   // stage scale, so positions work at any window size
    var wl = (wr.left - br.left) / k, wrt = (wr.right - br.left) / k, cy = H / 2 - size / 2;
    var corner = pick(['tl', 'tr', 'bl', 'br']), fromLeft = corner.charAt(1) === 'l';
    var top = corner.charAt(0) === 't';
    var start = { x: fromLeft ? -size * 1.5 : W + size * 0.5, y: top ? -size * 1.5 : H + size * 0.5 };
    var perch = { x: fromLeft ? wl - size - 40 : wrt + 40, y: cy };
    var exitX = fromLeft ? W + size : -size * 2;
    var bonk = Math.random() < X.bonkChance;
    var scatter = pick(['burst', 'fall', 'spin']);
    var dir = fromLeft ? 1 : -1, face = fromLeft ? 1 : -1;
    var tf = function (p, rot) { return 'translate(' + p.x + 'px,' + p.y + 'px) scaleX(' + face + ') rotate(' + (rot || 0) + 'deg)'; };

    var t0 = X.fadeInMs, tPerch = t0 + X.enterMs, tDash = tPerch + X.pauseMs;
    // Order of the letters as the logo meets them.
    var order = letters.slice();
    if (!fromLeft) order.reverse();
    var last = order[order.length - 1];
    var lr = last.getBoundingClientRect(), lastX = ((fromLeft ? lr.left : lr.right) - br.left) / k;
    var dashTo = bonk ? { x: fromLeft ? lastX - size * 0.9 : lastX - size * 0.1, y: cy } : { x: exitX, y: cy };
    var total = tDash + X.dashMs + (bonk ? X.bonkMs : 0);
    rock.style.width = size + 'px';
    var kf = [
      { transform: tf(start, dir * -30), offset: 0 },
      { transform: tf(start, dir * -30), offset: t0 / total },
      { transform: tf(perch, 0), offset: tPerch / total },
      { transform: tf({ x: perch.x - dir * 18, y: cy }, -dir * 6), offset: (tDash - 60) / total },
      { transform: tf(dashTo, dir * 8), offset: (tDash + X.dashMs * (bonk ? 0.7 : 1)) / total }
    ];
    if (bonk) {
      kf.push({ transform: tf({ x: dashTo.x - dir * 60, y: cy - 40 }, -dir * 20), offset: (tDash + X.dashMs * 0.7 + X.bonkMs * 0.5) / total });
      kf.push({ transform: tf({ x: exitX, y: cy - 120 }, dir * 30), offset: 1 });
    } else kf[kf.length - 1].offset = 1;
    rock.animate(kf, { duration: total, easing: 'linear', fill: 'forwards' });

    // Each letter scatters when the logo reaches it.
    var x0 = perch.x + size / 2, x1 = bonk ? dashTo.x + size / 2 : exitX + size / 2;
    order.forEach(function (s, i) {
      var r = s.getBoundingClientRect(), lx = ((r.left + r.right) / 2 - br.left) / k;
      var frac = Math.max(0, Math.min(1, (lx - x0) / (x1 - x0)));
      var at = tDash + frac * X.dashMs * (bonk ? 0.7 : 1);
      var isLast = bonk && s === last;
      if (isLast) at = tDash + X.dashMs * 0.7 + X.bonkMs * 0.3;
      var d = rand(X.scatterPx[0], X.scatterPx[1]), ang, to;
      if (isLast) to = 'translate(' + dir * 30 + 'px,' + H / 2 + 'px) rotate(' + dir * 160 + 'deg)';
      else if (scatter === 'fall') to = 'translate(' + dir * rand(20, 120) + 'px,' + H * 0.6 + 'px) rotate(' + rand(-200, 200) + 'deg)';
      else if (scatter === 'spin') to = 'translate(' + dir * d * 1.4 + 'px,' + rand(-120, 120) + 'px) rotate(' + dir * rand(360, 720) + 'deg) scale(.4)';
      else { ang = rand(-160, -20) * Math.PI / 180; to = 'translate(' + Math.cos(ang) * d * dir + 'px,' + Math.sin(ang) * d + 'px) rotate(' + rand(-300, 300) + 'deg)'; }
      s.animate([
        { transform: 'none', opacity: 1, offset: 0 },
        { transform: 'none', opacity: 1, offset: Math.min(0.99, at / (at + 500)) },
        { transform: to, opacity: 0, offset: 1 }
      ], { duration: at + 500, easing: isLast || scatter === 'fall' ? 'ease-in' : 'ease-out', fill: 'forwards' });
    });

    setTimeout(function () {
      word.textContent = '';
      onMid();
      setTimeout(function () {
        box.style.transition = 'opacity ' + X.fadeOutMs + 'ms linear';
        box.style.opacity = '0';
        setTimeout(function () { box.classList.remove('on'); onDone(); }, X.fadeOutMs);
      }, X.blankMs);
    }, total);
  }

  // Shark logo images for the fade and the hold.
  ['veilRock', 'holdRock', 'wipeRock'].forEach(function (id) { $(id).src = ROCK; });

  OMS.fx = { veil: veil, hold: setHold, wipe: wipe, held: function () { return hold.on; } };
})();
