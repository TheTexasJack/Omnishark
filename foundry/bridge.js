/* OMNISHARK bridge, the Foundry side.  Loaded by Foundry as the "omnishark" module.
   Runs only in the GM's browser.  Posts a snapshot of the scene the GM is viewing on the
   "omnishark" BroadcastChannel, which the OMNISHARK control page hears when both are
   open from the same address (http://localhost:30000).  When WRITE TO FOUNDRY is on, the control page can
   change HP, heat, structure, stress, conditions, and ACTED on a linked unit, and the bridge makes that change here.

   What it sends: every mech and NPC token on the GM's current scene, with combat tracker
   details for the ones in the fight.  Actors in the Props folder are skipped.  Player-facing rule: a hidden token, or a combatant
   hidden in the tracker, is left out completely.  Its name and numbers never leave Foundry.

   The channel name must match OMS.CONFIG.sync.channel in js/config.js (the smoke test checks). */

const CHANNEL = 'omnishark';
const DEBOUNCE_MS = 120;
const TYPES = ['mech', 'npc'];

let channel = null;
let timer = null;
let heardControl = false;

function num(field) {
  if (!field || typeof field !== 'object') return null;
  return { value: Number(field.value) || 0, max: Number(field.max) || 0 };
}
function n(v) { return Number(v) || 0; }

function side(d) {
  // Lancer's combatant disposition: 2 = player-owned friendly, 1 = friendly, 0 = neutral, -1 = hostile.
  if (d >= 2) return 'party';
  if (d === 1) return 'friendly';
  if (d === 0) return 'neutral';
  return 'hostile';
}

function disposition(token, actor) {
  const d = token.disposition;
  if (d === CONST.TOKEN_DISPOSITIONS.FRIENDLY && actor.hasPlayerOwner) return 2;
  return d;
}

// The stat block of an NPC, for a card the OMNISHARK roster doesn't know.
function npcData(actor) {
  const s = actor.system || {};
  const feats = actor.items.filter((i) => i.type === 'npc_feature');
  return {
    cls: (s.class && s.class.name) || actor.name,
    template: (s.templates || []).map((t) => t.name).join(' ') || 'NPC',
    tier: n(s.tier) || 1,
    stats: { hp: n(s.hp && s.hp.max), armor: n(s.armor), structure: n(s.structure && s.structure.max), stress: n(s.stress && s.stress.max),
      evasion: n(s.evasion), edef: n(s.edef), speed: n(s.speed), sensors: n(s.sensor_range), save: n(s.save), heatcap: n(s.heat && s.heat.max) },
    skills: [n(s.hull), n(s.agi), n(s.sys), n(s.eng)],
    weapons: feats.filter((i) => i.system.type === 'Weapon').map((i) => i.name),
    systems: feats.filter((i) => i.system.type !== 'Weapon').map((i) => i.name)
  };
}

// Actors filed under a folder named Props (or any folder inside it) are scenery, never cards.
const PROPS = 'props';
function isProp(token) {
  const base = token.baseActor || token.actor;
  for (let f = base && base.folder; f; f = f.folder) {
    if (String(f.name || '').trim().toLowerCase() === PROPS) return true;
  }
  return false;
}

// The unit's AI, for OMNISHARK's AI chatter voice.  Any item with Lancer's AI tag counts
// (a COMP/CON-Class Assistant Unit, any -Class NHP, Technophile's NHP, an NPC's NHP Co-pilot).
// Sends the item's name, or '' for no AI.
function aiName(actor) {
  const it = actor.items.find((i) => {
    try { if (typeof i.isAI === 'function' && i.isAI()) return true; } catch (e) { /* older item types */ }
    return /\bNHP CO-?PILOT\b/i.test(i.name || '');
  });
  if (it) return it.name;
  // Technophile gives the pilot a custom NHP even when its system isn't on the mech sheet.
  let pilot = null;
  try { pilot = actor.system && actor.system.pilot && actor.system.pilot.value; } catch (e) { pilot = null; }
  if (pilot && pilot.items && pilot.items.some((i) => i.type === 'talent' && /TECHNOPHILE/i.test(i.name || ''))) return 'Technophile NHP';
  return '';
}

// The actor's folder path, top folder first, like "Pirates" or "Mercs".  Picks the chatter voice.
function folderPath(token) {
  const base = token.baseActor || token.actor, out = [];
  for (let f = base && base.folder; f; f = f.folder) out.unshift(String(f.name || ''));
  return out.join(' / ');
}

function unitInfo(token, combat, combatant) {
  const actor = token.actor;
  const sys = actor.system || {};
  const act = combatant && combatant.system && combatant.system.activations;
  const frame = actor.type === 'mech' ? actor.items.find((i) => i.type === 'frame') : null;
  return {
    key: token.actorLink ? 'a:' + actor.id : 't:' + token.id,
    name: token.name || actor.name,
    actor: actor.name,
    type: actor.type,
    side: side(combatant ? combatant.disposition : disposition(token, actor)),
    frame: frame ? frame.name : '',
    hp: num(sys.hp),
    overshield: num(sys.overshield),   // Lancer's overshield, shown as TEMP HP
    heat: num(sys.heat),
    structure: num(sys.structure),
    stress: num(sys.stress),
    repairs: num(sys.repairs),         // Lancer mech repair cap (absent on NPCs)
    burn: n(sys.burn),   // Lancer's Burn counter on the sheet
    inTracker: !!combatant,
    act: act ? { value: n(act.value), max: n(act.max) } : null,
    active: !!(combatant && combat.combatant && combat.combatant.id === combatant.id),
    // Destroyed: defeated in the tracker, Down and Out (Lancer's defeated marker), or out of structure.
    defeated: !!(combatant && combatant.isDefeated) || (actor.statuses && actor.statuses.has('downandout')) ||
      (n(sys.structure && sys.structure.max) > 0 && n(sys.structure && sys.structure.value) <= 0),
    statuses: Array.from(actor.statuses || []),
    ai: aiName(actor),
    folder: folderPath(token),
    data: actor.type === 'npc' ? npcData(actor) : null
  };
}

function snapshot() {
  const scene = canvas && canvas.scene;
  const combat = game.combat;
  const snap = { v: 3, module: game.modules.get('omnishark')?.version || '', at: Date.now(),
    scene: scene ? scene.id : '', inCombat: false, round: 0, combatants: [] };
  if (!scene) return snap;
  const byToken = {};
  if (combat && (!combat.scene || combat.scene.id === scene.id)) {
    snap.inCombat = !!combat.started;
    snap.round = combat.round || 0;
    for (const c of combat.combatants) if (c.tokenId) byToken[c.tokenId] = c;
  }
  for (const token of scene.tokens) {
    const actor = token.actor;
    if (!actor || token.hidden || TYPES.indexOf(actor.type) === -1) continue;
    if (isProp(token)) continue;
    const c = byToken[token.id];
    if (c && c.hidden) continue;
    snap.combatants.push(unitInfo(token, combat, c));
  }
  return snap;
}

// ---------- Burning ----------
// Lancer's default status icons have no Burn icon, so the module adds one: "Burning", with Foundry's fire icon.
// It follows the Burn number on the sheet: Burn above 0 puts the icon on the token, Burn at 0 takes it off.
// Set the number on the sheet and the icon takes care of itself.
const BURN_STATUS = { id: 'burn', name: 'Burning', img: 'icons/svg/fire.svg' };
function addBurning() {
  if (!Array.isArray(CONFIG.statusEffects)) return;
  if (!CONFIG.statusEffects.some((s) => s.id === BURN_STATUS.id)) CONFIG.statusEffects.push(Object.assign({}, BURN_STATUS));
}
Hooks.on('lancer.statusInitComplete', addBurning);
Hooks.on('lancer.statusesReady', addBurning);
Hooks.once('ready', addBurning);

const burnBusy = new Set();
function syncBurn() {
  const scene = canvas && canvas.scene;
  const gm = game.users.activeGM;
  if (!scene || (gm ? !gm.isSelf : !game.user.isGM)) return;   // one GM client does this
  for (const token of scene.tokens) {
    const actor = token.actor;
    if (!actor || TYPES.indexOf(actor.type) === -1 || !actor.statuses) continue;
    const on = n(actor.system && actor.system.burn) > 0;
    const id = actor.uuid;
    if (on === actor.statuses.has(BURN_STATUS.id) || burnBusy.has(id)) continue;
    burnBusy.add(id);
    actor.toggleStatusEffect(BURN_STATUS.id, { active: on })
      .catch((e) => console.warn('OMNISHARK bridge: Burning icon', e))
      .finally(() => burnBusy.delete(id));
  }
}

function send() {
  timer = null;
  try { syncBurn(); } catch (e) { console.warn('OMNISHARK bridge: Burning icon', e); }
  if (!channel) return;
  try { channel.postMessage({ type: 'foundry', data: snapshot() }); }
  catch (e) { console.warn('OMNISHARK bridge: could not send', e); }
}

function queue() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(send, DEBOUNCE_MS);
}

// ---------- Write-back from the control page ----------
// Only a token the bridge would send (on the GM's scene, visible, not a prop) can be changed,
// only these numbers (kept between 0 and their max), these statuses, and the combatant's activations.
const STATS = ['hp', 'heat', 'structure', 'stress', 'overshield', 'repairs'];
const STATUSES = ['lockon', 'shredded', 'jammed', 'impaired', 'slow', 'immobilized', 'stunned', 'prone', 'invisible',
  'hidden', 'exposed', 'engaged', 'dangerzone', 'shutdown', 'burn', 'downandout', 'bolster', 'flying', 'cover_hard', 'cover_soft',
  'resistance_burn', 'resistance_energy', 'resistance_explosive', 'resistance_heat', 'resistance_kinetic', 'npc_tier_1', 'npc_tier_2', 'npc_tier_3'];

function findToken(key) {
  const scene = canvas && canvas.scene;
  if (!scene || typeof key !== 'string') return null;
  for (const token of scene.tokens) {
    const actor = token.actor;
    if (!actor || token.hidden || TYPES.indexOf(actor.type) === -1 || isProp(token)) continue;
    if ((token.actorLink ? 'a:' + actor.id : 't:' + token.id) === key) return token;
  }
  return null;
}

async function onWrite(d) {
  const token = findToken(d.key);
  if (!token) return;
  const actor = token.actor;
  const combat = game.combat;
  const c = combat && combat.combatants.find((x) => x.tokenId === token.id);
  if (c && c.hidden) return;
  try {
    if (STATS.indexOf(d.stat) !== -1) {
      const f = actor.system[d.stat];
      if (!f || typeof f !== 'object') return;
      const v = Math.max(0, Math.min(n(f.max), Math.round(n(d.value))));
      await actor.update({ ['system.' + d.stat + '.value']: v });
    }
    if (STATUSES.indexOf(d.status) !== -1) await actor.toggleStatusEffect(d.status, { active: !!d.active });
    // BURN from the control page sets the Burn number (at least 1 to turn it on, 0 to clear).  The icon follows.
    if (typeof d.burnOn === 'boolean') {
      const cur = n(actor.system.burn);
      await actor.update({ 'system.burn': d.burnOn ? Math.max(cur, 1) : 0 });
    }
    if (typeof d.acted === 'boolean' && c) {
      const max = n(c.system && c.system.activations && c.system.activations.max) || 1;
      await c.update({ 'system.activations.value': d.acted ? 0 : max });
    }
  } catch (e) {
    console.warn('OMNISHARK bridge: write failed', d, e);
    ui.notifications.warn('OMNISHARK: could not change ' + (token.name || 'a token') + ' in Foundry.  See the console (F12).');
  }
  queue();
}

function onMessage(ev) {
  const m = ev.data || {};
  if (m.type === 'foundry?') {
    if (!heardControl) { heardControl = true; ui.notifications.info('OMNISHARK: the control page is connected.'); }
    queue();
  } else if (m.type === 'foundry-write') {
    onWrite(m.data || {});
  } else if (m.type === 'foundry-linked') {
    const d = m.data || {};
    ui.notifications.info('OMNISHARK: ' + n(d.cards) + ' cards now follow this scene.');
  }
}

Hooks.once('ready', () => {
  if (!game.user.isGM) return;
  channel = new BroadcastChannel(CHANNEL);
  channel.addEventListener('message', onMessage);
  for (const hook of ['createCombat', 'updateCombat', 'deleteCombat', 'combatStart', 'combatRound', 'combatTurn',
    'createCombatant', 'updateCombatant', 'deleteCombatant', 'createToken', 'updateToken', 'deleteToken', 'updateActor',
    'createActiveEffect', 'updateActiveEffect', 'deleteActiveEffect', 'canvasReady']) {
    Hooks.on(hook, queue);
  }
  ui.notifications.info('OMNISHARK bridge is on.  Open the control page in this browser: ' +
    location.origin + '/modules/omnishark/control.html');
  console.log('OMNISHARK bridge: ready, sending on "' + CHANNEL + '"');
  queue();
});
