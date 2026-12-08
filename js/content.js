/* OMNISHARK content for REMNANT, session of 5 December 2026.
   Player-facing words only.  GM notes stay in docs/remnant/sessions/2026-12-05/.
   Numbers (clock sizes, counts) live in js/config.js. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};

  OMS.CONTENT = {
    title: 'OMNISHARK',
    campaign: 'REMNANT',
    ship: 'PCV-EN PROXIMA // PCV-L DEIMOS',

    // The TV screens, in control-page order.
    screens: [
      { id: 'idle', label: 'IDLE' },
      { id: 'brief', label: 'MISSION BRIEF' },
      { id: 'combat', label: 'COMBAT HUD' },
      { id: 'scan', label: 'PLANETARY SCAN', button: false },   // reached through the planet dropdown on the Screen card
      { id: 'map', label: 'MISSION MAP', button: false },   // its own card on the control page (map data in campaigns/<name>/mission-map.js)
      { id: 'takeover', label: 'TAKEOVER', button: false }   // reached through FIRE on the Takeover card
    ],

    // EP-7, Linked Casket Separation.  One lamp per lock: amber until done, white when done.
    locksTitle: 'EP-7 // LINKED CASKET SEPARATION',
    locks: [
      { id: 'lock1', stage: 'STAGE 1', name: 'ISOLATION INTERLOCK', where: 'DEIMOS // SAFE-01', done: 'ISOLATION ARMED' },
      { id: 'lock2', stage: 'STAGE 2', name: 'STAGED DISCONNECT', where: 'PROXIMA // SC-1', done: 'COUPLER RELEASED' },
      { id: 'lock3', stage: 'STAGE 3', name: 'INDEPENDENT CYCLE', where: 'SC-1 // LANCE BAY', done: 'CYCLE COMPLETE' }
    ],
    lockPending: 'PENDING',

    // Where the party is.  The GM picks one on the control page.
    locations: [
      { id: 'safe01', label: 'DEIMOS // DOCKING SPINE // FRAME 112' },
      { id: 'b08', label: 'PROXIMA // P-02 // GATE B-08' },
      { id: 'e17', label: 'PROXIMA // P-04 // CORRIDOR E-17' },
      { id: 'sc1', label: 'PROXIMA // P-04 // SAFETY ENCLOSURE' }
    ],

    // Coupler readout follows how many locks are done (index = locks done).
    coupler: ['LINKED // AUTO', 'LINKED // MANUAL', 'RELEASED', 'SEPARATED'],

    // The ship status strip on the Idle screen.
    strip: {
      location: 'LOCATION',
      coupler: 'COUPLER',
      rem: { label: 'REM SIGNAL', value: 'INTERMITTENT' },
      rhant: { label: 'RHANT SIGNAL', value: 'INTERMITTENT' },
      workOrders: 'WORK ORDERS'
    },

    rock: {
      name: 'R.O.C.K.',
      status: 'STATUS: ROCK',
      lines: ['HOVERING', 'BEING A ROCK', 'NOT TAKING ORDERS', 'SCANNING NOTHING IN PARTICULAR']
    },

    // ---------- NPC chatter column ----------
    chatterTitle: 'SHIPNET // OPEN CHANNELS',
    chatterIsolated: 'CHANNEL ISOLATED // ',
    leet: { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7' },   // the L33T box on the control page
    chatterScreens: ['idle', 'combat'],   // screens that show the column

    // Who can speak in the column.  icon is a 64 px pixel head, or none.  static: shows as broken static.
    // PICK A LINE on the NPC chatter card: auto chatter lines by hand, no Foundry needed.
    manualChatter: {
      moments: [['hit', 'GOT HIT'], ['bigHit', 'BIG HIT'], ['lowHp', 'LOW HP'], ['structure', 'LOST STRUCTURE'],
        ['heat', 'RUNNING HOT'], ['stress', 'LOST STRESS'], ['meltdown', 'MELTDOWN'], ['burn', 'ON FIRE'], ['cond', 'NEW CONDITION'],
        ['taunt', 'GLOATS AT TARGET'], ['kill', 'KILLED TARGET'], ['allyDown', 'FRIEND DOWN'],
        ['contact', 'FIGHT STARTS'], ['newContact', 'NEW CONTACT'], ['turn', 'TAKES A TURN'], ['round', 'NEW ROUND']],
      voices: [['', 'VOICE: AUTO'], ['pirate', 'PIRATE'], ['merc', 'KRAVEN'], ['horror', 'HITCHHIKER'], ['d33z', 'D33ZNU75'],
        ['ai', 'AI (COMP/CON or NHP)'], ['tac', 'TACNET'], ['remnant', 'REMNANT']]
    },

    speakers: {
      REM: { tag: 'REM', icon: null, cls: 'rem' },
      RHANT: { tag: 'RHANT', icon: null, cls: 'rhant' },
      REMNANT: { tag: 'REMNANT', icon: null, cls: 'remnant' },
      STATIC: { tag: 'REMNANT', icon: null, cls: 'remnant', static: true },
      SYS: { tag: 'SYS', icon: null, cls: 'sys' },
      // Pirates always sign with a skull.  Type field tags yourself, like "P1: Hey!"
      MACHISMO: { tag: 'MACHISMO PRIMA \u2620', icon: null, mark: '\u2620', cls: 'pirate' },
      D33ZNU75: { tag: 'D33ZNu75 \u2620', icon: null, mark: '\u2620', cls: 'pirate' },
      PIRATE: { tag: 'PIRATE \u2620', icon: null, mark: '\u2620', cls: 'pirate' },
      KRAVEN: { tag: 'HELL\'S KRAVEN', icon: null, mark: 'HK', cls: 'kraven' },
      // Auto chatter voices (js/barks.js).  A line can carry its own name tag, like P2 or SON GOKU.
      HORROR: { tag: 'UNKNOWN SIGNAL', icon: null, mark: '?', cls: 'horror' },
      TAC: { tag: 'TACNET', icon: null, mark: '+', cls: 'tac' },
      AI: { tag: 'COMP/CON', icon: null, mark: '\u25C8', cls: 'ai' }
    },

    // Bark banks from docs/remnant/sessions/2026-12-05/05-barks.md, keyed by trigger.
    // REM and RHANT lines were taken off the buttons on 2026-12-01.  They stay in the barks doc.
    // STATIC lines show the note only on the GM page.  The TV shows static.
    banks: [
      { id: 'safe01-fight', label: 'SAFE-01 fight', lines: [
        ['REMNANT', 'WORK ORDER 2288 // REPAIR: SPINE LAMP HOUSING, FRAME 112 // PRIORITY: ROUTINE // THANK YOU'],
        ['STATIC', 'A low hum that rises in pitch as the T-handle moves.']
      ] },
      { id: 'isolation-armed', label: 'ISOLATION ARMED', lines: [
        ['STATIC', 'One short, sharp burst.  Then nothing.']
      ] },
      { id: 'e17', label: 'E-17 corridor', lines: [
        ['REMNANT', 'WORK ORDER 2290 // REPAIR: ENCLOSURE DOOR, E-17 // DAMAGE: 300 MM CUT, FULL DEPTH // THANK YOU'],
        ['STATIC', 'The corridor lights pulse in time with it.'],
        ['REMNANT', 'WORK ORDER 2290 // CANCELLED // NOT REQUIRED']
      ] },
      { id: 'e17-fail', label: 'E-17 door cut', lines: [
        ['REMNANT', 'WORK ORDER // REPAIR: SC-1 HOUSING // PRIORITY: URGENT']
      ] },
      { id: 'sc1-door', label: 'SC-1 door', lines: [
        ['STATIC', 'Long and soft, as the Kraven gun lowers.']
      ] }
    ],

    // ---------- HOLD and the R.O.C.K. wipe ----------
    wipeWord: 'LOADING...',
    holdStaged: 'STAGED',      // on the control page preview while the TV is held
    holdGags: ['hop', 'spin', 'scoot', 'tilt', 'ping'],   // small idle bits on a long hold, picked at random

    // ---------- Takeovers ----------
    // Each type has its own look.  Hard cut skips the wipe (urgent alerts).  Auto is the default auto-return.
    takeoverTypes: [
      { id: 'alert', label: 'ALERT', cut: true, fields: ['head', 'sub', 'tone', 'backdrop'] },
      { id: 'transmission', label: 'INCOMING TRANSMISSION', cut: false, fields: ['who', 'head', 'line'] },
      { id: 'intrusion', label: 'REMNANT INTRUSION', cut: true, overlay: true, fields: ['line'] },
      { id: 'stamp', label: 'REVEAL STAMP', cut: true, overlay: true, fields: ['head', 'sub', 'tone'] },
      { id: 'blackout', label: 'BLACKOUT', cut: true, fields: ['head', 'drift'] }
    ],
    takeoverTones: [
      { id: 'amber', label: 'AMBER' },
      { id: 'red', label: 'RED' },
      { id: 'white', label: 'WHITE' },
      { id: 'green', label: 'GREEN' }
    ],
    takeoverBackdrops: [
      { id: 'none', label: 'NONE', src: null },
      { id: 'pdx-warning', label: 'PDX WARNING', src: 'assets/pdx/pdx-warning.jpg' },
      { id: 'pdx-flat', label: 'PDX FLATLINE', src: 'assets/pdx/pdx-flatline.jpg' }
    ],
    transmissionKicker: 'INCOMING TRANSMISSION',
    intrusionKicker: 'REMNANT // PRIORITY OVERRIDE',

    // Presets fill the fields.  The GM can still edit them before FIRE.
    takeoverPresets: [
      { type: 'alert', label: 'ISOLATION ARMED (lamp)', head: 'ISOLATION ARMED', sub: 'SPINE LAMP // STEADY WHITE // FRAME 112', tone: 'white', backdrop: 'none' },
      { type: 'alert', label: 'SIGNAL INSTABILITY (PDX)', head: 'WARNING // SIGNAL INSTABILITY', sub: 'COUPLING TELEMETRY OUTSIDE MONITORING LIMITS', tone: 'amber', backdrop: 'pdx-warning' },
      { type: 'alert', label: 'EMERGENCY DUMP', head: 'EMERGENCY DUMP', sub: 'ENDS THE LINK // ENDS REM, RHANT, AND REMNANT', tone: 'red', backdrop: 'none' },
      { type: 'alert', label: 'MINE DETONATION', head: 'PROXIMITY DETONATION', sub: 'DOCKING SPINE // SAFE-01', tone: 'red', backdrop: 'none' },
      { type: 'transmission', label: 'Kraven at the door', who: 'KRAVEN', head: 'OPEN CHANNEL', line: 'Lancers.  Good timing.  You want that console?  Then help us clear the pirates off it.' },
      { type: 'transmission', label: 'Kraven at the door (door cut)', who: 'KRAVEN', head: 'OPEN CHANNEL', line: 'Your pirate friends made a mess of the console on the way in.  Hope you brought a toolbox.' },
      { type: 'transmission', label: 'Kraven trust breaks', who: 'KRAVEN', head: 'OPEN CHANNEL', line: '' },
      { type: 'intrusion', label: 'WORK ORDER 2291 (SC-1 locker)', line: 'WORK ORDER 2291 // REPAIR: KEY LOCKER SEAL, SC-1 ROOM // ASSIGNED TO <CALLSIGN> // THANK YOU FOR OPENING IT' },
      { type: 'intrusion', label: 'WORK ORDER 2288 (spine lamp)', line: 'WORK ORDER 2288 // REPAIR: SPINE LAMP HOUSING, FRAME 112 // PRIORITY: ROUTINE // THANK YOU' },
      { type: 'intrusion', label: 'WORK ORDER 2290 (E-17 door)', line: 'WORK ORDER 2290 // REPAIR: ENCLOSURE DOOR, E-17 // DAMAGE: 300 MM CUT, FULL DEPTH // THANK YOU' },
      { type: 'stamp', label: 'EP-7 LOCK 1 SECURED', head: 'EP-7 LOCK 1 // SECURED', sub: 'ISOLATION ARMED', tone: 'white' },
      { type: 'stamp', label: 'EP-7 LOCK 2 SECURED', head: 'EP-7 LOCK 2 // SECURED', sub: 'COUPLER RELEASED', tone: 'white' },
      { type: 'stamp', label: 'NEW CONTACT', head: 'NEW CONTACT', sub: '', tone: 'red' },
      { type: 'blackout', label: 'Cut to black', head: '', drift: false },
      { type: 'blackout', label: 'SIGNAL LOST', head: 'SIGNAL LOST', drift: true }
    ],

    // Empty bark buttons held for later.  How many: config chatter.spareSlots.
    spareLabel: 'For future use',
    spareLine: '[for future use]',

    // Quiet ship-log trickle.  Plain status noise, nothing the players need to act on.
    ambient: [
      ['SYS', 'DECK 4 // PRESSURE NOMINAL'],
      ['SYS', 'FRAME 088 // HULL TEMP STEADY'],
      ['SYS', 'CREW BEACON SWEEP // 0 RESPONDING'],
      ['SYS', 'LIFE SUPPORT // RECYCLER CYCLE COMPLETE'],
      ['SYS', 'REACTOR LOOP B // WITHIN LIMITS'],
      ['SYS', 'DOCKING SPINE // LIGHTING 61%'],
      ['SYS', 'GRAV PLATING P-03 // DRIFT CORRECTED'],
      ['SYS', 'SENSOR MAST // RECALIBRATING'],
      ['SYS', 'PRINTER BAY // IDLE'],
      ['SYS', 'COMMS ARRAY // CARRIER ONLY'],
      ['REMNANT', 'WORK ORDER 2279 // REPAIR: VENT GRILLE, P-02 // OVERDUE'],
      ['REMNANT', 'WORK ORDER 2283 // REPLACE: CORRIDOR LUMEN, B-08 // OVERDUE'],
      ['REMNANT', 'WORK ORDER 2286 // SEAL: CONDUIT, FRAME 090 // ASSIGNED']
    ],

    // ---------- Mission briefs ----------
    // From docs/remnant/sessions/2026-12-05/.  Player-facing only.  Same six fields as the session docs.
    // ---------- Planetary scan ----------
    // The worlds themselves come from OMNISLATE (js/worlds.js, made by tools/import-worlds.py).

    // ---------- Mission map (the map itself is pack data: campaigns/<name>/mission-map.js) ----------
    missionMap: {
      tag: 'MISSION MAP',
      here: 'YOU ARE HERE',
      next: 'NEXT',
      now: 'NOW',
      progress: 'PROGRESS',
      secret: '???',
      secretPlace: 'UNKNOWN',
      done: 'DONE'
    },

    scan: {
      tag: 'PLANETARY SCAN',
      button: 'PLANETARY SCAN',
      kicker: 'WORLD ',
      scanning: 'SCANNING...',
      complete: 'SCAN COMPLETE',
      globe: 'SENSOR RECONSTRUCTION',
      habitability: 'HABITABILITY',
      hazards: 'HAZARD FLAGS',
      noHazards: 'NO HAZARDS FLAGGED',
      noReturn: 'NO RETURN',
      // Quick strip across the top of the right side
      strip: [['atmosphere', 'ATMOSPHERE'], ['life', 'LIFE'], ['settlementSummary', 'SETTLEMENT']],
      // Planetary data cells
      data: [['primary', 'PRIMARY'], ['orbit', 'ORBIT'], ['year', 'LOCAL YEAR'],
        ['radius', 'MEAN RADIUS'], ['gravity', 'GRAVITY'], ['temp', 'SURFACE TEMP']],
      // Text panels: description runs full width, the rest sit two to a row
      text: [['description', 'DESCRIPTION'], ['natural', 'NATURAL FEATURE'], ['anthro', 'ANTHROPOCENTRIC FEATURE'],
        ['settlements', 'SETTLEMENTS'], ['observed', 'OBSERVED FROM SPACE'], ['planetside', 'PLANETSIDE FEATURE'],
        ['life', 'LIFE']]
    },

    briefKicker: 'MISSION BRIEF',
    briefLabels: { objective: 'OBJECTIVE', details: 'KNOWN DETAILS', success: 'SUCCESS', failure: 'FAILURE' },
    briefs: [
      { id: 'safe01', title: 'ISOLATION INTERLOCK', tag: 'EP-7 // STAGE 1',
        location: 'PCV-L Deimos, docking spine, frame 112.  The red-banded interlock cabinet on the port side.',
        objective: 'Arm the isolation interlock by hand, following EP-7 Stage 1, and hold the spine until it is done.',
        details: 'The interlock is air-gapped.  It can\'t be thrown from any console, and the ship\'s network can\'t stop it either.  Three steps: break the seal (1.1), turn COUPLER MODE from AUTO to MANUAL (1.2), pull and lock the T-handle (1.3).  The spine lamp reads ISOLATION ARMED when it\'s done.',
        success: 'The legionspace coupler is out of automatic.  Stage 2 at SC-1 becomes possible.',
        failure: 'The coupler stays in AUTO.  Stage 2 can\'t start until someone comes back to frame 112 and finishes the job.' },
      { id: 'e17', title: 'GATE E-17', tag: 'EP-7 // STAGE 2 APPROACH',
        location: 'PCV-EN Proxima, P-04, service corridor E-17.  The last stretch before the Safety Enclosure and console SC-1.',
        objective: 'Break through to the enclosure door before the pirates cut it open.',
        details: 'A pirate salvage crew holds the corridor.  Their cutter is already working on the enclosure door.  EP-7 is clear about SC-1: if the console is damaged, it needs replacement hardware.  The corridor is choked with debris on both sides, with one clear lane down the middle.',
        success: 'The door holds and SC-1 is untouched.  The way to Stage 2 is open.',
        failure: 'The pirates breach the enclosure and strip parts from SC-1.  Stage 2 gets harder.' },
      { id: 'sc1', title: 'SAFETY ENCLOSURE', tag: 'EP-7 // STAGE 2',
        location: 'PCV-EN Proxima, P-04, the Safety Enclosure.  Hardwired safety console SC-1.',
        objective: 'Run EP-7 Stage 2 at SC-1: both command keys, STAGED DISCONNECT, and hold until the coupler load falls below 10%.',
        details: 'Hell\'s Kraven hold the enclosure and are fighting pirates for it.  The Kraven have offered a deal: help clear the pirates and you get the console.  EP-7 says do not select EMERGENCY DUMP, and do not let SC-1 be damaged.',
        success: 'COUPLER RELEASED.  Lock 2 of 3.  Stage 3 can start.',
        failure: 'The coupler stays linked.  Stage 2 has to be tried again, with the enclosure in someone else\'s hands.' }
    ],

    // ---------- Combat HUD ----------
    combat: {
      round: 'ROUND',
      lancers: 'LANCERS',
      deployable: 'DEPLOYABLE',
      temp: 'TEMP',
      hostiles: 'HOSTILES',
      acted: 'ACTED',
      ready: 'READY',
      active: 'ACTIVE',
      destroyed: 'DESTROYED',
      asOf: 'AS OF R',
      live: 'LIVE',
      intel: 'INTEL',
      weapons: 'WEAPONS',
      systems: 'SYSTEMS',
      mitosis: 'MITOSIS',
      noEncounter: 'NO CONTACTS',
      foundryTitle: 'TACTICAL // LIVE FEED',   // header after CONNECT TO FOUNDRY
      // Reveal levels, from the Lancer core book: class and template are always public (GM chapter),
      // Spotter rank 2 Lock On gives the stat line, a full Scan gives weapons and systems.
      levels: ['CONTACT', 'LOCKED', 'SCANNED']
    },

    // Enemy card fields.  lvl: the reveal level that shows it.  dyn: changes in play, so it can be LIVE or a snapshot.
    enemyFields: [
      { k: 'hp', label: 'HP', lvl: 1, dyn: true },
      { k: 'structure', label: 'STRUCT', lvl: 2, dyn: true },
      { k: 'heat', label: 'HEAT', lvl: 2, dyn: true },
      { k: 'armor', label: 'ARMOR', lvl: 1 },
      { k: 'speed', label: 'SPEED', lvl: 1 },
      { k: 'evasion', label: 'EVA', lvl: 1 },
      { k: 'edef', label: 'E-DEF', lvl: 1 },
      { k: 'skills', label: 'H/A/S/E', lvl: 1 },
      { k: 'stress', label: 'STRESS', lvl: 2 },
      { k: 'sensors', label: 'SENSOR', lvl: 2 },
      { k: 'save', label: 'SAVE', lvl: 2 },
      { k: 'heatcap', label: 'HEATCAP', lvl: 2 },
      { k: 'weapons', label: 'WEAPONS', lvl: 2 },
      { k: 'systems', label: 'SYSTEMS', lvl: 2 }
    ],

    // Lancer status ids from the Foundry bridge, and the chip each one shows on the HUD.  Ids not listed here are not shown.
    foundryConditions: {
      lockon: 'LOCK ON', shredded: 'SHREDDED', jammed: 'JAMMED', impaired: 'IMPAIRED', slow: 'SLOWED',
      immobilized: 'IMMOBILIZED', stunned: 'STUNNED', prone: 'PRONE', invisible: 'INVISIBLE', hidden: 'HIDDEN',
      exposed: 'EXPOSED', engaged: 'ENGAGED', dangerzone: 'DANGER ZONE', shutdown: 'SHUT DOWN', burn: 'BURN',
      downandout: 'DOWN AND OUT', bolster: 'BOLSTER', flying: 'FLYING', cover_hard: 'HARD COVER', cover_soft: 'SOFT COVER',
      resistance_burn: 'RES BURN', resistance_energy: 'RES ENERGY', resistance_explosive: 'RES EXPLOSIVE',
      resistance_heat: 'RES HEAT', resistance_kinetic: 'RES KINETIC'
    },

    // Foundry's NPC tier markers.  They set the tier in the enemy's type line (PIRATE // T2) instead of a chip.
    foundryTiers: { npc_tier_1: 1, npc_tier_2: 2, npc_tier_3: 3 },

    conditions: ['LOCK ON', 'SHREDDED', 'JAMMED', 'IMPAIRED', 'SLOWED', 'IMMOBILIZED', 'STUNNED', 'PRONE', 'INVISIBLE', 'HIDDEN', 'EXPOSED', 'ENGAGED', 'DANGER ZONE',
      'BOLSTER', 'FLYING', 'HARD COVER', 'SOFT COVER', 'BURN', 'SHUT DOWN', 'DOWN AND OUT',
      'RES BURN', 'RES ENERGY', 'RES EXPLOSIVE', 'RES HEAT', 'RES KINETIC'],

    // How the control page groups the condition buttons.  Every name here is in conditions above.
    conditionGroups: [
      { label: 'CONDITIONS', items: ['LOCK ON', 'SHREDDED', 'JAMMED', 'IMPAIRED', 'SLOWED', 'IMMOBILIZED', 'STUNNED', 'PRONE', 'INVISIBLE', 'HIDDEN', 'EXPOSED', 'ENGAGED', 'DANGER ZONE'] },
      { label: 'STATUS', items: ['BOLSTER', 'FLYING', 'HARD COVER', 'SOFT COVER', 'BURN', 'SHUT DOWN', 'DOWN AND OUT'] },
      { label: 'RESIST', items: ['RES BURN', 'RES ENERGY', 'RES EXPLOSIVE', 'RES HEAT', 'RES KINETIC'] }
    ],

    // Clocks strip on the Combat HUD.  The control page picks which ones show.
    clocks: [
      { id: 'locks', label: 'EP-7 LOCKS', kind: 'locks' },
      { id: 'mines', label: 'MINES', kind: 'counter', counter: 'mines', suffix: 'UNSEEN' },
      { id: 'e17door', label: 'ENCLOSURE DOOR', kind: 'clock' },
      { id: 'kraven', label: 'KRAVEN', kind: 'clock' }
    ],

    party: [
      { id: 'alpha', callsign: 'ALPHA', frame: 'KIDD' },
      { id: 'goat', callsign: 'THE GOAT', frame: 'GOBLIN' },
      { id: 'orange', callsign: 'ORANGE', frame: 'EVEREST' },
      { id: 'blue', callsign: 'BLUE', frame: 'NELSON' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
