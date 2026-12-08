/* OMNISHARK auto chatter, control side.  Watches the Foundry snapshots, spots what just happened
   (a hit, a fire, a kill, a new round), and picks a line from js/barks.js in the right voice.

   CHATTER mode, on the NPC chatter card:
     ASK   the line waits on the control page.  SEND puts it on the TV, SWAP picks another, X drops it.
     AUTO  the line goes straight to the TV.
     OFF   nothing is picked.
   One line per Foundry update, at most one every cooldown (js/config.js autoChatter).
   A unit that is Invisible or Hidden never speaks, is never talked about, and is left out of the counts.

   control.js calls init(api) once, feed(snap) after the Foundry feed merges a snapshot, and draw() on every redraw.
   api = { state(), commit(), pushLine(who, text, ambient, as) }. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};
  var CFG = OMS.CONFIG.autoChatter, C = OMS.CONTENT;
  var api = null, prev = null, lastAt = 0, queue = [], nextQ = 1, recent = {}, heard = false;

  function norm(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9/' ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function chance(p) { return Math.random() < p; }
  function S() { return api.state(); }
  function mode() { return (S().chatter && S().chatter.mode) || CFG.defaultMode; }

  // ---------- Who is who ----------
  function veiled(c) {
    var st = c.statuses || [];
    return st.indexOf('invisible') !== -1 || st.indexOf('hidden') !== -1;
  }
  function isParty(c) { return OMS.foundry.isParty(c); }
  function unitFor(key) {
    var us = (S().combat && S().combat.units) || [];
    for (var i = 0; i < us.length; i++) if (us[i].fkey === key) return us[i];
    return null;
  }
  function label(c) { var u = unitFor(c.key); return (u && u.label) || norm(c.name); }
  function frameOf(c) {
    if (c.frame) return norm(c.frame);
    if (c.data && c.data.cls) return norm(c.data.cls);
    var u = unitFor(c.key), D = u && OMS.ROSTER.enemies[u.ref];
    return D ? D.cls : norm(c.actor || c.name);
  }
  function dead(c) { return !!c.defeated || !!(c.structure && c.structure.max > 0 && c.structure.value <= 0); }

  // The unit's AI: the GM's setting on the control page, else what Foundry found, else the roster's name.
  // The setting lives on the card (u.ai).  Older saves kept it by Foundry key in state.ai, still read.
  // A name the GM typed counts as HAS AI unless the mode is NO AI.
  function aiFor(c) {
    var u = unitFor(c.key), set = (u && u.ai) || (S().ai || {})[c.key] || {}, m = set.mode || 'auto', P = null;
    if (m === 'off') return null;
    if (u && u.side === 'party') OMS.ROSTER.party.forEach(function (x) { if (x.id === u.ref) P = x; });
    var rosterName = (P && P.ai) || '';
    if (m === 'auto' && !c.ai && !rosterName && !norm(set.name)) return null;
    var kind = /NHP/i.test(c.ai || '') ? 'NHP' : 'COMP/CON';
    return { name: norm(set.name) || rosterName || (label(c) + ' // ' + kind) };
  }

  function factionOf(c) {
    var path = norm(c.folder), u = unitFor(c.key), D = u && OMS.ROSTER.enemies[u.ref];
    if (/DEPLOYABLE|PROPS/.test(path)) return null;
    if (/D33Z/.test(norm(c.name + ' ' + c.actor))) return 'd33z';
    if (/KRAVEN|MERC/.test(path)) return 'merc';
    if (/HITCHHIK|HORROR/.test(path)) return 'horror';
    if (/PIRATE/.test(path)) return 'pirate';
    if (D && D.faction === 'kraven') return 'merc';
    if (D && D.faction === 'pirate') return 'pirate';
    return c.side === 'hostile' ? 'pirate' : 'merc';
  }

  var SPEAKER = { pirate: 'PIRATE', merc: 'KRAVEN', horror: 'HORROR', tac: 'TAC', ai: 'AI', d33z: 'D33ZNU75', remnant: 'REMNANT' };

  // The voice a unit speaks with, or null for a unit that stays quiet.
  function voiceOf(c) {
    if (!c || veiled(c)) return null;
    var ai = aiFor(c), me = label(c);
    if (isParty(c)) return ai ? { v: 'ai', as: ai.name, me: ai.name } : { v: 'tac', as: null, me: 'TACNET' };
    var f = factionOf(c);
    if (!f) return null;
    if (ai && f !== 'horror' && chance(CFG.aiShare)) return { v: 'ai', as: ai.name, me: ai.name };
    if (f === 'pirate') return { v: f, as: me + ' ☠', me: me };
    if (f === 'merc') return { v: f, as: 'HK // ' + me, me: me };
    if (f === 'horror') return { v: f, as: me, me: me };
    return { v: f, as: null, me: me };
  }

  // ---------- Lines ----------
  function bank(v, t) {
    var B = OMS.BARKS[v] || {};
    if (B[t] && B[t].length) return { key: v + '.' + t, list: B[t] };
    if (v === 'd33z') return bank('pirate', t);   // D33Z borrows pirate lines he has none of
    return null;
  }
  function lineFrom(b) {
    var used = recent[b.key] || [], tries = 0, i;
    do { i = Math.floor(Math.random() * b.list.length); } while (used.indexOf(i) !== -1 && ++tries < 12);
    used.push(i);
    while (used.length > Math.min(CFG.noRepeat, b.list.length - 1)) used.shift();
    recent[b.key] = used;
    return b.list[i];
  }
  function fill(text, vars) {
    return text.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null && vars[k] !== '' ? String(vars[k]) : (CFG.blank[k] || ''); });
  }

  // ---------- What happened ----------
  function index(snap) {
    var by = {}, active = '';
    snap.combatants.forEach(function (c) { by[c.key] = c; if (c.active) active = c.key; });
    return { scene: snap.scene || '', inCombat: !!snap.inCombat, round: snap.round || 0, by: by, active: active, list: snap.combatants };
  }

  var PRIO = { destroyed: 9, meltdown: 8, structure: 7, contact: 7, newContact: 6, stress: 6, bigHit: 5, lowHp: 5,
    burn: 4, heat: 4, hit: 3, cond: 3, round: 2, turn: 1 };

  function detect(p, n) {
    var ev = [];
    function add(t, key, extra) { var e = { t: t, key: key, prio: PRIO[t] }; for (var k in extra) e[k] = extra[k]; ev.push(e); }
    if (!p.inCombat && n.inCombat) add('contact', '');
    else if (p.inCombat && n.inCombat && n.round > p.round) add('round', '');
    if (n.inCombat && n.active && n.active !== p.active) add('turn', n.active);
    n.list.forEach(function (c) {
      var o = p.by[c.key];
      if (!o) { if (p.inCombat && n.inCombat && !isParty(c) && !veiled(c)) add('newContact', c.key); return; }
      if (veiled(c) || veiled(o)) return;
      if (dead(c)) { if (!dead(o)) add('destroyed', c.key); return; }
      var hp = c.hp || {}, ohp = o.hp || {}, st = c.structure || {}, ost = o.structure || {};
      if (st.value < ost.value) add('structure', c.key);
      else if (hp.value < ohp.value) {
        var lost = ohp.value - hp.value, low = hp.max * CFG.lowHpShare;
        if (hp.max > 0 && lost >= hp.max * CFG.bigHitShare) add('bigHit', c.key);
        else if (hp.value <= low && ohp.value > low) add('lowHp', c.key);
        else add('hit', c.key);
      }
      var ss = c.stress || {}, oss = o.stress || {};
      if (ss.max > 0 && ss.value <= 0 && oss.value > 0) add('meltdown', c.key);
      else if (ss.value < oss.value) add('stress', c.key);
      var ht = c.heat || {}, oht = o.heat || {}, dz = Math.ceil((ht.max || 0) / 2);
      if (ht.max > 0 && ht.value >= dz && oht.value < dz) add('heat', c.key);
      // Burn: the Burn number on the sheet goes up (Burn damage from a roll adds to it),
      // or the Burn status icon is switched on.  Either one is one burn line.
      // Since v0.11.2 the bridge puts the Burning icon on whenever the number goes above 0, so the icon
      // only counts when the number is 0 (otherwise one burn would speak twice).
      var burnUp = (Number(c.burn) || 0) > (Number(o.burn) || 0);
      var burnIcon = !(Number(c.burn) > 0) && (c.statuses || []).indexOf('burn') !== -1 && (o.statuses || []).indexOf('burn') === -1;
      if (burnUp || burnIcon) add('burn', c.key);
      (c.statuses || []).forEach(function (id) {
        if ((o.statuses || []).indexOf(id) !== -1 || id === 'burn') return;
        else if (CFG.conditions.indexOf(id) !== -1) add('cond', c.key, { cond: C.foundryConditions[id] || id.toUpperCase() });
      });
    });
    return ev;
  }

  function sideOf(c) { return isParty(c) ? 'party' : c.side === 'hostile' ? 'hostile' : 'other'; }
  function foes(a, b) { var x = sideOf(a), y = sideOf(b); return x !== y && (x === 'hostile' || y === 'hostile'); }
  function visible(n, fn) { return n.list.filter(function (c) { return !veiled(c) && !dead(c) && fn(c); }); }
  function wo() { return CFG.workOrderFrom + Math.floor(Math.random() * CFG.workOrderSpread); }

  // Turn one event into a line, or null when nobody fitting can say anything.
  function speak(e, n) {
    var subj = e.key ? n.by[e.key] : null, attacker = n.active && n.active !== e.key ? n.by[n.active] : null;
    var vars = { them: subj ? label(subj) : '', frame: subj ? frameOf(subj) : '', cond: e.cond || '', wo: wo() };
    var who = null, trig = e.t;

    if (e.t === 'contact') {
      var party = visible(n, isParty), hostile = visible(n, function (c) { return c.side === 'hostile'; });
      var fromHostile = hostile.length && party.length && chance(CFG.contactHostileShare);
      var speakers = (fromHostile ? hostile : party).filter(function (c) { return voiceOf(c); });
      var other = fromHostile ? party : hostile;
      if (!speakers.length || !other.length) return null;
      who = voiceOf(pick(speakers));
      vars.count = other.length;
      vars.one = frameOf(pick(other));
    } else if (e.t === 'newContact') {
      var watchers = visible(n, isParty);
      if (!watchers.length) return null;
      who = voiceOf(pick(watchers));
    } else if (e.t === 'round') {
      var anyone = visible(n, function (c) { return isParty(c) || c.side === 'hostile'; });
      if (!anyone.length) return null;
      who = voiceOf(pick(anyone));
    } else if (e.t === 'turn') {
      if (isParty(subj)) return null;   // the players speak on their own turns
      who = voiceOf(subj);
    } else if (e.t === 'destroyed') {
      if (chance(CFG.remnantChance)) { who = { v: 'remnant', as: null }; trig = 'kill'; }
      else if (attacker && foes(attacker, subj) && voiceOf(attacker) && chance(CFG.killChance)) { who = voiceOf(attacker); trig = 'kill'; }
      else {
        var friends = visible(n, function (c) { return c.key !== subj.key && sideOf(c) === sideOf(subj); });
        if (!friends.length) return null;
        who = voiceOf(pick(friends));
        trig = 'allyDown';
      }
    } else {
      // Something happened to subj.  Sometimes the attacker gloats instead, sometimes REMNANT files it.
      if (/^(bigHit|structure|meltdown)$/.test(e.t) && chance(CFG.remnantChance)) who = { v: 'remnant', as: null };
      else if (/^(hit|bigHit|structure)$/.test(e.t) && attacker && foes(attacker, subj) && chance(CFG.tauntChance)) {
        var a = voiceOf(attacker);
        if (a && bank(a.v, 'taunt')) { who = a; trig = 'taunt'; }
      }
      if (!who) who = voiceOf(subj);
    }
    if (!who) return null;
    var b = bank(who.v, trig);
    if (!b) return null;
    vars.me = who.me || '';
    var spec = { who: SPEAKER[who.v], as: who.as, v: who.v, trig: trig, vars: vars };
    spec.text = fill(lineFrom(b), vars);
    return spec;
  }

  // ---------- Sending ----------
  function send(spec) { lastAt = Date.now(); api.pushLine(spec.who, spec.text, false, spec.as); }

  function offer(events, n) {
    events.sort(function (x, y) { return y.prio - x.prio; });
    var now = Date.now(), m = mode();
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (CFG.chance[e.t] != null && !chance(CFG.chance[e.t])) continue;
      var wait = (m === 'auto' ? CFG.cooldownSeconds : CFG.askCooldownSeconds) * 1000;
      if (now - lastAt < wait && e.prio < CFG.bypassPrio) return;
      var spec = speak(e, n);
      if (!spec) continue;
      if (m === 'auto') { send(spec); return; }
      lastAt = now;
      spec.id = nextQ++;
      spec.at = now;
      queue.unshift(spec);
      while (queue.length > CFG.queueMax) queue.pop();
      drawQueue();
      return;
    }
  }

  // ---------- Control page ----------
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }

  function drawQueue() {
    if (typeof document === 'undefined') return;   // the smoke test runs without a page
    var box = $('acQueue');
    if (!box) return;
    box.textContent = '';
    queue.forEach(function (q) {
      var sp = C.speakers[q.who] || C.speakers.SYS;
      var li = el('li', 'ac-item ' + sp.cls);
      var t = el('div', 'ac-text');
      t.appendChild(el('b', null, q.as || sp.tag));
      t.appendChild(document.createTextNode(' ' + q.text));
      li.appendChild(t);
      li.appendChild(btn('SEND', 'sm primary', function () { queue = queue.filter(function (x) { return x !== q; }); send(q); drawQueue(); }));
      li.appendChild(btn('SWAP', 'sm', function () {
        var b = bank(q.v, q.trig);
        if (b) q.text = fill(lineFrom(b), q.vars);
        drawQueue();
      }));
      li.appendChild(btn('X', 'sm danger', function () { queue = queue.filter(function (x) { return x !== q; }); drawQueue(); }));
      box.appendChild(li);
    });
    if (!queue.length) box.appendChild(el('li', 'ac-empty hint', 'Lines wait here for you to send: from Foundry in ASK mode, and from PICK A LINE any time.'));
  }

  // ---------- PICK A LINE: the same lines by hand, no Foundry needed ----------
  // The GM picks who speaks, what happened, and (optionally) who it's about.  The line waits in the queue
  // with SEND, SWAP, and X like any other.  Names, AI names, and frames come from the cards on the board.
  var MC = C.manualChatter || { moments: [], voices: [] };
  function cards() { return ((S().combat && S().combat.units) || []).filter(function (u) { return !(u.side === 'enemy' && u.destroyed); }); }
  function cardBy(uid) { var us = (S().combat && S().combat.units) || []; for (var i = 0; i < us.length; i++) if (us[i].uid === uid) return us[i]; return null; }
  function cardAi(u) {
    var set = u.ai || (u.fkey && (S().ai || {})[u.fkey]) || {};
    if (set.mode === 'off') return '';
    var P = null;
    if (u.side === 'party') OMS.ROSTER.party.forEach(function (x) { if (x.id === u.ref) P = x; });
    return norm(set.name) || (P && P.ai) || (set.mode === 'on' ? u.label + ' // COMP/CON' : '');
  }
  function cardFrame(u) {
    if (u.side === 'party') { var f = OMS.combat.frameText(u).split(' // '); return f[f.length - 1] || u.label; }
    return OMS.combat.enemyData(u).cls || u.label;
  }
  function cardVoice(u) {
    if (u.side === 'party') return cardAi(u) ? 'ai' : 'tac';
    if (/D33Z/.test(norm(u.label))) return 'd33z';
    var f = OMS.combat.enemyData(u).faction;
    return f === 'kraven' ? 'merc' : f === 'horror' ? 'horror' : 'pirate';
  }
  // Who speaks, in what voice, with what name tag.
  function manualWho(whoId, voice) {
    if (whoId === '*tac') return { v: 'tac', as: null, me: 'TACNET' };
    if (whoId === '*remnant') return { v: 'remnant', as: null, me: '' };
    var u = cardBy(whoId);
    if (!u) return null;
    var v = voice || cardVoice(u), me = u.label;
    if (v === 'ai') { var ai = cardAi(u) || (u.label + ' // COMP/CON'); return { v: 'ai', as: ai, me: ai }; }
    if (v === 'pirate') return { v: v, as: me + ' ☠', me: me };
    if (v === 'merc') return { v: v, as: 'HK // ' + me, me: me };
    if (v === 'horror') return { v: v, as: me, me: me };
    if (v === 'tac') return { v: v, as: null, me: 'TACNET' };
    return { v: v, as: null, me: me };
  }
  function manualLine(whoId, trig, aboutId, voice) {
    var who = manualWho(whoId, voice);
    if (!who) return null;
    var b = bank(who.v, trig);
    if (!b) return { error: 'No ' + trig + ' lines for that voice.  Try another moment or voice.' };
    var me = cardBy(whoId), them = cardBy(aboutId), all = cards();
    var mySide = me ? me.side : 'party';
    var other = all.filter(function (u) { return u.side !== mySide; });
    var conds = them ? OMS.combat.conditions(them) : [];
    var vars = { them: them ? them.label : '', frame: them ? cardFrame(them) : '', cond: conds[conds.length - 1] || '',
      count: other.length || '', one: other.length ? cardFrame(pick(other)) : '', wo: wo(), me: who.me || '' };
    var spec = { who: SPEAKER[who.v], as: who.as, v: who.v, trig: trig, vars: vars };
    spec.text = fill(lineFrom(b), vars);
    return spec;
  }
  function opt(sel, value, text) { var o = el('option', null, text); o.value = value; sel.appendChild(o); }
  var pickSig = '';
  function drawPick() {
    var who = $('acWho'), about = $('acAbout');
    if (!who) return;
    var list = cards(), sig = JSON.stringify(list.map(function (u) { return [u.uid, u.label, u.side]; }));
    if (sig === pickSig) return;
    pickSig = sig;
    var w = who.value, a = about.value;
    who.textContent = ''; about.textContent = '';
    list.forEach(function (u) {
      var tag = u.side === 'party' ? (cardAi(u) ? u.label + ' (AI: ' + cardAi(u) + ')' : u.label + ' (TACNET)') : u.label;
      opt(who, u.uid, tag);
    });
    opt(who, '*tac', 'TACNET');
    opt(who, '*remnant', 'REMNANT');
    opt(about, '', 'ABOUT: NOBODY');
    list.forEach(function (u) { opt(about, u.uid, 'ABOUT: ' + u.label); });
    if (w && [].some.call(who.options, function (o) { return o.value === w; })) who.value = w;
    if (a && [].some.call(about.options, function (o) { return o.value === a; })) about.value = a;
  }
  function initPick() {
    var mo = $('acMoment'), vo = $('acVoice');
    if (!mo) return;
    MC.moments.forEach(function (d) { opt(mo, d[0], d[1]); });
    MC.voices.forEach(function (d) { opt(vo, d[0], d[1]); });
    $('acGet').addEventListener('click', function () {
      var spec = manualLine($('acWho').value, mo.value, $('acAbout').value, vo.value);
      if (!spec) return;
      if (spec.error) { $('acStatus').textContent = spec.error; return; }
      spec.id = nextQ++;
      spec.at = Date.now();
      spec.manual = true;
      queue.unshift(spec);
      while (queue.length > CFG.queueMax) queue.pop();
      drawQueue();
    });
    // A new speaker resets the voice to AUTO, so the speaker's own voice is the default.
    $('acWho').addEventListener('change', function () { vo.value = ''; });
  }

  OMS.autoChatter = {
    init: function (a) {
      api = a;
      document.querySelectorAll('[data-acmode]').forEach(function (b) {
        b.addEventListener('click', function () {
          S().chatter.mode = b.getAttribute('data-acmode');
          if (S().chatter.mode !== 'ask') queue = queue.filter(function (q) { return q.manual; });
          api.commit();
        });
      });
      setInterval(function () {
        var cut = Date.now() - CFG.queueExpireSeconds * 1000, n = queue.length;
        queue = queue.filter(function (q) { return q.manual || q.at > cut; });
        if (queue.length !== n) drawQueue();
      }, 1000);
      initPick();
      drawQueue();
    },

    feed: function (snap) {
      if (!api || !snap || !snap.combatants) return;
      heard = true;
      var n = index(snap), p = prev;
      prev = n;
      // The first snapshot, a scene change, or the feed switched off: take it as the new normal, say nothing.
      if (!p || p.scene !== n.scene || !S().foundry.on || mode() === 'off') return;
      var events = detect(p, n);
      if (events.length) offer(events, n);
    },

    draw: function () {
      if (!api) return;
      var m = mode();
      document.querySelectorAll('[data-acmode]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-acmode') === m); });
      var st = $('acStatus');
      drawPick();
      if (st) st.textContent = !heard ? 'No Foundry feed, so no automatic lines.  PICK A LINE below works without it.'
        : m === 'off' ? 'Off.  Foundry events make no lines.'
        : m === 'auto' ? 'Lines go straight to the TV, one every ' + CFG.cooldownSeconds + ' seconds at most.'
        : 'Lines wait below.  SEND puts one on the TV.';
      drawQueue();
    },

    // For the smoke test.
    _test: { manualLine: manualLine, detect: detect, index: index, speak: speak, fill: fill, bank: bank,
      use: function (a) { api = a; prev = null; lastAt = 0; queue = []; recent = {}; },
      feed: function (snap) { OMS.autoChatter.feed(snap); }, queue: function () { return queue; } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
