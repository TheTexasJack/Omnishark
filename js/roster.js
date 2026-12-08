/* OMNISHARK game data: the party, the enemy pool, and the encounters.
   Empty on purpose: Lancers come from NEW LANCER (BLANK) or Foundry, and enemies from the blank card or Foundry.
   Fill these in for a campaign when it helps.  App tunables live in js/config.js.  Feature names only: no rules text from the books. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};

  OMS.ROSTER = {
    // Lancers the control page knows by name.  Example entry:
    // { id: 'shark1', foundry: ['NAME IN FOUNDRY'], ai: 'NHP NAME', callsign: 'CALLSIGN', frame: 'MANUFACTURER // FRAME',
    //   hp: 10, heatcap: 6, structure: 4, stress: 4 }
    party: [],

    // Enemy pool.  skills = hull, agility, systems, engineering.  faction picks the card color (pirate, merc, or hostile).
    enemies: {
      blank: { cls: '<BLANK>', template: '<BLANK>', tier: 1, size: 1, faction: 'hostile',
        stats: { hp: 10, armor: 0, structure: 1, stress: 1, evasion: 8, edef: 8, speed: 4, sensors: 10, save: 10, heatcap: 8 }, skills: [0, 0, 0, 0],
        weapons: [], systems: [] }
    },

    // Encounters the control page can load.  Example entry:
    // { id: 'fight1', name: 'FIGHT NAME', clocks: ['clock1'], enemies: [{ ref: 'blank', label: 'P1' }] }
    encounters: []
  };
})(typeof window !== 'undefined' ? window : globalThis);
