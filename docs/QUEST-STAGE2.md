# JALCA Quest: Stage 2 "The Chase" design

Written 2026-12-12 from the creator's plan and answers. This is the single record of
the Stage 2 decisions. The creator's original wording is kept in the appendix.

## Decisions (all confirmed by the creator)

### Story
- Everything from the second portal onward is a **delusion created by Khru Kai Kaew**, who
  is a demon. The player is not the king. "The wizard" the player chases is part of that
  delusion. Khru does not care about the real wizard, so he just says "there is no wizard"
  (the same way he would say there are no coyotes if the player mentioned one).
- The "king" the player chases is a lie Khru plants. Jalca Unchained is the one who sends
  the player to Khru ("Not where, but who is Khru Kai Kaew").
- The player's slip "I'm the king... Oh." in section 6 is the player realising the trance,
  not a real title. (The creator will tidy this scene's dialogue later.)
- Section 6 ends at a black stage screen. The player's choice unlocks one of two stages:
  walk = "Dark forest"; portal = "Krasue and friends". The player can play Stage 2 from the
  start or choose a different stage at any time, for replay value. Neither choice locks
  the other.

### Rules
- **Hit points** exist only in level 1.1 (the sewer). The player has **4**; a rat bite costs 1.
  Losing there, or losing any Stage 2 level or chess game, restarts **that level** from its
  beginning (not the whole stage).
- **Spells carry over between levels only in these cases:**
  - Subao Ve given by Khru Kai Kaew (after beating him). It is then available **at the start of every
    later chess game**.
  - Rat tails (section 1) and birds (section 4), which are held as spells until used.
- Rat tails and birds are **random spells of Basic or Skilled tier**. In the Spells tab under
  the chessboard they show only as "Rat tail" and "Bird" (own picture and text), so the
  player does not know the spell until it is cast.
- When any spell is cast in a Quest chess game, **lettering is shown over the chessboard
  naming the spell**, as in the battle arena.
- Fights with **two bots on one side** (the double Juggernaut Jalca) use team chess: the two
  bots take turns choosing the move, each with its own spell limits, so the side casts
  twice as many spells. Both appear in the Players tab. This introduces team chess, which
  is what the battle arena is about.
- A wrong turn on the forked road is not punished: the player walks back until the next
  person sitting at a fork.
- Poems: **all 7 answers must be correct**.
- The T-1000 is replaced by an original **slime creature**.

## Stage 2 outline

| Section | Level A (mini-game) | Level B (chess) |
|---|---|---|
| 1. Sewers | 1.1 Rat fight: tap a rat within 1 s or it bites. Kicked rat flies 5 squares and is dazed 3 s; reach and tap it to pull its tail (a random spell). Rat with tail and rat without tail are different sprites. | 1.2 Rat King, plays like **Easy Jalca Unchained**. The player uses the rat tails. |
| 2. Storm-water outfall | 2.1 Run to a motorbike and ride down the outfall chased by a truck driven by the **slime**. Avoid debris (slows the bike). Get through a concrete channel; the truck slams into it. | 2.2 The slime plays like Easy Jalca Unchained **without spells**. The player has no spells either. |
| 3. The road | 3.1 Cross the road, Frogger-style. Spells can be collected on the way. (The slime tells the player Unchained went up the beach by hot-air balloon.) | 3.2 Traffic officer plays like **Tricky Peon Jalca**; the officer's pawns are drawn as traffic officers. |
| 4. Hot-air balloon | 4.1 Little gas in the furnace: avoid backward air currents, use forward ones, and dip out of forward currents to collect birds (random Basic or Skilled spells). | 4.2 If the flight failed: land on the beach and play the **Crab-man** (Easy Jalca Unchained). If it succeeded: skip the Crab-man. 4.3 Play **Tricky Jalca Unchained**. Spells gathered are shared by both fights, so a failed flight leaves the player short. |
| 5. Story time and the demon | 5.1 After beating Tricky Unchained, the story scene, then three poems at a portal (A2, B1, B2). Then Khru Kai Kaew appears. | 5.2 Khru Kai Kaew plays like Tricky Jalca Unchained; **neither side uses spells**. Win: Khru gives **Subao Ve for the start of every later game**. Then a second portal and three more poems. |
| 6. The trance | 6.1 Run after the "wizard": seven forks in a dirt road. At each fork a person gives the direction if the player finds a **mate in one**, or the player can guess. Correct sequence: Left, Left, Right, Right, Left, Right, Left. Then a short scene with two Juggernaut Jalcas ("Stop", "Go no further"). | 6.2 Double Easy Juggernaut Jalca (team chess). After the win the Jalcas offer a rematch (yes = rematch, no = continue). The wizard's face morphs into Khru's; the trance breaks; Khru explains; the player chooses to walk or take the portal. |

## Build notes
- Progress saving to the account comes **first** (see below).
- Chess needs: Tricky tier (port from the backend), no-spells mode, piece reskin
  (traffic-officer pawns), two bots on one side, spells that carry over, spell-name lettering
  over the board.
- Mate-in-one puzzles are generated and checked with the Quest chess engine so each has
  exactly one winning move; seven forks need at least seven puzzles.
- New engines (rat fight, motorbike chase, road crossing, balloon flight) are drawn on a
  canvas in code like the existing Quest art, with no image files. Each section is loaded
  only when played.
- Scenes: full scenes for Khru Kai Kaew and Tricky Jalca Unchained; a shared template with
  a different background for the minor opponents.

## Proposed progress saving (not built yet)
- New migration `20261212_000000.mo` adding **one** stable field, `questProgressStore`, a map from
  the player's principal to a record.
- Record fields: `realmsDone : [Nat]`, `sectionReached : [(Nat, Nat)]` (stage, furthest section),
  `unlockedStages : [Text]`, `perks : [Text]` (e.g. "subao-ve-start"), `updatedAt : Int`.
- New API mixin `quest-progress-api.mo` with `getMyQuestProgress` and `saveMyQuestProgress`
  (signed-in players only, never lowers earlier progress).
- The frontend keeps using local storage for guests and merges with the account on sign-in.

## Poems (corrected)

Corrections from the creator's draft are marked **(fixed)**.

### First portal

**Poem 1 (A2).** Choices in brackets, answer first is not implied.

1. Khru Kai Kaew has eyes so [red / read].
2. He [wait / waits] for the king ahead.
3. His nails are long. His teeth are [sharp / sharply].
4. You [run / runs] fast through the dark.
5. The god [give / gives] spells to the king.
6. You [hear / hears] the doorbell ring.
7. Stop him now, don't [lose / loose] the game!

Answers: red, waits, sharp, run, gives, hear, lose.

**Poem 2 (B1).**

1. Khru Kai Kaew [is / are] feared by many.
2. He [grant / grants] spells for a pretty penny.
3. His red eyes [glow / glows] in the night.
4. You [chase / chases] the king in fright.
5. The god [wait / waits] beyond the door.
6. You [must / mustn't] let him cross the floor. **(fixed: the answer is "mustn't")**
7. The king [run / runs], don't let him through!

Answers: is, grants, glow, chase, waits, **mustn't**, runs.

**Poem 3 (B2).**

1. Khru Kai Kaew, both feared and [revered / reversed],
2. [guards / guard] the spells the king has neared.
3. His shrine [stand / stands] where shadows creep.
4. You [are chasing / have chased] him while others sleep.
5. The god [will grant / will grants] power soon.
6. You [race / races] beneath the moon.
7. The king [approach / approaches], hold the line!

Answers: revered, guards, stands, are chasing, will grant, race, approaches.

### Second portal ("The Truth")

**Poem 1 (A2).**

1. Yesterday you [arrive / arrived]. **(fixed: "Yesterday" added so only one answer fits)**
2. The wizard [spoke / speak].
3. He told a lie. Your trust he [broke / break].
4. He said the king had caused the [pain / paint],
5. with Jalca bosses [held / holding] the chain. **(fixed: choices now match the answer)**
6. The wizard's own spell [was / were] to blame.
7. Now you [saw / see] through his false claim. **(fixed: the answer is "see")**

Answers: arrived, spoke, broke, pain, **holding**, was, **see**.

**Poem 2 (B1).** Time words added so only one answer fits each line **(fixed)**.

1. The wizard [can't / can] be trusted now.
2. Yesterday he [broke / breaks] his every vow.
3. Right now he [makes / made] the Jalca bosses roar.
4. Last night he [wanted / wants] fear, and more.
5. This liar [must / mustn't] be stopped today.
6. Don't let him [get / gets] away.
7. His dark game [has / have] to end.

Answers: can't, broke, **makes**, wanted, must, get, has.

**Poem 3 (B2).** Lines 4, 6 and 7 changed so only one answer fits **(fixed)**.

1. Be brave, don't [let / lets] fear win.
2. Though the wizard's spells [have / has] been
3. Deep and dark, you [must not / must] give in.
4. Play spell chess. You [can / can't] still win.
5. Don't be [scared / scary] of his game.
6. If you stay brave, you [will / would] bring him shame.
7. Stand firm. Tomorrow you [will / would] prevail!

Answers: let, have, must not, can, scared, will, will.

## Appendix: the creator's original plan text

```
Chasing after jalca unchained:

1 > jalca unchained runs into the sewers

(1.1)
Drats sewer stage
Rats run to the player, player must tap them to kick them within 1sec, or they bite him, taking quarter damage 
After kicking a rat, it gets kicked away five squares, is injured for 3secs. In that time the player must go to it, tap it while it's disorientated, so the player can pull off its tail. The tail acts as a random spell.
The rat with a tail and rat without a tail are two different sprites. 

(1.2)
Play against the rat king. The rat tails act as different random spells. The rat king plays like easy jalca unchained 

2 > the old storm water outfall 

(2.1)
Player must run to a motorbike and ride down the storm water outfall. He is chased by a truck driven by the t-1000. The player must avoid debris, which slows down his bike. After a while he must get through a concrete channel, which the truck will slam into. 

(2.2)
Player must play against the t-1000
The t-1000 plays like easy jalca unchained but without spells. The player doesn't have spells either 

3 > the t-1000 tells the player that jalca unchained went up the beach by hot-air balloon. First need to cross the road

(3.1) 
Cross the road like frogger, and have the option to collect spells along the way 

(3.2)
On the other side, need to play chess against a traffic officer. Traffic officer plays like Tricky Peon Jalca. The pawns for the traffic officer are changed to traffic officers. 

4 > player goes to hot-air balloon 

(4.1) 
There isn't much gas in the furnace. Must avoid the backward air currents and take advantage of the forward air currents. While in the forward air currents, can dip out to collect birds. Birds act like random spells (don't know what the spells are)

(4.2)
If unsuccessful, will land on the beach and have to play chess against the crab-man. Crab-man plays like easy jalca unchained. If successful, move on to play against tricky jalca unchained. (Will be more difficult because the spells obtained will be needed for both Crab-Man and Tricky Jalca unchained.

(4.3)
If successful play against Tricky jalca unchained. 

5 > story time
When player defeats tricky jalca unchained, the jalca boss says, "So, you're after the king?"
"Yes. Where is he?"
"He's not who you think he is."
"He's a bad king. And I'm playing this game to win."
"Game, eh? It's just a game. And the king is just a bad king, and you just want to win."
"Yes."
"The king just wants to win, too. Maybe you should play against him."
"Where is he?"
"He's trying to get into your world. Same way you got into his kingdom."
"How's he planning to do that?" 
"He's going to Khru Kai Kaew! He's going to get the spells he needs."
"Where is Khru Kai Kaew?"
"Not where, but 'who' is Khru Kai Kaew." 
"Doesn't matter. I'm after the king."
"Through that portal..." ... "Just say the incantation..."

(5.1)
A portal appears, which is blue with dark circling smears, as if swirling goo. Looking at this portal, before it, is the first of three poems that the player must read. The objective is to choose the correct words in the poems. Below are the poems: 

---

Poem 1 — A2 Level

Khru Kai Kaew has eyes so 1 [red / read].
He 2 [wait / waits] for the king ahead.
His nails are long. His teeth are 3 [sharp / sharply].
You 4 [run / runs] fast through the dark.
The god 5 [give / gives] spells to the king.
You 6 [hear / hears] the doorbell ring.
Stop him now—don't 7 [lose / loose] the game!

Choices:

1. red / read
2. wait / waits
3. sharp / sharply
4. run / runs
5. give / gives
6. hear / hears
7. lose / loose

(Rhyme: red/ahead, sharp/dark [near], king/ring, game)

---

Poem 2 — B1 Level

Khru Kai Kaew 1 [is / are] feared by many.
He 2 [grant / grants] spells for a pretty penny.
His red eyes 3 [glow / glows] in the night.
You 4 [chase / chases] the king in fright.
The god 5 [wait / waits] beyond the door.
You 6 [must / mustn't] let him cross the floor.
The king 7 [run / runs]—don't let him through!

Choices:

1. is / are
2. grant / grants
3. glow / glows
4. chase / chases
5. wait / waits
6. must / mustn't
7. run / runs

(Rhyme: many/penny, night/fright, door/floor, through)

---

Poem 3 — B2 Level

Khru Kai Kaew, both feared and 1 [revered / reversed],
2 [guards / guard] the spells the king has neared.
His shrine 3 [stand / stands] where shadows creep.
You 4 [are chasing / have chased] him while others sleep.
The god 5 [will grant / will grants] power soon.
You 6 [race / races] beneath the moon.
The king 7 [approach / approaches]—hold the line!

Choices:

1. revered / reversed
2. guards / guard
3. stand / stands
4. are chasing / have chased
5. will grant / will grants
6. race / races
7. approach / approaches

---

Answer Key:

· Poem 1: red, waits, sharp, run, gives, hear, lose
· Poem 2: is, grants, glow, chase, waits, must, runs
· Poem 3: revered, guards, stands, are chasing, will grant, race, approaches

The player arrives through the portal, and stands in front of Khru Kai Kaew. Khru Kai Kaew asks the player if it's here looking for the king.
"Jalca guided you here, didn't he?"
"Yes. Where is the king? Did you see him?"
"There's no king here. Only you. And I will boil you to make my dinner."
"I was tricked!"
"Unless you can defeat me in a game of chess."

(5.2)

Khru Kai Kaew plays like Tricky Jalca unchained, and neither play with spells. 

If the player wins, Khru Kai Kaew says, "You win. Here is a spell you can always use at the start of a game. You might need it." 
The spell that the player now has at the start of every successive chess game is a Subao Ve.
The player asks, "What now? Where's the king?" 
"There was never a king. Go through that portal, and see for yourself."

Another portal appears, and a similar requirement from the player is needed in order for the player to enter:

---

Poem 1 — A2 Level (The Truth)

You 1 [arrive / arrived]—the wizard 2 [spoke / speak].
He told a lie. Your trust he 3 [broke / break].
He said the king had caused the 4 [pain / paint], with Jalca bosses 5 [held / holding] the chain.
The wizard's own spell 6 [was / were] to blame.
Now you 7 [saw / see] through his false claim.

Choices:

1. arrive / arrived
2. spoke / speak
3. broke / break
4. pain / paint
5. held / hold
6. was / were
7. saw / see

(Rhyme: spoke/broke, pain/chain, blame/claim)

---

Poem 2 — B1 Level (The Warning)

The wizard 1 [can't / can] be trusted now.
He 2 [broke / breaks] his every vow.
He 3 [made / makes] the Jalca bosses roar.
He 4 [wanted / wants] fear—and more.
This liar 5 [must / mustn't] be stopped today.
Don't let him 6 [get / gets] away.
His dark game 7 [has / have] to end.

Choices:

1. can't / can
2. broke / breaks
3. made / makes
4. wanted / wants
5. must / mustn't
6. get / gets
7. has / have

(Rhyme: now/vow, roar/more, today/away, end)

---

Poem 3 — B2 Level (The Courage)

Be brave—don't 1 [let / lets] fear win.
Though the wizard's spells 2 [have / has] been
Deep and dark, you 3 [must not / must] give in.
Play spell chess. You 4 [can / could] still win.
Don't be 5 [scared / scary] of his game.
Your courage 6 [will / would] bring him shame.
Stand firm—you 7 [will / would] prevail!

Choices:

1. let / lets
2. have / has
3. must not / must
4. can / could
5. scared / scary
6. will / would
7. will / would

(Rhyme: win/been/in/win, game/shame, prevail)

---

Answer Key:

· Poem 1: arrived, spoke, broke, pain, holding, was, saw
· Poem 2: can't, broke, made, wanted, must, get, has
· Poem 3: let, have, must not, can, scared, will, will

6 >
The player appears at the start of the game, sees the wizard. When the player approaches the wizard, the wizard runs.

(6.1) 
The player follows the wizard out of the village, running on a dirt path. runs down a dirt path the turns into a fork in the road, going in two directions, 60-degrees apart. There's someone at the fork. The player goes to talk to the person,
"Did you see a wizard run here?"
"Yes I did."
"Which way did he go?"
"I'll tell you if you can find mate-in-one"
- - "I'll take my chances."
- - - - the player chooses a direction (could be right or wrong)
- - "Okay"
- - - - the player is presented with a chessboard and pieces arranged such that black must move, and black has a mate-in-one, which the player must find. The player can try over and over until he finds it. Once the chess puzzle is solved, the person says, "The wizard went left"

This happens 7 times consecutively, with the player given the option to find mate-in-one puzzles to get the correct direction, or try his luck. The correct sequence is Left, Left, Right, Right, Left, Right, Left.

When the player finally catches up to wizard, with the wizard about 10 squares away, (with short animation) the player asks, 
"Why did you do it?"
"Me? Are you blaming me again, my liege?"
"What do you mean, 'again'? What's a liege?"
"Think about it. You can figure it out."
The player is allowed to move, and as he moves closer to the wizard, two Juggernaut Jalca sprites appear and run up from behind the wizard towards the player. They say (with short animation),
Juggernaut Jalca 1 "Stop"
Juggernaut Jalca 2 "Go no further"
Wizard "You chose this..."

(6.2)
The player now has to play chess against 2 easy juggernaut Jalca bots. Two of them appear in the player list. This means that combined they can produce twice as spells. The combined Juggernaut Jalcas are both easy Jalca Rook.

When successful in defeating the double juggernaut Jalca bots, the bots say,
Juggernaut Jalca 1: "That was a good game."
Juggernaut Jalca 2: "Care to play again?"
- - "Yeah! That was fun!"
- - - - Produces a rematch.
- - "No thanks. Give me that wizard!"
- - - - Game continues...

The player walks to the wizard, then sees the wizard start to smile. The wizard's face then morphs into the face of the Khru Kai Kaew. 

A haze appears, and the player finds himself back in the same place where the Khru Kai Kaew created the portal. The player stands up, rubs his head,
"What happened?"
"Well done. You passed the test."
"Where's the wizard?"
"There's no wizard. I put you in a delusional trance. You are chasing after the king."
"But, I'm the king. The wizard... Oh."
"Yes. Your journey now takes you to Krasue. Because the king preceded you here, I gave him a powerful spell, and deceived you. Now you will go to Krasue. If she is like me, she will also deceive you. So be careful..."

"Who is Krasue?"
"Go to the portal..."
- - (1) "Oh, great. Another portal."
- - (2) "No, not another portal. I'll walk."

*Choosing to walk, the Khru Kai Kaew simply shrugs and raises an arm to point in a direction through the dark forest. This will take the player to the black screen, which contains the stage names, and the player has unlocked stage: Dark forest 

*Choosing the portal, the player walks then stands in front of a swirling goo. This will take the player to the black screen, which contains the stage names, and the player has unlocked stage: Krasue and friends
```

## Addendum 2026-12-12: Hex disease spells and the Rat-King

Five new Hex spells exist in the arena (Be Ben, Rat Ben, Be Neyum Ben, Rat Neyum Ben, Be Hoaitoo): a disease marks an enemy piece, which dies after its owner has made 3 more moves. Be Hoaitoo's carrier also infects every piece around it when it dies (own pieces included, kings never).

For Quest mode:
- Rat tails picked up in the sewers give these spells far more often than the normal spell odds; the Rat-King (section 1.2) also likes to cast them.
- The Quest chess engine is separate from the arena backend, so the same rules must be re-implemented in the Quest chess code (`lib/quest/boss/chess.ts` and `jalca.ts`) when section 1 is built.

## Addendum 2026-12-14: what is built so far, and the rules we agreed

### Stage 2 levels built
- **1.1 Sewer / 1.2 Rat King:** the Rat King has his own sprite (`rat-king`) and his own four end scenes. He plays like Jalca Unchained and prefers the disease Hex spells.
- **2.1 Motorbike chase (outfall):** steer up and down by holding above or below the bike (or with the arrow keys). The bike runs by itself for about 40 seconds. Debris slows the bike and lets the truck gain; if the truck catches up the player loses and restarts. At the end the tunnel narrows and the truck crashes. About five popped fish ride along: scooping one gives a random Basic or Skilled spell and counts as debris (it slows the bike), so the player decides whether it is worth it.
- **2.2 Slime trucker:** own sprite (`slime-trucker`), jellyfish-style slime. The player may cast the fish spells; the slime casts none. Played against an Easy bot.

### ESL practice in Stage 2 bosses
- Every Stage 2 boss is spoken to with ESL questions: one word missing, four options (a two-word option such as "hold of" counts as one option).
- A wrong answer: the boss says "Huh?", "Excuse me, what?" or "I didn't get that, could you repeat?". A second wrong answer: the boss says "Did you mean *correct answer*?", the player taps Yes, the boss says "Ok" and the dialogue goes on. The player can never fail this part.
- After a correct answer the boss only says his scripted line.
- Scripts live in `lib/quest/stage2/esl.ts`.

### End-of-fight scenes (every boss)
Every boss needs four animated scenes with their own text: **win**, **loss by resignation**, **loss by checkmate** and **draw**. A draw offers "Play the rematch" and "Back to the level". Stage 1 bosses, the Rat King and the Slime trucker have all four; every new Stage 2 boss must get its own set.

### Hex wind spells (Elemental)
Eight spells, all Elemental: Zotu Benfy and Zoto Benchai (Basic, gust from the right or left, ranks 4 and 5, 1 square), Zomantu Benfy and Benchai (Skilled, gale, ranks 3-6, 1 or 2 squares), Conbaotu Benfy and Benchai (Advanced, hurricane, ranks 2-7, 1 to 3 squares), Luc Swhy (Mastery, tornado: every piece shifts one square, centre first) and Vet Dolin Sao Moc (OP, Jupiter's great red spot: pieces jump up to eight squares). Rules: left and right are as the caster sees the board; pieces always move the maximum they can; blocked pieces stay; a piece stays put if blowing it would leave either king in check; pawns never land on rank 1 or 8. Every player, boss and bot may get and cast them; the Rat King simply prefers the disease Hex spells.

### Hipsy Tan Chin (the Paladin spell)
A Conjuring OP spell. It summons a new Paladin (moves as a knight and a bishop, drawn as a knight wearing a bishop's mitre) on a random free square of the caster's own half of the board. Nothing is sacrificed and there is no limit. It never lands on a blocked square or where it would give check. The old Minor "Paladin" merge spell was retired. Available in the arena and in Quest.

### Cyclops spell tester
In Stage 1 level 4 (the mountain) a cyclops stands on a random reachable path tile. He asks "Do you know the secret?"; the answer `eye do` opens a scrollable list of every spell, and tapped spells go into the player's list for the fight against Juggernaut Jalca. They vanish on death, robbery or the next level. The level 1 spell teacher hints at him after the practice. Remove him before a public release (or hide him behind a secret link).

### Arena award odds (end of a game)
Nothing 50%, Subao Ve 25%, Basic 12%, Skilled 6%, Advanced 4%, Mastery 2%, OP 1%. Inside a level the four schools (Necromancy, Conjuring, Elemental, Hex) share equally, then the spells in a school share equally. Quest spells are not random: a villager's tier is the number of questions answered correctly, capped by level.

## Addendum 2026-12-27: level 4.1, the hot-air balloon (built)
- Files: `lib/quest/stage2/balloon.ts` (rules), `balloon-art.ts` (art), `components/QuestBalloon.tsx` (screen), wired in `QuestStage2.tsx` (step 6).
- First-person view only (from the basket, one hand on the rim). Analog stick like the mazes: up = burner (climb), down = vent (sink), left/right steer; the further it is pushed, the harder.
- The beach is an arc of radius `COAST_R` curving towards the city. The air carries the balloon round the bay at a steady speed, so the inside (over the city) is shorter in time. The city is full of skyscrapers (up to ~90 tall, tallest deepest in), so the shortcut needs height, which burns more propane but also has faster air.
- Always-forward drift (`windDrift`), plus small currents that grow with height; backward gusts only near the top.
- Propane: climbing burns most, holding height burns a little (more the higher), sinking is free. Empty tank over the sea or city = death scene; over the beach = a landing wherever it comes down.
- Hazards: seagulls with crabs (aim for the ropes with a short lag; dodge up or down), skyscrapers, jumping sharks (ripple first). Spells float in the air (5 B, 4 S, 3 A, 2 M, 1 OP; more over sea and city): ropes catch them, balloon bounces them, basket knocks them down. Caught tiers become hidden spells via `rollTierSpell`.
- Spells are grabbed with the hand: tap a spell; if it is within reach (3 to 26 units away, height -4 to +16 from the basket) the hand grabs it, otherwise it makes an empty swipe and is busy for 0.7 s. The balloon still bounces spells and the basket still knocks them down; the ropes no longer catch.
- The landing area is hidden (random spot on the beach, 1950 to 2250 along it, 110 long). Jalca Unchained's balloon is glimpsed in the distance twice, then descends 700 units before the spot (visible if no skyscraper is in the way) and lands on it. After landing it deflates in a puff of dust and stays lying on the beach as the visual cue.
- Ending: land on the hidden area = skip the crab-man; land elsewhere on the beach = the crab-man fight (4.2, not built). Landing flag and caught spells are kept in `QuestStage2` (`balloonLanded`, `skySpells`) for 4.2 and 4.3.
- A "TOO LOW" red glow warns when a roof or the water is close below the basket (you cannot see straight down).

- Endings stay in the first-person view (inside the basket): Jalca Unchained walks up after a landing, the crab-man after a miss, the sea rises over the rim with fins circling, a window wall fills the view in the city crash.

## 2026-12-27: level 4.2, the Crab-man (built)
- Shown only when the balloon **missed** the landing area (after landing correctly the stage goes straight on; 4.3 is not built yet). Picking 4.2 from the list with no sky spells gives two random Basic/Skilled ones.
- **Plays a step above Easy, in his own style** (`lib/quest/boss/crab.ts`): a 3-ply material search plus captures, so he never gives a rook or queen for a pawn and never allows a mate in one. Style bonuses: the **sideways crawl** (slides pieces along a rank, sits on the flanks early), the **pincer** (likes moves that attack two pieces at once) and the **brute** (takes the centre, wins material). Even trades of minor pieces or better cost him points unless he is 3+ ahead.
- **His spells** (not in the player's pool): **Pincer** clamps the two most valuable movable pieces of yours for 3 of your turns (blue overlay with a counter; a clamped piece can still be captured; the claw lets go if nothing else could move); at most one every 7 of his turns. **Tidal wave** from turn 14, at most twice, only when it would really wash 3+ pieces sideways (reuses the wind engine; Wind effect on the board).
- Fight set-up in `QuestStage2.tsx` (`crabFight`, Tricky rhythm, balloon spells as the player's extra spells). Scenes: `crab-art.ts` (beach, tipped basket, the rival's collapsed balloon in the distance, the crab sinking into the sand when beaten) with ESL talk in `esl.ts` (`CRAB_SCENES`). Win clue: Unchained went up the dunes, towards the old tower.
- **Spell visuals (2026-12-27):** Pincer shows one dark armoured crab per clamped piece, its claw starting high (3 turns left), then middle (2), then at the base (1) (`PincerCrabs.tsx`, `crab-fx.ts`). Tidal wave is seawater with a ragged breaking crest, drawn only as lanes over the squares each washed piece slid across (`WindFx.tsx` `TidalWave`, fed by `castSpell`'s `moves`).
- **Crab-man death scene (2026-12-27):** when the Crab-man wins by mate or resignation, `CrabDeathScene` plays an 8 s pixel scene (`stage2/crab-death.ts`: he snips the hero's head off, the head falls on the sand, he eats the body), then the Limbo bus stop, then the fight restarts. A draw keeps the old scene.

## Henn's egging quest, stage 1 (recruiting), 2026-12-27
- Perks `fe-on` (Henn told the plan, after he is answered), `fe-ok-<id>` (respect given, "let me know"), `fe-in-<id>` (joined the party): `lib/quest/forum/egg.ts` holds all the words and helpers. `isForumPerk` now includes `fe-`.
- `ForumTalk`: Henn's plan screens, the six recruits' respect speech (only after Nightmarish is beaten), Join / "let you know" / "Ready to join?". Henn says who is still missing until all six are in; when all are, he is excited (the march and egging are stage 2, not built yet).
- Four new talk-only townsfolk (ICP_Georgia, charm, Agnostic, MechanisusAF) in the town centre; Henn and Roboklop get an extra remark.
- Party members walk behind the hero (`ForumScene.party`, `trail`).

## Henn's egging, part 2 (the march and the mansion)
`components/QuestEggScene.tsx` + `lib/quest/forum/egg-art.ts`. Henn's "Let's go!" (after all six joined) opens a full-screen scene: march, five eggs each (held item goes into the bag via `hold(null)`), choices 1/2/3, tap-to-throw, crowd throws, ghost Mayor DOM ("That's not very nice..."), green 1/0 rain with cleaning agents, crowd flees. Finishing sets perk `fe-done`; Henn then remarks on "the day we egged the mansion". "Walk away" (choice 3 only) leaves without finishing.
