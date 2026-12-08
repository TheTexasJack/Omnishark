/* OMNISHARK local sync.
   The control window owns the state.  It saves it to localStorage and posts it on a BroadcastChannel.
   The TV window only listens and draws.  No server: both windows must be open from the same site. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};
  var CFG = OMS.CONFIG.sync;

  function defaultMap() {
    var M = (OMS.MISSION_MAPS || [])[0];
    return { mapId: M ? M.id : '', step: M ? (M.startStep || 0) : 0, flash: true, until: 0, returnTo: 'idle' };
  }

  function defaultState() {
    var S = OMS.CONFIG.session, C = OMS.CONTENT, counters = {}, clocks = {}, k;
    for (k in S.counters) counters[k] = S.counters[k].start;
    for (k in S.clocks) clocks[k] = 0;
    return {
      seq: 0,
      screen: 'idle',
      locationId: C.locations[0].id,
      briefs: JSON.parse(JSON.stringify(C.briefs)),   // typed on the control page; js/content.js holds the starting set
      briefId: C.briefs[0].id,
      locksDone: 0,
      round: S.startRound,
      counters: counters,
      clocks: clocks,
      chatter: { lines: [], nextId: 1, ambient: true, isolate: null, mode: OMS.CONFIG.autoChatter.defaultMode },
      ai: {},               // auto chatter: per Foundry unit key, { mode: auto|on|off, name }
      combat: OMS.combat.defaultCombat(),
      foundry: { on: true, write: true },   // take live numbers from the Foundry bridge when it is talking
      scan: { slug: (OMS.WORLDS && OMS.WORLDS[0] && OMS.WORLDS[0].fields.slug) || '', id: 0 },   // planetary scan: which world, and a counter that replays the scan
      mmap: defaultMap(),   // mission map: which map, the current step, and the SHOW ON ADVANCE flash
      hold: false,          // TV shows R.O.C.K. on black and draws nothing new until RELEASE
      takeover: { id: 0, type: 'alert', head: '', sub: '', tone: 'amber', backdrop: 'none', who: 'MERC', line: '',
        drift: false, cut: true, auto: 0, until: 0, returnTo: 'idle' }
    };
  }

  // Fill in anything a newer version added, so an older save (or a setup file) still works.
  function fill(saved) {
    var base = defaultState();
    for (var k in base) if (!(k in saved)) saved[k] = base[k];
    for (k in base.counters) if (!(k in saved.counters)) saved.counters[k] = base.counters[k];
    for (k in base.clocks) if (!(k in saved.clocks)) saved.clocks[k] = base.clocks[k];
    return saved;
  }

  function load() {
    try {
      var raw = root.localStorage.getItem(CFG.storageKey);
      if (!raw) return defaultState();
      return fill(JSON.parse(raw));
    } catch (e) { return defaultState(); }
  }

  function save(state) {
    try { root.localStorage.setItem(CFG.storageKey, JSON.stringify(state)); } catch (e) { /* private window: sync still works over the channel */ }
  }

  var channel = null;
  try { channel = new root.BroadcastChannel(CFG.channel); } catch (e) { channel = null; }

  OMS.sync = {
    defaultState: defaultState,
    load: load,
    fill: fill,

    // Control side: publish the whole state.
    publish: function (state) {
      state.seq = (state.seq || 0) + 1;
      save(state);
      if (channel) channel.postMessage({ type: 'state', state: state });
    },

    // Display side: call onState for every new state.  Asks the control window for the latest on start.
    // quiet: a preview copy of the TV that must not say hello (the control page counts hellos as the TV).
    listen: function (onState, quiet) {
      var last = -1;
      function take(s) { if (s && s.seq !== last) { last = s.seq; onState(s); } }
      if (channel) channel.addEventListener('message', function (ev) { if (ev.data && ev.data.type === 'state') take(ev.data.state); });
      root.addEventListener('storage', function (ev) {
        if (ev.key === CFG.storageKey && ev.newValue) { try { take(JSON.parse(ev.newValue)); } catch (e) { /* ignore */ } }
      });
      take(load());
      if (channel && !quiet) channel.postMessage({ type: 'hello', data: { version: OMS.VERSION } });
    },

    // Control side: answer a display that just opened.
    onHello: function (fn) { this.on('hello', fn); },

    // Small side messages that are not state, such as the TV reporting whether its sound is unlocked.
    send: function (type, data) { if (channel) channel.postMessage({ type: type, data: data }); },
    on: function (type, fn) {
      if (channel) channel.addEventListener('message', function (ev) { if (ev.data && ev.data.type === type) fn(ev.data.data); });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
