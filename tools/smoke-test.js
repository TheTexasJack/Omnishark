#!/usr/bin/env node
/* OMNISHARK smoke test.  No dependencies.  Usage: node tools/smoke-test.js
   Checks that config and content load, that they agree with each other, that every page is
   stamped with the current version, that every local file a page links to exists, and that
   player-facing text follows the prose rules. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let failures = 0;
let passes = 0;

function check(ok, msg) {
  if (ok) passes++;
  else { failures++; console.error('FAIL  ' + msg); }
}

// ---------- Load the shared scripts the way a browser would ----------
const ctx = {};
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['js/config.js', 'js/content.js', 'js/worlds.js', 'js/roster.js', 'js/combat.js']) {
  try { vm.runInContext(read(f), ctx, { filename: f }); check(true, f); }
  catch (e) { check(false, `${f} failed to load: ${e.message}`); }
}
const OMS = ctx.OMS || {};
const CFG = OMS.CONFIG || {};
const C = OMS.CONTENT || {};
const S = CFG.session || {};

// ---------- Config ----------
check(/^\d+\.\d+\.\d+$/.test(OMS.VERSION || ''), 'OMS.VERSION is x.y.z');
check(CFG.stage && CFG.stage.width > 0 && CFG.stage.height > 0, 'stage size set');
check(CFG.sync && CFG.sync.channel && CFG.sync.storageKey, 'sync channel and storage key set');

// ---------- Content agrees with config ----------
const screenIds = (C.screens || []).map((s) => s.id);
for (const id of ['idle', 'brief', 'combat', 'takeover']) check(screenIds.includes(id), `screen "${id}" listed in content`);
check((C.locks || []).length === S.locksTotal, 'one lock in content per locksTotal in config');
check((C.coupler || []).length === S.locksTotal + 1, 'one coupler readout per lock count (0 to locksTotal)');
check((C.locations || []).length > 0, 'at least one location');
check(new Set((C.locations || []).map((l) => l.id)).size === (C.locations || []).length, 'location ids are unique');
for (const k of Object.keys(S.counters || {})) {
  const c = S.counters[k];
  check(c.min <= c.start && c.start <= c.max, `counter ${k}: min <= start <= max`);
}
for (const k of Object.keys(S.clocks || {})) check(S.clocks[k].segments > 0, `clock ${k} has segments`);
check((C.rock && C.rock.lines || []).length > 0, 'the logo has status lines');

// ---------- Briefs ----------
check((C.briefs || []).length > 0, 'at least one brief');
for (const B of C.briefs || []) {
  for (const f of ['id', 'title', 'tag', 'location', 'objective', 'details', 'success', 'failure']) check(typeof B[f] === 'string' && B[f].length > 0, `brief ${B.id}: has ${f}`);
}
check(new Set((C.briefs || []).map((b) => b.id)).size === (C.briefs || []).length, 'brief ids are unique');

// ---------- Combat ----------
const RO = OMS.ROSTER || {};
for (const p of RO.party || []) check(p.hp > 0 && p.heatcap > 0 && p.structure > 0 && p.stress > 0, `party ${p.id} has max values`);
for (const [k, e] of Object.entries(RO.enemies || {})) {
  for (const s of ['hp', 'armor', 'structure', 'stress', 'evasion', 'edef', 'speed', 'sensors', 'save', 'heatcap']) check(typeof e.stats[s] === 'number', `enemy ${k} has ${s}`);
  check(Array.isArray(e.skills) && e.skills.length === 4, `enemy ${k} has four mech skills`);
  check(['pirate', 'merc', 'hostile'].includes(e.faction), `enemy ${k} has a known faction`);
}

// The shipped roster is empty on purpose (hand entry and Foundry fill the board).
// The behaviour tests below run on this test roster instead.  combat.js holds the same object, so fill it in place.
{
  const st = (hp, armor, evasion, edef, speed, sensors, save, heatcap) => ({ hp, armor, structure: 1, stress: 1, evasion, edef, speed, sensors, save, heatcap });
  RO.party = [
    { id: 'hammer', foundry: ['KIDD', 'HAMMER'], callsign: 'HAMMER', frame: 'KIDD // KIDD', hp: 7, heatcap: 5, structure: 4, stress: 4 },
    { id: 'mako', foundry: ['BRUISER', 'MAKO'], ai: 'TESSA', callsign: 'MAKO', frame: 'BRUISER // GOBLIN', hp: 7, heatcap: 4, structure: 4, stress: 4 },
    { id: 'reef', foundry: ['REEF'], callsign: 'REEF', frame: 'REEF // EVEREST', hp: 10, heatcap: 6, structure: 4, stress: 4 }
  ];
  RO.enemies = { blank: RO.enemies.blank,
    assault: { cls: 'ASSAULT', template: 'PIRATE', tier: 2, size: 1, faction: 'pirate', stats: st(18, 1, 10, 9, 4, 8, 12, 8), skills: [2, 2, 2, 2], weapons: ['Heavy Assault Rifle'], systems: ['Deadly'] },
    mirage: { cls: 'MIRAGE', template: 'PIRATE', tier: 2, size: 0.5, faction: 'pirate', stats: st(12, 0, 12, 15, 6, 15, 14, 6), skills: [-2, 2, 3, 2], weapons: [], systems: ['Dataveil'] },
    seeder1: { cls: 'SEEDER', foundry: ['SEEDER T1', 'SEEDER TYPE 1'], template: 'PIRATE', tier: 2, size: 1, faction: 'pirate', stats: st(14, 2, 8, 10, 4, 15, 15, 10), skills: [1, 0, 3, 0], weapons: ['Grav Grenade Launcher'], systems: ['Lay Mines'] },
    seeder2: { cls: 'SEEDER', foundry: ['SEEDER T2', 'SEEDER TYPE 2'], template: 'PIRATE', tier: 2, size: 1, faction: 'pirate', stats: st(14, 2, 8, 10, 4, 15, 15, 10), skills: [1, 0, 3, 0], weapons: ['Grav Grenade Launcher'], systems: ['Tripwires'] },
    scourer: { cls: 'SCOURER', template: 'MERC', tier: 2, size: 1, faction: 'merc', stats: st(13, 2, 9, 8, 4, 10, 12, 8), skills: [2, 1, 0, 2], weapons: ['Thermal Lance'], systems: ['Melt'] }
  };
  RO.encounters = [
    { id: 'fight1', name: 'TEST FIGHT ONE', clocks: ['locks', 'mines'], enemies: [
      { ref: 'seeder1', label: 'P1', destroyed: true }, { ref: 'seeder2', label: 'P2', cond: ['INVISIBLE'] },
      { ref: 'mirage', label: 'P3' }, { ref: 'assault', label: 'P4' }] },
    { id: 'fight2', name: 'TEST FIGHT TWO', clocks: ['locks', 'clock1'], enemies: [{ ref: 'scourer', label: 'P1' }, { ref: 'assault', label: 'P2' }] }
  ];
}
for (const enc of RO.encounters || []) {
  for (const e of enc.enemies) check(!!RO.enemies[e.ref], `encounter ${enc.id}: enemy ${e.ref} exists`);
  for (const c of enc.clocks) check((C.clocks || []).some((d) => d.id === c), `encounter ${enc.id}: clock ${c} exists`);
}
for (const d of C.clocks || []) {
  if (d.kind === 'clock') check(S.clocks && S.clocks[d.id] && S.clocks[d.id].segments > 0, `clock ${d.id} has segments in config`);
  if (d.kind === 'counter') check(S.counters && S.counters[d.counter], `counter ${d.counter} exists in config`);
}
check((C.combat && C.combat.levels || []).length === 3, 'three reveal levels');
const fmapNames = Object.values(C.foundryConditions || {});
for (const g of C.conditionGroups || []) for (const c of g.items) check((C.conditions || []).includes(c), `condition group ${g.label}: ${c} is a condition`);
check((C.conditionGroups || []).reduce((n, g) => n + g.items.length, 0) === (C.conditions || []).length, 'every condition is in one group');
for (const c of C.conditions || []) check(fmapNames.includes(c), `condition ${c} has a Foundry status id`);
{
  const bridgeSrc = read('foundry/bridge.js');
  for (const id of Object.keys(C.foundryConditions || {}).concat(Object.keys(C.foundryTiers || {}))) check(bridgeSrc.includes(`'${id}'`), `bridge may write status ${id}`);
}
for (const f of C.enemyFields || []) check(f.lvl >= 0 && f.lvl < 3, `enemy field ${f.k} has a valid level`);
try {
  const cb = OMS.combat.defaultCombat();
  for (const enc of RO.encounters || []) {
    OMS.combat.loadEncounter(cb, enc.id);
    check(cb.units.filter((u) => u.side === 'enemy').length === enc.enemies.length, `encounter ${enc.id} loads its enemies`);
    const u = cb.units.find((x) => x.side === 'enemy' && !x.destroyed);
    for (const f of C.enemyFields) OMS.combat.value(u, f);
    const before = u.reveal;
    OMS.combat.lockOn(u);
    check(u.reveal === before && u.cond.includes('LOCK ON'), `LOCK ON adds only the condition in ${enc.id}`);
    OMS.combat.panopticon(u, 3);
    check(u.reveal >= 1 && u.snap.round === 3, `PANOPTICON reveals and stamps in ${enc.id}`);
    OMS.combat.clearLock(u);
    check(!u.cond.includes('LOCK ON') && u.reveal >= 1, `CONSUME LOCK ON keeps the reveal in ${enc.id}`);
  }
} catch (e) { check(false, `combat helpers failed: ${e.message}`); }
try {
  // STAT BLOCK: hand-typed enemy stats sit on top of the stat block, and clear back to it.
  const cb = OMS.combat.defaultCombat();
  OMS.combat.addEnemy(cb, 'blank', 'P1');
  const u = cb.units[cb.units.length - 1];
  const K = OMS.combat;
  check(K.enemyData(u).cls === '<BLANK>', 'stat block: a new blank enemy starts as <BLANK>');
  K.setStat(u, 'cls', 'BERSERKER'); K.setStat(u, 'template', 'VETERAN'); K.setStat(u, 'evasion', 12);
  K.setStat(u, 'skills', [3, 1, 0, -1]); K.setStat(u, 'weapons', ['Axe', 'Shotgun']);
  const D = K.enemyData(u);
  check(D.cls === 'BERSERKER' && D.template === 'VETERAN' && D.stats.evasion === 12 && D.stats.edef === RO.enemies.blank.stats.edef, 'stat block: typed values win, the rest comes from the roster');
  check(K.value(u, { k: 'skills' }).text === '+3 +1 0 -1' && K.value(u, { k: 'weapons' }).text === 'Axe  //  Shotgun', 'stat block: skills and weapons show on the TV');
  check(K.isStatSet(u, 'evasion') && K.isStatSet(u, 'cls') && !K.isStatSet(u, 'speed'), 'stat block: knows which values are typed');
  K.setStat(u, 'evasion', null);
  check(K.enemyData(u).stats.evasion === RO.enemies.blank.stats.evasion && !K.isStatSet(u, 'evasion'), 'stat block: a cleared value goes back to the roster');
  for (const part of ['cls', 'template', 'skills', 'weapons']) K.setStat(u, part, null);
  check(!('sb' in u), 'stat block: clearing everything leaves no edits behind');
  check(CFG.combat.statMax > 0 && CFG.combat.skillMin < 0 && CFG.combat.skillMax > 0, 'stat block limits set in config');
} catch (e) { check(false, `stat block failed: ${e.message}`); }

// ---------- Takeovers ----------
const tkTypes = (C.takeoverTypes || []).map((t) => t.id);
for (const id of ['alert', 'transmission', 'intrusion', 'stamp', 'blackout']) check(tkTypes.includes(id), `takeover type ${id} listed`);
for (const p of C.takeoverPresets || []) {
  check(tkTypes.includes(p.type), `preset "${p.label}" has a real type`);
  if (p.tone) check((C.takeoverTones || []).some((t) => t.id === p.tone), `preset "${p.label}" tone exists`);
  if (p.backdrop) check((C.takeoverBackdrops || []).some((b) => b.id === p.backdrop), `preset "${p.label}" backdrop exists`);
  if (p.who) check(!!(C.speakers || {})[p.who], `preset "${p.label}" speaker exists`);
}
for (const b of C.takeoverBackdrops || []) if (b.src) check(fs.existsSync(path.join(ROOT, b.src)), `backdrop ${b.id} file exists`);
check(Array.isArray(C.holdGags) && typeof C.wipeWord === 'string' && C.wipeWord.length > 0, 'HOLD gag list and wipe word set (OMNISHARK: no gags, plain logo)');
const WP = CFG.wipe || {};
const wipeMs = WP.fadeInMs + WP.enterMs + WP.pauseMs + WP.dashMs + WP.bonkMs + WP.blankMs + WP.fadeOutMs;
check(wipeMs <= 2000, `the logo wipe stays under 2 seconds, even with a bonk (${wipeMs} ms)`);
check(CFG.fade && CFG.fade.screenMs * 2 <= 2000, 'screen fade stays under 2 seconds');

// ---------- Planetary scan ----------
const WORLDS = OMS.WORLDS || [];
check(screenIds.includes('scan'), 'screen "scan" listed in content');
check(WORLDS.length > 0, `worlds loaded (${WORLDS.length})`);
check(new Set(WORLDS.map((w) => w.fields.slug)).size === WORLDS.length, 'world slugs are unique');
for (const w of WORLDS) check(w.name && w.fields.slug && w.deep && w.deep.cls, `world ${w.name} has a name, slug, and scan class`);
check(!/\u2014/.test(read('js/worlds.js')), 'no em dashes in js/worlds.js');
const SC = CFG.scan || {};
check(SC.textMinPx > 0 && SC.textMaxPx >= SC.textMinPx, 'scan text sizes are sane');
for (const k of ['strip', 'data', 'text']) check((C.scan && C.scan[k] || []).length > 0, `scan ${k} fields listed`);

// ---------- Mission map (campaign packs) ----------
try {
  check(screenIds.includes('map'), 'screen "map" listed in content');
  const MM = CFG.missionMap || {};
  check(MM.flashSeconds > 0 && MM.routeDrawMs > 0 && MM.bandPx > 0, 'mission map timings and sizes set');
  for (const k of ['here', 'next', 'now', 'progress', 'secret', 'secretPlace', 'done']) check(typeof (C.missionMap || {})[k] === 'string', `mission map word ${k} set`);
  for (const M of OMS.MISSION_MAPS || []) {
    check(M.id && M.title && M.art && M.art.w > 0 && M.art.h > 0, `map ${M.id}: has id, title, and art size`);
    for (const f of [M.art.lines, M.art.hull]) check(fs.existsSync(path.join(ROOT, f)), `map ${M.id}: art ${f} exists`);
    const zids = M.zones.map((z) => z.id);
    check(new Set(zids).size === zids.length, `map ${M.id}: zone ids are unique`);
    for (const z of M.zones) {
      check(z.code && z.name, `map ${M.id}: zone ${z.id} has a code and name`);
      check(z.x >= 0 && z.y >= 0 && z.x + z.w <= M.art.w && z.y + z.h <= M.art.h, `map ${M.id}: zone ${z.id} sits on the art`);
    }
    check(M.steps.length > 0 && M.startStep >= 0 && M.startStep < M.steps.length, `map ${M.id}: has steps and a valid start`);
    check(new Set(M.steps.map((x) => x.id)).size === M.steps.length, `map ${M.id}: step ids are unique`);
    for (const st of M.steps) {
      check(zids.includes(st.zone), `map ${M.id}: step ${st.id} names a real zone`);
      check(st.label && st.place, `map ${M.id}: step ${st.id} has a label and place`);
    }
  }
} catch (e) { check(false, `mission map failed to load: ${e.message}`); }

// ---------- Chatter ----------
const speakers = C.speakers || {};
for (const k of Object.keys(speakers)) {
  if (speakers[k].icon) check(fs.existsSync(path.join(ROOT, speakers[k].icon)), `speaker ${k} icon exists`);
}
for (const sc of C.chatterScreens || []) check(screenIds.includes(sc), `chatter screen "${sc}" is a real screen`);
const allLines = [].concat(...(C.banks || []).map((b) => b.lines), C.ambient || []);
check(new Set((C.banks || []).map((b) => b.id)).size === (C.banks || []).length, 'bark bank ids are unique');
for (const ln of allLines) check(Array.isArray(ln) && speakers[ln[0]] && typeof ln[1] === 'string' && ln[1].length > 0, `chatter line has a known speaker: ${JSON.stringify(ln).slice(0, 60)}`);
const CH = CFG.chatter || {};
check(CH.maxLines > 0 && CH.typeCharsPerSecond > 0, 'chatter limits set');
check(CH.ambientMinSeconds > 0 && CH.ambientMaxSeconds >= CH.ambientMinSeconds, 'ship-log trickle gap is sane');

// ---------- Auto chatter (js/barks.js, js/chatter-auto.js) ----------
try {
  vm.runInContext(read('js/barks.js'), ctx, { filename: 'js/barks.js' });
  const B = OMS.BARKS || {};
  const TRIG = ['contact', 'newContact', 'hit', 'taunt', 'bigHit', 'lowHp', 'structure', 'heat', 'stress', 'meltdown', 'burn', 'cond', 'kill', 'allyDown', 'turn', 'round'];
  const FILL = ['me', 'them', 'frame', 'count', 'one', 'cond', 'wo'];
  for (const v of ['pirate', 'merc', 'horror', 'tac', 'ai', 'glitch']) check(!!B[v], `barks: voice ${v} exists`);
  let nLines = 0;
  for (const [v, banks] of Object.entries(B)) for (const [t, list] of Object.entries(banks)) {
    check(TRIG.includes(t), `barks: ${v}.${t} is a known trigger`);
    for (const ln of list) {
      nLines++;
      check(typeof ln === 'string' && ln.length > 0, `barks: ${v}.${t} line is text`);
      for (const m of ln.match(/\{(\w+)\}/g) || []) check(FILL.includes(m.slice(1, -1)), `barks: ${v}.${t} fill-in ${m} is known`);
      check(!/[^.]\. [^ ]/.test(ln), `barks: two spaces after a period: ${ln.slice(0, 50)}`);
    }
  }
  check(nLines > 300, `barks: plenty of lines (${nLines})`);
  check(!/—/.test(read('js/barks.js')), 'no em dashes in js/barks.js');
  for (const k of ['PIRATE', 'MERC', 'HORROR', 'TAC', 'AI', 'GLITCH']) check(!!(C.speakers || {})[k], `auto chatter speaker ${k} exists`);
  const AC = CFG.autoChatter || {};
  check(['ask', 'auto', 'off'].includes(AC.defaultMode), 'auto chatter default mode is ask, auto, or off');
  check(AC.cooldownSeconds >= 1 && AC.queueMax > 0, 'auto chatter cooldown and queue set');
  for (const id of AC.conditions || []) check(!!(C.foundryConditions || {})[id], `auto chatter condition ${id} has a chip name`);

  vm.runInContext(read('js/foundry-feed.js'), ctx, { filename: 'js/foundry-feed.js' });
  vm.runInContext(read('js/chatter-auto.js'), ctx, { filename: 'js/chatter-auto.js' });
  const T = OMS.autoChatter._test;
  const st = { foundry: { on: true }, chatter: { mode: 'auto' }, ai: {}, combat: { units: [
    { uid: 'g', side: 'party', ref: 'mako', label: 'MAKO', fkey: 'a:bru' },
    { uid: 'p', side: 'enemy', ref: 'assault', label: 'P1', fkey: 't:sc' }] } };
  const sent = [];
  T.use({ state: () => st, commit: () => {}, pushLine: (who, text, amb, as) => sent.push({ who, text, as }) });
  const hp = (v, m) => ({ value: v, max: m });
  const unitC = (o) => Object.assign({ type: 'npc', hp: hp(13, 13), heat: hp(0, 8), structure: hp(1, 1), stress: hp(1, 1), statuses: [], active: false, defeated: false, inTracker: true, ai: '', folder: '' }, o);
  const mako = () => unitC({ key: 'a:bru', name: 'Bruiser', actor: 'Bruiser', type: 'mech', side: 'party', frame: 'Goblin', hp: hp(7, 7), structure: hp(4, 4), stress: hp(4, 4), ai: 'COMP/CON-Class Assistant Unit' });
  const sc = () => unitC({ key: 't:sc', name: 'P1', actor: 'Scourer', side: 'hostile', folder: 'Pirates' });
  const seeder = () => unitC({ key: 't:sd', name: 'Seeder T2', actor: 'Seeder', side: 'hostile', folder: 'Pirates', statuses: ['invisible'] });
  const snapOf = (cs, o) => Object.assign({ v: 3, scene: 's1', inCombat: true, round: 1, combatants: cs }, o || {});
  const ix = (cs, o) => T.index(snapOf(cs, o));
  // A hit on the Scourer, with nobody active: the Scourer itself complains as a pirate.
  let a = [mako(), sc(), seeder()], b = [mako(), sc(), seeder()];
  b[1].hp = hp(9, 13);
  let ev = T.detect(ix(a), ix(b));
  check(ev.length === 1 && ev[0].t === 'bigHit', 'auto chatter: 4 of 13 HP is a big hit');
  let sp = T.speak(ev[0], ix(b));
  check(sp && (sp.who === 'PIRATE' && sp.as === 'P1' || sp.who === 'GLITCH'), 'auto chatter: a pirate speaks under its board name');
  // Burn on Mako: Mako's COMP/CON (TESSA, from the roster) speaks.
  b = [mako(), sc(), seeder()]; b[0].statuses = ['burn'];
  ev = T.detect(ix(a), ix(b));
  check(ev.length === 1, 'auto chatter: the Burn icon makes one event');
  b = [mako(), sc(), seeder()]; b[0].burn = 2;
  ev = T.detect(ix(a), ix(b));
  check(ev.length === 1 && ev[0].t === 'burn', 'auto chatter: the Burn number going up is a burn event');
  sp = T.speak(ev[0], ix(b));
  check(ev[0].t === 'burn' && sp.who === 'AI' && sp.as === 'TESSA', 'auto chatter: Mako\'s AI speaks as TESSA');
  st.ai['a:bru'] = { mode: 'off' };
  sp = T.speak(ev[0], ix(b));
  check(sp.who === 'TAC', 'auto chatter: NO AI falls back to TACNET');
  st.ai = {};
  // The invisible Seeder never speaks, is never spoken about, and is left out of counts.
  b = [mako(), sc(), seeder()]; b[2].hp = hp(1, 14); b[2].statuses = ['invisible', 'burn'];
  check(T.detect(ix(a), ix(b)).length === 0, 'auto chatter: an invisible unit makes no events');
  b = [mako(), sc(), seeder()]; b[1].statuses = ['cover_hard', 'resistance_heat', 'jammed'];
  ev = T.detect(ix(a), ix(b));
  check(ev.length === 1 && ev[0].cond === 'JAMMED', 'auto chatter: JAMMED gets a line, cover and resists stay quiet');
  let ok = true;
  for (let i = 0; i < 40; i++) {
    const s2 = T.speak({ t: 'contact', key: '', prio: 7 }, ix([mako(), sc(), seeder()]));
    if (s2 && s2.vars.count !== 1) ok = false;
    if (s2 && /SEEDER/.test(s2.text)) ok = false;
  }
  check(ok, 'auto chatter: first contact counts only visible units');
  // Destroyed with Mako active: a kill line, or a pirate friend, or <GLITCH>.
  b = [mako(), sc(), seeder()]; b[1].defeated = true; b[0].active = true; a[0].active = true;
  ev = T.detect(ix(a), ix(b));
  check(ev.some((e) => e.t === 'destroyed'), 'auto chatter: a defeated unit is destroyed');
  // feed(): AUTO sends one line, the cooldown holds the next.
  T.use({ state: () => st, commit: () => {}, pushLine: (who, text, amb, as) => sent.push({ who, text, as }) });
  sent.length = 0;
  T.feed(snapOf([mako(), sc()]));
  const s3 = [mako(), sc()]; s3[0].hp = hp(1, 7);
  T.feed(snapOf(s3));
  const s4 = [mako(), sc()]; s4[0].hp = hp(1, 7); s4[1].hp = hp(1, 13);
  T.feed(snapOf(s4));
  check(sent.length === 1, `auto chatter: AUTO sends one line, then waits out the cooldown (${sent.length})`);
  check(sent.every((x) => !/\{\w+\}/.test(x.text)), 'auto chatter: every fill-in is filled');
  st.chatter.mode = 'off'; sent.length = 0;
  T.use({ state: () => st, commit: () => {}, pushLine: (who, text) => sent.push(text) });
  T.feed(snapOf([mako(), sc()])); T.feed(snapOf(s4));
  check(sent.length === 0 && T.queue().length === 0, 'auto chatter: OFF says nothing');
  st.chatter.mode = 'ask';
  T.use({ state: () => st, commit: () => {}, pushLine: (who, text) => sent.push(text) });
  T.feed(snapOf([mako(), sc()])); T.feed(snapOf(s4, { round: 1 }));
  check(sent.length === 0 && T.queue().length === 1, 'auto chatter: ASK queues the line instead of sending it');
  T.feed(snapOf(s4, { scene: 's2' }));
  check(T.queue().length === 1, 'auto chatter: a scene change makes no lines');
} catch (e) { check(false, `auto chatter failed: ${e.stack}`); }

// ---------- Sync defaults ----------
ctx.localStorage = { getItem: () => null, setItem: () => {} };
ctx.addEventListener = () => {};
try {
  vm.runInContext(read('js/sync.js'), ctx, { filename: 'js/sync.js' });
  const st = ctx.OMS.sync.defaultState();
  check(st.screen === 'idle', 'session starts on the Idle screen');
  check(C.locations.some((l) => l.id === st.locationId), 'default location exists');
  for (const k of Object.keys(S.counters)) check(st.counters[k] === S.counters[k].start, `default counter ${k}`);
  check(Array.isArray(st.briefs) && st.briefs.length === C.briefs.length && st.briefs.some((b) => b.id === st.briefId), 'briefs start in the session state, with the default brief picked');
  st.briefs[0].title = 'CHANGED';
  check(C.briefs[0].title !== 'CHANGED', 'editing a brief in the session leaves the starting set alone');
  const old = JSON.parse(JSON.stringify(ctx.OMS.sync.defaultState()));
  delete old.briefs; delete old.counters.mines; old.round = 4;
  const back = ctx.OMS.sync.fill(old);
  check(back.round === 4 && Array.isArray(back.briefs) && typeof back.counters.mines === 'number', 'a setup file from an older version is filled in, and keeps what it has');
} catch (e) { check(false, `js/sync.js failed: ${e.message}`); }

// ---------- Foundry bridge ----------
try {
  const mf = JSON.parse(read('module.json'));
  check(mf.id === 'omnishark', 'module.json id is omnishark (the folder in Data/modules must have this name)');
  check(mf.version === OMS.VERSION, `module.json stamped v${OMS.VERSION} (run node tools/stamp.js)`);
  for (const f of mf.esmodules || []) check(fs.existsSync(path.join(ROOT, f)), `module script ${f} exists`);
  const bridge = read('foundry/bridge.js');
  check(bridge.includes(`const CHANNEL = '${CFG.sync.channel}'`), 'bridge talks on the same channel as the pages');
  check(/token\.hidden/.test(bridge) && /c && c\.hidden\) continue/.test(bridge), 'bridge leaves out hidden tokens and hidden combatants');
  check(!/—/.test(bridge), 'no em dashes in foundry/bridge.js');
} catch (e) { check(false, `module.json or bridge failed: ${e.message}`); }
try {
  vm.runInContext(read('js/foundry-feed.js'), ctx, { filename: 'js/foundry-feed.js' });
  const st = { round: 1, foundry: { on: true }, combat: OMS.combat.defaultCombat() };
  OMS.combat.loadEncounter(st.combat, 'fight1');
  const hp = (v, m) => ({ value: v, max: m });
  const snap = { v: 1, inCombat: true, round: 3, combatants: [
    { key: 'a:bru', name: 'Bruiser', actor: 'Bruiser', type: 'mech', side: 'friendly', hp: hp(5, 9), heat: hp(2, 6), structure: hp(4, 4), stress: hp(4, 4), act: { value: 0, max: 1 }, active: false, defeated: false, statuses: ['lockon', 'slow', 'npc_tier_2'] },
    { key: 't:p2', name: 'Seeder T2', actor: 'Seeder T2', type: 'npc', side: 'hostile', hp: hp(9, 14), heat: hp(0, 10), structure: hp(1, 1), stress: hp(1, 1), act: { value: 1, max: 1 }, active: true, defeated: false, statuses: ['invisible'] },
    { key: 't:p4', name: 'Assault', actor: 'Assault', type: 'npc', side: 'hostile', hp: hp(18, 18), heat: hp(0, 8), structure: hp(1, 1), stress: hp(1, 1), act: { value: 1, max: 1 }, active: false, defeated: false, statuses: [] }
  ] };
  check(OMS.foundry.apply(st, snap) === true, 'feed: a snapshot changes the board');
  const U = (id) => st.combat.units.find((u) => u.uid === id || u.label === id);
  const mako = U('mako');
  check(mako.fkey === 'a:bru' && mako.hp === 5 && OMS.combat.maxes(mako).hp === 9, 'feed: MAKO links to Bruiser and takes HP and max');
  check(mako.acted === true && mako.fcond.join() === 'LOCK ON,SLOWED', 'feed: ACTED and conditions come over, unknown statuses dropped');
  check(U('P2').fkey === 't:p2' && U('P2').active && !U('P2').hidden, 'feed: Seeder T2 links to P2 and is the active turn');
  check(U('P4').fkey === 't:p4', 'feed: Assault links by class');
  check(!('fkey' in U('hammer')), 'feed: a card with no match stays on AUTO');
  check(st.round === 3, 'feed: round follows Foundry');
  check(OMS.foundry.apply(st, snap) === false, 'feed: the same snapshot again changes nothing');
  snap.combatants = snap.combatants.filter((c) => c.key !== 't:p4');
  OMS.foundry.apply(st, snap);
  check(U('P4').hidden === true, 'feed: a linked enemy that vanishes from the tracker leaves the TV');
  U('P2').fkey = '';
  snap.combatants[1].hp = hp(1, 14);
  OMS.foundry.apply(st, snap);
  check(U('P2').hp !== 1, 'feed: a card set to NONE is never touched');
  st.foundry.on = false;
  snap.combatants[0].hp = hp(1, 9);
  check(OMS.foundry.apply(st, snap) === false && mako.hp === 5, 'feed: OFF means hand-driven');
  // CONNECT TO FOUNDRY rebuilds the board from the scene.
  const blk = { cls: 'Berserker', template: 'Pirate', tier: 2, stats: { hp: 20, armor: 1, structure: 1, stress: 1, evasion: 8, edef: 8, speed: 5, sensors: 5, save: 10, heatcap: 6 }, skills: [2, 1, 0, 0], weapons: ['Axe'], systems: [] };
  const scene = { v: 2, inCombat: false, round: 0, combatants: [
    { key: 'a:bru', name: 'Bruiser', actor: 'Bruiser', type: 'mech', side: 'party', frame: 'Goblin', hp: hp(7, 9), heat: hp(0, 6), structure: hp(4, 4), stress: hp(4, 4), inTracker: false, statuses: [] },
    { key: 'a:xr', name: 'Nomad', actor: 'Nomad', type: 'mech', side: 'party', frame: 'Nelson', hp: hp(8, 8), heat: hp(0, 6), structure: hp(4, 4), stress: hp(4, 4), inTracker: false, statuses: [] },
    { key: 't:s2', name: 'Seeder T2', actor: 'Seeder T2', type: 'npc', side: 'hostile', hp: hp(14, 14), heat: hp(0, 10), structure: hp(1, 1), stress: hp(1, 1), inTracker: false, statuses: [], data: blk },
    { key: 't:bz', name: 'Berserker', actor: 'Berserker', type: 'npc', side: 'hostile', hp: hp(20, 20), heat: hp(0, 6), structure: hp(1, 1), stress: hp(1, 1), inTracker: false, statuses: [], data: blk }
  ] };
  const st2 = { round: 4, foundry: { on: false }, combat: OMS.combat.defaultCombat() };
  check(OMS.foundry.connect(st2, scene) === 4 && st2.combat.units.every((u) => u.fkey), 'connect: one linked card per mech and NPC on the scene');
  const [c1, c2, c3, c4] = st2.combat.units;
  check(c1.ref === 'mako' && c1.label === 'MAKO' && c1.frame === 'BRUISER // GOBLIN', 'connect: Bruiser becomes MAKO with its frame');
  check(c2.ref === '' && c2.label === 'NOMAD' && OMS.combat.maxes(c2).hp === 8, 'connect: an unknown party mech still gets a card');
  check(c3.ref === 'seeder2' && !c3.data, 'connect: Seeder T2 uses the roster stat block');
  check(c4.ref === '' && OMS.combat.enemyData(c4).cls === 'BERSERKER' && OMS.combat.enemyData(c4).faction === 'pirate', 'connect: an unknown NPC uses the stat block Foundry sent');
  for (const f of C.enemyFields) OMS.combat.value(c4, f);
  check(st2.round === 1, 'connect: no combat started means round 1');
} catch (e) { check(false, `js/foundry-feed.js failed: ${e.message}`); }

// ---------- Pages: version stamp and local links ----------
const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
check(pages.includes('display.html') && pages.includes('control.html'), 'display.html and control.html exist');
for (const page of pages) {
  const html = read(page);
  const meta = html.match(/<meta name="omnishark-version" content="([^"]*)"/);
  check(meta && meta[1] === OMS.VERSION, `${page} stamped v${OMS.VERSION} (run node tools/stamp.js)`);
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+?)(?:\?v=([^"]*))?"/g)];
  for (const [, ref, v] of refs) {
    check(fs.existsSync(path.join(ROOT, ref)), `${page} links to ${ref}, which exists`);
    if (/^(js|css)\//.test(ref)) check(v === OMS.VERSION, `${page}: ${ref} has ?v=${OMS.VERSION}`);
  }
}

// ---------- Prose rules on player-facing text ----------
const prose = read('js/content.js');
check(!/—/.test(prose), 'no em dashes in js/content.js');

// ---------- Report ----------
if (failures) {
  console.error(`smoke-test: ${failures} failed, ${passes} passed`);
  process.exit(1);
}
console.log(`smoke-test: all ${passes} checks passed (v${OMS.VERSION})`);
