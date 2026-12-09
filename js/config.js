/* OMNISHARK config.  Every number the app uses lives here.
   Words live in js/content.js.  Bump VERSION on every code change, then run `node tools/stamp.js`. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};

  OMS.VERSION = '0.6.3';

  OMS.CONFIG = {
    // The TV is drawn on a fixed stage, then scaled to fit the window.  16:9 for a 1080p TV.
    stage: { width: 1920, height: 1080 },

    // Local sync between the control window and the TV window.  Bump the key's suffix if the state shape changes.
    sync: {
      channel: 'omnishark',
      storageKey: 'omnishark.state.v1'
    },

    // Idle screen
    idle: {
      rockSize: 400,         // px, shark logo width on the stage
      rockBobPx: 18,         // how far the logo floats up and down
      rockBobSeconds: 4.2,   // one float cycle
      rockLineSeconds: 8,    // unused since v0.4.4 (the third logo line is typed)
      clockTickMs: 1000      // wall clock refresh
    },

    // NPC chatter column (right side of Idle and Combat)
    chatter: {
      width: 480,              // px on the stage
      maxLines: 14,            // oldest lines drop off the top past this
      spareSlots: 3,           // empty "for future use" bark buttons on the control page
      typeCharsPerSecond: 40,  // how fast the newest line types in
      fadeFloor: 0.25,         // opacity of the oldest line on screen
      ambientMinSeconds: 50,   // quiet ship-log trickle: random gap between lines
      ambientMaxSeconds: 90,
      staticGlyphMs: 90        // how often <GLITCH> static scrambles
    },

    // Auto chatter from Foundry (js/chatter-auto.js, lines in js/barks.js)
    autoChatter: {
      defaultMode: 'ask',        // ask, auto, or off
      cooldownSeconds: 10,       // AUTO: at most one line this often
      askCooldownSeconds: 4,     // ASK: at most one new waiting line this often
      bypassPrio: 9,             // a destroyed unit always gets a line, cooldown or not (9 = destroyed only)
      queueMax: 5,               // ASK: waiting lines kept; the oldest drops off
      queueExpireSeconds: 60,    // ASK: a waiting line goes stale and leaves after this
      noRepeat: 4,               // the same line isn't picked again until this many others from its list
      bigHitShare: 0.25,         // a big hit: this share of max HP or more in one go
      lowHpShare: 0.25,          // low HP: under this share of max HP
      tauntChance: 0.4,          // on a hit, the attacker gloats instead of the target complaining
      killChance: 0.6,           // on a kill, the killer gloats; otherwise a friend of the fallen speaks
      contactHostileShare: 0.6,  // fight starts: the enemy talks about the party; otherwise the party's net talks
      glitchChance: 0.12,        // big hits, structure, meltdowns, kills: <GLITCH> speaks instead
      aiShare: 0.5,              // an enemy with an AI: how often the AI speaks instead of the pilot
      workOrderFrom: 2292,       // {wo} numbers are picked from this range
      workOrderSpread: 100,
      // Chance a trigger makes a line at all.  Unlisted triggers always do.
      chance: { hit: 0.7, cond: 0.8, turn: 0.35, round: 0.5 },
      // Foundry status ids that get a line when gained.  Burn has its own lines.  Cover, resists, Flying, and the like stay quiet.
      conditions: ['lockon', 'shredded', 'jammed', 'impaired', 'slow', 'immobilized', 'stunned', 'prone', 'exposed', 'shutdown'],
      // Fill-in used when a line needs one that the event doesn't have
      blank: { them: 'TARGET', frame: 'MECH', count: 'SEVERAL', one: 'MECH', cond: 'A PROBLEM', me: '' }
    },

    // How often the control page looks for a newer version on the site
    update: { checkMinutes: 5 },

    // Small TV preview on the control page
    preview: { width: 480, storageKey: 'omnishark.preview' },

    // Mission brief: each block fades in this long after the one before it
    brief: { revealStepMs: 350 },

    // Planetary scan screen
    scan: {
      revealStepMs: 160,      // each panel comes up this long after the one before it
      sweepMs: 1800,          // the scan line's first pass over the globe
      completeMs: 2200,       // SCANNING... turns to SCAN COMPLETE after this
      spinRadPerSec: 0.16,    // globe rotation speed (OMNISLATE's speed)
      moonRadPerSec: 0.35,    // innermost moon's orbit speed; outer moons go slower
      frameMs: 40,            // redraw the globe at most this often (25 fps)
      maxMoons: 5,            // moons drawn around the globe
      textMaxPx: 27,          // text panels start at this size and shrink until everything fits
      textMinPx: 17
    },

    // Mission map (js/missionmap-display.js).  Sizes are in the map art's own pixels unless they say px.
    missionMap: {
      bandPx: 100,           // room above and below the ship for the place labels, in art pixels
      labelGap: 14,          // least space between two labels in a row
      labelCodePx: 15,       // label text sizes, in art pixels
      labelNamePx: 20,
      labelPad: 10,
      labelRise: 22,         // how far a label sits off the ship
      routeDrawMs: 1400,     // the route draws to the new step this fast
      flashSeconds: 10,      // ADVANCE with SHOW ON ADVANCE: the map holds the TV this long, then hands back
      sweepSeconds: 7,       // the scan bar crosses the ship once in this time
      pingSeconds: 2.4       // the YOU ARE HERE ring pulses this often
    },

    // Combat HUD
    combat: {
      baseMax: 99,
      elevDefault: 1,          // elevation every unit starts at ("EL: 1" on the TV card)
      elevMin: 1,
      elevMax: 13,
      liveDefault: true,       // enemies start with LIVE on: their HP, heat, and structure on the TV follow the control page (Nathan's table, 12/5)
      armorMax: 10,            // highest ARMOR the GM can step a unit to
      statMax: 99,             // STAT BLOCK: highest EVA, E-DEF, SPEED, SENSOR, or SAVE the GM can type
      skillMin: -9, skillMax: 9,   // STAT BLOCK: range for HULL, AGILITY, SYSTEMS, ENGINEERING
      protoDefault: 'green',   // the P (protocol) light on each TV card: green, yellow, red, or off (hidden)
      tempMax: 99,
      repairDefault: 4,        // REPAIR cap every player Lancer starts with (current and max editable on the control page)             // highest TEMP HP (Lancer overshield) the GM can step to
      // ADD LANCER with NEW (BLANK): starting name and max values, all editable on the control page
      newLancer: { label: 'NEW LANCER', hp: 10, heatcap: 6, structure: 4, stress: 4 },
      // ADD TO PARTY with DEPLOYABLE: a player's turret or drone.  HP and elevation only.
      newDeployable: { label: 'TURRET', hp: 5 },             // highest MAX the GM can type for HP, heat, structure, or stress on the control page
      hideOnHud: ['SYS'],      // chatter speakers hidden on the HUD unless the GM turns them back on
      enemyColumns: 3,         // enemy cards per row when there are more than enemyColumnsMax
      enemyColumnsMax: 4,      // up to this many enemies sit in one row
      // No scrolling on the TV: with many enemies the cards shrink (and gain columns) until all fit.
      fitMaxColumns: 6,        // most enemy cards in one row
      fitMinScale: 0.55,       // smallest card size, as a share of full size
      fitStep: 0.05            // how much smaller each try is
    },

    // Foundry feed (foundry/bridge.js).  The control page asks Foundry for a fresh snapshot this often,
    // and calls the link lost after staleSeconds with no answer.
    foundry: { pingMs: 3000, staleSeconds: 10, writeHoldMs: 2500 },   // writeHoldMs: after a change here, snapshots leave that field alone this long

    // Screen changes.  Ordinary switches fade to black and back, with a tiny shark logo in the corner.
    fade: { screenMs: 300, rockSize: 90 },

    // The logo wipe: LOADING..., the logo swims in from a corner and cuts through the letters, and leaves.
    // Used into a takeover and on RELEASE.  The whole thing stays under 2 seconds.
    wipe: {
      fadeInMs: 120,      // black and the word come up
      enterMs: 400,       // the logo swims in from a corner
      pauseMs: 0,         // a plain logo: no pause to look at the word
      dashMs: 380,        // through the letters and off the screen
      bonkMs: 320,        // extra time for a bonk (off in OMNISHARK)
      blankMs: 180,       // empty black before the new screen
      fadeOutMs: 260,     // new screen comes up
      rockSize: 200,      // px
      bonkChance: 0,      // a plain logo: it always swims clean through the letters
      scatterPx: [220, 520]   // how far a letter flies, min and max
    },

    // HOLD: black with a small shark logo in the corner while the GM sets things up
    hold: {
      rockSize: 120,          // px
      marginPx: 48,           // from the bottom-right corner
      blink: false,           // the shark is a plain logo: no blinking lights
      blinkMinSeconds: 3,     // lights blink at random (off) in this range
      blinkMaxSeconds: 7,
      gagAfterSeconds: 20,    // a long hold gets a small idle gag after this
      gagMinSeconds: 25,      // then one every so often in this range
      gagMaxSeconds: 45
    },

    // Takeovers
    takeover: {
      typeCharsPerSecond: 28,   // Incoming Transmission line
      glitchMs: 900,            // <GLITCH> intrusion: how long the corruption runs before the work order slams in
      stampAutoSeconds: 4,      // default auto-return for a reveal stamp
      intrusionAutoSeconds: 8,  // default auto-return for a <GLITCH> intrusion
      driftSeconds: 14,         // Blackout SIGNAL LOST: how long the logo takes to fade away
      autoMaxSeconds: 120       // highest auto-return the control page accepts
    },

    // Session numbers.  Words for these live in js/content.js.
    session: {
      locksTotal: 3,
      startRound: 1,
      workOrderStart: 1,
      clocks: {
        clock1: { segments: 4 },
        clock2: { segments: 6 }
      },
      counters: {
        mines: { start: 0, min: 0, max: 9 },
        workOrders: { start: 0, min: 0, max: 99 }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
