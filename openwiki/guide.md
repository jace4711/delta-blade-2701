---
type: "Reference"
title: "Last Strike"
description: "Install, play, host and test the game."
tags: [game, guide]
openwiki_generated: true
sources:
  - id: openwiki-source-0082cf869525abcd5a68d595
    resource: repo://.github/workflows/game.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-9f25b4f413c17f24b66e2a24
    resource: repo://bots/adaptation.blood
  - id: openwiki-source-c558d5b3b095bffb211e026c
    resource: repo://bots/ahead.blood
  - id: openwiki-source-96f934a8ae2be1886c93fa7d
    resource: repo://bots/ai.blood
  - id: openwiki-source-9594c7c34ccbf1b197f2711d
    resource: repo://bots/bots.blood
  - id: openwiki-source-6e62e5ad20aad2c768012209
    resource: repo://bots/weights.blood
  - id: openwiki-source-708c6480a89ef81fab53a2c5
    resource: repo://game/art.blood
  - id: openwiki-source-245683440816df339a9f8fcd
    resource: repo://game/awards.blood
  - id: openwiki-source-1f3f1df9f804f8256a1fea73
    resource: repo://game/game.blood
  - id: openwiki-source-c9f6ced0fe511f469050c05f
    resource: repo://game/land.blood
  - id: openwiki-source-0025c26293a652a03c445a94
    resource: repo://game/pen.blood
  - id: openwiki-source-920c0a7b9e5d47dbed9cb170
    resource: repo://game/play.blood
  - id: openwiki-source-0395079cc8149f52926017e8
    resource: repo://game/quest.blood
  - id: openwiki-source-005ae9de50bc9309fab5ea55
    resource: repo://game/rating.blood
  - id: openwiki-source-7ac14828c6a22600323dc232
    resource: repo://game/robot.blood
  - id: openwiki-source-d1e452b189844b2922aace60
    resource: repo://game/rollback.blood
  - id: openwiki-source-b28be15855a4c8c140eec4bf
    resource: repo://game/saves.blood
  - id: openwiki-source-8c4945d690283acdcbf4c382
    resource: repo://game/screens.blood
  - id: openwiki-source-41de62fb6b1b80dfbb4aae62
    resource: repo://game/settings.blood
  - id: openwiki-source-ac47629f1087a6d02f6576be
    resource: repo://headless/headless.blood
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-87cd461bb819b2daf28bb2be
    resource: repo://sim/arenas.blood
  - id: openwiki-source-2a927ab423cdaa0ffd6f1fbb
    resource: repo://sim/levels.blood
  - id: openwiki-source-da147929d89b65e96b326eaf
    resource: repo://sim/quest.blood
  - id: openwiki-source-13987881d311d7955917c862
    resource: repo://sim/rules_tests.blood
  - id: openwiki-source-850538979786c24090fa7bbc
    resource: repo://sim/state.blood
  - id: openwiki-source-cdb4ad49dad95967ca27867e
    resource: repo://sim/step.blood
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
  - id: openwiki-source-d709ccce813c7831136056e1
    resource: repo://tools/ahead.mjs
  - id: openwiki-source-224ea2bdcad01cb7396c4f33
    resource: repo://tools/ai-bench.mjs
  - id: openwiki-source-dbf1ad606a31ec06b3648a11
    resource: repo://tools/browser-test.mjs
  - id: openwiki-source-b8ad925ff8608957375ba38a
    resource: repo://tools/build.mjs
  - id: openwiki-source-ac0ae85e5ba0b4b4a7e0aa8b
    resource: repo://tools/direct-browser.mjs
  - id: openwiki-source-4823faee21a18ff599098408
    resource: repo://tools/lan.test.mjs
  - id: openwiki-source-d481a77ba38e6a8bf3ce56b8
    resource: repo://tools/matches.mjs
  - id: openwiki-source-feee9bf33b125a7ac86ddb0c
    resource: repo://tools/train.mjs
  - id: openwiki-source-0e9061c0550ceeed2cb5e23b
    resource: repo://web/index.html
  - id: openwiki-source-fe4ab5066d891f36f5924b2a
    resource: repo://web/lan.js
  - id: openwiki-source-6bd55789d9525d96ad868f5f
    resource: repo://web/main.js
  - id: openwiki-source-dc4c807ba047d15bd25d3b0a
    resource: repo://web/match.js
  - id: openwiki-source-21f38f2a50210722e59074f7
    resource: repo://web/peer.js
  - id: openwiki-source-338ac318e7229dd28bb325b1
    resource: repo://web/rollback.js
  - id: openwiki-source-55fda30940be7cce5ed66b76
    resource: repo://web/skill.js
  - id: openwiki-source-8b95e9faadf928f59610b4cb
    resource: repo://web/touch.js
generated: { by: "codex", at: "2027-01-01T02:58:34.969Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T02:58:34.969Z
---

# Last Strike

Choose **Campaign** for the levels, or **Play** for arena combat. Open the [map atlas](maps/atlas.md) for routes, spawns and hazard timing.
The arena uses [Blood](https://github.com/anomalyco/blood) and Playlet. In the default mode,
two slashes or six shuriken destroy a robot. The last survivor wins the round. Every kill is a point, also if you die later in the round. Whoever dies without being killed by somebody, in a pit or a beam, loses a point, but never goes below zero.
To win the match you need enough points **and** a won round: five with two fighters, ten with three and fifteen with four or more. Teams and Respawn stay at the five. Points stop at the goal, and then the next round you win ends the match.
That is **Auto**, and the settings change it to any number from 1 to 15.

**Game Options**, above the arenas, holds everything about how a match is played. T opens it on a keyboard, LB or X on a gamepad, or go up from the top row. There are **Teams** and who is in which, **Respawn**, the **points or kills** it takes, **Put sword down**, **Call sword back** and its **recall speed** (50 to 400%), **Jetpack recharge** (50 to 400%), one or two **Extra swords** on the back, **Health** up to five times as much, and the **Game speed** (50 to 200%). **Portals** and **Spikes and lava** can be switched off: then there is solid floor or wall in their place, also in the arenas that come later with a new map every round, and the trams that only crossed those pits are gone. Teams with respawn is team deathmatch. With more health a thrown sword or a down attack takes one health of the usual size, and falls and beams still destroy a robot at once. The choices are remembered on this device. A match with a changed speed, recharge, recall, health or number of swords, or without portals or pits, does not count for the skill rating, and in an online room everything starts as usual.

- **Last one standing:** everyone alone.
- **Teams:** the last team wins the round, and the points of a team count together. Teammates cannot hurt each other. People begin as a team against the bots. Click a fighter to move it to the other team, in any numbers. The first seat always stays in team 1 if it is taken.
- **Deathmatch:** robots come back after 1.5 seconds with a new sword. There are no rounds. The first to four kills for each point of the setting wins, so 20 kills with the normal setting of 5.
- **Team deathmatch:** the same in teams, and the kills of a team count together.

Below the arenas you can choose a new one for every round. [Generated maps](maps/arenas/generated-arenas.md) combine 4 floors × 4 low layouts × 3 middle layouts × 5 features. Of the 240 combinations, the game uses IDs 16 through 254 (254 − 16 + 1 = 239). They are best for two to four players. 84 of them have portals.

**Lava and spikes** fill every pit where a fall destroys you.

**Portals** glow in bright colours, and both ends have the same colour. Fall into one at the bottom and you drop in from the top, or walk out through a wall and come in on the other side. Swords and shuriken go through too, and with the jetpack you can also leave at the top. A platform or a pillar always stops you before you can go around in circles. **Gateway** (small) and **Rift** (big) are built around them. A pit that does not glow still destroys you.

Online the host chooses, and everyone sees it.

## Install, build and start

On 64-bit Windows 10 or 11, install [Node.js](https://nodejs.org) 24 or newer. In PowerShell:

```powershell
winget install --id OpenJS.NodeJS.LTS -e
```

Then, in the folder of the game, **build** it:

```powershell
npm ci --ignore-scripts
npm run build
```

The first build downloads Blood and the other tools into the folder `.tools`, checks that they arrived
unchanged, and takes a few minutes. Nothing is installed anywhere else. Later builds take seconds.

**Start** it, and open the address that it prints, usually http://localhost:8080:

```powershell
npm start
```

On a Mac with Apple Silicon, run `nix develop` first, which brings the tools (see `flake.nix`).

The finished game is the folder `build/web`. It is only files, so any web host can show it. Opening
`index.html` with a double click does not work, because browsers want a web server for this.

## Campaign

Seven levels that scroll from left to right, with the same moves and rules as the arena: **Sakura Valley**, **Lantern Rooftops**, **Moonlit Shrine**, **Sky Castle**, **Ember Forge**, **Iron Colossus** and **River of Souls**.
See the [campaign maps](maps/atlas.md#campaign) for every enemy, pickup and checkpoint of the first six levels. Highlight an unlocked level to follow the trail of the stolen valley bell. Each clear screen tells the next part of the story.

Under **Saves**, you can keep copies of your main autosave in 14 manual slots. Loading a copy or starting a new game replaces the main autosave after confirmation.

Finishing a level opens the next one. The browser keeps your best time and fewest deaths.

You begin with only your sword. Golden scrolls teach the rest: the dive in level 1, throwing the sword in level 2, shuriken and putting the sword down in level 3, and the jetpack in level 4. Levels 5 to 7 begin with every move. The jetpack has half of the usual fuel. Collect blue cells in the air to refill it. They return when all surviving players are grounded. When you find a scroll, the fight stops and shows the new move and its buttons until you press one. Then it is your turn: the screen lists the steps, a gold line closes the way, and no enemy comes, moves or hurts you until you have made the move. In co-op every player has to make it, but not the bots. Nobody gets past a scroll without taking it.
**Put the sword down** with H, ; or Y on a gamepad, and press it again next to the sword to take it back. Without the sword, attack throws shuriken.

**Call your sword back.** When you have no sword, stand still and hold the same button. The sword flies back through everything: in 1.5 seconds if it is close, and in 4 seconds from the other side of the picture or farther. If you let go or run, it waits in the air and goes on from there when you call again. In the campaign even a sword that fell into a pit comes back, and the skill **Sword magnet** makes the wait 17, 34 or 51% shorter. In arena matches this is off unless you choose **Call sword** above the arenas. There you can call only your own sword, and others can grab it on the way.

**A thrown sword falls** after about three quarters of the picture, and stays where it lands. Guards, Shield monks, Ambushers and Duelists can drop swords. The chance starts at 30% and rises to 60% when an unarmed player has no sword nearby. Crossing either middle checkpoint unarmed replaces your old sword unless you deliberately set it down less than 200 horizontal units away.

### Campaign enemies and bosses

![Thirteen of the 15 campaign foes, from the red-scarfed Guard to the Iron Shogun](art/campaign/roster.png)

Choose a foe for its concept art, encounters, battle scene, move animations and transparent pose sheet. The health columns count damage points. An ordinary slash deals 3, a shuriken 1, and a thrown sword or plunge up to 6 before bonuses.

| Foe | Solo | Co-op | What to watch for |
| --- | ---: | ---: | --- |
| [Guard](art/campaign/guard/README.md) | 3 | 3 | Cut once. From level 2 the red-scarfed swordsman can feint. |
| [Shield monk](art/campaign/shield-monk/README.md) | 3 | 3 | Get behind the shield or stop the swing, then cut. |
| [Archer](art/campaign/archer/README.md) | 1 | 1 | Slash the horizontal arrow back at the bow. |
| [Ambusher](art/campaign/ambusher/README.md) | 6 | 6 | Check shaking cover overhead and behind you. |
| [Star thrower](art/campaign/star-thrower/README.md) | 2 | 2 | Stay low until all three stars pass. |
| [Oni captain](art/campaign/oni-captain/README.md) | 12 | 18 | Stop the club and watch for a leap into a plunge. |
| [Lancer](art/campaign/lancer/README.md) | 6 | 6 | The spear levels out as the fighter rushes forward. |
| [Duelist](art/campaign/duelist/README.md) | 6 | 6 | Block the counter and cut again for double damage. |
| [Tengu](art/campaign/tengu/README.md) | 3 | 3 | Change direction after takeoff or slash into the swoop. |
| [Lantern ghost](art/campaign/lantern-ghost/README.md) | 2 | 2 | Move out from under the eye when the paper brightens. |
| [Kite archer](art/campaign/kite-archer/README.md) | 2 | 2 | Follow the bow beneath the kite and return the arrow. |
| Healer (from level 3) | 3 | 3 | It carries a green staff, keeps away and never strikes. Light runs from its staff to the foe it mends. Cut it down first. |
| Shield breaker (from level 4) | 9 | 9 | A violet area and **DODGE** show where its hammer comes down. Nothing stops it. Jump or step back, then cut while the hammer is stuck: every cut counts twice for almost a second. |
| Bomb thrower (from level 5) | 3 | 3 | Its bomb flies in an arc and goes off where it lands. Strike it back at the thrower, or get away from it. |
| [Smith](art/campaign/smith/README.md) | 6 | 6 | Stop the hammer up close. Jump over or cut the ground fire at range. |
| [Iron Shogun](art/campaign/iron-shogun/README.md) | 36 | 54 | Watch the wheel. Red flames signal the second phase. |
| Skeleton | 3 | 3 | Falls apart when cut and gets up after about three seconds. Strike the bones, or beat it at once with a thrown sword or a dive. |
| Dokuro | 42 | 63 | Falls apart at two marks, calls skeletons and comes back behind you. |

**Read the warning.** The light turns white near the end of the windup. Level 1 adds a thin ring. Later levels shorten the base warning and the pause between attacks. From level 2 the Guard, Duelist and Ambusher can cancel a warning. Wait for the swing before committing.

**Block and counter.** Face an incoming blow and press Attack just before it lands. The block stops the blow. Press Attack again while the gold diamonds circle the enemy to deal double damage. A follow-up slash deals 3 × 2 = 6. The opening lasts 50 ÷ 60 ≈ 0.83 seconds for most foes and 38 ÷ 60 ≈ 0.63 seconds for the Iron Shogun. A slash returns an arrow but breaks a shuriken.

**Check cover.** Look for eyes, a foot or a blade in a thicket, heap, tree or chimney. Occupied hiding places change between attempts. Some enemies wait until you pass. Cut an occupied spot before the foe emerges to defeat it in one hit.

**Watch the lantern.** A lantern marks a patrol role that several foes can fill. Crouch in tall grass or a thicket and slip past, or land one hit before the patrol notices you. A spotted player can draw nearby patrols into the fight.

**Thrown swords.** Now and then a Guard, Ambusher, Duelist or Skeleton throws its sword. Before it does, a **!** stands over its head, and a row of lights fills up along the way the sword will fly, for a little under a second. Slash the sword away, jump over it, or lose one heart. The foe then has no sword and cannot hurt you with one. It runs to the closest sword on the ground, which can be yours, and draws a new one after about four seconds if it finds none. It leaves a sword alone that you put down on purpose.

**The final hall.** The Iron Shogun dashes in close and sends ground fire from farther away. Its health bar turns gold during a stagger. At half health or less it stops parrying, leaps at you and adds a second wave and a forward arrow to its slam. Defeat it to clear the remaining foes and enemy projectiles and open the last gate.

**The last arena.** The last gate of level 7 leads into an arena with the platforms of a four-player map. First you fight Dokuro alone. Then its fighters come in three waves: two hard ones, a hard one and an expert, and two experts. On Easy and Hard these bots are one step weaker or stronger. They are the bots of the arena, with jetpacks, stars and thrown swords. Last, Dokuro comes back with two thirds of its health, and hard and expert fighters keep coming about three seconds apart, at most three at a time, until you beat it. One more fighter comes in each wave for every player after the first. Each stage you win gives some health back. If everybody falls, the same stage or wave begins again with full health.

**The boss alone.** Once you have finished level 7, **Boss fight** stands below it in the campaign menu. It starts right in the last arena with your skills. It gives no skill points and does not change your best time. Online it is there when the host has finished level 7.

**The river.** A dive onto Dokuro hurts only half as much unless it staggers after a block, and it then slips away and comes back on your other side with its blow raised. Dokuro waits behind the last gate of level 7. It dashes in with its sword up close and throws bones from farther away, which you can strike back. Each time it loses a third of its health it falls apart, nothing hurts it for about two seconds, skeletons get up, and it comes back on your other side with its next blow already raised. After that it throws three bones at once. Whoever finishes all seven levels can play as Dokuro.

### Campaign progress and co-op

**Skill points** come after every level: 2 for finishing it, 2 more the first time and 1 more without a death. A level gives 10 points at most, and the campaign screen shows how many of them you have. Press Right on a level, or click its points, to see how to get the rest. Spend them under SKILLS on the campaign screen: hearts from foes come more often, faster legs, a faster hand and a bigger jetpack tank, three steps each for 2, 3 and 4 points. A slash in the campaign is possible every 0.9 seconds, and a faster hand brings that down to 0.75, 0.6 and 0.45 (in a match it is 0.58 for everybody). A block lets you slash again at once. Each step of faster legs makes you run 6% faster. **Quick revive** (2, 3 and 4 points) helps a fallen partner up in 1.3, 1 and 0.8 seconds instead of 2. **Sword magnet** brings a called sword back sooner, also in three steps for 2, 3 and 4 points. One extra heart costs 10, and so does a spare sword that you carry on your back: throw one and you still have the other. You can take all points back at any time. Each tree gets the full number of points earned in this campaign. If the host earned 12 and spent 2, Player 1 has 10 left and Player 2 still has 12 to spend. Taking points back affects only the selected player.

**Two newer skills.** **Second Wind** costs 10 points: once in each level, when you lose your last heart, you get back up with one heart and nothing hurts you for a moment. **Long Blade** has three steps for 2, 3 and 4 points, and each one makes your slash reach about a tenth farther.

**All four trees belong to the campaign save.** Older saves keep the skills they have and give the other players all earned points unspent. When playing alone, open **Skills** and press Left or Right, or click the switch above the list, to edit any tree. In local co-op, highlight **Skills** and press your own attack button to open your side of the screen. Everyone can choose at the same time: attack learns, and throw closes your side.

You have three hearts. A pit costs one. Hearts lie in a few places, and foes seldom drop one. The red gates are checkpoints, one of them right before the hall of the Iron Shogun, and you can run through them with foes behind you. Only the last gate of a level stays shut while somebody is after you.

**Campaign** first opens a page for the difficulty and the players. **Choose a Level** leads on to the levels, and Back leads here again. **Difficulty** is the first line: **Easy**, **Medium** or **Hard**. Click one, or press Left or Right. Easy gives you more time before every blow, weaker bosses and more hearts. Hard gives less time, tougher bosses and fewer hearts. You can change it between levels, and all three share the same progress, points and best times.

**Up to four play together**, people and bots. On the page before the levels, Right adds a local player or a bot and Left removes one. **Play Online** opens a room for others.

**Bot teammates:** choose **Add a bot**, up to three. They stay close to you, fight whoever comes, help you up when you fall, and never run ahead or wake a guard. They use Player 1's skills and get better with the difficulty. Foes count two bots as one player. If a bot is left behind, it appears next to you. A person who joins a full team takes the place of a bot.

For **local co-op**, go to **Local Players** and press Right. Have your partner press A or attack on another gamepad, or attack on the other half of the keyboard. The third and the fourth player join the same way. Throw leaves again. On the campaign screen each player chooses a fighter and a color: **Y** and **LB / RB** on a gamepad, **C** and **V** on the left half of the keyboard, **N** and **M** on the right half, or a click on the player's card. To help a fallen partner up, crouch next to them for two seconds: they come back with one heart. At the next gate they come back as well.

Co-op has more foes, and harder ones, but not faster ones. One of three foes who come for you brings somebody along, sometimes from behind, and a few more hiding places are taken. Most guards and some ambushers are shield monks, lancers or duelists instead. They share the players between them. Each further player brings one more companion, and gives an oni, the Iron Shogun and Dokuro about half of their usual health on top. Nobody extra comes while only one of you stands. Each heart heals only the player who takes it, and nobody with full health can take one. Patrols do not bring anybody along.

For **online co-op**, choose **Invite Online** and share the private link or room code with up to three friends. On LAN, the host checks **Campaign co-op** in the lobby once two to four people are present with no bots. When everybody locks in their fighters, the host goes straight to their unlocked levels.

Online, both are above the levels: the host presses Left to add bots to the free places, and chooses the difficulty.

The host saves progress and everybody's skills. The guests' personal campaigns stay untouched. Between levels the host can select **Skills** for themselves, and each guest can press Enter or gamepad A, or click **Skills**, for their own. Only one player edits at a time. Close the menu before starting a level. Confirmed purchases stay in the host’s autosave if a guest leaves. Every player can dismiss a scroll with an action button. If a guest leaves, the others go on. If the host leaves, everybody returns to arena selection.

## Play

New here? Open **How to Play / Tutorial** and choose **Tutorial** (Enter, or A on a gamepad). It teaches nine moves, one after the other, against a robot that stands still, and goes on as soon as you have made each one. You cannot lose. Esc or Start pauses, and lets you leave.

Choose PLAY, let everyone press their attack button to join, and choose an arena. Bots can fill the other places.
Slot 1 is reserved for a human. Click **Disable** to sit out, then click the card to play again with the same fighter. You can also select the disabled card and press Up or Down. Bots can use slots 2–8.

Whatever you choose PLAY with is player 1. To change to a controller on the join screen, press A, X or Start on it: it takes player 1 unless someone pressed the keyboard attack key on the join screen. If you play alone, you can also change between keyboard and controller during a fight.
On the join screen, highlight a player or bot with Left or Right and press Space or gamepad Y to switch between Oni, Kitsune, Kage, Shogun, Raijin and Dokuro. Online, choose your fighter before the host selects an arena. Dokuro is locked until you finish all seven campaign levels in this browser. This also counts for bots and online.
Space or Start on the title begins a fight against one bot at once.

On an empty local seat in slots 2–8, press Up once for Ghost, twice for AI or three times for Impossible. The scripted bots use nine signed bytes for slash timing, spacing and defense. They can use Down + Melee to plunge when a fighter is directly below and there is solid ground beneath them.

With two or more human players, each CPU learns how far away you swing, how often you use ranged attacks, and how you dodge or parry. It tracks each human separately. Scripted CPUs start fresh each match. When you play solo, only AI learns your habits. Its neural network uses them to adjust how it approaches you, when it swings and how often it throws. No bot learns habits from another bot.

With multiple humans, the CPU adjusts attack timing and defense toward a target share of rounds against you. Easy aims for 20%, Medium 50%, Hard 80%, Expert 90%, Impossible and AI 100% and Ghost 50%. Only rounds won by you or that CPU count toward the pair’s score. Results depend on how you play, and even Impossible can lose.

In private and LAN arena rooms, the host sets **CPU difficulty** for the room. It defaults to Medium. Choose 1–7 **Guest seats** to fill vacancies with CPUs. Private and LAN rooms start on **Humans only**.

Bots keep moving: they leave a place before three seconds are over, run away to be followed and then turn around, and go for whoever threw a sword that they blocked. `node tools/still.mjs` measures it.

**AI** uses one network with 65,536 hidden neurons to score buttons alongside the planner. Each neuron has its own 32 input and six output weights. All AI fighters in a match use the same 2,490,368-byte model on the heap.

After a completed local arena match against AI, this browser saves each person's habits by active player profile and control slot (left keyboard, right keyboard or gamepad slot). Keep using the same controls to carry habits across seat or character changes. People sharing a slot on the same profile share its history. Online matches start fresh so everyone's simulation agrees.

AI distinguishes grounded and airborne opponents at close range and at distances of 100 units or more. New actions can reverse earlier tendencies. It sees opponents four ticks late (about 67 ms), looks 36 ticks ahead (0.6 seconds) and replans every three ticks. In a close duel, AI uses that delayed view to predict a skilled opponent’s next eight inputs. With seven or eight AI fighters alive, each replans every eight ticks (about 133 ms), with one planning slot per seat. The weight for the worst predicted outcome is 20 on Clockwork and Core, 19 on Depot, 12 on Skyline and 21 elsewhere.

After `npm run build`, run `node tools/ai-bench.mjs` with Chrome installed to time eight AI fighters on Skyline. The benchmark measures 600 ticks after countdown at a 60 Hz target and reports simulation cost separately from browser frame intervals. Fighters can be eliminated during the sample.

Run `node tools/ahead.mjs --train` to compare the current model against five candidates fighting Impossible. Each candidate changes one weight per neuron. Each model plays 42 rounds. Candidates with fewer wins than the current model are ineligible.

A win earns 42 points, a kill earns six, and a death costs six. Each point of health dealt earns one and each point lost costs one. A parry or dodge earns two. A missed slash or sword throw costs one, and a missed shuriken costs one third. A grounded run of at least 12 units that returns within four units of its start in 12 ticks (0.2 seconds) costs one unless the fighter lands a hit, picks up a weapon or makes a successful defense.

Training also scores movement in windows of up to 60 active ticks (one second). Without damage dealt, a pickup or a successful defense, every 60 horizontal units beyond the distance closed costs one point. If the fighter closes less than 12 units, every 12 ticks of thrust costs another point. A shuriken whose simulated path misses the opponent’s current hitbox costs an extra third of a point. The simulation includes walls and moving platforms.

Closing at least 12 units and dealing damage in the same window earns two points. Standing ready on the ground for at least 12 ticks and dealing damage within one second of the pause earns two more. Waiting alone earns nothing.

Run `node tools/ahead.mjs --position` to train 42 additional weights that adjust the six action scores against humans. The trainer compares 24 variations with the current weights in 16 Clockwork drills each. An unarmed AI faces a stationary player on a moving lift for up to 840 ticks (14 seconds). Candidates must preserve kills and damage without increasing wasted travel, wasted thrust or shots without a clear path. The winner goes to `build/response.json`. Review it before replacing `RESPONSE` in `bots/ahead.blood`. Run `node tools/ahead.mjs --check-position` to compare zero adjustment (AI 0) with the embedded weights (AI 1) on 48 separate drills.

Add `--armed` to either positioning command for a sword-wielding AI starting on either side of Clockwork against a stationary player on the high center platform. Training tests 24 variations in eight starts each and writes the selected weights to `build/armed.json`. The comparison runs 48 starts with and without the eight `FORECAST` weights. These adjust the attack scores and evaluate the predicted position at the end of the chosen movement, before the simulated charge. They apply to armed AI facing human players.

Both positioning drills charge one point per 30 ticks (half a second) until the first hit. An attempt without a hit incurs the full 840 ticks, even on an early death. The trainer rejects candidates that increase the total delay.

Set `MUTATION_SEED` to a different integer from 1 through 2147483646 to explore new weights. Copy the winner from `build/weights.blood` to `bots/weights.blood`. The original 32,768 neurons came from running `MUTATION_SEED=717153 node tools/ahead.mjs --train` on the model in commit `188ce78`. To double the width while preserving scores, each trained neuron became two independently stored neurons with matching initial inputs and split output weights. A later training pass adjusted only input weights 26, 27 and 30 (counting from zero) against scripted stand-ins for humans. Those inputs are zero in bot duels. The default planner settings are in `AI_PLAN` in `bots/ai.blood`.

Run `node tools/ahead.mjs --evaluate` to check the embedded AI against Impossible. It must win all 140 first-to-five matches, playing both seats across the seven arenas. These fixed seeds are a regression test. Winning every match here does not guarantee a win on a new seed.

Run `node tools/train.mjs` for scripted bot self-play. Easy, Medium and Hard keep their slash weights fixed. Expert trains against Hard and Impossible against Expert, including slash timing. The trainer swaps seats and checks the embedded models on separate seeds.

When a new build is available, select **New version · Refresh required** at the top of the menu to reload. The button stays hidden during fights. The game never refreshes automatically for an update.
The game checks the compiled code, page, browser assets and [environment gallery](https://jace4711.github.io/delta-blade-2701/art/). Rebuilding the same files after a test or CI change keeps the same version, even when the Git revision changes.

Refreshing a local campaign level or campaign menu returns you to the title screen.
In local arena play, refreshing the same tab preserves your screen and selections.
Local fights resume with the same positions and score. During a replay, refresh skips
to the live match. Opening the game in a new tab starts at the title screen.
Online rooms use their own reconnection flow.

Up to six people can play on one computer: two on the keyboard and four with gamepads, which is the most that
Chrome and Edge allow. The other places are for bots. The small arenas are best for two to four robots
and the big ones for five to eight, but any arena can be chosen. For a new random arena
every round, choose 4-PLAYER MAPS, 8-PLAYER MAPS or ALL MAPS below them. The camera follows the fight.

|                 | Left keyboard | Right keyboard | Gamepad            |
|-----------------|---------------|----------------|--------------------|
| Move            | W A S D       | Arrow keys     | Left stick or D-pad |
| Jump, jetpack   | W or Space    | Up             | A                  |
| Attack          | F             | K              | X                  |
| Throw the sword | G             | L              | B                  |
| Pause           | Escape        | Escape         | Start              |

A gamepad reaches every menu, also in the online lobbies and the campaign: D-pad or left stick to move, **A** to choose and **B** to go back. **View** (Select) turns full screen on and off, where the browser allows it. To enter a room code, press A on it, change each digit with up and down, and go on with A. In a lobby, **LB** and **RB** change your color, **Y** your fighter and **Start** locks in. While the arena is chosen, **LB** changes the mode, **RB** goes to the next fighter and **Y** switches that fighter's team. Hold **Start** for a second to leave when the host paused or left. While the arena is chosen, **X** (or H on the keyboard) goes through the sword choices: *Drop sword* lets everyone put the sword down, *Call sword* lets them call it back, and the last one is both. They are off at first.

Your gamepad shakes when you are hit, fall, beat somebody or block. That needs a browser that can do it, such as Chrome or Edge. Turn it off with **Settings → Controller rumble**.

On a phone or tablet, tap the menus. In a fight, buttons appear on the screen: a stick to move and crouch, and JUMP (hold for the jetpack), ATTACK and THROW. ☰ pauses or goes back. The buttons fade after 10 seconds without a touch, or after 1 second once somebody plays with a gamepad. The next touch brings them back. Turn the phone sideways for a larger picture.

Click **⛶ Fullscreen** in the top right corner to fill the screen, where the browser allows it. In a fight and on phones it is only the sign ⛶. In Chrome and Edge, hold Escape to leave. **F11** works too.

Press **F2** during a match to toggle hitboxes on your screen. Yellow outlines show bodies (hidden while crouching), cyan shows where a robot can take damage, and red marks active attacks, projectiles and deadly hazards. The overlay starts off.

Press **F3** during a local match to make all bots stand still. They then follow the right-hand keyboard controls together: arrow keys to move and jump, K to attack and L to throw. Press F3 again to let them fight. It does nothing online.

- **Jump:** tap for a short hop, hold for a high one. Hold jump in the air for the **jetpack**. The yellow bar shows your fuel. It fills up in 0.6 seconds on the ground. In the air it only comes back slowly while you let go of jump (an empty one takes 14 seconds, and 20 in the campaign), so nobody can fly forever.
- **Attack** slashes, up to about twice a second. Two hits destroy a robot. Two slashes that meet push both robots back.
- **Health** comes back with every round. A slash takes half of it and a shuriken a sixth, so they add up. The bar under a robot shows what is left. Whoever is hit and still stands is white for a moment. In the campaign, a soft red light at the edges of the picture means that a player is on the last heart.
- **Hold Down or S** on the ground to crouch, even while moving, at half your running speed. You are much harder to hit: shuriken thrown from the same floor fly over you, but swords still hit. Hold it in the air to fall 50% faster. **Hold Down and press Attack** in the air to dive. You destroy anyone you hit below you. Without a sword, you cannot dive. A miss leaves you stuck for a moment.
- **Throw** your sword to the left or to the right. It destroys whoever it hits. Then you are unarmed until you touch any sword that lies around.
- **Attack or Throw while unarmed** throws three shuriken in a row, to the left or to the right, every 0.8 seconds. Each leaves from where you are at that moment, so they are staggered while you fall or jump.
- **Slash at the right moment** to knock away a flying sword or break a shuriken. BLOCKED! above a robot says that it worked.
- **F4** records your matches, also online, so that bots can learn from them. It is not a video: it keeps the state and all presses, which play the same match again. It also keeps your skill before and after each rated match, your wins and losses, the result, how strong the ghost was and which bot it played like. Tap it: holding it does nothing. Nothing leaves the browser until you choose **Save file** in a menu. Only at `npm start` on your own computer the server also writes each part into `recordings/`, one file for each day, which Git ignores. `node tools/recordings.mjs file.gz` checks a file.
- **Local autosave** keeps campaign progress, learned skills, controls, settings and match records in this browser. Local play remembers the arena, teams mode, respawn, goal and sword drops. Clearing site data removes these saves.
- **Unrated results** show separate match and round totals for the selected user after a fight against ordinary bots. These results leave skill unchanged. Matches with multiple people on one keyboard or with bot steering enabled do not count toward a personal record.
- **Your skill** changes only in matches against **Ghost**, or against people online. It goes up with a won match and down with a lost one, and stays in this browser. It starts at 30%, and nobody goes below 1%. Impossible is at about 77%, and from 92% on a ghost plays like the AI. Whoever keeps beating that goes above 100%. The first ten matches place you: the first counts ten times as much as a later one, and each one after it a little less. In those, easy wins and clear losses count up to one and a half times, and close matches three quarters. From the third win in a row on, a win counts two times, then two and a half and then three times as much, until you lose, so that your skill gets to where it belongs faster. Losses in a row work the same way, except in matches with several opponents. The scale comes from `node tools/rate.mjs`, where the bots play each other, so run it after every change to the bots and copy the numbers to `bots/ghost.blood`. While one person plays alone against bots, the bots do not adjust to them, because that would hide how good they are. Not rated are matches with any other bot as an opponent, two people at one computer, and matches with several people and bots as opponents. Other people online count as equally strong, since ratings are not exchanged yet.
- In local **Settings → Export / Import Saves**, choose **Export JSON** to download `last-strike.json`. It includes campaign progress, manual slots, both profiles’ ratings and match records, arena choices and settings. Recordings and unfinished matches stay out of the file.
- To move your saves, open the same menu in the other browser and choose **Import JSON**. Select the file and confirm to replace matching entries and restart the game. Entries missing from the file stay as they are. Export the destination browser’s saves first if you want to keep a copy.
- **Reset skill** in the same menu clears the skill, its history and the match record of the current player, so the next ten matches place them again. The campaign and settings stay.
- **Skill code** still lets you transfer just the skill record. In online play this is **Export / Import Skill**. With the developer options, **Select user** switches between Jace and Rodman, who each have their own.
- **Scripted bots have human reaction times.** They see everyone else late by these amounts. Baby by 0.52 seconds, Easy 0.37, Medium 0.27, Hard 0.22, Expert 0.17, Impossible 0.13. A sword thrown from closer than that cannot be blocked on sight, so near an armed opponent they back off, jump, throw first or attack, and better levels do so more often. `node tools/reactions.mjs matches.gz` measures reactions in recorded matches.
- **Bots get out of the way of shuriken**, by crouching, jumping or dropping, and keep coming. Baby decides to for 15 of 100 volleys, Easy 35, Medium 55, Hard 70 and Expert 82. Impossible and AI see them coming when they look ahead. `node tools/stars.mjs` lets every bot fight somebody who keeps away and throws, and `node tools/relive.mjs file.gz` puts them into the throws of recorded matches.
- **Ghost** is about as strong as you, so an even match is likely, and it gets stronger as your skill goes up. With **Teams** on and more ghosts against you than you have friends, they play weaker, so that the whole team is an even match; the game options and the line above the arenas show their number. Everybody against everybody, and with **Respawn**, they stay as strong as you. At a low skill a big team can still be too much, because no ghost is weaker than Baby. `node tools/versus.mjs` measures it. It plays like one of the two bots next to your skill for a second or two at a time, and more often like the better one the better you are. It is like Baby at 1%, Easy at 15%, Medium at 33%, Hard at 42%, Expert at 50%, the older Impossible at 64%, Impossible at 77%, the AI with the reaction time of Impossible (0.13 seconds) at 92%, and the full AI (0.07 seconds) at 110%. `node tools/ghost.mjs` checks that it gets stronger all the way.
- **SR under a bot** on the join screen is the skill for which that bot is an even opponent: Baby 1–6%, Easy 6–24%, Medium 24–37%, Hard 37–46%, Expert 46–64%, Impossible 64–92% and AI 92–110%. Only Ghost matches change your skill.
- **Impossible** looks 0.6 seconds ahead: it plays out what it could do with the real rules, and does what ends best.
- **The last kill** of each round is shown again at 70 % speed. Hold any button to skip it: more than half of the players have to do it together, and bots have no vote. The numbers are at the top of [game/replay.blood](../game/replay.blood).
- **Who beat whom** is in the upper right corner for four seconds, in the colours of the players. The picture between the names shows how: a slash, a shuriken, a thrown sword or a dive. FELL means a pit, and BURNED a beam. If one player beats two or three within three seconds, everyone reads DOUBLE KILL or TRIPLE KILL.
- **Awards** below the result go to whoever did more of something than everybody else, such as shuriken hits, blocks, dives or kills in a row. There are up to four, for as many different players as possible, and people come before bots. A tie wins nothing. If the page was loaded again during the match, there are none. Three awards have secret titles at particular counts in free-for-all matches. The numbers are at the top of [game/awards.blood](../game/awards.blood).

All of these can be changed under SETTINGS, CHANGE THE CONTROLS. For three or more people, use gamepads:
many keyboards miss keys when a lot of them are held at once.

**Settings → Music → Choose tracks** picks the music of fights and of menus: in order, random, or one track for always. Tracks without a tick are left out. Online, everyone hears their own choice, which has to be made before.

Turn on **Settings → Performance HUD** to see frames per second below the score during fights.
The game remembers your choice and starts with the HUD off. Local play shows Local.
In an online match, PING measures how long it takes the server to acknowledge an
input, including the wait for its next tick. The arrows show incoming and outgoing
match data in KB/s (1 KB = 1,000 bytes) and messages per second.

## Two to eight players online

You can pick a fighter as soon as you enter either lobby, even if you’re alone.
Press W/S to switch between Oni, Kitsune, Kage, Shogun, Raijin and Dokuro and A/D to change color, or use
the buttons below the player cards. Friends can still join while you choose.
With at least two players, the lobby closes automatically when everyone locks in.

### Direct play with WebRTC

Use the same game version and keep the game tabs visible. A static copy works. Before hosting, opening an invitation or starting Quick Play, choose **Connect** to continue or **Cancel** to return without contacting peers. A direct connection can reveal your IP address even before the host admits you.

Choose **Multiplayer → Quick Play** to join a public room or host one automatically. Quick Play checks public hosts for up to two seconds and tries the fastest reply first. Hosts you check may see your IP address even if you join another room. You start against one bot. The host can add and remove bots and click a bot to change how good it is. When someone joins during a match against bots, the screen says **Player joining next round**. After the round the bots leave, and a new match between the real players begins in the same arena. If only real players are in the match, newcomers wait for the next one. In the pause menu, the host can choose **Change the map**, or **Players and bots** to return to the lobby. Leaving releases your reservation. For a private match, follow these steps.

1. Choose **Multiplayer → Host game**. Leave **Guest seats** on **Humans only** or select 1–7 seats. CPUs fill empty seats until friends join. To play solo against CPUs, lock in before anyone joins. To invite friends, click **Copy link** and share it privately. If copying fails, copy the selected link manually. Make sure they can reach the game address in the link.
2. **With a link**, open it and choose **Connect**. Anyone with a valid link can enter without a host prompt for 15 minutes after the host creates it. Keep the link private.
3. **With a code**, the host chooses **Copy code**. Guests choose **Join with code**, enter the six digits and click **Join**. The host chooses **Admit** or **Decline**. Only admit someone you expect. A code does not identify the person.
4. Open **•••** for **Leave lobby** or choose **Close room** to stop new arrivals and cancel pending requests. **Reopen room** creates a fresh link. Use this to replace an expired or shared link.

If the lobby reports different versions, refresh both pages, host a new room and share its new code. A guest on another build cannot take a seat. In either lobby, the host can highlight a guest’s card with the pointer or Tab and press **K**, or select the card and click **Kick**. Even ready guests can be removed until everyone locks in. Kicking a guest invalidates the private link. A removed guest can still request admission by code or use a fresh link while the room is open.

PeerJS Cloud handles signaling. Cloudflare STUN helps discover addresses. Peers can see each other’s IP addresses. If the Quick Play host leaves before arena selection, guests automatically try to restore the lobby. Returning players keep their fighter picks and lock in again. If a private lobby host leaves, a remaining player takes over and gets a new invite code. Restrictive networks may prevent direct connections.

The [Game workflow](../.github/workflows/game.yml) compiles and tests on Windows. On `main`, the workflow compares `build/web/version.txt` with the live Pages version. Matching versions skip publication. A failed live check stops the workflow. When versions differ, the workflow creates a release, builds the site from that tag and verifies that its content ID matches the tested build before deploying to Pages. Chrome checks run separately on other refs.

For the [environment art gallery](https://jace4711.github.io/delta-blade-2701/art/), update the frames and gallery page in `openwiki/maps/art/`. The build publishes that folder and `openwiki/maps/atlas.html` under `art/`. Pushes confined to `openwiki/**` and root Markdown files skip the workflow. To publish an art-only change, run **Game** on `main` from Actions. Check the live gallery after deployment.

### Choose fighters and play

Keep the game tabs visible. Each player needs WebRTC, WebGL 2 and WebAssembly. Use W/S to change fighters and A/D to change colors, or use the lobby buttons.

1. Click **Lock in** when ready or **Unlock** to change your pick.
   The host uses A/D for color, W/S for the fighter, and Enter to lock in.
   Guests use A/D or Left/Right for color, W/S or Up/Down for fighter, and F or K to lock in.
   On a controller, use the stick or D-pad and A or X to lock in.
   Press the same confirmation key again to unlock. Reserved colors are skipped.
2. In arena rooms, when everyone is ready, the host can hover over an arena to highlight it
   for everyone and click to fight. Enter starts the highlighted arena.
   Click **Go back** or press Escape to return to fighter selection.
   Each player can also click their fighter name above the arenas to switch fighters.

On **Choose Your Fighter**, click **← Back · Esc** or press **Escape** to leave multiplayer and return to the main menu. If a player leaves during an arena match, everyone else can keep playing. In Quick Play, their fighter stops receiving input. The seat is empty in the next match. In private and LAN matches, a CPU takes over immediately, keeping the fighter, color and score. If the host leaves, another player takes over hosting and keeps their own fighter. A message says that the host left and who hosts now. If the host pauses or does not answer, a message says so, and guests can press **Escape** to leave. The former host follows the same rule as any other departing player. Look for **HOST / YOU** on the fighter selection screen. Direct connections may pause briefly while players reconnect.

The host plays with WASD and F/G by default. Guests can use WASD with F/G
or arrows with K/L to move, attack and throw. Both roles support controllers.
By default, A jumps, X attacks and B throws. The host can pause with Start. The lobby marks your seat with **You**.
Large arenas suit groups of five or more, but the host can choose any. Spawn positions can switch sides between rounds.

The host browser runs the match at 60 ticks per second. Browsers render locally
and predict up to 12 pending inputs (200 ms at 60 Hz) plus the current input.
The host controls the shared menus with the mouse, keyboard or gamepad. Switching tabs pauses play.
Leaving the lobby frees your seat. If you lose the connection, click **Rejoin lobby** to start over.

## Change how it feels

Gameplay tuning lives in [sim/tuning.blood](../sim/tuning.blood), with a note on what it does: speeds, jump
height, fuel, how long a slash lasts, and so on. Change one, run `npm run build`, and load the page again.

The arenas are lists of boxes in [sim/arenas.blood](../sim/arenas.blood). The name of the game is only in
[game/title.blood](../game/title.blood).

## Check that everything works

```powershell
npm test
```

runs the tests of the rules, the controls, the settings and online play with two to eight clients.

```powershell
npm run matches
```

plays 1,000 matches between bots without a screen, and looks for robots that are stuck, matches that never
end, and matches that go another way when they are played again.

```powershell
npm run test:browser
```

plays whole matches in Chrome and Edge, and saves pictures of all screens in `build/pictures`. Build the game first.

## What is where

| Folder     | What it is |
|------------|------------|
| `sim`      | The rules, and nothing else. They know nothing about drawing, sound, keys or browsers. |
| `bots`     | Bots. They press the same buttons as people, and see everything a moment late. |
| `game`     | Screens, drawing, sound, music and settings. |
| `web`      | The page, and what only a browser can do, such as gamepads and the connection to a guest (`lan.js`). |
| `headless` | Matches without a screen. |
| `tools`    | The scripts behind the commands above. |

[Server and simulation](server.md) explains how the server runs the rules for up to eight players.
[Credits](credits.md) lists what others have made.

## Fighter moves

All six fighters use the same [controls](#play) and timing in versus. A heavier suit of armor gives no extra health. The art previews slow down the action. In a match, divide ticks by 60 to get seconds. Count from tick 0 when the action starts.

| Action | Input and result | Timing |
| --- | --- | --- |
| Slash | Attack with a sword. Each hit takes 3 of 6 health. | 3 ticks of windup + 6 active + 10 recovery = 19 ticks. The next regular slash can start after 29 ticks. |
| Deflect | Slash into a flying sword to knock it away or a shuriken to break it. | The 6 active ticks plus 3 extra ticks give a 9 ÷ 60 = 0.15 second window. |
| Clash | Meet a rival’s slash with your own. Both fighters recoil. | Recoil lasts 14 ÷ 60 ≈ 0.23 seconds. |
| Sword throw | Throw while armed. A hit knocks out the target. Touch a resting sword to rearm. | Release on tick 4, then 9 ticks of recovery. |
| Shuriken | Attack or Throw while unarmed. Move during the volley to vary the release point. Each star takes 1 of 6 health. | Three releases on ticks 3, 7 and 11, spaced 4 ticks apart. Wait 48 ÷ 60 = 0.8 seconds between volleys. |
| Plunge | Hold Down and press Attack in the air with a sword. A hit below you knocks out the target. | 5 ticks of windup. Landing recovery is 9 ÷ 60 = 0.15 seconds after a hit or 24 ÷ 60 = 0.40 seconds after a miss. |

## Art references

Each fighter guide shows the concept, all eight colors, a transparent pose sheet and 16 animated moves and reactions. Oni also includes its original artwork and motion studies.

| Fighter | What to look for |
| --- | --- |
| [Oni](art/oni/README.md) | Horned helmet and bronze armor |
| [Kitsune](art/kitsune/README.md) | White fox mask, rope belt and three thin tails |
| [Kage](art/kage/README.md) | Two eyes in a pointed hood, long scarf and short torn cape |
| [Shogun](art/shogun/README.md) | Crescent helmet, red belt and two sword sheaths |
| [Raijin](art/raijin/README.md) | Mane of blades and a charged fist |
| [Dokuro](art/dokuro/README.md) | Exposed ribs and a flickering heart flame |

## Versions

| What | Version |
|------|---------|
| Blood | 0.0.28 |
| Playlet | commit `41c93287ca3caa513bfbf2d5ab5bb036b5b470df` |
| LLVM (clang and wasm-ld) | 23.1.7 |
| Binaryen (wasm-opt) | 129 |
| Node.js | 24 or newer |

The first four are fixed in [tools/setup.mjs](../tools/setup.mjs) and in the `package.blood` files.
