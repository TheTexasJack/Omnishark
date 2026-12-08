/* OMNISHARK game data for REMNANT, 5 December 2026: the party, the enemy pool, and the encounters.
   Stat blocks are game data copied from docs/remnant/rosters/ and docs/remnant/PARTY.md (Nathan's COMP/CON builds).
   App tunables live in js/config.js.  Feature names only: no rules text from the books. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};

  OMS.ROSTER = {
    // foundry: names the Foundry bridge looks for in a token or actor name to link a card automatically.
    // The GM can always pick the link by hand on the control page.
    // ai: the name of the mech's COMP/CON or NHP, for auto chatter.  The control page can change it.
    // Max values for the party cards.  Orange and Blue are frame-base placeholders; Alpha is the LL2 stand-in.
    party: [
      { id: 'alpha', foundry: ['DRAKE', 'ALPHA'], callsign: 'ALPHA', frame: 'DRAKE // KIDD', hp: 7, heatcap: 5, structure: 4, stress: 4 },
      { id: 'goat', foundry: ['DEEZ', 'THE GOAT'], ai: 'SON GOKU', callsign: 'THE GOAT', frame: 'DEEZ // GOBLIN', hp: 7, heatcap: 4, structure: 4, stress: 4 },
      { id: 'orange', foundry: ['ORANGE'], callsign: 'ORANGE', frame: 'ORANGE // EVEREST', hp: 10, heatcap: 6, structure: 4, stress: 4 },
      { id: 'blue', foundry: ['BLUE'], callsign: 'BLUE', frame: 'BLUE // NELSON', hp: 8, heatcap: 6, structure: 4, stress: 4 }
    ],

    // Enemy pool.  skills = hull, agility, systems, engineering.  faction picks the card color.
    enemies: {
      assault: { cls: 'ASSAULT', template: 'PIRATE', tier: 2, size: 1, faction: 'pirate',
        stats: { hp: 18, armor: 1, structure: 1, stress: 1, evasion: 10, edef: 9, speed: 4, sensors: 8, save: 12, heatcap: 8 }, skills: [2, 2, 2, 2],
        weapons: ['Heavy Assault Rifle', 'Combat Knife', 'Underslung Grenade Launcher'], systems: ['Hunker Down', 'Auto Targeting', 'Deadly'] },
      mirage: { cls: 'MIRAGE', template: 'PIRATE', tier: 2, size: 0.5, faction: 'pirate',
        stats: { hp: 12, armor: 0, structure: 1, stress: 1, evasion: 12, edef: 15, speed: 6, sensors: 15, save: 14, heatcap: 6 }, skills: [-2, 2, 3, 2],
        weapons: [], systems: ['Warp Sensors', 'Reality Flicker', 'Dataveil', 'Glitch Scanners', 'Illusory Subroutines', 'Manifest False Idols', 'Deadly'] },
      seeder1: { cls: 'SEEDER', foundry: ['SEEDER T1', 'SEEDER TYPE 1'], template: 'PIRATE', tier: 2, size: 1, faction: 'pirate',
        stats: { hp: 14, armor: 2, structure: 1, stress: 1, evasion: 8, edef: 10, speed: 4, sensors: 15, save: 15, heatcap: 10 }, skills: [1, 0, 3, 0],
        weapons: ['Grav Grenade Launcher'], systems: ['Lay Mines', 'Speed Deployer', 'Det Spike', 'Deadly'] },
      seeder2: { cls: 'SEEDER', foundry: ['SEEDER T2', 'SEEDER TYPE 2'], template: 'PIRATE', tier: 2, size: 1, faction: 'pirate',
        stats: { hp: 14, armor: 2, structure: 1, stress: 1, evasion: 8, edef: 10, speed: 4, sensors: 15, save: 15, heatcap: 10 }, skills: [1, 0, 3, 0],
        weapons: ['Grav Grenade Launcher'], systems: ['Lay Mines', 'Speed Deployer', 'Tripwires', 'Deadly'] },
      scourer: { cls: 'SCOURER', template: 'PIRATE', tier: 2, size: 1, faction: 'pirate',
        stats: { hp: 13, armor: 2, structure: 1, stress: 1, evasion: 9, edef: 8, speed: 4, sensors: 10, save: 12, heatcap: 8 }, skills: [2, 1, 0, 2],
        weapons: ['Thermal Lance'], systems: ['Focus Down', 'Cooling Module', 'Ablative Shielding', 'Melt', 'Supercharged', 'Deadly'] },
      pyro: { cls: 'PYRO', template: 'PIRATE', tier: 2, size: 1, faction: 'pirate',
        stats: { hp: 13, armor: 3, structure: 1, stress: 1, evasion: 8, edef: 8, speed: 2, sensors: 8, save: 12, heatcap: 12 }, skills: [2, 0, -1, 4],
        weapons: ['Flamethrower'], systems: ['Explosive Vent', 'Insulated', 'Firebreak Shield', 'Siege Armor', 'Superhot', 'Deadly'] },
      rainmaker: { cls: 'RAINMAKER', template: 'PIRATE', tier: 2, size: 1, faction: 'pirate',
        stats: { hp: 12, armor: 1, structure: 1, stress: 1, evasion: 10, edef: 10, speed: 3, sensors: 15, save: 12, heatcap: 8 }, skills: [0, 1, 3, 0],
        weapons: ['Missile Pods', 'Javelin Rockets', 'Hound Missiles', 'Atlas Missiles'], systems: ['Huntsman', 'Deadly'] },
      mitosis: { cls: 'LEECH', foundry: ['MITOSIS', 'CAVANAUGH'], template: 'ELITE', tier: 2, size: 0.5, faction: 'kraven',
        stats: { hp: 8, armor: 0, structure: 2, stress: 2, evasion: 15, edef: 8, speed: 8, sensors: 5, save: 14, heatcap: 6 }, skills: [4, 3, 2, 0],
        weapons: [], systems: ['Reinforced', 'Ready And Waiting'] }
    },

    // Encounters the control page can load.  label is the designation shown on the TV.
    encounters: [
      { id: 'safe01', name: 'SAFE-01 // DOCKING SPINE', clocks: ['locks', 'mines'], enemies: [
        { ref: 'seeder1', label: 'P1', destroyed: true },
        { ref: 'seeder2', label: 'P2', cond: ['INVISIBLE'] },
        { ref: 'mirage', label: 'P3' },
        { ref: 'assault', label: 'P4' }
      ] },
      { id: 'e17', name: 'E-17 // SERVICE CORRIDOR', clocks: ['locks', 'e17door'], enemies: [
        { ref: 'scourer', label: 'P1' },
        { ref: 'pyro', label: 'P2' },
        { ref: 'assault', label: 'P3' },
        { ref: 'rainmaker', label: 'P4' }
      ] }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
