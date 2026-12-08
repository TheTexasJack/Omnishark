# Architecture

How the code is laid out.  Stack: D-008 in [DECISIONS.md](DECISIONS.md).

## The idea

One static site, two browser windows on the GM laptop.  The laptop screen shows the GM control page.  The TV, plugged in over HDMI as a second screen, shows the display page full screen.  The control page owns the state and sends every change to the display.  The display only draws what it is told.  Nothing runs on a server.

## Files

| File | Job |
| --- | --- |
| `index.html` | Landing page with links to the two windows |
| `control.html`, `js/control.js`, `css/control.css` | GM control page.  Buttons for each screen and every tracker |
| `display.html`, `js/display.js`, `css/display.css` | The TV.  A fixed 1920 by 1080 stage, scaled to fit whatever screen it is on |
| `js/config.js` | `OMS.VERSION` and every number: stage size, timings, clock sizes, counter limits |
| `js/content.js` | Player-facing words for the session: screens, locks, locations, ship strip, R.O.C.K. lines |
| `js/roster.js` | Game data: party max values, the enemy pool (stat blocks from `docs/remnant/rosters/`), and the encounters.  Stat blocks are game data, so they live here and not in config |
| `js/combat.js` | Combat helpers both windows share: load an encounter, LOCK ON, which enemy fields are visible, snapshot values |
| `js/combat-display.js`, `js/combat-control.js` | The Combat HUD on the TV, and its card on the control page: a grid with one row per unit, and one action panel that works on the selected row (the selection is never published) |
| `js/takeover-display.js`, `js/takeover-control.js` | Takeovers on the TV (one builder per type in `OMS.takeovers`), and the Takeover card and HOLD button on the control page |
| `js/worlds.js` | The worlds for the Planetary Scan screen.  Generated from OMNISLATE by `tools/import-worlds.py`, so don't edit it by hand |
| `js/scan-display.js` | The Planetary Scan screen on the TV: OMNISLATE's wireframe globe (same geometry, so a world looks the same in both), the data panels, and the survey text, which shrinks until it fits |
| `js/missionmap-display.js`, `js/missionmap-control.js` | The Mission Map screen on the TV, and its card on the control page (stepper, step dropdown, SHOW ON TV, FLASH ON ADVANCE) |
| `campaigns/<name>/mission-map.js` | A campaign's mission map: art, places, and the planned steps.  None yet: the map starts empty |
| `js/stage-fx.js` | TV effects: the screen fade, the HOLD screen, and the R.O.C.K. wipe |
| `js/barks.js` | Auto chatter lines, by voice and trigger.  Words only |
| `js/chatter-auto.js` | Control page only.  Turns Foundry snapshot changes into chatter lines (ASK queue, AUTO, OFF).  See [FOUNDRY.md](FOUNDRY.md) |
| `js/foundry-feed.js` | Control page only.  Merges a snapshot from the Foundry bridge into the Combat HUD state.  See [FOUNDRY.md](FOUNDRY.md) |
| `module.json`, `foundry/bridge.js` | The repo is also a Foundry module (id `omnishark`).  The bridge runs in the GM's Foundry tab and posts the combat tracker on the same BroadcastChannel |
| `js/sync.js` | Sends state from control to display.  BroadcastChannel for live changes, localStorage so a reloaded window gets the latest |
| `assets/icons/` | Art the screens use.  REM and RHANT heads are copies of `reference/remnant/icons/` |
| `tools/stamp.js` | Writes `OMS.VERSION` into every page's version tag and `?v=` cache-busters |
| `tools/import-worlds.py` | Reads OMNISLATE's worlds with OMNISLATE's own parser and writes `js/worlds.js`.  Usage: `python3 tools/import-worlds.py ../omnislate`.  It never writes to OMNISLATE |
| `tools/smoke-test.js` | Checks config and content load and agree, pages are stamped, links exist, and no em dashes in content |

## State

The whole table state is one small object (`OMS.sync.defaultState()` in `js/sync.js`): which screen is up, the location, how many EP-7 locks are done, the round, counters (mines, work orders), clocks, the chatter log.  Every button on the control page changes that object and publishes all of it.  RESET SESSION puts it back to the defaults.

## Combat reveal levels

Grounded in the Lancer core book (checked 1 December 2026): class and template are always public (GM chapter, NPCs and Information).  Spotter rank 2 (Panopticon) gives armor, speed, evasion, E-defense, mech skills, and current HP on Lock On.  Only a pilot with that talent reveals anything, so LOCK ON and PANOPTICON are separate buttons, and the PANOPTICON ON LOCK ON checkbox makes LOCK ON do both.  A Scan for stats gives everything plus weapons and systems.  Scan results are a snapshot, so the HUD stamps them AS OF R#.  Live sources (Tracking Bug, Lotus Projector) map to the LIVE toggle.  `content.enemyFields` lists which level shows each field.

## TV preview

The control page shows `display.html?preview=1` in a small frame.  Preview mode draws the same state, plays no sound, ignores full screen, and never says hello, so the TV link light only turns green for the real TV window.

## Version handshake

The TV's hello carries its `OMS.VERSION`, and the control page pings for it when it opens.  If the versions differ, the control page shows VERSION MISMATCH and asks the TV to reload.  The TV reloads at `display.html?v=<version>`, a fresh address the browser hasn't cached, and tries only once per version so it can't loop.

The control page can be the stale one too, and then the TV matches it and nothing looks wrong.  So the control page fetches `control.html` from the site every `update.checkMinutes` without the cache.  If the site is newer, it shows UPDATE READY.  Pressing it reloads the control page, and the handshake then reloads the TV.  The session state survives because it lives in localStorage.

## HOLD, transitions, and takeovers

- **HOLD** is a state flag.  While it is on, the TV shows black with a small R.O.C.K. in the corner (random blinks, and a small gag now and then on a long hold) and draws nothing new.  The control page keeps working, and its preview shows the staged result marked STAGED.  RELEASE plays the wipe and the staged state lands all at once.
- **Transitions** live in `display.js` (`transitionFor`).  An ordinary screen change fades to black with a tiny R.O.C.K. and back.  Going into a takeover, and RELEASE, play the R.O.C.K. wipe: LOADING..., he flies in from a random corner, pauses, dashes through the letters (they scatter one of three ways, and sometimes he bonks the last one), and leaves.  A takeover with HARD CUT skips the wipe.  Leaving a REMNANT intrusion snaps back clean.  States that arrive during a transition wait, and only the newest is drawn.
- **Takeovers** are `state.takeover` plus `screen: 'takeover'`.  `returnTo` remembers the screen it interrupted, and RETURN goes back there.  Auto-return sets `until`, and the control page checks it four times a second, so it survives a reload.  Under HOLD, the auto-return clock starts on RELEASE.
- Intrusion and Reveal stamp are overlays: they draw in `#tkOver` on top of the screen they interrupted.  The other types are full screen.
- **To add a type** (the Scene idea, for example): add it to `content.takeoverTypes` with the fields its form needs, add presets if you like, and register a builder in `OMS.takeovers` in `js/takeover-display.js`.  A builder takes the takeover and returns a DOM node.  The pipeline (FIRE, wipe or cut, auto-return, RETURN, HOLD) needs no change.

## Foundry bridge

Foundry serves this whole folder as the module `omnishark`, so the pages open at `http://localhost:30000/modules/omnishark/` and share an address with the GM's Foundry tab.  The bridge in that tab posts a snapshot of the combat tracker (hidden combatants and hidden tokens left out) on the `omnishark` channel.  The control page merges it into `state.combat` for every card linked to a Foundry combatant (`u.fkey`), then publishes as usual.  The TV never hears Foundry directly.  `state.foundry.on` is the FOUNDRY FEED switch.  Install, test, and linking rules: [FOUNDRY.md](FOUNDRY.md).  A card can also carry the GM's own max values (`u.base`, the MAX row): they win over Foundry's and the roster's max and are never written to Foundry.  Party cards can also carry the GM's own callsign (`u.label` with `u.nameSet`) and mech name (`u.mech`), local only and kept through Connect.

Other card fields added in v0.24 to v0.34, all local unless noted, and kept on party cards through Connect:

| Field | What | Notes |
| --- | --- | --- |
| `u.ai` | AI mode (AUTO, HAS AI, NO AI) and name | Signs the AI's chatter lines.  RESET AI clears it |
| `u.elev` | Elevation, EL 1 to 13 | `combat.elevDefault` in config.  Not read from or written to Foundry tokens |
| `u.deploy` | Marks a player deployable (ADD TO PARTY > DEPLOYABLE) | HP, TEMP, EL, and conditions only.  Slim strip on the TV.  Not counted in LANCERS ACTED |
| `u.overshield` | TEMP HP | Synced both ways with Lancer's `system.overshield`.  The HP stepper does not drain it |
| `u.proto` | The P light: green, yellow, red, or off | `protoDefault` in config.  Nathan's meaning: green available, yellow active, red used |
| `u.armor` | GM's armor number | Enemies start from the stat block, Lancers from 0.  RESET MAX clears it |
| `u.live` | LIVE: the TV follows the control page instead of a snapshot | On by default for every enemy (`combat.liveDefault`, v0.34.0).  With LIVE on, HP, heat, and structure show from CONTACT |

## Planetary scan

`state.scan` holds the world's slug and a counter.  PLANETARY SCAN on the control page sets both and switches to the `scan` screen, so pressing it again replays the reveal even for the same world.  Every world is read at full depth: the GM decides when the table sees it.  To refresh the worlds after editing OMNISLATE, run the import script, then bump the version as usual.


## Mission map

A map-table hologram of the whole mission, for the question "where are we?"  It is a location and progress map, which is different from the tactical map that Foundry owns (D-010).

`state.mmap` holds the map id, the current step, the FLASH ON ADVANCE switch, and the flash timer (`until`, `returnTo`).  ADVANCE, BACK, and the step dropdown set `step`.  With FLASH on, a step change switches the TV to `map` and sets `until`.  The control page checks four times a second and goes back to `returnTo` when it runs out, so a reload doesn't lose it.  SHOW ON TV clears `until`, so the map stays up.  Steps before the current one count as done, so a jump forward marks the skipped steps done too.

**A map pack** is one script, `campaigns/<name>/mission-map.js`, that pushes an object onto `OMS.MISSION_MAPS`:

- `art`: two white masks with alpha (`lines` and `hull`; OMNISCREEN's `tools/holo-art.py` makes them from line art), and their size `w` and `h` in pixels.  The TV colors them, so one file works with any skin.
- `hulls`: name tags with a bracket over part of the art (`label`, `x1`, `x2`, `y`).
- `zones`: the named places.  `id`, `code`, `name`, a box on the art (`x`, `y`, `w`, `h`), and `side` (`top` or `bottom`) for its label.  `lx` moves the label sideways.  Labels in a row push apart on their own.
- `steps`: the planned route, in order.  `label`, `place`, the `zone` it happens in, and `at`, the point the route line passes through.  `secret: true` shows ??? on the TV until the party reaches it, and keeps its zone from blinking NEXT.
- `startStep`: where a reset session starts.

All positions are pixels on the art, measured from its top-left corner.  Place names are always shown, because the players need to know where things are to get there.  Name the place, never what waits in it.  Sizes and timings are in `missionMap` in `js/config.js`, and the words are in `missionMap` in `js/content.js`.

## Chatter and sound

- The chatter log lives in the state, capped at `chatter.maxLines`.  The control page adds lines.  The quiet ship-log trickle runs on the control page, so it stops when that page is closed.  Trickle lines carry `amb: true`.  On the Combat HUD those and SYS lines are hidden until the GM presses SYS + SHIP LOG ON HUD.
- Auto chatter lines carry `as`, the name tag shown instead of the speaker's (P2, HK // MITOSIS, SON GOKU).  `state.chatter.mode` holds ASK, AUTO, or OFF, and `state.ai` holds the GM's AI settings per Foundry unit key.
- Sound plays from the TV window.  Browsers block sound until someone clicks or presses a key in that window.  Pressing F for full screen does it.  The TV tells the control page whether sound is unlocked, and the control page shows it under the chatter buttons.

## Rules of thumb

- Words go in `js/content.js`.  Numbers go in `js/config.js`.  Code reads both.
- Fonts are local system fonts (Roboto Mono, falling back to DejaVu Sans Mono on Linux Mint), so the screen looks right with no internet.
- The display never changes state.  If the TV window is closed or reloaded, it picks up where the control page left it.

## Running it locally

If the shop's internet is down, run it from a copy of the repo on the laptop:

```
cd Omnishark
python3 -m http.server 8000
```

Then open `http://localhost:8000/control.html`.  Both windows must come from the same address, or they can't hear each other.
