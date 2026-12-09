# OMNISHARK: notes for Claude (v0.1, 2026-12-08)

The wall-TV screen for Jarrett's Lancer campaign, The Glasshouse Protocol (team LANDSHARKS, Mirrorsmoke Mercenary Company).  A copy of OMNISCREEN with that campaign's content removed.  No build step.  Nathan builds it; Jarrett runs it at his table.

**Start every session here:** read [docs/HANDOFF.md](docs/HANDOFF.md), then [docs/TASKS.md](docs/TASKS.md), then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for code.  **Foundry install and bridge:** [docs/FOUNDRY.md](docs/FOUNDRY.md).

## Rules

- **Small steps, approval at each.**  Show Nathan a screenshot or short video before anything big goes live.
- **Commit straight to `main`.**  No branches or pull requests (Nathan, 2026-12-08).  Pull before starting.
- **Every code change:** bump `OMS.VERSION` in `js/config.js`, run `node tools/stamp.js`, add a `CHANGELOG.md` entry, run `node tools/smoke-test.js`, then commit and push.  Keep the docs current.
- **Release notes:** every version that reaches testers or players gets a Discord release note, written in the same change as the version bump and saved in `docs/releases/v<X.Y.Z>.md`.  Under 2000 characters.  Sections: New, Changed, Fixed, Known issues, How to update (leave out empty ones).  Plain words for players, no file names.  Hand it to Nathan to post; never post it yourself.
- **Every number lives in `js/config.js`.  Every word lives in `js/content.js`.**
- Ideas are drafts until Nathan approves them.  He wants honest pushback, and his words followed exactly.
- Doc-only changes skip the version, stamp, and smoke-test steps.

## Identity

- The shark logo is a plain logo.  It has no personality and never speaks (R.O.C.K. was an NHP; the shark is not).
- The Foundry module id is `omnishark`, and the sync channel and storage keys say `omnishark`.  Never change them back: OMNISCREEN uses `omniscreen`, and both can run in one browser or one Foundry.
- Nothing from REMNANT (Nathan's campaign) belongs here: no REMNANT, REM, RHANT, R.O.C.K., Proxima, Deimos, Hell's Kraven, Hitchhikers, or the pirate cast.

## Writing rules for prose (docs, READMEs, player-facing text)

- No em dashes.  Use a colon, a comma, or a new sentence.
- Two spaces after a period.
- No contrastive negation ("Not X, it's Y").
- Plain English.  Other GMs read these docs, and some are not developers.

## Sister projects

- [TheTexasJack/OmniScreen](https://github.com/TheTexasJack/OmniScreen): the parent.  Read it for conventions and fixes worth porting.  Do not edit it from work in this repo.

**Dual copies.**  OMNISHARK and OMNISCREEN are two copies of the same engine, each set up for one table: OMNISHARK for Jarrett's Landsharks table, OMNISCREEN for Nathan's own table.  Keep the shared code aligned, so the two differ only in skin and campaign content.  When a change touches shared mechanics in either copy, consider it for the other one too, and note it in that repo's TASKS.md.

**Planned from OMNISCREEN.**  The phone interface, local server, dice roller, and Burn stack work is planned in OMNISCREEN's [docs/PLAN-PHONE.md](https://github.com/TheTexasJack/OmniScreen/blob/main/docs/PLAN-PHONE.md).  It gets built and tested in OMNISCREEN first, then ported here as Phase 4.  Don't start it here on its own.
- [TheTexasJack/omnislate](https://github.com/TheTexasJack/omnislate): source of the planetary scan worlds.  Read only.

## Safety

- This repo is **public**.  Never commit passwords, keys, or private links.
- GM secrets are fine here.  Public access is intentional.

## Lancer Third Party License

OMNISHARK follows the Lancer Third Party License (`docs/LICENSE-LANCER-TPL.md`).

- Lancer mechanics, names, locations, characters, factions, and equipment are fine.
- Never commit Massif Press art or text, including scans or screenshots of book pages.  Cite book and page instead.
- No official Lancer or Massif Press logos.  The LANCER wordmark on Jarrett's poster stays out of the repo.  The only allowed mark is the "powered by lancer" third party asset.
- Keep the acknowledgement and "Lancer is copyright Massif Press" in `README.md`.
