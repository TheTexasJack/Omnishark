# Handoff

*Updated 8 December 2026, v0.1.0.*

## Where things stand

- v0.1.0 is a clean snapshot of OMNISCREEN v0.34.0 with no history.  The engine is unchanged: control page, TV, Combat HUD, NPC chatter, takeovers, HOLD and wipes, planetary scans, mission map engine, Foundry bridge.
- Gone for good: Adventure idler, BOOTY OR BUST!, galaxy map, REMNANT scan atlas and maps, R.O.C.K. art, REM and RHANT icons, Blinkspace pulse.
- The shark logo (cut from Jarrett's poster, `assets/shark-logo.png`) stands in R.O.C.K.'s image slots.  It is soft when blown up.  A clean PNG with transparency, or an SVG, from Jarrett would fix that.
- Campaign text from REMNANT is still in `js/content.js`, `js/roster.js`, `js/barks.js`, `js/chatter-auto.js`, `js/config.js` (session block), and the CSS faction colours.  That is step 2.

## How to run it

See `README.md`.  For a quick look: `python3 -m http.server` in the repo folder, then open `http://localhost:8000/control.html`.
