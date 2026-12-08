/* OMNISHARK content.  Player-facing words only.
   <BLANK> and <GLITCH> mark words still to be written for the campaign.
   Numbers (clock sizes, counts) live in js/config.js. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};

  OMS.CONTENT = {
    title: 'OMNISHARK',
    campaign: 'THE GLASSHOUSE PROTOCOL',
    ship: 'MIRRORSMOKE MERCENARY COMPANY',   // centre of the Idle top bar: the company

    // The TV screens, in control-page order.
    screens: [
      { id: 'idle', label: 'IDLE' },
      { id: 'brief', label: 'MISSION BRIEF' },
      { id: 'combat', label: 'COMBAT HUD' },
      { id: 'scan', label: 'PLANETARY SCAN', button: false },   // reached through the planet dropdown on the Screen card
      { id: 'map', label: 'MISSION MAP', button: false },   // its own card on the control page (map data in campaigns/<name>/mission-map.js)
      { id: 'takeover', label: 'TAKEOVER', button: false }   // reached through FIRE on the Takeover card
    ],

    // The objective tracker on Idle.  One lamp per step: amber until done, white when done.
    locksTitle: '<BLANK>',
    locks: [
      { id: 'lock1', stage: 'STAGE 1', name: '<BLANK>', where: '<BLANK>', done: 'COMPLETE' },
      { id: 'lock2', stage: 'STAGE 2', name: '<BLANK>', where: '<BLANK>', done: 'COMPLETE' },
      { id: 'lock3', stage: 'STAGE 3', name: '<BLANK>', where: '<BLANK>', done: 'COMPLETE' }
    ],
    lockPending: 'PENDING',

    // Where the party is.  The GM picks one on the control page.
    locations: [
      { id: 'loc1', label: '<BLANK>' }
    ],

    // Second strip cell, which follows how many tracker steps are done (index = steps done).
    coupler: ['<BLANK>', '<BLANK>', '<BLANK>', '<BLANK>'],

    // The status strip on the Idle screen.
    strip: {
      location: 'LOCATION',
      coupler: '<BLANK>',
      rem: { label: '<BLANK>', value: '<BLANK>' },
      rhant: { label: '<BLANK>', value: '<BLANK>' },
      workOrders: '<BLANK>'
    },

    // EDIT IDLE TEXT on the control page: one box per Idle word.  A blank box shows the word set above.
    idleEdit: [
      { head: 'TOP BAR' },
      ['campaign', 'Campaign (every screen)'], ['ship', 'Company (Idle top bar)'],
      { head: 'UNDER THE LOGO' },
      ['logoName', 'Big name'], ['logoSub', 'Second line'], ['logoLine', 'Third line'],
      { head: 'OBJECTIVE TRACKER' },
      ['locksTitle', 'Tracker title'],
      ['lock1stage', 'Step 1 label'], ['lock1name', 'Step 1 name'], ['lock1where', 'Step 1 detail'],
      ['lock2stage', 'Step 2 label'], ['lock2name', 'Step 2 name'], ['lock2where', 'Step 2 detail'],
      ['lock3stage', 'Step 3 label'], ['lock3name', 'Step 3 name'], ['lock3where', 'Step 3 detail'],
      ['lockPending', 'Not done yet word'], ['lockDone', 'Done word'],
      { head: 'STATUS STRIP' },
      ['cell1k', 'Box 1 label'], ['cell1v', 'Box 1 value'],
      ['cell2k', 'Box 2 label'], ['cell2v', 'Box 2 value'],
      ['cell3k', 'Box 3 label'], ['cell3v', 'Box 3 value'],
      ['cell4k', 'Box 4 label'], ['cell4v', 'Box 4 value'],
      ['cell5k', 'Counter label']
    ],

    rock: {
      name: 'LANDSHARKS',
      status: 'MIRRORSMOKE',
      lines: ['LANDSHARKS']
    },

    // ---------- NPC chatter column ----------
    chatterTitle: 'MIRRORSMOKE NET',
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
      voices: [['', 'VOICE: AUTO'], ['pirate', '<BLANK> (SWAGGER)'], ['merc', '<BLANK> (PRO)'], ['horror', '<BLANK> (SOUNDS)'],
        ['ai', 'AI (COMP/CON or NHP)'], ['tac', 'TACNET'], ['glitch', '<GLITCH>']]
    },

    speakers: {
      GLITCH: { tag: '<GLITCH>', icon: null, cls: 'glitch' },
      STATIC: { tag: '<GLITCH>', icon: null, cls: 'glitch', static: true },
      SYS: { tag: 'SYS', icon: null, cls: 'sys' },
      // Mirrorsmoke company voices: the ship log and internal company chatter (The Glasshouse Protocol, late 5019u).
      OPS: { tag: 'MIRRORSMOKE OPS', icon: null, cls: 'sys' },
      VEY: { tag: 'S. VEY // HANDLER', icon: null, mark: 'H', cls: 'tac' },
      VALE: { tag: 'A. VALE // MAKO & HOOK', icon: null, mark: '\u00A7', cls: 'ai' },
      VASIK: { tag: 'K. VASIK // UNION', icon: null, mark: 'U', cls: 'merc' },
      // The Landsharks (the Crimps) themselves.
      KADE: { tag: 'CMDR. I. KADE', icon: null, mark: 'K', cls: 'crew' },
      SIER: { tag: 'A. SIER', icon: null, mark: 'S', cls: 'crew' },
      QUILL: { tag: 'M. QUILL', icon: null, mark: 'Q', cls: 'crew' },
      ROOK: { tag: 'ROOK', icon: null, mark: 'R', cls: 'crew' },
      // Faction voices.  Names are <BLANK> until the campaign has its own factions.  Type field tags yourself, like "P1: Hey!"
      PIRATE: { tag: '<BLANK>', icon: null, mark: '!', cls: 'pirate' },
      MERC: { tag: '<BLANK>', icon: null, mark: 'M', cls: 'merc' },
      // Auto chatter voices (js/barks.js).  A line can carry its own name tag, like P2.
      HORROR: { tag: '<BLANK>', icon: null, mark: '?', cls: 'horror' },
      TAC: { tag: 'TACNET', icon: null, mark: '+', cls: 'tac' },
      AI: { tag: 'COMP/CON', icon: null, mark: '\u25C8', cls: 'ai' }
    },

    // Bark banks: one button per line on the NPC chatter card.
    // STATIC lines show the note only on the GM page.  The TV shows static.
    banks: [
      { id: 'company', label: 'COMPANY NET', lines: [
        ['VEY', 'Landsharks, Vey.  You have a job.  Try to enjoy it.'],
        ['VEY', 'Good work out there.  Keep your heads.  They are company property.'],
        ['VEY', 'Bring the mechs back in one piece.  Large pieces will do.'],
        ['VEY', 'Contract terms just changed.  Mine, not yours.  Keep moving.'],
        ['VEY', 'Extraction in five.  Be on it or be billed for the next one.'],
        ['VALE', 'Property damage is billable.  Collateral damage is very billable.'],
        ['VALE', 'Your contracts are binding.  I have read them.  You should too.'],
        ['VALE', 'Mako & Hook advises you to stop talking.'],
        ['VALE', 'Mirrorsmoke Legal is with you in spirit.  Mostly in spirit.'],
        ['VASIK', 'Think of it as advanced placement.  The Academy never ran a sim this good.'],
        ['VASIK', 'I trained you for this.  You just did not know it at the time.'],
        ['VASIK', 'The Union is watching, Landsharks.  Proudly, for now.'],
        ['OPS', 'ALL UNITS // CONTRACT COMPLETE // RETURN TO SHIP'],
        ['OPS', 'ALERT // CONTRACT VOID // HOLD FOR HANDLER']
      ] },
      { id: 'landsharks', label: 'LANDSHARKS', lines: [
        ['KADE', 'Crimps, form up.  The clock is running and it bills by the minute.'],
        ['KADE', 'Same as always, Landsharks.  Get in, get paid, get out.'],
        ['KADE', 'Nobody freelances on my contract.  Not today.'],
        ['KADE', 'Kade to all units.  Good work.  Now walk it home.'],
        ['SIER', 'Moving.'],
        ['SIER', 'Target marked.  Go.'],
        ['SIER', 'Done.  Next.'],
        ['QUILL', 'I do not care whose flag it is.  I care where the shooting is.'],
        ['QUILL', 'Spare me the speech, Vasik.  Point me at the work.'],
        ['QUILL', 'Politics is for people nobody is shooting at.'],
        ['ROOK', 'First run on the Dawnline Shore?  Head down, reactor cool.'],
        ['ROOK', 'Crimps do not get medals.  We get invoices.'],
        ['ROOK', 'Steady.  I have walked out of worse than this.'],
        ['ROOK', 'Remember the Milkrun?  That was the easy part.'],
        ['KADE', 'Casualties make room at the top.  Nobody gets promoted this week.'],
        ['QUILL', 'Alamdari never sat in a cockpit.  Remember that when the bonus memo comes.']
      ] },
      { id: 'glitch', label: '<GLITCH>', lines: [
        ['GLITCH', '<GLITCH>'],
        ['STATIC', '<GLITCH>']
      ] }
    ],

    // ---------- HOLD and the logo wipe ----------
    wipeWord: 'LOADING...',
    holdStaged: 'STAGED',      // on the control page preview while the TV is held
    holdGags: ['hop', 'spin', 'scoot', 'tilt', 'ping'],   // small idle bits on a long hold, picked at random

    // ---------- Takeovers ----------
    // Each type has its own look.  Hard cut skips the wipe (urgent alerts).  Auto is the default auto-return.
    takeoverTypes: [
      { id: 'alert', label: 'ALERT', cut: true, fields: ['head', 'sub', 'tone', 'backdrop'] },
      { id: 'transmission', label: 'INCOMING TRANSMISSION', cut: false, fields: ['who', 'head', 'line'] },
      { id: 'intrusion', label: '<GLITCH> INTRUSION', cut: true, overlay: true, fields: ['line'] },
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
    intrusionKicker: '<GLITCH> // PRIORITY OVERRIDE',

    // Presets fill the fields.  The GM can still edit them before FIRE.
    takeoverPresets: [
      { type: 'alert', label: '<BLANK> (alert)', head: '<BLANK>', sub: '<BLANK>', tone: 'amber', backdrop: 'none' },
      { type: 'alert', label: 'SIGNAL INSTABILITY (PDX)', head: 'WARNING // SIGNAL INSTABILITY', sub: 'TELEMETRY OUTSIDE MONITORING LIMITS', tone: 'amber', backdrop: 'pdx-warning' },
      { type: 'transmission', label: '<BLANK> (transmission)', who: 'MERC', head: 'OPEN CHANNEL', line: '<BLANK>' },
      { type: 'intrusion', label: '<GLITCH>', line: '<GLITCH>' },
      { type: 'stamp', label: 'NEW CONTACT', head: 'NEW CONTACT', sub: '', tone: 'red' },
      { type: 'blackout', label: 'Cut to black', head: '', drift: false },
      { type: 'blackout', label: 'SIGNAL LOST', head: 'SIGNAL LOST', drift: true }
    ],

    // Empty bark buttons held for later.  How many: config chatter.spareSlots.
    spareLabel: 'For future use',
    spareLine: '[for future use]',

    // Quiet ship-log trickle.  Plain status noise, nothing the players need to act on.
    ambient: [
      ['OPS', 'CONTRACT BOARD // REFRESHED // 3 OPEN BIDS'],
      ['OPS', 'PAYROLL // CYCLE 5019u.11 // HELD FOR LEGAL REVIEW'],
      ['OPS', 'HANGAR 2 // REARM COMPLETE // INVOICE SENT TO PILOT'],
      ['OPS', 'ROSTER // DETACHMENT 709 // LANDSHARKS // SERVICE TERM ACTIVE'],
      ['OPS', 'PRINTER BAY // QUEUE HELD // AWAITING LICENSE CLEARANCE'],
      ['OPS', 'QUARTERMASTER // AMMUNITION DRAWN // DEDUCTED FROM SHARE'],
      ['OPS', 'MEDBAY // ALL PILOTS CLEARED FOR DUTY'],
      ['OPS', 'COMMS // UNION DIPLOMATIC CHANNEL // 1 UNREAD'],
      ['OPS', 'DISCIPLINE LOG // 0 INFRACTIONS TODAY // NEW RECORD'],
      ['OPS', 'MAKO & HOOK // FILING ACCEPTED // CASE 5019-0412'],
      ['OPS', 'CONSCRIPTION APPEAL // STATUS: DENIED'],
      ['OPS', 'HANGAR 1 // REPAIR TICKETS OPEN: 4'],
      ['OPS', 'PATROL ROUTE // DAWNLINE SHORE // SECTOR 4 CLEAR'],
      ['OPS', 'DAWNLINE SHORE // LOCAL TRAFFIC // HEAVY'],
      ['OPS', 'MSMC CENTRAL // QUARTERLY REPORT DUE // SEND IN UNION REALTIME'],
      ['OPS', 'GREYSPACE CONTRACT // TERMS ACCEPTED // NO QUESTIONS LOGGED'],
      ['OPS', 'ENLISTMENT FEE // BALANCE OUTSTANDING // DEDUCTED FROM SHARE'],
      ['OPS', 'CASUALTY BOARD // UPDATED // PROMOTIONS PENDING'],
      ['OPS', 'MSMC DETACHMENT 709 // STATUS: DEPLOYED'],
      ['OPS', 'MILKRUN EVAL // DET. 709 // RESULTS SEALED'],
      ['ROOK', 'Garbage men of the galaxy.  Somebody has to haul it.'],
      ['VEY', 'Quarterly report is due.  Somebody tell me what we actually did.'],
      ['ROOK', 'Seen worse.  Not by much.'],
      ['QUILL', 'If this turns into a meeting, I am going back to my mech.'],
      ['SIER', 'Checked.  Clear.  Next.'],
      ['VEY', 'Pay posts after debrief.  Debrief starts when I stop being angry.'],
      ['VEY', 'Whoever printed a lounge chair on company stock: I know.'],
      ['VEY', 'New job on the board.  Read all of it this time.'],
      ['VALE', 'Reminder: everything said on this channel is admissible.'],
      ['VALE', 'Your complaint has been received and filed.  Somewhere.'],
      ['VASIK', 'The Union thanks you for your service, however it began.'],
      ['VASIK', 'You volunteered.  The paperwork says so, and paperwork does not lie.']
    ],

    // ---------- Mission briefs ----------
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
      { id: 'brief1', title: '<BLANK>', tag: '<BLANK>', location: '<BLANK>', objective: '<BLANK>',
        details: '<BLANK>', success: '<BLANK>', failure: '<BLANK>' }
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
      mitosis: '<BLANK>',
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
      { id: 'locks', label: '<BLANK>', kind: 'locks' },
      { id: 'mines', label: '<BLANK>', kind: 'counter', counter: 'mines', suffix: '' },
      { id: 'clock1', label: '<BLANK>', kind: 'clock' },
      { id: 'clock2', label: '<BLANK>', kind: 'clock' }
    ],

    party: []
  };
})(typeof window !== 'undefined' ? window : globalThis);
