# Foundry bridge

The bridge lets Foundry feed the Combat HUD.  Press CONNECT TO FOUNDRY and the cards are rebuilt from the scene you have open in Foundry.  From then on the TV follows Foundry by itself: HP, heat, structure, stress, who has acted, whose turn it is, the round, and conditions.  The control page still works the way it always has, and you can switch the feed off at any time.

Status: the bridge came over from OMNISCREEN v0.34.0, where it is tested on Foundry v13 with the Lancer system.  It reads the combat tracker and tokens, and with WRITE TO FOUNDRY on it also writes changes back (see below).

## How it works, in one paragraph

OMNISHARK's pages talk to each other inside one browser, and a browser only lets pages talk when they come from the same address.  So the trick is to let Foundry serve OMNISHARK.  The whole OMNISHARK folder goes into Foundry's `modules` folder.  Foundry then does two things with it: it runs the small bridge script inside your GM tab, and it serves the control and TV pages at `http://localhost:30000/modules/omnishark/`.  Now Foundry, the control page, and the TV all share one address, and the bridge can talk to the control page directly.  No server, no internet, no extra programs.

## What the TV gets, and what it never gets

- **Never sent:** a combatant that is hidden in the combat tracker, or whose token is hidden (the eye toggle).  Its name and numbers never leave Foundry.  Hidden mines and ambushers stay secret.
- **Sent:** every other mech and NPC token on the scene you are looking at in Foundry, in combat or not.  Pilots and deployables are left out, and so is any actor in the **Props** actor folder (or a folder inside it).  Enemy numbers go to the control page, and the TV still shows only what the reveal level allows (CONTACT, LOCKED, SCANNED).  A scan snapshot stays a snapshot until you press LIVE or RE-STAMP.
- If you hide a linked enemy's token in the middle of a fight, its card leaves the TV.  Unhide it and the card comes back.

## Install (once)

Foundry can be open or closed for this part.  You will type a few lines in the Terminal.  Copy each line, paste it with Ctrl+Shift+V, and press Enter.

1. Open the Terminal (the black square icon in the Mint menu, or Ctrl+Alt+T).
2. Go to Foundry's modules folder:

   ```
   cd ~/.local/share/FoundryVTT/Data/modules
   ```

3. Copy OMNISHARK into it.  The last word, `omnishark`, is the folder name, and it has to be exactly that, all lower case:

   ```
   git clone https://github.com/TheTexasJack/Omnishark.git omnishark
   ```

   If the Terminal says `git: command not found`, install git first with `sudo apt install git` (it asks for your password), then run the line again.

   **No Terminal?**  Download https://github.com/TheTexasJack/Omnishark/archive/refs/heads/main.zip, extract it, rename the folder `Omnishark-main` to `omnishark`, and move it into `~/.local/share/FoundryVTT/Data/modules`.  The `.local` folder is hidden in the file manager: press Ctrl+H to see it.

4. Start Foundry if it isn't running, and launch your Lancer world.
5. In Foundry, open **Game Settings** (the gear tab on the right), then **Manage Modules**.  Tick **OMNISHARK Bridge** and press **Save Module Settings**.  Foundry reloads.  If you don't get the **OMNISHARK bridge is on** pop-up, log out and log back in as Gamemaster.

## Every session: open things in this order

The one rule: **Foundry's GM tab, the control page, and the TV window all live in the same browser, at the same address.**  Use `localhost` every time.  `127.0.0.1` or the machine's network address counts as a different address, and the pages won't hear each other.

1. Start Foundry.  If Foundry opens its own app window, leave that window open, because it is the server.  Log out of the GM there (or leave it on the join screen) so it doesn't hold the Gamemaster login.
2. In Firefox (or whichever browser runs OMNISHARK), go to `http://localhost:30000` and log in as **Gamemaster**.
3. In a new tab in the same browser, open:

   ```
   http://localhost:30000/modules/omnishark/control.html
   ```

   Bookmark it.  This replaces the GitHub Pages address on Foundry nights.
4. Press **OPEN TV WINDOW** as usual, drag it to the TV, and press F.
5. On the control page, under **Combat HUD**, the line under the buttons should say **FOUNDRY: CONNECTED**, and Foundry pops up **OMNISHARK: the control page is connected**.

## If it says something else

Foundry tells you what it sees with small pop-ups at the top of its window, and the control page says it in the line under CONNECT TO FOUNDRY.

| You see | What it means | Fix |
| --- | --- | --- |
| Control page: **FOUNDRY: OFF.  This copy of the page can't reach Foundry** | You opened the GitHub Pages copy (or a local copy) | Open `http://localhost:30000/modules/omnishark/control.html` |
| No **OMNISHARK bridge is on** pop-up when Foundry loads the world | The module isn't on | Game Settings, Manage Modules, tick OMNISHARK Bridge, Save.  If it isn't in the list, the folder isn't in `Data/modules`, or it isn't named `omnishark` |
| The pop-up shows, but the control page says **NOT HEARD** | Foundry and the control page are in different browsers or windows (the Foundry app window counts as its own browser), or one uses `127.0.0.1` | Log in as Gamemaster in the same browser as the control page, at `localhost` |
| **CONNECTED** but 0 mechs and NPCs | The scene open in Foundry has no visible mech or NPC tokens | Open the right scene in Foundry, or unhide the tokens you want |
| Control page says **LOST** | The Foundry tab was closed or reloaded | Reopen it.  The TV keeps the last numbers meanwhile |

The control page saves its session separately for each address.  The GitHub Pages copy and the Foundry copy don't share a session, so pick one for the night.

## Test it (dry run checklist)

1. Open a fight scene in Foundry.  Hide one token with the eye toggle.
2. On the control page press **CONNECT TO FOUNDRY**.  It warns: **This will reset all players and enemies to match Foundry.  Continue?**  Press OK.
3. Under the buttons, one chip appears per card: green for the party, red for enemies, each showing **CARD = Foundry token**.  Foundry pops up how many cards follow the scene.  The hidden token must not be there.
4. Press the COMBAT screen button.  The TV header says TACTICAL // LIVE FEED.
5. Change a player mech's HP on its sheet in Foundry.  The TV follows within a few seconds.
6. Add the tokens to the combat tracker and press **Begin Combat**.  Activate a mech.  Its card lights up white and says ACTIVE.  When its activation is spent, it shows ACTED.  The round follows the tracker.
7. Put a condition on a mech in Foundry (Lock On, Slowed, Shredded).  The chip shows on its card.
8. Hide an enemy's token.  Its card leaves the TV.  Unhide it and it comes back.
9. Close the Foundry tab.  Within ten seconds the control page says FOUNDRY: LOST, and the TV keeps the last numbers.  Everything still works by hand.

## How the cards link

Each card on the control page has a FOUNDRY picker:

CONNECT TO FOUNDRY links every card for you.  The picker is for fixing one card by hand, or for an encounter loaded with the LOAD buttons.

- **AUTO** (the start): the card links itself to the first good match by name the next time Foundry talks.  Party cards look for their mech's name and enemy cards look for their class (Assault, Mirage, and so on).  The names live in `js/roster.js` under `foundry`.
- **NONE (by hand):** Foundry never touches this card.
- **A token's name:** the card follows that token.  Player mechs stay linked across scenes.

A linked card takes from Foundry: HP, heat, structure, stress, their maximums (unless you set your own MAX), TEMP HP (overshield), ACTED, the active turn, DESTROYED (defeated in the tracker), the round, and conditions.  You still own reveal levels, LOCK ON, PANOPTICON, LIVE, intel, and field overrides.

## Writing back to Foundry

The **WRITE TO FOUNDRY** button sits next to FOUNDRY FEED (ON by default).  While it's ON, these changes on a linked unit are made in Foundry too: HP, heat, structure, and stress (the +/- buttons), TEMP HP (the sheet's overshield, v0.29.0), conditions (including LOCK ON), and ACTED (sets the combatant's activations to 0, or back to full).  The grid shows the change at once, and Foundry's next snapshot agrees.  Foundry shows its usual floating numbers on the token.

OMNISHARK-only things never go to Foundry: reveal level, PANOPTICON, LIVE, RE-STAMP, intel, rename (callsign and mech), AI name, MAX, ARMOR, elevation (EL), the P light, field overrides, the STAT BLOCK, the <BLANK> toggle, DESTROYED, and HIDE FROM TV.  Deployables added with ADD TO PARTY live only in OMNISHARK too.

Turn it OFF and Foundry is the only source again: a number you change on the control page is put back by Foundry within a few seconds.  To run one card by hand, set its picker to NONE.

The bridge only changes a token it would send anyway: on the scene you have open, visible, and outside the Props folder.  Numbers stay between 0 and their max.

**Test it:** select a player mech in the grid, press HP - twice.  Its sheet in Foundry drops by 2 and the token shows -2 HP.  Press JAMMED: the Jammed icon appears on the token.  Remove it in Foundry: the chip goes away on the control page.  Turn WRITE TO FOUNDRY off and press HP -: Foundry puts it back within a few seconds.

CONNECT TO FOUNDRY gives party mechs their callsign when the name matches a roster entry in `js/roster.js`.  A mech or NPC the roster doesn't know still gets a card, named after its token, with the numbers and stat block Foundry sends.

## Auto chatter

The bridge also lets OMNISHARK react to what happens in Foundry.  The switch is on the NPC chatter card: **AUTO CHATTER: ASK / AUTO / OFF**.

- **ASK** (the default): each line waits in a short list under the switch.  **SEND** puts it on the TV, **SWAP** picks another line for the same moment, **X** drops it.  Waiting lines leave on their own after a minute.
- **AUTO**: lines go straight to the TV, at most one every 10 seconds.
- **OFF**: nothing.

Who talks depends on the Foundry actor folder: a folder name with Pirate gets the pirate voice, Merc gets the mercenary voice, and Horror or Creature gets the creature sounds.  Any other enemy uses the pirate voice.  Party mechs get TACNET callouts, or their AI's voice when they have one.  Deployables and Props never talk.  A unit with the Invisible or Hidden status never talks and is never mentioned.

**Burn.**  A burn line fires when the Burn number on the mech or NPC sheet goes up (roll Burn damage and apply it from the chat card, or type a number in the sheet's Burn box), or when the Burn status icon is switched on.

**AI names.**  Pick a unit in the grid.  The AI row in the action panel shows what Foundry found on the sheet.  AUTO trusts that; HAS AI and NO AI override it.  Type a name to have the AI's lines signed with it.  A roster Lancer can carry a default AI name in `js/roster.js`.

## Switching it off

- **One card:** set its picker to NONE.
- **Everything:** press **FOUNDRY FEED: ON** to turn it OFF.  The board stays as it is and everything is by hand again.
- **No Foundry at all:** use the GitHub Pages address, exactly like before.

## Updating

When OMNISHARK changes:

```
cd ~/.local/share/FoundryVTT/Data/modules/omnishark
git pull
```

Then press F5 in the Foundry tab.  The control page shows UPDATE READY on its own, and the TV follows.  (If you used the ZIP, download and replace the folder instead.)

## Moving to the laptop

The module lives in Foundry's Data folder, so copying the Data folder to the laptop copies the bridge too.  Same steps on the laptop: Foundry GM, control page, and TV window, all in one browser, at `http://localhost:30000`.  Full table setup (laptop, TV, Cheese Block, network): [TABLE-RIG.md](TABLE-RIG.md).

## For developers

- `module.json` at the repo root makes the whole repo a Foundry module with the id `omnishark`.  `tools/stamp.js` keeps its version equal to `OMS.VERSION`.
- `foundry/bridge.js` runs in the GM's Foundry tab only.  It posts `{ type: 'foundry', data: snapshot }` (v3: every visible mech and NPC token on `canvas.scene`, with tracker details, the name of any item with the AI tag, and the actor's folder path) on the `omnishark` BroadcastChannel after any combat, actor, token, or effect change, and whenever the control page asks with `foundry?` (every `foundry.pingMs`).  It shows a Foundry pop-up on load, on the first `foundry?`, and on `foundry-linked` (sent by CONNECT).
- `js/foundry-feed.js` merges a snapshot into `state.combat` on the control page.  The TV still hears only the control page.
- `js/chatter-auto.js` compares each snapshot with the one before it, turns the differences into events, and picks a line from `js/barks.js`.  A scene change or the first snapshot never makes a line.
- Lancer data paths (system 3.1.3): `actor.system.hp`, `heat`, `structure`, `stress` as `{ value, max }`; `combatant.system.activations`; status ids in `actor.statuses`.  The id to chip map is `foundryConditions` in `js/content.js`.

## Burn

Lancer's default status icons have no Burn icon, so the bridge adds one to Foundry's token status menu: **Burning**, with Foundry's fire icon.  The Burn number on the sheet is what counts, and the icon follows it.

1. A mech or NPC takes Burn: open its sheet and raise the **Burn** number (or let an attack roll add it).
2. The Burning icon appears on the token by itself, and BURN shows on the grid and the TV.
3. At the end of its turn, make the Burn check as usual.  If it passes, set Burn back to 0.  The icon goes away by itself.

On the control page, the BURN button on a linked unit sets the Burn number too: ON makes it at least 1, OFF sets it to 0.  If you tick the Burning icon by hand in Foundry while Burn is 0, the bridge takes it off again, because the number wins.

## Destroyed

A unit counts as destroyed when the tracker has it defeated, when it has **Down and Out** (Lancer's defeated marker), or when its structure is 0.  DESTROYED on the control page sets or clears Down and Out in Foundry on a linked enemy.

An NPC at 0 HP isn't destroyed by itself: in Lancer, 0 HP costs a structure, and the NPC is destroyed when structure runs out.

