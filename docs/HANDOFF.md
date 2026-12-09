# Handoff

*Updated 9 December 2026, v0.6.3.*

## Where things stand

- v0.1.0 is a clean snapshot of OMNISCREEN v0.34.0 with no history.  The engine is unchanged: control page, TV, Combat HUD, NPC chatter, takeovers, HOLD and wipes, planetary scans, mission map engine, Foundry bridge.
- Gone for good: Adventure idler, BOOTY OR BUST!, galaxy map, REMNANT scan atlas and maps, R.O.C.K. art, REM and RHANT icons, Blinkspace pulse.
- The shark logo (cut from Jarrett's poster, `assets/shark-logo.png`) stands in R.O.C.K.'s image slots.  It is soft when blown up.  A clean PNG with transparency, or an SVG, from Jarrett would fix that.
- v0.2.0 scrubbed the old campaign's text.  `<BLANK>` marks words to write, `<GLITCH>` marks the old NHP voice.  The roster ships empty apart from one blank enemy.
- v0.3.0: enemies are fully typed by hand (STAT BLOCK in the action panel, kept in `u.sb`, merged in `OMS.combat.enemyData`).  Faction names are `<BLANK>`.
- v0.4.0: briefs live in `state.briefs` (saved per browser, kept by RESET SESSION), typed in WRITE A BRIEF on the control page.  `js/content.js` briefs are only the starting set.
- v0.4.1: SAVE SETUP TO FILE and LOAD SETUP FROM FILE (Session card) move the whole state as one JSON file (`{ omnishark: "setup", state }`).  Loading runs `OMS.sync.fill` so older files gain new keys.
- v0.4.2: logo teal skin.  `--line-hi` and `--ok` are #00F0D8, glows use rgba(0,240,216,a), `--line` #145A5C, `--dim` #6FB2AD, in `css/display.css` and `css/control.css`.
- v0.4.3: Mirrorsmoke flavor in `js/content.js`.  Speakers OPS, VEY, VALE, VASIK (company) and KADE, SIER, QUILL, ROOK (crew, class `crew`).  The ambient ship log is the MSMC Detachment 709 company log, and the banks are COMPANY NET and LANDSHARKS.  Lines are original, so never paste book text into them.
- v0.4.4: EDIT IDLE TEXT.  Typed Idle words live in `state.idle` by key (list in `C.idleEdit`); `OMS.sync.idleText(s, key)` returns the typed word or the `js/content.js` default from `OMS.sync.idleDefaults`.  RESET SESSION keeps `state.idle`.
- v0.5.0 and v0.6.0 (shared with OMNISCREEN): REPAIR cap for player Lancers (default 4, pips on the TV card, synced with Foundry's repairs) and DUPLICATE for an enemy already on the board.
- v0.6.1 and v0.6.2: GM control credit at the bottom of the page reads "Created By:" with the PYRIC SEED wordmark only.
- v0.6.3: shark identity done.  Wipe word CIRCLING..., `wipe.pauseMs` 0 and `bonkChance` 0, `hold.blink` false, `C.holdGags` empty (the shark is a plain logo).
- Pyric Seed Software brand kit (guide v1.1) lives in `brand/pyric-seed/`: logo, wordmarks, color tokens, and the TeX Gyre Adventor fonts with their license texts (`GUST-FONT-LICENSE.txt`, `lppl.txt`).  Reference only.  The GM control credit shows only "Created By:" and `assets/pyric-seed-wordmark.png` (brand rule: logo and wordmark never pair).  The logo lives only in the kit (`brand/pyric-seed/assets/Logos/`).

## How to run it

See `README.md`.  For a quick look: `python3 -m http.server` in the repo folder, then open `http://localhost:8000/control.html`.
