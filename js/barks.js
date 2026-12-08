/* OMNISHARK auto chatter lines: what NPCs say when Foundry shows something happen.
   js/chatter-auto.js picks the voice and the trigger, then a line from here at random.
   Numbers (cooldowns, chances) live in js/config.js.  Player-facing words: no em dashes, two spaces after a period.

   Fill-ins, swapped when the line is sent:
     {me}    the speaker's name on the board (P2, TESSA)
     {them}  the unit the line is about
     {frame} that unit's frame or class (GOBLIN, SCOURER)
     {count} how many units on the other side are visible
     {one}   one frame picked from the other side, for first contact
     {cond}  the condition just gained (JAMMED, LOCK ON)
     {wo}    a number picked from autoChatter.workOrderFrom, for <GLITCH> lines

   Voices:
     pirate  swagger, loot, cheap threats
     merc    mercenaries: clipped, professional, contract talk
     horror  creatures: no words.  Growls, clicks, static.
     tac     the party's battle net: tactical callouts only.  It never speaks for a player character.
     ai      a mech's COMP/CON or NHP, speaking to its own pilot or crew
     glitch  <GLITCH>: a placeholder voice, to be written later.

   Triggers: contact (fight starts), newContact (a unit appears mid-fight), hit, taunt (the attacker,
   about the unit it hit), bigHit (a quarter of max HP or more in one go), lowHp (under a quarter),
   structure, heat (into the danger zone), stress (reactor stress lost), meltdown, burn, cond (any other condition),
   kill (the attacker, about the unit it destroyed), allyDown (a friend of the destroyed unit), turn, round. */
(function (root) {
  'use strict';
  var OMS = root.OMS = root.OMS || {};

  OMS.BARKS = {
    pirate: {
      contact: [
        "I count {count} mechs.  One's a {one}.  Dibs on the {one}.",
        "{count} Lancers, boys.  That's {count} reactors worth of scrap.",
        "Eyes up!  {count} contacts, and one of 'em is a {one}.  Watch your six.",
        "Look at that {one}.  I'm gonna mount its head on my cockpit.",
        "Company!  {count} of 'em.  Nobody shoot the cargo.",
        "Lancers on scope.  {count}.  Somebody owes me money if that {one} is real.",
        "Oh good, a {one}.  I've always wanted one of those.  In pieces.",
        "{count} mechs walking in like they own the place.  They don't.  We do.  Today, anyway.",
        "Contact, {count} frames.  Kill the {one} first, it looks expensive.",
        "Heads up, salvage just walked in on its own legs."
      ],
      hit: [
        "Ow!  That's coming out of your pay!",
        "Lucky shot!",
        "You scratched my paint, you son of a bilge rat!",
        "Hey!  I just had that plating stolen!",
        "That all you got?",
        "Taking fire!  Somebody cover me!",
        "Ah, come on, that was my good arm!",
        "Hit!  I'm hit!  It's fine.  It's mostly fine.",
        "You'll pay for that.  Literally.  I'm billing you.",
        "That one stung.  I'm keeping the bullet."
      ],
      taunt: [
        "Yeah!  Take that!",
        "How'd that feel, {them}?",
        "Ha!  Right in the {frame}!",
        "Another dent for the collection!",
        "Hold still, I'm trying to salvage you!",
        "That's a pirate hello, {them}!",
        "Woo!  Somebody mark that one down!",
        "Ding!  Ding!  Ding!",
        "Your insurance doesn't cover me, {them}!",
        "Hit it!  Did you see that?  I hit it!",
        "Don't worry {them}, the next one's free!",
        "Tagged the {frame}!  Pay up!"
      ],
      bigHit: [
        "Gah!  Half my mech just left without me!",
        "Who ordered the big gun?!  Not me!",
        "That's gonna leave a mark.  A big one.  Several marks.",
        "Systems are screaming!  I'm screaming!  Everybody's screaming!",
        "Okay, okay, that one hurt!",
        "There goes my retirement plating!"
      ],
      lowHp: [
        "I'm leaking!  Is that supposed to be on the outside?",
        "Not looking good over here!  Somebody distract them!",
        "Hull's paper thin, cover me!",
        "I'm one hit from a scrap sale!",
        "Gonna need a patch!  And a drink!  Mostly the drink!",
        "Warning lights.  So many warning lights."
      ],
      structure: [
        "Frame's cracking!  Frame's cracking!",
        "Something big just snapped in here!",
        "That's structural!  That's very structural!",
        "Lost a support strut!  Who needs struts?",
        "I can hear the frame groaning, boss!"
      ],
      heat: [
        "It's hot in here!  It's real hot in here!",
        "Heat's spiking!  Venting soon, I swear!",
        "My boots are melting to the pedals!",
        "Running hot!  Running real hot!",
        "Coolant?  We had coolant?  Who sold the coolant?"
      ],
      stress: [
        "Reactor's grumbling!  That's a bad grumble!",
        "Core temp is doing a thing!",
        "Reactor warning!  I'm ignoring it!",
        "That's a scary noise from the back!"
      ],
      meltdown: [
        "My mech's about to blow!  I'm out!  I'm out!",
        "Reactor's going!  Everybody back up!",
        "Oh no.  Oh no no no.  Get clear!",
        "Tell my mother I stole her ship!",
        "She's gonna blow!  Somebody grab my stuff!"
      ],
      burn: [
        "My mech is on fire!",
        "Fire!  Fire!  Why is it always fire?!",
        "I'm burning!  Put me out!  Somebody put me out!",
        "Who brought the flamethrower?!  Oh.  Them.",
        "Cockpit's getting toasty!",
        "Smells like cooked wiring in here!"
      ],
      cond: [
        "{cond}?  Are you kidding me?",
        "They got me with {cond}!  Cheap trick!",
        "Systems say {cond}.  Systems are liars.",
        "Ugh, {cond}.  That's gonna cost extra."
      ],
      kill: [
        "Scrap!  That's mine!  I called it!",
        "Down goes the {frame}!",
        "Bye-bye, {them}!",
        "That's one for the wall!",
        "Strip it!  Strip it before it cools!",
        "Ha!  Who's next?",
        "{them} won't be needing those parts anymore.",
        "Another trophy!  Somebody get a picture!"
      ],
      allyDown: [
        "They got {them}!",
        "{them} is down!  More loot for me, I guess.",
        "Nooo!  {them} owed me money!",
        "{them}'s gone!  Somebody grab their cut!",
        "Man down!  Man very down!",
        "They dropped {them}!  Make 'em pay!"
      ],
      turn: [
        "My turn.  Watch this.",
        "Alright, alright, here I come!",
        "Moving up!  Don't shoot me!",
        "Time to earn my cut.",
        "Let's make some noise!",
        "Watch and learn, boys."
      ],
      round: [
        "Keep pushing!  They're tired!",
        "Nobody stop!  Plunder doesn't take breaks!",
        "Still standing?  Good.  Get 'em."
      ]
    },

    merc: {
      contact: [
        "Contact.  {count} Lancers.  One {one}.",
        "Eyes on {count}.  Flag the {one}.",
        "{count} frames incoming.  Hold formation.",
        "Lancers on scope.  Weapons free on my mark.",
        "{count} contacts.  The {one} is priority.",
        "All units, sound off.  We have company."
      ],
      hit: [
        "Hit.  Still operational.",
        "Taking fire.  Armor holding.",
        "Contact on my hull.  Noted.",
        "Glancing.  Continue.",
        "I felt that.  Adjusting."
      ],
      taunt: [
        "Target hit.",
        "Good effect on {them}.",
        "Round on target.",
        "{frame} is taking damage.  Keep it up.",
        "Confirmed hit on {them}.",
        "That's the contract working."
      ],
      bigHit: [
        "Heavy damage.  Compensating.",
        "Hull breach.  Sealing.",
        "That one went deep.  Still in it.",
        "Major hit.  Don't count me out."
      ],
      lowHp: [
        "Hull critical.  Need cover.",
        "Running on reserves.",
        "I'm compromised.  Watch my flank.",
        "Low integrity.  Pulling back a step."
      ],
      structure: [
        "Structural damage.  Holding.",
        "Frame took a hit.  Still mobile.",
        "Lost a section.  Continuing."
      ],
      heat: [
        "Running hot.  Venting soon.",
        "Heat's high.  Throttling back.",
        "Thermal warning.  Managing it."
      ],
      stress: [
        "Reactor stress.  Within tolerance.  Barely.",
        "Core's straining.  I'll hold.",
        "Reactor flagged.  Ignoring for now."
      ],
      meltdown: [
        "Reactor's critical.  Clear the area.",
        "Core breach.  Get back.",
        "I'm going up.  Finish the job."
      ],
      burn: [
        "Fire on the hull.",
        "I'm burning.  Suppressing.",
        "Incendiary contact.  Cockpit's warm."
      ],
      cond: [
        "{cond}.  Working around it.",
        "Systems report {cond}.  Adapting.",
        "They hit me with {cond}.  Noted."
      ],
      kill: [
        "Target down.",
        "{them} neutralized.",
        "One less.  Next.",
        "{frame} confirmed destroyed.",
        "That's a confirmed kill.  Put it on the invoice."
      ],
      allyDown: [
        "{them} is down.",
        "Lost {them}.  Tighten up.",
        "{them} is out of the fight.  Cover the gap.",
        "Man down.  Make it count."
      ],
      turn: [
        "Moving.",
        "Engaging.",
        "On it.",
        "Advancing.  Cover me."
      ],
      round: [
        "Status check.  Report.",
        "Hold the line.",
        "Stay on contract."
      ]
    },

    // Creatures never speak.  Every trigger is a sound.
    horror: {
      contact: ["*click.  click.  click.*", "hhhhHHHHRRRRRRRR", "*wet static, getting closer*", "kkkkkk-tk-tk-tk", "[a long, low moan through the bulkheads]", "*something breathes in the vents*"],
      hit: ["SKREEEEE", "*hiss*", "grrrrrkk", "*a sound like tearing metal*", "hk.  hk.  hk.", "RRRAAGH"],
      taunt: ["*chittering*", "hhhhhuuuuhh", "*clicks, faster now*", "GRRRRRR", "*a wet crunch*"],
      bigHit: ["SKRRRAAAAAAA", "*a howl that shakes the deck*", "[static burst]", "AAAAAAHHHHHHRRR"],
      lowHp: ["*ragged clicking*", "hhhkk... hhhkk...", "*the static stutters*", "*a low, wounded whine*"],
      structure: ["*cracking chitin*", "KRRRK", "*something snaps, and it keeps coming*"],
      heat: ["*steam and hissing*", "ssssSSSSSS", "*it smells like burnt hair*"],
      stress: ["*a deep, wrong hum*", "mmmmmMMMMMM", "*the static changes key*"],
      meltdown: ["*a rising shriek*", "EEEEEEEEEEEEE", "*every light on the deck flickers*"],
      burn: ["*shrieking, and the smell of burning*", "SKREEE-HHHHSSS", "*it thrashes in the flames*"],
      cond: ["*confused clicking*", "hrrrk?", "*the static goes quiet for a second*"],
      kill: ["*feeding sounds*", "*a satisfied click*", "hhhhhhhhhhhhh", "*silence, then chewing*"],
      allyDown: ["*a mournful wail*", "*clicking, from somewhere else on the ship*", "OOOOOOOOOOOO", "*the static weeps*"],
      turn: ["*click*", "*skitter skitter*", "hrrrrr", "*it moves*"],
      round: ["*the vents rattle*", "*somewhere, something knocks twice*"]
    },

    // The party's battle net.  Callouts about Lancers, never a Lancer's own words.
    tac: {
      contact: [
        "TACNET: {count} HOSTILES ON SCOPE.  ONE {one}.",
        "CONTACT // {count} HOSTILE FRAMES // {one} FLAGGED",
        "WEAPONS FREE // {count} CONTACTS",
        "HOSTILES DETECTED // {count} // PRIORITY TARGET: {one}",
        "THREAT BOARD UPDATED // {count} HOSTILE // WATCH YOUR SIX"
      ],
      newContact: [
        "NEW CONTACT // {them}",
        "TACNET: ADDITIONAL HOSTILE // {frame}",
        "CONTACT ADDED TO BOARD // {them}",
        "MOVEMENT // NEW SIGNATURE: {frame}"
      ],
      hit: ["{them} // HIT TAKEN", "{them} // ARMOR CONTACT", "{them} // DAMAGE REGISTERED"],
      bigHit: ["{them} // HEAVY DAMAGE", "{them} // HULL BREACH DETECTED", "WARNING // {them} TOOK A BIG ONE"],
      lowHp: ["{them} // HULL CRITICAL", "{them} // INTEGRITY BELOW 25%", "{them} NEEDS COVER"],
      structure: ["{them} // STRUCTURE DAMAGE", "{them} // FRAME COMPROMISED", "STRUCTURE ALERT // {them}"],
      heat: ["{them} // DANGER ZONE", "{them} // HEAT CRITICAL", "THERMAL WARNING // {them}"],
      stress: ["{them} // REACTOR STRESS", "{them} // CORE INSTABILITY", "REACTOR ALERT // {them}"],
      meltdown: ["{them} // MELTDOWN IMMINENT // CLEAR THE AREA", "REACTOR CRITICAL // {them} // ALL UNITS BACK OFF"],
      burn: ["{them} // FIRE ON HULL", "{them} IS BURNING", "INCENDIARY // {them}"],
      cond: ["{them} // {cond}", "STATUS // {them}: {cond}"],
      kill: ["HOSTILE DOWN // {them}", "{frame} DESTROYED", "TARGET ELIMINATED // {them}", "SCRATCH ONE {frame}"],
      allyDown: ["{them} // MECH DESTROYED // PILOT STATUS UNKNOWN", "LANCER DOWN // {them}", "{them} // OFFLINE"],
      round: ["TACNET // NEW ROUND", "BOARD REFRESH // HOLD FORMATION", "TACNET // STATUS GREEN... ISH"]
    },

    // A COMP/CON or NHP talking to its own pilot.  {them} is the pilot's mech.
    ai: {
      contact: [
        "{count} hostiles, pilot.  One is a {one}.  Watch your six.",
        "I see {count} contacts.  The {one} worries me.",
        "Threat assessment: {count} frames.  Recommend we start with the {one}.",
        "Hostiles, {count}.  I'll keep count so you don't have to.",
        "Good news, pilot: only {count}.  Bad news: one is a {one}."
      ],
      newContact: [
        "New contact: {them}.  I didn't see that one coming either.",
        "Another one.  {frame}.  Updating the board.",
        "Pilot, new signature.  {frame}."
      ],
      hit: [
        "Hit taken.  Armor held.  Mostly.",
        "That one landed, pilot.",
        "Damage logged.  I'm not mad, just recording it.",
        "We're hit.  Recalculating everything.",
        "Ouch.  I don't feel pain, but ouch."
      ],
      taunt: [
        "Good hit on {them}.",
        "{frame} damaged.  Nice work, pilot.",
        "Confirmed hit.  Logging it for your highlight reel.",
        "Target {them} is hurting."
      ],
      bigHit: [
        "That was a lot of damage, pilot.",
        "Heavy hit.  Rerouting everything I can.",
        "Hull breach.  Please stop letting them do that.",
        "Major damage.  I'm rewriting our odds.  Downward."
      ],
      lowHp: [
        "Pilot, our hull is nearly gone.",
        "Integrity critical.  Suggest not getting hit.",
        "We need cover.  Now would be good.",
        "I'm running out of ways to say we're in trouble."
      ],
      structure: [
        "Structural damage, pilot.  Frame's holding.  For now.",
        "We lost a structure point.  I felt that one in my code.",
        "Frame compromised.  Rerouting load paths."
      ],
      heat: [
        "Heat is in the danger zone, pilot.",
        "We're running hot.  Recommend venting.",
        "Thermal warning.  I'd sweat if I could."
      ],
      stress: [
        "Reactor stress registered.  Please be careful.",
        "The core doesn't like this, pilot.",
        "Reactor instability.  I'm watching it."
      ],
      meltdown: [
        "Pilot, the reactor is going critical.  Eject.  Please eject.",
        "Core breach imminent.  It was an honor.  Mostly.",
        "Meltdown warning.  Get out.  I'll be fine.  Probably."
      ],
      burn: [
        "We're on fire, pilot.",
        "Fire on the hull.  Suppression running.",
        "Burning.  I'm venting what I can."
      ],
      cond: [
        "We're {cond}, pilot.",
        "Status: {cond}.  Working on it.",
        "{cond}.  I don't like it either."
      ],
      kill: [
        "{them} destroyed.  Well done, pilot.",
        "Target down.  Adding it to the tally.",
        "Scratch one {frame}.",
        "Confirmed kill.  I'll update your record."
      ],
      allyDown: [
        "{them} is down, pilot.",
        "We lost {them}.  Stay focused.",
        "{them}'s signal is gone.  I'm sorry."
      ],
      turn: [
        "Your move, pilot.",
        "Systems ready.  Go get them.",
        "Standing by for orders."
      ],
      round: [
        "New round, pilot.  Still with you.",
        "Round complete.  Everything's fine.  Statistically."
      ]
    },

    // <GLITCH>: placeholder lines on the same triggers the old voice used.
    glitch: {
      bigHit: ['<GLITCH>'],
      structure: ['<GLITCH>'],
      meltdown: ['<GLITCH>'],
      kill: ['<GLITCH>']
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
