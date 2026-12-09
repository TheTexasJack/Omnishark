# Changelog

Every version gets an entry here, newest first.  Versions that reach testers also get a Discord release note in `docs/releases/`.

## v0.6.3 (2026-12-09)

- Changed: the last R.O.C.K. traces are gone.  The wipe word is CIRCLING..., and the shark logo swims straight through it with no pause and no bonk.  HOLD shows the logo floating in the corner with no blinking or gags.  The Blackout option reads LOGO FADES AWAY, and the HOLD and HARD CUT tooltips name the shark logo.  Code comments cleaned too.

## v0.6.2 (2026-12-09)

- Changed: the "Created By:" credit at the bottom of the GM control page shows only the words and the PYRIC SEED wordmark again.  The company logo came out, following the brand rule that the logo and the wordmark never sit together.

## v0.6.1 (2026-12-09)

- Changed: the Pyric Seed company logo (the red flaming book with P, S, S, @) now sits next to the PYRIC SEED wordmark in the "Created By:" credit at the bottom of the GM control page.  It never shows on the TV.

## v0.6.0 (2026-12-09)

- New: DUPLICATE in the enemy row of the action panel.  It makes a fresh copy of the selected enemy right after it, with the next free number on the name (REEF STALKER, REEF STALKER 2, REEF STALKER 3).  The copy keeps everything typed by hand (stat block, max values, armor, tier, AI, field overrides) and starts at full HP with no heat, no conditions, unscanned, and not linked to Foundry.

## v0.5.0 (2026-12-08)

- New: REPAIR cap for player Lancers (never enemies or deployables).  Starts at 4 (`repairDefault` in js/config.js).  The action panel has a REPAIR stepper next to STR and a REPAIR box in the MAX row, and the grid has a REPAIR column.  The TV Lancer card shows REPAIR pips to the right of STRUCT.  SAVE SETUP TO FILE keeps it.
- Foundry: the bridge sends a mech's repairs, so a linked Lancer follows Foundry's repair cap, and the stepper writes back when WRITE TO FOUNDRY is on.  Without Foundry the hand-entered numbers work as they are.

## v0.4.6 (2026-12-08)

- Changed: the credit text now reads "Created By:" next to the Pyric Seed wordmark, since the wordmark already spells the name.

## v0.4.5 (2026-12-08)

- New: a small "Created by Pyric Seed Software" credit with the Pyric Seed wordmark at the very bottom of the GM control page.  It never shows on the TV.

## v0.4.4 (2026-12-08)

- New: EDIT IDLE TEXT on the Idle screen card.  One box per Idle word: campaign, company, the three lines under the logo, the tracker title, each step's label, name, and detail, the not-done and done words, the four strip boxes, and the counter label.  A blank box shows the starting word.  Kept by RESET SESSION and saved by SAVE SETUP TO FILE (`state.idle`).
- Changed: the one-item Location dropdown is hidden.  Strip box 1 holds the location now.

## v0.4.3 (2026-12-08)

- Changed: the ship log is now the Mirrorsmoke company log (MIRRORSMOKE OPS): MSMC Detachment 709, payroll, invoices, greyspace contracts, the enlistment fee, quarterly reports, the casualty board, and Dawnline Shore patrols.  Crew chatter drifts in with it.
- New: company voices S. VEY (handler), A. VALE (Mako & Hook legal), K. VASIK (Union ambassador), and the Landsharks crew: CMDR. I. KADE, A. SIER, M. QUILL, and ROOK.  Crew names show in white with a teal badge.
- New: COMPANY NET and LANDSHARKS line banks on the NPC chatter card.
- Changed: the chatter column is titled MIRRORSMOKE NET.
- All lines are original writing.  Lore comes from Nathan and a paraphrase of the core book's Mirrorsmoke entry (p. 411).

## v0.4.2 (2026-12-08)

- Changed: the skin now matches the shark logo.  Every highlight, bar, border, and glow is the logo's teal, and the frame lines and dim labels lean teal too.  Amber and the pink enemy border are unchanged.
- First release note for Jarrett's table: `docs/releases/v0.4.2.md`.

## v0.4.1 (2026-12-08)

- New: SAVE SETUP TO FILE on the Session card downloads the whole GM control as one file: briefs, Lancers, enemies and their typed stats, clocks, counters, chatter, and settings.  LOAD SETUP FROM FILE puts all of it back exactly as saved, on any copy or computer.
- Notes on the Session and brief cards say where things are kept: in this browser only, separately for the GitHub Pages copy and the Foundry copy.

## v0.4.0 (2026-12-08)

- New: WRITE A BRIEF on the Mission brief card of the GM control.  Pick a brief or press NEW BRIEF, then type the title, tag, location, objective, known details, success, and failure.  Each box saves when you leave it, and the TV updates if it is showing that brief.  DELETE removes one.
- Briefs live in the session saved in this browser, and RESET SESSION keeps them.

## v0.3.2 (2026-12-08)

- Idle: MIRRORSMOKE, then LANDSHARKS, on the two lines under the logo name.

## v0.3.1 (2026-12-08)

- The campaign name, THE GLASSHOUSE PROTOCOL, sits beside OMNISHARK in the top bar of every screen.
- Idle: MIRRORSMOKE MERCENARY COMPANY in the centre of the top bar, and LANDSHARKS under the logo.

## v0.3.0 (2026-12-08)

Hand entry for enemies, and the faction names go blank.

- New: a STAT BLOCK box in the action panel for any enemy.  Type its class, template, evasion, e-defense, speed, sensors, save, the four mech skills, weapons, and systems.  Press Enter and the TV card follows.  A lit box is your own value; clear it to go back to the roster or Foundry.  RESET STAT BLOCK clears them all.  Never sent to Foundry.
- Together with MAX (HP, heat, structure, stress), ARMOR, and the name box, every number on an enemy card can now be typed by hand.
- Lancers were already covered: NEW LANCER (BLANK), callsign, mech name, MAX, and ARMOR.
- Changed: the three faction voices are now `<BLANK> (SWAGGER)`, `<BLANK> (PRO)`, and `<BLANK> (SOUNDS)`, and their name tags read `<BLANK>`.  The pirate skull is gone from cards and chatter.

## v0.2.0 (2026-12-08)

Text scrub: the old campaign's words are gone.  `<BLANK>` marks text to write for the new campaign, and `<GLITCH>` marks the old NHP's chatter voice.

- Idle: campaign, ship, the objective tracker (three steps), and the status strip now read `<BLANK>`.  The mechanics stay, ready for new words.
- Briefs: one `<BLANK>` brief.  A brief editor comes in step 5.
- Roster: no party, no encounters, and one blank enemy (`<BLANK> // <BLANK>`) for ADD ENEMY.  NEW LANCER (BLANK) and CONNECT TO FOUNDRY fill the board.
- Chatter: the old faction speakers and the L33T pirate are gone.  Voices are now PIRATE, MERC, CREATURE, TACNET, AI, and `<GLITCH>`.  The old bark banks are one `<GLITCH>` bank.
- Takeovers: the old presets are replaced with blank ones.  The intrusion takeover is now `<GLITCH> INTRUSION`.
- Clocks: the encounter clocks are now two generic `<BLANK>` clocks.
- The smoke test runs its behaviour checks on its own test roster, since the shipped one is empty.
- Still to do: R.O.C.K. wording on HOLD, the wipes, and the Blackout drift (step 3).

## v0.1.0 (2026-12-08)

First snapshot, copied from OMNISCREEN v0.34.0 with no history.

- Kept: control page, TV, Combat HUD, NPC chatter, takeovers, HOLD and the wipes, planetary scans, the mission map engine, and the Foundry bridge.
- Removed: the Adventure idler, BOOTY OR BUST!, the store galaxy map, the REMNANT scan atlas, REMNANT docs and maps, the R.O.C.K. art, the REM and RHANT icons, and the Blinkspace pulse.
- Renamed: the Foundry module id is now `omnishark`, and the sync channel and saved-state keys are `omnishark` too, so OMNISHARK and OMNISCREEN can run side by side in one browser or one Foundry.
- Placeholder: the shark logo, cut from Jarrett's poster, stands where R.O.C.K. stood.
- The mission map starts empty.
- Still to clear: campaign text from the old game (step 2 in `docs/TASKS.md`).
