# Little Pilot — changelog

One paragraph per release, newest first. The service-worker cache name
(`cockpit/sw.js`) is the version: the iPad picks a release up on its next launch
from the runway menu.

Screenshots, recordings and per-release evidence are **not** in this repository.
They are generated locally by the scripts in `scripts/` and kept in the
gitignored `evidence/` folder; committing them is what took `.git` past 100 MB.

---

## v293 (2026-12-25): Captain Kite, a cat on a roof, and a runaway balloon

In his game: **Captain Kite has two new missions: he fetches a shy cat down from a roof, and he catches a runaway balloon with his yellow
line.** They come by themselves or with the radio button, in turn with the robbers: three taps, one after another, are all three. The cat is Pumpkin (the baker's), Socks (a kitten, Rosie's) or
Button (a big fluffy one, Granny Pearl's), on a water tower, in a roof garden or in somebody's washing. She may be fast asleep, have pigeons all
round her, or hop into a cardboard box on the next roof. One touch and she climbs on to Kite's head and rides there while he swings her
home; then all the cats of the street come running, for a giant saucer of milk, a giant ball of wool or a giant cushion. The balloon is a
giant snail, a giant octopus or a big bunch, and it belongs to Poppy, a drummer or the balloon seller. It drifts down an avenue, lower and
slower the longer it takes, so pointing always catches it; it may go pffft and zoom off once more, have a duck asleep on top, or lift him up over all the roofs.
He tows it home, ties it, pumps it up, and it ends with a hundred balloons, a parade or everybody bouncing on it. Six or seven steps, one
touch each. Nobody is frightened and nothing can fall, pop or get away. No way out leaves anything behind.
The cat's call shows her: a round white card with that very cat's face, at the ring. The ring in these two never lies over Kite: it goes out past him, just
as far as it must, and stays whole and clear of the buttons and the strip. The balloon in tow rides at his shoulder, under the strip.
In all three of his endings the radio button is there the moment a finger has given him Kite back, about six seconds in, not when the scene is over: he
taps, and the next mission is on; what the voice is saying about the last one it says to its end first. And Nick no longer runs off behind a tower: he
is found only when Kite's line in, and the picture behind him, keep him in sight (KR10).
`js/kitemission.js` is what the two share (`js/kitecat.js`, `js/kiteballoon.js`); the pointing, the ring and the line are the robbers' own, asked by whichever mission is on. `scripts/kite_missions_checks.js` plays both, and
`scripts/mission_row_checks.js` the three in a row.

## v292 (2026-12-25): every Starship launch is the catch, and the radio button is always there

In his game: **he taps the Starship, holds the fire button straight away, and it is the catch mission, every single time; and after
any mission the radio button is there at once, so he can play one after another without ever flying off to look for one.** Both are
what the parent found on the iPad the evening before: launching at once came before the radio's call and was an ordinary flight (so
was every launch after a mission); and the helicopter's mission ends landed, where the button was put away. Now nothing is waited for
on the pad, leaving is as before, and the ejector seat brings him back to a whole rocket. The voice says what a mission is even when he taps at once. Tapped on the ground, the helicopter takes off by itself. The monster truck had none where it
starts, inside its arena, and none from most places a mission ends: it is now led round the arena, never over the motorway, and has two
more places for the bus, one on each side of the road; the one it has just helped goes in a puff at the tap. By the car wash both
buttons are there. From far away the helicopter's way there is
still eight hoops, further apart, and as he flies it each hoop goes up over any town that has appeared on the way: laid at the tap, a
far one could take him straight into a building. `scripts/mission_row_checks.js` plays all five the way he does:
the card, no waiting, three in a row by the radio button alone.

## v289 (2026-12-24): he flies on round the world, and the same arms catch the ship (the double catch, second half)

In his game: **after the booster is rolled away he is in space in the ship: he lets three satellites out, flies all the way
round the Earth, comes home belly-first in a glow of orange with a double boom, and catches the ship with the same arms.** Then it goes
back on top of its booster, with lights, horns and confetti, and the whole rocket stands on its pad ready to fly. Twelve more steps
(13 to 24), one touch each; the voice tells every one. He can leave after the booster, as before: that half still has its own ending.
His drag moves only the glowing handle and the tower's arms: the ship eases round after the handle by itself, and letting go or pulling
the wrong way undoes nothing. Not under it, the ship hovers and waits; no bang is possible. Four surprises, one a flight, all seen
before any comes back: an engine that won't light, a windy catch, a night landing and a foggy one, with the tower lit up.
`js/doublecatch2.js`; the arms and the catch are one piece of code for both halves. The game's own satellite button stays away while the mission flies.

## v288 (2026-12-24): missions that don't repeat, and a radio button that starts one

In his game: **the three rescues are never the same twice running, and a glowing yellow radio button gives him one whenever he wants.**
On the mountain it is a climber, a painter with a big picture, a baker holding a wedding cake or somebody inside a tuba; on a snowy
mountain, a tall red rock or a green hill with waterfalls; their balloon ran out of puff, a giant snowball rolled down, or the ladder
broke; and a goat, a seagull or an umbrella comes up the rope too. The ship carries sailors, a giant cake or an enormous rubber duck,
and has a smoky engine, an octopus hugging it or a coat of seaweed, by the rocks, a lighthouse or a palm island; dolphins, a gull or a clapping seal come home with him. The bus is a school bus, a band's or an ice cream bus, stuck because of a cow, some
ducks or a fallen tree, in the field, the pumpkin patch or by a lily pond, and a pig, a frog or a goose turns up to help. Somebody different is waiting at the end each time. Every part
comes once before any comes back, also after the game is closed and opened. Captain Kite's robbers are dealt the same way. The steps,
the controls and the time are as they were. The car wash button stays away while
a rescue is on. The radio button is in the helicopter (below the missile), the speedboat, the monster truck and with Captain
Kite; the flares still come by themselves.

## v287 (2026-12-24): he catches the booster with the tower's arms (the double catch, first half)

In his game: **standing on the pad in the Starship, the radio calls: today the tower will catch the booster, right out of
the sky. He launches as he always does, and he is in it.** The parent: "HE moves the tower's arms: drag them to line up
with it, and they close by themselves. Clang." Twelve steps, each one touch: lift off, tip it over, light the ship's
engines, let the booster go, turn it round, fly it back, its little wings, slow it down, open the arms, **drag the arms
under it until they turn green**, sound the horns, and tap the truck that rolls it away. Then he is flying the ship
on, high up. The first time, one engine will not light and the others save it, as really happened. Nothing in it can bang:
not lined up, the booster hovers and waits as long as he likes, and after a minute the help brings the arms with him. The
house button and the cards leave it at any moment, and a launch without waiting for the call is an ordinary flight; so is the
next launch after one of these, and the radio calls again on the one after that. The catch is seen from low down near the pad,
looking up: the booster comes down huge between the arms on a long flame that lights the tower, they dip under its weight, and
lights run up the tower with the horns. For every rocket: the ship shows up against black space, the lift-off is a warm glow
under the buttons instead of a white flash over them, and the tower's idle arms no longer cross in an X. The
voice tells all of it. New: `cockpit/js/doublecatch.js`, `TUNE.doubleCatch`, 31 lines and 11 cheers; checks DC1 to DC8 and a
row in the leaving matrix. Next: the second half, where the same arms catch the ship too.

## v286 (2026-12-24): touch a place and Captain Kite goes there; a robber in a bathtub on wheels

**He touches a roof, a wall, a street or a robber, and Kite swings to THAT and lands on it.** The parent: "Captain Kite is very
hard to steer ... Make it 'touch a place and he goes there'." A bright ring sits on the exact spot all the time he is on his
way. If a tower is in between he goes round it and comes straight back on course; a drag to another place turns him at once; a quick
tap is enough; let go in the air and he lands on the nearest roof ahead, with the ring on it first. On a roof he stays until the next
touch. He is slower and turns quicker, and the camera stays behind him and looks where he is going. Ten roofs, 48 to 571 m
off, with a four-year-old's wobbling finger: the old steering reached 1 of the 10 within a minute each, the same upright; now
all ten, both ways up, straight there (`scripts/hero_roofs.js`, check K14). A touch on a robber holds on to him as he runs, even a tap.

Sometimes Pudding Paul now gets away in a bathtub on wheels. It wobbles down the middle of the avenue honking its shower head,
suds flying, the stolen cake (or trumpet, or teddy) tied on behind, and boings over every crossing on its springs, so it never
meets the traffic. It tires like they all do: a wheel hops off, it stops, Paul climbs out puffing, and the yellow line has him.
The rest of the robbers is easier to see and funnier: the camera looks down to them as they run; the line stops at the
shoulders, so a cross face and kicking feet stick out of the parcel; they go down the chute head first with their legs waving
out of the top; in jail they cross their arms, and a rubber duck sits on Nick's head. The big ring no longer sits on Kite
himself when a robber is far off, and the arrow shows the way to the police station as soon as the parcel is up. At the end
the ducks come back: a fountain of them out of the chute, over the cheering square.

## v284 (2026-12-24): the real names

The cards say what his cars and his rocket really are, in the same voice as the rest: "Tesla Model Y!", "Cybertruck!",
"Corvette!" and "Starship!". Nothing else he hears used the old names. From now on real vehicles get their real names.

## v283 (2026-12-24): Captain Kite catches the robbers

While he swings as Captain Kite, a flare goes up over a roof and the radio calls: two robbers have taken the baker's giant cake
(or the golden trumpet, or the toy shop's teddy). A big yellow arrow shows the way. The tall thin one runs over the roofs, the
short round one along the pavement. He points at one and Kite swings there by himself; the yellow line winds the robber up like
a parcel, legs wiggling, a bow on top. They tire and sit down puffing, so he always gets them. He swings the parcel to the
police station in the middle of New York (a blue lamp, a blue beam in the sky), touches once, and down the chute it goes: the
door clangs, the robber sulks behind the bars, and rubber ducks tumble out of the first one's sack. With both inside, he sends
the loot home and the city cheers. Nobody is hurt. Nothing starts unless he swings that way, and swinging off or the cards ends
it. What they took and how they run is picked anew each time, never the same twice running. Runners only: the silly car is next.

## v281 (2026-12-23): the ship rescue, clearer where he pulls and at the bridge

In his game: **when he pulls the ship away he now sees his boat, the ship and the rocks it must not reach in one picture,
and the drawbridge rings its bells before it opens.** The ring stays on his boat through the pull, with the arrows starting
clear of it and the spray low and to the sides. At the bridge the road cars hurry off before the spans move, for the yacht
too: none hangs in the air where the road was, and the ones that come later queue at the line. A drag that starts on the bridge's ring, or on the ring back to a step, is
his steering, like on the hoops. If he is put far away with the ship on his line, the rescue ends quietly instead of
stretching the rope across the harbour. Working out the way over the water no longer holds the picture still when he taps a hoop. New
checks: BR13 (the bridge) and BR14 (put far away), and two more drags in BR11.

## v279 (2026-12-23): he can tow a drifting ship off the rocks with the speedboat

In his game: **driving the speedboat, a red flare goes up out at sea and the radio calls: a ship's engine has stopped and
the waves are pushing it toward the rocks. If he goes, he throws it a rope, pulls it off and tows it home.** The parent:
"Speedboat: tow a drifting ship off the rocks before it hits." Ten steps, each one touch: the glowing hoops out to the
ship, in close to its bow, tap the sailor to throw the rope, tap the yellow post to tie it, point the boat away from the
rocks, pull, tow it through the hoops, tap the drawbridge to lift it, in to the quay, and let the rope go. Then the ship
sounds its horn, everybody cheers and the harbour's fireboat throws its water over them. The ship can never reach the
rocks: its drift dies away short of them, however long he takes. If he ignores the flare it goes quiet; if he drives off it
ends quietly; it calls again later. It never calls at the ski jump, the lock, the fire or the yacht's garage, and his drag
is still how he drives: a drag that starts on a hoop is only a drag. With the ship on the rope, or while the rescue drives,
a touch of anything is a bump and never a bang; the rocks turn him aside. The voice tells the whole story (22 lines). New
checks: `boat_rescue_checks` (BR1-BR12) and three rows in the leaving matrix.

## v278 (2026-12-22): he can pull a stuck school bus out of the mud with the monster truck

In his game: **driving the monster truck, a red flare goes up and the radio calls: a school bus has slid off the road into
the mud. If he goes, he winches it out, tows it back to the road and the children go home to their families.** The parent:
"Monster truck: pull a stuck bus out of the mud." The bus is really there, whoever calls: a yellow school bus sunk in a big
patch of mud, everyone waving at the windows, and driving up to it brings the call at once. Ten steps, each one touch: the
glowing hoops to the mud, back up to the bus, the winch hook out, across to the red ring, lock it, the two orange mats under
the wheels, then the big pull (three heaves, mud flying, the bus rocking higher each time, and out it comes with a squelch),
the tow along the hoops to the road, unhook, and a tap to wake the bus. It honks, pulls away on to the lane past him with
confetti out of its windows, and stops where the families are jumping for joy. Brian tells it, what and why at every step.
Never forced: ignored, the flare goes quiet; he can drive off at any step and the bus just waits. The mud slows the truck
and never holds it. The bus cannot be crushed, climbed or banged, and the people skip out of his way. It never calls while
he is in the arena, crushing cars or watching a show. Built as a def of v275's rescue kit (`truckrescue.js`), which gained a
def's own numbers and its own way on to a spot. After the review: the ring back to the spot takes him round the bus, never
into it; a ring for something out of the picture stands beside his truck, not on it; the sky's gold gates are out of a
rescue's pictures; the strip's hook looks like a hook; nothing is built behind the open cards. `truck_rescue_checks` TR1-TR14.

## v276 (2026-12-22): Captain Kite, the swinging hero

He can now swing between the skyscrapers of New York. There is a new card on the picker, a hero in an orange and teal suit,
and a voice says "Captain Kite!" as he taps it. He puts one finger down and points where he wants to go: a bright yellow line shoots
from the hero's palm, sticks to a building that way by itself with a bright star, and he swings in a big arc high over the streets, fast at the
bottom, floating at the top, and on to the next one for as long as the finger is down. Finger up, and he flies off the
swing with a somersault. Left alone he glides down on his long scarf, and a line takes him up to a roof, or he lands on his
feet on the pavement and hops back up. There is no timing and no way to fall: he goes round the towers or over them, runs up a wall he meets (a finger to the side pushes him off it), is
turned back at the city's edge, and nothing about him can bang. The wind rises with his speed, the line twangs as it catches,
and now and then he whoops in a boy's voice of his own ("Woo-hoo!"). He is our own character: a teal mask with round
goggles, a big kite on his back, a kite-tail scarf (his colours are `TUNE.hero.suit`, his name one line in `VOICE.md`). There is nothing
for him to do yet but swing, on purpose: that comes after he has been watched playing. `cockpit/js/hero.js`; checks in
`scripts/hero_checks.js`.

## v275 (2026-12-22): he can rescue a climber off a mountain with the helicopter

In his game: **flying the helicopter, a red flare goes up over a mountain and the radio calls. If he goes, he winches a
stranded climber off the peak and flies them home to their family.** The parent: "Rescues with his other vehicles ... a
flare and a radio call when he is in that vehicle. Never forced, and he can fly or drive away." There is a mountain now by
each city, in the helicopter's world only. Ten steps, each one touch: the glowing hoops up to the peak, over the top, open
the door, the line down, the hook across to the climber's hands, clip them on, wind them up, in through the door (they give
a thumbs up in the window), the hoops home, and down on the green pad with the heart. Then the climber hops out, the family
jumps for joy and a rainbow goes over. If he ignores the flare it goes quiet; if he flies off half way it ends quietly;
it always calls again later. It never calls while he is at the toy
blocks, and a call that is up goes quiet if he makes for them. The climber can only ever be on the ledge, on the line or safe inside, a bang included, and
nothing can be fired while someone waits. The mountain is a floor to the helicopter: he rides up over it, it never bangs
him. Mission Control's voice tells
the story. The ring he taps, and the hoop in it, are always whole and clear of the buttons, the strip and the dials; when the
place is off to a side or behind him, an arrow in the flare's colour says which way. The down button stops well above the
climber. Built on a small rescue kit (`rescuekit.js`) for the speedboat's and the monster truck's,
which come next. New checks: `heli_rescue_checks` (HR1-HR10), the leaving matrix and the voice's table.

## v274 (2026-12-18): the jumbo jets' cards say "Emirates!" and "Delta!"

The parent: "for the jumbo jets there is an emirates plane call it Emirates ... it's delta airlines". The two airliner
cards on the picker now say "Emirates!" and "Delta!" (were "Jumbo jet!" and "Big jet!"), Brian as every card, recorded
once on this Mac (VOICE.md is the script). Nothing else changed.

## v273 (2026-12-17): every tap on the picker is answered at once

In his game: **the card he taps bounces and lights the instant he touches it, even while the game is still opening**,
and if the game is not ready yet a spinner turns on that card and his vehicle starts by itself the moment it can -- no
second tap, and a tap on another card meanwhile changes his mind (the newest tap wins). The parent: "sometimes when the
game opens, he taps a vehicle on the picker and nothing happens. He keeps tapping, and only after a while does it
respond." Why: the picker is plain markup, on the screen from the first paint, but nothing listened to it until
input.js had loaded (about 1.4 s into ~80 files on a warm start, 3 s cold, at an iPad-like CPU), and the game is not
built until main.js has run (12-15 s here, the CPU slowed four times); a tap before input.js went nowhere, and one in
between was half-applied and could be undone by the relaunch restore. And on the first launch after every release the
new service worker reloaded the page if he was on the picker or the place screen, throwing his tap away and loading
again. Now a small script ahead of all the game's files catches every tap from the first paint (index.html THE EARLY
TAP), the choice is held and started by main.js as its last act (input.js pickerChoose, the same path a tap takes, the
same voice), and a new release waits for the picker's own button or the next launch. Measured (picker_tap_checks: the
page cold with the network slowed, and warm, the CPU slowed four times, a tap every 100 ms from the first paint): before,
cold, no tap answered for 3.1 s and none until input.js had loaded; warm, 1.1-1.4 s; after, every tap's card reacts
within 2 ms of the touch reaching the page (cold, warm, and A-then-B, which starts B). Still to do (QUEUE): a tap that
lands while one big file is being run still waits for it -- race.js (4.2 s at four times slower), london.js (2.3 s),
streets.js (1.2 s) and the first frame build their whole worlds in one go at load.

## v272 (2026-12-17): the tower's line stops on the frame he bangs

The 2026-12-17 nightly found a tower line ("Right on the line. Lovely!") still speaking for one frame after a bang in
the plane: the voice is read at the top of the frame and the bang comes later in it, so the cut came a frame late. Now
`update()` (flight.js) is the frame (`updateFrame`) and then `voTowerAfter()` (voice.js), which cuts a tower line the
same frame a bang or an eject begins. Nothing else in the frame moved; the random stream is untouched. The nightly
rolled the server back to v262 for it (v271 went out at 05:54 on top).

## v271 (2026-12-17): his game looks as it did before the dusk; the dusk waits behind ?look=new

The parent, after playing v266: the F-35 had lost its shading, and New York at dusk is not wanted in his game. So his
game (no parameter, the home-screen app) is again exactly what `?look=old` draws: no dusk, no look renderer, and New
York's look-buildings and the look's sea off too (`LOOK.isNew` only with `?look=new`; `TUNE.lookCity.live` and
`TUNE.lookMat.live.on` false). Not one dusk file changed: `?look=new` is v267's dusk exactly, and `?look=v265` is
still v265's game. Kept from since: the voices, the picker's names, the signals' lens fix, the picker-tap fix, v267's
mirror (it sleeps without the look). The F-35 on the runway, chase view, 1024x768: its pixels' luminance spread is
0.190 against v262's 0.188 (mean 0.352 against 0.348) -- the shading is back; under the dusk it was 0.156 at a mean
of 0.52, the washed-out plane he saw. The checks follow: everything that measures the dusk loads `?look=new`, and
the pins v266 moved for the dusk are v265's again (the race venues' draws from the runway, the bench, the rescue's
cover, the picture baselines); LK0 holds the default to `?look=old`'s.

## v269 (2026-12-16): the planes' tower talks to him

In the **little plane, both big jets and the fighter**, a friendly airport tower (a new voice: **Matilda**, a warm
woman; Mission Control stays Brian) now talks to him at the four moments of a flight, and is quiet in between: **"Cleared
for take-off!"** as his finger starts the roll, **"Lined up. Nice and steady!"** as an approach to a runway locks on
(once an approach), **"Lovely landing!"** as the wheels touch, and **"Hello, pilot! Welcome to California!"** the first
time this session he flies into range of a city he has not been at (New York, California, London; where he starts
counts as been). Two or three wordings of each, never the same twice running; 15 lines, 221 KB, recorded once on this
Mac (`scripts/voice_record.py --acts tower`, VOICE.md's `### act tower`), cached for offline and decoded as the page
loads with the picker's names, so the first take-off is never silent. One line at a time: her newest cuts her last; she
never talks over Brian (a card's name speaking: hers waits up to 1.5 s, else is dropped); nothing in the game waits on
her. Silent on a bang (a line speaking is cut and nothing is said), in dad mode, behind the picker, and in every other
vehicle (the helicopter included). Every number in `TUNE.voice.tower`; `voice_checks` VT1-VT5 (a whole flight New York
to California: each line once, in order; a minute's cruise silent; never two at once; a bang and dad mode silent).

## v267 (2026-12-16): the night's checks finish again, with the dusk on

The first whole night with the dusk on (v266's) ran out its 300 minutes and judged nothing. Why: four of the six
shards were stopped as "stalled" in the middle of one long page call each (twenty events and five shuttle acts flown
in one go: four minutes alone, past the 20-minute line under six workers with every frame dearer at the dusk), and
the rescue, the ride, the telescope, the touch-reach and the dusk's own checks, missing from the cost table, were
claimed last -- so they ran one after another on the one shard left. Now a page still simulating frames says it is
alive (a stuck page still stalls; a module that runs for ever is still stopped, at 150 minutes now: the satellite act
is an hour and more at the dusk), the cost table is re-measured from the last whole night, and the drive down every
New York street is one street in four a night, a different quarter each night (every street within four nights; the
lamp posts it was written for have not been solid since v266, and DK11 holds every street clear). In his game: **the
Corvette's mirror is quieter at the dusk** -- its glass, flames and all, takes the place's light (at New York's dusk
it was the brightest, most vivid thing in the seat view; the flames still show). Re-aimed to the dusk being the game:
the sky's moods (rain, snow and night show in New York and in California, and the sun brings back that place's light:
New York's dusk with its windows lit, California's day), the rocket's plume (it lights New York's pad at the dusk, as a
real launch does, and never California's by day), and the car screen's second tap (made where the screen is on the
frame he taps, through the canvas's own touch: the old one tapped where a still-rolling car's screen had been 50
frames before). A machine asleep is no longer read as every shard hung (the first full run was voided by an 84-minute
battery sleep). Two of the dusk's own checks that had never run in a whole night: DK12e read a cable from the solids
(cables are drawn and not solid since v266: it threw), and DK12a's climb to orbit is held to the sky's own ease to
space, never a cut. The whole harness with the dusk on: 134 minutes, 2079 of 2083, the four the above and two
modules timed out under load (toyworld's screenshot, lights_police's page load), rerun alone.

## v266 (2026-12-15): New York is at dusk

His game has a new look, with no switch: **New York is always at dusk** -- ten minutes after sunset, the sky hot at
the horizon and violet overhead, the windows lit, lamps along the streets, the bridges and the shore, two boats on the
river. California is as sunny as it was, London is as it was, and the light changes gradually as he travels between
them (one table says where: `TUNE.dusk.place.table`). Off Earth (Mars, the Moon, orbit, the station) and anywhere in
dad mode the light is the day's. `?look=old` is the way back: the game exactly as v265 drew it (the random stream is
the same with it and without it). What had to be true first, and is checked: **the signals** -- every head whose lens
he can see shows its lit lamp as a whole disc, narrowed only as the lens itself is seen narrowed, and green and amber
are as big, as bright and as saturated as red, which is kept exactly (DK14 measures every head in the frame from the
stop line and a block back; v265 drew the cross street's heads as a pinpoint or dark). **Nothing new can bang him**:
the dusk's thin things (bridge cables and hangers, every lamp post and arm, the flood masts, fire escapes) and the
bridges' piers are drawn and not solid -- a bang on a lamp post is worse than none, and the river under the bridges
is as open as it was (the speedboat through the two piers that stand in the water, a finger held, never bangs;
the other six stand on land); the bridges' stonework and truss, roof tanks and the two boats are solid, with the alarm first and a put-back that is clear of them. No post stands on a road, a runway or a race's
lap (DK11). Nothing of the dusk is built outside New York (DK12). The cull that keeps New York inside 300 draws never
hides a thing of the game's: the race in progress, the rings, what the set-pieces own, anything that moves (DK13).
Nothing reads a stale shadow at dusk (LM4b). Also: the land now loses its green late, with the sky, on the way in;
the boats' wakes are light and short; the paint clouds, rainbow and rings over the airfield keep their colour.

## v265 (2026-12-15): the dusk goes where New York is, behind `?look=new` only

One thing changes in his game, and it puts something back: a lit window's glow in New York is exactly what v263
drew (v264 had let it wander by a few percent; a check now holds it). Everything else is behind the switch.
**The light is now a function of where he is.** New York is at dusk, California and London are by day, and flying
from one to the other the light changes gradually with the distance flown: no button, no clock, and no snap (a
straight flight at 150 m/s moves nothing of the sky, the fog or the lights by more than 0.002 from one frame to the
next). The sun's shadows fade out as the dusk comes and the soft shadow under him fades in; a card of the picker or
a relaunch is a cut to that place's light. The sky button's night still goes to night from wherever he is. The
review's findings are fixed too. **A bang on the ground or the water beside the bridge no longer puts him back
facing its cables**: wherever an aeroplane or the helicopter is made whole, the way on is asked as well. The cull of
far specks runs only over New York, never on a target within reach, and never on his vehicle from the frame it is
his. The shadow under him is strong within six metres of the ground and dies away with height, so it is his height
cue and never a black hole in the river. The signal one block back is a bigger disc, the street's white lamps are
tamed from the driving seat and drawn under the signal, unlit lenses are neutral dark, and the signals now read at
least as well as by day at every step from day to dusk (the table is a check). Lamp posts and masts have a pale
shaft, the boats' wakes a smooth edge, and the car's cabin is no longer near black. The dusk's, the bench's and
the game-speed tests' per-release slices are cut down (nothing deleted, the rest runs nightly), but the per-release
run is still 42 minutes for a change this wide, not twenty: `QUEUE.md` says why.

## v264 (2026-12-15): New York at dusk, behind `?look=new` only

One thing changes in his game, and it is a fix: **the traffic signals' lenses are drawn again.** Every session begins
in his plane on the runway with no signal near, and three.js sized the lamps' colours for the lamps awake at that
moment (one); once he drove to a crossing every draw of the lenses read past that buffer and the iPad drew none of
them (he read the signal by its halo alone). The colours are now sized for every lamp when the signals are built
(`lights.js`; `lights_police_checks` part 8, red on v263: one colour for 360 lamps). Nothing else changes without `?look=new`: the shared stream
is SAME and the eight pictures are the same. With the switch, the look is held at dusk, ten minutes after sunset, built from the parent's description of
the place (`cockpit/js/lookdusk.js`, `TUNE.dusk`). One afterglow band is shared by the sky, the sea's mirror, the
buildings' glass and the haze, so they agree; the sun, its shadows and most stars are gone. Windows light by the floor
in offices and by the room in homes; roofs carry beacons, lamps, skylights and planting. The bridge is dressed with
hung cables, stone courses, piers and a string of lamps; a ferry and a tug cross the harbour; every New York street has
lamps, the traffic has head and tail glows, the signals' lit lamps glow larger, the runway has its lamps and a lit
apron. There is no bloom and no post-processing (`TUNE.dusk.bloom.on` is false). His vehicle is lifted by its own
colours so it stands out at least as well as by day. **Its solids**: everything the dusk draws and nothing else had is
in `solids.js`'s one registry (`lookdusksolids.js`): the bridges' courses, piers, arches, cables, hangers and truss,
the apron's flood masts, every lamp post, the roofs' furniture, the ferry and the tug. The crash alarm sweeps thin rods
(cables, hangers, masts, posts) along his path, beside v263's one walk of the registry. **With v263's merged draws**:
the dusk hides small far things for the length of a draw and `perf.js` keeps a merged mesh's originals out of the draw,
both by the thing's `layers`. Merged as they stood, the cull took a batch's stand-in away for a draw, the batch
dissolved, and the stand-in was put back on a mesh no batch held: some 720 to 830 meshes a view never drawn again.
Now the cull leaves a batch's originals alone and hides the batch itself when all of its originals are too small, and
a stand-in put back after its batch has gone hides nothing (`dusk_checks` DK6: the layers of everything, clones, rays,
the picture with the merging on and off). The five views, the iPad both ways, draw in 173 to 238 calls with both, 13 to 56 fewer than the
cull alone.
**Its checks**: `dusk_checks` (signals, clones and rays, solids, the bench's hook, the draw budget), and `look_checks`,
`lookcity_checks` and `lookmat_checks` judged under the dusk. `lookmat_checks` LM3 and LM4 were stale under the dusk and are rewritten to
pin what holds (the environment map kept up in the update at the hour the look holds; no shadow on Earth at dusk, the
sun's shadow as before when switched back on). **The bench**: on `?bench=1&look=new` the measuring page has the row
"the new look at dusk over the river", through the look's own path and draw at pixel ratio 2 (the page's keep-the-size
step put it back to the base's ratio on every frame until now), and the rows after it are at the base again. The page
says in plain words when the row is absent because the address lacks `look=new`, and on `look=new` that the other
rows there are not his game today. A run stopped inside the dusk row puts his vehicle back.

## v263 (2026-12-14): the same game for less work a frame, and a measuring page that can be trusted

Nothing he will see: every picture is the same, pixel for pixel. The parent's bench on the real iPad said his game
runs at about 51 frames a second, that pixels are nearly free and that the cost is the number of draws and the work
the processor does each frame. So this release cuts both where the cut cannot be seen. A new file, `perf.js`, does
it without touching a single builder. (1) Draws: an airfield, a bridge or a venue is hundreds of small boxes, one draw
each; boxes that hang off the same parent, wear the same plain paint and have stood still for a second and a half are
now drawn as one. The originals stay where they are for the walls, the bangs and everything that looks them up, and
the moment the game touches one (a bang hides it, a door opens, a truck drives off) the merged draw is dropped before
that frame is drawn. A frame at the New York airfield goes from 606 draws to 379, over the city 657 to 477, at street
level in the car 694 to 499, on the approach 599 to 381, in the bench's climb 654 to 442 (the harbour view was 161 and
is 158). An original is kept out of the draw by its layers object saying no while the scene is being drawn and at no
other time, so a finger's ray still hits it (the helicopter's pick, the Mars drone's) and a copy of it (a dropped
booster, a stage, a fairing half, the shuttle's boosters and tank) is drawn like any other thing; `perf_game_checks`
flies those drops and makes those touches with the wins on and off. (2) The crash alarm asked all ten thousand solid things "is his path about to hit you?" five times a frame while he
flew, the dearest thing in the frame besides drawing; it now asks once, and asks "are you anywhere near?" first. The
answer is the same one. The logarithmic depth buffer stays on: without it the sea's foam band spreads over the sand and the
runway's dashes under his seat change, so it cannot be called invisible (`evidence/perf/profile.md` has the list). The measuring page
(`?bench=1`) now warms up for four seconds before it measures and for a second after each setting, runs BASE first
and again last and states the drift between the two, shows the processor's time per row split into the game's update
and the drawing, and has one row per win of this release with that win switched off, so before and after are on one
page. A row for the new look at dusk over the river appears by itself once that look ships. New checks
(`perf_checks`) draw six places with the wins on and off and compare the two frames pixel for pixel, ask the crash alarm
and the walls both ways at 6,000 places, and pin the draw count
of each place so it cannot creep back.

## v262 (2026-12-14): a second engine sits beside the game, switched off

Nothing he will see, and nothing changes: his game loads the same two engine files in the same order and plays as it
did in v261. What is new is a way to try a newer engine without touching his game. The whole game can now run,
unedited, on three.js r187 (today's is r128, from 2021) -- the first step towards the new look, which needs it. The
new engine is one extra file (`cockpit/three187.js`, 0.8 MB, cached for offline with the rest) that only a device
told to will load: open the game once with `?engine=new` and that browser stays on it; `?engine=old` puts it back.
If the new engine cannot start on a device (no WebGL2, or the file did not load or run), the page clears the
setting and reloads on today's engine by itself. On the new engine the game is made to look and behave as it does
today (colours, light, the shapes' roundness, the cities' roads); the differences that remain are small and listed
in `scripts/next/three187_shim.js`. The file is built from the vendored r187 by `scripts/next/build_three187.js`,
and the gate refuses a copy that is not what its sources build. The new engine also stops drawing from the game's
shared random numbers (it has its own for its ids), so on it one mesh more or less no longer moves the traffic.
For the harness: `HARNESS_ENGINE=187` runs any module, or the whole fast tier (`gate.js --run --all`), on the new
engine; such a run is a measurement and never a shipping verdict, and the nightly unsets it. The parent's
measuring page (`?bench=1`) leaves its bloom setting out on the new engine (that bloom is r128's own).

## v261 (2026-12-14): New York's new buildings can never be an invisible wall; the city never changes under him

Nothing he will see. v260's buildings are drawn by their own shader, and nothing asked whether that shader works
on his iPad: had it failed there, New York would have been undrawn and still solid. It now has the guard the sea
has. Before the city is swapped, each of the look's materials is drawn once into a four-pixel target, the way the
city will wear it, and the programs asked whether they linked; and after every frame that actually drew the look,
each of its programs the real scene compiled (its lights, fog and shadows) is asked once. A failure at either
point gives him the city as it shipped before v260, drawn and solid, for good; a lost context is not counted as the
shader's failure. To undo a swap already made, the old city's meshes are kept: 1.2 MB of arrays (their GPU buffers
are freed). The same second question for the sea used to be asked on its second frame whether or not the sea had
been drawn (a relaunch restored in space draws none), so it could be asked of nothing; it now waits for a frame that
drew the sea. And the swap has one rule: only while the picker is open, or before the game's first frame out of it
-- before, a file that arrived in the first 8 seconds could change every building while he drove. Checks: LC11
(by the game's own frames), LC15 (the shader forced to fail at each point), LW9. Tooling, no game change: the
picture comparison is its own module (`visual_checks`) and runs in the fast tier for the files that decide the look;
the harness's stall watchdog counts a page call that came back as a sign of life and stops any module at 90
minutes; the nightly's rollback walks in one ssh session; the crane's and the sled's picker checks run per release.

v260 also went out with three checks red, and the server was rolled back to v259 for it. Two were one cause: to size
the fade round his vehicle the look measured it with three.js's `Box3.setFromObject`, which rewrites the world
matrix of every part and gives every geometry a bounding box -- every thirtieth frame, anywhere in the world, to a
vehicle the file does not own. On frames that are not drawn, a hidden body's matrices are otherwise left where they
were, so the race's check of the start lamps from his seat found his own hidden body in the way, and the toy
track's check of its fork signs read 0.47 s for 0.65. In his game every drawn frame brings the matrices up to date
anyway: nothing he saw changed. The look now works the box out in matrices and boxes of its own and writes nothing
(LC16; `=writes` is v260's way). The third, LM8, compares his car on a New York street under `?look=new` with the
look's materials on and off: in his game the car stands out MORE on v260 than on v259 (12668 pixels against 10457,
contrast 151.9 against 130.8) and under `?look=new` the materials' reading did not move (12024 against 11965); the
ratio fell because the picture it is divided by got better. Its street floor is now v259's game; the gap to today's
is printed and queued for when those materials go live. Tooling: the nightly has one wall-clock limit of 5 hours
(killed, LATEST says it timed out, the lock freed, nothing rolled back); the inline checks have a ceiling of 120
minutes; `UPDATE_VISUAL` is refused by `gate --run` and by the whole harness.

## v260 (2026-12-14): New York looks finished -- worked buildings, shopfronts, street trees, in his game

The parent: the game looks plain, "the blank box buildings"; New York should have "rows of windows, some lit warm
yellow; rooftops have clutter (water towers, vents, ledges)" and "no bare ground anywhere"; and "ship each place
when it passes". New York's blocks are now drawn from a second model the city generator makes
(`scripts/city/look_city.py`, run by `build_city.py -- --look`; `cockpit/models/city-ny-look.glb`, 2.1 MB,
precached): brick buildings with framed windows, sills and lintels on their lowest floors, shopfronts with striped
awnings, doors and steps, fire escapes, cornices and parapets; towers of glass that give the sky back; roofs with
stair huts, vents, skylights, planters and a water tower on about one in four; and on the pavements trees, lawns,
lamps, benches, hydrants, bins and bus shelters (no words on anything). Nothing he drives on or into changed: the
streets, the signals, every solid and the random stream are the city's as before, and everything added is
non-solid, kept 22 m (trees) or 15 m (props) clear of every corner so a side road's mouth and the signals show,
and dissolves round the line from the camera to whatever he is in (wider for a wing or a monster truck).
`cockpit/js/lookcity.js` swaps the meshes in one step after the city as it shipped has loaded; the game's first
frame waits for it (up to 8 s, then he starts in the old city and the swap waits for the picker, never under him).
Without WebGL2, with a bad or missing file, or on any error, New York stays exactly as it was. Cost in the busiest
views: at most +20 draw calls and +150k triangles a frame. `?look=old` shows the city as it was (the checks' and
the pictures' "before"). Checks: `scripts/lookcity_checks.js` (LC1-LC14). Pictures: `node scripts/lookcity_renders.js`. The nightly's picture baseline moves with it (`scripts/visual_baseline.json`, regenerated and looked at): `ny-skyline-chase` (the look's blocks under the plane) and `rocket-pad` (New York's far skyline behind the pad); `night-skyline`, `runway-ny-cockpit` and the other four scenes kept their hashes. The signals were measured against the old city at the same moment of their cycle (LC7, judged at 90% from his chase camera): they stand out 97 to 100% as much, with nothing added to the lamps.

## v259 (2026-12-13): the sea looks like water (and the rest of the new look waits behind `?look=new`)

The parent: the game "looks cheap" next to browser games an AI builds in an hour, "this is more about quality", and:
ship each piece when it passes. **The sea passed, so he gets it now.** It is the same flat sheet at the same height
(water is still `terrainEff < seaLevelAt`; nothing he bumps, floats on or lands in moved), but its surface is three
drifting trains of ripple, each at its own angle, that mirror the sky he actually has (day, dusk or night) by the
angle he looks at them, glitter under the sun, show a turquoise bed in the shallows, break into soft foam where they
meet the land, carry his boat's shadow and a white wake behind it. The boat's octagon spray puffs are gone: the wake
is on the water now. Round his own hull the mirror eases off, so a white boat still stands out against deep blue. The
lock's chamber and dock wear the same water, so no flat blue slab stands beside it. It runs on the game's own clock,
adds no draw call, and if an iPad's driver will not compile it (it is written for the old WebGL1 ones too) he keeps
today's sea, never a missing one. `TUNE.lookMat.live` lists what is live (`water` only); `?look=old` in the address
is his game without it. **Still behind the hidden `?look=new`**, each with its own switch, until each passes: a film
curve (lit surfaces roll off to white instead of clipping), an environment made from the sky's colours that his
vehicle's paint, glass and metal mirror (built bodies become glossy by a table, every colour kept), and the game's one
shadow map centred on his vehicle. None of it is a post-processing pass. New file `cockpit/js/lookmat.js`;
`lookmat_checks` LM1-LM11 (the param) and LW1-LW8 (his game).

## v256 (2026-12-13): the picker's names are ready before his first touch

The parent: "Don't leave the silent-first-tap risk to chance. The picker names are tiny: download and decode all of them
while the game is loading, before his first touch, so the only thing waiting on the touch is permission to play. Keep
them in the service worker's cache so later launches have them instantly. If a name still isn't ready when he taps, play
it as soon as it is, as long as he's still on the picker, instead of dropping it after a second." Until now the 23
names were downloaded as the page loaded but only decoded at his first touch, and a name not ready within a second of
its tap was dropped, so his very first tap could be silent. Now all 23 are downloaded and decoded while the game loads,
with no touch, in a small decoder of their own (an `OfflineAudioContext`: it makes no sound, so the iPad needs no
touch for it); the game's own audio is made and switched on by his first touch exactly as before, for every other
sound. If the iPad's audio then runs at another rate than the names were decoded at, each is decoded once more in the
background (till then the first decode plays). The files were already in the service worker's cache and asked for at
exactly the cached address, so every launch after the first has them at once; a check now holds that. A name not ready
at his tap is said the frame it is, with no time limit, as long as a picker screen is still up; once the game has
started it is dropped, so a name never arrives late over the game. On his very first touch a name that is decoded and
waiting only for the audio to be allowed to play is said over the start (within `TUNE.voice.pickUnlock`, 1 s). The
newest tap still wins (one waits at most), a decode that fails is tried once more and then left, and the page hidden
drops whatever waits (v255's review notes: the wait ran on a clock that stops while hidden; no retry). `pickLate` is
gone. Checks (voice VP7-VP14, each red on v255 first but the cache one, which v255 already met): decoded before any
touch; a held-back name said 3 s on while the picker is up; never said once he has left; two taps, only the newest;
the cache and the address; the first touch; the retry; the second decode at the audio's rate. Proven in headless
Chrome; on a real iPad the decode-without-a-touch is reasoned (WebKit decodes without a gesture; where it has no
such decoder the names decode at his first touch, as in v255), not measured.

## Tooling (2026-12-13, no game change, no cache bump): the test lock

Process. "Is another test running" was answered by searching the process list, and a waiter matched its own
command line and waited on itself (v255 lost 3.5 hours to it). Now one lock file, `evidence/test.lock` in the main
checkout (worktrees share it), holds the running job's pid: every browser entry point takes it (headless_test,
run_module, `gate --run`, stream_compare, race_sweep, the art rig and every hand-run browser script), children run
under their parent's, a dead holder's lock is taken over, and a job that waits prints who holds it once a minute
and gives up after 20 minutes. `node scripts/testlock.js status|wait|run -- <cmd>`. The nightly holds it all night;
if it cannot get it in 20 minutes it writes `SKIPPED` to LATEST and rolls nothing back (`evidence/nightly/RUNNING`
is gone). Gate 13 (files and the Bash hook) refuses any process-list wait and any browser launch without the lock;
`scripts/testlock_checks.js` (10 checks, 2 s) runs as gate 13b.

## v255 (2026-12-13): the picker speaks -- every card says its name as he taps it

The parent: "Add voice to the picker. When he taps a vehicle, a voice says its name. When he taps a place, it says the
place. One or two words each, bright and quick, and it never delays the start." Now every card he can tap on the picker
says its name, in Brian's voice (the same as the mission names): the 17 vehicles ("Little plane!", "Helicopter!",
"Big jet!", "Jumbo jet!", "Fighter jet!", "Car!", "Pickup truck!", "Race car!", "Monster truck!", "Rocket sled!",
"Big crane!", "Speedboat!", "Big boat!", "Rocket!", "Silver rocket!", "Big rocket!", "Space shuttle!"), the places
("New York!", "California!", "London!", on the place screen and the globe alike), the rocket's destinations ("The
Moon!", "Mars!", "Space station!") and, as before, the shuttle's five missions. No brand names. The start happens at
the tap exactly as before (the same frame, the same start, the same random draws, checked with the voice on and off);
the line plays over it, behind the next screen and on into the game. Tapping quickly through several, the newest cuts
the last off, so nothing piles up; a mission card's name cuts "Space shuttle!", and the act's opening still waits for
the name. A vehicle with one place starts at once and says only its own name. The 23 lines were recorded once on this
Mac (0.8-1.3 s each, 198 KB in all), are written in VOICE.md ("The picker") and are cached for offline. New voice_checks
VP0-VP7 (every card has its line, file, cache entry and script line; a tap says it that frame; the newest wins; never a
delay; the mission name cuts the shuttle's line; a line not decoded yet is said when it is or dropped): red before
(no picker voice), green after.

## v254 (2026-12-13): the art slice's step 3, behind the hidden switch -- one lighting rig, a dusk that reads, and a smooth sky

Behind `?look=new` only: without it his game is unchanged (look_checks LK5 holds the renderer, camera, sky, fog and now
the lights to today's). First, step 2's sky: the gradient left the flat horizon band with an infinite slope (pow 0.55),
the hard line the v249 critic saw in the climb and at the edge of space. Its first stretch is now eased in (a
smoothstep, TUNE.look.sky.soft) and each leg of the three colours eased at both ends, and the stars fade in from the
horizon instead of stopping dead at the bottom of their shell. A frame looking towards the sun now shows its glow (the
critic's frames never looked that way). Then the rig: the game's own two lights, the sun and the hemisphere fill, set per
time of day on Earth (TUNE.look.light). Day is his game's own. Dusk (the night mood halfway in) is a warm golden key low
in the sky to his right at the take-off, over a mauve fill: the grass goes warm (red over blue 1.51 -> 1.90) instead of
the night mood's grey dimming. Night is a cool moonlight key and a blue fill, so his plane stops being a dark blob on a
dark runway. The junctions' signal glows and the runway's edge-light glows grow a little from dusk on. No light is added
and no draw call (the take-off frame draws 476-477 calls with the rig on or off). The bar for dusk is the bar any held
dusk would have to meet (the parent decides after seeing the pictures how dusk reaches his game; no sky button): at both
iPad shapes everything he must see reads at least as well as by day -- his plane at take-off and on the approach, his
car, his boat, the next and the first ring, the runway against the grass, its paint and its lights, and a junction's
signals. New checks (look_checks LK11-LK15 and a light row in LK5), each proved red with a planted fault. Two fixes to the
checks themselves: lookTod now moves the sun light where the new sun points (it had measured dusk under the day's sun),
and LK10 no longer leaves the new sky switched off for the checks after it.

## v253 (2026-12-13): the picker's second screen shows only the places a vehicle can really start

The parent: "After he picks a vehicle it usually offers California and New York even when that vehicle only ever starts
in one place, and London shows up for some and not others." Surveyed first: every vehicle was started at each of the three
starts and judged on its surface, moving, out of the sea and with no bang (evidence/v253/places.md). Five vehicles
ignored the card: the yacht, the monster truck, the rocket sled, the crane and the heavy each had one place behind two
cards. The speedboat's New York card was California's marina again. Every plane, the helicopter and the three cars
worked in London, but London was only on the in-game globe, never on this screen. Now one table
(vehicles.js VEHICLE_PLACES) owns it, and the screen, the globe and the relaunch all ask it. The planes, the helicopter and
the cars get New York's skyline, the Golden Gate (new, in place of the palm) and Big Ben. The speedboat gets the Golden
Gate and Big Ben. The rocket and the Starship get New York and California. A one-place vehicle has no screen: its card
starts it there, the same spawn as a tap on that card would give, and it leaves his place memory alone (the heavy goes
straight on to its destinations). The shuttle keeps its missions. v215's no-screen London carry-on is gone, because London is a card now and
his stored place is the lit one. A relaunch puts back the vehicle and the place. A stored place the vehicle no longer has
falls back to its own first, and a London start with no stored direction now comes back too (v250 dropped it). Nothing
was newly wired for London; what would need building there is queued for the parent. New picker_checks (PK0-PK8, by real
touches, its truth surveyed rather than read from the table): red at v250 (7 of 11 failing: wrong cards, no skips, no
London, the globe), green after, and a planted wrong card is found. shuttle_picker's SP5/SP8 now pin the place screen.

The review round (render-critic BLOCK): the yacht's skip render was a near-black frame with the yacht a speck. That was the
game, not the capture, and it was older than v253. v250 made a spawn a cut only for the plane's and the helicopter's
chase cameras. The car's, the speedboat's, the yacht's, the rocket's and the heavy's still eased in from wherever the last
vehicle was: the yacht after the crane swept 9 km for two seconds, with the camera outside the sky. Now every vehicle's own
chase camera cuts on a spawn (vehicle.js camSpawnCut), and flying, driving and a bang's restore keep the ease. New
picker_checks PK10 covers every start he can make, each from the last and both ways up on the iPad. Through its first
second, his vehicle must be in the picture (at least half above the dials, no speck) and the picture must be daylight,
not near-black. At the v253 commit 18 of 37 starts failed (frames as dark as 0.008 luminance); after the fix all 37 pass,
and a planted bad camera is found. Also: a one-place skip no longer overwrites his place memory, so the plane in London,
then the monster truck, then the plane again still lights Big Ben (PK4m). PK9 checks the lit card for New York,
California and London stored, for the plane, a car, the speedboat and the rocket. The New York card is in colour (lit
windows, a green Statue of Liberty, a yellow taxi). The three-card row has more side margin in portrait. The horn is
dimmed behind the picker's screens.

Review round 2 (render-critic BLOCK): with the cut, California's rocket rested with its chase camera inside the
strongback. Behind a north-facing rocket is the pad's north side, where the strongback and the catch tower stand, and
the old ease from far off had only hidden it. The Starship was the same. On an airport's pad the chase camera now looks
from the pad's open side, as New York's always did, and turns round to his heading's back between 40 and 160 m up
(TUNE.rocketTune.padCam). PK10 now also draws his vehicle as one flat colour, in the scene and alone, and needs 60% of
it showing. At the review-1 commit it read 0% for the California rocket and 25% for the Starship, both ways up; after
the fix, 100%. A planted wall in front of him is found. The lake and desert exit boards' wave icon, three tilted bars,
read as a white "Z" in a close-up. It is now three wavy lines, with the same mesh count, so the stream is unchanged.

Review round 3 (render-critic BLOCK): the toy track's corkscrew board, beside the big loop, showed three separate turned
rings that read as the letters "CC". It is now one coil: a road comes in along the bottom, curls up into three joined
loops and runs out again (TUNE.track.sign.coil*). It still has three meshes in the same order, so the stream is
unchanged.
## v252 (2026-12-13): every step its own cheer, "so proud" once at the end; and every drag-into-its-shape step shows the thing's own shape

His sitting of 2026-12-13 (all five voiced missions; he loved the voice): "Mission Control is so proud" came up too often,
and the drag-into-its-shape steps were janky -- he couldn't see where a thing went, or the shape didn't match it.
THE CHEERS: 74 new short lines in Brian's voice (VOICE.md, "The cheers"), recorded offline like the rest
(`voice_record.py --acts cheers`, 0.84-1.91 s each, `cockpit/audio/voice/cheers/`): 66 that belong to one step ("The
doors are open!", "Perfect parking!", "A shiny new wing!", "Zig, zag, zoom!"), seven general ones, and "Mission
Control is so proud!". Each step now has its own (voice.js `VO_ACTS[act].cheers`, by row key; the rescue's carry by
his ending); a quarter of the time (`TUNE.voice.cheerAny`) one of the general ones instead. No cheer twice in a mission
and never twice running; "so proud" is no step's cheer: it is said once, at the very end, right before the celebration
(on the satellite, before its second celebration, at the picture). The old eight satellite cheers are gone (files and
ASSETS). The voice's `voPick` read a list as a home/boost pair; fixed (it would have left every step's own cheers out).
THE DRAG-INTO-ITS-SHAPE STEPS (all of them, found from the acts' own rows: the dock's bags, the telescope's gyros, the
rescue's debris, plugs, patch and booster, the jetpack ride's tools; the satellite's reach is a place, not a shape):
where a thing goes is no longer a round dashed ring (2 to 59 times the thing's area, and round for the long booster
and tools): it is the thing's own outline, traced from its own geometry at the very pose, turn and size it will sit
in once dropped (missionkit.js `mkSeatShape`, drawn as `#mkCueTo .shape`; the camera's reach fit keeps every point of
it on the screen). The shapes built into the world are made the same way (`mkSeatFlat`, the thing's outline seen into
the face it goes in): the dock's rack shapes (a third bigger than the bags, the pyramid's a flat triangle not its
own) are now the bags' own outlines (`slotK` 1.6 -> 1.2); the telescope's sockets (a third of the gyros' size) are
the gyros' outlines, the gyros 0.5 -> 0.44 m with the sockets spread to +-0.47 m so three fit the door without
overlapping; the rescue's plug sockets are the plugs' outlines from above, its drum plug now lying on its side so
its socket reads as a bar. Two things were too small to see where they go: the rescue's debris in the astronaut's
bag (14-23 px; now 0.56 m, was 0.34) and the ride's tools in the toolbox (11-16 px; now 1.0 m, was 0.6, standing
up in the box, which floats near them instead of on the bay's floor; they float low beside it, out of the line from
the camera to his hoops, where grown they hid him: JR15). His gestures,
the ship and the cameras' rules are untouched. New drag_shape_checks (FAST tier, mapped to missionkit.js and
shuttlemission.js): DS1 the thing and its outline whole on the screen and under no button, strip, dial or frame;
DS2 the drawn outline against the thing at its seat (IoU, area, axis angle, fill of its box, and its size on the
screen) and the world's shapes the same way; DS3 planted faults caught (x1.35, a long thing turned 35 degrees, a
triangle, a round disc, off the screen, under the house); DS4 every drag-to row walked. Red at v250 (DS2 60 of 60
looks), green after. voice_checks' new VO4b holds the cheers' law; VO0 plants its faults.
THE REVIEW (law-reviewer BLOCK, "the marked place must be the place"): the outline was drawn at the thing's seat, but
the let-go measured to another point -- on the jetpack ride 1.2 m over the toolbox's middle, so a wrench dropped on its
outline was refused (65-105 px off), and the ghost hand dragged to the unmarked point; the dock's bags (0.5 m apart)
and the rescue's plugs had the same split, smaller. Now every drag-to step has ONE seat point (its act's `...SeatW`):
the outline is built there, the cue's socket and the ghost hand's end are it, the help carries the thing to it, and
the let-go (missionkit.js `mkSeatTake`) takes the thing within its snap radius of it or anywhere inside the outline
drawn. The reach fit keeps that point too. New DS5 (drag_shape_checks): every thing of every drag-to step, the iPad
both ways, seat and chase, carried by a real finger drag and let go on its outline's middle and at its edge goes in;
let go 2.5 touch radii past it, it does not; the ghost hand and the socket end on the outline. The ride's three tools
now stand across the view (slots along the box's z, +-0.6 m; the box turned to 1.2 x 1.7 m), so their outlines no
longer overlap. The voice keeps ONE cheer waiting, the newest step's (a step done before the last one's cheer could
start takes its place; a step already moved past is never cheered), and never says a cheer that would hold the step's
line past `TUNE.voice.lineLate` (2.5 s); VO4b holds it and VO0 plants two cheers for a step, a stale one and a held
line. The rescue's patch and blue plug are lit to show inside their outlines; the telescope's gyro outlines are filled
brighter. `voice_record.py` no longer lists the old satellite cheers. Drop renders: `evidence/v252/drag/drop/`.

## v250 (2026-12-13): a spawn is a cut for the chase camera -- no more sweep in that hid his plane under the dials

The art slice's take-off picture (v248/v249, chase) showed only the plane's red nose over the dials. Played as he plays it
-- the picker on the vehicles, the plane, a direction card, his view button, the throttle held, a full pull -- the chase
camera frames the whole plane above the dials at the roll's start, through the roll and the rotation and into the climb, on
the iPad both ways (evidence/v250/before/). The picture came from a real sweep: the chase camera eases in at 4/s from
wherever it was, so after a re-pick from the menu in chase (the plane again, a direction card) it flew in along a straight
line from where he had been, came in over him, and for up to half a second hid the plane under the dials (0% above them
at both screens, the same coast and the other). Now every spawn -- a direction card, a re-pick, a relaunch, the eject's
return, the runway's end (spawnForTakeoff's count) -- puts the chase camera (the plane's and the helicopter's) straight on
its own spot behind him on that first frame; the world itself changes there. Flying keeps the ease untouched, and a bang's
restore, which is no spawn, still eases (no frame's step over 3.5 m). The posed scene (look_checks.js lookScene) now gets
there as he does, the seat first. New checks in audit_flight_checks (now also mapped to vehicle.js, whose other modules run
only nightly): at least 80% of the plane's drawn box above the dials' top, read live, through the take-off for all four
planes, and from the spawn on, every frame for 3 s, after a re-pick to either coast, the iPad both ways (red at v249: 0%);
a bang and its restore in chase never jump the camera and leave him framed.

## v249 (2026-12-13): the art slice's step 2, behind the hidden switch -- a sky that fades into the distance

Still nothing changes in his game: this happens only on `/cockpit/?look=new`. The sky becomes a real gradient in three
colours -- pale at the horizon, a soft middle band, a deeper blue overhead -- with the sun's glow painted into the sky
itself, and the haze in the distance always takes the horizon's exact colour, held flat for the first degree above the
line, so the far ground melts into the sky instead of stopping at a grey edge. It follows the game's own time of day: the
sky button's night mood, eased in as it always was, now passes through a dusk on its way -- a warm orange horizon, a pink
middle band and an indigo top -- before the night's deep blue. Climbing, the top darkens first and the horizon turns into
a thin bright rim at the edge of space. Because the glow is part of the sky, a cloud now always sits in front of it, as
in a real sky (the question step 1 left open). The haze's distances are today's, so nothing he must see is hidden any
sooner, and the landing rings keep their contrast at every time of day. It costs no extra drawing: the same number of
draw calls, only the sky's own pixels change. New checks (look_checks, each proved red by a planted fault): the horizon
matches the haze at day, dusk and night; the sky really is darker overhead than at the horizon, and darker still at the
edge of space; the next ring and the first ring from 1.2 km keep their contrast; no draw call added; and, without the
switch, the sky, the haze and the renderer exactly as they were. Before and after pictures from the same spots (the
take-off at day, dusk and night, the climb, the edge of space) on the iPad's two screen shapes are in `evidence/look-2/`. Also the fixes for the 2026-12-13 nightly: in the jetpack ride the floating torch moves 1.2 m toward the nose so it no longer hangs in front of the astronaut in the hoops; two checks were stale and are fixed (the voice's cache check pinned to v247, and the dock's shapes-while-carried read taken before the bags were drawn); and a failing nightly now rolls back only what was deployed since the previous night's run, never further, whatever the last green run was (tonight's walked the server back six releases).

## v248 (2026-12-13): the art slice's step 1, behind a hidden switch -- no logarithmic depth buffer

Nothing changes in his game: everything here happens only on `/cockpit/?look=new`, the hidden switch the whole art
sprint's slice (ART.md: the New York runway at take-off, looking at the city and the sea) is built behind, one step at a
time, until the parent has seen it. Its first step takes away the logarithmic depth buffer, which makes the iPad's GPU
work out the depth of every pixel by hand and so turns off its fastest shortcut. To keep the picture clean without it,
the camera's near and far distances are now set for where he is -- low over the airfield, the city or the sea; higher
up; in orbit; standing on the Moon or Mars -- and the near one moves back when the camera is pulled back behind him, so
the runway's paint, the roofs and the shore never flicker. The sky, the sun, the stars and the far-away Moon and Mars are
drawn first, on their own, and the world over them, so no huge far distance is needed. Two things came to light: under
the old depth buffer, none of the game's "this surface wins a tie" settings ever worked (with them switched on, the sea
swallowed the beaches), so they stay off and the picture is the same; and from the seat at take-off, the first centre
dash under the nose was half missing in his game -- with the switch it is whole. New checks (look_checks, each proved
red by a planted fault) hold: no log depth and two passes with the switch, near and far inside their numbers in every
place, the Moon, Mars, the stars and the day sky still drawn, no flicker at the runway's markings, the roofs and the
shore, the paint all there, the climb's picture the same as today's to within 1%, and, without the switch, the game
exactly as it was. Before and after pictures from the same spots on the iPad's two screen shapes are in
`evidence/look-1/`.

## v247 (2026-12-13): Mission Control tells every act, and each mission card shows what he does

The parent's request after he played the voiced satellite act and liked it ("the voice works: he and his dad both like
it"). Mission Control now tells the dock, the telescope, the rescue and the jetpack ride exactly as it tells the
satellite: the opening as the act starts, a breath, each step's line as the step begins (dropped if he has already done
it), a varied cheer when he does it (the satellite's eight, shared, never the same twice running), a gentle hint before
the ghost hand if he stalls, never two lines at once, the engine ducked under it, silent behind the cards and stopped on
every way out. The lines are VOICE.md's approved scripts in Brian's voice, 148 new recordings: each act's lines are found
by its steps' names in one table (so the rescue's tow-home and boost lines follow his choice), and a check holds that
table to the acts and to VOICE.md. Each act celebrates at its payoff: the dock as it loops round to wave goodbye, the
telescope as the gallery's last picture (Saturn) comes up, the rescue as the satellite is stowed or climbs to its star
(the line for the ending he chose), the ride as the sun rises. When he taps a mission's card, Mission Control says its
name ("Fix the space telescope!") as the screen closes; the launch never waits, and the opening never talks over it. On
the iPad only the chosen act's lines are decoded at a time (about 30 MB at most, against about 100 MB for all of them),
with the cheers and the names; choosing another act or leaving the shuttle frees them. The five mission cards are new
pictures of what he does, told apart by their shapes: the big robot arm lifting the satellite out of the bay; the space
station with the shuttle joined underneath; an astronaut on the arm working at the tall silver telescope; a jetpack
astronaut flying in to catch a satellite spinning inside big arrows; the astronaut looping through hoops of light.
voice_checks now plays every act (both rescue endings) and checks the order, the overlaps, the cheers, the hints, the
right line for every step, the celebrations, the names and the memory; the leaving matrix's voice row covers all five
acts. Each check was first proved red.

## v246 (2026-12-12): the bench -- a hidden page that measures the iPad (the art sprint, step 1)

ART.md's first step, for the parent's eyes only: open `/cockpit/?bench=1` on the iPad, put it down for about five
minutes, and photograph the screen at the end. It flies the same 20-second take-off from the New York runway (the prop,
full throttle, rotate, climb, level off, straight at the city and the harbour) once per setting, with the input
scripted and the game stepped a fixed 1/60 s a frame, so every setting sees the same frames. Each setting is tried
alone against the BASE, the game as it ships: pixel ratio 1 / 1.5 / 2, log depth off (a rebuilt renderer), shadows off
or 2048 (the base is 1024), bloom on (three.js r128's UnrealBloomPass, at half resolution), ACES tone mapping (the base
has none), and 3000 small props round the runway drawn instanced or merged (the same props both ways). Because the screen
stops at 60, every setting also draws the scene 2 and 4 times a frame, in alternating half-second blocks along the whole
path, to show how much is spare. The result is a screen of big bars: mean fps and p95 frame time for 1x, 2x and 4x per
setting, a GREEN (holds 60 even drawing twice), AMBER (holds 60 only once) or RED (drops below 60) chip, the draw calls
and triangles, a rough GPU time, the thresholds, the GPU's name, the pixel ratio, the screen and the date. This page has
text: like dad mode it is behind a switch he cannot reach. All of it is at least 16 px and near-white, so it can be read
in a phone photo, and an amber or red bar also says AMBER or RED in words. Log depth runs last because its second WebGL
context is the setting most likely to cost the page a context. A setting where a context is lost reads CONTEXT LOST,
not a verdict, and the page does not reload. If the world was still loading when the run started, the screen says so.
The game's saved choices are put back even if the page is closed mid-run. The game itself is unchanged: `main.js` loads the page's
script only when it sees `?bench=1`, and that script loads the six vendored r128 post-processing files (MIT,
`CREDITS.md`) only when it reaches bloom. Everything is cached for offline use, and offline the address with
`?bench=1` opens from the cache. New `bench_checks` (BN1-BN4) runs it in a quick mode: every setting reaches the result
screen, each setting is really applied (read off the renderer and scene), everything is back to the base afterwards,
the bars are on screen at 1024x768 and 820x1180, and nothing of it exists without the switch. Each check was first
proved red by a planted fault.

## v245 (2026-12-12): Mission Control speaks -- the satellite act told as a story

From the parent's 2026-12-12 playtest: he followed the shuttle acts' steps without knowing what he was doing or why. The
satellite act now has a spoken Mission Control (VOICE.md, the parent's approved script, word for word, in Brian's voice):
the opening as the act starts ("Hello, pilot! This is Mission Control ..."), a short breath, then each step's line as the
step starts; when he does a step a cheer of a second or two (eight of them, never the same twice running), a half-second
breath, then the next step's line. If he stalls for 12 s, that step's gentle hint plays, always ending before the ghost
hand shows at 24 s. "Three... two... one..." is spoken a word under each digit while his finger holds the booster's count
(three parts of one recording, cut out of it in place), and goes quiet with the count if he lets go. The celebration
comes in two halves: "Lift off! Look at it go! Our satellite is in space." as it fires, and "And look, it just sent us its
very first picture of the Earth. You did that, pilot. Mission complete!" as the picture arrives. One voice at a time: a
new line waits for the one speaking, or cuts it cleanly (a 40 ms fade) when it matters more, and a step's line he has
already finished is dropped, never queued. The steps never wait for the voice: it only reads the act and writes nothing,
and it is timed on the game's own clock. The engine and the roar duck under it and come back when it stops. It is silent
behind the picker, in a bang, and from the frame he leaves the act (the house, the menu, another vehicle, another
mission). Every other act stays silent. The 31 recordings (856 KB) ship in `cockpit/audio/voice/sat/`, are listed in the
service worker so they work offline, and are decoded through the game's own audio context once he is in the shuttle. One
owner, `js/voice.js`; every number in `TUNE.voice`. New `voice_checks` (VO0-VO11: the order, no overlap on either clock,
the cheers, the hint before the ghost, the 3-2-1, the celebration, the picker, the duck, the other acts silent, nothing
written of the game), each proved red first; the leaving matrix gains the voice row (0g, every way out mid-line) and hears
the voice in its tone probe. Nothing on the screen changed.

---

## v244 (2026-12-12): the touch-target release -- everything he must touch is on screen and clear

Watching him play the shuttle acts on the iPad, the parent saw things he had to drag sitting in the top right, off the
edge or under the picture strip or the buttons, and one under the fly-home button. The cause was two holes the kit left
to each act. First, a thing he carries (a bag, a gyro, a plug, the debris, the patch, the booster, a tool) followed his
finger anywhere: dragged astray and let go, it stayed under a button, the strip or off the screen, and in the rescue the
competent player could not finish after that. Second, each act framed its camera on its own points rather than on what he
touches, and a close framing drew its targets while the camera was still half a metre off. The fix is in the kit, for
every act at once (`missionkit.js`, THE REACH). A safe rect is measured from the live page: the screen less 24 px, less
every button, the strip, the dials and the cockpit's frame. Each step's camera is corrected until every target with its
touch radius, its track and where it goes sits inside it: turned where it stands, only as far as needed (so nothing comes
in front of anything else), and pulled back along its look. It is framed again with no finger down if they move out,
once the camera has all but come, and at once where he let go of a carried thing. A carried thing is held inside it.
Nothing of a step (its targets, its cue, the ring the satellite slides into) is drawn while its camera is still coming:
in every act only once the camera is within its act's settle distance, and in the dock, telescope, rescue and ride also
within 2% of its own distance (the fit's own measuring does not count as drawn), the last part of the ease quicker so the
wait barely grows; once drawn they stay. The satellite reframes every frame with no finger down and keeps that correction under his finger. The sight
is kept off the screen's edge. What is measured is what is drawn: each cue ring at the top of its pulse with its line and
edges, and the act's own things at their size. Three acts frame what is still to come: the satellite's ring he slides it
into, all of it, and the drum's skirt where its track's end runs on to as he pulls it home; the dock's module, its whole
route from the bay to the berth with the hand and the module at their size; the ride's pulls (hoops, sparkles, tail,
slalom, stars, swoop), the whole way still to go, every leg. The ride's three cities are placed inside the safe rect,
still clear of the orbiter and the astronaut. No object or button had to move.

A new check, `touch_reach_checks.js`, walks every step of every act in the registry (the big flight's legs too, once it
is registered with a player) on the iPad both ways, seat and chase, each ending, at each step's start and through the
whole gesture, measuring each target, track and destination and every cue and thing of the act as drawn. It drags every
carried thing astray to each corner, the house, the camera and view buttons and the strip; its eager plays (nightly) put
his finger down on each step's first target the frame it is drawn, so a target drawn before its camera has come is judged
where the camera then stays. On the live acts it caught 14 steps across all five acts (evidence/v244-reach/red.txt).

## v243 (2026-12-12): the free jetpack ride -- the shuttle's fifth act

A fifth card on the mission screen: the astronaut on a jetpack, tethered, looping over the bay toward a rising sun. The
five cards sit three over two on the iPad both ways up. The act is nineteen things he does himself on the same kit as
the other four, with the same picture strip and the same help when he stalls. It is a free ride round his orbiter on a
tether that never comes off, ending home in the bay, then the sunrise. It runs about 1 min 38 s for a competent finger.
No step is slower and nothing waits longer: the length is all things to do. No new control: the loop reuses v242's
circle.

The steps, in order:
- He taps the tether's hook (yellow to green), then the astronaut: the jetpack lights and they rise out of the bay.
- He pulls them through three glowing hoops forward over the bay. Each hoop, once passed, is collected and gone.
- He taps the camera pod floating by the cabin, and the astronaut waves at it.
- He wipes the space dust off the cabin's window, then taps the clean glass: the pilot pops up and waves back.
- He carries a wrench, a hammer and a torch, one at a time, into the open toolbox in the bay.
- He goes round the astronaut the way the arrows go, and they loop head over heels.
- He pulls them out along the wing past five sparkles that pop above them, then taps three wing lights green.
- He pulls them up to the fin and rings its gold bell three times.
- He pulls them down a zigzag past three glowing buoys to look out at the Earth, and taps three cities gold.
- He joins five stars into a little rocket that glows, and taps a comet that zooms away.
- He pulls them home through the last hoop, then holds while they settle on their spot (its ring goes green).
- He taps the glint on the Earth's edge: THE SUNRISE. The sun comes up from behind the Earth over 3.8 s, a gold band
  spreading along the edge, the astronaut home in the bay below it.

Times (1024x768, chase): fastest 94 s, competent 98 s, slow 527 s (waiting for the ghost each step), hands-off 1231 s
(the help finishes every step). The worst passive wait is 3.8 s (the sunrise) and the worst held pull 3.3 s.

Laws:
- The astronaut is tethered on every frame, in no solid list, never inside the hull, and ends home. The house works at
  every step and mid-gesture.
- Every tap's ring is drawn round the whole thing he taps, and its tap area covers it.
- Nothing he could touch is shown until the step's camera has come and the bay doors are open. A pull's dotted way is
  drawn only then too, though a finger down early still pulls.
- Things on his path (hoops, buoys) go see-through as he passes. Nothing covers him or his orbiter by more than 12%, and
  he is at least 36 px tall at every step.
- What he works on is there to see, read off the pixels (JR20). Each wing lamp sits on the wing's skin, visible
  unlit and lit. Each city lies on the Earth along a sight clear of the orbiter and the astronaut, as a target and lit.
  The star line runs from star to star, and the tether's pieces stay on its bow.
- The act draws on its own stream: the random stream is SAME.

Kit and harness:
- The kit's rings and tap areas take a target's own radius (`mkTR`).
- `race_track_checks` has a fast tier of one or two representative tracks per group; the rest go to the nightly. A
  TUNE.race `gate --run` fell from 10.6 to 5.0 min.
- `shuttle_mission_checks`' sweep flies the satellite and the newest act in the fast tier.
- `harness_tiers.js` gains `FAST_COST`, so the slow modules start first.
- New module `shuttle_ride_checks` (JR1-JR20) and `scripts/shuttle_ride_renders.js`.

## v242 (2026-12-12): the tumbling satellite, rescued -- the shuttle's fourth act

A fourth card on the mission screen (the jetpack astronaut on a glowing tether reaching a gold satellite inside a circle
of arrows; the four cards sit two by two on the iPad both ways up, and a relaunch brings back the card he chose). The act
is twenty-three things he does himself, on the same kit as the other three, with the same picture strip and the same help
when he stalls. It runs about 1 min 45 s for a competent finger. The parent asked for about 2 minutes, and the act gets
there by more to do, never by slower steps or waits.

The steps, in order:
- He taps the jetpack and its two buckles, and its arms fold round the astronaut.
- He pulls the astronaut through three glowing hoops on a dotted path, and on to a gold satellite tumbling beside the
  ship.
- He goes round it with his finger the way it spins: any speed, anywhere round it, lifted and put down again. The
  tumble slows until it stops square. This is the act's one new control, the circle.
- He taps its three puffing thrusters shut.
- He carries a loose part into a net bag.
- He pulls the probe into its cone, and the jaws shut.
- He holds while a hose fills its fuel gauge.
- He taps four latches, and the lid opens.
- He puts a red ball, a blue cube and a yellow drum into their sockets, each on a cable from the jetpack.
- He pulls a bent antenna straight.
- He wipes the dust off both wings.
- He carries a patch over a hole and taps four rivets into it.
- He turns its dish to face home.
- He winds a crank round, the circle again, and its lamp lights.
- He holds while its lamps light one by one, until its wings flare and its beacon flashes: it is awake. This is the hero.
- He taps the three cables free; they reel home.
- He taps it once for a photo, and it flashes.

Then he picks one of two big pictures:
- HOME: he tows it over the bay, and the astronaut steps out to its side. The satellite fades see-through for a moment
  (the station panel's way, v240) as the astronaut flies home through a hoop. Then he pulls the satellite down into the
  cradle, its wings drawing in and the rim going green.
- BOOST: he carries a booster to its cone. The astronaut flies home, and he holds while the flame grows until it climbs
  away to a star.

Every step is framed so that nothing of the act covers more than 12% of his orbiter or of the satellite, as drawn
(read by pixels). The astronaut is always on a glowing tether to its post and is never solid. Nothing is carried into them, and the house
puts them straight back in the bay from any step. Nothing in the act bangs, his drag never turns the ship, the camera
never moves under his finger, no hold or pull runs over about 5 s, and no wait runs over 4 s.

The telescope's payoff (the parent's): its sharp galaxy now grows a third bigger and stays about 4 s. That hold is his,
exempt from the 4 s wait cap by name and no wider. Then comes a gallery, the act's eleventh step: one
big target, the picture itself. Each tap on it shows the next one of four, drawn the same way with no text:
1. Pillars of gas.
2. A deep field of galaxies.
3. Jupiter with its red spot.
4. Saturn in its rings.

Nothing moves on until he taps. The help pulses the picture, and only at its top rung shows one picture every 4.5 s.
After Saturn the act ends as before.

## v241 (2026-12-12): the space telescope, fixed on a spacewalk -- the shuttle's third act

A third card on the mission screen (a drawn telescope with its blue wings over the open bay; the three cards sit in one
row on the iPad both ways up, and a relaunch brings back the card he chose). The act is ten things he does himself on the
same kit as the satellite's and the station's, with the same picture strip and the same help when he stalls: he pulls a
bright star along its dotted path until it grows into the telescope over his bay; catches its pin through the sight;
pulls it down onto the turntable (the clamps go green); pulls the astronaut up onto the arm's foot plate; pulls the arm
along to the glowing door; taps the three bolts out; pulls the old camera out (it floats to the rack in the bay by
itself) and pushes the new one in (its lamp goes green); holds while the bent old wing works loose and drifts away, then
pulls the new wing out along its length (its cells light); puts a red ball, a blue cube and a yellow drum into their
matching shapes (the door shuts and the arm brings the astronaut home); and holds to lift the telescope out of the bay,
when its lid swings open and its first picture -- a nebula and a spiral galaxy, drawn for the game -- comes up blurry and
turns sharp. The astronaut is always on a glowing tether to its post, is never solid and never in a bang, and the house
puts it straight back in the bay from any step. Nothing in the act bangs, his drag never turns the ship, the camera
never moves under his finger, no hold or pull runs over about 5 s and no wait over 4 s.

## v240 (2026-12-10): the station, docked and unloaded -- the shuttle's second act, rebuilt long

The station card now flies a whole act, twelve things he does himself with the same row of little pictures across the
top as the satellite's (the one he is on big and glowing, each done gets a gold star), and his finger never turns the
shuttle -- the ship is only drawn moving, and the camera never moves while his finger is down. He drags the shuttle on to
a dotted path and the station comes to him from a dot; holds for the radar (a sweep closes on the station, a bright ring
snaps round it); drags the ship into a glowing box under it (it goes green and bobs); the shuttle rolls belly-up by
itself and stops at each of three tile patches until he taps it (a camera flash, the tiles fill in white); pulls along a
curved track and the ship goes round to the front only while he pulls; then one big docking view: the station's cross in
a round sight, his cross beside it -- he drags his on to theirs and, held there, the ship creeps in and clunks on (it
pauses if he slides off, never a bang); he holds and twelve hooks close one by one; drags round the hatch's wheel along a
curved track and it swings open with light spilling out; taps the brass bell -- a DING, the camera stands back and every
window on the station lights up one after another; drags the arm's hand and the big cargo module goes across along a
clear way round the station to its berth (it never goes through it); drags three bags (square, round, triangle, in
the station's colours) to their shapes on a rack -- they lie in a row on a wide screen and a column on a tall one, so they
are never too close to tell apart on a phone; and holds to undock: the ship backs off and flies one loop round the whole
station by itself, with a souvenir flash. No held pull or hold is longer than about five seconds. Help only when he
stalls: a pulse, then a ghost hand (on the hatch it goes round the curve), then with him after a minute. Measured: the
fastest play 71 s, a competent child 89 s (a second and a half's look at each step), a slow one who waits for the ghost
each time 366 s, and hands-off the help finishes it in 804 s; no step was merged. Nothing living anywhere near it; the
world below is not drawn under the act's camera. Retired with v237's dock: its hoop, its slide and its rise to the port,
and the old renders' MISSION=dock (the new ones are scripts/shuttle_dock_renders.js).

## v239 (2026-12-08): the satellite mission, rebuilt long

The satellite mission is now ten things he does himself, one after another, with a row of little pictures across the
top of the screen showing all ten (flat pictures on a dark band, not buttons): the one he is on is big and glowing, each
one done gets a gold star. In orbit he holds a finger down and the bay doors creep open (about four seconds of holding,
a ring filling round as he holds). Three satellites sit in the bay -- a gold box, a blue one with a dish, a silver drum
-- and he taps the one he wants (any of the three, from the very first go); from then on it is lit, with a soft halo
for a moment, and the other two go dim. He drags the robot arm's hand, which carries a round handle, to a socket drawn
on his satellite's pin; a drawn round sight then comes up beside the picture with the same round handle in it, pulsing,
and he drags it into the same dashed socket -- it turns green and the hand closes on the pin. Then he pulls along a drawn
track with running arrows and the arm lifts the satellite up the picture out of the bay: it moves only while his finger
is down and pulled along the track; let go and it stops where it is (it never drops back), pull again and it carries
on. He taps each of its three folded antennas (red ball) and each springs up (green ball); he pulls along each wing's
track the same way -- it unrolls only while he pulls, starting from a ring near the wing's root (at
three tenths of the way out, `wings.ringAt` 0.3, was 0.4, so its track is drawn long enough) -- one wing and then the other, the camera turning to each in turn
(the drum drops its skirt of blue cells in two halves, seen from a little below, close). He holds on the hand and it
opens; he drags the shuttle down the picture to a target ring behind it (putting his finger down on the target itself
works as well as anywhere); then he holds the satellite and a big 3-2-1 counts down, drawn clear of his finger, of
the satellite, of the strip and of every button on the screen (placed each time it comes up; full size on the iPad both
ways (apart from the portrait iPad's chase view of the gold and blue ones, a little smaller as before) and on the landscape phone; on a narrow portrait phone the 3 and the 2 come up a little smaller, the game's own
smaller size, because at full size the 3 is as wide as the gap between the two top button columns) -- lift his finger and it waits, put it back and it counts from 3 again. It fires: a big flame under it,
the camera low behind his ship, and the satellite climbs away up the picture, getting smaller, until it is a bright star
that stays; then the camera comes close on a picture of the Earth on the bay's control screen.

Brisk, the parent's word: no held pull and no hold takes longer than about five seconds -- the lift, each wing and each
skirt half about 4.3 s of pulling from rest, the doors and the release 4.3 s of holding, the count 4.8 s, the reach, the
sight and the slide back each well under five at a full drag (all measured, every screen, both views). Every pull's
track lies wholly inside the picture he can see, both its ends, on phones both ways and the iPad both ways; the second
wing's track is drawn only once the camera has settled on that wing. The wings and the skirt are framed close: each
skirt half's own drop on the screen is at least 90 px on the iPad both ways and on the portrait phone. On the landscape
phone the picture is about 205 px tall, and two things are short there: the lift travels about 100 px up it, a named
exception of the parent's (2026-12-09: he plays on the iPad); and the skirt's halves drop about 54 px, the parent's
named exception too (2026-12-10, like the lift's: at least 52 px on a picture that short; the landscape phone's wings are
still judged at their own 90 px). No check is red. His drag never turns the shuttle during the
mission (the look around is his again at the end). The house stays steady (not pulsing) all the way through, and it
still takes him home at any moment; the next satellite flight then starts again from the doors. Nothing can go wrong and
nothing runs out: if he stops, the thing to touch pulses harder, then a see-through hand shows him the move (on the lift
and the wings it presses and keeps pulling, as he must), and after a minute the game does the step with him, slowly,
from wherever he left it (never under his finger; at the choice it picks the gold satellite). The help's "camera moves
in" rung of earlier rounds is gone: it barely moved the picture. The dock mission is unchanged.

How long it takes, measured by scripted plays (a script measures what it measures; only the playtest can say what a
four-year-old takes): done as fast as the game allows (no looking, a quick finger, each pull held) 75-80 s; a
competent play (a 1.5 s look at each step, a steady finger) 89-94 s; a slow play that waits for the see-through hand at
every step before doing it 324-334 s; hands-off, the help doing every step, 674 s. Each job is meant as a brisk act
of about two minutes; the parent's plan (2026-12-09) is that length comes from a FLIGHT that strings three or four
different acts together with a short steering leg between them, built after the remaining acts (dock and unload at the
station, the telescope, the tumbling satellite, a jetpack ride) ship one release each.

APPROVED BY THE PARENT (2026-12-09): his drag does not turn the ship during the mission; from the seat he sees the
mission's view until the tenth star; the house mid-mission means the next flight starts again at step 1; after a minute
of nothing at the choice the help picks the gold satellite; the lift and the wings move only while he pulls.

## v238 (2026-12-08): the shuttle's mission picker

When he picks the space shuttle, the New York / California screen no longer comes up. Instead there is one big picture
card for each mission the shuttle has -- today two: the gold satellite on the robot arm, and the space station with its
windows lit above the open bay -- and nothing else, just as the direction screen has nothing else. He taps one and that is the mission he flies
in orbit; tap the same one again next time and he flies it again. Nothing is drawn for him any more, and both missions
are always there. A relaunch puts the shuttle back on its pad with his last mission chosen (its card lit when he taps the
shuttle again); after he lands, the next launch from the pad flies the same mission. The shuttle always started from
the same pad and always came home to California, so nothing about the flight changes; only the airport recorded as his
start (California, as if he had tapped California), so the far airport's landing rings and which airport's ground
trucks are sent home are California's choice for every boy who used to tap New York. For the first third of a second
the cards show dimmed and a tap on them does nothing, so a double tap on the shuttle cannot pick a mission by accident;
once they are bright, a tap picks. If he opened it by mistake, it is the same as the plane's screen: he taps a card,
then the menu button takes him back to the vehicles. When the next missions are built, each adds its own card.

## v237 (2026-12-08): the shuttle's second mission -- docking with the station

Every other flight now, when the bay doors open in orbit, the space station hangs just above the ship -- the same
station the rocket visits, its white tube and blue panels, its windows dark and a red lamp blinking on the docking port
under it. A white collar stands up out of the open bay with a ring on top, and the station comes slowly down towards it
over three seconds while the house holds steady (the house stops pulsing for the station coming down, the aim and the
last rise, exactly as it does for the satellite's aim -- it is never dimmed, and pressing it works at every moment). Then
a thick yellow hoop with a dark edge lies flat under the port, and the ship sits a little to its left, its right or
behind it -- never the same side twice running. His drag slides the whole ship under the station, by the screen: drag
right and the ship goes right, from behind it or from the seat (which cuts to the window high behind the tail, as for
the satellite); the camera and the station hold still while the ship moves. When the collar's ring is inside the hoop
the hoop turns green; lifting his finger there (or holding it in for two seconds) and the ship rises the last few metres
by itself, the collar meets the port with a clunk, a ring of sparks flies out of the joint, and the station lights up
window by window from end to end, its lamp turning green, its panels turning gold, and a chime. The picture widens to
show the whole lit station; a few seconds later the ship eases back down, the collar folds into the bay and the station
drifts slowly up and away, still lit. Lifted anywhere outside the hoop, nothing happens; hands-off, after twenty-five
seconds the ship coasts in and docks by itself. The slide is only drawn: the ship's real place and speed never change,
so the way home is exactly as before -- pressing the house at any step eases the ship back under the station in half a
second and turns for home. No new button, no text, nothing kept. The station hangs higher over the ship than first
built, so that wherever he slides it the collar's ring is never hidden behind the station's port and never looks as if
it is already touching it while the hoop is still yellow. Once docked, his drag no longer turns the ship until it has
eased clear of the station again: the lit station stays whole in the picture, and the ship cannot swing into it as it
drifts off. Also: Tower Bridge's leaves shutting are now heard only near London (in orbit their thunk sounded like the
shuttle's own).

## v236 (2026-12-07): the shuttle's first mission -- the satellite

In orbit, when the bay doors open, a gold satellite lies in the bay with its red lamp blinking, and a white robot arm
with a yellow hand lies folded along the side. Half a second later the arm reaches over, the hand closes on the
satellite with a clank, and lifts it up out of the bay. A thick yellow hoop with a dark edge, drawn over everything,
appears at one of three places round it -- left, right or ahead, never the same place twice
running -- clear of the satellite, both framed big on the screen while the house beside them holds steady instead of
pulsing. His drag now moves the arm, by the screen: drag right and the satellite goes right, drag up and it goes up, from
behind the ship or from the seat, which for the mission cuts to a window high behind the tail looking down and forward
into the bay as the doors begin to open, the satellite held towards its middle and clear above the dashboard. Pushing it straight towards the hoop and holding it there brings it in;
the hoop turns green and pops, and when he lifts his finger the hand opens on that frame (held in it two seconds, or left there,
it lets go too). Lifted anywhere else, nothing drops. Then the satellite floats free, its gold panels swing open with a
beep, and there is a flash, a burst of sparks and a chime: its panels light up blue, its tip glows and its lamp keeps
blinking as it drifts slowly up and away, and the arm folds itself back into the bay. Nothing ever runs out on him:
hands-off the arm waits twenty-five seconds, a real go of his own, before it coasts in by itself and lets go, so the
payoff still comes in under a minute even if he never touches it. The house works at every moment and the way home is exactly as before: a satellite
in the hand is whisked up and away, unfolding, the arm snaps down under the closing doors, and one still in the bay rides home
under them. No new button, no text, nothing counted or kept; the next flight brings a fresh satellite. This is also the
small framework later missions (the dock, a spacewalk) join: one mission drawn per flight from its own pool, on its own
random stream, so nothing else in the game moves. And air traffic now keeps out of the shuttle's way: a plane near it
side-slips and climbs away, and one that would still touch it eases quickly aside and up, turned away -- a glider cannot
go round, and that bang had no alarm.

## v235 (2026-12-06): the space shuttle

He picks the shuttle, holds the go button through 3-2-1 -- the main engines light and a big white cloud of steam rolls
out both sides of the pad -- and at zero the boosters light and it climbs by itself past the launch site's tower,
rolling on to its back; the two boosters drop away together under red-and-white parachutes he can watch open, splash
into the sea, and the orange tank goes at the edge of space. In orbit the doors open over the Earth and the go button
becomes a pulsing house. Press it and the shuttle shuts its doors, turns tail-first, fires its engines, and comes back
in with its belly glowing, then glides -- no engine -- down a path of big rings in wide S-turns to the airport nearest
where he was heading -- California, New York or London -- with its wheels coming down by themselves, a drag parachute
out on the runway, a celebration, and a fresh shuttle back on the pad. Hands-off it lands every time; his finger can
fly it anywhere, and if he flies it into the ground it comes back, free, at the last ring he passed. Anywhere on the
airfield's flat ground counts as a landing -- a rough touchdown on the grass beside the runway still counts, and it
rolls back on to the runway as it slows. The airfields are measured, not typed: each is as wide as its flat, dry grass
clear of everything solid round the runway -- the magnet yards, the towers, the parked airliners -- about 100 m either
side (London's west side wider), and a standing check sweeps them with him there, asking the shuttle's own questions.
The airport he is coming home to keeps its apron trucks at home until he is out of the shuttle (a plane's landing had
left them on the runway's edge). The crash alarm is the shuttle's own: the ground alarm is silent exactly where he will
come down on a landing, and anything solid ahead -- on the airfield too, and rolling out -- always sounds it first.
Gliding home, when the next ring is wholly off his screen a big pulsing arrow in the rings' own cyan, outlined dark,
sits at the edge of the picture on the ring's side pointing at it, and goes the moment any of the ring is back; a
glide that wanders far off the path loses the speed brake's help and comes down in well under a minute, never a long
float out to sea. From the seat his own ship is never drawn over the
dashboard; the seat looks up the climb, and steps outside to show the boosters' parachutes and the tank tumbling away
(a touch brings it back). The burn home is seen and heard, and from the seat the cabin shakes and the engines' light
comes up at the window's edges; re-entry glows on the ship itself; the drag chute is an open canopy on lines, seen from
the side as it rolls out; the next ring is the brightest; the toy world's hoops and the fire rig's smoke stay out of his
sky on the way home. The motorway's tower sign by the pad (and the demolition exit's) is a control tower now, not a
shape that read as a letter. No new
button -- the house is the go button with a new picture -- no speed steps (the parent's, as on the rocket), nothing
kept. One orbiter, the Discovery model, for the whole flight (the parent's: the launch model's own orbiter differs and
would pop at a swap). The vehicle baseline gained the shuttle's rows; no other vehicle's moved. v234 is the toy
track's huge jump, built and parked unshipped on branch `v234-huge-jump-wip`.

Credits: the shuttle's two models are Sketchfab downloads, both CC BY 4.0, converted by `scripts/build_models.js` with
every texture dropped -- so no letter, flag or logo survives -- and repainted in flat colours: "Space Shuttle" by
Michél (https://sketchfab.com/3d-models/space-shuttle-69cba9fe15ff428eaaba57bf61941109) for the tank and boosters, and
"Discovery Space Shuttle" by rsatenza
(https://sketchfab.com/3d-models/discovery-space-shuttle-23c579b845e841c9b6c6d59bd5725bb6) for the orbiter.

## v233 (2026-11-17): the toy track's giant green loop

The giant toy track has another loop, and it is the biggest thing on it: a green loop 48 m tall -- taller than the
launch tower, and a head taller than the tall loop beside it -- on the way he goes straight on at the last fork, the one
he takes with his finger simply held, so he meets it every lap he does not choose a ride. Two runs of spinning rollers
throw him into it, he goes round upside down, comes out a step to the side and an S puts him back on the line, and
after it there is nothing to read: the triple loop and the net. (It first stood straight after the lamp, but there it
hid the next fork's sign: he would have seen both of the sign's pictures for half a second instead of two. A new check
now measures every sign's time in sight, from behind him and from his seat, upright and sideways, at every speed: all
are as they were.) Like every loop, it pushes him round and never pulls: come in too slowly and he falls out, tumbles,
goes bang and comes back at the start of its rollers, still on the straight-on way, and the rollers alone -- finger on or
off, at any speed step -- throw him fast enough to go round. Riding in, lifting his finger for up to 5 s anywhere from the
rollers to 30 m up the climb, he went round every time (180 tries: three cars, slowest and fastest step, five places, six lift lengths); only put on its climb slowly and lifting for 2-3
seconds at the fastest step does he fall, from 32-40 m up (21 of 72 tries), as he falls from 20-25 m out of the first loop. Everything else is
where it was: his speed arriving at every section before it, and on the held-left and held-right ways, is unchanged to
the frame; hands-off, he reaches the triple loop up to 2.1 m/s faster at the middle speed steps (the rollers), the ski-jump
within 1 m/s, and leaves its lip within 0.13 m/s. A lap straight on takes 2-4 seconds longer. The other toy cars go round it
too, upside down, and one he closes on in it gets out of his way. The new loop is drawn as one more piece of track in
one more colour (one more draw call), built so the game's random stream is untouched. And three small review notes (Q-39
b, c, g): the seat-view cabin scan now checks that its race rows really were racing, puts the window's shape back
properly when it finishes, and a wrong comment about the car's armrests is corrected.

## v232 (2026-11-16): the rivals wear their own cars from the first race

When the game had only just been opened and he went straight into a race, the cars from the game he races
against -- the SUV, the Cybertruck, the Corvette -- could be grey stand-in saloons, because their models were
still downloading when the grid was laid; and they then stayed grey for every race until the game was opened
again (QUEUE Q-10: race.js kept the first body it made for each rival, stand-in or not). Now each one is swapped
for its real car the moment its download lands -- in the race he is in, on the podium, and in every race after.
Nothing waits for them: a race still starts at once, and if a model never arrives it is raced on its stand-in to
the finish. The swap is drawing only: a rival keeps the size it started the race with, his own car is untouched,
the races finish exactly as before (all 288 pinned races finish to the hundredth the same: 0 flipped, 0 drifted) and the game's random stream is the
same. Checked by holding the three downloads back on a fresh load: grey at the grid, each real once it lands
(mid-race, on the podium, in the next race), and a race with the downloads failed still runs to its podium.
And four review notes on v231 (Q-38): the check that every track lookup has its own scratch now reads each one
by name (shown red with two lookups sharing one, and with a throwaway one), a check that 12 s of racing makes
none, the London rivals' line staged off the middle of the road too, and a record run of the race pin now exits
as a failure. The snow tunnel's now-whole cutting walls were looked at from every chase camera: driven through from 160 m
before it to 200 m after it in all four cars, down the middle and along either barrier, no frame has any of them
between the camera and his car, and the frames (both portals, his seat, landscape, the monster truck) read as before.
And from his seat with the iPad on its side, the dark slab at the bottom left of the windscreen is gone (the
render-critic's find, there since v195): the inside of the driver's door beside the dashboard stood 20 cm above it,
and the wide landscape view looked straight down on it. The door ahead of his eye now stops level with the dashboard
(behind his eye, where no view reaches, it keeps its height; the two armrests were taken out to keep the build the same
size -- in landscape a corner of the left one showed at the very bottom left, part of the same dark slab, and is gone with it). The same in the SUV, the Cybertruck and the Corvette, in a race and on the road;
portrait is unchanged. A rival whose real body lands while it stands on the podium is now fitted to its step at its
own size (it had been fitted by the stand-in's), and a model that downloads fine can no longer be marked broken by
a fault in the swap.

## v231 (2026-11-16): London's rivals take the bend they are in

In the London race the other cars now pick the inside of the corner they are actually going round. Until now
they read the corner from about 100 m further up the road (two parts of the race shared one answer about where
a car is -- QUEUE Q-1): on the straight before a bend a rival already drifted to that bend's inside, and in a bend
it often aimed for the next one instead. Measured by putting one rival at every 4 m of the lap alone: before the
fix 67 of the 223 straight places before a bend sent it across early and 81 of the 86 places in a bend aimed
wrong; now none. His own car is untouched (only the rivals' steering read the wrong answer). The other five
tracks race exactly as before (the 240 pinned races there finish to the hundredth the same); all 48 pinned
London races moved, and with the noisy hand he now wins 18 of 24 there instead of 16 -- inside the balance we
keep, so London's rivals were not retuned. With that hand he came last once in 144 races (London), where before
he never did. At the snow tunnel, the cutting's snow walls in front of each portal were drawn as half of each
strip (Q-2, the same shared answer): now whole, a little more snow wall beside the road going in and coming out.
And the race pin is stricter (Q-37): recording a new pin no longer counts as a pass until a second run has
reproduced it, six pinned races are raced again on fresh pages every sweep and must finish the same, and the
check that he can come last now says it is the weak hand that holds it (Q-36 is the parent's question).

## Harness: the race pin (2026-11-16, no game change, no version)

How the race is tested, not the race (QUEUE C1). `scripts/race_sweep.js` now races 288 whole seeded races
before its checks -- the four cars on the six tracks, six seeds, two hands: race_drive.js's noisy finger with the
other hand tapping the item button (the hand every win rate since v187 was measured with), and a new weak hand
(`RACE_HAND=weak`: off the glass every 6-14 s for most of a second, a pad seen late and often ignored, a car in
front steered round late, every steer half as firm, no shortcuts). The seeds are paired: the same six for every
car, track and hand. Each race's place, his time and the whole order are stored in `scripts/race_pin.json`
(written only by `UPDATE_RACE_PIN=1`), and any race whose place, order or a time to the hundredth moves is a FAIL
by name with before and after -- a refactor flips zero. A race is a function of its seed and its hand: measured
the same in a fresh page, a used page and after other races, on 3 pages or 4, and each one starts fresh with
every rival's body landed first (Q-10). Then a band on the noisy hand's races: on every track, in every car over
all six, and over everything, he wins sometimes and loses sometimes (15-85% a track or a car, 30-80% overall),
and somewhere he comes last. Today: 46-67% a track, 60% overall; the monster truck 78% (QUEUE Q-35); the noisy hand is never last, the weak one
last in 39 of 144 (Q-36). Shown to
work in copies: a renamed local, zero flips; one track's rivals 0.5% quicker (the oval's `aiMul`), all 48 oval races
moved (44 flipped, 4 drifted), none elsewhere, the band untouched; the rivals 5% stronger, 282 of 288 races flip and the band fails (6% wins); 30% stronger, he never wins
and the band fails on every track. The sweep's hash now also covers terrain.js, london.js, streets.js,
`TUNE.track.ds` and the pin. The pin adds ~7 minutes (four pages in the one browser); the sweep is ~30 minutes.
The full harness does not run the sweep: its count stands.

## v230 — the crane's count, too: every point-and-count set-piece on one step

The crane's 3-2-1 now runs through the same shared step as the barge's, the truck's, the sled's and the launch
pad's -- the last of the five, so every set-piece he points at (or, in the crane, presses go for) now counts in one
place. Nothing changes for him: traced frame by frame (the digit, its classes, the ticks, the phases and the flags)
through the crane's, the HUD audit's and the leaving matrix's checks, the game is the same as before, byte for
byte. The crane gets no stand-down of its own: he sits in it, and the picker and a fresh start already end its
count. A check now reads the source and names every count still written by hand, each one that is not
point-and-count (the demolition, the tower catch, the carrier, the police, Mars, the lock, the race), so a new
hand-written one goes red. The rest is checks: a set-piece counting during a race (the launch pad on the snow and
sky tracks, the sled on the dunes) is now checked to run whole and go off through every car's whole race (the pad
counted 12 times on the snow and 6 on the sky road, the sled 16 times on the dunes, every one whole); after the pad
stands down out of sight its rumble is checked silent and its arms checked easing back; the one count allowed to
arm right at its drawn edge is pinned to the one run that does it; the crane's go is checked to take its number and
its sky class down as the swing begins; and the rocket and the booster rocket were measured never to be near the
pad's count (the rocket never comes within 5.5 km of it, and in the booster rocket the pad's own rocket is his, and
never counts). The fireworks barge's checks ran 8.3 minutes alone and now run 6.0, every case kept: a draw-call
count drew ~360 renders for real and left the graphics process rasterising for 78 s, which the next page waited
behind; it now counts without drawing (the same counts), and runs share pages and start nearer.

## v229 — the launch pad's count, too

The launch pad's 5-4-3-2-1 now runs through the same shared step as the barge's, the truck's and the sled's, and
like them it stands down when he is taken out of sight of it mid-count (the go arrow, an eject's fresh start): the
number goes, the rocket does not light and climb where nobody sees it, and it counts again when he comes back.
Pointed at, it is unchanged: traced frame by frame (digits, ticks, phases, the pad's own random draws) through the
pad's, the race's, the barge's, the truck's, the sled's and the other set-piece checks, it is the same as before
wherever he stays (the only differences are where a check had it counting kilometres away -- those checks now
draw it there, or stand him in sight of it, and check that it really went off), and in the snow and sky races, where the pad counts mid-race, he is never more than 1.43 km from
it while it counts (it is drawn to 2.26 km). The rest is checks: every car at its top step (and the Corvette's
booster), the prop, the fighter and the helicopter now come at the launch pad too and see one whole count; each of
those runs is checked to really be at the top step, with the booster really lit where it is held; turned round on
the frame a count arms and sent straight away at the same speed (a staged worst case -- nothing turns in a frame),
every count still runs whole and goes off, except the monster truck's from the Corvette's booster southbound, which
arms right at the edge of where the truck is drawn: a car cannot turn there, so it is not something he can do. The
helicopter's eject is checked for every set-piece; the sled's lamps are checked dark and its roar silent after it
stands down out of sight; and the barge's checks share pages where nothing carries between them.

## v228 — the rocket sled's count, too

The rocket sled's 3-2-1 now runs through the same shared step as the barge's and the truck's, and like them it
stands down when he is taken out of sight of it mid-count (the go arrow, an eject's fresh start): the number goes,
the lamps go dark, the sled does not run off where nobody sees it, and it counts again when he comes back. Pointed
at, it is unchanged: traced frame by frame through the sled's, the sled ride's, the truck's, the race's and the
crane's checks, its digits, lamps and ticks are the same as before wherever he stays (the only differences are
where a check had set it counting while he was kilometres away, and those checks now stand him in sight of it).
Driving it found one real edge: in the Corvette at the bottom step through the launch pad's countdown and then
the booster held southbound, the monster truck armed at 128 m/s 2.3 km from a truck drawn only to 2.26 km, and
for 0.6 s it started and stood down every other frame -- nothing showed on the screen (no digit, no tick), and its
3-2-1 then began once the truck came into view. The truck now arms only once it is drawn, so it starts its count
once, where that 3-2-1 began. The rest is checks: every
car at its top step (and the Corvette's booster), the prop, the fighter and the helicopter, coming at the barge,
the truck and the sled, now see one whole 3-2-1 and its payoff with no stand-down, so a later change that cut a
count he is watching goes red; taken away by the helicopter's go arrow or eject, a count is checked to go, and
the car's eject (which leaves him by his car) is checked to leave it counting and going off; a missile still flying at the demolition when he presses the go arrow never sets it off at the far
airport; and the truck's rev rising through its count is pinned.

## v227 — a countdown does not follow him away

When the fireworks barge or the giant monster truck had started its 3-2-1 and he pressed the go arrow, or
ejected and was put back on the runway, the count carried on where he now was: its numbers counted down over
the runway or the far airport, and the fireworks or the truck's jump went off kilometres behind him where nobody
could see them. Now a count stands down the moment he is taken out of sight of it -- the number goes, nothing
goes off, and the barge or the truck is ready again for when he comes back (flown back at, it counts again). The
demolition block now notices at once that he has gone, not up to a third of a second later: with the barge's
count gone at once, a missile he had put into the block while the barge counted set the block's own 3-2-1 going
in that third of a second, and its 3 showed at the far airport. A
count he is watching is unchanged: traced frame by frame through the truck's, the monster arena's, the sled's
and the crane's checks, the numbers are the same as before everywhere he stays, and differ only where a check
moves him away mid-count (and there the count now goes). The monster truck's countdown now runs through the
same shared step as the barge's, with no change to what he sees or hears. The rest of the release is checks:
the counts that never wait their turn (the carrier's catapult, the lock, the tower catch, Mars's pad) were
measured to run kilometres from anything else that counts, so two can never be up at once there, and that
distance is now pinned; asking for a race while a set-piece is counting was measured to stand that count down
before the race starts, so the race's lights always count alone; the rocket sled on the dunes is now checked to
go after the green, a missile kept waiting behind another count is checked to be dropped when he leaves, and the
harness log now prints the HUD checks' details instead of "[object Object]".

## v226 — one countdown at a time

The big number in the middle of the screen is shared by everything that counts down to a payoff, and two
things could count on it at once. Flying the route south from New York over the demolition block, the fireworks
barge on the lake a kilometre further on starts its 3-2-1 just as he comes up on the towers; a missile into the
block then started a second 3-2-1 on top of it. The two fought over the number every frame, the tick sounded
twice a frame for over a second (a buzz), and the demolition's count finished in the wrong place. Now whoever
puts the number up owns it until it comes down, and nobody else can change it: the missile that hits the block
is kept, and the block counts and falls the moment the barge's count is over. The same rule fixed three other
things the survey found. At the start of every race on the dunes track the rocket sled's wall, 900 metres ahead
of the grid, set off the sled's own count over the starting lights, so the lights' 3-2-1 came out garbled; the
sled now waits for the green and goes then. Pressing the go arrow during a demolition count left its last
number standing on the screen for good, with nothing counting. And when the police let him go beside a
set-piece that had started counting, the police's departure blinked that count off for a frame and ticked it
again. None of the counts, wind-ups or payoffs changed length. In this release the fireworks barge is the first
set-piece whose count runs through the one shared step; the others follow one at a time. Separately, the checks on
the seaplane's engine sound now listen from the yacht and from a plane flying over the harbour as well as from
the speedboat, and through an eject and dad mode in the middle of a visit.

## v225 — the seaplane's engine stops when the seaplane has gone

In the harbour a seaplane comes in every minute or two, lands, turns and takes off again. Once it had flown
off and vanished, its engine note stayed on at the level it last had, under everything, until the next
seaplane came in or he left the harbour: in the survey it hummed on for over 40 seconds after a plane that
was no longer there. Now that sound has an owner, as the car's tyres got one last release: every frame the seaplane is
flying it says how loud its engine is, and on a frame nothing says so the sound fades to silence. The checks
show it starting to fade on the very next frame after the plane leaves, and silent for the 20 seconds after, while the
whole visit, heard from the speedboat with a wobbling finger, a stop, the menu and a crash, sounds exactly as
it did. It was found by measuring every continuous sound in the game frame by frame, through the whole leaving
matrix and through each sound's own place and ways out. The seaplane was the only one left sounding with
nothing driving it; the crane's rumble does that on purpose through its swing and fall, and a crash leaves a sound
unwritten for one frame at most. The tyre checks also now cover the car wash, ejecting from a moving car,
opening the menu in a moving car, and a race started with the iPad held sideways. All of those were already
right.

## v224 — the tyres stop when nothing is driving them

The car's tyre noise is now a sound that only plays while the car is actually driving it. Every frame the
car rolls, it says how loud its tyres are. On any frame nothing says so, the sound fades to silence the way
it always fades when he stops. Before this, a race started at speed could keep the car's tyre noise droning
under the whole race, because the race drives the car itself and never touched that sound. The checks
show it now goes quiet the moment the race starts and comes back when he leaves the race and drives on.
At his own pace (the track picker up for half a second) the tyres were already going quiet behind the
picker, so he probably never heard the drone. Only a race started on the exact frame of the button did.
A minute of ordinary driving in each of the three cars sounds exactly as before: wobbling, lifting his
finger, stopping, turning in the city and crashing. This is the first sound with an owner. More can follow
one at a time. The police checks also got wider: opening the menu ends a chase during the pull-over's
3-2-1, while he is in pieces, after a real red light and in the city, with the police cars gone and the
siren silent behind the cards.

## v223 — the police siren stops when he opens the menu

If the police were chasing him and he tapped the menu button, the siren kept wailing behind the vehicle
cards, one note held for as long as he sat there, and the car's engine stayed turned down under it. Now
opening the menu ends the chase, just as picking a vehicle and a direction already did: the cards are
quiet. Crashing still never ends a chase, and opening the menu when nobody is chasing him changes nothing.
This is the second line added to v221's table of what gets put away. It puts away something that was
already in the table at one more place. The checks also now look at the picture after he leaves the
Moon, Mars or the station, not only the sound. In the plane, the car, the speedboat and the helicopter,
the motorway and its traffic lights are drawn, the light and fog are Earth's, and the birds and high jets
are back, all matching the same trip from the rocket's pad on Earth. The checks also cover dad mode
entered from Mars or the station. A before-and-after pair of the car on the motorway after the Moon
shows the same sky and light as after the Earth pad.

## v222 — the Moon's sound stays on the Moon

When he flew the rocket to the Moon, to Mars or to the station and then picked the plane (or the car, the
boat, anything but the rocket), the game still thought he was standing on the Moon: the plane on the runway
played the Moon's empty hum instead of the airport, and the sky and the light leaned the Moon's way too. Now
picking any vehicle that is not the rocket takes him off the Moon, Mars or the station, so the plane sounds
like the plane and the runway looks like the runway. Opening the menu on the Moon does not: until he picks,
he is still on the Moon, and picking the rocket again is a fresh rocket on its pad, as before. It is the first
line added to v221's one table of what is put away, in the one place that needed it. And that table is now
held by the checks: the quick check before anything else reads the table and refuses a misspelt line, a line
nothing uses, or a header that disagrees with it, and the harness now runs each of the three places and
checks the order of what it puts away, line by line. What is measured is the sound and the game no longer
thinking he is on the Moon; that the sky, the light and the motorway follow is read from the code, not yet
checked or rendered.

## v221 — one list of what is put away (nothing he sees changes)

Nothing he sees or hears is different. Three places put away what he was doing -- picking a new vehicle,
a fresh start on the runway (the direction card, a relaunch, the globe, a rescue), and the menu button --
and each kept its own list of what to put away: the helicopter's load, the cannon, the rover and the
astronaut, a race, the toy track, the robot's attention, the tones. Those three lists are now one table
(`LEAVE`, in state.js), every line moved as it was, and each place says which lines of it it runs and in
what order -- the same lines in the same order as before. What it is for: the leaving matrix (v214) found
things one of the three forgets that another remembers (the Moon's sound after he leaves it for the plane,
Q-18, among them), and from here each of those is fixed one at a time by adding one line to one place in
that table, where it can be seen. Checked the way a no-change step is: the same random numbers drawn,
the leaving matrix unchanged, and -- by a one-off comparison run for this release and not kept in the
harness -- the same calls in the same order with the same results through vehicle changes, starts and the
menu in several vehicles. Nothing in the harness pins the order of the rows yet.

## v220 — no buttons in pieces

When he flew the plane into a building or a wall, the faster and slower buttons (and the go button) he had
before the bang stayed up while the pieces flew, and a tap on the speed buttons still changed his speed
while he was in pieces. Now those buttons go while he is in pieces -- every button is worked out afresh
each frame of the bang, as it is everywhere else -- and tapping where the speed buttons were does nothing;
they come back, on the speed he left them at, when he is put back together. The missile and gear buttons
stay up in pieces as they always have (the table shows them there). (The helicopter and the rocket
already got this right, and a check now holds all three to it.) The eject button is still drawn on
the very frame he bangs, and his model still blinks out for one frame as he is put back together; both are
queued, not fixed here. Underneath, came first and as its own step: the frame's three tails -- the world
going on round him, the picture, and the buttons and dials -- are now written once (`frameWorld`,
`framePicture`, `frameControls`), and the bang and the menu's hold each say which parts of them they run.
Over a recorded session in the plane, the helicopter, the car and the boat (flying, behind the cards, in
pieces after a ground bang and a wall bang, under the canopy) that step made the same calls in the same
order with the same results every frame, and drew the same random numbers.

## v219 — the giant robot fights back (stage 2: its three attacks)

Once he has hit it, or flown in within 260 m of it, the robot attacks him -- only in the plane or the helicopter,
only while he is flying, and only where he can see it. Each attack is announced: its eyes flash yellow and
white and grow, it plays a toy wind-up (a ratchet of clicks, a rising whirr and a toot), and a striped
yellow-and-white ring appears where he will be if he keeps going straight, its stripes turning as it closes in,
with a line of bright yellow dots leading to it. The ring stays put; it is never drawn round his own eye: from the
cockpit, when he is hovering on the spot itself, it is drawn a little way back toward the robot, between him and
it, and the dots run from the robot to him. Nothing of
the attack can touch him until five and a half seconds after the eyes flash. It throws a ball of scrap -- bright
plates, a pipe and a cog -- that it gathers between its hands for three seconds and lobs along the dots into the
ring. It charges a glow at its eyes for three seconds, then a pale beam from its eyes comes on at the sea in front
of it and sweeps out across the water, steaming where it touches, and up to the ring. When he is low and close
behind or beside it, it coils its tail away and sweeps it through the ring. The tail is only dangerous during that sweep
(5.5 to 6.9 s after the flash); the rest of the time, from the flash until it is home, he can fly through it, and
after the sweep it waits, still, until he has moved away before it swings home. Steering away, or climbing, gets him
out of the way -- begun up to 3 seconds after the eyes flash he always escapes; later than that he may be hit;
flying straight on, hands-off, is hit. A hit is the ordinary bang -- the same size in the plane
and the helicopter -- and he is put back together where it happened, 188 m over the sea, clear of its head, with
what was left of that bang near him (its smoke and its pieces) cleared away, so he is not put back inside a grey cloud; and
then it is satisfied: it leaves him alone until he hits it again, or flies away and comes back in close. After
any other bang it waits 15 seconds before it can start another. His missile hitting it while it winds up --
the tail included -- knocks it out of the attack (it rocks back, or blinks if he is right beside it). An attack
is called off -- the ball crumbles into junk, a "wah-wah", and the ring and dots shrink away -- if he flies out of
range while it winds up, opens the menu, lands, lines up to land at New York (within 200 m of the runway's line)
or is blown up some other way; a tail swipe is also called off whenever, in the cockpit view, neither its ring
nor its dots are on his screen -- at any moment of it, the sweep included -- so it can never hit him unseen. It never attacks a boat, a car or a rocket, or in dad mode. A rebuilt robot has forgotten him. A weak spot's flare
when he hits it now stays on the spot instead of washing over the whole robot.
The robot's junk -- a crumbled ball, a plate knocked off -- now lies where it lands on a beach, instead of falling
through the ground out of sight.
Its arrow, too: with the robot behind him it now points to the bottom of the screen (or the side) from the
cockpit as from the chase view, never the top; it stays up on an approach until he is low on it (under 150 m);
and in the chase view it keeps off his own aircraft.

## v218 — the giant robot (stage 1: it rises, he shoots it down, it rebuilds)

His idea: a giant robot monster he can shoot. A toy metal dinosaur as tall as a skyscraper -- flat bright
silver, with red, yellow, blue, green and orange armour plates, big round eyes, a white belly, little round
arms, steam puffing from two chimneys on its back and a gold wind-up key -- wades shin-deep up and down the
sea just off New York, foam round its legs. When he is at New York the sea first boils and steams and it
roars, and then it rises out of the water. It stays at least 2.5 km from the city and 300 m clear of the
runway's approach and the roads. From the runway the sea is behind him, so while it is up and off his
screen, and he is in the plane or the helicopter, a button-sized picture of its head sits at the edge of
his screen above the dials, pointing to it; it never covers a button and a touch on it steers as usual.
The plane's and the helicopter's missiles bend on to it when he points at it. Each hit knocks a plate off
with sparks and a clang, leaving a dark hole that spits sparks and steam; its coloured lamps go dark one by
one; and it rocks back (unless he is right beside it). Three glowing, pulsing spots are its weak points --
the light on its chest, the key on its back, the green gem on its head -- and a hit there flares that spot,
throws a burst and a wide ring of its colour, knocks three plates off and plays its own chime. While it is
rising or falling, a missile glances off it. When the last plate goes it topples over on to its side, all
its lights out -- a big splash, a show of fireworks and a victory fanfare -- and the pieces sink. About two
and a half minutes later, when he is at New York, it rises again whole. Flying into it is the ordinary bang
and free put-back-together; while he is within 70 m of it nothing of it that he could hit moves, so it can
never knock into him. Nothing is kept: no score, no bar, no numbers. It does not attack him yet (that is the
next stage); it turns to face him and its eyes follow him. It is hidden in dad mode.

## v217 — quiet behind the menu

When he opens the menu while he is moving, the game holds everything still until he picks, but some of
the sounds of what he was in kept going under the cards: the whistle of a dive, the tyres of the car,
the Corvette's booster roar, the rattle of the toy track, the crane's rumble, the slap of the boat's and
the yacht's hulls, the rocket's roar. They droned on for as long as he looked at the cards. Now they
fade out when the cards come up, the way they fade anywhere else, and when he shuts the cards each one
comes back as it was -- including the crane's rumble while the ball swings and the towers fall, which
the crane sets once and leaves sounding. If he picks something else instead, nothing of the old one
comes back. The background sound of where he is (the wind, the sea, the car's cabin), the engine, and
the sounds of the world around him (the harbour, the launch site, the demolition) stay as they were.
Two world sounds still hold under the cards and are queued, not fixed here: a police siren in a chase,
and a race's crowd. Underneath, the three places the game brought its sound up to date each frame are
now one (`audioFrame`); that came first, as its own step, and over a recorded session it made the same
sound calls with the same values every frame. In the main one, two calls that make no sound changed
places with the sound around them (the vehicle's model is posed, and the lock moved, before the
background sound now, not after), which a check of every sound call and every random number drawn, frame
by frame, could not tell apart.

## Harness: the leaving matrix (2026-11-13, no game change, no version)

How the game is tested, not the game (QUEUE B1, Track B's first step). `scripts/leave_matrix_checks.js`, modelled on
solidity_checks, puts him in 24 states -- every row of the vehicle contract (held to it: a new row with no matrix
row is red), plus the toy track, a police pull-over, a demolition counting over a plane, a car in London, a parked
plane, and the driving seat, the helm and the bridge -- and proves he got there (vehKind and the mode's own state).
From each it takes the ways out the matrix knows: the picker, the eject, a bang through the wall law, a race start,
the globe, the mode's own exit (the race's, dad mode's), a relaunch (the choice made through the game's own cards, the
page reloaded, then he carries on), and a fresh start from the mode -- and every clean start after a cell is judged as
that cell's leftover, never retried -- and must be seen to take (the parked prop, every mode off). Whether an exit is offered is asked of the game (each button's `when()`,
eject.js's control, `vehSolid()`), and the set it does not offer is pinned by name. Each exit must be seen to happen;
the picker, the eject and the bang are also read DURING (the bang frame by frame to the reassembly), and the reading
must be taken. Four leftovers, each named by what is left: a tone nothing owns (every voice writer stamped; held, or a
vehicle's tone outside its vehicle, or a siren or set-piece roar with its source at rest), a numeral nothing counts or
that does not tick, a button its own `when()` does not want, a model hidden or left drawn. Every page's audio must be
running; a throw is the cell's failure. Portrait 820x1180 runs every exit, landscape 1180x820 the fresh start, the
picker and the eject. KNOWN lists every leftover there today by name with its QUEUE id: Q-3 (vehicle tones held
behind the cards), HUD-7 and Q-6 (the engine and the buttons held in a bang) -- and four nobody knew: a race started
from a car at speed keeps the tyre tone for the race; the eject button in the monster truck and the yacht does
nothing; on the toy track the contract says solid where nothing asks the registry; and on the frame he is put back
together after a bang his model is not drawn (and the eject button still is); and leaving the Moon, Mars or the
station for any other vehicle keeps that body's ambient bed (rk.onBody is cleared only for a rocket). What is left must equal KNOWN: a new leftover is red, and so is a known
one that has gone. ~5 min alone.

## Gate: the fast loop sees tune.js, flight.js, rocket.js and hud.js (2026-11-13, no game change, no version)

How the game is tested, not the game (QUEUE A3). `gate.js --run` used to select nothing for the four most-edited
files -- "only the full harness says anything about it". Now a change to `tune.js` is read value by value, the
base's against the working tree's, and attributed to the TUNE block it moved (`TUNE.heli`, and on their own
`TUNE.london.river`, `TUNE.london.drive` and `TUNE.race.tracks`). WHO reads a block is not a typed list: the gate
computes it from the game's files -- `TUNE.a` in the text, or a use of any of the ~45 aliases that hold a block
(`const HW = TUNE.highway`, `const LDR = LD.river` ...), in whichever file uses them -- and each reader's own
modules are the block's, plus a few modules that name the block themselves. A reader no module owns, or a file
whose modules are partial, is named beside the list, so it never reads as covered; `--modules` prints that on
stderr and `--tune-readers` prints the whole table for a person to check. A comment or a blank line moves
nothing and runs nothing; a tune.js that will not read, a change outside the TUNE object, the loose numbers
outside any block (fov, waterLevel ...), the palette (read by 39 files) and the vehicles' profiles (read by 36
through `state.vp`) still say "only the full harness". `flight.js`, `rocket.js` and `hud.js` have rows of their
own, all three knowingly partial (the plane's take-off and landing, the rocket's drops and recovery and the HUD's
dials and zero-text audit are inline harness sections -- v212's own find was one). A change to `TUNE.car`, `city`,
`highway` or `lights` now asks for the noisy-finger drive, as their files do. **19:** every block in tune.js has
a row, so a new block cannot go unmapped, and no row is stale. Rule 18 drives the new readers with made-up files:
a value moved deep in a block, an alias read in another file, an alias of a sub-block, a use in a comment or a
string, a local name over an alias, a broken tune.js, a block with no row. Each of those cases, and the map rule,
was shown red by hand on a seeded break in a scratch worktree. Nothing else selects differently, and the gate
takes about two seconds (the readers are computed only when tune.js changed).

## Gate: four more things a file can prove (2026-11-13, no game change, no version)

How the game is tested, not the game (QUEUE A2). The fast gate now refuses four mistakes that used to
reach the full harness, or the iPad, unseen. **14:** every file that ships under
`deploy/shipped-paths.txt` and is not a script is in `cockpit/sw.js`'s ASSETS -- v215 found London's
city model left out, so offline London had no buildings; the one file that ships and is never fetched
(the engine recordings' README) is named in the gate with why. **15:** every `scripts/*_check(s).js` is run
by the harness or named in the gate as a tool run by hand (the polish rig and the live-release checks,
seven), and every module the harness runs is on disk. **16:** the `--run` map names real game
files and modules the harness really runs -- a typo used to run nothing and say nothing; `--run` now
follows a helper (`audit_eject.js`, `race_drive.js`, `art_rig.js`) to the modules that require it, and no
longer offers a hand-run tool as a module. **17:** three.js is r128 byte for byte (its REVISION read out
of the file, and a hash of it and of `GLTFLoader.js`): it does not change by accident. ASSETS is read with
its comments out (a commented-out model is not cached), here and in rule 3, and `"./"` no longer stands
in for `./index.html`. **18:** the readers these lean on are driven with made-up files on every run --
a commented entry, a broken list end, a misspelt module, another revision -- and the gate fails if one
goes blind. Each rule was also shown red by hand on a seeded mistake in a scratch worktree. The gate still takes about two seconds.

## Harness: a module that throws is one FAIL (2026-11-13, no game change, no version)

How the game is tested, not the game (QUEUE A1). A check module that threw -- a page.evaluate that
throws, a timeout -- used to end the whole run: "HARNESS ERROR", exit 2, no count, every module after
it unrun. Now the throw is one failed check, `<module>: module threw`, with the error's first line and
where it came from; the checks it reported before it stand, its pages are closed as on any run, a
browser the throw took with it is launched again, and the run goes on to the next module. It counts as
run (and failed) for the "every module ran once" accounting. One guard does it everywhere a module
runs -- serially, in a shard, in the solo phase and in `run_module.js` (harness_shards.js,
`guardModule`); `run_module.js` still prints the whole stack after it. The shard self-test drives it with
a fake module that passes once and throws, and the gate now runs that self-test and checks that both
callers run their module inside the guard. A green run is unchanged: same count, same names, nothing new
printed. Only MODULES are guarded: the inline `T-…` sections of headless_test.js are not, and a throw in
one is still a HARNESS ERROR (exit 2) until they become modules (QUEUE A4).

## v216 — less work per frame for the buttons

Nothing he sees changes. Several things on the screen keep out of the way of his buttons -- the
arrow home, the aiming dot, the helicopter's ring -- and each of them used to measure every button
again, up to a dozen times a frame on the plane, which is slow work on the iPad. Now the buttons are
measured once a frame and every one of them shares that answer; it is measured again only when a
button really changed (appeared, went, was pressed, the iPad turned round). A new check compares the
shared answer with a fresh measure every time anything asks, in the plane, the helicopter and the car,
upright and on its side, with the menu open and shut.

## Deploy fixes (2026-11-13, no game change, no version)

How the game gets to the iPad, not the game. The models now go out compressed: nginx did not know what a
.glb was, so 6.6 MB of them travelled as they were; they pack to about 3. A deploy now swaps every changed
file in together at the end (rsync --delay-updates), so an iPad that installs a build while one is being
published cannot cache half of each. And the droplet's "did you bump the cache name?" guard reads the
same list as the gate (deploy/shipped-paths.txt): its own typed list had no models, textures, audio or
GLTFLoader.js, so a model-only release could have deployed without a bump and never reached him (Q-11).

## v215 — London, the race, the menu, offline

Fixes from the November audit. A helicopter set down on Tower Bridge hung in the air when the bridge
opened under it, and the tall ship then sailed straight through it; now the bridge does not open while
anything of his is on its leaves (as it never opens with his car between the gates) -- the ship waits
below, and it opens for her once he has flown off (set down on a rising leaf, it goes back down under him; a helicopter under the bridge or a plane passing over it does not hold it). After a relaunch that brought London back, carrying
on (a tap on the lit vehicle card) went through the direction screen, which only offers New York and
California, and took him out of London; now, started in London, a vehicle that can start there starts
there (the globe is the way back across the sea; a rocket still gets the direction screen). The race
flag was up inside the car wash, and a race started from there sat frozen for eight seconds with his car
off screen, and EXIT later put him back inside the wash; now the flag waits until the wash is done. A
double tap on the menu button opened dad's code pad (the star in the picker's corner sits under the
menu button), and mashing it could lock the parent out for a minute; now the star answers only once the
picker has been up, untouched there, for a moment and a half -- the parent opens the menu, looks, then
taps the star. Offline, London had no buildings: its city model was not in the service worker's list;
it is now. And the v214 eject checks now see the eject happen (started, through its phases, ended) and,
for a car, read which way he faces after it; they run with the iPad both ways up. Checks:
scripts/audit_london_checks.js (new), audit_race_checks.js, audit_hud_checks.js, audit_harness_checks.js
(each new one fails on v214); audit_cars_checks.js and audit_flight_checks.js hardened.

## v214 — Back where he was

Fixes from the November audit for starting again in the wrong place. Ejecting from a car brought him back
at the start of the motorway (or London's airport road), a kilometre or two from where he was; now he is
back on the road he was on, where he left it, as after a bang. Ejecting from a plane after turning for
London, or while still rolling out from a landing, put him back on the wrong runway or facing out to sea;
now it is the runway of the airport he is at, facing the way a landing would. If the police had pulled
him over and he started again somewhere else, their cars streaked across the country (or the sea) in two
seconds to finish the 3-2-1 at his new start; now a fresh start ends the chase. And on the giant toy track
the globe was offered but did nothing (he snapped straight back onto the track, though London was saved
as his start); now picking a place takes him there. Checks: scripts/audit_cars_checks.js and
scripts/audit_flight_checks.js (each new one fails on v213).

## v213 — Sounds that stayed on

Fixes from the November audit for sounds and glows that followed him after the thing that made them was
over. If the iPad had been locked (or a call came in) and the first tap afterwards left dad mode or a race,
the engines of dad's aircraft or the race crowd kept droning in his game for the rest of the session --
a "go quiet" asked for while the sound was paused was being dropped; now it always lands. Leaving a rocket
in the middle of re-entry left its buffeting roar in his ears in the next vehicle;
leaving while the demolition towers were falling left their deep rumble on everywhere (and leaving in the
middle of its countdown left the number on screen); jumping away from the harbour left the crane's hum on;
and the plane's engine kept roaring through the whole eject rescue. Each of those now stops when he leaves.
Checks: scripts/audit_hud_checks.js, audit_race_checks.js, audit_dad_checks.js and audit_flight_checks.js
(each new one fails on v212).

## v212 — Nothing happens behind the menu, and no reload in the middle of play

Two more fixes from the November audit. When the menu (the vehicle cards) was opened while he was flying,
his plane kept flying on underneath it with nobody steering: the crash alarm beeped and it crashed while he
was choosing a card, and it could pop a paper plane he never aimed at. Now whatever he is in holds still
behind the cards until he picks something (which starts him somewhere new) or shuts them. And when a new
version of the game arrived while he was playing, the page reloaded whenever he happened to be standing
still -- a car at a red light, a boat idling, the race grid or the podium -- and he lost what he was doing.
Now it only reloads on the menu, where there is nothing to lose; otherwise it waits for the next time the
menu opens. Checks: scripts/audit_flight_checks.js and scripts/audit_harness_checks.js (each fails on v211).

## v211 — Mars's pad never drives anything by itself

The first fixes from the November audit (AUDIT.md). When he drives the rover back onto the lit pad on Mars,
the pad counts 3-2-1 and lights the rocket for him. Two things could go wrong during that count. If he
tapped the rover button again, the rover rolled out and drove off on its own at full speed with no finger
on the screen; now the rover stays in while the pad is taking him home (its button is not offered during the 3-2-1). If the menu was opened during the
count, the pad's "held" throttle came along to the next rocket, which then lifted off from the Earth pad
by itself; now the pad stands down when the menu opens, and lets go of nothing but the rocket it really
lifted. Also: if the cargo ship's countdown and the pad's ran at once, the tick became a buzz -- the pad's
count now has the numeral to itself; and after parking the rover with its button during a star shower, the
pad's gold lights come back instead of staying dull. Checks: scripts/audit_space_checks.js (each fails on v210).

## v210 — A star shower on Mars

A little while after the cargo ship lands on Mars, a shower of seven golden stars comes drifting down out of
the sky around his rover. The first lands right in front of him; each one after it lands a bit further out,
all the way round, and the last few are over the horizon, where only their tall beams of light show. He
catches a star by driving into it (or flying the little drone over it): it plays the next note up the scale
and flies up to join a ring of stars spinning over his rover. When he catches the seventh, the ring spins
faster and lifts, the stars shoot up into the sky in front of him and burst into seven fireworks, and a big
golden star opens where they burst and stays in Mars's sky. A while later another shower comes. No button,
no numbers, nothing to lose: a star he has not caught yet just waits where it landed. From the driving seat
the ring stands up in the windscreen, above where he is steering. While the stars are out, the landing pad's
gold lights go down, so the stars are the brightest things on Mars; they come back when the show is over,
or once he has left the stars alone for twenty seconds (the next one he catches puts them down again).

## v209 — A sleepy rover on Mars

Out past the dunes on Mars, an old little rover is asleep -- dusty, its solar panels folded shut and its
head down. Nothing points the way to it: Mars is so small that from the pad it is over the horizon, and
the only clue is a slow amber blink on its antenna. Drive up to it, or fly the little drone down to it,
and it wakes: the dust shakes off, the panels open like wings, its eyes light up and it beeps hello.
Then it trundles along with his rover, a little ahead and to one side where he can see it (never far from its own spot), and if he stops beside it, it does a
happy spin. Drive away and it goes home and nods off again, ready to be found next time. No button, and
he cannot bump into it: the rover just nudges it aside.

## v208 — No ghosts in a race's sky

Racing round Beach Splash's lagoon he could see a white arch and a white streak hanging in the sky over
the land. They were the toy world's rainbow and colour clouds over the New York airport, two kilometres
off, which the haze turned white -- a rainbow from far away is an arch, a hoop seen edge-on is a line.
During a race now, the flying rings and the colour clouds are put away; they are back the moment the race
is over.

## v207 — The tests run faster (no change to the game)

The automatic checks that run before every release took about 55 minutes; a change in how they start
the browser brings them to about 44.

## v206 — The airport trucks are solid

The fuel truck and the baggage cart at every airport were ghosts: his car, or his plane on the ground,
went straight through them. Now they are solid, like every other machine -- bump one gently and it
nudges him aside; hit it fast and it is a bang, and he is put back together on the spot, free.
They drive out to what stands on the apron -- a plane, the helicopter, the rocket on its pad -- as they
always did; started in a car or a boat they now stay at home (called out to a car, they used to park in
his lane on the motorway; to a boat, on the water). (A plane on the ground keeps to its runway's middle, so it never meets them.)

## v205 — The runway lights are drawn only when he can see them

Every airport's runway edge lights and the green and red bars at each end were drawn whenever he was
near an airport, even facing away from it (the 3D library builds that kind of object never to be
skipped). Now they are skipped when they are out of view, as the runway's paint has been since v204:
about ten fewer things for the iPad to draw near the cities. He sees the same lights.

## v204 — The airport trucks live at their airports

New York's and California's yellow fuel truck and green baggage cart used to wait in the middle of the
country, near the race tracks, and only came to the airport when he landed. Now they wait on their own
apron beside the terminal, as London's always have, and drive out to his plane from there -- and they
have wheels now, and shadows, so they read as a truck and a cart, not a box and some slabs. And the two
runways' painted dashes and stripes are no longer drawn from the other side of the country -- a little
less work for the iPad at the race tracks.

## v203 — Everything that bobs keeps the game's time

The speedboat and the yacht bobbing on the water, the fire rig's catch glow, the rings' pulse, the
charging car's glow, the heat shimmer and the airliners' gentle bank all kept time by the wall clock
instead of the game's own. Nothing looks different to him; it means the game is the same game on a
slow iPad as on a fast one, and the tests see what he sees. The gate now refuses any new one.
The vehicle baseline (scripts/vehicle_baseline.json) was regenerated for it, on purpose: the speedboat's
and the yacht's resting heights used to depend on how long the page took to load (they flipped between
runs); now they are the same every time, 0.1-0.2 m from where they last landed.

## v202 — A fair race in the monster truck

In the monster truck he won only 15 to 30 races in a hundred, on every track -- it is 6 m wide and
slow to turn, so it rarely got past -- while the other cars win about half. Now each track sets the
other racers' pace for the monster truck on its own, a little gentler (1 to 2.5 percent), and nothing
else: in the SUV, the Cybertruck and the Corvette the field is exactly as it was. Twenty noisy races
on each track in the monster truck: 11, 12, 11, 11, 11 and 11 wins in 20, never a bang, never stuck.

## v201 — The start lamps from the driving seat

From the driving seat on the start grid he could not see the start lamps: they hung on the gantry's
beam, 15 m up, above the top of the windscreen, on every track. Now they hang lower, on a board under
the beam, one board straight ahead of each side of the grid, lit together -- so from his seat, in
every car and on all six tracks, he watches them come on red, red, red, then green, right there in
the windscreen, under the race's position strip. The big 3-2-1 moved down a little so it sits under
the lamps, not on them. A check now looks from his seat on every track in all four cars, upright and
sideways.

## v200 — A London race track

A sixth race track, a street circuit through London: from the start on the Mall up to Buckingham
Palace and round it, south past Big Ben, over the new Westminster Bridge to the south bank, down the
river to Tower Bridge and over it, back up through the City past the Tower of London, the Gherkin and
St Paul's, and along by Trafalgar Square to the line. On race day the barriers and kerbs come out
on the streets, Tower Bridge stays down and the city's traffic stays home; the rest of the time
London's streets are as they were. Two laps, 6.3 km each, 13 m wide. Its corners are a city's, so
every car on it -- his the same as theirs -- slows for the tight ones and speeds up out of them, and a
bump from behind never carries anyone round faster. Westminster Bridge is new, green with lamps, next
to Big Ben, and the London Eye has moved along the south bank to stand beside it. The London track
has its own card in the picker: Tower Bridge, a red bus and Big Ben. On a street the boost pads run
down the middle and are narrower, the item boxes sit closer in and come round more often, and the start
gantry and grandstands on the Mall, like the barriers, are only there on race day, and so is the podium,
which stands on the open south bank where he can see his car on the top step. A race that starts
with the tall ship between Tower Bridge's towers puts her through first. Westminster Bridge is a road
in normal play too, driven like the other two. The track picker no longer pushes its first card off the
top of an upright phone. Noisy races round it (20 per car): 46 wins in 80, no bangs, nobody stuck --
the Cybertruck 16, the SUV and the Corvette 13, the monster truck 4 (it is 6 m wide on a 13 m street).

## v199 — The Thames: Tower Bridge opens

Tower Bridge opens now. A tall ship with three masts and white sails comes up the Thames to her
berth just above it, waits there a while, and goes back down to the sea -- and each time, the bells
ring, red lamps flash, the red-and-white gates come down across the road, the two blue leaves of the
bridge rise up, she slides through with a long blast of her horn, and the leaves come down behind
her. It opens for him too: the speedboat can start in London now, on the Thames below Tower Bridge
(the globe offers it), and sailing up to the bridge opens it before he gets there. River boats ply
the Thames as well: two river buses, a tug and a sailing barge. In a car it never opens under him:
it waits until he is off the bridge or far enough back to stop, and while it is up the gate holds
him -- a held finger stops at the gate and drives on when it comes down. Never a bang. (The vehicle
baseline was regenerated for one deliberate change: the speedboat shows the globe when parked.)

## v198 — Drive London

London can be driven now. The globe starts the car (and the Cybertruck and the Corvette) in London,
on a road from its airport round the end of the runway into the city -- and London drives on the
LEFT, the parent's call: he keeps left, and so does every car, taxi and bus. Its taxis are black
cabs with a lamp on the roof and its buses red double-deckers with their doors on the kerb side;
New York keeps its yellow taxis and blue buses. Both bridges are streets now: drive over Tower
Bridge, through the arches of its towers, or over London Bridge to the other bank. The turn rule
and every assist are New York's, unchanged: a full steer held through the approach is the turn,
anything less is straight on, and hands-off the loop always finds its way back to the airport road
(where the road ends at the apron, it turns him round). Off the road he can never drive into the
Thames -- its edge holds him like a guard rail -- and anywhere in Britain the pull back is to
London's roads, never across the sea. To make the bridges streets, Tower Bridge moved 15 m and
London Bridge 39 m along the river on to a street's line; Tower Bridge's towers have real arches a
street wide, London Bridge is a little narrower to clear the bank's buildings, and the Mall's red
surface now sits level with the street. Where the generator left a street half paved (the river,
the parks, the city's edge) London lays its own tarmac under it. In a car, in portrait, the globe
stands low on the right where the helicopter's up button would be (the speed pair is under the
view button even parked); everywhere else it is where v197 put it. The car's centre screen now lies
back on the dash under the dash line: standing up, it hid the right of the road (the oncoming
lane, where traffic keeps left) -- in New York too.
(The vehicle baseline was regenerated for one deliberate change: the cars now show the globe when
parked.)

## v197 — London, across the sea

Fly east from New York and the sea opens out: container ships crossing, two islands, a
lighthouse on a rock with its beam turning, whales breaching off the wing -- then Britain's white
cliffs, and London on the Thames, about two minutes from New York's runway. Big Ben (clock faces
with marks, no numbers; it bongs every three minutes and the minute hand is straight up when it
does), the Houses of Parliament, the big wheel turning slowly, Tower Bridge, the plain London Bridge
beside it, the Tower of London, Buckingham Palace at the end of the long red Mall with its empty
sentry boxes, St Paul's, the Shard, the Gherkin, Nelson's Column and red phone boxes -- each on its
real bank of the river, in its real order along it, all solid, the flat ones somewhere to land the
helicopter. A London airport takes every plane, and a new globe button (parked, in a plane or the
helicopter) starts him in New York, California or London. New York and California are untouched.
(The vehicle baseline was regenerated for one deliberate change: the planes and the helicopter now
show the globe when parked. In it the yacht's resting height also reads -3.5 where it read -3.4:
the hull is still settling there and sits on the -3.45 rounding line; frame by frame from a fresh
spawn the two builds differ by at most 0.1 mm. Inside the check's 0.25 m tolerance either way.)
Dad mode's Doolittle raid now starts its carrier 3.8 km out from New York's north coast, not 7 km:
Britain stands where she used to steam.

## v196 — The monster truck's boost flames come out of the truck

On a rocket boost the flames now burn from the back of the car's body, part way up it, in every car;
on the tall monster truck they used to start at its wheel hubs, laid along the road behind it.


## v195 — No black slab in the landscape driving seat

Driving from the seat with the iPad on its side, a big flat black slab stood across the left of the
windscreen -- the inside of the door, whose top was level with his eye, seen ahead of him at the
wide landscape view. The door tops now sit lower -- below the dash line as he sees it from his seat, in
landscape and in portrait (race_checks l measures it) -- so the left of the windscreen is road and grass again.


## v194 — Big moments in every race

Every race now has its big moments. Hold your finger down through the three red lamps and the
engine winds up with each one -- on green you shoot off the line in a burst of flame (every other
rival does too). Every jump big enough turns your car right over in a somersault, landed on its
wheels with a little push. A tune plays under the race and gets quicker on the last lap, when the
stands roar and, on the oval, a barrier across a dusty short cut lifts -- it is shut until then.
And when it is nose to nose at the line, the race goes into slow motion and a camera beside the
line takes the photo, with a flash. Win rates with the noisy hand and random taps, 40 races a car (the dunes'
rivals a hair quicker, 1.003, the beach's a hair slower, 1.011): oval 38-65%, dunes 50-57%, snow 47-68%, beach
42-55%, sky 55-63%; 0 bangs, never stuck. The parent's exception, written into the rules: a short cut may stay shut
until the last lap.


## v193 — the Oval: a real loop-the-loop and a stunt ramp

The oval's back straight now has a real loop-the-loop. The road funnels down to one lane, goes
right round in a 36-metre circle -- every car drives it upside down at the top -- and comes out
one lane over, widening again as an S takes it back to its line. Both cameras go round with him:
behind the car, the loop is the road ahead and the world turns over; from the seat he looks round
the curve of the loop. And the far straight has a stunt ramp, yellow and black, that throws him
nearly two seconds through the air. Win rates on the oval with the noisy hand and random taps (its rivals
eased to 0.995 of their pace): car 50%, Cybertruck 47%, Corvette 55%, Monster 47% (40 races each), 0 bangs, never
stuck over 0.43 s, something every 7 s. The loop is solid, as any bridge, to a plane out of a race.


## v192 — Sky Glow Road: boost rings and gusts

Sky Glow Road gets two things of its own, up in the air. Big glowing hoops stand over the road,
spinning and swaying slowly from lane to lane; steer through one and the car surges, like a boost
pad. And twice a lap the wind blows across the sky road: white streaks fly across in front of him
first, then the gust pushes every car sideways for a few seconds -- steering into it holds his
line, and anyone it pushes all the way slides along the barrier, never off the road and never a
bang. Win rates on the sky road with the noisy hand and random taps: car 47%, Cybertruck 53%, Corvette
47%, Monster 53% (40 races each), 0 bangs, never stuck over 0.43 s, something every 6-7 s.


## v191 — Beach Splash: waves and a water-cannon ship

Beach Splash gets two things of its own. Along the beach, waves come up the sand and wash over the
road as he arrives, each reaching its own way across and never the inland lane: in the water every
car is slowed, as on a splash, and throws spray, and the dry line is his to steer for. Out in the
lagoon a wooden sailing ship lies at anchor, no one aboard, and while he crosses the water it lobs
balls of water through the air; an orange ring blinks on the road where each will land, nearly two
seconds before it does. Under one when it lands, a car spins out for a moment, never a bang; most
are aimed at the rival nearest ahead of him, one in four at him. Win rates on the beach with the
noisy hand and random taps: car 55%, Cybertruck 63%, Corvette 53%, Monster 50% (40 races each), 0 bangs,
never stuck over 0.43 s, something every 5-6 s.


## v190 — Snowy Peaks: giant snowballs, an avalanche and a ski jump

Snowy Peaks gets three things of its own. On the long climb, giant snowballs roll off the mountain
every lap, growing as they come, and burst into powder over the far edge; one in his lane spins
him (never a bang), and the gaps between them are his to steer for, with a warning sign before.
On his last lap only, an avalanche roars down the mountain ahead of him and heaps a soft drift
right across the road: every car ploughs through it, slowed and throwing snow, never stopped. And
the first jump is now a ski jump: blue-and-white boards up a face that kicks him up, flags at the
lip, nearly two seconds in the air. (A deliberate change: at the top speed step a ski jump may carry
a car up to 130 m, where a dune is still held under 80.) Win rates on the snow with the noisy hand and random taps:
car 53%, Cybertruck 42%, Corvette 57%, Monster 45% (40 races each), 0 bangs, never stuck over 0.43 s, something every 7 s.
On every track, a power-up box the chase camera passes through is no longer drawn, so it never fills
the screen with a yellow slab.


## v189 — Desert Dunes: boulders and a freight train

The first of the track events, one track per release. On Desert Dunes, once a lap, three big
rocks roll down the dune and across the road as he comes -- a warning sign before them, a
rumble, a spin-out (about a second, never a bang) if he stays in a rock's lane, nothing if he
steers into a gap; the rivals don't steer round them -- that is his edge. And the road now
jumps a railway cutting on an open bridge of beams: a freight train with a puffing chimney
leaves its shed each lap, runs slowly across the desert in front of him, the barrier arms
come down and the lamps flash, and it passes under him while he is in the air off the jump
-- the chase camera rises and looks down so he sees the wagons go by beneath him. It never
stops him and can never touch him. Measured in the noisy-hand race in every car: the train
under him every lap, the boulders every lap, something happening every 6 seconds; win rates
over 80 races each: car 51%, Cybertruck 55%, Corvette 61%, monster truck 41%.

## v188 — a finger in a race is never eaten

Found while building v187. In a race, from the driving seat, the car's map screen is hidden, but
its tap still listened: a finger put down where the screen would have been -- the middle of a
landscape iPad, and just above the steering wheel in portrait -- toggled the hidden map and
steered nothing. Since v164. Now only a screen he can see takes a tap. race_checks k puts a
real finger down on a 6 x 6 grid over the whole picture, in both seats, portrait and
landscape, and every one steers (it found four places that did not).

## v187 — power-ups: something happens every few seconds

He said racing was "just circling the track". Now every track has six rows of glowing gift
boxes across the road; he steers through one to take it (aimed, never timed: the gap between
two boxes gets nothing), and one big pulsing button, bottom-left, shows a picture of what he
got -- a rocket boost, a bubble shield, a bouncing ball that finds the car ahead and spins it
out, an oil slick dropped behind, or GIANT, which makes his car huge for six seconds so the
cars bounce off it. The rivals take boxes and use theirs too, sometimes on him. A spin-out is
one second and one whole turn of the car, never a bang, and the speed comes back by itself;
cars further back get the better things, so a race stays close. The button is the parent's
exception to "one new button". Measured with the noisy hand and random taps on the button,
20 races per car per track: 0 bangs, never stuck (the longest stall 0.43 s), something happens
to him every 7-8.6 s, and he wins 45% (oval), 55% (Desert Dunes), 48% (Snowy Peaks, rivals'
strength 0.986, 160 races), 56% (Beach Splash) and 45% (Sky Glow Road, 0.9995, 160 races). New
check module `race_item_checks`. Found on the way, queued: in a race from the driving seat a
finger landing on the hidden map screen steers nothing (v188), and Sky Glow Road favoured the
Corvette before any of this.

## v186 — the firework's bang and its sparks are one number

A law-reviewer note from v184. When he wins, each firework over the podium whistles up and
opens `TUNE.race.podium.fw.pop` (0.95 s) later; its bang, in audio.js, was written in as its
own 0.95 s. They agreed by luck: retune one and he would hear the bang before or after the sky
lit. Now the race hands the sound its pop (`fireworkSound(when, pop)`), so there is one number.
Nothing he sees or hears changes at today's value; the world's own shows (the airport arrival,
the splashdown barrage, the rocket's) keep the 0.95 they always had.

New check, race_track_checks v: he wins on the oval and every burst's bang, as the sound
schedules it, is set against the frame its sparks are born -- at TUNE's pop and at a pop
retuned 0.45 s later. On v185 the retuned run is 0.47 s out (the bang stays at 0.95 s, the
sky opens at 1.42); here both agree to a frame (14 bursts each).

## v185 — Snowy Peaks: the snow eases into the grass

A render-critic note from v183: where the snow round Snowy Peaks (150-300 m from the track's
line, v183) fades into the grass, it fades in a sawtooth of triangles seen from above, and in
a blotchy band from the low ground south. Nothing he does changed; the track, its races and
how every car drives are untouched.

- **The cause:** the ground is coloured one colour a face, taken at the face's first corner,
  so across the fade the white stepped down a triangle at a time; and the snow's tile came in
  only past half snow, so the grass's tile -- its green specks -- lay on faces mostly white.
- **The fix:** in the fade, each corner takes its own colour (scene.js `terSnowBand`, as the
  dad-mode valley already does), so the white eases across every face; and the snow's tile
  starts at the first trace of the venue's snow (`TUNE.snowGroundTile`, 0.1). Colour and tile
  only, and only in the venue's fade: the ground's shape, the height snow line elsewhere and
  the valley are not touched.

Check s (race_track_checks) now reads the terrain's own colours over the fade: a corner shared
by several faces must have one colour (the jitter each face multiplies by taken out), and no
face more than a third snow may wear the grass's tile. On v184, over 11,483 faces of the fade,
a corner's colour stepped by up to 16% from one face to the next and 726 such faces wore the
grass's tile -- it fails; here 0.00% and none.

## v184 — the podium's fireworks look like fireworks

A render-critic note from v181: when he wins, the fireworks over the podium were the world's
arrival show (landmarks.js), lit, faceted spheres -- grey-yellow and teal lumps in the sky, and
in portrait they went up right behind the camera button and the speed buttons. Nothing he does
changed; the races, the tracks and how every car drives are untouched.

- **The race's own fireworks** (race.js `rcSparks`, `TUNE.race.podium.fw`): each burst flings
  60 small soft points out in a ball (about 15 m across) that slows, droops and fades, each in its burst's own
  bright colour from the arrival show's palette, on the shared glow texture. They are laid
  over the sky, not added to it: added light, the way the game draws its other glows, washes
  out to white over a day sky, and the first try did exactly that.
- **Where each one bursts is chosen as it goes off**, in the podium shot the camera settles
  to: a point in its open sky, either side of the middle, whose whole ball and its droop land
  on no button, nothing drawn over the game (the race's HUD, the route strip above it, any
  arrow or numeral), not the trophy, the podium or his car. If no such place is found in 40
  tries, there is no burst and no sound (in the checks every burst found one). The whole ball stays above the podium's top, so the race-again buttons, which come
  up three seconds in, are under all of it. The first is chosen 1.2 s in, once the camera has
  swung round on to the podium; its whistle goes up then, and it opens with the bang.
- **They draw nothing from the game's random stream** (the arrival show's did, 28 draws a
  burst); only the race's own. And they are put away with the race.

New check u (race_track_checks): he wins, and for nine seconds of the podium, every quarter
second, the frame is drawn with the fireworks and without -- portrait and landscape on two
tracks each, and once from the driving-seat view -- then he races again from the podium, and
leaves: nothing is left either way. On v183 it fails: 196 of the world's lit spheres born over
the podium, their body dull (brightness 129, colour 0.3) and, in portrait, 81,000 of their
pixels on a button. Here: none of the world's, brightness about 248, colour about 0.6, and not
one pixel on a button, the HUD, the trophy or his car.

## v183 — Snowy Peaks: the ground round it is snow

A render-critic note from v180: tan and olive patches on the snow beside the Snowy Peaks banks
(far left of the track in the snow chase view) and behind the podium. Nothing he does changed;
the track, its races and how every car drives are untouched.

- **The cause:** the mountains' snow is laid over the grass's colour by height, fully only
  above `TUNE.snowFull` (66 m) and part-way from `snowFrom` (46 m). The track sits on ground
  58-97 m high, but the start straight, the podium and the land off the left bank dip under
  that: around the venue, a third of the ground was grass with snow laid part-way over it
  (tan and olive), and it took the scrub tile.
- **The fix:** each snow venue lays a grid at load (race.js `rcSnowGround`, from
  `snowGround` on its track in `TUNE.race.tracks`): the ground within 150 m of the track's
  line is snow, easing to none by 300 m (scene.js `terSnowAt`, read by the terrain's colour
  and art.js's tile choice, which gives it the snow's grey mottle). Colour and tile only:
  the ground's shape is not touched. The motorway's nearest point is 369 m away, in a bore,
  and none of its samples are under the snow.

Check s (race_track_checks) now also looks down on the LOW ground round a snow venue, under
the snow line, at eight points off the lap: any pixel warmer than the snow's own grey-blue is a
patch. On v182 65% of those pixels were tan or olive -- it fails; here 0% (the snow's own
ground, above the line, 0% on both), and none of the 98 motorway samples near the venue is
under the venue's snow.

## v182 — the Corvette's mirror shows the sky he is under

Found in v178: the Corvette's rear-view mirror painted a daytime sky in every sky mood, so at
dusk and at night, from the driving seat, the glass was a pale strip across the top of a dark
screen. Nothing he does changed, and how the car drives is untouched.

- **The glass paints the sky behind him from the sky itself** (corvette.js `cvMirrorLit`): the
  dome's own top and horizon colours, and the ground and road in the glass shaded by how strong
  the sky light is against its daytime value -- rain, snow and night all bring it down, never
  below `TUNE.corvette.mirror.darkest` (0.25). The flames are fire and are not dimmed: at
  night they still show in the glass when he burns.
- It repaints when the sky changes, not only when the burn does; at rest it is still one
  small canvas repainted rarely.

New check (corvette_checks l): from the seat on the motorway, the booster out (asserted at the
moment the glass is measured), at day, in rain, at dusk (night blend 0.5, held and asserted) and
at night, the glass is no brighter on average than 1.15 times the world around it (plus a hair),
and at night its flames still show when he burns. Glass against world on v181: day 99 / 138,
rain 98 / 95, dusk 99 / 85, night 100 / 23 -- it fails. Here: day 96 / 138, rain 70 / 95, dusk
57 / 85, night 21 / 23, flames on 27% of the glass at night.
Check k (the mirror never louder than the world, booster burning) and the chase-view pin are
unchanged and pass.

Also: the race render script gained the spray's worst cases (`bunch`, `closeSeat`, `puffAt`,
`puffAtSeat`, and `NIGHTF=` for dusk), used to render the gaps a neutral render-critic listed
after v181 -- snow before and after, night snow, the closest puffs from the seat, dusk and night
on the dunes and the beach, and every rival bunched across the track. It passed every one;
see QUEUE.md for what it would still like to see.

## v181 — the race spray reads as dust and water, not rocks

The render-critic's note from v175: what a car's wheels throw up in a race -- off sand, dirt,
snow and the splash -- was drawn with the world's shared puffs, which are lit, faceted spheres.
Behind his car in the chase view they read as boulders rolling after him, and over the splash
as pale blue lumps, never as water. Nothing he does changed; how the cars drive, the tracks and
the race pins are untouched.

- **The race throws its own puffs now** (race.js `rcPuff`): soft round billows, one cloud of points
  on one small texture, drawn in one call. They are unlit, in the surface's own spray colour,
  and dimmed at night with the sky.
- **Each surface's spray is a palette colour that reads on it.** Unlit, the old colours vanished
  into their own ground, so sand now throws a pale haze (white at 0.6), dirt throws sand, snow
  throws steel at 0.45, a pale blue-white over the snow (full steel read as dirt, white
  vanished into it), and the splash throws white at nearly full strength (`sprayA`).
  Ice and the dune landings keep theirs. (Olive dust on sand, the first try, read to the
  render-critic as a stain on the ground rather than dust in the air.)
- **Nothing he throws up stands in front of what he looks at.** A puff is drawn exactly as wide
  as the old sphere was (`sizeK` 2: drawn wider, the monster truck's high camera saw one in the
  splash check's sightline), fades out between 2 and 7 m from the camera, and is never drawn
  taller than 7% of the screen (`TUNE.race.spray`: `fadeNear`, `maxPx`). On v180 the tallest puff
  behind him on sand was 75% of the screen high. A puff holds its strength and fades at the end
  of its life (a linear fade left most of it half there, tinted by the ground).
- The world's puffs (boats, the desert, the crane, the rover) are not touched.

New check (race_track_checks t), on every track with a surface that throws spray, which fails
on v180 on all three of them and passes here. It drives the longest section of each such surface
at racing speed, in the chase view and from his seat, checks he is on that surface when the
frame is drawn, and draws the frame with the spray and without it:
- none of the world's lit spheres is born at a racer (66-85 a track on v180; the world's own
  events, such as the harbour's 4.7 km away, keep theirs);
- the spray shows on every surface in the chase view (at least 0.05% of the screen) but covers
  under 3% of the screen and under a fifth of his car, in both views;
- nothing of it is left once the race is reset;
- (the tallest puff is reported: on v180 64-75% of the screen on sand, now the shader's 7% cap);
- over the splash its body is white. That is the quarter of its pixels it changes most, and its
  brightness and colour are measured there (v180: 156 bright, colour 0.59).

Check q (the splash spray never between the camera and his car, or his seat and the road ahead)
now reads the race's own puffs, counting a puff as hiding only where the camera fade leaves it.

## v180 — Snowy Peaks looks like snow

The three things the render-critic saw on Snowy Peaks in v174, all about how it looks; nothing
he does changed, and the track is where it was (the race pins and the win rates are untouched).

- **Green blotches on the snow.** Off the track the snow carried the grass-and-scrub detail tile,
  and a tile is multiplied onto its colour: on white, its green showed as blotches of grass all
  over the mountains. Snow now takes the same soft grey mottle as the valley's snow (from where
  the snow is half laid on, `TUNE.snowFrom`/`snowFull`, the numbers the colour already used).
  This is every mountain's snow in the world, not only round the track: the same tile was on
  all of it.
- **The tunnel's mountain was a grey dome from its shaded side**, which is the side the motorway
  sees. Each of its faces is now lit as if it leaned back toward the sky (`TUNE.race.tunnel.snowUp`):
  still faceted, but a slope turned from the sun reads as snow in the shade. Its rock faces and the
  cliff over each portal keep their own light, so the dark mouth still stands out.
- **Dark-green wedges where the lake's ice road meets the shore.** The snowbank stepped down from
  1.6 m to the lake's 0.5 m in one sample, and the step left a hole through the bank; down it were
  the bank's undersides, lit by the ground's green fill. The bank now slopes down to the lake's
  over 12 m inside the lake's section (`TUNE.race.banks.lakeRamp`), its solid taking the lower end
  of each piece, so nothing solid stands where nothing is drawn. The same kind of hole, smaller,
  where the bank comes in from the start straight's kerbs, is closed with a face.

New check (race_track_checks s), which fails on v179 on all three and passes here, drawing the
game as he sees it:
- the snow round the track is green on 0.06% of its pixels (22% before), at nine points;
- the mountain from the side turned from the sun is 213 at the median against the snow's 252 (138
  before);
- the snowbanks have no open edge across the track (24 before) and their crest never steps
  (largest 0.07 m from one sample to the next, 1.1 m before).

## v179 — the race venues drawn only where they can be seen

Nothing he does changed; a frame got cheaper. Found in v177: every race venue (five tracks of
four-odd kilometres) was drawn from everywhere. Each ribbon of a track -- its deck, kerbs,
barriers, banks, girder -- was ONE mesh as long as the track, and a mesh that long is never
outside the camera's view, so all five venues went to the GPU in every frame, from the
runway, from the cities, from beside another track -- under a fog that had hidden them whole
1.56 km out.

Now each long ribbon is cut into 600 m squares (the same triangles, the same materials: 590,460
triangles before and after, 26 meshes into 156), so the parts behind him or off to the side
drop out of the frame, and any piece of a venue whose NEAREST corner is deeper than the fog's
far edge (plus 150 m) is taken off the camera's layer before the frame is drawn. Depth, not
distance: three.js fogs by depth along the line of sight, so at the edge of a wide screen a
piece 1.7 km off is only 1.2 km deep and half seen -- measured flat, the first cut culled it
(the law-reviewer). Not hidden either: `visible` is what the solids registry asks, so a start
gantry far from the camera is still a wall to whatever is put beside it. The glows that ignore
the fog (the sky road's lamps, the gantry's) are never culled, so the sky road still glows at
night from as far as it ever did. All three numbers are `TUNE.race.cull`.

**What it costs now** (draw calls / triangles per frame, shadow pass included, the harness's
1024x768 chase view; synced frame under SwiftShader, not an iPad -- three runs each, alternated):

| scene | v173 | v178 | v179 |
|---|---|---|---|
| on the runway | 569 / 363k | 606 / 513k | 574 / 361k |
| California | 559 / 943k | 559 / 943k | 560 / 873k |
| beside the oval | 761 / 711k | 891 / 1,090k | 814 / 770k |
| racing on the oval | 603 / 665k | 778 / 1,043k | 751 / 837k |
| racing on Desert Dunes | 608 / 813k | 661 / 1,039k | 653 / 749k |
| racing on Snowy Peaks | -- | 375 / 1,032k | 388 / 832k |
| racing on Beach Splash | -- | 363 / 575k | 380 / 575k |
| racing on Sky Glow Road | -- | 318 / 690k | 331 / 614k |
| synced runway frame | 190-195 ms | 243-245 ms | 194-214 ms |
| synced frame beside the oval | 341-343 ms | 481-483 ms | 364-396 ms |

From the runway the venues added 152k triangles; now under 500. On a track he races, the cut
costs up to 17 more draw calls where the whole venue is in view anyway (Beach Splash) and saves
up to 290k triangles where it is not.

**One thing he could see changes, and it is stated, not hidden.** Past the fog's far edge
nothing is shaded any more -- a venue piece there was drawn in the fog's own flat colour. Where
it stood above the horizon (the sky road's ribbon, Snowy Peaks' mountain) that flat colour
showed against the bluer sky as a pale ghost on the skyline, and that ghost is now gone; as he
drives toward a venue, it appears at the same depth the terrain's own edge does (1.6 km), as
the terrain and every streamed thing always have. The render-critic found it (sky, racing at
1.5 km along the lap); the approach renders show it.

**The check** (`frame_budget_checks`, new, in the harness and asked for by any change to
`race.js`): the frame counted, shadow pass and all, on the runway, in both cities, beside each
venue and racing on each -- 13 scenes, in landscape from the chase view and again in portrait
from his seat. From the runway the venues add at most 10 calls and 2,000 triangles (v178: 39
and 152k; from California's middle a piece at the screen's edge is in sight by depth, so the
cities are held by their budgets instead); every landscape scene inside its budget of calls and triangles (v179's measure plus
12%); nothing of a venue the fog leaves any of in sight is ever culled -- every culled piece's
nearest corner, in the camera's own space, is past the fog's far edge, as the fog counts it, in
all 26 frames; the cut keeps every triangle; and a gantry culled from a camera on the runway is
still solid. On v178 all five fail.

`race_renders.js` takes `SKY=3` to render at night.

## v178 — the Corvette's mirror is a mirror, not a lamp

From the render-critic's note (v166): in the Corvette's driving seat, with the booster
burning, the little rear-view mirror at the top of the windscreen was the loudest thing on
the screen -- its four flames were painted at full strength on a pale sky, so the brightest,
most vivid patch he could see was behind him, not the road he is driving into.

Now the mirror gives back less than it shows, as a real one does: the glass is 68% of its
picture (`TUNE.corvette.mirror.glass`), and its flames are painted half of the way
(`mirror.fade`) to a deep ember red (`mirror.ember`). Faded toward the grey road instead, as
first tried, their yellow cores went olive-brown and stopped reading as fire (the
render-critic, round 2). They are still four flames, orange-red round amber, that grow and
flicker with the burn, and they still go out when the booster does. Nothing else changed: the chase view's flames,
the booster, the speeds and how the car drives are all as they were.

**The check** (corvette_checks k), drawn as he sees it with the booster burning, on the
motorway, along a New York street and in a race: the mirror's glass against the world drawn
alone. On v177 its top 5% was brighter than the world's (211-222 against 205-210) and twice as
vivid (222-226 against 112-135); now 140-148 and 99-100, with orange still on 24-32% of the
glass and none once the booster is out. Each scene asserts he is really there (on the street,
in the race). A second check pins that the mirror never reaches the chase view: it hangs on
the cabin, which the chase view hides, and the same burning frame drawn with the mirror shown
and hidden is the same picture to the pixel. The seat check that counts the
mirror's flames now tells orange by its hue, not its brightness.

## v177 — the harness back under 45 minutes

Nothing he plays changed: this release is the test harness only (no `cockpit/` file, no new
cache name, nothing to deploy). The full harness had grown to 1 h 48 m for v176 (77 min at
v162, 94 at v173). The parent asked for it back under 45 minutes without dropping coverage.

**Where the time went.** The harness now times itself: every module, every inline check, and
the pages a module leaves open (`evidence/harness-times.json`, and a `TIME` summary at the end).
v176's five slowest: race_track_checks 9.8 min, corner_cam_checks 7.1, lights_police_checks
6.2, city_checks 5.0, noisy_drive 5.0. What grew:
- **The race checks, not the win-rate sweeps.** The 160-race sweeps were never in the harness.
  What grew was race_track_checks driving whole laps and races in every car on every track:
  five tracks by four cars, 9.8 minutes.
- **One police check, 5.5 minutes.** It drew 960 SwiftShader frames to judge a draw-call
  count, which a single frame gives exactly.
- **The cost of a drawn frame.** The world got heavier as the venues arrived: the FPS smoke
  test went from 4 fps to 3, and the chase frame from 210 to 300 ms. That is a game question,
  queued in QUEUE.md.
- **Time no clock counted.** Closing a page runs the SwiftShader work its frames queued: 240 s
  of boat_checks' 283, about nine minutes a run.

**What changed.**
- **The race checks are a sample.** In race_track_checks, three checks drive whole laps or
  races: the lap alone (b), the noisy race (f) and the barrier lap (k). In the harness each now
  runs one car per track, turning through the four cars so every car is on some track for each.
- **The full matrix is `scripts/race_sweep.js`.** It runs every car on every track (10 min).
  The gate fails any change to the race or to what drives a car in it (`race.js`,
  `track.js`, `car.js`, the bodies, `vehicles.js`, `speed.js`, `solids.js`, `TUNE.race`, `.car`,
  `.solid` and `.models`, or the race scripts)
  until the sweep has passed on exactly that content (`evidence/race-sweep.json`).
- **The police check draws 200 frames, not 960.** It judges the same draw calls. Its INFO
  milliseconds are now a median of three runs of ten frames over two settles, so they no longer
  line up with older logs. They were never judged.
- **The harness runs as four shards.** Each has its own server and browser, and takes the
  next unclaimed module, dearest first. Every check still runs on every full run.
- **The timing checks run alone after the shards.** Those are the five checks that judge
  milliseconds:
  - the harbour, the busiest harbour and the drawbridge (absolute bounds);
  - the valley chunk (a ratio);
  - the meteor shower's frame time (a ratio; lifted from inline into `events_perf_checks`).
  Each gets a browser of its own, which is killed afterwards, so nothing else is on the
  machine while they measure.
- **A run is green only if it was whole.** Every module ran exactly once across the shards,
  the solo phase ran exactly its five timing parts, and every process reached its own count.
  Before this, a shard that threw could leave its module run nowhere and still read all-pass.
  The gate drives that verdict through eight made-up ways a run goes wrong.
- **Sea's seaplane, submarine and fireboat checks come first on their page now.** They start
  from the same fresh page however the harness runs. The frame-time sample follows them, on their page, in a
  serial run (a page booted after the sample waited past two minutes behind its queued frames),
  and runs alone on a fresh page in the solo phase, the run that counts.
- **`HARNESS_SHARDS=1`** is the old serial run.
- **A page action waits two minutes, not 30 s.** A screenshot under load outlasted 30 s.

**Moved out of the full harness, and where it runs now.** Only the race matrix moved: checks
b, f and k of race_track_checks in the three cars per track the sample skips. They run in
`scripts/race_sweep.js`, which the gate demands on every race or track change. Everything
else still runs in every full run.

**The proof.** Two full runs, back to back, alone on the machine, on the final code: 1162/1162 in
38.7 min, and 1162/1162 in 42.7 min. The race sweep passed 59/59 on the same content (10 min).
The margin is thin: the rendering-heavy modules slow two to three times under four shards (the
launch site took 13.9 min in the first run and 19.1 in the second). The next minutes to win are in
the frame cost queued in QUEUE.md, not in the harness. Law-reviewer: BLOCK in round 1 (a shard
that threw could leave its module run nowhere and still read all-pass -- fixed and self-tested),
PASS in round 2.

## v176 — Sky Glow Road

The fifth race track. Its card in the track picker shows a blue road with yellow lights down
both edges climbing off the grass on white pylons into a sky with clouds and the sun, a hump
in it, and the chequered line. It stands on open ground east of the motorway, between the
two cities, about a kilometre off the road, so he sees the ribbon up in the sky driving past.
A lap is 4.4 km and takes about two minutes (113-116 s alone, in every car); a race is three
laps.

**What is on it.** From the line, raced EAST, on the ground:
- the asphalt start straight, with the grid, the gantry, the grandstands and the podium;
- then the glowing road: a long ramp **climbing off the ground**, and round to the left
  climbing on into the sky, 55 m over the line;
- an S in the air, the north straight, round to the west;
- **the sky jump** (a hump in the ribbon), a chicane;
- round to the south and **the long run down** to the ground, round on to the asphalt, home.

**The sky road.** A section's `sky` is the road's height (metres over the line) at its end;
it is straight between them, eased over 60 m, and it leaves the ground over its first 10 m
of height, so there is no step where it lifts off. It is never under the ground. Wherever it
stands more than 3 m over the ground it is up in the air: a steel girder under the deck, a
pylon down to the ground every 40 m, and the barriers riding up with it. The deck is
deep blue with a white line down each edge and red-and-white kerbs on the bends; a yellow
glow stands on top of each barrier every 8 m, all one draw call on the game's shared glow
texture (additive, no post-processing), never over the road and never on a pad (the pads
are plain cyan, as on every track). It is as quick as the asphalt, the same for every car,
with a soft hum. No flags on poles up there, and no sand skirts under its jump.

**Solid.** The girder (across the deck), the pylons and the barriers are solid in the world:
a plane or a helicopter flown into the ribbon crashes and comes back free, as into any bridge.

**Who wins.** At full strength the noisy hand won 45% (the Cybertruck 14/40), so the
opponents here run at `aiMul` 0.992. 20 races per car on each of two seeds:

| | noisy hand | wall-hugger |
|---|---|---|
| Sky Glow Road | 87/160 (54%) | 4/160 (3%) |

Per car, noisy: SUV 20/40, Cybertruck 23/40, Corvette 26/40, monster truck 18/40. 0 bangs,
0 stuck. The worst gap is 3.64 s.

**Unchanged.** The oval, Desert Dunes, Snowy Peaks and Beach Splash: their geometry and 64
pinned races (16 per track, every car) are identical before and after. Nothing changes how
anything drives outside a race. (The game's random stream at the moment the venues are built
is not a pin: it moves with load timing, on main as much as here.)

**Checks.** `race_track_checks`, new:
- (r) the sky road is up as high as its numbers say (59 m over the line at its highest, the
  ground under it adding to the 55) and never under the ground; 91 pylons, each solid from the
  ground to the girder, never more than 40 m apart; the girder solid across the deck at 183
  places and the barriers beside it; no flag pole under it; a plane and a helicopter flown at it at three places
  (the climb, the north straight, the run down) all crash; 942 glows, none over the deck; a lap
  hands-off with the field, every car on the deck all the way. It first caught a real hole:
  on a bend the girder's straight pieces left a wedge open on the outside, which a plane could
  have flown through; they are now long enough to close it;
- (a) the dryness at the barriers leaves out the ribbon where it is up in the air: it flies
  over two ponds on its pylons.

## v175 — Beach Splash

The fourth race track. Its card in the track picker shows the sea with a wave, a sandy beach
and a sand road running into the water with a white splash where it goes in. It stands on
the New York coast west of the airport (the runway is 800 m to the east), so he sees its
grandstands flying out of New York. A lap is 4.1 km and takes about two minutes (120-123 s
alone, in every car); a race is three laps.

**What is on it.** From the line, raced WEST along the beach with the sea on his left:
- the asphalt start straight;
- the sand beach, with a dune jump on it and an S inland and back;
- round the west end on sand;
- back EAST across the lagoon behind the beach: **splash** into the water, a **sandbar with a
  jump** off it, and **splash** into the water again;
- up over the hill on asphalt, a hairpin dip into the infield, round the east end, home.

**The splash.** The lagoon is the coast's own water (the ground there is under the sea, by
the game's one definition of water); nothing in the world was reshaped. Over each splash the
road comes down to the water: 12 cm over the sea wherever the ground under it is lower, on
the ground wherever that is higher, and never under either. It eases back up to the road
over 40 m either side. It is drawn as shallow water: turquoise, the sea's colour over a
light base, with a white line of foam down each edge, the lagoon's water on both sides,
white spray off every car's wheels and a splashing sound. It is 0.82 of the road's speed,
the same for every car. There is no boost pad on a splash (cyan on water does not read).

**Who wins.** At full strength the noisy hand won 88% (a lap that is mostly long straights
gives his hand little to lose), so the opponents here run at `aiMul` 1.018. 20 races per
car on each of two seeds:

| | noisy hand | wall-hugger |
|---|---|---|
| Beach Splash | 82/160 (51%) | 18/160 (11%) |

Per car, noisy: SUV 20/40, Cybertruck 25/40, Corvette 18/40, monster truck 19/40. 0 bangs,
0 stuck. The worst gap is 2.75 s.

**Unchanged.** The oval, Desert Dunes and Snowy Peaks: their geometry, the game's random
stream and 48 pinned races (16 per track, every car) are identical before and after.
(`rcLayTrack`'s jump easing now runs before the splash pass and the dunes after it; on a
track with no splash that is the same order as before.)

**Checks.** `race_track_checks`, new:
- (q) each splash is over real water for most of its length (80% and 82%), its deck at the
  water wherever the ground is lower, never under the ground or the water anywhere on the
  lap; the spray (his and three cars round him) never stands between the chase camera and
  his car, or between his seat and the road 30 m ahead, in any car;
- (a) the dryness at the barriers leaves out the lagoon's shore (within 60 m of a splash):
  that water is there on purpose.

Harness change: `heli_land_checks`' release flight (up off a roof, then away at cruise) now
points at open air -- the first of four ways whose 700 m at his height is clear. It used to
fly blind toward +x; the new venue's grandstand roofs moved which roof it starts from, and
it flew into the side of a New York tower at cruise. That is the one bang that stays in the
game, but the check counted it against the landings.

## v174 — Snowy Peaks

The third race track, the one he asked for after the dunes. Its card in the track picker
shows two snowy mountains with a tunnel in the big one and a track coming out of it. It
stands up on the mountain range east of the motorway, 650 m from where the motorway crosses
the range; the grandstands face the motorway, so he can see it from the road in normal play.
A lap is 4.3 km and takes about two minutes (122-125 s alone, in every car); a race is three
laps.

**What it is made of.** The start straight is cleared asphalt. The rest is packed snow, and
the icy hairpin and the frozen lake are ice:
- snow is a little slower (0.9) and ice slower still (0.86), the same for every car;
- both are **a bit slippery**: on a bend every car swings wide (up to 2.5 m on snow and 3.5 m
  on ice) and slides back to its line after the bend. With his finger down and no steer, he
  never reaches a bank, and he is back on his line before the next bend. It is the same for
  him and the other cars;
- the snow road is white with grey wheel tracks and the ice road is grey, and both have a
  blue line down each edge (white on white, the hairpin could not be read from his seat);
- white puffs from the wheels, a crunch under him on snow and a hiss on ice.

**What is on it.** From the line:
- an S;
- a snow jump (the same jump in every car, about a second in the air);
- a long climb;
- the frozen lake: a blue lake of ice with white streaks of snow blown across it and the grey
  ice road over it. Its bed is shaped level into the mountain (`terrain.js` `rcLakeBed`), so
  the ice lies flat in the ground and not on a bank. It is ice, not water: the ground under
  it is dry. The banks are low over the lake, so he sees the ice from his seat;
- round the east end;
- **the tunnel through the mountain**: 200 m under a snowy mountain heaped over the track,
  16 m high inside (the monster truck's seat is 11.5 m up), with an arched lining lit by lamps
  down both walls and a portal at each end. It is lit inside so he can see the cars in it. The
  chase camera comes down under the roof from 60 m before the portal until it is out of the
  tunnel. No boost pad is placed where the camera is lowered, because the monster truck's high
  camera is what lets him see pads (v172);
- the icy hairpin, down into the infield and out;
- the long north straight with two boost pads;
- an S, and home.

The walls are **snowbanks**: a heap of snow at each edge with red-and-white marker poles on
it, with its crest on the barrier's line and as tall as the barrier's solid. They are the same
barriers as on the other tracks (a thump on a fresh hit, a quiet glide when he holds into
one). Where the road stands above the ground, snow runs down from the bank to the ground.

**Solid.** The mountain and its tunnel lining are solid in the world. The mountain's solids
are built from the surface as drawn, in strips 5 m across: never above it (no invisible
wall), and at most 8.3 m under it on its steepest slope. Snowy Peaks adds 1,324 solids:
barriers as on every track, and the mountain. On a headless timing, `solidQuery` costs 23%
more than on main (309 to 381 µs a call; the registry is one flat list). This is queued in
`QUEUE.md` to measure on the iPad.

**Who wins.** At full strength the noisy hand won only 25%. The slippery bends cost his
wobbling line more than theirs, so the opponents here run at `aiMul` 0.988. 20 races per car
on each of two seeds:

| | noisy hand | wall-hugger |
|---|---|---|
| Snowy Peaks | 73/160 (46%) | 36/160 (22%) |

Per car, noisy: SUV 21/40, Cybertruck 20/40, Corvette 18/40, monster truck 14/40. 0 bangs,
0 stuck. The worst gap is 3.15 s.

**Unchanged.** The oval and Desert Dunes are untouched. Their geometry and 32 pinned races
(16 per track, every car) are identical before and after.

**Checks.** `race_track_checks`, new:
- (n) snow and ice swing every car wide by the same amount and back to its line, never into a
  bank, while nothing on the other tracks swings at all;
- (o) the tunnel is roofed all through, the mountain is solid beside it and the road in front
  of each portal is open; the mountain's solid is never above what is drawn and never more
  than 9 m under it; no pad lies where the camera is lowered; the camera stays inside the
  tunnel in every car, chase and seat;
- (p) the frozen lake's crossing sits on the middle of its bed, its deck is dead level and
  the bed is level and dry;
- the seat and gauge pitch off a jump is now checked on any track with a jump.

Harness changes:
- The solidity matrix now flies the helicopter's run 4 m plus its landing tolerance over the
  ground. Before, a slope rising under it set it down before it reached the solid (a landing,
  not the cruise the cell measures); the mountain's rock is now reached by the helicopter.
- The police-chase draw-cost check renders only the last 20 frames of each settle. Under
  SwiftShader it took about 16 minutes and stopped one full run at the 20-minute stall line.

Law-reviewer: BLOCK in round 2 (the lowered tunnel camera hid a pad from the monster truck;
the solidity edit), PASS in round 3. Render-critic: BLOCK in round 1 (the icy hairpin was
white on white from the seat), PASS in rounds 2 and 3. Their standing notes are in
`QUEUE.md`. Full harness 1136/1136.

---

## v173 — longer tracks

From his playtest: he wants the tracks LONGER. A lap on either track now takes about two
minutes, not 45 seconds, and a race is still three laps (about five and a half minutes).
Both grew by new sections, not by stretching the old ones. The oval is really a new layout:
the old one sat between the motorway and its start line, with no room to grow.

**The oval**, 1.7 km to 4.6 km. The start line, the grandstands and the gantry are where they
were, but the race now runs the OTHER WAY, south from the line, so its left-hand turns take
it east onto open ground (the motorway is to the west). It keeps a banked turn and the big
sweeper, but every section is new. From the line:
- the banked turn;
- a long second straight with two pads;
- an S-bend;
- the big sweeper;
- a chicane;
- a hairpin that dips into the infield;
- the run home.

Laps take 119-122 s in every car.

**Desert Dunes**, 1.7 km to 4.5 km. It leaves the line as before, up the dirt hairpin over
the first dune to the canyon's rim, and west along it on sand. Then:
- the paved bulge into the infield, now bigger: its dusty shortcut is twice as long, 403 m
  against 192;
- half a kilometre more along the rim;
- a long dirt run down over two more dunes (three jumps in all, each the same jump);
- a new asphalt straight back east, with two pads;
- a sandy S;
- a dirt climb up to the line.

Laps take 126-128 s. Because more of the shortcut is now on dust, the dust is faster
(0.94), which keeps the shortcut about 0.4 s quicker than the inside line: never a cheat.

Both layouts were drawn on a 50 m map of the ground first, and are closed exactly by two
straights solved for them. Both are dry by over 2 m past their barriers, at least 511 m from
the motorway, out of the cities, and 1.2 km apart. The pads, the stands and the podium are
now placed in metres from the line, not as a fraction of the lap, so they stay where they
were (a longer lap would have spread them out). The checks now expect a lap of 90 to
150 s, on the oval too. Before, they said "under a minute"; the parent dropped that, and the
next three tracks will be built at this length.

**Who wins.** Over a two-minute lap the noisy finger pulled away on the dunes (85% wins), so
the dunes' opponents are now at full strength (`aiMul` 1.0, was 0.98). Win rates measure
very finely here: at the next step up he won 19%. 20 races per car on each of two seeds:

| | noisy hand | wall-hugger |
|---|---|---|
| Oval | 72/160 (45%) | 15/160 (9%) |
| Dunes | 78/160 (49%) | 3/160 (2%) |

The lowest noisy-hand car is the monster truck on the oval, 15/40; two more seeds put it at 34/80 (42%). 0 bangs, 0 stuck. The worst gap is 3.55 s.

Law-reviewer PASS (round 2), render-critic PASS (round 2). Full harness 1121/1121.

---

## v172 — the monster truck sees the pads coming

v171's render review found it. In a race the monster truck's chase camera sat 26 m behind
it and 11 m up, and the truck stands about 10 m tall. On a straight, its own cab hid the
road for 100 m ahead: about three seconds of road, which is all the time he has to see a
pad and steer for it. The pads had been hidden there since the race began (v164); moving
them in v171 changed nothing. The other cars stand about 3.4 m tall under a camera 6 m up,
and hide nothing.

The monster truck's race chase camera now sits 19 m up (still 26 m back) and looks a little
further ahead (24 m against 18 m), so the horizon stays about where it was. At racing speed
the camera trails about 33 m behind the truck, not 26. From where it really is, the cab
hides nothing 60 m ahead or more. Its numbers are in `TUNE.race.cam.monster`; they were
bare numbers in the camera code. Nothing else moves: the seat view, every other car, the
podium shots, and the race itself (the camera changes no result).

`race_track_checks` m: on the longest straight of the oval and of every track, in every car,
the road 60 and 80 m ahead (the middle and both pad lanes) is tested against his own body,
seen from the game's own chase camera after two seconds at speed, wherever that camera
has settled. The first version worked out where the camera ought to be instead, and passed
at 17 m up. Reading the real camera, 17 m failed (the road 60 m ahead hidden on both
tracks), and so did 28 m back and 15 m up.

Law-reviewer PASS (two rounds: the check now reads the real camera); render-critic PASS (two rounds; the frame v171 blocked on now shows the pad). Full harness 1119/1119.

---

## v171 — a held steer glides along the barrier

The parent's ask, after v170: on every track, a steer held into a barrier glides him along
it quietly. He gets a thump only on a fresh hit, and holding into the inside wall is never a
free win.

**The glide.** The first touch of a barrier is the shove it always was: a thump, a little
bounce and 3% of his speed. If he stays pressed against it after that, he glides along the
edge: no bounce, no sound, no repeated thumps. Leave it for half a second and come back,
and that is a fresh hit with one more thump (`TUNE.race.wall.fresh`). The same law holds
for every racer, his and theirs, on the road and on the shortcut. The shortcut's open edge,
while he holds the turn for it, is still its way in: no thump and no drag.

**Never quicker than the racing line.** The inside of a bend is shorter. Measured with no
drag, a finger held into the inside wall beat the racing line: the monster truck gained
0.36 s a lap on the oval and 1.1 s on the dunes. So a racer gliding along a barrier aims at
96% of its speed (`wall.glideSpeed`). A whole lap held into either wall is now slower than
the racing line in every car, on both tracks: by 1.5 s on the oval and 0.8 s on the dunes
for the monster truck, the closest. A plain speed loss per second would have done nothing,
because the cars accelerate back faster than any small drag takes away.

**The pads moved in, to 5 m off the middle on both tracks** (they were at 6-7 m). The
monster truck is wider, so the line it glides along a wall ran straight over the pads. Over
whole races the wall-hugging hand collected about six pads a race in it and none in the
other cars, and won 13 of 40 on the oval. A pad is aimed at, not collected by the wall. A
check now proves that no car riding either barrier has a pad in reach, on any track (the
nearest is 0.88 m clear). Moving them took a pad off the dusty shortcut's run-up, and that
pad had been most of its gain. So the dust is faster (0.82 to 0.91), and the shortcut is
again 0.36 s quicker than the inside line.

Checks:
- `race_track_checks` k runs on the oval and every track, in every car. A whole lap held
  full into the left barrier, then the right, gives exactly one thump, then a glide; no bang,
  never stuck, and never quicker than the racing line. A second off the wall and back is one
  more thump.
- Probes: with the drag removed the check fails, with held laps beating the line (42.87 s
  against 43.23 s). With every touch a fresh hit it fails too.
- `race_checks` f: ten seconds held hard into the barrier is now exactly one thump.
- `race_drive.js` has a wall-hugging hand (`RACE_HAND=hug`): full into the inside of every
  bend, the whole race, with the noisy hand's lifts and tremor.

Win rates, 20 races per car on each of two seeds, against the full field:

| | noisy hand | wall-hugger |
|---|---|---|
| Oval | 83/160 (52%) | 23/160 (14%) |
| Dunes | 90/160 (56%) | 59/160 (37%) |

The wall-hugger wins less in every car, on both tracks. The monster truck is the lowest
noisy-hand car on the oval at 14/40; two more seeds put it at 34/80 (42%). 0 bangs, 0 stuck.
The worst gap is 5.85 s, in one Corvette race on the dunes stuck in the pack (483 car-to-car
shoves, no barrier). Three races in 160 were lost by more than 3 s.

Reviews: the law-reviewer passed both rounds. The render-critic passed on round 3: the frames
where the monster truck's own body hides a pad ahead in the chase view look the same with the
pads where v170 had them, so that is an older problem, queued as v172. This release
deliberately changes how the oval races (its barriers and its pads), so v170's oval pins no
longer apply. Full harness 1117/1117.

---

## v170 — Desert Dunes

The second race track, and the first of the four he asked for. Its card in the track
picker is a sand dune under the sun with a dirt track over the crest. It stands on the
canyon's north rim, beside the river. The canyon's floor is the river itself, so the
track runs along its edge rather than down in it: putting it on the floor would have
meant reshaping ground he flies over. From the motorway bridge he sees it in normal play.

**What it is made of.** Each section of a track now says what it is made of
(`TUNE.race.surfaces`):
- asphalt on the start straight and the bulge;
- rust-red dirt with tyre ruts on the hairpins;
- sand along the river.

Each changes the speed every racer aims for and how quickly a steer takes, the same for
him and for them in every car, so the car he picked is still how it looks, not how fast
it goes. Each has its own colour, its own puffs from the wheels (small and short, never a
cloud over his own car) and its own sound under him.

**Two dune jumps.** A 4 m dune is heaped on each 80 m dirt run between the hairpins. A
car leaves the deck where the dune falls away faster than it can fall, and flies about a
second and 32 m at his usual step. It lands on the deck again in its lane, the same for
every car. The top step is a 66 m jump, not a flight, and the lowest rolls over the top.
In the air the chase camera keeps to the ground, so he sees his car fly. From the seat, the view,
the cabin and the centre attitude gauge pitch with the car: nose up off the crest, a dive with the
track filling the windscreen, then a settle back to level. They show it 2.5 times larger than the
car's real pitch, up to 23 degrees (`seatGain`/`seatMax`), because 6 degrees was too small for him
to see; the flight itself is the same. The pitch stays in the race: leaving it in mid-air he comes
back to the world level.

**The dusty shortcut.** The road bulges into the infield, and a straight strip of deep
khaki dust runs across it along the river. It is a fork, so the game's one turn rule takes it: a full
steer to its side, held through its 40 m approach (a short lift is not a release). Hands-off, a light
touch, or a finger left on that edge never does. A turn done is spent: the steer that took it reads
as hands-off while the finger stays put, so a finger held all the way glides down the strip instead
of scraping its wall, and is nobody's choice of it next lap.
It is about 0.4 s quicker than the road's inside line, the same in every car: worth
aiming at, never a cheat, never a trap. The opponents take it now and then.

**Boost pads** on the straights, as on the oval.

**Under it.** The race code now builds every track as a venue of its own and races on
the one he picked. The oval is untouched: its race results, its geometry and the random
stream after it were pinned before the change and are identical after. A race on the
dunes makes nothing new in play and draws nothing from the random stream.

`race_track_checks` covers every track after the oval:
- it closes, and stands dry and clear;
- laps take under a minute in every car (about 45 s);
- every surface sets the same speed for every car and for them;
- every dune is the same jump for every car, and nobody is ever under or off the deck;
- the shortcut is faster than the inside line, but by less than 0.6 s;
- the same, with the finger held full the whole way: no thump on its wall;
- a spent steer held a whole lap does not take it again; lifted and put back, it does;
- the seat pitch is bigger than 8 degrees up and down, level a second after landing, and
  never carried out of the race;
- a noisy race in every car;
- the losing podium shot fits;
- nothing new in play.

Noisy-finger races, 20 per car on each of two seeds: SUV 21/40 wins, Cybertruck 23/40,
Corvette 26/40, monster truck 19/40 (89/160, 56%). Worst gap 3.25 s, 0 bangs, 0 stuck.
Render-critic BLOCKED the seat-view jump three times (it read as "downhill"). The parent
chose to fix it. It passed on a frame-by-frame strip of the flight in two cars. The
law-reviewer's last round passed. Its note on a held steer scraping the shortcut's wall
is fixed here. The same scraping along any barrier is the next release.

Full harness 1113/1113 (new: race_track_checks, 10 checks). The oval's 16 pinned races, its geometry and the random stream after it are identical to v169's.

---

## v169 — the two cases v168 left unchecked, driven (checks only; the build is still v168)

v168's reviewer named two ways a car might still be in front of him that no check drove.
Both are driven now, and neither bangs, so the game is unchanged.

**A car already over its line at a junction that has only just come into his claim.**
corner_cam_checks now watches every junction come into his claim as he drives the held
corners. On two streams it happens to about one in five (14-30 per vehicle, mostly at
the second junction past a corner), and every one comes in at least 151 m away (168 m in
California). The claim never reaches less than the traffic's `yieldReach`, 150 m, so the
crossing car is long gone before he gets there: 0 bangs. The check now asserts that floor
(120 m). The one time he met such a car closer than that was the check putting him down
83 m short (v168).

**A motorway lane change into a car in the next lane.** road_checks steers him across
into a lane with a car anywhere from 40 m behind to 60 m ahead of him: the car at its
cruise, and the Corvette at 85 and 128 m/s, 69 changes in all. 0 bangs. Steering into a
car 4 m ahead, all but beside him, is a bang with or without v168's change. That is his
steer into it, like a wall, and the check leaves it out. This check passes with or without
v168's `leadT` too. So the one stream that showed the way-in cut-in is still the only
evidence for that change, and nothing in the harness fails without it.

Full harness 1103/1103.

---

## v168 — no car out of nowhere where the motorway ends

The three traffic touches v166's full harness left (shipped past at the parent's call)
were two things. One is the game's: a traffic car is never put down within `keepOut`
(260 m) of him -- except at the ends of the motorway, where a spot past the end was
clamped back on to it. Turning round 20 m from the end with the booster held, he had
a car appear 20 m behind him at 60 m/s, in the lane he was turning into, and it ran
into the back of him (`corvette_checks`' end-turn, one random stream in eighteen).
`hwyPlaceTraffic` now puts a spawn that would fall off an end on his other side, with
the same random draws, so the stream is unchanged. road_checks puts 400 cars down from
eight spots, both ends included, on its own stream, and the nearest is never under
keepOut. The other two were the corner-camera check's own: it puts him down at
46 m/s, 80 m short of a junction, and twice a car already over its line there --
committed before he existed, out of reach of his claim -- was crossing at a walk as he
arrived. Driven there, his claim holds it at its line; the check now skips such a
corner, as it skips one with traffic on the approach (three seeds in six failed; none
do now). Both checks now say what he touched, and how fast.

The end fix made the traffic near New York real -- the spawns that had piled up at the
road's end now land in front of him -- and that showed a third: at the top speed step,
sweeping right across the outer lane for New York's far way in at 85 m/s, a car a few
metres ahead in that lane counted him in it only once he was over its line, and its
"move over" then took it left, back across his path. Motorway traffic now asks where
he is going as well as where he is (`HW.traffic.leadT`, his sideways speed one second
on), both for whether he is in its lane and for which way to move over -- never toward
either. corvette_checks passes on that stream and on twelve others. The harness's own
stream never puts a car in that spot, and a replay of the eleven cars round him did not
bring the cut-in back (his timing differs), so no check drives it yet: v169 writes one,
with the city's committed-crosser case.

Full harness 1101/1101.

---

## v167 — when he loses, he sees his own car

When he did not make the steps, his car drives past the podium for its cheer and
stops -- and the podium camera, a fixed shot, cut it off at the right edge (the monster
truck half out of the screen) or left it under the two buttons that come up at the end.
Now that shot is fitted (`rcLoseShot`, `TUNE.race.podium.loseFit`): it takes the
podium and his car where the parade will stop it, and finds the lowest camera on the
line in front of the podium (never back into the grandstands), slid along the track,
that holds both inside the screen, above the two end buttons, with his car under no
side button and clear of the steps. It is fitted again once the car has stopped. In
landscape it is the old shot slid along a little; in portrait it rises, and highest
for the monster truck. Plain projection maths, no three.js object made in play.
race_checks loses a race in every car, portrait and landscape, and projects his car
with the real camera: inside the screen, under no button (the two at the end
showing), clear of the steps. Rendered and looked at: the losing podium for every
car, both ways up.

Full harness 1099/1099.

---

## v166 — the trophy stands on something

When he wins, the gold cup used to hang in the air over his car -- 4.5 m over most
cars and 11 m over the monster truck, with nothing under it. Now it stands on a white
plinth with a gold cap on top of the blue board behind the podium, over the gold step,
at the same height whatever he drives; it turns slowly but never lifts off
(`TUNE.race.podium.stand`). race_checks wins a race in the monster truck and wants the
cup's foot on the cap and the cup clear over the truck. The Corvette's four tail pipes
were bright steel in a row; small, from behind, they looked like characters on a number
plate (the plate itself is blank -- a close-up shows it). They are dark slate now
(`tone` on the model, `models.js`), and the flames still come out of them. Rendered and
looked at: the monster truck overtake from his seat, and a podium he did not win.

Full harness 1095/1098, shipped at the parent's call: three traffic touches in the full run only (the Corvette at the motorway's far end-turn, a New York corner boosted, a California corner in the SUV) -- each module passes alone (corvette_checks 19/19 three times, corner_cam_checks 8/8), and main ran 1096/1096; v166 touches no driving code. Queued to find what the full run carries in.

---

## v165 — the winner lands on the top step

When he wins, his car used to hop 1.4 m off the gold step and spend almost all its
time in the air, so every picture of the podium showed it floating. Now it does a
small hop (half a metre, under a third of a second) and lands, sitting on the step
between hops: on it in about three frames of four (`TUNE.race.podium.hop`). A check
in race_checks watches four seconds of the podium and wants the winner on its step in
at least 60% of the frames and never more than 0.6 m up. The monster truck's overtake
render now puts the rival alongside the truck, a lane over, where the camera can see
it past the wheels; the game itself is unchanged there. These were the render-critic's
standing round-three block on v164, which shipped at the parent's call so he could play.

The corner-camera check's spread (the Cybertruck and monster truck, about fifteen corners
a city) now takes half its corners at junctions with signals: a plain stride landed on
them by luck, and the full harness's traffic left the Californian Cybertruck 92 frames by a
signal against the 100 it asks for (1659 run alone). On four random streams it now has at
least 1248, with the camera never inside, never blocked and no bang.

Full harness 1096/1096.

---

## v164 — the race (his idea)

**What he gets.** In any car he can drive (the SUV, the Cybertruck, the Corvette
or the monster truck), a pulsing chequered flag offers a race. It opens a track
picker: one big card showing the oval from above, and the way back. Tapping the
card puts him on the grid at the oval, in the same car, with five others to
race. Each of the five is a different car from the game: the other cars he can
drive, plus the traffic's taxi and green hatchback. Three lamps on the start
gantry come on red one a second, with the numerals 3-2-1 up in the sky, then
all go green. The race is three laps. Three lights at the top fill as the laps
go by, and under them the six cars are drawn small in race order, his ringed in
yellow. His controls are the ones he already knows. His finger drives. Dragging
left or right moves him across the track to overtake, dodge, take the inside of
a bend, or hit the cyan boost chevrons he aims at. Dragging up is his car's burst
(the Corvette keeps its booster, flames and all), and the speed steps are the
same pair. He cannot leave the track and nothing can stop him. A car or a barrier
is a shove, never a bang. At the end comes the podium, in true finishing order,
with confetti and cheering. If he wins, his car hops on the gold step under a
spinning trophy, with fireworks. If he does not, the winner hops, and his car
drives along the straight in front of the podium and stops for its cheer. Two
pulsing buttons follow: race again, or go back. EXIT, top left during a race,
puts him back where he was, in the same car. The oval stands in the world in
normal play, flat open ground 500 m off the motorway near the desert, with
grandstands, flags, kerbs, the gantry and the podium.

**The parent's exception, written into CLAUDE.md.** In a race he can lose: the
finishing order is real and he can come last. Nothing else is taken away. No
score is kept, nothing is saved, and nothing is locked.

**Fair for every car, and close.** Every racer runs the same speed model: one
base speed times *his* speed step, one burst gain, one pad gain. The car he
picked changes how it looks and sounds, never how fast it goes. With the same
finger, alone on the track, all four of his cars lap in exactly the same time
(113.55 s with drag up held, 133.7 s without). The opponents race at his step
with a spread of skill, and the skill goes with the place on the grid, not with
which car holds it, so the field he meets is the same whatever he drives. They
ease off a little when well ahead of him and push a little when well behind, but
they never wait. A pull up is a burst of the same length for every car, the
Corvette's booster burning for exactly as long (burning only while held, a
lifting finger got less of it) and needing the same pull to go again, and a pad
catches every car by the same width. Measured before these: the monster truck won
55% and the others 20-25%. The last slot on the grid -- the giant's, when it races
-- starts a row further back, so its wheels never fill his chase camera; the slot,
not the car, so the field stays the same. The gantry stands 15 m tall, over every
chase camera, and the race's chase camera keeps v163's clear line back to him. The parent's dial is
`TUNE.race.ai.strength` (1.04 now: up is harder, down is easier). Track 1 is
data, five typed sections laid with the toy track's own generators: an egg-shaped
oval with a 110 m banked turn and a 170 m sweeping bend whose numbers close it
exactly. A later track is a new entry in `TUNE.race.tracks`. The race is a mode
(`vehKind()` answers "race"), so nothing that asks for a car (the police, the
signals, the horn, eject) sees him in one. It draws from its own random stream,
never the game's.

**The noisy finger, racing** (`race_drive.js`: drag wobbling, lifts, overshoots,
steering at pads and round cars), 20 races per car on each of four seeds, run three
times (all three identical; the race and the hand have their own streams), at
strength 1.04:

| car | wins (of 80) | per seed of 20 | worst gap behind the winner | bangs | stuck |
|---|---|---|---|---|---|
| SUV | 59% | 60 / 60 / 55 / 60% | 3.49 s | 0 | 0 |
| Cybertruck | 42% | 35 / 40 / 55 / 40% | 2.90 s | 0 | 0 |
| Corvette | 51% | 60 / 60 / 40 / 45% | 3.85 s | 0 | 0 |
| monster truck | 46% | 80 / 40 / 30 / 35% | 3.44 s | 0 | 0 |

50% overall.

**The checks.** `race_checks` (portrait, iPad and phone): the track closes (0.003
m) and stands dry, 537 m from the motorway, outside both cities. The flag is up
in every car he drives and in nothing else. A real tap on it opens the picker,
with no text. The grid has five different opponents, none of them his car. The
lamps come on 0-1-2-3 with 3-2-1, then green, and nobody moves before the green.
Mid-race the HUD shows, with no clashes and nothing over a button. A held-straight
race gives three laps, a real finishing order and the podium in it. The fairness
test is above. Driven into a slower car he is shoved and rolls on. Held into the
barrier for ten seconds he runs along it and never stops. A pad pushes him past
his speed. Again gives a fresh grid. EXIT puts him back where he was, 0 m off.
The menu from a race opens on the vehicles. One noisy race in each car finishes
with no bang and never stuck. `race_drive.js` is the hand. `race_renders.js`
draws the picker, the grid (chase and seat), an overtake (chase and seat), both
podiums and the venue from the motorway. The render-critic passed them.

Also: the race flag sits bottom-right low (high, it shared the slow button's slot in
landscape; the slot check caught it), and `vehicle_baseline.json` gains `raceBtn` for
the SUV and the Corvette, regenerated with `UPDATE_VEHICLE`. The same regeneration
also moved one unrelated number, the yacht's resting height, by 0.2 m (`aboveGround`
0.1 to -0.1, `y` -3.4 to -3.6). The old values pass against this tree, so that hunk
was put back by hand rather than shipped as a change nobody made. `race_checks` gains
the same rules whatever he drives: a lifting finger, a light pull, the pad's catch,
and the field by grid slot, in all four cars. When a race ends, its confetti goes
with it. `corner_cam_checks` (v163): a corner skipped
for traffic at its start now hands on to the next one rather than a whole stride
(the spread fell to 5 of 8), it names where any bang happened, and `CC_ONLY` takes a
list. Named, the bangs it saw now and then in a full run (on main too: 2 of 3 runs)
were all the same thing: he was put down at speed on a street behind a car queued
at the junction ahead, with no time to be seen, and ran into it. That is a teleport,
not a drive, so a corner with traffic on its approach is now skipped. On the podium
every car fits its step (the giant on silver dwarfed the winner on gold). If he does
not win and he is in the giant, it stops at the edge of the shot, not in front of
the steps. The fireworks burst behind the podium, to either side of the trophy:
scattered toward the camera, they showed as grey lumps at the top of the frame.
The Corvette floated over the deck in every race, a metre or more. His height was
measured from a box that took in the booster's hidden flame sprites, which hang below
the body. Now it is measured from the body he can see. A new check (on a fresh page:
what the earlier tests leave on the Corvette hid it) has every car's lowest visible
point on the deck: 3.34 m over it on the old code, 0 now. The countdown has its own
place in a race, smaller, between the gantry's lamps and his car (up in the sky it
covered the order strip in landscape).

Full harness not run: shipped at the parent's call so he could play (the gate and race_checks 23/23 green; render-critic BLOCK on round three standing, on the winner's hop reading as floating and the monster truck overtake framing -- both fixed in v165).

---


## v163 — the chase camera never goes into a building on a corner

**What he gets.** On a held corner in either city the chase camera now stays
outside the buildings, and the car stays in the picture. Before, the camera lagged
the turn and swung wide round its inside. In New York that took it through the
building on the corner, and at signalled junctions into the black signal head
that hangs at the camera's own height. For the first part of the corner the
screen was a black slab with the car hidden behind it (the render-critic's
standing BLOCK on v161).

- **The camera keeps a clear line to him.** After the lag has moved it, the
  camera checks the line back to the car against buildings and walls
  (`solidSight`, solids.js) and against every signal head (`lights.heads`,
  `ltCamSight`). If something is in the way, the camera moves in to the last
  clear point at once, then eases back out at its normal lag. The SUV, the
  Cybertruck and the Corvette share this (`carCamera`). The monster truck's camera
  already came in when the spot it was heading for was blocked. Now it also
  checks where the lag has actually left it (`monCamera`); if that line is
  blocked close to the truck, it takes the line to where it was heading,
  behind him, when that keeps it farther out. From its height a signal head on
  the line is a small box in front of a big truck, so for it a head counts only
  if the camera would be inside one -- tested as a wall, it dropped the camera
  on to the roof of the cab. A wall or head the eye is already beside is tested
  as a line, not a sphere, for the same reason. Nothing becomes solid
  to anything he drives: the signal heads matter to the camera only. Tunnels are
  unchanged, because their own duck still handles the roof. Numbers:
  `TUNE.car.camClear`.

**The check.** `corner_cam_checks` drives every held corner, left and right, at
every four-way grid junction in both cities: about 160–290 corners per city, with
the SUV and with the Corvette's booster lit. It also drives a spread of corners
with the Cybertruck and the monster truck. On every frame it tests the camera with
its own walk of the solids registry and of the signal-head boxes: is the camera
inside a building or a wall, and is a building, wall or head between it and him?
It also requires that the corners were really turned, that buildings were really
standing beside each one, and that there were no bangs. On main it fails in New
York: 18 frames inside a building with the SUV and 1695 with the Corvette. Here
it passes with 0 frames inside a building, 0 blocked, 0 through a signal head and
0 bangs, and it never comes nearer than 5 m to him (no drop on to his roof).
At its closest it is 9.7 m behind a car and 18.7 m behind the monster truck. A
pull-in is a cut: usually 3–4 m in a frame, on about a quarter of New York's
corners, at most 14 m. Renders: both cities, the SUV and the Corvette, at the start of a held
corner and 1/3 s later. The render-critic passed all eight.

Full harness 1072/1072.

---


## v162 — no city car ever stands in a junction box

**What he gets.** A bus no longer stops with its tail across the street he is
driving down. In v161 a city queue backed up to a junction, and the fourteen-metre bus at
its back stopped with its middle just past the junction and its tail across the
crossing street; on California's near way in at the slowest step, a held finger
drove into it. It turned out to be far more than that one bus. Watched frame by frame on every
drive in `city_checks`, main's traffic left buses standing part-inside a box at
dozens of junctions per run, in two ways, and cars did it too once those were
fixed. Seven fixes, all to the city's traffic (`streets.js`; nothing he drives
changes):

- **The stop line holds the nose, not the middle.** A car's nose stops where it
  always did, and a longer vehicle stops its nose there too. Held by its middle,
  a bus stood with its nose 7 m on, in the box.
- **Room means room for all of it, past the box.** A car goes into a junction
  only if the lane beyond has room for its whole length and a queue gap past the
  box's far edge. That room used to be counted from the junction's middle, and
  only behind cars already stopped. Every car ahead now counts at the earliest
  it could be standing, and so does every car going into that lane through the
  same junction ahead of it: on its corner, or over its line going straight.
- **Short of the box it asks again.** Over its line but not yet in the box, a car
  asks again for room, the junction, his claim and the light, and holds short of
  the box (by `boxBack`) without them. Two cars that crossed their lines in the
  same second each used to count the room the other then took. The junction is
  taken only by the car that actually goes in, and a car stopped on the hold
  point counts as short of it.
- **A queue closes up to its gap.** A car slows on the curve that brings it to
  the car ahead's speed just as it reaches the queue gap. It used to stop wherever
  the gap first came inside its braking distance, several metres further back. The
  queue was then a car longer than the room the junction behind had counted.
- **No spawning into a lane that is being entered.** A car is never placed within
  `spawnBehind` (60 m) in front of one coming along that lane or turning into it.
- **He is a car in the queue too.** He counts in the room a junction needs, at
  his own earliest stop, like any car. A car behind him used to hold his speed
  from as far back as 70 m, so with him parked it stood still 56 m behind him with
  its tail across the junction behind it. Now, while he stands still, it comes up
  to the queue gap behind him like behind any car. While he moves it holds his
  speed exactly as before, because he brakes harder than it can.
- **Hurried cars are counted.** A car hurried out of his way still stops for
  nothing, because his road outranks the box. Over its line, though, it now says
  it is crossing and holds the junction, so the others count it. Short of its
  line it is never read as committed.

**The check.** `city_checks` wraps every frame of every drive in a box watch
measured on the ground. Each junction's box is each arm's stub, out from its
middle as far as the widest road crossing it and as wide as its own road. Each
car is its own rectangle. Stopped means under 0.5 m/s. A new line per viewport:
no car ever stops with any part of it in a box. It also checks that traffic really
went through boxes (car-frames moving through one) and that it keeps moving (the
longest any car stood still, under 90 s, so a hold that never lets go shows). On
main it fails at dozens of junctions per run; here it passes. The bus case from v161
(the lifted way in) is its own line, as before. `run_module.js` takes `SEED=` to
run a module on another random stream.

**Twenty streams.** `city_checks` run alone on twenty random streams (`SEED=1`..`20`): 20/20 green, bus-in-box and box watch passing at both viewports on every one.

**Noisy finger**, three runs a seed, SUV and boosted Corvette, seeds 1-10, the worst run of each: 0 unintended, 0 missed, 0 bangs, 0 touches, 0 off-road on all 60 runs (city max 46 m/s for the SUV, 64 for the boosted Corvette; a finger held after a turn read as spent, straight on, 9 times across them, per the rule).

Full harness 1064/1064.

---

## v161 — a turn done while the finger is off is still done, and a way in's mouth is road

**What he gets.** A corner his held finger takes is spent even when the finger
happened to be off the glass at the moment it finished. Before, a turn that
completed during a lift shorter than `liftGrace` was never marked spent: the
same finger landed, dragged back to full, and took the NEXT street too (the
SUV's noisy seed 8, junction 82 at 71.95 s, on v159 and v160 alike). Now the
side that held the turn -- `lastHeld`, which is what was steering him through
the lift and the relatch -- is what spends it (`car.js`). Every car, the one
turn rule; nothing else about the turn rule changes: hands-off and forced corners are
still never spent, a real lift (past `liftGrace`) or a centred stick still
re-arms, a full steer the other way still ends it. The toy track runs its own
update and is untouched.

**The check.** `city_checks`' "a turn done is spent" gains a third case,
*lifted*: full left, the finger off for 0.25 s across the frame the corner is
done, landing at the middle of its drag and dragging back to full left. It must
go straight at the next junction, its own corner must be done inside the lift,
and he must land spent. On the tree before the fix it failed in both cities
(second junction "turned", not spent on landing); after it, it passes.

**And at a city ramp's mouth, the motorway beside it is road** (the parent's call,
asked for in this release). The far way in takes him while he is still on the
carriageway beside its mouth, fourteen metres from the ramp's line, and measured
against the ramp alone that read as off the road for half a second: slowed from
46 to 34 m/s, the off-road rumble, and the ramp assist (gated on being on the
road) off -- the boosted Corvette's noisy seed 3 went "off the road" there in about
one run in six, on v160 as on this tree (A/B, 6 runs each). Now on a city ramp the
motorway he is LEVEL with also counts (`carLevelMotorway`, car.js); where a far way
in stands over the motorway, off its side is still off the road. The held way-in
check now also requires the game's own off-road never above 0.3: without the fix
it read 0.97 on both of New York's ways in at the top step (and 0.46 on
California's near one); with it, 0 everywhere. A new check pins the level gate
(7.4 and 7.6 m up, off the ramp's side, is not road).

**Known and shipped past: a bus stopped across his street.** The way-in check
gains a *lifted* case (finger off 0.25 s as he comes on to the ramp; still taken
and spent). In one of its cases -- California's near way in at the slowest step,
4 runs in 5 -- he drives into the back of a city bus: a queue backs up to a junction
and the fourteen-metre bus stops with its middle past it and its tail across his
street (`stExitRoom` counts the room from the junction's centre, not the box's far
edge). It is on main too, worse: there the same case bangs in 3 of the 4 slowest
ways in. A "never queue with the tail in a box" fix moved the bang into the
hands-off loop and was reverted. The parent chose to ship v161 with that one case
red, as its own check line, and fix the traffic in v162.

**Renders.** The views skipped in v160 are now rendered and looked at: the driving seat approaching a junction with the booster on, a signal junction, crossing traffic, and a held corner while boosting (at its start, then 20 and 45 frames on). The render-critic's block stands: at the very start of a held corner the chase camera sits in a building's face for under a third of a second. It happens with the SUV too, so it is not new, and it is v163's fix.

**Noisy finger, 3 runs a seed, the worst of each.** SUV and boosted Corvette, seeds 1-10 (60 runs): 0 unintended, 0 missed, 0 bangs, 0 touches, 0 off-road. The only counts are spent holds, straight on as the rule says: SUV seed 4, boosted seeds 3, 5 and 7. SUV seed 8 now goes straight at junction 82 on all three runs. Boosted seed 3 used to go off-road at the way-in mouth 1 time in 6; it was 0 in 3. Boosted seed 9 differed between runs (cityMean 29.7 / 32.3 / 29.7), with all counts zero on every run.

**Harness.** 1062/1062. The bus case is intermittent: it went green in this run, but the traffic behind it is unchanged and still v162's job. A first full run stopped itself (`HARNESS STALLED`) at the chase perf page after 1044 passes; that module passed 11/11 alone, and the full rerun is the count above.

---

## v160 — the Corvette's booster boosts in the cities too

**What he gets:** in v159 the booster lit the flames in New York and California but added
no speed there. Now it is a real boost along a city street too: up to 1.6 times his speed
step's speed, about 64 m/s against the 46 of the middle step, wherever a block is long
enough to reach it. It is shed early before every junction, the ones he drives straight
through too, because a held turn can be found at any of them. So at each junction he is
going exactly his step's speed, as the car does, and the corner assist, the turn rule and a
four-year-old's hand are proven at that speed. Past the junction the boost comes back. On a
corner, on a turn he is holding, on a curving link, off the street and while the assist hands
a corner's speed back, or until the finger that took his last turn has let go of it, it is
his step's speed, as before. The Corvette only: no other car changes.

**One change on the motorway too, a slower one:** with the booster lit, a turn he holds on the
motorway (an exit, a way in) now runs at his own step's speed, as the ways on and off already
did. In v159 it ran at the top step's 85 m/s. Going straight he still gets 128, and the end-turn still 85. Why:
with the booster held, a turn he held on the motorway brought him to it at 85 m/s. Started over and over, seed 2 of the noisy
finger ran wide off the first bend of New York's far way in for a third of a second on 3 runs
in 4 on v159. It was clean on v159's own runs only by timing. Now a held turn on the motorway
brings him to it at his own step's speed, as the car does: 0 runs in 6. A new check holds that way in with the booster lit at
steps 0, 2 and 4 and checks he comes on to the ramp at his step's speed. Put back to v159's
rule, it fails at 84 m/s.

**How:** `cvCitySpeed` (corvette.js) is the boosted speed along a grid street. It is never
more than he can brake back from, at `TUNE.corvette.city.shed` (35 m/s²), to his step's speed
`city.margin` (30 m) short of the junction ahead. The street planner now says how far that
junction is (`toNode`). `corvette_checks`' city loops now ask for a real boost, over 1.25
times his step's speed, and that he is never over his step's speed at any junction.
`noisy_drive.js` reports the mean and top speeds on the city's streets. It also no longer calls
a turn MISSED when, by the game's own state, the finger that took the last turn never let go
(both must agree: by the hand's own record since that turn, no lift past `liftGrace` and the
drag never back under `centreBelow`; and `car.spent` set all through the approach). By the rule that is one hold, no fresh steer, and straight on; the summary
counts it as `spentHold`, and the harness's own noisy drive (the SUV) still requires 0 of them. On seed 3, traced frame by frame, the hand slid from full left to
0.32 (in the car's units) and back to full left in 0.12 s, never lifting, and he was at or under
his step's 46 m/s all through the approach, so the boost played no part. On seeds 5 and 7, traced the same way, the hand re-held the same side 0.02 s and 0.11 s
after letting go. Seed 5 never went over 46 m/s. Seed 7 reached 51 m/s, and the boost no longer
comes back there: it now waits until the last turn's finger lets go. The SUV, whose drive this
release does not touch, does the same on seed 4. In v159's
runs the same quick re-grab had dipped under 0.3 and turned.

**Noisy finger, five real minutes each, New York's way in to its way out, on the final code:**
- Booster held throughout, middle step, seeds 1-8: every run made 5 turns. Every run had 0 unintended, 0 missed, 0 bangs, 0 touches and 0 off-road. Seeds 3, 5 and 7 had one turn each held on from the last (`spentHold` 1, re-scored on the final scorer).
- City speeds at the middle step: up to 64 m/s against 46; city mean 22-30 m/s.
- Booster held, top step, seeds 1-2: all zeros, up to 90-96 m/s in the city.
- The SUV on seeds 3-10, for comparison: seed 4 had one held-on turn. Seed 8 had one UNINTENDED turn, the same on v159 (2 runs of 2) as on v160. It is a pre-existing turn-rule bug, not changed here: a turn completed during a lift shorter than `liftGrace` is never marked spent, so the finger that lands again and drags to full takes the next street.

1059/1059


## v159 — the Corvette, with a rocket booster

**What he gets:** a new card in the picker, after the Cybertruck: a low red sports car with a
black wing and a flame out of its tail. It drives exactly like the SUV, the same finger, the
same lane-keep coast to coast, the same turns in both cities, the same speed steps, police,
signals, horn and eject. Only the body and the drag-up are new. On every other car a drag up
is a short burst. On the Corvette it is a **rocket booster**, and it burns for as long as he
holds it: there is no fuel, no cooldown and nothing that runs out. Big flames come out of its
four tail pipes, each a white-blue core inside a yellow middle inside a long orange tail that
grows with speed. There is a glow at the pipes, a glow on the road behind and a few sparks.
The chase camera drops back a little, the view widens, and a whoosh and a roar sit over the
engine. From the driving seat the flames are behind him, so the rear-view mirror shows them.
On the motorway, going straight, it takes him to 128 m/s (the top speed step is 85) whatever
step he is on. Through a turn he holds on the motorway it gives the top step's 85, the speed
the exits and the end-turn are proven at with a four-year-old's hand, still a jump from any
other step. On a way on or off and in the cities it adds nothing: he drives at his own step's
speed, exactly the car, with the flames lit. A noisy hand holding the booster at 128, and then
at 85, went wide into New York's walls on held corners, where the SUV at 85 never did.

**Fast is still safe.** Three things change for the Corvette only, and nothing for any other car:
- Lane-keep aims no further ahead than at the top step. At 128 m/s its 1.5 s aim was 192 m out, and on the motorway's long curves the line to it walked him over the median into the oncoming lanes.
- While the booster burns, speed over what it is driving him at comes off at 40 m/s², so a turn he takes, or the motorway's end-turn, sheds 128 m/s in time.
- The booster pushes at full strength only when he is lined up with the road. Out of the end-turn's U at full strength he swung off the road; a check drives both ends at 128 and fails without this.

The traffic's promises are made against his speed, so traffic ahead yields and outruns him at
128 too. In the cities the corner assist sheds speed for every corner while he boosts, as it
does for the car. Off the road
he bangs and is rebuilt where it happened, as every car is.

**How:** a row in the vehicle contract that calls the car's own functions, like the
Cybertruck's, plus one new slot, `booster`. The booster is `corvette.js`. The model is a
CC BY-NC-SA 4.0 Sketchfab download (credited below), built by `scripts/build_models.js` from
400k triangles to 26k and 0.36 MB. The build drops the cabin, the engine (all but its four
tail pipes), the badges, the plate and every texture. In the black trim it also drops every
loose piece under 16 cm: the raised lettering across the tail and on the doors, and the
emblems on the nose and tail, which would still be a word and a logo once baked flat. The
glass is opaque. New check module `corvette_checks`:
- The SUV's twin run gives the same path to the millimetre with the booster untouched.
- The card, the contract row and the model.
- The booster is measurably faster.
- The flames are visible from the chase view, and from the seat in the mirror.
- Booster-held crossings of the country both ways, at the bottom and top steps: zero bangs, never on the oncoming side.
- Booster-held hands-off loops of both cities: zero bangs.
- A held corner, a building bang, and leaving it.

`noisy_drive.js` takes `NOISY_BOOST=1` and `NOISY_STEP`. The picker goes from 15 cards to 16,
deliberately. With sixteen, a narrow portrait picker's last row is two cards, so dad mode's dim
key in the corner is 34 px wide instead of 44 and covers none of them. The vehicle baseline
gains one row, the Corvette's (a new vehicle), including its bang; every other vehicle's numbers
are unchanged.

**Noisy finger, five real minutes each, New York's way in to its way out:**
- Booster held throughout (`NOISY_BOOST=1`, boosting 99% of the time), seeds 1-5: 5/5 turns made in every run; 0 unintended, 0 missed, 0 bangs, 0 touches and 0 off-road in every run (junctions 28, 42, 38, 14 and 10).
- The plain Corvette, seeds 1-2: the same, all zeros (junctions 20 and 16).

1058/1058

## v158 — dad mode: Breaking the Sound Barrier

Dad mode only; his game is unchanged. Mission 6 on the list, the last of the five asked for,
is the Bell X-1's flight of 14 October 1947. You fly an orange rocket plane in the X-1's shape,
a .50-calibre bullet with straight wings, no markings. It hangs in the bomb bay of a
four-engine mothership at 20,000 ft and 250 mph over his desert, heading east over its low hills. Those are the
game's numbers; the sources do not give the drop, and the briefing says so. DROP lets you go.
A new flame button lights one more of the four rocket chambers per press; on all four the fuel
lasts about two and a half minutes. Climb to about 42,000 ft, level off, and let it run. Mach
1 comes there at about 660 mph: the Mach box goes off the scale and the boom rolls out. Then,
with the fuel gone, glide home to the dry lake, dad mode's own pale bed laid on his desert,
and land on it. Mach 1 and a landing on the bed is a success; landing off it, too hard, or
without Mach 1 fails. The air thins with height, so drag falls and the wing's speeds rise;
the glide ratio stays the airframe's. While this mission flies, dad mode keeps the day sky high
up (his space blend starts 900 m up, for the rocket), pushes the fog and the far plane out
with the height, and lays a desert floor to the horizon; high up, one sand floor covers the
streamed ground, which would otherwise show as a hard-edged tile, with the lake drawn flat on it. A hook in `flight.js` asks dad mode
for that and gets nothing outside it. In every dad mission the rocket's Moon and Mars, which
hang 7 km up, and his rings are now hidden like his other toys and put back exactly on EXIT,
and the X-1 gets no speed streaks. The sources are the Wikipedia articles on
the Bell X-1 (Mach 1.06, about 700 mph) and on Chuck Yeager (Mach 1.05 at 45,000 ft, and the
two broken ribs); the briefing and the card give both. `dadmissions_checks.js` gains the X-1's
checks: hung in the bay; dropped, four chambers, Mach 1 at about 42,000 ft under a day sky
with the far plane out; the glide home over the lake with height to spare; a final on to the
bed where she stays; off the bed, too hard and no Mach 1 failing; and EXIT giving back his sky,
his far plane and his random stream. Another check presses the buttons themselves: DROP, then
the flame button four times, which then goes; there are no speed streaks at Mach 1 (with the X-1's
switch taken out, that check fails). The speed streaks are switched off for the X-1 alone, so
the shipped missions are unchanged. Harness 1034/1034.

## v157 — dad mode: Miracle on the Hudson

Dad mode only; his game is unchanged. Mission 5 on the list is US Airways Flight 1549, 15
January 2009. You fly a twin-engine airliner in an A320's shape, white with no airline
livery: the game's airliner models carry real liveries, so they are not used. You start
climbing out north off his New York airport. At 2,818 ft a flock of geese crosses the nose,
both engines go, their sound stops, and there is only the wind. She glides. The panels give
airspeed against best glide, altitude with the sink rate and the nose's attitude, how far
this height carries her at the speed and sink she has right now, and the time since the
strike. The river is the channel south of the airport, marked with a diamond: turn back,
line up along it, and ditch with the wings level, the nose 4 to 13 degrees up, under 150 kt
and sinking under 1,000 ft a minute, and she floats. The card sets your ditching beside the
real one: 125 kt, the nose 9.5 degrees up, 750 ft a minute, less than four minutes after the
strike. Fast and steep, a wing down or the nose too low and she breaks up; land is a crash,
and so is any of his world that is solid, the city's towers and the bridges included. Her
nose rides above her path by the angle of attack, which grows as she slows, so slowing down
is what brings the nose up for the ditching. The source is the Wikipedia article on US
Airways Flight 1549.

Fixed in all the historical missions: from the seat, an aircraft's own body was still drawn.
Its visibility was set to `undefined` rather than `false`, and three.js only skips
`false`. In the airliner its glazing sat across the windscreen; in the others the body was
behind the seat and unseen. A check now requires exactly `false`; with the fix taken out, it
fails. `dadmissions_checks.js` gains the Hudson checks: the climb into the birds at 2,818 ft
with both engines gone; the settled glide; a final flown by hand down the river to a
floating ditching; fast, a wing down, land and a tower each failing; and EXIT and the random
stream. One flies from the strike, with no teleport, back to the river's line and arrives with
494 ft in hand, the flaps coming out at 600 ft. Another holds her on a 17:1 path at best glide
and requires her speed to hold, which a 15:1 airframe fails. Also fixed in all the historical
missions: dad mode's sounds are silenced by name prefix on the way out, so none can be missed.
The airliner's engine tone had been missing from the hand-kept list and would have droned on
under his game after an EXIT during the climb. The gate now requires every dad tone to be
named "dad...". Harness 1027/1027.

## v156 — dad mode: Apollo 11

Dad mode only; his game is unchanged. Mission 4 on the list is Apollo 11's landing, 20 July
1969. You fly a lunar module in its own shape: a gold descent stage on four legs, a grey
faceted ascent stage, no markings. The Moon is dad mode's own: a grey cratered plain laid out
30 km up, so the sky goes black and all of his world is past the far plane. It is built when
you enter and gone when you leave. The descent starts at high gate, about 7,500 ft, because
the burn before it is skipped, and the briefing says so. The computer (P64) flies it down
through the 1202 and 1201 program alarms from about 6,000 ft, each followed by Houston's GO,
toward the planned spot: a boulder field beside a crater about 300 ft across, as Eagle's was
beside West crater. At 500 ft it hands over (P66), or sooner if you touch the stick or a
button. Drag tilts the lander and it flies the way it leans; let go and it stands up. Two new
buttons, UP and DOWN, set the rate of descent a foot a second per press, as the real switch
did. Fuel is seconds of hover, with calls at 60 and 30 and the engine stopping at none. A
"contact light" call comes when the probes under the pads touch. Down at under 3 ft/s, under
4 ft/s sideways, upright, and not on a rock or a crater's wall is "The Eagle has landed".
Too hard, sliding, tilted, on a boulder or out of fuel each fails its own way. Dust sprays
out flat from under the engine and drops, as it does with no air. The card gives the
touchdown, the fuel left and the distance from the planned spot. The source is the Wikipedia
article on Apollo 11. The two buttons are declared in `buttons.js` and exist only inside this
mission. `dadmissions_checks.js` gains the mission's checks: high gate under a black sky; the
computer through the alarms to 500 ft over the boulders; a landing flown by hand to the clear
ground; too hard, left alone, run dry and on a boulder all failing; the switch taking over;
and EXIT giving back his sky, his far plane and his random stream. A further check finds no
slot clash and nothing over the switch or the alarm banner, in landscape and portrait, from
either seat. Harness 1020/1020.

## v155 — dad mode: the Doolittle Raid, and the harness stall fixed

Dad mode only; his game is unchanged. Mission 3 on the list is the Doolittle Raid, 18 April
1942. You start on a carrier's deck far out at sea north of his coast. The carrier is dad
mode's own and is gone when you leave. It steams south into the wind with its island on the
starboard edge and the other fifteen bombers packed aft, as they were. You fly a twin-engine
medium bomber in the B-25B's shape: olive over grey, no markings. It stands on the port
take-off line 467 ft from the bow, the deck Doolittle had. The flagman winds his flag, and
at the drop it is full power. Off the bow she sinks toward the sea under 1.3 times her
full-flap stall: ease the nose up and she climbs away; haul it up and she stalls in; push
and the sea has her. Flaps and gear come up at 150 ft. Then low over the sea to the coast,
where two dock blocks and two factory blocks stand for the sortie: buildings and machines
only, built when you enter. Climb to about 1,500 ft over them. A green ring shows where a
bomb let go now comes down, and the bomb lands where the ring was. You have four bombs. Hit
two targets and fly 3 km on west for a success. Flak bursts round you over the coast, and
from too low your own blast catches you. The distances are compressed: the carrier is 7 km
out, not 650 nautical miles, and the briefing says so. The card says what really happened
to the sixteen aircraft and the 80 men. The source is the Wikipedia article on the
Doolittle Raid. `dadmissions_checks.js` gains the mission's checks: the deck hold, the
467 ft run, the sink off the bow (eased up it survives, hauled up or pushed it crashes), the
ring against where the bomb lands, a raid by hand won, the own-blast hit from 300 ft, four
short as a failure, and EXIT and the random stream.

The harness stall v154 shipped past is fixed. A module that left its page open after a
draw-call check kept a couple of hundred frames queued in the SwiftShader GPU process. The
next page's WebGL setup waited behind them for 129 s, past the 60 s page-load limit, and
late in the run one boot never came back. That happened on main as well. Every module now
runs through `runModule`, which closes whatever pages it opened, and the gate fails a module
called around it.
Two full runs with the fix alone passed 1003/1003 each, and v155's run passed 1013/1013, with
no page-load timeouts.

## v154 — dad mode: the mission list, and the Dambusters

Dad mode only; his game is unchanged. The dad menu is now a list of missions. Each card
shows the date and the aircraft, what really happened, how to fly it, this session's record
(a best time on a success, otherwise the last result and how many tries), and FLY / EXIT.
The record is kept in memory only and is gone on reload. Canyon Strike is first. The
Dambusters is second: Operation Chastise, 16–17 May 1943, flown at night. A dam stands
across the south arm of the great lake, 600 m west of where the arm opens, so the run is
straight down the water due west (built when you enter, gone when you leave), with
two towers carrying a light flak gun and a searchlight each. You fly a four-engine bomber
in a night scheme, with no markings and the drum slung under the belly. Two lamps under
the aircraft throw two spots that meet on the water at exactly 60 ft. Above that the beams
cross before the water; below it they have not met yet. Panels show HEIGHT, SPEED and
RANGE against the release window (55–65 ft, 220–245 mph, 400–480 yd, the 617 Squadron
numbers with a little either side), and they turn green when you are in it. The bomb skips
across the water to the wall, sinks against it and goes off at depth. A column of water
climbs, and a moment later the middle of the wall is gone and a torrent pours out
downstream. Out of the window it fails in the way the real thing failed: too high or too
fast it breaks up on the water, too low, slow or far out it sinks short, too close it
jumps the dam, and off the line it runs into the bank. You have three bombs, and the water
counts as a crash. The real numbers and the sequence (the fifth bomb breached the Möhne) are
on the card. The sources are the Wikipedia articles on the bouncing bomb, Operation
Chastise, the Avro Lancaster and the Möhne Reservoir, the IWM's account of the raid, and
aerialcombat.co.uk on the spotlight altimeter. `dadmissions_checks.js` is a new harness
module. It covers the list. The lamps meet at 60 ft, crossed over it and apart under it. A
run in the window breaches the dam. 90 ft breaks up, 650 yd sinks short and 300 yd jumps
the dam. Three bombs gone is "dam intact". 4 ft over the lake is a crash. The towers fire
on every run. EXIT takes every object away and gives back his day sky, and his random
stream does not move.

Inside dad mode his world is now scenery, for every mission. The Dambusters is the first
mission flown in the middle of his world, and there his things reacted to dad's aircraft: the
fireworks barge on the lake armed and counted down, and flying through the lake island's
sparkle spot would have lit it and saved that. While dad mode is on, `flight.js` runs none of
his events, set-pieces or rewards (rings, gates, airport flybys, targets, the wingman,
sparkle spots). His targets, sparkle spots, gates and every set-piece's aim reticle are out
of the picture, and each comes back on EXIT exactly as it was. Nothing solid is hidden, so
there is no invisible wall: the barge's hull stays where it is. The bomber also crashes on
anything solid of his, as the jet does. His game outside dad mode is unchanged. Two checks
prove it. One flies a whole run and finds no countdown and the barge never armed. The other
flies the bomber through the spot: it stays unlit, nothing is written to storage, and all 78
of his toys' flags come back as they were. With the gate taken out, both fail (177 frames of
countdown digits, and the spot lit and saved).

Harness: 985/985, then a stall. It was shipped past under the parent's rule, because main
stalls at the same check. The full run passed every check it reached, but after the
launch-site module (and again after the monster truck) a page load timed out at 60 s, and
after the chase checks the run hung and the 20-minute watchdog stopped it. Main (v153)
does exactly the same: the same two timeouts and a stall at the same check, after 971/971
(v154 adds 14). The page itself loads in about 1 s on both. v155 finds and fixes the hang
and proves it with two clean full runs.

## v153 — dad mode: two pairs, like the film

Dad mode only; his game is unchanged. Four F-35s now fly the valley: you and three AI jets
in formation. They hold your height over the floor and your line (your offset from the
centreline). Pair 1 (#1 and #2) flies ahead, you and #4 behind. Early in the valley pair 1
pushes 600 m further ahead (`TUNE.dad.pair1`). It pops up once you are inside 2.8 km, so its
bomb lands just as you pop up yourself. #1 rolls in and drops while #2 lases the vent (a red
beam from its belly), and their bomb blows the hatch open in a bigger burst, with a column
of smoke that climbs over the rim in front of you. The bowl is out of sight from the valley
floor until about 1 km, so that column is what you see from the seat. Pair 2 is you and #4. #4's laser holds the vent for you, so
your LASER LOCK reads "· #4" and your bomb, the kill shot through the open vent, rides #4's
laser. That laser never fails. If #4 is lost, your own laser takes over (the v152 nose
laser), and the HUD says so. The AI jets are hit only over the 200 ft hidden ceiling, as
you are: the same guns, round for round, and never under it. One shot down trails smoke and
fire and goes into the snow, and the sortie goes on. If pair 1 is lost before its bomb is
away, both hits are yours. The results card adds "Hatch opened by" and "Jets home: N of 4".
`dadmode_checks.js` proves it. In the full sortie pair 1's bomb opens the hatch before your
first is away and yours is the kill (all four home). With your nose 40 m off the vent and
#4 lasing, both your bombs go through. With #4 shot down the laser is your own: 40 m off
misses and on the vent hits. With pair 1 shot down at the start you make both hits. Flown
at 150 ft the three AI jets stay under the ceiling and take no damage; at 300 ft they are
over it with you and the guns hit them. The renders show the four-ship in the valley and
pair 1's hit from your seat.

Also a check fixed: `cybertruck_checks.js`'s "drives AS the car". It compares two fresh pages,
and what the city's traffic drew while each page loaded is a race between them. It passed
on its own every time but failed one full run, with the two paths 0.5 m apart in New York.
Now, from the New York streets on, the city's cars are taken off and the random stream is
set the same on both pages. It passed five runs on its own.

## v152 — dad mode: the attack cues

Dad mode only; his game is unchanged. From your own flight: you reached the bomb site and
saw no lock and no clear cue to attack. On v151 a few cues were there but too small to
notice: a thin box on the vent with the laser's miss in small text, which turned yellow
when the laser was on. The rest were missing: no marker on the target, no ARMED, no
RELEASE, no pull-up cue, and nothing once a bomb was away. Now, from 4 km out, a magenta
diamond sits on the bunker with its distance. When the bunker is behind or off to the
side, an arrow at the edge of the screen points to it. Inside 3 km (`TUNE.dad.bombs.range`,
was 2.6) ARMED shows and the bomb button pulses red. Once the laser is up, a bigger
designator box replaces the diamond on the vent. It reads LASER LOCK in green with a high
tone when the laser is on the vent, or NO LOCK in amber when it isn't, with the distance
and the miss under it. In the dive a cue below the centre tells you what is missing: LASE
THE VENT, CLOSING, STEEPER or SHALLOWER. When everything is right it shows a flashing
RELEASE (laser locked, 450–1000 m slant, a 20–60° dive; `TUNE.dad.attack`). Once a bomb is
away, IMPACT counts down its seconds under the cue and the box stays on the vent. PULL UP
flashes once you are inside 430 m or your bombs are gone. `dadmode_checks.js` flies a
whole sortie and reads the screen frame by frame. Every frame from 4 km in shows the
diamond, the box or the arrow. ARMED and the pulse are always shown together. LASER LOCK
and NO LOCK both appear. RELEASE comes before the first bomb. IMPACT shows on every frame
a bomb is falling, and the box is on the vent whenever the vent is on the screen. In the chase view
the camera now rises over the jet in a dive on the vent and looks at the target, so the jet
sits under the vent instead of on top of it. The speed, warnings and messages have dark
backing so they read over the snow.

## v151 — dad mode: the cannon, and six missiles

Dad mode only; his game is unchanged. The F-35 has its cannon. A GUN button sits on the
right, above the bomb's place, and the cannon fires while it is held (G on a keyboard).
It has unlimited rounds and reaches about a kilometre. A bright stream of tracer leaves
the nose, and where it lands it throws sparks and a kick of snow. Fire on a ridge gun
adds up, and the gun goes after about a second of it; a SAM site takes two and a half
seconds (`TUNE.dad.cannon`). The cannon hurts nothing else. On the bunker it only sparks:
the bombs are still the only way in. There are now six missiles, kept for the SAM sites
and the radar. The seeker takes a site, or the radar if it still stands, before a gun,
and a gun only when nothing else is in its cone. A missile can now bring the radar down
itself. The HUD reads `GUN ∞  BOMB  FLR  MSL`, and the briefing says what the gun is for.
`dadmode_checks.js` proves it from a fixed vantage. A held burst brings a gun down in
1.0 s and a SAM site in 2.5 s. Four seconds at the open sky and four at bare snow bring
nothing down. Five seconds on the bunker spark off it and leave the hatch, the plant and
the bunker as they were.

Also a check fixed: `monster_checks.js`'s city car. It chased whichever car the random
stream left nearest, and that car drove off, or stood behind a building. Over 16 streams
the truck reached it only 6 or 7 times, on v149 and v150 alike, and it failed v150's full run. Now it resets the
stream and the traffic, stands one car 25 m short of the end of New York's longest
straight street with every other car off, and drives the truck at it from 45 m back
along the street's own line. The car is knocked and nothing bangs, the same every run.

## v150 — the city's queue never builds a wall

This fixes New York's one traffic touch: the hands-off loop at the slowest step met a bus at 59.6 s. It failed the same way on
v146, and had been there since the cities were built.

Five cars yielding ahead of him took the same corner together, but a car on a corner path never queued behind another on that
path, so all five came out stacked on one spot just past the corner. The queue law measured centre to centre, so once they
were inside each other it stopped every one of them dead. That left a wall on the street his hands-off route was about to be
forced into.

What changed in the queue:
- It is measured bumper to bumper (`TUNE.city.traffic.bumperStop`). Car behind car, the thresholds are exactly what they were.
- It starts from as far back as the car needs to brake to its leader's speed. A car hurried to 25 m/s used to begin queueing
  9 m short.
- A car on a corner queues behind whatever is ahead of it round that corner, or just out of it.
- Two cars exactly level, one of them yields the place to the other.
- A car already inside its leader follows it at half its speed instead of stopping, so a pile always drives off and comes apart.

New in city_checks: two of the city's own cars, driven by its own code. A car left inside a bus as the bus pulls away moves
off with it inside half a second; before this fix it froze for 0.78 s. The stacking on a corner happens only to cars yielding
to him, so the hands-off loop check is its witness. That check failed on v146, v147 and v149 (v148's run passed it by chance), and passes now.
A car hurried ahead of him queues like any other. Where its leader is slower and in his way, the in-his-way net still forces
it on, faster than he is; a car on a corner slows behind the one ahead but never stands in the junction box.

## v149 — dad mode: hidden under 200 ft, one altitude, and flyable down low

The parent's rules, three of them. **Hidden is under 200 ft radar altitude** (`TUNE.dad.radar.agl`,
was 100 ft). Under it the radar never locks, and the guns cannot hit at all. They still
fire for the drama: tracers stream across the nose, and flak bursts round him and above
him, clear of its hit radius, with near misses that still shake the view. Over 200 ft,
hits land as they did in v148, and v148's small hit chance down low (`guns.lowExpo`) is
gone. **One altitude on the HUD**: a big radar-altitude number (height over the ground
under the jet), beside a 0–600 ft tape with a line drawn at the 200 ft ceiling.
Sea-level ALT is gone. Under the number, a tag reads HIDDEN in green or EXPOSED in
amber. **Down low is flyable**: dad's jet crashes only when its belly touches the ground
(`TUNE.dad.jet.touchAgl`, 1.2 m, the height it already used, now named and checked), or
when it hits something solid. His game's `terrainClearance` (8 m) is untouched, and it
never ran in dad mode: the dad jet is its own vehicle row. The briefing says 200 ft.
`dadmode_checks.js` flies the valley three ways by one hand, 48 s each. At 150 ft he takes
no damage, with the guns in sight and firing. At 300 ft, with the SAMs decoyed, the guns
do real damage. At 40 ft he stays whole. Set on the snow, the jet crashes. Each run checks
the tag, and every gun's flak and shot timers now reset with the sortie.

## v148 — dad mode: being shot at, the big one, the trails, the canopy

Dad mode only; his game is unchanged. Being shot at is now unmissable. The ridge guns and SAM sites are built three and two
times bigger, the guns inside a sandbag ring. A firing gun flashes at its muzzle every frame. Each tracer round is a thin
screen-space streak, mostly led across the jet's nose, so the stream crosses the sky in front of him. A gun out of sight fires blind
into the sky over the valley ahead; blind fire never hits. Flak is a flash and a knot of black smoke close round the jet.
A near miss shakes the view, and a hit jolts it with a metal crack and a thud. The plant now goes in four stacked bursts.
Its charcoal column climbs far above the bowl's peaks for thirty seconds, and 28 slabs of wreckage are thrown out trailing
smoke. A snow cloud rolls out across the bowl floor. Missile trails are a thick, corkscrewing rope laid along the whole
distance flown each frame, with a white-hot motor in an orange glow at the head. In the cockpit view, a fixed overlay shows the HUD's two posts,
tinted glass, projector and coaming, shaped on the film's dive shot.

## v147 — dad mode: Canyon Strike, and the valley

**What he gets:** a new place in his world, and nothing else. West of the
motorway the mountain range now has a winding snow valley cut through it, with
dark rock on its steepest faces and pine forest on its lower slopes. At its far
end is a snow bowl ringed by needles of rock, with a squat concrete bunker in
the middle. He can fly down it in anything. The bunker is solid like any
building (a bang and a free reassembly) and nothing breaks it. The valley is
kilometres from every road, the railway, both cities and both airports. In the
picker's bottom-left corner there is a small, dim star. For him it opens a
number pad that does nothing.

**What the parent gets:** that star, the code (`TUNE.dad.code`), and dad mode.
A wrong code closes the pad; three lock it for a minute. Inside is one mission
from the end of *Top Gun: Maverick*, "Canyon Strike", flown in his F-35 model on
its own handling (faster, steeper, harder turning; his fighter's numbers are
untouched). Start low at the valley's mouth as cruise missiles streak overhead
to a radar on the ridge. You have two and a half minutes. Above 100 ft for more
than a moment the radar locks and a missile comes. Guns on the ridges fire
tracer and flak, and your missiles take them out. Dive on the bunker and hold
the nose on a vent three metres wide: the first laser-guided bomb blows the
hatch, the second the plant. Then pull 9 G out of the bowl with missiles on your
tail and flares to decoy them. A results card follows, with RETRY and EXIT.
None of it is saved, and a reload always opens his game. The kid rules do not
apply inside it by the parent's decision. Outside it, his game does not change.

**How:** the valley is shaped in `terrain.js` (raise the massif, then cut the
valley and the bowl back through it) and furnished by `valley.js`. Dad mode is
`dadmode.js`, its own contract row and flight model, with nothing of it built
until it is entered and all of it removed on exit. A new check module proves the
lockout, the radar, the decoy, the vent's three metres, failure, a whole sortie
flown through the stick, that his fighter flies the identical path afterwards,
and that the seeded random stream does not move.

## v146 — the Cybertruck

**What he gets:** a new card in the picker, right next to the car: the
Cybertruck, a steel wedge with a light bar across its nose. It drives exactly
like the car, because it *is* the car underneath: the same finger, the same
lane-keep coast to coast, the same speed steps, the same turns in both cities,
the same police and traffic lights, the same horn and the same eject. Only the
body is new. It is bigger than the SUV, as it is on a real road, and from the
driving seat he sits higher; the dashboard, wheel and screen are where they
always are.

**How:** a row in the vehicle contract that calls the car's own functions, not
a copy of `car.js`. The places that asked "is he in the car?" by comparing the
vehicle's name now ask `vehIsCar()`, so the police, the signals and the
set-pieces seen from the road treat both the same. The model is a CC BY 4.0
Sketchfab download (credited below), built by `scripts/build_models.js` to
6,038 triangles and 80 KB (the SUV is 1.4 MB). Its materials had no names, so
each was identified from a render and mapped by hand. It has no lettering, badge
or logo: the file has no textures, and its smallest pieces are door handles,
lamps and rim spokes. The bed cover was dark glass and made the truck a black
box from the chase camera, so it is steel. A new check module drives the car
and the Cybertruck through the same inputs on two fresh pages and gets the same
path to the millimetre.

## v145 — the wrecking-ball crane

**What he gets:** a new card in the picker, the giant yellow crane. Picked, he
sits in its cab on a lot of its own out in the open country west of the
motorway, near the demolition block (but well clear of it, of the road and of
every airport). Over him is a long lattice boom with a HUGE black ball on its
cable, and in front of him are three blocks of empty towers, fanned out at
three different angles, each a row of five tall slabs. **A drag left or right
turns the crane.** This is a new control, for the crane only (the owner said
yes on 2026-10-08); a drag on everything else does exactly what it did. It is
forgiving: let go and it settles by itself on the nearest block, and it never
turns away from the towers. A red ring pulses on the block he is pointing at.
Then he presses go: 3-2-1, and the ball swings by itself. It is drawn back
slowly, then comes forward faster and faster and hits the first tower with a
clang and a boom. The whole row folds over like dominoes, one after another,
away from him, with dust and pieces flying. A few seconds later they all
stand back up, the last one first, exactly where they were, and he can turn
to another block and go again. One press is the whole show: there is nothing
to time, and a press or a drag during it does nothing. The crane never moves
and never bangs. The towers are only there while he is in the crane, so for
every other vehicle the world is the same as before (the demolition block
included). **Two views**, switched by the usual view button: the cab, looking
along the boom at the towers, and the chase, behind and to the right and
above, with the crane, the ball and the block all in the picture (it starts
in the chase). **Buttons:** go and the picker only while it waits; the view,
the photo and the menu as everywhere. There are no speed steps (it does not
drive), no eject and no horn. While he is in the crane no other set-piece
starts a countdown.
New check module `crane_checks`. It covers the card, the drag (by real
pointer events) and the magnet, the monster truck and car drags pinned to
v144, a whole go in each view, the placement off airports, the road and the
demolition block, the demolition pinned to v144 frame for frame, leaving
mid-fall through the menu, and the relaunch. The slot check has two new
scenes (the crane aiming and mid-fall). The picker count goes from 13 to 14,
deliberately.

## v144 — ride the rocket sled

**What he asked for:** to DO the rocket sled he watches from the motorway. It is
a new card in the picker: the red rocket sled. Picked, he sits on the set-piece's
own sled at the start tower, nose down the rail at the giant wall of toy bricks.
He presses go (the go button, or a finger anywhere on the screen) and the start
tower's lamps go red, amber, green under 3-2-1. Then he is blasted down the rail
to 120 m/s, smashes through the wall, the three parachutes pop, he stops, and he
rolls home while the wall flies back together behind him. Then a new press of go
is the next run. One press is enough: the run goes through to the end whether
he keeps holding or not, so there is nothing to time and nothing to miss. He is
on a rail, so steering does nothing and nothing can go bang. While he rides, the
wall's red target stands on the rail's line, where his nose will hit (the wall
itself stands west of the rail, away from the road, as before). **A drag up
during the run is the burst**: a longer, fatter flame from the nozzles and a roar
of its own. A wobbling finger is one burst, not many. It is only a show: the
run's speed, the smash and the chutes are the set-piece's, the same every time,
and from the driving seat, where the flame is behind him, it is only the roar.
**Two views**, switched by the usual view button: the seat, on the white nose
cone looking down the rail at the wall, with the picture widening for a moment
at the launch and at the smash (never a shake); and the chase, behind and high
over the sled with the wall ahead in the picture, which swings out to the road's
side once the chutes are out so he sees the sled with its three canopies
streaming behind it (it starts in the chase). From the seat the countdown is
the numerals; the lamp tower stands beside him, out of view. **Buttons:** go
only while the sled is home and ready, the picker only at home, and the view,
the photo and the menu as everywhere. No speed steps (the run is always the
set-piece's speed) and no eject (the sled has no seat to leave). While he
rides, no other set-piece starts a countdown, and what he hears under the roar
is rushing air. The set-piece's own sled is hidden while he rides (his is a copy
of it), and the moment he leaves, mid-run or not, it is back home at the tower,
armed and whole, its target back in its place, and it goes off for the car
exactly as before.
New check module `sledride_checks` (44 checks: a full ride in each view, the
cameras, the burst and that it never changes the run, a wobbling finger, the
seat's two kicks measured on the camera, the steer, no other countdown while he
rides, leaving mid-run through the menu button, the relaunch); on v143 only its
two invariants pass. The slot check has two new scenes (the sled at the tower
and mid-run), and the picker count goes from 12 to 13.

## v143 — the monster truck: instant crush, a real burst, the seat up high

**The parent's notes after v141.**
- **Crushing is instant on contact.** It used to need 1.5 m/s first, so
  stopped against a house he only pushed at it; now the first touch goes
  through.
- **No countdowns while he crushes.** The 5-4-3-2-1 seen in the crush
  frames was the launch site's countdown: pointing the truck at the arena's
  ramp also pointed it at the launch site beyond. In the monster truck, no
  set-piece starts a countdown while he is inside the arena, or for 4 seconds
  after a crush. Out on the road he can still point at one and set it off.
- **The crush reads in one frame.** The whole building (every part of a city
  building) vanishes, and in its place a cloud of up to 70 blocks fills its
  shape, bursting outward and tumbling down. No dust, nothing starts near the
  cab, and nothing flies back at it. Its pieces go when it pops back. A
  knocked car is thrown up and ahead, over the bonnet, where he sees it go.
- **The driving seat sits high.** The eye is 11.5 m up, behind a bonnet with
  yellow racing stripes and a steel scoop, with the tops of both front wheels
  at the windscreen's corners and a wider lens. The cab is not drawn from
  inside it, and traffic on the road below looks small.

`monster_checks`: 28 (4 new; the seat, the instant crush and the arena quiet all fail on v142).

## v142 — the booster rocket, to fly

**From the playtest:** he wants to FLY the new rocket, and he likes the side
boosters landing. It is a new card beside the rocket: the launch site's rocket,
an orange core with two white side boosters. He launches it from the launch
site's pad beside the motorway; the site's own stack steps aside while he is
in it, and comes back when he leaves. Holding the throttle is all it takes:
about 8 seconds up, the two side boosters let go by themselves. **The camera
gives him that part.** It swings off the rocket and watches the pair from
along the line of the two landing pads, so in portrait both boosters stay in
the picture all the way down. They flip engines-first, boom, and land upright
on their pads, legs out. His rocket waits in the sky meanwhile (it shows in
the distance), and 2.5 seconds after they are down the camera swings back to
him. From there the flight is the rocket's: the core (flown home too), the
fairing, the second stage, space, the Moon, Mars and the station. Coming home
he lands on the launch site's pad. Each new stack has its side boosters again.
A tap on the screen during the watch hands the rocket back at once, and the go button stays away while it watches. New check module `heavy_checks` (13 checks). Also, found by the full run: the helicopter's target ring could sit over the missile button in portrait (aimed down at the fire rig). It now steps in toward the middle of the screen until it is clear of every button.

## v141 — the monster truck, to drive

**From the playtest:** he wants to DRIVE the monster truck. It is a new card in
the picker: the blue monster truck, about three times the SUV, with wheels
taller than a man. It starts at the monster-truck arena, nose at the ramp. It
drives anywhere (roads, fields, cities, up hills) and steers freely like the
rover, with no lane keep. Finger down drives, a drag steers, a drag up is a
burst and a drag down backs up, so it is never stuck. The speed pair works.
**It never bangs.** A small building, a town house, a parked car or a junk
car it drives into is crushed, with flying pieces and dust. Motorway and city
traffic it meets is knocked spinning away. A tower or anything else too big
to crush simply stops it. A knocked car flies up and off to one side, so he
can see it go. Everything it crushed pops back once he has driven off, and
all of it at once when he changes vehicle. Water stops it at the shore; a jump
that comes down in the lake puts him back on the last dry ground. **Big
jumps:** it drives up the arena's ramp and flies off the lip, about 24 m over
it at the middle step, and landing on something small crushes that too.
Roads: it drives on a road only where it is level with it, so it goes under
a city flyover, never up on to it. It climbs the motorway's embankment from
the field beside it. In a city street the chase camera comes in over the cab
rather than sit inside the building behind. The set-piece's own giant truck
is unchanged, except that it does not start its show while he is in his own
monster truck inside the arena; from further off he can still set it off.
New check module `monster_checks` (25 checks); it is in the slot check too.

## v140 — the toy track: speed steps, two three-way forks, three jumps

**From the playtest:** the giant toy track was "the biggest hit". **Speed
steps:** the speed pair was already on screen there, but the boosters set the
pace, so a step hardly changed anything. Now a step sets how fast his finger
pushes, and above the middle step the boosters throw him faster too. A lap
takes 105 s on the slowest step and 62 s on the fastest. **Two new forks,
three ways each:** hands-off goes straight on; a full steer held left takes a
loop; held right takes a jump. Fork C has a loop by the lamp and a
middle-sized jump; fork D has a tall loop and the big jump. The branches come
back on the line exactly. A big blue sign over the track before every fork
that goes somewhere shows the ride each way: an orange loop, a ramp-and-car,
or a spring for the corkscrew. **Jumps:** with the old gap jump there are
three, of different sizes (26, 36 and 52 m), each under an amber ring. Each
has a booster before it. Too slow and he falls, goes bang and comes back at
that booster, as at the old gap. Each kicker (and the ski-jump) brakes him to
what its landing can catch, so every speed step lands every jump. **Off a
jump the camera swings out** to his right, low, so he sees himself flying
against the sky with the gap under him; from straight behind, a car in the air
looked like a car on the track. **Toy cars:** a toy car he catches up with now
outruns him, as the motorway's traffic does, and one he catches anyway (where
a branch rejoins) is nudged on ahead. Rear-ending one is no longer a bang;
with the faster steps and the longer course he was rear-ending them every lap.
`track_checks`: 27 checks (9 new). At every step, hands-off, held right and
held left, the whole run goes through with no bang; each sign shows each ride
on its own side.

## v139 — the helicopter lands anywhere solid

**From the playtest:** "gets the ground warning near land and blows up most
times he tries to land." Two things did it. The alarm was the plane's
sink-rate alarm, so it went off on every single descent. And the kites and
paper-plane flocks that fly 28–50 m over the fields counted as a mid-air even
with the helicopter hovering still among them, which is exactly the height he
comes down through. Now the helicopter has no ground warning. It still warns, as before, when it is
flying level at the side of something at speed, the one bang left. A kite or flock
that drifts into it while it hovers or creeps pops, and the helicopter stays.
Coming down on to the ground, a roof, a pad, a ship's deck, the carrier's
flight deck, the motorway where it is a bridge, or a city flyover, it settles
on top and stays there. Before, a roof was a wall it got shoved about on, and
a bridge deck was air it sank through. Over the sea, the lake or the lock it
hovers and never sinks. Holding down while it is still travelling, it holds
over whatever stands ahead and slows to a creep for anything too tall to come
down on, so a descent meets a roof, never a side. Up takes it off again. The
one bang left is flying level into the side of something at speed. The
carrier's arrester wire no longer catches the helicopter, which used to pin it
to the deck. The cities' tower crowns (spires, masts, glass caps) are now solid
where they are drawn: before, a helicopter coming down on a crowned tower
settled inside one, and a plane flew through them. The generator writes them
from now on, and the gate fails any crown it cannot name. Point-to-go is
unchanged.
New check module `heli_land_checks` (16 checks, about 50 landing attempts). It
fails 11 of 15 on v138.

## v138 — the merge bang's real cause, and payoffs you can see from the driving seat

**The toy track's merge bang, found and fixed.** Swept over 60 traffic layouts,
the live game (v132) banged at the merge in 4 of 60, and v137's "move over"
rule only made that 3. The real cause: the track's road back is the one way
onto the motorway that doesn't say which carriageway it joins, and the car
read that as the wrong one. So the traffic in the lane he was joining never
knew he was coming. It now asks the motorway where the road back actually
ends. 0 of 60 bang. v137's extra rule is taken out again; with the right side
it isn't needed. The toy track's check now runs the four layouts that banged.
This bug is in the live game.

**Bigger payoffs.** From the driving seat the four set-pieces were specks. They
stay where they are, so nothing reaches the road, and are now big enough to
cover at least a quarter of the windscreen's height at the payoff, both ways.
That is measured only on open glass, never behind a pillar, the dash, the map
screen or a button. The sled's brick wall is now 75 m wide and 48 m tall, its
bricks thrown higher and only away from the road. The fireworks burst faster
and bigger. The launch already met the target.

**A real monster truck.** It is 63 m long and 55 m tall, against junk cars the
size of buses. It leaves a 30 m ramp on a 48 m high arc, and in the car it waits
until the landing will be in his open windscreen, on either side.
`scripts/payoff_size_checks.js` measures all four; `scripts/merge_sweep.js`
runs the merge over many traffic layouts on any build.

## v137 — no bang at the merge, and the new set-pieces leave the traffic alone

No new features; a fix found by the full harness. Leaving the toy track by its
exit lane, hands-off, could end in a bang just as the road back joined the
motorway: a traffic car was driving level with him in the lane he was joining.
The traffic made room for a car ahead of him or behind him, but not one
alongside. Now, while he merges, a car level with him in that lane moves over,
or if it can't, drops back and lets him in; a car ahead of him still pulls
away, as before. The touch was seen twice in the full harness and twice alone,
then not again with nothing changed, so it depends on where the traffic happens
to be at that moment. The new check places the traffic instead of waiting for
it to be there. three.js uses up random numbers
for every object it makes, and building them moved the traffic. They are now
built on their own random numbers (`vkQuiet`, as the traffic's own models
are), so the traffic is laid out as it was before. The toy track's exit check
now says what any bang was.

## v136 — a monster truck that squashes junk cars

A loop of dirt track on the plains, just west of the motorway north of the
launch pad. On it a giant blue monster truck waits, wheels as tall as a house,
with a ramp ahead of it and six rusty junk cars parked nose to tail beyond the
ramp. A red target ring floats over the ramp. Point at it in any vehicle and
after 3-2-1 the truck revs and roars off. It hits the ramp, flies, lands on the
junk cars with a boom and squashes all six flat with a crunch each. Then it
brakes, drives round the loop home, and the cars pop back up one by one. The
truck has dark windows and nobody in it; the cars are empty wrecks. In the car
it waits until the landing will be in his windscreen, about 620 m ahead, at
every speed and both ways. The truck, the ramp and the cars are solid, and a
squashed car is only as tall as it is squashed.
`scripts/monstertruck_checks.js` (12 checks), `scripts/monstertruck_renders.js`.

## v135 — a fireworks barge on the great lake

A red barge stacked with racks of coloured mortar tubes, strung with bulbs,
floats on the great lake just west of the motorway, with a red target ring
turning over it. Point at it in any vehicle and after 3-2-1 every rack goes:
single shells first, then bigger and bigger volleys, then a finale of thirty at
once. Red, gold, green, blue and pink peonies, rings, and gold willows, each
with a flash and a boom. Then it rests and is ready again. In the car it waits
until the first bursts will land in his windscreen, and the shells lean away
from the road; no star ever comes over it. The countdowns of the launch pad,
the rocket sled and the barge now share one numeral through a small registry
in `setpieces.js`. None of them starts while another is counting. Each stands
down for a police pull-over or the picker.
`scripts/fireworksbarge_checks.js` (14 checks) drives it hands-off both ways
and flies the plane and the helicopter at it.
`scripts/fireworksbarge_renders.js` renders it.

## v134 — a rocket sled and a wall of giant toy bricks

In the desert, just south of the mountain tunnel, a straight rail runs beside
the motorway on its west side. A big red rocket sled waits at the north end of
it, under a tower with three lamps. Further down the rail stands a wall of giant
toy bricks, taller than a house. Point at the wall in any vehicle and it goes.
The lamps go red, then amber, under 3-2-1 in the sky numerals, then green. The
sled blasts off at 120 m/s, smashes straight through the wall with a bang, pops
three parachutes (red, white and yellow) and stops before the end of the rail.
Then it rolls home, and as it passes back through the gap every brick flies
back into its place. In the car it waits until the smash will land about half a
kilometre ahead of him, inside the windscreen, whichever way he is going and at
any speed. The bricks always fly away from the road. The sled has no driver.
Nothing in the mountain tunnel sets it off, where he could not see it.
`scripts/rocketsled_checks.js` (22 checks) drives it hands-off both ways at
every speed step and flies the plane into it. `scripts/rocketsled_renders.js`
renders it, including real hands-off drives.

## v133 — a rocket launch beside the motorway

A rocket as tall as a skyscraper now stands on a pad beside the motorway on
the plains, with its red tower behind it, nearly straight ahead from the
driving seat. Point at it from within about a kilometre and a half (the car
coming down the road, the plane, the helicopter) and it goes. Big numerals
count 5-4-3-2-1 up in the sky, clear of the rocket, while the arms swing away.
The engines light, a cloud rolls out of the flame trench, drifting away from
the road, and it climbs, leaning east. Its two white side boosters let go
with a puff. They flip, fly home with a double sonic boom and land upright on
their own two pads across the railway. Then a fresh rocket rises out of the pad,
ready to go again. Nothing to press and nothing to miss. The rocket is solid
wherever it is, on the pad, climbing or landed, so flying into it is a free
bang like any other. A helicopter hovering over a landing pad is pushed aside,
never banged. The countdown steps aside for a police pull-over or the picker.
`scripts/launchsite_checks.js` (21 checks) drives it hands-off from the car and
flies the plane and the helicopter at it. `scripts/launchsite_renders.js`
renders it from both seats.

## v132 — cleanup: a way out as gentle as the ways in, and a harness with no flake

No features. New York's way out from the city had a 24% plunge. Between two
things it had to clear, the height solver let the deck dip in a V at whatever
grade the second crossing forced, and its last crossing left it 60 m to come
down to the kerb. Now a deck between two nearby crossings spans them without
dipping, and the way out runs further before it merges. Every way in and out of
both cities is under 9%, and the city check now holds the ways out to that too
(it had covered only the ways in, at 12%). The submarine check, which passed
alone and failed in the full run, was reading state carried in from earlier on
its shared page. The submarine picks its spot from the random stream and waits
20 s each time it lands on a shallow one, so where the stream had got to set
whether it first dived at 38 s or 158 s. The check now reseeds the stream and
resets the sea events before it starts. The ship checklist now says that a
check whose expected value was edited is re-run before ship, and that a check
which passes alone and fails in the full run is a harness bug.

## v131 — a way off the toy track, ramps that clear each other, a harness that finishes

The toy track's way off is now a visible exit lane, not a drag down on the
start deck. It peels right off the deck under a blue gantry carrying the
motorway's icon, and is taken like every exit: a full steer held through the
deck. Hands-off, a light steer or a held left stays on the track. The lane
runs down beside the tower on to a road back that merges into the carriageway
that brought him. The merge comes before the track's own exit mouth, so the
two roads never cross. It meets the carriageway at its edge, running with the
traffic. Laid first from the motorway's centreline, it had brought him across
his own carriageway and the median on to the other one, the wrong way. The
deck's fork now reads his hold through the lift and the net's throw too, since
those are how he arrives on the deck. The noisy finger, deciding part-way round
a lap to leave, is off at the next deck. The cities' ramps now clear each other,
not only the motorway: wherever two decks overlap, the flyover stands
`ramp.clear` over the other, measured against every segment both ways round.
Where the near and far ways in converge on their merge they now meet level.
They used to meet in plan a hundred metres before they met in height, the far
deck hanging half over the near one four metres up (in both cities, in every
release since v126). The merge now stands at the far ramp's height there, the
near ramp climbs to it, and the link takes the drop to the city. The crossing
check measured city ramps at a motorway spur's width; it now uses their own.
The harness's static server is supervised. A dead or silent server is
restarted and the page boot retried, a run with no check for twenty minutes
stops itself, and whatever ends a run kills what it started. v130's own full
run passed 683 of 683 under it, uninterrupted.

## v130 — the giant toy track

An orange toy-car track at enormous scale in the desert between the canyon and
the coast, off its own motorway exit (the board's icon is an orange loop). The
exit is on the New York-bound side: a full steer at its mouth, like any exit.
Its road ends at a lift up the back of the launch tower, and the car is the
toy: rail-locked in a car-width walled channel, orange with blue connectors.
The run: the steep launch drop, a banked turn, a loop, then a fork. Hands-off
or a held left is an easy S; a full steer held right is a double corkscrew.
Then a booster (spinning rollers, a whir, a kick), and a second fork: the safe
span, or the gap jump under an amber ring. Then over a giant sofa, up a spiral
round a giant lamp, a second booster, a triple loop, and a ski-jump into a
giant padded net that throws him back up to the tower. Then again. The props
(the sofa, a bookshelf he drives through, the lamp) are never solid. Finger
down is go; finger off coasts, and on a climb he rolls back to the bottom and
is never stuck. He falls off in two places only: short at the gap, or out of
a loop he came into too slowly (a loop can push him round, never pull). Then
he tumbles, goes bang, and comes back at the drop or booster that feeds it, so
he has the speed to go again. A short booster before the first loop is the
one addition to the brief's list: stopped before it, the motor alone could
never reach loop speed, and he would roll back and forth under it for ever.
Three toy cars run the course the safe way; rear-ending one bangs both, and
they never run into him. The camera goes upside down with him in both views.
The chase camera rides the track itself behind him, because a straight line
back from the top of a loop leaves the loop. From the seat, it is the car's
own seat. The track is data (`TUNE.track`): a graph of segments made of typed
sections, each laid in the frame the last one ended in, with exact end
tangents, so a stunt branch rejoins the safe one to the millimetre. To leave,
drag down on the start deck.

## v129 — one solids registry, and every vehicle asks it

A solid used to be solid only for the vehicle it had been built for. The boat
swept the harbour's own list and never saw the lock's walls. The rover and the
Mars drone had no list at all and drove through the whole base. The motorway's
bore had a lining you could see and nothing you could hit, and its bridge
piers, the quay's containers and the launch mount's legs were drawn but not
there. Now everything solid registers once, in `solids.js`, with a kind and
the vehicle classes it blocks (every one, unless it says otherwise). Every
vehicle asks that one registry with its own radius, and one law applies to
all of them. Above its crawl speed a solid is a bang and a free reassembly
where it happened; at or under it, a shove. The yacht, the rover and the drone
can now go bang too; the rover and the drone come back backed off the thing
they hit. The Mars base is solid but never breakable. The rover's ramps are
now surfaces it drives up, and the lip's slope is the launch. On every ramp,
at three speeds, it flies higher the faster it came (5–7 m at 8 m/s, 11–15 m
at 14, 20–29 m at 21). The bore is a corridor: rock between and outside the
tubes from floor to lid, and a roof over each from its own arch. A new
check, `solidity_checks.js`, drives every vehicle into every kind of solid it
can reach, at cruise and at crawl, and prints the matrix. It replays the same
scenarios on the old build for a before. Before, 39 of 96 cells went
through (the rover and the drone through everything on Mars, the car through
the bore and its portals, the helicopter through portals and containers, the
hulls through ships and bridge piers); after, none. Nothing checked where roads crossed things, and three did. The
motorway's New York end ran 488 m along the airport's taxiway and over its
apron, and its California end ran along that apron's edge. The harbour road
crossed the Californian runway itself at grade. Both motorway ends now pass
outside the terminal side, and the harbour road goes round the runway's north
end. `roadCrossings()` finds any route over a runway, taxiway, apron or
another road that isn't at a junction or on a bridge, and the harness asks for
none. The cities' ramps were placed by metres from the New York end, so moving
that end slid every ramp along the road, California's too. They are now
anchored to their city's junction. Found on the way: inside the car's crash
debounce a wall at speed did nothing, and he drove through it; the
helicopter's shove could only ever push up, so a roof let it through; a
ground vehicle under a low overhang was pushed down into the ground and crept
through; and the boat's search for water led into a walled-off lock chamber.

## v128 — a turn done stays done, and the motorway has one measure

A full steer that has taken a corner, an exit or a city ramp now holds him on
the road it took him to for as long as the finger stays where it is. The hold
reads as hands-off, lane-keep drives, and it is not a choice of the next
junction. It is his again only once he lifts (longer than the 0.4 s a
four-year-old's finger comes off the glass by accident) or brings the stick
back near the middle, and the next turn is a fresh full steer. In v127 a
finger still held after an exit steered him off the spur into the field. The
motorway now has a single distance measure. Everything that asks where along
it something is (traffic, the lights, the exits, the car) reads the same
metres, instead of two that drifted 14 m apart by California. Lane-keep on a
city's ramps now follows the curve as on a street corner, with the corner's
shorter aim; at the top speed step the motorway's law had swung him off a
ramp's far edge. The noisy drive found two more, both older than this
release. A finger that came off the glass for a moment, just short of a
corner, landed at the middle of a new drag. It read as centred, the turn was
dropped on touch-down, and by the time the drag was back the junction was too
close to choose. His full steer then went through raw at 33 m/s, into traffic
on the next street. A re-touch after a brief lift now has a second to find its
drag again, for a turn being held and for one already done. And a turn held
late (forty metres out at cruise) could not shed its speed at the corner brake
and ran wide into the far kerb's parked cars. It now brakes as hard as the
corner needs, up to 140 m/s², speed-only as before. The noisy drive's hand
now keeps holding for 1 to 3.5 s after half its turns, as a child does. It
lets go in time when turns remain and the next junction leads out of the city.
A touch of a parked car now dumps its frames, like a bang. The city checks
gained the kept hold (way in and street corner) and a lift just short of a
corner; with the re-touch fix switched off, the lift check misses every turn
and hits a wall once.

## v127 — a turn is something he does, and a noisy finger drives it first

The city was being tested by a steady robot hand, and a four-year-old's hand is
not steady: a wobble read as a turn, a drift read as a choice, and the indicator
latch remembered a hold he had long forgotten. Now there is one rule everywhere
he drives. Hands-off or a light touch goes straight through every junction.
Only a FULL steer (70% of the drag range), held through the approach while he is
on his street's line, is a turn; nothing latches, nothing is remembered between
junctions, and letting go is straight on (a lift under 0.4 s is not a let-go).
The same rule takes a motorway exit and a city ramp, and the corner assist only
sheds speed for a turn he has chosen, never chooses one. The city was compared
with the motorway under the same stick inputs (`scripts/feel_compare.js`), and
every difference that was not the corner assist came out: the city's own
pursuit law on straight streets, its shorter 12 m aim, and its lighter
held-turn threshold. A full-lock blip at 20 m/s now turns him 16.5° in the city
and 17.1° on the motorway. The pedestrians are gone from both cities. The
noisy drive found these, all now fixed. On the bridge's curving ramp, lane-keep
aimed at a fixed point 150 m up the curve. Going up he drove the chord and off
the kerb; coming down he crossed the centre line beside the oncoming queue. It
now aims along his own lane, with pursuit and the corner's shorter aim on
curves. A turn let go of just before a T went nowhere. The ends of the
motorway were a wall; they are now turnarounds. A full right held before the
gantry's approach steered him into the lane beside him. Pulled back on to
the motorway from the fields, a car in the lane he was joining hit him, for
three reasons. Traffic took him, on a bank beside the road, for a car on a
flyover. Traffic measures the road by sample index and he was measured by
distance, which drift 14 m apart by California, so a car alongside him read
as well behind. And nothing kept its distance behind him. Traffic now reads
him in its own measure and ignores him only on another road, and a car closer
than 25 m behind him drops back. 120 pull-backs at the California end, 0 bangs;
it was about 1 in 30. The two measures still disagree for everything else that
samples the road; that is left for its own release. The new harness check drives
five real minutes of touch events at 60 Hz, portrait, from the driving seat.
The finger wobbles ±15%, lifts for 300 ms and overshoots for a second, and the
drive runs from New York's way in, through five held turns, to the way out. It
fails on any unintended turn, missed turn, bang, touch or trip off the road.

## v126 — the ways into the cities, and traffic that looks like cars

He couldn't see how to get into a city and drove across the fields instead, so
the city exits are now found from the motorway. Traffic keeps right, so every
city has a way in on each carriageway, on its right: a lit gantry across the
whole road carrying the skyline, with two arrows pointing down into the lane,
the exit lane painted blue with arrows leaning off it, and the ramp visibly
peeling away from the kerb. From the side the city is on, the ramp runs to it
on the ground. From the other side it peels right, climbs, and sweeps left over
the motorway, clear of a lorry, joining the first ramp on the line of the
street it becomes. The way out also sweeps over the motorway and merges from
the right into the carriageway that heads for the other city. The v125 spurs
started on the centreline, so taking one crossed the oncoming carriageway, and
leaving New York put him briefly on the wrong side of the median. Holding right
anywhere on the painted approach is his choice of that ramp and stands like an
indicator: lane-keep moves him over (once the lane beside him is clear) and
takes the ramp, and his held finger reads as hands-off meanwhile. It ends when
the ramp is his, when its mouth is behind him, or when he steers left.
Hands-off he drives past. A speed-only ramp assist holds him under what each
bend allows, and in practice binds only at the top speed step. Both are stated
in CLAUDE.md as carve-outs. The gantry and ramp are on screen and clear of the
pillars from 300 m and 150 m out in the driving seat; that is harness-checked,
and so is taking each way in, with a long hold and with a tap, at every step
checked. Sixteen interchange pillars that stood in the lanes (not solid, driven
through) are gone. Off the road, the pull-back now aims at the nearest road in
front of him: in the fields facing a city he is taken on to a city street, not
back to the motorway behind him. A crash comes back where it happened, on the
road he was on: a street, the boulevard, the bridge deck, a ramp or the
carriageway. Off every road it comes back at the spot itself, a few metres off
the wall. v125 knew only "nearest grid street, else the motorway", which put a
crash on the boulevard 800 m away. The traffic is six low-poly vehicles (sedan,
hatchback, taxi with its roof sign, van, bus with its row of windows, box
lorry) with wheels that turn and lamps that glow, and the police car keeps its
livery on the new sedan. There is one instanced draw call per shape, collision
boxes are unchanged, and the new builders leave the seeded random stream as
v125's builders left it. City
traffic keeps its promises more strictly: a car only counts as "ahead of him"
if it is ahead on the ground, and speed it only had to outrun him goes as fast
as it came.

## v125 — drivable cities

Both block cities are places to drive. Every street the generator laid is a
road now, read off the layout rather than authored (`streets.js`): two lanes,
the centre line, kerbs, a zebra across every arm of every junction, and signals
at every third avenue by every third street. Two new exits off the motorway
each side carry a skyline on the board. The way in arrives through the middle
of the city, and hands-off he drives straight through, is taken round where
the road ends and leaves by the other exit, crash-free at every speed step
checked, with the city's traffic running. Holding left or right as he
approaches a junction turns him on to that street. That needs the one new
assist, a stated carve-out in CLAUDE.md: at cruise the car turns on a 77 m
circle and a street is 14 m wide, so the corner assist sheds speed on the
approach and hands it back after, only near a junction, and only for a street
that is there. Point at a building halfway along a block and nothing saves him;
he comes back on that street, facing along it. The city is alive: cars, taxis,
buses and vans both ways, queuing at the reds; parked cars on the wide streets;
people on the pavements who step back to the wall if he mounts one. Traffic
keeps the motorway's promises (nothing behind drives into him, nothing ahead is
a wall, nothing crosses in front), with a net under all three measured on the
ground. Run a red and the chase follows him down the streets he drives. New
York has steam out of the manholes, a hot-dog cart and a subway grate. It also
has a ramp up on to the harbour bridge and a drive along its deck to a
turnaround over the water; the bridge's towers stepped outboard to make the
deck a road. And it has an open square with a fountain he can drive straight
through. California has a 1.1 km boulevard from downtown to the coast road,
which is how the car reaches the boats. Two old bugs went in passing: the car's
guardrail clamp pulled a car anywhere below the motorway's height on to it
(850 m in one frame from the square), and every signal lamp in the world was
drawn every frame, asleep or not. Busiest New York junction with a chase,
SwiftShader (not an iPad): +21 draw calls and +50k triangles over v124 at the
same spot, frame +10–12%.

## v124 — a held finger never bangs, at any speed step, either way

Two holes in the promise that a finger held from coast to coast never ends in
a bang. At the top speed steps he was the faster car, and slower traffic in
his own lane was simply rear-ended: the follow rule only ever protected him
from traffic faster than he was. Traffic ahead of him in his lane now YIELDS:
from 160 m it moves into the other lane if that lane is clear, and whether or
not it can, it speeds up so that by 45 m behind it he is the slower one. He is
never slowed; fast is his. And at the slowest step, with no hand on the stick,
every exit captured the car (too slow to be past a spur's mouth before it
bit), ran it to the spur's end, turned it round and sent it back into the
traffic. Hands-off on the main line, a spur now never competes; the exit
gesture is unchanged, because once he has steered, the old rule holds until
he is back on the main line. The crossing check now drives the country ten
times, every speed step in both directions, and counts every traffic touch,
crash and wall as a delta: all ten arrive, all zero.

## v123 — textures, round two: real sizes, grain you can see from the car, and traffic that is not a box

v122's tiles repeated at the size of the thing they were on, and the palette
tint flattened them. Now every atlas slot says its real size once
(`ART_LAYER_INFO` in `art.js`: asphalt 8 m, a facade four 3 m bays by four
3.5 m floors, a container side 12 m) and a second, detail atlas lays material
grain over it close up: brick courses at 2 m, aggregate at 2 m, corrugation at
1 m, deck grit at 1 m, grass blades and sand grain at 2 m. Each slot carries a
contrast gain, so a dark palette road still shows its grain. The motorway paints
its own lanes from the texture (edge lines and a 3 m dash every 12 m), which
replaced one 9 m dash every 160 m, the reason no lane was ever visible from the
car. Open ground reads its tile twice at two scales, so the repeat never shows
as a grid from the air. The "grey cube" beside the road was traffic: every lorry
was a bare white 4.2 x 4.4 x 15 m box and every car a bare box too. They are
modelled now (cab, windscreen, container trailer and wheels; glasshouse, wheels
and eight palette colours), in the same envelopes and still one draw call each.
The ship's hull plates are sized to read from the harbour, and the city streets
are re-baked at the same real sizes.

## v122 — the art sprint: textures, two block cities, and two lighting passes priced and left out

Everything had a colour and nothing had a surface. One 2048² atlas of sixteen
seamless tiles (glass, brick and concrete facades, asphalt with and without
paint, concrete, grass, scrub, sand, Mars and lunar regolith, corrugated steel,
container panels, a roof, a steel deck, and the sea's normal map), authored
procedurally by `scripts/make_atlas.py`, sliced at load into one texture array
and box-mapped in the shader (`art.js`). Each tile is divided by its own mean
and multiplied onto the material's palette colour, so it adds detail and never
changes a colour; glass reflects the sky, is the only thing on a building that
glints, and lights up at night. Painted: towns, landmarks, airports, runways, the
highway and its tunnel, the harbour and its containers, the carrier, the rig,
the demolition towers, Mars, the Moon and the terrain. Never painted: anything
he acts on. The New York skyline and the California downtown are block cities
now — generated in Blender (`scripts/city/`) as street grids with setback towers,
cornices, water tanks and rooftop plant, 433 and 307 buildings, instanced by type,
a per-building LOD at 650 m and one merged mesh beyond 1 km; the layout ships as
JS so their solids and sparkle spots register at load, and a building is not
solid until its mesh has arrived. Daytime fog now runs 950–1560 m (was 700–1450),
still inside the terrain's edge, so a city a kilometre off reads. SSAO was priced
and not shipped (+71–105% of the frame on the heaviest scenes under SwiftShader,
nearly twice the draw calls, and blind under the log depth buffer); ACES costs
nothing but bleaches a palette authored in display space, so it is a switch left
off. Two harness checks were made honest along the way: the fireboat's pool check
now asks who emits, not how full the pool is at one instant, and the bore drive
resets the speed step an earlier check left raised. That last one found a real
gap, not fixed here: hands-off at a raised speed step, the car can rear-end
slower traffic in its own lane.

## v119/v120 — the connected-world sprint reverted, then six bugs found by sweeping rather than by looking

**v119 reverts the connected-world merge** (`b13587f`): no hop-in, no parked
fleet, no toy-track oval. The tree is byte-identical to v114 apart from the cache
name, which goes *forward* — the sprint shipped as v118, so reverting the name
too would have left every iPad holding the newer cached build for ever.

**v120 is six bug fixes, and the interesting part is how they were found.** Two of
the three reported bugs did not reproduce; the sweep written to look for them
found different, real ones.

- **Interchange ramp pillars stood on the New York runway.** The interchanges sit
  at a fraction along the road, and the road *starts beside the runway*, so 4.5%
  along it was still inside the runway's own length: concrete columns up to
  fifteen metres tall on the centreline, with a ramp deck two and a half metres
  over it. Moved to 0.16/0.78, which clears the runways *and* the ring corridor
  beyond each end — a 150 m ramp loop reaches the centreline from a long way off,
  and the approach is as much his road as the runway is.
- **Interchange ramps came down to road level on the carriageway.** Their loops
  are centred on the road, so the ends laid a 14 m concrete strip and a 1.2 m
  guardrail straight across a lane. They stay up on their pillars now.
- **The cross street's stop line, and the masts that go with it, were painted
  inside the motorway's outer lane.** `stopLine` was one number for all four
  approaches, but each has to stop clear of a *different* road: the cross street
  waits `highway.halfW` back, the motorway waits clear of the cross street.
- **Signal heads hung at 1.9 m over the carriageway** — below the roof of a 2.6 m
  car. The halo is what makes a lamp read at distance, not the box around it, so
  the head shrank and the mast grew. And the mast's height is measured from the
  road *under the head* now, not from the middle of the junction: on a slope
  those are metres apart, and a head that cleared everything at the centre hung
  at chest height twenty metres up the hill.
- **A junction was sited seventy metres before a tunnel portal**, putting a
  signal head across the approach to it. Junctions keep clear of a bore mouth now,
  the same way they keep clear of an interchange.
- **The tunnel lid self-shadowed into a black slab** beside the portal. The ground
  in this game does not receive shadows — `scene.js` switches that on per frame
  for the handful of chunks near him — and the lid is ground.

**Three invariants that were never stated, and so were never true on purpose**,
are now checks (`scripts/cleanup_checks.js`):

- *Exactly one of him.* Every path that spawns a vehicle — picker, respawn, three
  kinds of crash, eject, rover, spacewalk, carrier launch — leaves exactly one
  player vehicle, twenty times each. The player's model is tagged so this is a
  question rather than an argument. **The reported duplicate did not reproduce on
  any path.**
- *Nothing standing on a surface he uses.* Asked by geometry over all 1174 meshes
  in the world — per instance, and per triangle for merged meshes whose union box
  says nothing about where their pieces are — against both runways and the whole
  carriageway. A list of exclusions is a list someone has to remember to add to;
  a sweep is not. This is what found the pillars and the stop lines.
- *The helicopter can never be stuck.* Fifty point-to-go runs from random coastal
  and inland spots all arrive (worst 8.4 s), so **the old "stuck over land" report
  did not reproduce either** — which is exactly when to put a floor under it, and
  there was none. A target it is getting nowhere with is now let go after 14 s,
  the same rule the boat has.

624 checks.

---

## v114 — signals on the motorway, steering that answers, a chase you cannot crash out of, and a horn that is not a bus

**Six signalled crossroads on the main line**, on top of the six on the spurs.
Sited by the same measurement rule — never wet, never steep — plus three things
a motorway has that a spur has not: it must be a *ground* stretch (a signalled
crossroads on a viaduct is not a thing, and one inside a bore is less of one),
well clear of an interchange, and not on top of a junction already there. The
motorway keeps the long green and the cross street gets a short one, so he
sails through most of them and meets a red now and then.

**Both roads stop.** The cross street queues at its red, and so does the
motorway's own traffic — with one exception written into the code: a car that
would become a stationary wall in front of *him* clears the junction instead of
stopping. A finger held from New York to California has always been a crossing
without a single bang, and a queue on the carriageway would have ended that at
every junction. It is the same bend this codebase already puts in traffic to
keep him safe. Measured after: 269 s, zero off-road frames, zero crashes, 16
reds approached, 3 run, 29 traffic cars held at a line.

**The steering.** Diagnosed before touching anything, and it was not the
steering. Raw response was already 33 ms to visible yaw and a lane change in
under a second. What was wrong is that **the lane-keep outvoted him**: below the
old `override` threshold his command was *blended* with the assist, so at 30% of
stick he asked for 10°/s and the car turned the other way, and at 50% he lost
three quarters of it. The assist is never blended with him now — it yields on a
timer, out within 0.15 s of a steer, held out for half a second after he lets
go, then back over 0.45 s. His command always gets through whole.

Also: a small deadzone with the range rescaled past it; **full lock in 26% of
the screen width instead of 42%** (the car has its own drag range now, because
the aeroplanes' is tuned with him and is not to be touched); and the low-speed
turn rate *raised* rather than halved — a car turns tighter slowly, which is
what a junction and an exit need.

One thing I tried and took back out: a faster steering actuator. It measured
17 ms to visible yaw instead of 33 — one frame against two, nothing he can feel
— and it made the hands-off lane-keep overshoot enough to be captured by the
lake spur and driven into the lake. Both numbers beat the target; only one of
them keeps a coast-to-coast crossing clean.

**Crashing is not a way out of a chase.** It was, because the explosion branch
of the frame returns before `updateHighway` — so the police froze mid-bang and
the chase quietly ended. The lights and the police run in that branch now: the
sirens stay on while he is in pieces, and the moment he is back on the road they
re-form behind him and pick it straight up, with the chase clock never reset.
The give-up timer is a never-stuck backstop rather than a mechanic now, at 180
seconds — outrunning them is the win.

**The horn** was three wrong things at once: two sawtooth voices (every
harmonic, including a fat low one), a fundamental at 294 Hz, and `setTone`'s
80 ms smoothing giving it a swell and a long fade. It is 400 and 500 Hz
triangles with a whisper of square for the bite, a high-pass at 330 under them
so there is no low fundamental left at all, and an envelope of eight
milliseconds up and fifty down. A tap is 0.4 s. Held, it stays high and clean.

Frame time at a highway junction with a chase in frame: 2.04 ms against 1.90 ms
without it, and eight *fewer* draw calls — inside the noise (SwiftShader).

---

## v113 — traffic lights, and the chase you get for ignoring one

**Six junctions, on the surface roads and none on the open motorway.** The spurs
are the roads the car can actually leave the highway onto — the two airports, the
demolition site, the plains city, the desert and the harbour coast road — and
each one gets a crossroads: four three-lamp heads on masts, painted stop lines on
every approach, and a cross street with its own traffic. The seventh spur, the
one to the lake, gets nothing: it runs over water for its whole length, and the
placement is measured rather than assumed, so it declines rather than putting a
junction in a lake.

**A junction is a crossroads, not a light on a stick.** He stops at a red and a
stream of cars crosses in front of him — that is what a traffic light *is* to a
four-year-old, and it is the reason to wait made visible. The cross traffic
obeys its own signal and queues behind the line.

**Amber blinks before red.** Every set-piece in this game gets a wind-up and no
bang is ever unannounced; a junction is the same rule at junction scale, so a red
is never the first he knows of it.

**Lane-keep does not brake for a red, and that is deliberate.** Stopping is the
one decision out here that is his: finger off and he coasts to the line, finger
held and he goes through. Making the assist stop for him would turn the only
choice on the road into scenery.

**Running one is not a mistake.** It is a camera flash, a chirp, and then two
police cars out of a side road behind him with lights and sirens. They are
rubber-banded like the rival rocket and the rival jet-ski — their speed comes
from the gap, not from a throttle — so they are always about to catch him and
never quite do. **Three ways out, and he needs to be told none of them**: go
fast (their speed is capped below his top speed step, so holding it opens the
gap and they peel off with a last whoop), wait (after `maxChase` they give up
anyway), or crash (free, like every crash here).

**Being caught is a scene, not a penalty.** They angle in front and behind, the
lights strobe, a short blip, an officer waves from his window, the shared
countdown numerals run 3-2-1, and then they peel away and he drives off with the
engine still running. Ten seconds. No score, no message, and no delay he cannot
simply drive out of — he can pull away mid-scene and it ends.

**Nobody is ever hurt.** The officer is drawn in his seat and never leaves it, is
never a target, and nothing can happen to him — the astronaut's rule, not the
paper planes'. The *cars* crash, explode and reassemble like every other machine.

**The siren is ducked**, warm rather than harsh, and the engine and the ambient
bed stand down under it rather than it being the loudest thing on the mix — the
rule the engines already follow, applied to the one sound with an excuse to break
it. And the cop cars are never the same colour twice running, which is the space
programme's own never-twice draw (`eventpool.js`) borrowed for a livery. That
made a distinction worth having: a pool now declares whether it holds *events* —
which the three rules are about — or paint, which they are not.

610 checks.

---

## v112 — the harbour had the wrong ambience, and a CSS tier that had never applied

**A boat in the harbour was listening to an airport.** `currentBedName` asked
the vehicle about the car, the helicopter and the airliners, and then fell
through to `state.phase === "TAXI"` — which every surface vehicle writes on
every one of its frames as a way of saying "not flying". So a speedboat or a
yacht two thousand metres out to sea got the apron rumble, for the whole
session. The phase is the last question asked now, and only the aeroplane ever
reaches it. There is a `sea` bed: a wash with a slow swell in it.

That is the third time this particular lie has bitten — the car wash offering
itself to a boat in the lock, the car's solid test that never ran, and now this
— so the rule is written down: **ask the vehicle, and ask the phase last.**

Also gone: a `@media (max-height: 360px)` block that had never applied to
anything. The `max-height: 520px` block matches every screen it did and comes
after it, so it won every property. Left a note rather than a silence, because
the reason not to restore it is worth knowing: 48 px controls would fail the
harness's 56 px minimum, which is exactly why the surviving tier's own comment
stops at 58.

593 checks.

---

## v111 — the engine is two loops now, and the recordings are a drop-in

Every engine in the game was **one sawtooth oscillator**, shared by every
vehicle that was not the rocket, with the car, the speedboat and the yacht each
running a second oscillator of their own beside it. It is **two loops per
vehicle now — an idle loop and a high loop, crossfaded by how hard he is working
it** — and that is the model whether the loops are recordings or not.

The CC0 clips are not here yet. That is the point of building it this way: the
crossfade curve, the pitch travel, the per-view filtering, the idle wobble, the
doppler bend and the gain staging are the parts that take tuning against the
kid, and none of them depends on where the loops came from. So the graph is
real today, driven by loops `js/engines.js` synthesises to exactly the shape a
recording has to be — a harmonic stack with breath and a slow wander, rendered
so that every partial gets a whole number of cycles in the buffer and the loop
point is seamless by construction. A clip arriving replaces one buffer and
changes nothing else.

Seven voices: `prop`, `jet`, `airliner` (both airliners share it), `heli`,
`car`, `boat`, `yacht`. The rocket is not among them and never joins the
crossfade — a Merlin is not a throttle curve, and it keeps its own synthesised
bass.

**The engines are quieter.** `TUNE.audio.engines.master` is well under what the
old oscillator ran at, because an engine is the floor the events happen over,
not a thing competing with them — the horn, the ships' horns, the bells and the
fireworks all have to come through it without him having to turn it up. In the
cockpit the voice is muffled and quieter still, and the wind and tyre bed comes
*up* to fill the room, which is what being inside a cabin actually sounds like.
In chase it is open and full. A held idle wanders rather than droning, because
a drone is the thing he stops hearing and then only hears when it goes.

**How a recording arrives**: two seamless files in `cockpit/audio/engines/` —
`<key>-idle.m4a` and `<key>-high.m4a` — and the key added to
`audio/engines/index.json`. A manifest rather than a probe on purpose: asking
for a clip that is not there to find out whether it is there costs a console
404 for every voice on every launch. `cockpit/audio/engines/README.md` says what
the clips have to be.

The six new checks assert the *model*, not the sound, so they are the same
assertions when the loops are real: the crossfade actually crosses, the pitch
travels and stays modest, the cockpit is the same voice filtered rather than a
second one, the idle never sits still, and the rocket is not in the system.
They read the model's decisions rather than the live AudioParams — every
parameter is a `setTargetAtTime` ramp on the audio clock, and the harness runs
twelve seconds of game in a sixth of a real one, so the live values there are
always mid-ramp and say nothing.

Gone with it: `engineFreqIdle`, `engineFreqMax`, `engineGainIdle`,
`engineGainMax`, `engineFilterFreq`, `engineLfoRate`, `car.whineHz`,
`speedboat.engineHz`, `yacht.engineHz`, and the three per-vehicle engine tones.

---

## v110 — one event mechanism, two policies, and the three rules checked by machine

"It may never be required, it may never block, and it may never take anything
away" was a comment at the top of `events.js`, and the same comment again at the
top of `seaevents.js`. Fourteen events across two pools, and the rules were
enforced by whoever remembered them.

They are a **registry** now. Every event is a member of a pool, every pool
declares its **policy**, and there are exactly two policies because there are
exactly two questions:

- **"once"** — one member is drawn per occasion and never the same one twice
  running, the draw remembered across reloads so a relaunch cannot repeat it. It
  stages when its own moment arrives, and if that moment never comes, nothing
  happened this flight. *The space programme, one event per rocket launch.*
- **"standing"** — every member is always eligible and runs its own clock,
  re-arming after it finishes, so several can be going at once. *The harbour,
  where eight things are always about to happen.*

The events keep their own bodies exactly where they were. What moved is the
selection policy, the re-arm clock — which had been written five slightly
different ways across the eight harbour events, some counting up and some down
— and the thing that makes it worth having at all: **one way to force any event
in any pool.** Before this the harness had to know that the whale hides behind
`sea.whale.next`, the submarine behind `sea.sub.next` and a space event behind
`eventsForce`, so the three rules could only ever be spot-checked on whichever
events someone had remembered.

So now `scripts/event_pool_checks.js` walks the whole registry, forces each of
the fourteen to happen on its own, and asserts all three: the solid count never
rises (nothing an event puts in the world is a wall he can be shut behind), no
`flags.*` counter ever goes backwards, no control he had goes away, and the
picker still offers the same cards. An event *may* bring its own contextual
button and take it back — the meteor shower's cannon does — so the registry
records which button belongs to which event, and the audit can tell that apart
from taking one of his.

Also asserted: 240 consecutive draws with no repeat, every kind reached, the
last draw written down; and a rocket flight that draws nothing at all is still a
complete flight.

587 checks.

---

## v109 — the road bugs: nothing stands in it, everything in it is solid, and the tunnel exists

Three bugs, and the second one is the reason for the other two.

**Nothing the car drove at was solid, and never had been.** `resolveSolidWalls`
opened with `if (state.phase !== "AIRBORNE" && state.phase !== "CLIMB_AWAY")
return;` — and `updateCar` writes `state.phase = "TAXI"` at the top of every one
of its frames as a way of saying "not flying". So the car's call to it returned
on the first line, every frame, for the whole life of the coast road. That is
why buildings could be driven through, and it is why the harness check that
asserted "a hands-off crossing registers zero wall hits" had been passing: zero
was the only number that function could produce. It asks `vehSolid()` now — the
vehicle's own question, on the contract, like `vehParked()` before it — and a
wall at speed is a bang and a free reassemble, a wall at a crawl a shove.

**Buildings stood in the carriageway** because nothing ever kept them out.
`inCorridor` in `scenery.js`, the one test that holds streamed scenery away from
places vehicles go, knew about the two airports and nothing else. The road now
claims its own ground as it is built — the carriageway, every exit spur, every
interchange ramp and the harbour coast road — and `TUNE.highway.clearHalf` keeps
everything streamed off it. A crossing from New York to California passes about
thirteen hundred streamed solids and not one of them is in the road.

**The mountain tunnel did not exist.** The surveyor classified 800 m of route as
a bore and the builder laid a concrete lining along it, and nothing ever took the
mountain out of the way — so the road dived into solid rock with a buried pipe in
it. A heightfield cannot have a hole punched through it, so the mountain is now
cut down to the road along the bore (`hwyBoreCut`, which `terrainEff` calls, so
the ground, the scenery placement and the spawns all agree) and the cut is lidded
with the material that was removed, sampled from the uncut hillside and coloured
by the terrain's own rule. From outside it is the same mountain. It is twin
bores, one per carriageway: a single tube wide enough for a divided highway is
52 m across with its crown 37 m over the road — taller than the hill it is
supposed to be inside, which is why the first cut of it came out of the hillside
like a dropped pipe. Two 12 m bores fit. Each end has a headwall with two arches,
a centre pier and four lamps, and the lining is lit, with a receding line of
crown lamps that tells him there is a way through long before the far end is
visible. The chase camera ducks under the roof on the way in.

**And the freight train ran down the motorway.** Not a crossing — the line was
laid along x = 340 and so is the highway, and the track was inside the
carriageway for fourteen hundred metres of its two-kilometre span. Nothing had
ever noticed, because nothing could hit it. The day the car became solid a
hands-off crossing hit the 3:15 freight five times. The line has moved, by
measurement rather than by eye: a hundred metres clear of the carriageway at its
nearest, a hundred and ninety clear of every exit spur, and — unlike the old
alignment, which forded a lake — dry the whole way.

**Also**: the drawbridge towers were one solid box from the sea bed to the top of
the counterweight house, sealing the opening the road drives through, so the only
way across by land became a wall the moment the car was solid. They are a pier
below the deck and a pair of legs either side of the carriageway above it now,
which is what they look like. The boat still cannot pass.

Frame time in the bore is *lower* than on the open road beside it (356 draw calls
against 426). 583 checks, twelve of them new.

---

## v108 — the layout check that had never seen a tall screen

**The slot check ran three viewports, all of them landscape.** That is the
answer to why the button system did not catch a clash on a portrait iPad: it
was never asked. It runs six now, three of them portrait, every vehicle at rest
*and* with its controls held.

Adding that found a bug older than the button system. **The home arrow lay
across the camera button at 768×1024**, and would have on any tall screen. The
arrow rides a ring around the middle of the display, and on a tall screen that
ring passes straight through the top-left pair. Its bearing is the entire
message and its distance from the middle carries nothing, so it now walks
inwards along its own bearing until it is clear of every control rather than
taking itself away. It was also built as a 0 × 0 anchor with the arrow hanging
off it, so `translate(-50%,-50%)` moved nothing and the rotation swung the arrow
about its corner instead of turning it in place — which is why the first attempt
to clear it cleared a rectangle eleven pixels from where the arrow actually was.
The anchor shrink-wraps the arrow now.

**Two things the matrix was measuring wrongly.** `#alarm` is `inset: 0` — a
transparent full-screen box holding an edge vignette and a triangle — so
measuring its own rectangle said the alarm covers every button on the screen.
True, and no use. It descends to what actually paints now, and never counts a
full-bleed transparent container as coverage. And **the pressed states are in
the matrix**, but not by absolute paint reach: every `.roundBtn` carries a
resting drop shadow with more reach than the gap between slots, so that answer
is "every stacked pair overlaps, and always has", which is equally true and
equally useless. What it measures is what a press *adds* over its own resting
state — the helicopter pair's cyan halo, the horn's yellow glow.

571 checks.

---

## v107 — the airliners were pointing the wrong way, and the reticle sat on a button

**Both new airliners were misoriented, and for two different reasons.** The A350
was nose-first into the chase camera; the 777 was sideways across the runway.

The 90° error is the interesting one. `modelPrepare` decided which way round a
model was with `size.x > size.z` — "the long axis is the fuselage". On an
airliner that is a coin flip: a 777 is 63.7 m long with a 60.9 m span, an A350
66.8 m with 64.8 m. Centimetres decided it, and it put one of them across the
runway. The rig's taper test was no better — it called the 777's nose end 0.76 m
wide, which is a nose-cone tip rather than a twenty-metre tailplane, because that
file is 38 separate nodes and the sample found the wrong one.

So the axis is **measured** now, from three facts true of every aeroplane: the
highest part of the model is the fin and it is at the back; wings sweep back, so
the tips sit behind the root; the engines hang below the wing ahead of the fin.
All three must agree or the code falls back rather than picking one — a wrong
answer here points an aeroplane backwards down a runway.

**And they were more than twice the size of the bodies they replaced.** `length`
was set to the real aeroplane's, but these are drop-in bodies and the hand-built
airliner is 31.5 m long in this world. At 66.8 m the chase camera, which sits 30 ×
the vehicle's size behind, ended up inside its own tail. Matched to the box it
replaces, the vertical offset lands within 0.1 m of the built body's.

**Ten new orientation checks** that cannot lie the way the taper test did, because
they do not ask about the file — they ask about the aeroplane standing in the
world. Fin behind the centroid along the runway heading in both views; after
three seconds of throttle the nose leads along the direction it is actually
*travelling*; and for a wide-body, span across the heading exceeds span along it,
which is the 90° error the bounding box could not see. Applied to the prop and
the fighter too, as the regression the imports earned.

**The reticle was sitting on a button.** The slot-clash detector only ever looked
at buttons, so a HUD indicator drawn on top of a control was invisible to it —
which is exactly what was happening: on the helicopter the aim marker landed on
the speed stepper, a reticle over a control, at every viewport tested. Detection
now has three independent halves — geometric overlap between controls, the
declared slot table, and **obstruction**, a HUD element over a control — and none
subsumes the others. The marker itself now takes itself away while it would cover
a control and returns the moment it would not, because readability beats the
effect.

---

## v106 — a real A350 and a real 777, with their liveries, and one fewer plane

**Two imported airliner bodies**, replacing the hand-built ones for
`airlinerDelta` and `airlinerEmirates`. The prop and the fighter are untouched.
These are drop-in bodies and nothing else moved: the collision box, the spawn
origin, `gearHeight` and the interior camera anchor all come from
`TUNE.vehicles`, and the vehicle baseline confirms all sixty recorded numbers
across ten vehicles are unchanged.

**The liveries are the whole point and they are kept.** Everything the model
pipeline had done until now bakes materials to a six-colour palette and throws
every texture away, because a Model Y and an F-35 are shapes he recognises. An
airliner is not: a grey A350 and a grey 777 are the same aeroplane to a
four-year-old, and he recognises them by the *tail*. So these take a different
path — materials and textures kept, the node hierarchy kept (no `flatten`, no
`join`, so the landing gear stays its own node), normals and tangents stripped
but UVs kept, and the textures resized and re-encoded instead. The A350 went from
10 MB to 0.72 MB and the 777 from 0.6 MB to 0.25 MB, with "DELTA" still legible
down the fuselage and the Emirates wordmark still gold.

**The gear retracts now**, on these two only. An imported body never got handed a
gear group, so the fighter's wheels have always stayed down — that is its
existing behaviour and it stays. A model whose tuning entry asks
(`gearFromWheels`) gets its wheel groups gathered and handed to the same
retract the built bodies use.

**And the rig's taper test lied once.** It decides which end of a raw file is the
nose by measuring which end is blunt, and it reported the 777's nose end as 0.76 m
wide — a nose-cone tip, not a twenty-metre tailplane, because that file is 38
separate nodes and the sample found the wrong one. With the yaw it recommended,
the 777 flew backwards, nose pointing the opposite way to the A350 parked beside
it. The renders settled it: both need the half turn. Look at the picture, not the
number.

**`airlinerJetblue` is gone** — its card, its tuning entries and livery colours,
its audio keys, its harness references. The picker is a clean five-by-two grid
with nothing off-screen at either viewport. A saved choice of the retired
aeroplane falls back to the Delta rather than dropping him on the picker.

---

## v105 — the refactor: one vehicle contract, one button system

No behaviour change anywhere in this one. It is the cleanup the last few releases
earned, gated by a new characterization harness that records what every vehicle
actually does and refuses to let any of it move.

**A vehicle contract** (`vehicles.js`). One table says, for whatever he is in: how
it updates, where its cameras sit, whether it is parked, and where it comes back
from a bang. Those four questions used to be four `if (state.vp.boat) … else if
(state.vp.car) …` chains spread over three files *in three different orders*.
A mode is a vehicle here — the rocket is also the rover, the astronaut and the
Mars drone — and the resolution order is the one safe one, with the yacht asked
about before the boat because a yacht *is* a boat.

**One contextual-button system** (`buttons.js`). Every button declares its slot
and its `when()`; one pass a frame computes all of them from scratch. Visibility
used to be decided at forty-six sites in twelve files, and sixteen of those were
pure suppression — calls whose only job was to put away a button some *other*
vehicle had left up. That is a chase, not a rule, and its misses are this game's
bug history. The slot-collision check is now part of the system rather than
bolted onto the harness.

**The picker finally asks an honest question.** It and the car wash both tested
`phase === "TAXI" && speed === 0` — an aeroplane's idea of parked, which a
stationary *boat* satisfies exactly. That is how the wash came to offer itself to
a boat sitting in the harbour lock. Both ask the vehicle now.

**Written state semantics.** `state.js`'s header says what each shared field means
per vehicle — `state.y` is a waterline for a boat and meaningless for the rover —
and a harness check enforces what it can. `mergeBoxes` moved out of `car.js`, so
nothing has to load after a car to build a harbour. Dead code and four orphan
tuning keys gone. CLAUDE.md is back under 150 lines with the contract in it.

Deliberately **not** done: removing the `phase = "TAXI"` assignments themselves.
That field is read at sixty-six sites across twenty-four files and several key
real behaviour off it, so migrating them is a change of its own rather than a
detail of this one.

---

## v104 — the car comes back where it crashed

Crash the car and it did not come back where it crashed. It came back wherever
the last **aeroplane** crashed.

Every vehicle's reassembly begins by teleporting to one shared "safe spot", and
only the aeroplane ever writes it. The boat has always kept its own crash
position, which is why it comes back exactly where it hit. The car never did, so
it inherited the plane's — and then snapped to the road nearest *that*. Fly
first, then drive, then hit something, and he reappeared kilometres down the
coast road at the other end of the flight he had taken earlier. Measured: a
crash at z=3453 put him back at z=−3999 one time and z=+5088 the next, entirely
according to a leftover number. He now comes back within a metre of where he hit,
still pointing the way he was going.

It was found by the new vehicle characterization gate — sixty checks that record
what each of the ten vehicles actually does (spawn, ground height, control
response, both camera anchors, buttons, and where a bang puts it back) and then
refuse to let any of it move. It exists for the refactor that follows, but it
earned its keep before that started: this is exactly the duplication it was
built to watch, showing up as a bug in one of the four hand-written copies of
crash-and-reassemble.

---

## v103 — three more things at sea

The harbour is the third place he can lose a whole session in, after the toy
world and the space programme, and five things to find out there was not enough.
The pool goes to eight. All three of the new ones obey the same rules the first
five do — never required, never blocking, never takes anything away — and none
of them is announced on the HUD.

**A seaplane** comes in over the breakwater, puts down on the water in a sheet of
spray, taxis, turns, and opens up and goes again. The touchdown is its one hero
effect, and its engine is audible from a long way out, so it is never something
that simply appears.

**A submarine** boils the water first — the wind-up, because nothing this big
arrives in this game without announcing itself — then comes up out of it with the
sea sheeting off her casing and a klaxon, runs on the surface for a while, and
goes down again.

**A fireboat** lies moored off the terminal and every so often puts on a display:
a horn, the monitors elevate, and three arcs of water go over the harbour. It is
the water cannon's language, which he already knows from the speedboat, done by
something else and much bigger. There is nothing to aim, nothing to press and
nothing to miss.

**And the harness caught a bug that had been shipped twice.** Chasing an
order-dependent failure turned up something worse underneath it: the speedboat
was sailing clean through the container ship at forty knots without a bang. The
crash debounce read `performance.now() - lastCrash < 900` against a `lastCrash`
that starts at zero — so for the first nine hundred milliseconds of the page's
life the number it compared was *the age of the page*, and neither the boat nor
the car could crash into anything at all. Under the harness, which runs twelve
simulated seconds in about a sixth of a real one, they could never crash. The
check that existed to catch precisely this stayed green because it read the
crash counter outright and saw a bang left behind by an earlier check on the
same page. Both debounces are countdowns the frame drives now, which is what
CLAUDE.md's rule about not timing game code off real time is for, and the check
reads deltas.

One consequence worth knowing: with the car able to crash in the harness at last,
holding a finger down at the car's TOP speed step turns out to hit traffic about
once a minute. That is by design — hitting traffic is a bang and a free
reassemble, and has its own check — but it is the honest price of the fastest
step, and worth a look on the iPad before deciding whether traffic should move
along for him.

All three are **machines and all three are `noSolid`**, like the ferry and the
road traffic. They move, so a solid one could wander into his path and become a
wall between him and somewhere — which is "blocking", and forbidden by accident
rather than by design.

Two things the renders caught. The fireboat's first version drew its arcs from
the **shared puff pool** at three hundred and eighty a second — into a pool of
sixty-four. It would have starved every splash in the harbour and strobed its own
arcs; it has its own instanced mesh now, one draw call, owing nothing to anybody.
And those arcs came out **grey**: Lambert-shaded droplets at two hundred metres
read as smoke, which is the exact complaint the speedboat's wake earned. Water
thrown into California sunshine is the brightest thing in the shot, so they are
unlit white now. The seaplane grew from fourteen metres to twenty for the same
reason — at fourteen it was a speck against the breakwater, and everything else
out there can be seen from the far side of the harbour.

---

## v102 — a lock, and a dock six metres above the harbour

**A lock with one water level is not a lock, it is a gate.** This game has one
sea plane, so rather than assert a difference that is not there, the far side of
this one is a new place: an impounded dock cut into the headland north of the
harbour and held six metres up, whose only way in or out by water is the
chamber. The lift is then honestly earned — and being six metres up is its own
payoff, because from in there he can see out over the spit to the sea.

**The second water level does not break the rule; it generalises it.** CLAUDE.md
says water is `terrainEff < waterLevel` and nothing else, and the reason is that
water defined in two places drifts apart from the ground under it. So there is
still exactly one answer to "how high is the water here" — `seaLevelAt` in
terrain.js — it just takes a position now, and `lockLevelAt` is the only thing
that ever gives it a different one. Everything that floats asks it. The open sea,
the rockets and the ambient beds keep using the constant, because for them it is
the same number everywhere.

**The ground does the rest, and the order matters** the way it does for the
harbour. The rim is raised first, then the two floors are cut back through it to
*different* depths: the dock's floor is left standing **above** the global sea,
so the world's own water plane never appears in it and the only thing filling it
is the dock's own surface — if the lock never ran, it would simply be a dry
basin. The chamber's floor goes **below** the global sea, because it has to hold
water at both heights. Ring the dock at three hundred metres and there is not
one point below sea level that is not the chamber.

**The loop is every other set-piece's loop.** A giant obvious thing (a fifty-metre
gap in a wall, with red beacons), one contextual button that exists only when he
is actually in the chamber, a visible wind-up (bells, beacons and the shared
countdown numerals), a huge payoff — the water and his whole boat rise together,
and a new place opens — and a free reset. The gates open themselves as he comes
up to them, so he never has to aim at a shut one.

**Never stuck, and never the way anywhere.** Sitting in the chamber doing nothing
re-opens the gate he came in by, so there is no way to be shut in; the harbour
mouth under the drawbridge is still wide open and still the way to sea; and
nothing about the lock can be scored, required or lost. The chamber is fifty
metres wide and a hundred and forty long — five of the yacht's beams and nearly
three of her lengths — which is absurd for a real lock and exactly right for a
four-year-old lining a ship up on a gap. Both boats lock through.

**And a contextual button that had no business being there.** Building this
found the car wash offering itself to a boat sitting in the harbour lock two
kilometres away: its only conditions were "parked and still", which a boat in a
chamber satisfies exactly, and pressing it would have dragged the boat back to
the airport. Every other contextual button in the game is gated on a radius, and
now so is that one.

---

## v101 — a way back to the menu from anywhere, and four bugs that needed a long session to find

**The menu button.** A small icon in the dash corner, the mirror of eject, and
the one control that is up in every state the game has: flying, driving, on the
Moon, out on a spacewalk, mid-bang. The picker already had a button, but it
shares the top-left slot with the go button and so was only allowed to appear
where the go button could not — parked, still, at home. This one has its own
slot, so that restriction does not apply to it, and it works from everywhere.

It is allowed to be that blunt because nothing is ever taken away: every route
out of the picker ends in a fresh spawn, and a relaunch restores the vehicle,
the direction and the destination he had. It unwinds the mode first rather than
trusting `applyVehicle` to do it — that only resets the rover and the astronaut
when the vehicle he picks *next* is not a rocket, so picking the rocket again
while on a spacewalk would have carried the spacewalk into the launch. And it
always opens on the vehicles.

**Four bugs from the audit**, none of which show up in a short sitting.

*Tones followed him between vehicles.* Every sustained tone is driven once a
frame by the one vehicle that owns it, so switching vehicle simply stops the
updates and leaves the oscillator running at whatever gain it had. The boat's
three were being silenced by hand; the car's whine and tyre roar and the yacht's
diesel and hull were not, so they followed him into the next vehicle and sat
under everything for the rest of the session. All of them are silenced on every
switch now, which cannot rot the way a hand-written list of three did.

*The rover's throttle button was an accident.* `updateRocket` set it below the
rover and astronaut early returns, so the only reason either had a throttle at
all was that the capsule happened to leave one up on the previous frame — one
changed path away from a rover he cannot drive.

*`wakePuff` always sacrificed the same puff.* With the pool full it fell back to
index 0 every time, so that one puff was overwritten several times a frame and
strobed out of existence mid-fade while the other sixty-three lived normally.

*Satellites and carrier jets leaked GPU memory.* Both build fresh geometry per
instance and were culled with `scene.remove` alone, which frees the JavaScript
object and leaves the vertex buffers on the card. Both dispose now — and only
what they actually own: the jets' materials come from `lam()`, which caches by
colour and hands the same material to half the world.

*And some per-frame rubbish.* The rover's boulder roll, the astronaut's
orientation and the ejection seat's rotor fold were each building fresh vectors
every frame — the kind of thing that turns into a visible hitch on an iPad much
later, when the collector finally comes for it.

---

## v100 — one speed control on everything, a horn for the car, and the smoke is gone

**The smoke off the speedboat.** There was never an exhaust: what looked like
one was the boat's *rooster tail*, a white ball a few metres astern that climbed
nine metres a second and grew to five metres across. The chase camera sits
twenty-two metres astern and eight metres up, looking forward — so it went up
through the middle of the shot and stayed there, reading as an engine on fire
rather than as water, and hiding the thing he was steering. It is gone. So is
the climb on the side wake, which was rising seven metres a second at full plane
for the same reason and with the same result; spray now hugs the water, which is
what spray does. What replaces the plume is deliberately almost nothing — one
faint wisp at the transom while he is idling, below both sightlines, and nothing
at all above `TUNE.boat.plumeMaxSpeed`, which is the speed at which he is
actually looking where he is going. The yacht gets the same wisp on the same
terms. She also stopped flooding the shared puff pool: four puffs every tenth of
a second living two seconds wanted seventy-odd of the sixty-four that exist, so
she was recycling her own mid-fade and starving every other splash in the
harbour — the whale, the jet-ski, the droneship.

Looking at it is what finished the job. A puff grows to 2.2x its size, so the
boat's wake was six-metre balls thrown nine metres in front of a lens that sits
twenty-two metres back: their *centres* projected below the frame, which is why
a check on how high they climbed went green while the screenshot showed the boat
hidden behind a white wall. The yacht was worse — her bow wave comes off
twenty-six metres *ahead* of centre and the wheelhouse camera sits six metres
abaft it, so twenty ten-metre balls stood dead ahead and turned the whole bridge
view into fog. Both wakes are now half the size and thrown much wider, off the
shoulders and quarters where they still say "this is fast" and "this is fifty
metres of ship" without standing in front of either. The harness check was
rewritten to match: it takes the camera's sightline and asks whether any puff's
sphere actually intersects it in front of the hull, which is what a screenshot
shows and what the old height test could not see.

**Speed steps on everything but the rocket.** The pair of buttons the plane has
always had now means the same thing on the car, the speedboat, the yacht, the
helicopter, the rover, the Mars drone, the airliners, the prop and the fighter.
Each vehicle has its own range in `TUNE.<vehicle>.speedSteps` — multipliers on
its own cruise, so a step reads as "much faster than usual" rather than a number
he cannot read — and the top step is a genuine one, because at their defaults
these things plodded. The step multiplies the speed the model is *aiming* for
and the cap, and never the `speed / cruise` ratios underneath, so at the top step
the boat sounds pegged and throws its biggest wake instead of looking identical
to cruise. Point-to-go vehicles keep their easing exactly: only the cruise half
of `Math.min(cruise, distance × approach)` is scaled, so the helicopter and the
drone still slow into the spot he touched. Lane keep still holds the road at the
top step — `lookAhead` is a time, so the aim point slides further ahead as he
speeds up. A fresh vehicle starts at cruise; each one then remembers its own step
for the session and forgets it on reload.

The control had to move to do this. It used to live in the bottom-right ladder,
which the helicopter's altitude pair and the rover's inherited throttle already
own — leaving it there would have given it a different position on three
vehicles, which is the one thing a control he learns once must not do. It is now
top-right, under the view button, on every vehicle. The helicopter is the
exception the screen forces: a side of the screen holds four button slots and it
already spends three on view, up and down, and its altitude buttons are the
biggest controls in the game on purpose. There, and only there, it is a single
button that steps up and wraps, with chevrons saying which step he is on.

**A horn for the car.** The car's drag-up is already the launch burst, so the
horn takes the contextual control it has never had — a small icon beside eject
rather than a round slot button, because the round slots are for things that
only exist somewhere and a horn is a thing he can always do. Tap plays the
two-tone once; holding sustains it. It is answered: traffic honks back some of
the time, the yacht and the cruise ship answer from the harbour spur where he is
close enough to hear them across the water, and honking near the drawbridge
brings its bells and beacons on early. None of those blocks anything or is ever
required — honking can never *open* the bridge, because a bridge that opens when
he honks is one he can strand himself behind on his own road.

---

## v99 — five things to do at sea, and none of them can be lost

**BOATS, stage 3.** The water out past the harbour mouth has things in it now,
and every one of them obeys the rules the space events obey: never required,
never blocking, never takes anything away.

A **rival jet-ski** comes past him from astern in the buoy channel and races. It
is rubber-banded exactly like the rival rocket — its speed comes from the gap
between them and never from a throttle of its own — so it noses ahead, drops
back, and is still alongside whether he is flat out or barely moving. There is
no finish line, no winner, and no counter anywhere that could go up or down.

A **whale** breaches a few hundred metres off, on its own timetable, announced by
its blow. It is the only living thing out there and it follows the astronaut's
rule rather than the paper planes': not a target, not solid, not shatterable, in
no solid list at all. He drives straight through one and it is simply there.

The **carrier's wake** rolls past as a wall of white water when he gets close
under her, and rocks whatever he is in — with the carrier's own jets going off
her second catapult overhead while it happens.

A **cruise ship** announces herself with a horn from over the horizon before
anything is visible at all, comes in through the breakwater gap with the harbour
tug on her quarter, berths in the inner harbour, blasts her horn again, and goes
away — so there is always another one coming. The yacht's horn answers hers.

And the **gantry cranes will load the yacht**: honk under one and a container
comes down onto her foredeck with a thump, she carries it wherever she goes, and
honking again lifts it off. A vehicle inside a vehicle again, for the price of a
box. Out in the harbour a honk is only a honk.

**Night.** There is no weather button and there is not going to be one — the sky
moods live in code — so this is everything out here reading `state.nightF`: the
lighthouse beam brightens, the drawbridge beacons show, and the cruise ship's
five hundred windows come up.

**Two things it got wrong first.** The crane was asked about from the quay its
legs stand on rather than from where its boom reaches, so a ship parked correctly
under the hook was out of range and a ship in range was parked on the quay. And
the cruise ship berthed on the container quay, which put her bow through the ship
already tied up there.

Harness 449/449, 10 of them new — including one that drives the boat straight
through a breaching whale and asserts that nothing happens.

## v98 — a fifty-metre yacht, and a drawbridge that lifts for her

**BOATS, stage 2.** The yacht is in the harbour, on her own wall on the west
side, and everything about her is weight: slow away, slow to turn, a long time
to stop, and a bow wave you can see from the shore. Drag up is not a burst — a
ship this size has none to give — it is the **horn**, deep and long, and the
ferry, the tug and anything else afloat within earshot answer it. Finger off for
three seconds at rest and the anchor goes down with a chain roar and a splash;
a finger back on hauls it up. Nothing is unlocked by any of it.

**Her one boat-only thing is that she is a place.** There is a helipad on her
stern in the same amber-ring language every landing place in this game uses, and
the helicopter can put down on it *while she is under way* — touching her
anywhere in point-to-go aims at the pad rather than at the piece of hull he
touched, the aim then follows her, and once he is down she carries him. And
there is a garage in her transom: alongside her in the speedboat one button
appears, the door swings down into a ramp, the boat goes in and he finds himself
driving the ship with his boat aboard. The same button lets it out again.

**The drawbridge is hers.** Bells and red beacons wind up while she is still four
hundred metres off, the two leaves lift, the traffic on the coast road stops and
queues, she sails under the raised road, and the spans come down behind her on
their own with a thump. The speedboat fits under without it opening at all — the
lift belongs to the ship.

**Three things the build got wrong first.** Her berth was in the marina, and
fifty-two metres does not fit in a marina: laid alongside the big pier she
overlapped both it and the main walkway and spent her maiden voyage being shoved
gently back and forth between them. She now has her own wall, which is what real
ports do and for exactly this reason. Her shallow-water avoidance — the thing
that means she cannot beach — worked perfectly and turned her away from the only
way out, so she sailed up and down the basin for ever politely refusing the gap
she was aimed at; it now stands down when she is lined up on the mouth, because
a channel is shallow water on both sides on purpose. And the helicopter's aim
raycast was tested against stale world matrices, so it hit wherever she had last
been *drawn* — the same trap the car's centre-screen tap documents.

Her wheelhouse has a wheel that turns and a radar that sweeps: rings, a sweep and
contacts, which is a picture of where things are and never a readout. Zero text
anywhere, as always.

Harness 13 new checks, all behavioural: the pad is not proved by the helicopter
reaching it but by driving her three hundred metres afterwards and finding him
still on it.

## v97 — a harbour on the Pacific, and a speedboat to take out of it

**BOATS, stage 1.** There is a port at the California end now, and a speedboat
in it. The harbour is a real one rather than a backdrop: a dredged basin behind a
barrier spit, with a container terminal whose two gantry cranes move boxes on and
off a ship for ever, a marina of a dozen moored boats, a fuel dock, a ferry on a
loop, a tug idling, an armoured breakwater with a lighthouse whose beam sweeps
day and night, a floating ski jump in the outer harbour, and a buoyed channel out
past the burning rig toward the carrier. The coast road crosses the harbour mouth
on a drawbridge, and the car can drive out there and over it.

The speedboat is the car's controls on water and nothing new to learn: finger
down goes, left and right steer, drag up is a burst that lifts the bow and throws
a rooster tail. It planes, it banks *into* its turns rather than out of them like
the car, it slams over the ramp and slaps down in a burst of spray, and it
explodes for free against the breakwater, the ferry or the container ship and
reassembles on the water facing out. **Its one boat-only thing is the water
cannon**: within a couple of hundred metres of the burning rig one button appears
in the helicopter bucket's slot, and holding it throws an arc of water over the
platform. It is pointing, not timing — aim the bow at the fire and hold; aim it
away and nothing happens however long he holds. Three sheets put the fire out,
which is exactly what three bucket drops do, because both call the same code.

**Where it is, and why it is not where the brief said.** The brief asked for the
harbour "at the existing harbour depression". That depression is at the *New
York* end, under the suspension bridges, and everything this harbour is for is
Californian — the rig the cannon fights, the carrier the channel runs past. So it
is built at the California end, east of the airport (its flatten mask reaches
x = ±550 and would have pulled the dredging back up to runway height), and the
New York depression is untouched.

**Three bugs found by building it.** A beached hull searched one ring at 22 m for
water and, driven a hundred metres up the shingle, found nothing but sand and sat
there for ever — the rings now widen until they find water, and a hull that is
somehow nowhere near any goes home to its berth by itself. A boat crash
reassembled at `safePos`, which only the aeroplane wall solver ever writes, so it
came back in the middle of the continent; it now remembers where it blew up. And
an imported hull's lowest point is its *propellers*, not its keel, so sitting
"the bottom" on the waterline left the whole boat standing clear of the sea on
its drives.

**The picker opened on the wrong screen.** Reported: "when the game loads it goes
to the rocket selection stuff". A saved rocket made the relaunch skip the vehicle
screen and open straight on the destination cards — two planets and a space
station — with the way back to the vehicles sitting underneath them. Whatever he
had been flying last, the first thing he saw was a question about space. A
relaunch still restores the vehicle, the direction and the destination, and the
card he used last is lit, but it always opens on the vehicles now.

Both hulls are third-party models put through the same pipeline as the car and
the jet, with one difference: neither file *names* anything, so they are baked to
the palette by **colour** instead. The speedboat carries its colours in
forty-three base colour factors; the yacht is one material with a 4096-square
texture doing all the work, so that texture is sampled once per triangle at the
UV centroid and the mesh is split into one primitive per palette bucket. The
speedboat's only two textures were a wordmark decal down each flank, and this
game renders no words: they are gone.

## v96 — the jet climbed with its nose pointing at the ground

Reported as "when you drag the finger down the plane descends with the nose up,
and vice versa", on the fighter. It was real, it was mine, and it shipped in v92.

`buildVehicleModel` sets `rotation.order = "YXZ"` on the body it builds, on its
last line. The early return added for imported models jumped straight over that,
so the car and the fighter kept three.js's default XYZ — which applies pitch
about the **world** x axis rather than the aeroplane's own. Flying north the jet
looked right; at ninety degrees it stayed flat however hard he pulled; flying
south it was exactly inverted, climbing with its nose pointed at the ground. The
flight model was never wrong for a moment. Only the body being drawn was.

Every check the game had flew at heading zero, which is the single heading where
this looks correct — the same shape of hole as the rover that steered backwards
under a green harness. The new check measures the **drawn** body at eight
headings: where the nose really is in the world against where the tail really is,
climbing and diving, for the prop, the jet and an airliner. The car is checked
the same way on its roll, since it shares the three angles and had the same bug.

## v95 — an ejection seat in the car, a lit engine on the jet, and a cartoon on the screen

**The car ejects.** It always had the button; pressing it did nothing, because
`ejectStart` looks the vehicle up in `TUNE.eject.families` and there was no `car`
entry, so it returned false and said nothing. There is one now, and the seat
fires up through the roof panel on a rocket like a fighter's, floats down under
the canopy and puts him back in the driver's seat. The `roof` clearance is large
(5.9) because it is measured from the model's origin, and the car's model sits a
whole `gearHeight` below its reference point — the same offset that once buried
the whole car in the road.

Ejecting also had to put the cabin away by hand: the frame loop hands straight to
`updateEjection`, so `carCamera` never runs again and the dashboard would have
stayed standing in the road underneath the rescue.

**The fighter's engine burns.** The nozzle is found by geometry, like the car's
wheels: the rearmost point on the model's own centreline. That window has to be
tight — at first it was wide enough to admit the horizontal stabilators, which
reach 1.6 m further aft than the exhaust does, and the burner came out glowing on
the tailplane root. Nothing on the true centreline goes past the nozzle, which is
what makes the test mean anything. The harness now checks *where* the plume is,
not just that there is one.

The flame is layered and the outer cones are **not** additive. Additive blending
can only ever add light, and against this game's bright sky an orange plume came
out as a white smear — the sky is already near the top of the range and there is
nowhere left to go. Normally-blended translucent cones can be warmer than what is
behind them; the hot core, the shock diamonds and the nozzle glow stay additive,
because those really are light. One cone was not enough either: however well
coloured, it read as a hard-edged orange spike stuck to the back of the jet.
Three nested cones of falling opacity hide each other's silhouettes. It opens up
on the throttle and eases off it, and never goes fully out in the air — a jet
with a cold black hole where its engine is looks broken rather than parked.

**The centre screen is a television.** A play triangle sits in the corner of the
map; tapping the screen plays a little cartoon — a paper plane flying a figure of
eight through clouds — and tapping it again puts the map back. A figure of eight
because it closes on itself, so the loop has no seam.

The button is a plain play triangle, not a YouTube badge. A wordmark or logo
would break the rule the whole game is built on, and a triangle in a rounded box
is a thing a four-year-old already knows how to press without reading anything.

Two things worth recording. The tap is raycast against that one plane and nothing
else, so every other touch in the windscreen is still the stick and driving is
untouched — the harness checks both halves of that separation. And every frame of
the cartoon is a pure function of time: the trail is worked out backwards along
the path rather than accumulated frame by frame, and the clouds wrap a whole
number of times per loop. An accumulated trail made the picture depend on how
often it happened to be drawn, which is both a frame-rate bug and a visible seam.

Frame time, SwiftShader, ABBA-alternated: the cartoon costs +0.092 ms (+6.5%)
against the map in the view where it plays. The first version redrew half again
as often with a longer trail and cost +12.1%, which was more than a 128-pixel
canvas has any business costing.

Harness: 413/413.

## v94 — the car has an inside

The imported body is an exterior model, so from the driver's seat he was sitting
in an empty shell with the map floating in mid-air where a dashboard should have
been. Now there is a dashboard, a screen standing on it, a steering wheel that
turns, door cards, an armrest, a console, a mirror and the empty seat beside
him.

The wheel is the one moving thing in there, and it is feedback rather than a
control: he steers by dragging, and the wheel shows him what his finger just
did. It turns 2.4 times as far as the road wheels, the way a real one does. The
harness checks it turns the way the car is turning, both ways round — a wheel
that turned the wrong way would be teaching him something false, which is worse
than not having one at all.

Three things were built and then cut, all for the same reason — he has to see
the road:

- **The A-pillars.** A free-standing post cannot line up with the imported
  body's own glass, so instead of framing the windscreen it read as a slab
  hanging in the middle of it. Taking them out gave the road back a quarter of
  the width.
- **The raised cowl** at the windscreen base. From a driver's eye you looked
  straight under its lip: a black notch across the middle of the car exactly
  where the road should be. One flat shelf to the glass has no underside to see.
- **The chrome vent strip.** At this size it came out as a hard white line
  straight across the frame and looked like a fault.

The first version was also built to realistic proportions and came out as a
letterbox: the wheel sat above his sightline instead of under it, and the dash
was dark enough to read as a hole in the middle of the car rather than a
surface. The shelf is now the lightest thing in the cabin, because it is the one
surface that has to read as solid — the screen stands on it.

Everything static is merged into four meshes rather than left as eighteen boxes;
three.js batches nothing on its own, and this rig under-prices draw calls
compared with the iPad. The whole cabin is seven meshes and five extra draw
calls, and it costs 0.088 ms — +5.7%, SwiftShader, ABBA-alternated, in the view
where it is actually drawn. It is never drawn anywhere else.

Also fixes a bug that predates the cabin: nothing put the centre screen away
when he climbed out of the car, so switching from the driver's seat to a plane
left it standing in the world. Leaving the car now clears the whole interior.

## v93 — the car was dented, and it was the normals

He said the F-35 looked incredible and the Tesla looked like it had been in a
crash, and he was right: the car's doors and rear quarter came back creased and
dented, and the whole body rendered a shade darker than its own source.

The cause was not the triangle budget. Normals were being kept from the original
mesh while the simplifier moved the surface between the vertices it spared, so
the body was lit as a shape that was no longer there. Rendering the untouched
346k source proved the source was clean, and pushing the budget to 82k with a
0.0003 error bound left the creases exactly where they were — which is what
ruled the budget out. Rebuilding the normals after decimation removed them
completely. The two models needed opposite handling for the same reason: a car
body is one big smooth reflection and shows every millimetre of that, while the
fighter is faceted by design and hides it, so the same settings flattered one
and wrecked the other.

The normals are rebuilt in the game at load (`TUNE.models.car.smooth`) rather
than in the build, because this toolchain's normals pass writes flat ones and
unwelds the mesh to do it, which tripled the file. The geometry ships welded at
0.77 vertices per triangle, so three.js computes genuinely smooth normals from
it. The car went to 60,080 triangles and 1.42 MB along the way; that was raised
while chasing the wrong cause, and it stayed because it is crisper on the light
bar and the door shut lines and costs nothing measurable.

The A/B rig had a bias worth recording. Interleaving is not enough on its own:
it drifts downward for a whole run as it warms up, and A was always the first of
each pair, so it ate the slower half of every drift step. That measured 24k
triangles as *more* expensive than 60k — impossible, and the only reason it was
caught. Sampling now alternates which side leads (ABBA, not ABAB).

Frame time, SwiftShader, ABBA-alternated: the imported car measured 1.61 ms at
24k triangles and 1.58 ms at 60k. A 2.5x increase in triangles produced no
measurable change; run-to-run drift is larger than the effect. Draw calls are
unchanged either way — the whole car is one call.

## v92 — a real Model Y and a real F-35

The car and the fighter are no longer built out of boxes and lofted panels: both
are imported models, decimated hard and rebuilt to fit the exact box the
hand-built bodies occupied, so the collision box, the spawn origin, the camera
anchors and the interior offsets all keep working untouched.

| | triangles | file |
|---|---|---|
| car | 346,278 → 23,997 | 11.0 MB → 0.71 MB |
| fighter | 1,240,064 → 22,000 | 89.9 MB → 0.25 MB |

`scripts/build_models.js` does the processing offline: it throws away every
original material and texture and bakes the whole model into a six-colour
palette — body, glass, tyre, trim, lamp, tail — so the imports look like they
were made for this game rather than dropped into it. The body is stealth grey at
`metalness: 0.10`; the first attempt used a realistic 0.55 and rendered the car
almost black, because a metallic material with no environment map has nothing to
reflect and loses its diffuse term. The fighter would not decimate at all until
its normals were stripped first: per-face normals gave two vertices per triangle,
so welding connected nothing and the simplifier quietly ignored the ratio.

Both models imported tail-first. That was settled by measuring the taper at each
end in the model's own frame, not by looking at renders — two rounds of looking
had already got it wrong.

The four wheels turn. The build joins primitives by material, so all four arrive
as a single mesh with the rims mixed into the body, and nothing in the file names
them. They are found by geometry instead: the tyre material's triangles fall into
four corner clusters, each cluster defines a cylinder about the axle, and every
triangle in the whole model that lies inside one — rims and brake discs included
— is moved into that wheel's group. Capture tests the whole triangle and the
cylinder is never fatter than the tyre that defined it, so the arch above the
wheel stays on the body and no hole opens up. The harness measures the tread that
passes under each wheel against the ground the car actually covers.

Loading is asynchronous and the game never waits for it: until a model arrives
the vehicle keeps its built geometry, and a missing or broken file is a cosmetic
downgrade rather than a broken game.

### Credits

The two imported models are third-party work, used under their licence and
processed as described above:

- "2026 Tesla Model Y Performance" by BloxBloger, CC BY-NC 4.0, via Sketchfab —
  https://sketchfab.com/3d-models/2026-tesla-model-y-performance-8a0bc252f9da4015a02a7bd99efd4847
- "F35 fighter Jet" by Spentza_93, CC BY-NC 4.0, via Sketchfab —
  https://sketchfab.com/3d-models/f35-fighter-jet-084369d3fddc480080cfb05364d75a46
- "Speedboat n°2" by Jonathan Geoffroy, CC BY-NC 4.0, via Sketchfab —
  https://sketchfab.com/3d-models/speedboat-n2-66da3d79c45c41719c19fb80d0009bef
- "Yacht" by Sergei, CC BY 4.0, via Sketchfab —
  https://sketchfab.com/3d-models/yacht-0dd451f295d049cea20c17d3ffa87ee3
- "Delta Airlines Airbus A350-900" by Dave Love (sketchfab.com/Tyler_Dave),
  CC BY 4.0, via Sketchfab —
  https://sketchfab.com/3d-models/delta-airlines-airbus-a350-900-b108d460122f4113960e000fc6f2ad44
- "Emirates Boeing 777-200" by OUTPISTON (sketchfab.com/outpiston),
  CC BY-NC-SA 4.0, via Sketchfab —
  https://sketchfab.com/3d-models/emirates-boeing-777-200-2ec71115e5d94f48ba5ac1933d54ec8d
- "Tesla Cybertruck" by Lexyc16 (sketchfab.com/Lexyc16), CC BY 4.0, via
  Sketchfab (v146) —
  https://sketchfab.com/3d-models/tesla-cybertruck-f12e67159f75486bb21213e573520612
- "2025 Chevrolet Corvette ZR1" by Ddiaz Design (sketchfab.com/ddiaz-design),
  CC BY-NC-SA 4.0, via Sketchfab (v159) —
  https://sketchfab.com/3d-models/2025-chevrolet-corvette-zr1-9df7e489a49c4820b09d3fdde7271e78

Three of the four are **CC BY-NC 4.0** — attribution *and* non-commercial — which is what the
`asset.extras` block inside each GLB records, not the plain CC BY they were taken
for. Little Pilot is free and carries nothing commercial, so the NC term is met;
the attribution above is the BY term; the yacht is plain CC BY. Each licence is
recorded in the `asset.extras` block inside the GLB the game actually loads, and
`scripts/build_boats.js` carries it across from the source deliberately. The raw
downloads are not in this repository (`models-src/` is gitignored); only the
processed 1.5 MB of geometry is.

## v91 — the car no longer drives underground

Driving over changing ground dropped the car through the road. Three separate
causes, all fixed: the support surface snapped between the road deck and the
terrain the instant he crossed the shoulder, and those are up to 17 m apart on
an embankment, so it now blends across the shoulder and a high deck has a
guardrail that actually holds him. The nearest-point search on the road bisected
by z and then looked six samples either side, which returns a point from the
wrong stretch wherever the road curves — it is an exact search now, and the
height is interpolated along the segment instead of snapping to the nearest
sample. And the exit spurs started at ground level rather than at the height of
the carriageway they leave, putting a five-metre step at every junction. Worst
case measured across a full coast-to-coast run: 7.12 m below the road, now
0.14 m. There is a harness check for it.

## v90 — the car and the coast-to-coast highway

A stealth-grey electric SUV and a real divided highway from the New York airport
to the California airport, so he can drive between his two cities instead of
flying. Inspired-by only: the silhouette, the paint, the glass roof and the light
bar — no badge and no wordmark anywhere, the same rule the airline liveries
follow.

The road is a spline through control points chosen to pass what he already
knows: out over the harbour, past the mid-route city, along the lake shore,
across the plains, through the mountains, over the canyon, down the desert and
into the coast city. **The bridges and the tunnel are not authored.** The height
profile is graded and slope-limited the way a real road is surveyed, and
wherever the graded road ends up well above the ground it becomes a bridge on
piers, and wherever the ground ends up above the road it becomes a tunnel: 800 m
of bore through the mountain and 3.7 km of bridge, all emergent. Exits lead to
short spurs, announced by big blue boards carrying one icon and no letters, and
two of them have charging canopies. A stacked interchange at each city end is
solid, so an aeroplane can fly into one and go bang like anything else.

One finger drives it: finger down to go, drag to steer, drag up for an EV shove.
Lane-keep is pure pursuit — it aims at a point on his lane a second and a half
ahead — so holding a finger down with nothing steered drives the whole 12.5 km
in about four and a half minutes without once leaving the road. Steering
dominates the assist rather than switching it off, which is what makes holding a
steer at an exit take the exit and then follow the spur. Off-road is bumpy,
dusty and slower, and the assist walks him back to the road within six seconds
of letting go.

## v89 — the rover steered backwards

Drag right turned the rover's nose left, and had done since it was built. One
sign in `rover.js`: `turn` is applied as a negative rotation about the surface
normal, so negating the stick on top of that inverted it. The auto-return path
was always correct and is untouched. The Mars drone, the helicopter and the
aeroplane were all checked and were already right. There is now a shared
steering check that measures accumulated signed rotation for every vehicle that
can be steered — the car will inherit it.

## v87 — toy-world and fleet visual polish

The helicopter got a smooth two-tone shell, broad opaque glazing, metal
supports, rubber skids grounded on their own geometry, contrasting rotor tips
and a moving tail rotor, with main-rotor spin and blur easing between idle and
flight. Toy cargo, the magnet and the machinery lost their hard edges, and the
car cabin now meets the attachment height exactly. The mat gained a smoother
perimeter, a procedural surface, a painted landing symbol and docking marks. The
rest of the fleet — aircraft, rockets, rover, drone — was brought to the same
finish. Attachment bounds and all flight and collision tuning are unchanged.

## v85/v86 — the workshop, the musical garden, robot greetings and playful ejection

A single delivery now builds a whole robot rather than needing twelve, and it
dances; repeats change its colours and arm poses, and the crane swings its boom
aside so the payoff stays visible. Once it has finished dancing, flying near it
makes it turn and wave — hovering stays calm, and leaving and returning re-arms
the greeting. A loading ramp arrived with its own demonstration ball: drop a toy
into the big yellow cup and it slides onto the crane pad. Three oversized
pinwheels play a gentle note each when the helicopter comes near, needing no
cargo or construction first. Alongside it, every picker vehicle and both surface
vehicles got a rescue seat: tap the seat-and-arrow button and the hatch opens,
the seat springs clear, a canopy unfolds and the pilot lands safely before
returning to a fresh machine. Helicopter and drone rotors stop and fold first;
space rescues use a thruster canopy and an assisted descent, so he can never
fall for ever. No new vehicle, button, score, deadline or unlock.

## v80 — helicopter steering and magnet pickup fixes

Steering and the magnet pickup were corrected following an audit of the toy
world, and verified on the deployed revision with a live cache check.

## v79 — iOS Safari can no longer zoom the page

`user-scalable=no` has been ignored by iOS since iOS 10, so the fix is in JS
(`cockpit/js/nozoom.js`, loaded first). Safari's pinch arrives as
`gesturestart`/`gesturechange`/`gestureend` and is refused; so is any touch with
more than one finger, and any `touchend` within 300 ms of the last one, which is
what double-tap zoom actually is. All of it is `passive: false, capture: true`.
It is safe only because the game reads pointer events and nothing else. The
system accessibility magnifier sits above the browser and cannot be blocked by
any page.

## v75 — polish pass 6: camera and feel

Field of view opens with speed and punches briefly on a catapult shot or a
lift-off; the chase camera breathes; shake became a decay curve rather than a
ramp, hard-capped so a bang can never hide what he is aiming at. A solid hit
freezes the model for a couple of frames while the flight model carries on.
Landings get a nod and a settle. Speed streaks in the cockpit only.

## v74 — polish pass 5: sound

An ambient bed per environment, crossfading: quiet on the ground, wind aloft
that grows with speed and height, rotor wash in the helicopter, cabin hum in the
airliner, near-silence with a slow breath in space, dust wind on Mars, and
almost nothing on the airless Moon. Big events became stacks rather than single
samples — an explosion is bang, crackle, debris tinkle and a low rumble tail.
World events got stereo placement and distance falloff.

## v73 — polish pass 4: ambient life

Bird flocks over the coast and lake in one instanced draw call, peeling away
before he reaches them; they are not targets, not solids, and a harness check
parks the aeroplane inside a flock to prove nothing can happen to them.
Airliners at cruise with contrails, a flag on the carrier masthead and the Mars
mast, a turning radar on the rig, and dust drifting on Mars.

## v72 — polish pass 3: art consistency

The sea stopped being a flat blue plane: one quad with a scrolling normal map, a
real specular sun path, world-anchored so it does not slide with the aeroplane,
and ripple strength fading with altitude — at full strength from height the
specular turned the whole sea to white static. Coastal foam in vertex colours. A
canonical palette of 21 colours with 104 near-duplicate literals snapped onto
it. Flat shading defaulted at the material constructors. Runway edge and centre
lines.

## v71 — polish pass 2: atmosphere

A sun disc with a warm halo and a cockpit-only lens wash, per-body haze (dusty
pink on Mars, a knife edge on the airless Moon), a drifting cirrus sheet,
twinkling stars in one draw call, and additive glow on engines, fire,
explosions, the pad ring and runway edge lights. No post-processing stack: on an
iPad a full-screen bloom costs more than every glow in the game together.

## v70 — polish pass 1: lighting

One directional sun at a real angle with a hemisphere fill, and soft shadows on
the vehicle, rover, drone, landmarks, base, carrier and rig. Per-environment
moods that crossfade. The shadow box resizes to the scale he is working at,
because one box cannot resolve both an airliner and a three-metre rover, and
shadow receiving is switched on per mesh only for the terrain inside it.

## v69 — Mars: things to do

Four ringed dune ramps that throw the rover into about four seconds of Mars air,
tumbling, landing in a dust burst and righting themselves if they come down
badly. A boulder field with three stacked cairns that scatter and stand back up
when he drives away and returns. A little Ingenuity-style drone parked by the
garage: drive up, one tap, and he is flying it with exactly the same
point-to-go as the big helicopter. Touch the rover and it comes home and lands
beside it.

## v68 and earlier

The Mars base, the five set-pieces (demolition district, booster tower-catch,
firefighting helicopter, aircraft carrier), the helicopter's point-to-go
control, the space events drawn once per launch, the rocket landing envelope,
the spacewalk and station interior, the rover and its toys, and the original
flight model, route, landmarks and vehicle picker. See `git log` for the detail;
each release is a merge commit on `main` with a full message.

## v121 — what goes wrong over time, and under abuse

The first sweep checked the world standing still. This one ran it for thirty
simulated minutes at a stretch, twice, and then did to it what a device does to a
page: backgrounded it for ten minutes mid-flight, turned it sideways with a button
held down, put a second finger on it, took a finger off the edge of the screen,
filled its saved settings with rubbish, exhausted its storage quota, and installed
it fresh and over three older versions with the network switched off afterwards.

Three things were wrong. Every finished one-shot sound stayed wired to the master
gain for ever — thirty minutes of play left three and a half thousand of them
hanging there, and a real-time settle released not one. A touch cancelled by the
system, which is what iOS sends when a finger slides off the edge of the screen or
a banner steals it, left the stick pegged where it was; the rover and the
spacewalking astronaut read it without asking whether a finger was down, so they
turned on the spot for ever. And the vehicle picker — the first thing he ever
touches — was the one control that did not start the audio, so the sound waited
for the second screen.

Seven new checks guard them. The graph now comes back to ninety-five standing
voices six seconds after he puts it down, and is still ninety-five twelve seconds
later.

---

## Queue history (moved from QUEUE.md, 2026-11-13)

Every ticked item QUEUE.md held up to v213, as it stood there, so the queue itself holds only open
items. Not a release paragraph: the releases are written up above.

## The audit (2026-11-01, the parent's yes on all of it -- see AUDIT.md)

Every bug the audit confirmed, in fix order: S1 first, then S2, then S3, a few related fixes a
release. Each release: its checks fail on main and pass after, the full loop, shipped. IDs are AUDIT.md's.

- [x] **v211 (S1) The Mars pad's countdown** (shipped 2026-11-02, merge b232cac, 1306/1306; audit_space_checks 6/6, 0/6 on v210) -- SPACE-1 (a rover rolled out in the count drives off alone), SPACE-2 (the picker in the count launches the next rocket by itself), SPACE-3 (S2, same code: the cargo and pad counts buzz) and SPACE-4 (S3, same code: the pad dim for good).
- [x] **v212 (S1) Nothing happens behind the picker; no reload mid-play** (shipped 2026-11-02, merge 3fa76bf, 1313/1313) -- FLIGHT-4 (the plane flies on and crashes under the picker), HARNESS-2 (the service worker reloads him at a red light, on the grid, at the podium).
- [x] **v213 (S2) Sounds left on** (shipped 2026-11-02, merge 50d1bbb, 1321/1321) -- AUDIO-1 (a silence dropped while the AudioContext is suspended: dad mode's engines, the race crowd), HUD-2 (re-entry glow and roar), HUD-3 (the demolition rumble and its "2"), HUD-4 (the harbour crane), FLIGHT-3 (the engine through the eject rescue).


**Space, found not shown (the parent, 2026-10-29: "my son really enjoys the space themed things ... the little drone on mars was super cool, we didn't even know it was there and discovered it"):**
small hidden discoveries in space, one release each, no new buttons, every kid rule applies.

- [x] **v209 The sleepy rover** (shipped, merge 25c6452, 1294/1294; built 2026-10-29 on claude/project-thread-7o0kxh; the harness, the stream compare and the renders still to run on the Mac) -- an old little rover asleep out past Mars's dunes, under the curve from the pad, only a slow amber blink on its antenna; the rover or the drone close by wakes it (dust off, panels open, eyes lit, a beep), it follows him inside a leash, spins when he stops beside it, and goes home to nap when he leaves. Inline harness block T-SP8 (5 checks).
- [x] **v210 A star shower on Mars** (merged 15b239d, 1300/1300; deployed with the first audit fix; built 2026-10-30 on claude/project-thread-bexqux, off main 25c6452; the parent found v209 "kind of a boring feature" and asked to be surprised: something to DO with a big payoff) -- a while after the cargo ship is down, seven golden stars drift down round his rover, the first in front of him, the last few under the curve with only their beams showing; driving into one (or flying the drone over it) catches it, the next note up, into a ring of stars over him; the seventh sends them up in front of him as seven fireworks and leaves a big star in the sky; another shower later. No button, no numeral, no rnd(). Inline harness block T-SP9 (5 checks); renders `scripts/stars_renders.js`. The harness, the stream compare and the renders still to run on the Mac.

**London, across the sea (the parent, 2026-10-25: "my son's idea, my yes on all of it"):** a third
city east of New York. Normal game -- every kid rule applies (no text, nothing living hit, nothing
taken away). One release each, in this order, ahead of every bug except a crash, stuck or text.
Checks each release: draw calls and frame budget within limits from the air and the street
(polish_check); every landmark recognisable in renders -- the render-critic NAMES each one without
being told what it is; 0 text; everything in New York and California unchanged (vehicle baseline,
visual hashes, the existing city checks); the noisy-finger drive in London for v198. Full loop,
ship each when it passes.

- [x] **v197 Across the sea and the landmarks** (shipped 2026-10-26, merge d5c1784, 1247/1247) -- the crossing, the white cliffs, the Thames, every landmark in its place (the critic named them all), London's airport (`AIRPORTS[2]`) and the globe.
- [x] **v198 Drive London** (shipped 2026-10-26, merge fa3cabf, 1258/1258) -- the car starts in London from the globe; traffic and he keep LEFT (the parent's call); black cabs and red double-deckers; both bridges are streets; noisy drive in London 3 seeds x 3, all clean.
- [x] **v199 The Thames** (shipped 2026-10-26, merge 578969a, 1269/1269) -- Tower Bridge opens for the tall ship and his speedboat (now startable in London); never under his car (the gate holds him); the ship solid; river boats.
- [x] **v200 A London race track** (shipped 2026-10-26, merge b1349ce, 1283/1283, sweep 79/0) -- a street circuit
  past the palace, Big Ben, over Westminster and Tower Bridges, through the City; race day only; noisy races 46/80
  wins (SUV 13, Cybertruck 16, Corvette 13, monster 4 -- 6 m wide on a 13 m street), 0 bangs, 0 stuck.

**Races like a kart game (the parent, 2026-10-23, after "racing is just circling the track"):**
something happens every few seconds. All original -- no Nintendo names, characters, logos or
item designs. These three come ahead of every bug except a crash, stuck or text. Checks each
release: about 50% wins per car with the new things in, 0 bangs, never stuck more than 2 s,
and the noisy finger plus random taps on the item button can play a full race; count the
"things that happen" per lap (items, events, jumps) and aim for one every 5-10 s; render
every item and event from the chase cam and the seat. Full loop, ship each when it passes.

- [x] **v187 Power-ups** (shipped 2026-10-23, merge 604c5ff; 1189/1189, sweep 69/69, win 45-56% per track with random taps) -- rows of glowing boxes across every track; he steers through one
  to grab it (aiming, not timing). One big pulsing item button shows the item's picture; tap
  to use -- the only new button (the parent's exception, in CLAUDE.md). Items: rocket boost;
  bubble shield (blocks one hit); a bouncing ball that chases the car ahead and spins it out;
  an oil slick dropped behind; GIANT MODE (his car grows huge for about 6 s, other cars
  bounce off him). Rivals get items too and use them on him. A spin-out is short (about 1 s),
  dramatic, never a bang, never stuck. Cars further back get better items, so it stays close.
- [x] **v188 A finger in a race is never eaten** (shipped 2026-10-23; 1191/1191) (found in v187, a STUCK-class bug, so it comes first): in a
  race, from the driving seat, the car's map screen is hidden (race.js) but `carScreenTap` (car.js) still
  raycasts against it -- a finger landing where it sits (the middle of a landscape iPad) toggles the hidden
  map and steers nothing. Since v164. Make the tap ask whether the screen is drawn; a check that touches
  every part of the screen in a race, both seats, portrait and landscape, and steers from each.
- Track events (the parent, 2026-10-23: one release per track, the oval's real loop LAST so it holds nothing up) --
  all machines or nature, never animals; each announced (seen coming) and dodged by steering:
- [x] **v189 Desert Dunes events** (shipped 2026-10-23, merge 953c306, 1196/1196) -- rolling boulders across the road; and the freight train: the road JUMPS a
  cutting the train runs through below (the parent's choice), its barriers dropping at the cutting's edges with
  lamps flashing as he comes -- he flies over the train, never stops for it.
- [x] **v190 Snowy Peaks events** (shipped 2026-10-24, merge c8331f7, 1201/1201) -- rolling giant snowballs, an avalanche on lap 3, a ski jump.
- [x] **v191 Beach Splash events** (shipped 2026-10-24, 1205/1205) -- waves that wash over the road, and a pirate ship firing water cannons.
- [x] **v192 Sky Glow Road events** (shipped 2026-10-24, 1209/1209) -- wind gusts and spinning boost rings.
- [x] **v193 Oval events** (shipped 2026-10-24, 1212/1212) -- a REAL vertical loop-the-loop every car drives round upside down (the road funnels into
  it and widens after), and a stunt ramp.
- [x] **v194 Big moments** (shipped 2026-10-25, 1216/1216) -- hold the drag through 3-2-1 for a rocket start; every jump does
  an automatic flip with a small boost; final lap: the music speeds up, the crowd gets
  louder, and a short cut opens that was not there before; a close finish gets a slow-motion
  photo finish.

**Earlier releases:**

0. [x] **v177 Harness back under 45 minutes** (shipped 2026-10-21, merge 70fdc37; 38.7 and 42.7 min; harness only, no deploy) — v176's full run took 1 h 48 m. Time every module, list the 5 slowest and what grew; move long sweeps into their own script that runs when a race or track file changes, keeping a small sample in the harness; list every check that moved and where it now runs; prove it with two green full runs, both under 45 min.
1. [x] **v174 Snowy Peaks** (shipped 2026-10-21, merge 43bfa0b) — a race track in the snow mountains: an icy hairpin, a tunnel through the mountain, a frozen-lake crossing, snowbank walls; snow and ice surfaces; laps about 2 minutes, 3 laps.
2. [x] **v175 Beach Splash** (shipped 2026-10-21, merge 4472501) — a race track along the beach: sand and shallow-water splash sections, a jump; laps about 2 minutes, 3 laps.
3. [x] **v176 Sky Glow Road** (shipped 2026-10-21, merge 3b9a7b9) — a glowing race track up in the sky: a road in the air with a jump; laps about 2 minutes, 3 laps.

Every track: about 50% wins per car, 0 bangs, 0 stuck, wall-hugging slower than the racing line.

## Bugs (below the tracks)

- [x] **v201** (shipped 2026-10-27, merge 327b475, 1284/1284: the lamps on boards under the beam, one ahead of each grid column, 7.5 m up; a seat check per track x car x orientation) (found in v200, render-critic; every track, not London's own) From his SEAT on the start grid the gantry's three lamps are above the top of the windscreen, and the car in the slot ahead (he starts third, at the same `RC.grid.lat` as the car in front) fills the glass -- so the red, red, green he is meant to watch is not seen; only the big 3-2-1 numeral carries the start. Same on the oval (v200 renders, scratchpad v200o/gridSeat.png). Fix: his slot offset from the car ahead, or the seat camera's pitch on the grid, so the lamps are in the glass.
- [x] **v202** (shipped 2026-10-27, merge bfd6b9b, 1285/1285; the parent's ask) The monster truck won 15-30% on every track: each track's `aiCar.monster` pace for the field when he drives it (0.975-0.99); the other cars' fields unchanged (race_checks n). 11-12 wins in 20 on every track, 0 bangs, 0 stuck.
- [x] **v203** (shipped 2026-10-27, 1286/1286: state.gameT/gameMs(); gate 10a; boat_checks proves the bob moves) (found in v198) The speedboat's and the yacht's idle bob run off the WALL CLOCK (boat.js `Math.sin(performance.now() * 0.0016)`, its bank too; yacht.js `yacht.bob`, and a pulse at :567) -- against "game code must never time off performance.now()". Their resting height in vehicle_contract_checks therefore depends on how long the page took to get there: the speedboat read -3.4 or -3.6 on the same code (v198, three runs), the yacht flipped -3.4/-3.5 in v197; both inside the 0.25 m tolerance, so nothing failed. Fix: a game-time clock (dt) for the bob; the baseline settles.
- [x] **v204** (shipped 2026-10-27, 1287/1287: their own aprons, wheels and shadows; the runway paint culled; frame_budget_checks) (found in v197) New York's and California's apron trucks (the fuel truck and baggage cart, landmarks.js buildAirport) rest at z 120/160 of the WORLD -- in the middle of the country, near the race venues -- not on their own aprons; they are only ever beside a runway while a landing calls them over (apronVehiclesTo puts them by the plane). Their 8 draw calls are in every frame near the world's middle (frame_budget_checks' venues). London's (v197) rest on its apron (`apronHome`). Fixing the other two moves something he sees: its own release. And the same two airports' painted runway marks (scene.js scRunway: the dashes and the end stripes, InstancedMeshes) are culled by their geometry's sphere at the world's ORIGIN, so they are drawn from every race venue: 2 calls each, for nothing. London's have their true bounds.

- [x] **v205** (shipped 2026-10-27, 1287/1287: culled at the runway's bounds; the airport group is distance-culled, so the cost was near airports facing away, ~10 calls) (found in v204, law-reviewer) Every airport's runway edge lights and threshold bars (landmarks.js buildAirport: `lights`, `bar`, `inner`, InstancedMeshes in the airport group) are not frustum-culled (frustumCulled false), so all three airports' are drawn from everywhere -- the same cost v204 removed for the runway paint. Give them their runway's bounds and cull them, as scRunway's paint (v204). Measure calls with polish_check.
- [x] **v206** (shipped 2026-10-27, 1288/1288: turning boxes posed each frame, kind parked, moving; out only to plane/heli/rocket; solidity_checks' own check) (found in v204, law-reviewer) The airport fuel truck and baggage cart are not solids: he drives and taxis through them on the apron (New York's and California's wait there since v204; London's since v197). Register them in the one registry as moving boxes (solidBox3, posed each frame as the ferry's), kind `vehicle`, blocking the car and the plane on the ground -- a shove at crawl, a bang over it, as every machine.
- [x] (closed 2026-10-27, MEASURED NOT REAL: at the rocket sled after 240 settling frames, 0 bufferData a render over 10 renders, and no mesh got new geometry; the 50 -- 241 in a first probe -- were one-off first uploads of scenery streaming in after the camera was moved. Moving instances update by bufferSubData. Nothing to fix) (left from the harness item, its step (b), worth doing on its own) About 50 bufferData calls a render near the set-pieces: a BufferAttribute marked needsUpdate every frame, or a geometry rebuilt. Find it (count GL calls per render, as the harness item did) and stop it -- it is per-frame cost on the iPad too.
- [x] **v207** (2026-10-27, harness only, no deploy: the harness now launches the browser with art_rig's flags, `--use-gl=swiftshader` and the rest, not `--use-angle=swiftshader`; the solo phase alternated 537/538 s against 752/725 s, and a full run 1288/1288 in 44 min wall, its shards done at 35 -- against 37-53 in v203-v206. HARNESS_GLFLAGS=angle puts the old ones back) **The harness is 55 min, not 45** (FOUND AND HALF FIXED 2026-10-25, merge 94dded7: the solo phase made every page's close() a no-op -- meant for the timing parts, it caught the SOLO whole modules too, and their finished pages' queued frames made every later render wait; now 1218/1218 in 54.9 min, was 64.6. LEFT: the shards take 40 min, and the three draw-call checks still take 2-3 min in the solo phase against ~4 s through run_module -- step (b) below, the ~50 buffer uploads a render, is the next thing to try) (v195): the shards finish in 34 min, but the solo phase now runs rocketsled_checks (15.7 min even alone), launchsite_checks (8.9) and monstertruck_checks (4.1) after them. Find what in those three takes so long (each renders a set-piece at many viewports, in both cameras) and cut it, or sample it in the harness as v177 did for the race sweep. FOUND SO FAR (2026-10-25): it is NOT the work -- rocketsled_checks takes 44 s through run_module.js (22 checks, the slowest 8 s), and 15.7 min in the harness's solo phase with nothing else running; both browsers are the same SwiftShader (ANGLE/Vulkan, checked). So something the harness process keeps alive slows every render about 20x -- suspect the inline phase's main page still open and its queued frames (as v154), or the watchdog. RULED OUT since: the launch flags (run_module with the harness's `--use-angle` flags: 46 s), the module's options (the same), the server (python ThreadingHTTPServer; the module opens only two pages), the page boot (rAF stubbed the same), the inline phase's main page (the solo process skips the inline phase). PINNED (2026-10-25, the solo phase run alone, HARNESS_SHARDS=4 HARNESS_SHARD=4): ALL the time is in each module's "frame cost" check -- monstertruck 193 s, launchsite 507 s, rocketsled 904 s, against ~4 s each through run_module; every other check runs at run_module speed. Timed inside rocketsled's: its direct `L.renderer.render(L.scene, L.camera)` calls (242 of them, to count draw calls with and without the site) took 881 s in the harness against 1.7 s alone (~3.6 s each vs 7 ms), while `L.update()` -- which renders a frame too -- stayed fast (0.29 s vs 0.25 s). So a direct render call, outside the game's own frame, is ~500x slower in the harness page only. COMPARED (2026-10-25): the renderer state is identical in both (pixel ratio 1, 1024x768, drawing buffer 1024x768, shadows on and auto). The cost is in drawing the SET-PIECE: the renders with its objects shown take 486 ms (first) then 44 ms alone, but 14.6 s then 5.1 s in the harness; with them hidden, ~6 ms in both. So the sled's own objects (S.g, S.sledG, the instanced brickMesh, the puffMesh) cost ~100x more to draw in the harness page. EACH ALONE (2026-10-25): with only one of them shown, a render costs ~1 s in the harness against 3-4 ms through run_module -- g 1016 vs 4.3 ms, sledG 909 vs 3.4, brickMesh 1032 vs 3.6, puffMesh 1159 vs 3.4 -- the puff mesh with NO puffs alive (count 0), which draws nothing. So it is not geometry or fill: something done per object per render costs ~1 s in the harness page only. Suspects: a texture re-uploaded every render (needsUpdate never cleared -- a canvas texture, the art atlas's texture array), or a material whose program is rebuilt each render (`material.needsUpdate`, an onBeforeCompile key that changes). GL CALLS COUNTED (2026-10-25), 3 renders with only the empty puff mesh shown: IDENTICAL in both -- 148 bufferData, 21 bufferSubData, no texture upload, no shader compile, no readPixels -- at 5.6 ms a render alone and 957 ms in the harness. So the same work WAITS: GPU back-pressure. The renders with the site hidden make no buffer uploads and stay fast; the buffer uploads (some 50 a render: geometry re-sent every frame -- itself worth fixing) must sync with a GPU process that is busy. Pattern in the solo trace: each slow module ran after another timing part (sea 21 s, boat 43 s -> monstertruck 193 s slow; yacht -> launchsite 507 s; -> rocketsled 904 s), each slower than the last, as if work left in the GPU process piles up. The timing parts close their pages (page.close) and runModule closes their contexts, so it is not simply a page left open. (a) DONE, RULED OUT: the solo phase with no timing parts (SOLO modules only, monstertruck FIRST in a fresh process) is just as slow -- frame checks 113, 455, 923 s. So nothing piles up across modules: a page booted by headless_test.js is slow at these renders from its first module, and one booted by run_module.js is not, on the same SwiftShader with the same flags. Next: bisect the two drivers -- run rocketsled_checks from a tiny driver using headless_test.js's own launch + newPageOnce/bootPage + python server, swapping one piece at a time for run_module's (art_rig serve; newContext without setDefaultTimeout; no watchdog interval). (b) still worth doing on its own: find the ~50 bufferData a render (a BufferAttribute marked needsUpdate every frame, or a geometry rebuilt) and stop it.
- [x] **Harness stall under load** (resolved 2026-10-25 in v194, merge fc7f17c: not a hang -- launchsite_checks and monstertruck_checks ran 20x slower beside three busy shards and crossed the 20-min stall line; both now run in the solo phase, 5.0 and 3.4 min) (found v194; very likely the v190 "sleep" stall too): in the full run, a shard can stop for 20 min on a check that renders -- launchsite_checks after "at 844x390, in both seats, the countdown numeral", monstertruck_checks at "the frame" (renderer.render in a loop). Both pass alone in 38 s and 134 s; the shards before them ran no race code (heli/inline; corner_cam/boat). A check that passes alone and stalls in the full run is a harness bug: find what is carried in (leaked page or GPU frames, as v154) and reset it.
- [x] **v208** (shipped 2026-10-27, 1289/1289: FOUND by raycast from the race camera -- the toy world's rainbow and colour-cloud hoops over the New York airport, 2.1 km off, hazed white; they and the flight rings are put away during a race; race_checks o) (2026-10-25, time-boxed, still open: RULED OUT by render with each switched off -- Sky Glow Road's glow, the ship's ball trails, the sun's halo and lens, the speed lines; a direct-render probe at the same place does not show it, so it is timed or random -- next suspect the ambient whale's spout/breach, seaevents/ambient) A floating white arch and a thin vertical white streak hang in the sky over the land, east of Beach Splash's lagoon, in every lagoon frame (render-critic, v191: "a stray floating glyph"; not part of v191 -- nothing of it is near them). Find what draws them (suspects: the Sky Glow Road seen from 5 km, or an ambient sea creature off its water) and make it read as what it is, or not draw it there.
- [x] **v179** (shipped 2026-10-21, merge 2ce2153; venues cut into 600 m pieces and culled past the fog by view depth; runway 513k -> 361k triangles) Perf (found in v177): a drawn world frame got dearer with every venue -- the harness's FPS smoke test went 4 -> 3 fps from v173 to v176, and a synced runway frame is 240 ms under SwiftShader (565 calls, 491k triangles). Find out whether the race venues are drawn from everywhere (merged meshes spanning kilometres are never culled); if so, cull or LOD them. A game change, for its own release; measure with polish_check (calls/tris) first.
- [x] **v178** (shipped 2026-10-21, merge 2f20edf) The Corvette's seat-view mirror flames are the brightest thing in the seat view (render-critic note, v166) — readability only.
- [x] **v180** (shipped 2026-10-21, merge 23968f5) Snowy Peaks looks (render-critic notes, v174): dark-green wedges where the lake's ice road meets the shore; the tunnel mountain reads as a grey dome from its shaded side; snow off the track carries the grass detail tile (green blotches) -- readability only.
- [x] ~~Perf: the solids registry is one flat list walked by every solidQuery~~ -- DROPPED 2026-10-21 by the parent's rule (change it only if the lookup costs >= 1 ms AND >= 5% of a frame). Measured on main b72575d, SwiftShader on the Mac, real rAF loop, held finger, 4 alternated samples a scene; frame ms is the CPU of the rAF callback (GPU work not in it): New York in the car 2 walks/frame x 389-431 us = 0.78-0.86 ms of a 3.0-3.7 ms frame (23-26%); race Snowy Peaks 1 walk (the race camera's solidSight) x 225-328 us = 0.23-0.33 ms of 2.6-3.1 ms (9-11%); race oval 1 walk x 315-358 us = 0.32-0.36 ms of 3.7-4.8 ms (7-9%). All under 1 ms, so no change. Not covered by the rule's scenes: the monster truck in a city makes 12 walks/frame, 7.7-8.4 ms of update() -- for the parent to decide. Unused WIP (an equivalence check and a solids.js reorder) is on branch solids-v181 (765bcd9).
- [x] **v181** (shipped 2026-10-22, merge a30f0ea) Race spray reads as rocks (render-critic note, v175): the wheel puffs off sand, dirt and the splash are large faceted spheres, and in the foreground of the chase view they look like boulders rather than dust or water; the splash's never reads white -- readability only. **v181 render gaps checked, PASS** (2026-10-22: a neutral render-critic on snow before/after, night snow, the closest puffs from the seat, dusk and night on dunes and beach, all rivals bunched; frames in the v181w scratchpad, evidence/r181g).
- [x] **v182** (shipped 2026-10-22, merge 98e60bc) The Corvette's mirror paints a DAYTIME sky in every sky mood (found in v178): at dusk or night the glass is a pale strip on a dark screen. Paint its sky from `state.sky`/`nightF`, and add a dusk scene to corvette_checks k (mirror no brighter than the world) -- readability only.
- [x] **v183** (shipped 2026-10-22, merge a3fcdca; the ground within 150 m of a snow venue's line is snow, easing out by 300 m) Snowy Peaks banks show tan/olive patches in places (render-critic note, v180, there before and after): the far-left bank in `surface:snow` and the snow behind the podium -- find what they are; readability only.
- [x] **v184** (shipped 2026-10-22, merge ad16ada; the race's own soft coloured bursts, placed in open sky clear of every button and HUD) The podium's fireworks are the world's faceted lit spheres (found in v181, render-critic): the bursts over the podium read as grey-yellow and teal lumps in the sky, the same look v181 took off the race's spray -- readability only. They are landmarks.js updateFireworks through wakePuff; the race's own soft puffs (rcPuff) or a glow field would fit.
- [x] **v185** (shipped 2026-10-22, merge f58e2ed) Snowy Peaks' snow edge (found in v183, render-critic and my own high view): where the venue's snow (150-300 m from the line) fades into the grass, the terrain's per-face colour makes a faceted sawtooth from 450 m up and a slightly blotchy band from the low ground south -- the height snow line elsewhere looks the same; renders the critic would still like: the edge from the north and east, the south edge in rain/snow sky -- readability only.
- [x] **v186** (shipped 2026-10-22, merge 992e34a; fireworkSound takes the pop, race.js hands it TUNE's) The firework's bang and its opening are two numbers that must agree (law-reviewer note, v184): `TUNE.race.podium.fw.pop` (0.95 s) is when the sparks open; audio.js `fireworkSound` pops 0.95 s after its whistle, written in the function. Retune one and he hears the bang before or after the sky lights. Make `fireworkSound` take the pop delay (the world's arrival show passing its own) and check they agree.
- [x] (measured 2026-10-25, nothing to fix: top-down from 45 m at the fade's outer edge, 300 m off Snowy Peaks' line, against 600 m out -- no step and no line where the snow ends, only a slightly tanner ground; the faint grid in both is the terrain's own faces, seen straight down, everywhere) The snow fade's outer ring is not measured (law-reviewer note, v185): check s compares a corner's colour only where the venue's snow is between none and all, so where a fade face (each corner its own colour, at the corner's height) meets a grass face just outside it (one colour a face, at its mean height) a small step may remain -- only the height changes the grass's colour there. Measure it; fix only if a picture shows it.
- [x] **v195** (shipped 2026-10-25, merge 3e2857f; the door tops lowered below the dash line as he sees it, race_checks l) Landscape race seat: a big flat black slab across the left of the windscreen (render-critic, v187; there on main
  too -- `VP=1180x820 race_renders.js overtakeSeat`): cabin geometry (the door or mirror) at the landscape aspect. Readability.
- [x] (no longer so, 2026-10-25: measured 40 races a car with the noisy hand and random taps -- v192 car 47%, Cybertruck 53%, Corvette 47%, Monster 53%; v194 63/55/55/55: the Corvette wins no more than the rest) Sky Glow Road favours the Corvette (found in v187, there on main): the noisy hand won 16 of 20 there in the
  Corvette against 11 in the SUV with no power-ups (v186), and 18 of 20 with them. Every car runs one speed
  model, so it is the body: find what of the Corvette's (its length, its width, the booster's release) wins
  it the sky's bends, and make it the same for every car.


## Archive: QUEUE.md and PLAYTEST.md as they stood on 2026-12-11

Moved here when the parent asked for a one-page queue (2026-12-11). Open items that still matter were carried into the new QUEUE.md; everything else is history.

### QUEUE.md, 2026-12-11

#### Queue — what to build next, in order

Read this at the start of every session and after every release ships; start the top
open item. Only OPEN items live here: when one ships, tick it in the commit that merges
it, and move it to the CHANGELOG's "Queue history" on the next tidy. A bug found along the
way goes at the BOTTOM (section 10), unless it makes the game crash, get stuck or show
text, in which case it goes to the top.

The order below is the parent's (2026-11-13, his decisions on REVIEW.md). Version numbers
are given when a release starts, not here. The stop rule is in CLAUDE.md ("The loop").
A **refactor** release changes no behaviour unless its step says so, and shows the standing
proof: same harness count and check names, stream SAME, vehicle baseline and visual hashes
unchanged.

**NOT doing** (the parent, 2026-11-13): file splits (REVIEW finding 23), Tracks D and E,
unifying the turn rule (all four implementations stay as they are), any three.js upgrade.

##### TOP. From him (the parent, 2026-11-13): ahead of everything but a crash, stuck or text

- [ ] **THE SHUTTLE MISSIONS, REBUILT LONG** (the parent, 2026-12-07, after the playtest: he flew the satellite mission and his first word was "longer?"). TOP of the queue. v237 (the dock as built) ships first; the mission picker stays on the launch screen as queued (below, its own small release right after v237); then ONE RELEASE PER MISSION in the order 1-4, each PLAN read by the law-reviewer before building. This replaces the short missions (v236's satellite, v237's dock) and missions c and d of the stage-2 list.
  - RULES FOR EVERY MISSION:
    - 10 to 13 steps, 8 to 12 minutes, each step a different action with its own payoff. Only tap, drag and hold. Drags snap to targets and survive a lifted finger. Nothing is timed; hold-to-go creeps, letting go stops.
    - A picture checklist strip across the TOP of the screen: one icon per step, the current one big and glowing, done ones stamped with a star. No text.
    - He does every step. Help escalates only when he stalls: target pulses, then the camera frames it, then a ghost hand shows the move, and only after a full minute does the game do it with him.
    - Arm work uses an inset "arm-eye" view: put the target inside the big circle, it turns green, the snares twist shut. Docking uses one big cross-on-cross view with a shrinking ring.
    - Replays: play 1 has full guides and no surprise. From play 2 the guides fade and ONE surprise problem appears, drawn from the mission's pool, always solved by a gesture he already knows. Never a fail. Three lamps stand in for Mission Control: green go, amber surprise, blue thinking.
    - Ending: after landing, the mission's patch is stitched on and hung on a patch wall. Shown, never required.
    - Astronauts always have a glowing tether; nothing can happen to them.
  - **THE PARENT'S ANSWERS ON v239 (2026-12-09, the SECOND message, which changes the plan on length and replaces his first of the same day -- that one asked for all three satellites in one mission as v240; it is withdrawn), verbatim, and they override the rules above where they differ:**
    - "1. LENGTH comes from variety, not from more of the same. Each job stays a brisk act of about 2 minutes, no held pull over about 5 seconds. A FLIGHT strings 3 or 4 DIFFERENT acts together, with a short steering leg between them (fly to the station, chase the telescope, find the tumbling satellite). The acts: deliver a satellite (v239), dock and unload at the station, fix the telescope on a spacewalk, rescue the tumbling satellite, and a free jetpack ride round the shuttle. Build the remaining acts at v239's size, one release each, then the flight that chains them. The launch-screen picker offers each act alone, plus one "big flight" card that chains several he didn't do last time. One patch per act, on the wall."
    - "2. Lift on a landscape phone: accept about 100 pixels as a named exception. He plays on the iPad."
    - "3. Drum skirt and lift: reframe closer and speed them up. The skirt check must measure the skirt, not the guide track; restore that and make it pass honestly."
    - "4. Yes, a fourth round on v239: the skirt, the second wing's track kept inside the picture on every screen (check where it ends), and the "camera closes in" help rung either visibly moves or goes. Ship v239 on its own as soon as it passes."
    - "5. Lift and wings moving only while he pulls: keep."
    - "Your defaults on the earlier open questions are approved."
    - (The defaults approved, as they were asked: v239 ships on its own; his drag does not turn the ship during the mission; from the seat he sees the mission's view, not the cockpit, until the tenth star; the house mid-mission restarts at step 1; after a minute the help picks the gold satellite; the sight is drawn, not an inset; patch saved at completion; hands-off completion by the ladder's last rung stays; the 3-2-1 goes back to 3 on release; no way back on the mission screen.)
    - ORDER NOW: v239 round 4 and ship -> one release per remaining ACT at v239's size (about 2 minutes, about ten brisk steps, no held pull over ~5 s), each plan to the law-reviewer first: dock and unload at the station; fix the telescope on a spacewalk; rescue the tumbling satellite; a free jetpack ride round the shuttle -> THE BIG FLIGHT: 3 or 4 different acts chained with a short steering leg between, a "big flight" card on the picker choosing acts he did not do last time -> patches (one per act) and the wall; replays / surprise / lamps where the parent places them (ask: not placed in this message).
    - The step lists below (10-13 steps, 8-12 minutes per mission) are the EARLIER brief: read them for each act's content, cut to an act of about 2 minutes.
  - **THE PARENT, 2026-12-10, verbatim:** "1. Extend the landscape-phone exception to cover the skirt at about 55 pixels. He plays on the iPad. 2. Yes, a fifth round: keep the 3-2-1 clear of every button on every screen, with a check on where it lands, and re-render 3, 2 and 1. Then the reviewers once more, the full harness, and ship v239. Queue the five notes for v240. Standing permission from now on: if a reviewer blocks only on a small, contained fix like this one (a placement, a framing, a check that measured the wrong thing), make the fix and run one more round without asking me. Stop and ask only for design questions or anything that changes how something plays."
  - **FOR THE NEXT ACT (the five notes from v239 round 4, the parent's "queue them for v240"):**
    - a. A wing's second track starts on top of the dimmed neighbour satellite (`*-dish-07-second-track`): start it clear of every other satellite's drawn box.
    - b. The drum's strip picture at step 7 shows wings where the drum drops a skirt: its own picture.
    - c. The flame is still small (~20 px glow under the box at firing): a real flame shape, bigger.
    - d. The capture knob's guard against a finger carried in from the reach (`capOld`, shuttlemission.js ~:418) resets on the first 1 px of movement; a real finger jitters: reset only past a deadzone, checked with a jittering finger.
    - e. Shared-check masking: on 844x390 the wings shared a check with the red skirt (fixed in round 5 if the split is done there; otherwise do it).
    - f. (v239 r5 reviewers) the 3-2-1: choose its place and size once at the 3 and hold them for the 2 and 1 (the narrow phone's 1 jumps to full size and drops ~27 px; the iPad drum's drifts ~10 px); a dark outline so a 1 over a white cloud or sand is not faint; in the portrait iPad chase view (gold, dish) it sits over the bay's control screen where the Earth picture comes next; its edge over the cockpit pillar on the iPad; if no spot is clear at the smallest step it keeps an overlapping one (unproved beyond the four screens); SAT30 reads `mk.numK`, not the painted font.
    - (also from the reviewers, smaller) the cue's minimum length (`chev*2`) runs past the part's end near the end of a pull; `m.camOff` may be stale after a view change mid-wings; stale words in shuttle_sat_checks.js (:21, :500-535, :1542); the lift/wing ghost could show a filled trail of what is pulled; the drum's colour and dim track; the lift track partly behind the hand pads.
  - [x] 1. DELIVER THE SATELLITE (v239 SHIPPED 2026-12-10, as a brisk ten-step act; the parent's length rule now makes it one ACT of a later flight): hold to open the bay doors; tap one of three satellites; drag the arm's hand to it; arm-eye capture; drag up to lift it out (it sways, settles); tap each antenna to spring it out; drag along each solar wing to unroll it; hold to release; steer back into a safe ring; 3-2-1 and hold to light its booster, it climbs away and a picture arrives on the control screen. Surprise: one wing stops halfway; he taps the ground dish or the astronaut and it unrolls. Bonus: a drum satellite that rolls out spinning like a frisbee.
  - [ ] 2. DOCK WITH THE STATION: steer the dotted path as the station grows from a dot; hold for radar lock; park in the box below it; the shuttle backflips while he aims a camera at its belly and taps to photograph the tiles; drag the arc round to the front; cross-on-cross approach, hold to creep; latches catch and the bounce damps; hold to pull the ring in, 12 hooks close; twist the hatch open; tap the ship's bell; lift the big cargo module across with the arm; drag cargo bags to their shapes; hold to undock and fly a loop for a souvenir photo.
  - [ ] 3. FIX THE SPACE TELESCOPE: steer to the bright star that becomes the telescope; arm-eye capture; lower it onto the turntable; drag the astronaut onto the arm's foot plate; carry them to the glowing door; twist each bolt out with the power tool; slide the old camera out and the new one in; sweep a finger to pop a panel of tiny screws into a clear box; hold to let the bent old wing drift away; unroll the new wing; drag three gyros into matching sockets; hold to release; it opens its lid and its first picture goes from blurry to sharp, then a gallery (pillars of gas, a deep field of galaxies, Jupiter, Saturn). Surprise: the last handrail bolt just spins; he taps "pull hard" and holds, and the rail snaps free.
  - [ ] 4. RESCUE THE TUMBLING SATELLITE: steer to the glinting tumbling satellite; park and hold station; drag the astronaut into the jetpack; fly the jetpack over (slow, steadied); circle a finger the way it spins until the spin is matched; line up the capture probe and hold to push it in, the spin stops; arm-eye capture; lower it into the bay; drag coloured plugs to matching sockets and its lights come on; tap a picture to choose: take it home, or fit a new motor, spin it up with a circling finger and 3-2-1 send it to high orbit. Surprise: the clamp bounces off and it wobbles; he taps the "call the ground" picture, night passes, and it's calm by morning.
  - REPORT PER MISSION: how long a first play-through takes in the harness, and renders of every step from the chase cam and the seat.
  - THE SUPERVISOR'S NOTES for the first plan review (questions, not decisions): the missions' length and the checklist strip supersede the old brief's "a few steps" and v236's 25 s hands-off completion (help now escalates over a full minute); "3-2-1" is the wind-up numeral the rules allow; "pull hard" and "call the ground" are PICTURES, never words; the gallery and the control-screen picture are original art; the patch wall keeps nothing he can lose; the shared machinery (checklist strip, help ladder, arm-eye inset, lamps, surprise pool, patch wall, play count) is built once in mission 1 and reused; the frame budget and the leaving matrix for a 10-minute sub-state; whether an 8-12 minute mission can be left by the house at every step and resumed or restarted.


- [ ] **SPEED: cut the waiting** (the parent's brief 2026-12-05; ahead of the shuttle's missions). Same quality bar. Harness and tooling only, NO game code. Target: the full harness under 15 minutes, and a feature like the shuttle's stage 1 from brief to shipped inside a day. Report the before and after numbers. Ship v235 first if its harness is already green.
  - [x] 1. MEASURE first (done 2026-12-05: 76% of working hours waiting on runs, 12% building, reviews and turnaround under 1% each; scripts and per-command logs were in the session scratchpad; full harness 56 min at v234, 76-100 min at v235 with shuttle_checks 65-91 min alone): for v234 and v235, where the wall-clock went -- building, waiting on runs, review rounds, idle. One table.
  - [x] 2. GPU (done 2026-12-06: `HARNESS_GL=metal` works and passes the same checks on 11 modules both ways, but saves almost nothing -- the slow modules step the sim without drawing; default stays SwiftShader): run the harness on the Mac's GPU (Metal) instead of SwiftShader for every check that does not compare pixels or judge milliseconds; SwiftShader only for the visual hashes and the solo timing checks. Prove the same checks pass both ways; report the speed-up.
  - [x] 3. Unpace (done 2026-12-06: noisy drive 5.0 -> 0.9 min, shuttle flights 22 -> 9.5 min, the robot and the track too, each proved frame-identical and each module keeping an asserted real-touch witness) the noisy drives and the noisy flights: prove an unpaced run gives results identical to the paced one, then run them unpaced.
  - [x] 4. Iteration (in force from 2026-12-06: written into every builder brief): builders run only the mapped modules between fixes. Full harness, race sweep, stream compare and noisy runs once, on the final tree.
  - [ ] 5. Parallel: with the GPU freeing the one-browser rule, a second builder works in its own worktree and ports while the harness runs. Say what must still run alone.
  - [x] 6. Review earlier (in force from 2026-12-06): the law-reviewer reads the brief and the plan before building starts; both reviewers' findings go to the builder as one list per round.
  - RESULT so far (2026-12-06): full harness 75.9 -> 65.2 -> 49.8 min, 1637/1637 (the shuttle module split in six, six shards, the leave matrix on reused pages, browsers really killed between the solo timing parts). About 200 min of CPU-bound sim remain; this Mac holds six shards; 15 min needs about three times the workers.
  - [ ] 7. Cloud runners (the parent's yes 2026-12-07; PILOT RUN 2026-12-07 on branch `ci-shards`, 9ec1115: 20 Linux runners, 26.0 min wall-clock against 49.8, 1564/1564 of what ran, `shuttle_apron_checks` cancelled at the 25-min limit (1.7x slower than the Mac, unexplained); ~305 runner-minutes, $0 -- the repo is public; visual hashes and the solo timing checks stay on the Mac, ~8 min. NOT under 15: race_track 22 min, titan 19.5, the inline phase 18, shuttle_apron >24 are single serial units -- split them or pay for larger runners. WAITING ON THE PARENT: is Linux an equal judge for all but the pixel and millisecond checks; `gh auth login` on the Mac so the apron log can be read and one command gathers both halves).

- [ ] **The SPACE SHUTTLE, flown the way the real one was** (from him, the parent's brief 2026-12-01). Normal game, every kid rule applies. One release per stage, full loop each, ship each.
  - MODELS: `models-src/space_shuttle.glb` (orbiter + tank + two boosters, for launch; "Space Shuttle" by Michél, sketchfab.com/Michel.Laborda.Gonzalez, CC-BY-4.0) and `models-src/discovery_space_shuttle.glb` (orbiter alone, for space and landing; "Discovery Space Shuttle" by rsatenza, sketchfab.com/rsatenza, CC-BY-4.0). Converted like the others (`build_models.js`), every letter, flag and logo removed (zero text), source and licence credited in the CHANGELOG.
  - [x] **STAGE 1: FLY IT.** (v235 SHIPPED 2026-12-06: 1634/1634; law-reviewer BLOCK, BLOCK, BLOCK, PASS -- the fourth round the parent's yes; render-critic BLOCK, BLOCK, PASS; stream SAME, race sweep 97/0, 22 noisy flights. The missions: four releases, one each.) A new picker card. Launch from the pad upright on its tank and boosters: 3-2-1, main engines then boosters light, steam cloud, clears the tower and rolls on to its back. The two boosters burn out and fall away together, on parachutes into the sea; the orange tank drops away at the edge of space. In orbit: Earth below, payload bay doors open. Home: a pulsing home button; it turns and fires its engines, re-entry with the glow on its belly, then a GLIDER with no engine: wide S-turns down to the runway, landing rings to aim through, wheels down, touchdown, the drag parachute. Assists so coasting in works; a miss is a bang and a free try from the last ring. Lands at the airport nearest where he is headed.
  - [ ] **STAGE 2 ONWARD: MISSIONS**, one per release, one drawn per flight and never the same twice running; each a few steps, aimed not timed, a big payoff, always skippable with the home button: (a) launch a satellite -- the arm lifts it out of the bay, he aims it and lets go, it unfolds its panels and lights up; (b) dock with the existing space station -- line up on the lights, a soft clunk, the station's lights come on; (c) fix the space telescope -- catch it with the arm, an astronaut floats out and swaps a part (nothing can happen to the astronaut), release, it takes a picture: a flash and a starburst; (d) rescue a tumbling satellite -- match its spin, grab it with the arm, bring it home in the bay.
    - [x] (a) the satellite: **v236 SHIPPED 2026-12-07** (1694/1694; plan reviewed first, law-reviewer BLOCK on the plan, PASS x3, BLOCK on a check (M16), PASS; render-critic BLOCK x3, PASS -- the fourth round the parent's yes; stream SAME; no new button -- the let-go is his finger lifting inside the hoop; hands-off it completes itself after 25 s, the parent's number; the seat window exempt from R1 with R4 in its place, the parent's fallback). Notes in Q-43. NEXT: (b) dock with the station.
    - [x] (b) dock with the station: **v237 SHIPPED 2026-12-08** (1733/1733; the plan BLOCKED by the law-reviewer before the build, nine amendments; law-reviewer PASS, PASS; render-critic BLOCK (the collar ring hidden at the slide's corners), PASS; stream SAME, race sweep 97/0; no new button; the slide a drawn offset only -- sh.P and sh.V identical to a mission-off flight; Tower Bridge's thud gated by distance). Notes in Q-44. Superseded by the rebuilt long missions at the top of this file.
    - [x] **THE MISSION PICKER** -- **v238 SHIPPED 2026-12-08** (1767/1767; the plan BLOCKED before the build, eight amendments; law-reviewer PASS, PASS; render-critic BLOCK (a way-back tile that read as a letter and was not in the brief: removed, the screen is cards only like the direction screen), PASS; stream SAME; direction did nothing to a shuttle flight on v237, the runway pick untouched). Notes in Q-45. (the parent, 2026-12-07; its own small release RIGHT AFTER the docking mission ships, ahead of missions c and d). For the shuttle, the New York / California direction screen is replaced by a mission picker: one big picture card per mission that exists (satellite now; station, telescope and rescue as they ship), no text. He taps one and that is the mission he flies. A relaunch restores his last choice, as direction does for the other vehicles. The shuttle always comes home to the runway nearest its launch pad, so it no longer needs a direction. Its rows in the leaving matrix, and a check that each card starts its own mission. NOTE (the supervisor's reading, to confirm in the plan review): this replaces "one drawn per flight and never the same twice running" for the shuttle -- he chooses, so the pool's draw and v237's alternation checks give way to the card; and "the picker always opens on the vehicles" still holds, the mission cards sitting where the direction screen sat.
  - EVERY STAGE: no text; no new button beyond what the stage needs (say which and why); nothing left on after he leaves (its rows in the leaving matrix); draw calls in budget; renders of launch, booster and tank separation, orbit, each mission step, re-entry and touchdown from the chase cam and the seat, checked by the render-critic. Report after stage 1 ships, with how many releases the missions will take.


- [x] **The giant ROBOT monster** -- "a BIG MONSTER he can shoot missiles at, and that attacks him." A machine, so the "nothing living" rule holds: a metal dinosaur as tall as a skyscraper, glowing eyes, stomping feet, a roar, steam vents. Toy-like and exciting, not frightening. Normal game, every kid rule applies.
  - STAGES (the parent, 2026-11-13: the defaults approved): **v218 SHIPPED 2026-11-14** (1444/1444; law-reviewer BLOCK, BLOCK, PASS; render-critic BLOCK, BLOCK, PASS) rises, wades, shot down by plane and helicopter, falls, rebuilds, the off-screen arrow; **v219 SHIPPED 2026-11-15** (1487/1487; law-reviewer PASS x3; render-critic BLOCK x4, each fixed; the parent: ship after the fourth unless it would confuse or frighten him) the three attacks -- only once provoked (his first hit, or inside 260 m), plane/helicopter only, shooting it interrupts a wind-up, never under 5.5 s from flash to impact. The boat is NOT part of this item: parked in section 10.
  - WHERE: it rises out of the sea off New York, visible from far away, and wades slowly along the coast. It never steps on the city. He cannot miss it from the New York runway.
  - SHOOTING IT: the missiles he already has (plane, helicopter, the boat's cannon). Aim at it and fire; aim assist as for other targets. Each hit knocks armour plates off with sparks and a clang, and it staggers. No health bar and no numbers: plates gone and lights going out. Glowing weak spots (chest, back, head) take bigger chunks.
  - IT ATTACKS HIM: it turns to face him, and every attack is announced (eyes flash, a wind-up roar) and can be dodged by steering: a tail swipe, a thrown boulder of scrap, a slow sweeping eye beam. A hit on him is a bang and a free reassembly where it happened. Nothing taken away. It never attacks while he is behind the picker or just reassembled.
  - THE PAYOFF: enough hits and it topples into the sea in pieces: a huge splash, fireworks, a victory horn. After a few minutes it rebuilds itself and rises again.
  - Never required, never blocking: he can fly away and it gives up.
  - HOW: a set-piece on the shared loop, registered in the event pool; solid in the one registry; all numbers in TUNE. Checks: hits register from each vehicle; every attack is announced and dodgeable by the noisy finger; a hit on him reassembles and never loops; it falls and rebuilds; nothing is left on after he leaves (its rows in the leaving matrix); draw calls within budget. Renders: rising, a hit, each attack, the fall, from the chase cam and the seat; the render-critic confirms it reads as a robot and is not frightening. Full loop, ship when it passes, then carry on.

##### 0. Housekeeping

- [x] **v214 (S2) Back where he was** (shipped 2026-11-13: 1333/1333, stream SAME, sweep 79/0, noisy drive seeds 11 and 23 clean, law-reviewer PASS) -- CARS-1 (a pull-over follows a relaunch), CARS-2 (the globe from the toy track), CARS-3 (a car's eject goes back to the motorway start), FLIGHT-1 (eject after London's heading switch faces the wrong way), FLIGHT-2 (eject during the landing roll). Built 2026-11-02 (da8823a); pushed 2026-11-13.

##### 1. The audit, v215

- [x] **v215 (S2) London, the race, the menu, offline** (shipped 2026-11-13: 1360/1360, stream SAME, sweep 79/0, law-reviewer PASS x3) -- LONDON-2, LONDON-3, RACE-1, HUD-1, HARNESS-1; and the v214 eject checks hardened (the eject seen to run, CARS-3 reads his heading, portrait and landscape).

##### 2. iPad and deploy (REVIEW findings 11, 12; Q-11)

- [x] **Deploy** (shipped 2026-11-13) -- GLBs gzipped by nginx (live config checked against the repo's before and after), `rsync --delay-updates`, one path list for deploy.sh and the gate (`deploy/shipped-paths.txt`, **Q-11**).
- [x] **Cache `btnControlRects` once per frame** (v216, shipped 2026-11-13: 1362/1362 -- the 1360 names and two new, stream SAME, law-reviewer PASS): measured once a frame (11-12 before on the plane in portrait), thrown away on a new frame, a change to a button or its ancestors, and at the end of the task.

##### 3. Harness, Track A steps 1-3

- [x] **A1** (shipped 2026-11-13: 1362/1362, no `module threw` on a green run; law-reviewer BLOCK then PASS) -- a module that throws is one FAIL, `<module>: module threw`, and the run goes on (`guardModule`, harness_shards.js; runModule and run_module.js both through it). The gate runs `harness_shards.js --selftest` and checks the wiring from the files (rule 12b).
- [x] **A2** (shipped 2026-11-13; gate-only, law-reviewer PASS x2) -- gate rules 14-18: every shipped file is in `ASSETS` (comments read out, `./` is not `index.html`); every `*_check(s).js` is run by the harness or named in `NOT_MODULES`; a typo in the `--run` map fails; three.js r128 and `GLTFLoader.js` pinned by hash; self-cases on the readers. `--run` follows a changed helper to the modules that require it.
- [x] **A3** (shipped 2026-11-13; gate-only, law-reviewer BLOCK then PASS) -- `gate.js --run` selects modules for `tune.js` by TUNE block (the readers of each block COMPUTED from cockpit/js, 45 aliases followed; `--tune-readers` prints them; rule 19: every block has a row), and for `flight.js`, `rocket.js`, `hud.js` (all three PARTIAL, said so). `TUNE.palette`, `TUNE.vehicles` and the loose numbers stay full-harness-only.

##### 4. Track B: leaving and sound (one per release, in this order)

- [x] **B1** (shipped 2026-11-13: 1400/1400, the 1362 names and 38 new; law-reviewer BLOCK, BLOCK, PASS) -- `scripts/leave_matrix_checks.js`: 24 modes x 8 exits (switch, picker, eject, bang, race, globe, the mode's own EXIT, relaunch), 176 cells run, portrait and landscape; each exit seen to happen and the mode seen to be left; what is left (tone, numeral, button, model) must equal its KNOWN table exactly, by the leftover's own name. Q-3, HUD-7 and Q-6 confirmed there; Q-7 not reproduced; it found Q-15 to Q-20.
- [x] **B2** (shipped 2026-11-13 as v217: 1403/1403; law-reviewer BLOCK, PASS -- round 1 silenced the crane's rumble through swing and fall for good; the hold now remembers what it quiets and puts back what no owner has rewritten) One `audioFrame(dt)` out of `update()`'s three audio tails (flight.js:377, :480-481, :766-775), no behaviour change; then call it from the picker hold -- fixes **Q-3** (stall warble, dive whistle and the tyre/hull/roar tones hold their last gain behind the picker).
- [x] **B3** (shipped 2026-11-15 as v220: 1490/1490, the 1487 names and 3 new; stream SAME, baselines untouched; law-reviewer PASS; the real Q-6 was the plane's wall bang only) `frameWorld` / `framePicture` / `frameControls` extracted verbatim; each early-return variant restated as a named subset, no behaviour change. Then, separately: `btnUpdateAll` in the bang variant -- fixes **Q-6** (buttons not recomputed during a plane, heli or rocket bang; the speed step can still be nudged).
- [x] **B4** (DONE 2026-11-15: v223 shipped the `police` row at the menu, 1507/1507, law-reviewer PASS, and its survey measured every other skipped row: none leaves anything he can reach by touch -- Q-22's roll is harness-only, Q-16's tyre tone is `rcStartRace`, not one of the three places; so no more rows) (STEP 1 shipped 2026-11-15 as v221: 1490/1490, same names; stream SAME; law-reviewer PASS -- the table `LEAVE`/`LEAVE_AT`/`leaveRun` in state.js, each of the three places running exactly its old rows in its old order. v222 shipped the `body` row (Q-18) and both checks on the table (gate 20; "leave order" in the leaving matrix). NEXT, one row per release, from the table's own grid: the rows a place skips that another runs -- the menu skips robot, track and audioHold; the vehicle card skips race; a start skips the cannon. For each, first show from the leaving matrix or a new failing check that the skipped row leaves something he sees or hears; a row with no leftover is not added.) One ordered `LEAVE` table from the three reset lists (state.js:126-176, :189-259, input.js:480-507), verbatim and in today's order (`eventsSpawn` draws from the stream); then each exit calls the table, one row per release.
- [x] **B5** (DONE 2026-11-15: v225 opted in `seaPlane` (its engine held after the take-off until the next visit), 1516/1516, law-reviewer PASS; and its survey measured every other tone over the whole leaving matrix and 17 places: nothing else he can hear is left sounding unwritten -- `crRumble` is held on purpose -- so no more tones) (the mechanism and the FIRST tone, `carTyre`, shipped 2026-11-15 as v224: 1510/1510, law-reviewer PASS; Q-16 fixed. NEXT, one tone per release, each writer surveyed first -- from v224's table: the race's crowd and surface tones; `stall`/`dive` need the bang's audio tail first (HUD-7); `boatHull` and `crRumble` are held on purpose and are not candidates as they are. Q-28's checks go first.) Tone ownership: `setTone` stamps the frame; an opted-in tone not written this frame is swept to zero at the end of `update()`. One tone per release.
- [x] **B6** Numeral ownership: `countdownTo(left, from, owner)`, only the owner clears; then `spCountStep`, one set-piece per release, the barge first -- fixes **Q-7** (a demolition count can start on top of a pointing set-piece's count: `demoTrigger` never asks `spCountBusy`, setpieces.js:174). crane_checks' frame-for-frame demolition is the canary. (v226: the ownership rule and the barge are in. v227: the monster truck is on `spCountStep`, traces SAME, and `spCountStep` stands a count down when he is taken out of its sight. v228: the rocket sled is on `spCountStep` with its `away` (its lamps read the returned numeral), traces SAME except where a check forced it counting kilometres away; the standing check fireworksbarge_checks m pins that no watched count is cut. v229: the launch site is on `spCountStep` with its `away` (its drawFog, TUNE), lsRnd draws and traces SAME except where a check held it counting kilometres away; m, h and the new o extended to it; in the snow and sky races it counts at most 1.43 km from him, drawn to 2.26. v230: the crane is on `spCountStep` with no `busy` and no `away` (he sits in it; the picker and a fresh start end it by crReset), traces of crane_checks (the canary), audit_hud_checks and leave_matrix_checks SAME; all five point-and-count set-pieces on the shared step, and fireworksbarge_checks g names every count still written by hand -- the demolition, the tower catch, the carrier, the police, Mars, the lock, the race, none point-and-count -- so a new one is red; crane_checks' go check now also judges the numeral and its sky class down as the swing begins (red by mutant). Left open: those seven keep their own code by design, and the crane's count runs on under the menu as it always has.)

##### 5. Track C steps 1-3: the race

- [x] **C1** (2026-11-16, harness only, no version: race_sweep.js races 288 seeded races -- 4 cars x 6 tracks x 6 paired seeds x 2 hands (noisy+taps, and race_drive's new `weak`) -- pinned in scripts/race_pin.json (UPDATE_RACE_PIN=1), every place/order/time compared; a race is a function of its seed and hand (fresh page, used page, 3 or 4 pages: identical); measured the noisy hand winning 46-67% a track, 60% overall (band 15-85% a track and a car, 30-80% overall, and he comes last somewhere); mutants: a renamed local 0 flips, the oval's aiMul +0.5% 48 oval races moved and nothing else, rivals +5% 282 flips and the band fails at 6% wins, +30% never wins; ~7 min more, the sweep ~30) The paired-seed race pin FIRST, in race_sweep.js: seeded races per car per track, results stored; a refactor flips zero; a wide hard band on the win rate; terrain.js, london.js, streets.js and `TUNE.track.ds` in the sweep's hash.
- [x] **C2** (v231, 2026-11-16: `rcAt(s, out)`, every one of its 32 calls on its own scratch made once at load (`rcAtQ`; 0 made in 40 s of racing on each track, rcAt hands back only what it was given); its survey found exactly two aliased callers, Q-1 and Q-2, and no other. Q-1 measured staged on HEAD: 67 of 223 straight places before a bend sent a rival across for the next bend, 81 of 86 places in a bend aimed wrong; now 0 (london_race_checks). Q-2: 30 of the 60 skirt triangles had no length along the track; now 0 (race_track_checks). The pin: all 48 London races moved (46 flipped, 2 drifted), nothing else; the noisy hand 16 -> 18 of 24 in London, inside C1 +-3, so no aiMul change; re-pinned and reproduced; stream SAME) (C1's lesson: a 0.5% change on one track moved every race there -- the pin says WHICH races changed, the band says whether the balance did; expect to re-pin with UPDATE_RACE_PIN=1 and read the band) `rcAt(s, out)` with caller-owned scratch (race.js:1000, :1575, :1623) -- fixes **Q-1** (London's rivals read the inside line from curvature up to ~130 m ahead) and **Q-2** (Snowy Peaks' tunnel skirt: `g0` and `g1` are one object). A behaviour change: RE-MEASURE London's balance and re-pin.
- [x] **C3** (v232: not a wait -- a swap on arrival, nothing held: models.js calls `rcBodyLanded` when a download lands and a rival made on its grey stand-in (`rcStandIn`) wears the real body at once, in the race, on the podium and in the kept set for every race after; drawing only, a rival keeps the size its race started with; built on vkQuiet(0), the page stream SAME and the swap's own draws 0 (47274 = 47274 on a cold load); audit_race_checks' four C3 checks hold the GLBs on the wire -- red on HEAD 3 of 4, each half red by its mutant; a failed download still races to its podium; the race pin 0 flipped, 0 drifted. Round 2, the law-reviewer: six C3 checks on three cold loads -- the swapped body on the deck and its step as the same car warm (red with the stand-in's lift), fitted to its podium step by the body drawn (`rcBodyLen`; was the stand-in's 7.6 m: 9.07 m drawn against 8.1 warm, red first), a giant's and a spin-out's swap, the Cybertruck landing off the podium stays hidden, bodies landing between races, every landed model judged "ready" -- and models.js calls rcBodyLanded outside its try with its own guard (a fault is a page error, never a "failed" model; red with the round-1 placement and a throw). And the render-critic's block: the landscape seat's dark slab was the driver's door card beside the dash, 0.2 m over the shelf since v195 -- door ahead of his eye now level with the shelf, armrests dropped to keep the box count (cabin build 220 draws both trees), race_checks' new scan red on HEAD in landscape, portrait unchanged) Wait for the rival models before the grid -- fixes **Q-10** (rivals stay grey sedans all session if the first race starts before their GLBs land, race.js:1226-1252).

##### 6. For him (one release each, every kid rule applies)

- [x] **Toy track: another loop.** (v233: the giant green loop, R24 -- 48 m, taller than the 40 m tower and the 36 m tall loop -- on fork D's straight-on way (D_safe: straight 64, rollers 22 + 14 as one run, loop offset 9 left, straight 6, S 36, straight 158 = 300 m along like the other D branches); tkRetryFor takes the start of a RUN of rollers (no existing retry point moves); its own green mesh on tkQuiet, stream SAME; seven track_checks (v233) checks incl. every fork sign's sight time against v232 (V232_SIGHT). Round 2 had it after the lamp on main2: it hid fork C's sign (0.4-0.6 s of both panels against 2.1-2.4 s) -- moved.)
- [ ] **Toy track: a bigger jump.** (v234 BUILT, NOT SHIPPED: parked whole on branch `v234-huge-jump-wip`, 2026-12-01, so the shuttle starts from v233. The law-reviewer BLOCKED it: track_checks' "never left swinging in the huge jump's landing valley" is red, 47/48 -- at rest at `B_huge:1:54`, finger off, he rolls back and swings 26.1 s (bar `VALLEY.settle` 25), carried over the sofa at 38.4 s; never stuck. That check was added after the 2026-11-17 harness run, so its 1573/1573 does not cover it. To finish: a real fix (more rollers on that climb?), never the bar; stream_compare SAME shown more than once; the ease's literals at track.js:915-917 into TUNE; fork B's sign is in clear sight only 0.35-1.5 s; a held LEFT at fork B was the plain span through v233 -- the parent to say yes. Rebase the branch's QUEUE/CHANGELOG/sw.js on whatever has shipped since.)
- [ ] **Toy track: a corkscrew.**
- [ ] **Toy track: a second fork.**
- [ ] **One loud hidden discovery on the Moon** -- found not shown, and LOUD when found (v209's quiet rover was "kind of a boring feature").
- [ ] (v233, the builder) The toy track's rollers allocate a `new THREE.Matrix4()` per roller per frame while he is within 900 m of the first roller (track.js tkPoseRollers, old: it spins them with a fresh matrix each); v233's 14 m of rollers add 6 more. A module-level scratch matrix would end it -- no behaviour change, left out of a feature release.
- [ ] (v233 round 2, the builder; OLD behaviour, identical on v232's first loop) Put on a loop's lower climb slowly (as track_checks' roll check stages it) at the slowest speed step, a held finger can leave him at rest on the climb for good: the motor's 6.5 m/s^2 at v=0 equals g*sin(41 deg), and nothing moves him until he lifts long enough to roll back to the rollers (giant main2@392, first loop main0@239, measured 120 s). Not reached riding in (rollers give >=39 m/s); "nothing is ever stuck" says it should not exist -- e.g. the motor's push at standstill above g on a loop section, or the rule "at rest stays at rest" never holding on a loop.
- [ ] (v233, the builder) Fork A's sign (over main0, just after the first loop) is hardly ever seen whole on v232 either: both panels in sight in one go for 0-0.2 s from behind in portrait, 0.4-0.7 s in landscape, 0 s from the seat (V232_SIGHT main0). Measured, not changed; the sight check holds it where it is.

##### 7. Small bug batch

- [ ] **Q-15** (the parent, 2026-11-13) The eject button is offered in the monster truck and the yacht and does nothing: `updateEjectControl` (eject.js:29-31) shows it, `ejectStart` returns false at eject.js:110 because `TUNE.eject.families` (tune.js:2215-2242) has no monster or yacht entry. Either make it work or don't show it. Found by the leaving matrix (B1): when fixed, its KNOWN entries for monster/eject and yacht/eject go red and come out.
- [x] **Q-16** (v224: B5's first owned tone -- carTyre swept to zero on a frame nobody wrote it; found reachable only by a card on the race button's own frame, the picker's hold already quieted it at his pace) (B1) A race started from a car at speed keeps the tyre tone for the whole race: `rcStartRace` (race.js:1297-1345) silences the horn and the police but not `carTyre`, whose only writer, updateCar (car.js:1190), does not run in a race (vehicles.js:172).
- [x] **Q-18** (shipped 2026-11-15 as v222: 1499/1499; law-reviewer PASS; the `body` row, the vehicle card only; the picture is Q-26) (B1) Leaving the Moon, Mars or the station for anything but a rocket keeps that body's ambient bed: the plane on the runway plays the Moon's. `spawnForTakeoff` clears `rk.onBody` only for a rocket (state.js:250-252), `applyVehicle` never does (state.js:126-176), and `currentBedName` asks `rk.onBody` first (audio.js:563). Every other reader of `rk.onBody` sees a body he is not on too. (B4's LEAVE table is where this belongs if it gets there first.)
- [ ] **Q-17** (B1) On the frame he is put back together after a bang his model is not drawn, in every vehicle the bang branch serves: flight.js:432 poses it hidden before :437-458 reassembles him. A one-frame blink. With B3.
- [ ] **Q-19** (B1) On the frame he bangs the eject button is still drawn: `updateEjectControl` runs at the top of `update()` (flight.js:371, eject.js:24-31), before that frame's bang, and the bang branch does not run it again. Q-6's family; with B3.
- [ ] **Q-20** (B1) On the toy track `vehSolid()` says solid (vehicles.js:127) where nothing asks the registry: car.js:865 hands the frame to trackUpdate first; the track's bangs are its own (track.js:975). REVIEW finding 18. Harmless today.
- [ ] **Q-4** Big Ben's bong never releases its 12 audio nodes a stroke (london.js:883-896, no `sfxOneShot`).
- [ ] **Q-5** In a race a spent turn is dropped by a short lift: no relatch allowance (race.js:1517-1521 against car.js:899-903).
- [ ] **Q-8** Wall-clock `setTimeout` in game code: car.js:1319, car.js:1337, lights.js:501, input.js:554.
- [ ] **Q-12** The view/gear debounce is 18 frames, not seconds: 0.6 s at 30 Hz (input.js:204-227).
- [ ] **Q-13** Rocket-start rivals are picked by roster index, not grid slot (race.js:1487).
- [ ] **Q-14** The oval's last-lap shortcut boom stays open after a race (race.js:629, :1885). Cosmetic.
- [x] **Q-21** (the siren half shipped 2026-11-15 as v223, the `police` row at the menu; the race-crowd half did not reproduce: the `race` row already runs there) (v217 builder) A chase siren holds its last gain behind the picker: `policeSiren`/`policeSirenB` (police.js:207-208) are written only from updatePolice (police.js:239), called from updateHighway (highway.js:1207, after the hold) and the bang branch (flight.js:425). Maybe also `raceCrowd` and the race surface tones (race.js:2579-2581), not reproduced: the matrix's race/picker cell is clean.
- [ ] **Q-22** (v217 builder) The runway roll survives a vehicle switch made without the cards: `applyVehicle` silences `VEHICLE_TONES`, and the roll (`setRolling`) is not one of them.
- [ ] **Q-23** (v217 law-reviewer, keyboard/harness only) A rescue begun on the frame the cards close keeps what the hold remembered and restores it when the canopy lands: the eject tail neither resumes nor forgets (audio.js AUDIO_TAILS.eject; flight.js:377). `audioHoldForget()` in the eject tail closes it.
- [ ] **Q-24** (v218) The pool's "never blocking" arm measures nothing for the fourteen older events: `scripts/event_pool_checks.js:110-116` reads `L.api.solidCount`, which does not exist (the getter is `__lp.solidCount`, main.js:202), so it is `undefined > undefined`. The honest read counts streamed town buildings and would go red for other members: it needs a measure of LIVE solids near him, as the coast row has.
- [x] **Q-26** (v223: leave_matrix 0d now compares the picture -- motorway, signal heads drawn and driven, light environment and values, fog, haze, birds, high jets -- against the same route from the Earth pad, over the plane, SUV, speedboat and helicopter, the London branch (harness-staged) and dad mode from all three bodies; one render pair; the station's Moon bed left pinned) (v222 law-reviewer) After leaving a body for a plane or car, nothing checks the PICTURE: the motorway and signal heads drawn (highway.js, lights.js `!rk.onBody`), Earth's light and fog (scene.js, sky.js), birds back (ambient.js). Add to `bodyLeaveInPage` (leave_matrix_checks.js 0d) as deltas against the same route from the Earth pad, and one render. Also unmeasured there: away to a boat or the helicopter, the vehicle card's London branch (input.js:326-327) from a body, dad mode from Mars or the station; and the station plays the Moon's bed (`currentBedName` knows only mars or moon).
- [ ] **Q-27** ((a)-(c) done in v224: the Earth reference asserts heads and jets > 0; 0e drives the menu in the pull-over, in pieces, at a real red and in a city; police.js's comment says a crash never ends it -- (d) open) (v223 law-reviewer; checks and one comment, no behaviour) (a) `leave_matrix_checks.js:1472`: the picture check's Earth-pad reference asserts only `env`, `birds`, `hwy`; add `heads` and `jets > 0`, or false-on-both-sides passes if the `ltUpdate` wrap stops seeing the call. (b) 0e opens the menu only in a running chase started by `policeStart(null)` on the motorway, portrait: add the menu during the pull-over's 3-2-1 (the numeral now goes, `countdownClear`), the menu while he is in pieces mid-chase (`pieces` then `police`), a chase begun at a real red and one in a city; assert the police cars hidden and the siren not written again behind the cards. (c) `police.js:241-242`'s comment still says "A crash ends it too": the opposite of the law, fix the words. (d) OPEN WITH THE PARENT: CLAUDE.md's chase sentence lists four endings (caught, outrun, backstop, fresh start); the menu is now a fifth in name, though every card off the menu was already a start.
- [x] **Q-28** (v225: bangGaps bounded at one a bang; the stay's hash said printed-not-compared, `swept 0` and no unwritten frame carrying the claim; the motorway row's `opened`/`parked` measured; the car wash, an eject from a moving car, the menu in a moving car and the race in landscape measured, all green on the v224 tree; audio.js's two comments agree; both details printed as JSON) (v224 law-reviewer; checks and one comment) `engine_sound_checks.js`: bound `bangGaps` (<= 1 per bang: audio.js's no-sweep-in-the-bang rests on a car being in pieces for one frame); the stay check's gain-trace hash is printed, never compared -- pin it or say `swept === 0` carries the claim; `leave_matrix_checks.js:1613`'s motorway row is handed `opened`/`parked` as literals, measure them. Unmeasured: a car in the car wash (flight.js:635 runs the frame tail without updateCar: is anything swept?), an eject from a moving car, the menu opened and shut in a moving car (tyres back, `tonesSwept` unmoved on the resume frame), the race start in landscape. audio.js:310's survey line says updateCar writes the tyres at 0 in the bang; :668-671 says nothing writes them in pieces: make them agree. And the stay check's detail prints as `[object Object]` in the shard log: print it as JSON.
- [x] **Q-29** (v226: the seaplane heard from the yacht and the prop overhead as well as the speedboat; the eject and dad mode mid-visit measured -- written to 0 while skipped, its own writer back on the first frame updateSetpieces runs; audio.js's survey line has both; the car wash renamed a characterisation; "written to 0" in the names) (v225 law-reviewer; checks and one comment) The seaplane's engine is swept on two ways through `update()` where its writer is skipped and nothing measures it: an eject inside the harbour's range mid-visit (flight.js:543) and dad mode entered mid-visit (flight.js:550): assert the engine is back on the first frame `updateSetpieces` runs again; and hear it from the yacht and from a plane overhead, not only the speedboat. audio.js:316-321's survey line for `seaPlane` leaves those two paths out: add them. The car-wash check cannot fail (parked, tyres already 0): rename it as the characterisation it is. The leftover checks read `tones.<name>.last` (the target), not the gain node: say "written to 0", not "at 0".
- [x] **Q-7** (v226: reproduced by touch -- flying south over the demolition with the barge counting, a missile from its button; fixed by B6's ownership rule, the missile kept until the numeral is free) A demolition count can start on top of a pointing set-piece's count: `demoTrigger` never asked `spCountBusy` (setpieces.js:174).
- [ ] **Robot, after v219** (the retro, 2026-11-15). (a) RENDERS THAT DO NOT SHOW WHAT THEIR NAME SAYS cost two of the critic's four rounds (an empty strike frame, a hit frame with no bang, a thud behind the camera, a called-off swipe named "mark"): `titan_renders.js` should assert each moment's own fact when it takes the frame (hit: `state.exploding`; thud: junk projected on screen; mark: the ring visible and projected inside the screen) and fail the render run otherwise. (b) The critic's standing notes, for the parent and the boy to settle, none a bug: the striped ring sits dead ahead in the plane and seat views and the game's cyan hoops mean "fly through me"; the boulder's ring barely closes on screen because his approach cancels the shrink; the eye flash does not read beyond ~200 m; the ambient birds cross close to the camera and read as dark shards; the junk on land is small in landscape; the helicopter seat's bang has no white flash where the plane seat's has (shared code).
- [ ] **Robot, for v219 or after** (v218 reviewers' notes): its arrow is hidden on an engaged approach, so after a bang into it he comes back facing New York with no pointer; from the seat a robot behind him puts the arrow on the top edge where the chase view says bottom; in landscape chase the badge can sit on his own wingtip; no check flies across `meshR` (2,100 m) to see solids come on with the body, never before; titan.js:887-888 (`0.35`, `16`), tnStartFall's `> 30` still outside TUNE; two unexplained translucent shapes in the renders (grey faceted in the sea in lowfront-chase_up, dark hexagon over the core in close-seat_up). OPEN WITH THE PARENT: the CLAUDE.md sentence for the pool rule's exception (eventpool.js header has the proposed wording).
- [ ] **Q-25** (v220 law-reviewer) The plane's missile and gear buttons show while he is in pieces: `btnMissileShows` (buttons.js:163-169) and `gearBtn`'s `when` (buttons.js:67) have no `exploding` test. Harmless or not is unmeasured. And `bangButtons` (slot_checks) covers the wall bang only, portrait, default view -- not the ground bang (flight.js:810), the gear-up bang (:787), landscape or the seat.

##### 8. Harness, Track A steps 4-5, and the picture baseline

- [ ] **A4** Inline `T-...` sections of headless_test.js into modules, one per commit, still called in place. Proof: the sorted PASS/FAIL name list byte-identical under `HARNESS_SHARDS=1`.
- [ ] **A5** One shared page rig, adopted one consumer at a time (run_module.js first).
- [ ] **More scenes in the visual baseline**: London, a boat, the HUD, a race. A deliberate, stated regeneration.

##### 9. LAST: the rest of the audit (he rarely uses the boats)

- [ ] **(audit, S2) The harbour** -- BOATS-1 (the drawbridge stays up), BOATS-2 (the lock never opens to the harbour again), BOATS-3 (the yacht's dead cannon button), BOATS-4 (garage and lock buttons in one slot).
- [ ] **(audit, S3) Water and the lock** -- BOATS-5 (the container in the hull), BOATS-6 (the lock's numeral follows him), BOATS-7 (the garage door), FLIGHT-6 (eject over the lock's water).
- [ ] **(audit, S3) Touch and the HUD** -- HUD-5 (horn over the picker), HUD-6 (double tap picks a direction), HUD-7 (engine roars through a crash), HUD-9 (rotate mid-drag), FLIGHT-7 (the route strip on the London crossing), FLIGHT-8 (the heli's resting palm).
- [ ] **(audit, S3) Leftovers and cost** -- RACE-2 (his car floating mid-race), RACE-4 (giant on the podium), DAD-2 (dad mode's GPU leak), DAD-3 (stall warble in dad mode), LONDON-5 (the frozen whale), LIFECYCLE-1 (every switch re-uploads the prototype), LIFECYCLE-2 (audio while hidden).
- [ ] **Q-9** The yacht has no way back if she is ever aground (no stuck timer; the speedboat's is boat.js:245-262).

##### 10. Parked, and bugs found along the way

- [ ] **PARKED until the parent says he wants it: the robot from the boat** (2026-11-13). No spawn change and no boat weapon. What it would need: a way for a boat to start off New York (`boatSpawn` boat.js:90-99 cannot today; the globe's New York card?) and a weapon -- the boat's "cannon" is a held WATER cannon that works only near the Californian fire rig (boat.js:430-487).

- [ ] (WAITING on a playtest report -- the fade-in is for if anyone notices it popping; nobody has) Snowy Peaks / Sky Glow Road skyline ghost pops at the cull depth (found in v179, accepted): past the fog's far edge a venue piece used to draw as a flat fog-coloured ghost on the skyline; it now appears at ~1.7 km view depth. If he or the parent notices a pop driving toward a venue, fade pieces in over the last 150 m instead of a hard cut -- readability only.
- [ ] (renders the critic would still like; not bugs, nothing failed) v187 power-ups: a slick at 20 m (chase and seat); a giant monster truck with a rival close by, a shield taking a hit, him driving over oil, a rival using boost, shield or giant -- `race_renders.js` item:/itemSeat:/hold: views. v181 spray: five rivals 15-25 m ahead of the seat camera; the staged near-puff row from the chase camera on sand, dirt and snow; his own spray from the chase camera, unstaged; a puff just past the bonnet hidden by it; Desert Dunes sand at dusk/night; a puff fading as it nears the camera -- `race_renders.js` bunch, closeSeat, puffAt, puffAtSeat, NIGHTF=.
- [ ] (v215, the law-reviewer, not blocking) Tower Bridge at the edge: a helicopter bobbing across the edge of "on the leaves" (15 m up, or 15 m/s) while a leaf is under `wallAt` flips rise/fall with no wait and restarts `ldTbHydraulics` each time (london.js `ldTbUpdate`); `rewarn` guards only down -> warn. A hold-off there, and a check that counts reversals.
- [ ] (v215, the law-reviewer, check gaps) audit_london_checks: the rising-leaf case never asserts he stands on the leaf (`onDeck`); the abandoned warning asserts no `tbOpens` delta of 0; only the rocket card is shown to still get the direction screen in London (yacht, monster truck); no check drives a car over the leaves and then lets the ship ask (the car now adds `deckOver.rewarn` to her wait). audit_harness_checks HARNESS-1 sees only whole-literal asset paths. `scripts/audit_eject.js` is not in gate.js's `--run` map.
- [ ] (v216, found by the builder) `updateHeliControls()` runs twice every frame (flight.js:389 before `btnUpdateAll`, and from `updateHud`, main.js:115): the ring is placed twice, the first time against last frame's buttons. A refactor: once, after the button pass.
- [ ] (v216, found by the builder) `btnHeldBleed` learns a button's resting glow whenever `pressed` is absent -- during the 0.08 s transition after a release it reads the pressed glow and can store too high a rest (buttons.js:273-280).
- [ ] (v216, found by the builder) slot_checks' "helicopter over the fire with a full bucket" scene sits at `FF.rig + 400`, which is not water: `bucketCanScoop()` is false and its `bucketPress` probably does nothing. Find water as the v216 section does.
- [ ] (v216, the law-reviewer, check gaps) the v216 rectangle probe drives one camera view only (never `viewBtn`/`camBtn`), not `rcFwSpot` (race.js:2000, the podium fireworks) nor dad mode's buttons; no check goes red with the `<head>` observer or the `frameCount` key removed (buttons.js:337, :343).
- [ ] (A1, the law-reviewer, for A5's rig) the real `runModule` has never been driven through a throw by a check (the self-test's loop is its own copy; gate 12b is a text match), nor the relaunch of a browser the throw took with it (headless_test.js:210-215). And `browser.process().kill("SIGKILL")` (headless_test.js:205, :213) may be a silent no-op: playwright-core's Browser may have no `process()` -- find out, since the solo phase relies on :205 (v177).
- [ ] (A2, the law-reviewer) the three live checks in gate 15's `NOT_MODULES` are dead, not hand-run: each demands an old cache name and throws on anything else (live_release_check.js:27 v85, eject_live_check.js:27 v86, helicopter_live_check.js:27 v87). Delete them or make them take the current name. And helicopter_polish_check.js:40 carries a check of its own ("ejection WxH returns", portrait too) that no harness module is known to cover -- see whether eject_framing_checks does.
- [ ] (A2, the law-reviewer, gate gaps) gate.js:118 counts a `runModule("./x")` inside `/* */` or under an `if`; `--modules` no longer lists a new, unlisted `*_checks.js` (plain gate and `--run` do fail on it); the helper-follow and rules 14/15's own loops have no case in rule 18.
- [ ] (A3, the law-reviewer, latent holes in gate.js's `gateTuneReaders`, none live today) a spread is not counted as a read (`...TUNE.car.speedSteps`, corvette.js, saved by the same line's other read); an alias made on a continuation line, by plain assignment or as a default parameter is neither alias nor read; a parameter default's identifiers shadow the global alias; a shadowing file's `X.key` is tested against the working tree's keys only (a renamed key drops the file that still reads the old one); a block handed on by a function (`vehSolidR()`) is invisible. A rule-18 case each. Also no case for `TUNE_NOISY` or for `--modules`' stderr notes.
- [ ] (A3, the builder) setpieces.js maps only to `audit_hud_checks` in gate.js's MODULES, though v213's real harness failure after a setpieces.js change was `crane_checks` (the demolition replay). And the selections are honest but big (`TUNE.car` 27 modules; a heli change over-selects london.js's 11 through a local `H.accel`).
- [ ] (B1, the law-reviewer, the matrix's limits) every non-seat row is read in the chase view only (the plane's, helicopter's and rocket's cockpit views never); a DURING leftover's key is the same for one frame and for the whole bang; a clean start cannot see a numeral its writer still claims but nobody ticks; `stillOn` has no self-test arm and only the toy-track flag of `notFresh` is proved; the self-test runs portrait only; distance-scaled world tones that follow him after a jump are not judged.
- [x] (v227: the barge and the truck, through `spCountStep`'s `away` -- out of their drawn distance the count stands down, nothing goes off, re-armed; fireworksbarge_checks h, by touch. The sled and the pad get it as they move on to `spCountStep`) (v226, B6's survey) A point-at set-piece's count follows him away: the barge's (and the truck's, the sled's, the pad's -- same code) 3-2-1 runs on after the go arrow in flight (skipToLanding starts nothing) and after an eject's fresh start (the start's clear takes it down for one frame, it is drawn again the next): its digits count down at the destination or the runway, and its payoff goes off out of sight. For `spCountStep` (B6's later releases): stand down when he is out of its range, as the demolition now does.
- [ ] (v226, B6's survey) Set-pieces count and go off DURING a race: the launch pad on the snow and sky tracks (three and two launches in one race), the rocket sled on the dunes (four runs, the first now after the green): their 5-4-3-2-1 is up in the sky over the race. Readability only, the parent's call -- v226 only stopped them counting over the grid's lamps.
- [x] **Q-30** (v227: all measured, fireworksbarge_checks h-l. (a) unreachable -- every count that never asks runs beyond any other count's furthest arm range plus 400 m/s for its whole count (closest: the demolition's missile reach from a New York rocket flight, 0.2 km to spare; the sled from a California one, 0.9 km); pinned (k). (b) unreachable by touch -- the race button's own picker stands every point-at count down before the card (l); a race left with the sled counting over it keeps the sled's digit and sky class (by touch); the green with another's 3 up keeps it (staged). (c) judged. (d) both drops red by mutant, a second holder (the launch pad) staged; and it found the block counting for up to 20 frames after he had gone (the landmark cull looks every 0.35 s), so the demolition now asks its distance itself (`demoInSight`). (e) every row refused whole, with and without sky (staged, j); the sled's lamps stay dark through a refused count. (f) done) (v226, the law-reviewer; v227's Part A) (a) a count that never asks `spCountBusy` is now refused WHOLE when another holds the numeral -- the carrier's catapult (setpieces.js:1033: the shove with no 3-2-1, "no unannounced bangs"), the lock's gates (lock.js:297), the tower catch (setpieces.js:502): find by measurement whether any set-piece can be counting where he is then; if one can, they ask or wait. (b) A race started with a set-piece's count already up puts the `race` class on that digit and the grid's own digits are refused (race.js:1343, :1477): measure it, and a race left with one up. (c) check d (fireworksbarge_checks.js:423) must judge that the sled DOES run after the green. (d) the kept missile dropped (`demo.want`, setpieces.js:246, :289) has no red; nor the kept missile behind any holder but the barge. (e) the refused path, and the `sky` class when refused, for the crane, launch pad, truck, sled (its lamps go to -1 on a refused count, rocketsled.js:590), lock, carrier, tower catch, Mars. (f) to watch in the playtest: a kept missile folds the block up to 5 s late, behind him.
- [ ] (v227, Q-30 b, found staged, not reachable by touch) a race started while another owner holds the numeral puts the `race` class on that owner's digit until the green (race.js:1343 adds it unconditionally): the restyle. Fix if anything ever reaches it: add the class only with the race's own digit.
- [ ] (v227, Q-30 a/e, not reachable by touch) refused whole, the carrier's catapult would shove him with no 3-2-1 and the lock's gates would move without one. Pinned unreachable by fireworksbarge_checks k; if a set-piece ever moves within reach, they must ask (`spCountBusy`) and wait.
- [ ] (v227, the builder) monster_checks' first page is not frame-for-frame repeatable on HEAD itself: two runs of the same tree differ by one or two frames between the launch pad's count and the barge's (172-174 frames) and in where the page's trace ends. Find the wall-clock dependency.
- [x] **Q-31** (v228: (a) REAL by touch -- the Corvette southbound at the bottom step through the launch pad's count, then the booster held: the truck armed at 128 m/s 2.33 km from a truck drawn to 2.26 and started/stood down every other frame for 0.6 s (19 times; no digit, no tick); fixed, the truck arms only when drawn (`mtDrawn`, monstertruck.js), red first by mutant; at the top step without the booster it arms 1.5 km from the landing southbound, nothing near. The barge's and the sled's car arm ranges stay inside their drawn distance at 128 m/s. (b) fireworksbarge_checks m, red by four mutants. (c) h judges `countAway`, adds the sled and the helicopter's go arrow and eject; in the car nothing takes him away -- no go arrow (btnSkipShows: never AIRBORNE) and its eject keeps his place on the road -- so h judges the car's eject leaves the count running and going off. (d) n, red with `demoInSight` reverted. (e) monstertruck_checks 6b, red by two mutants. (f) `lmCullR2()`, landmarks.js) (v227, the law-reviewer; v228's Part A) (a) the truck's `away` is measured from the TRUCK (346 m north of its landing) but a car arms within `carArmR` 2000 m of the LANDING: 2000 + 346 > the drawn 2262 m, so a car fast enough to arm at the cap (about 120 m/s: the Corvette's booster?) would start and stand down frame by frame for up to 0.7 s (monstertruck.js:369, :386) -- measure by driving it; if real, arm and `away` use one distance. (b) a STANDING check: every vehicle at its top step (and the booster) through a barge and a truck count, `countAway` stays 0. (c) check h judges `countAway` (it is printed only), and takes him away in the car's go arrow and the helicopter too. (d) a missile still in FLIGHT at the go arrow (`demoInSight`'s other case). (e) the truck's rev tone through its count is pinned. (f) `demoInSight`'s `2.1` is a second copy of landmarks.js:1314's literal: one name.
- [ ] (v228, the builder) the eject's fresh start leaves the `sky` class on an empty numeral for about 72 frames after a point-at count (v227's check h printed `-^x72`): no digit is shown, so nothing he sees; who takes the class down, and why that late, is unexamined.
- [x] (v229: on spCountStep with `away`; fireworksbarge_checks m and o drive every vehicle at it, coming at it and turned away) (v228, the builder) the launch site still counts by hand (no `away`): its car arm range and the drawn distance were not measured against each other -- when it moves on to `spCountStep`, extend fireworksbarge_checks m to it.
- [x] **Q-32** (v229: (a) m judges the top step (the slow run its bottom), the booster lit and over 120 m/s, the pad's count met on the unstaged run; `nodrawn` still red. (b) h's helicopter eject for all four (and the pad), h's pages shared a set-piece a page (20 runs' records identical). (c) `TUNE.rocketSled.drawFog`. (d) unnecessary: v228's east heading put his nose on the launch pad 0.34 km off and set it off during the sled's run; back to north. (e) judged in h, red with the stand-down's `sledLamps(-1)` dropped. (f) o: every m run turned round on the arming frame (staged), whole -- least margins barge 82 m, truck 132, sled 34, pad 58; red with the sled's or the pad's drawFog at 1.2. The one exception is a finding below) (v228, the law-reviewer; v229's Part A) (a) fireworksbarge_checks check m records `boost`, `cv`, `vmax`, `step` and judges none (:691, :737-744): judge that the booster was lit with a `vmax` floor on the booster runs and the step against the top step on the rest -- today the one guard on v228's `mtDrawn` fix goes green if the pad stops counting on that drive. (b) check h's helicopter eject runs for the barge only (~:506): the truck and the sled too, or its name says so. (c) the sled's drawn distance is a literal `TUNE.fogFar * 1.45` (rocketsled.js:571) and now decides its stand-down: `TUNE.rocketSled.drawFog`, no behaviour change. (d) rocketsled_checks.js:244's heading changed (0,1)->(1,0) with no reason stated: state it. (e) the sled's lamps and `sledRoar` after an out-of-sight stand-down are unread (rocketsled.js:590-594): dark and silent, with a mutant. (f) nothing drives or flies AWAY from a sled/barge/truck count at top speed (the sled's margin is 760 m by the numbers): pin it.
- [ ] (v229, the builder, Q-32 f) the monster truck's count from the Corvette's booster on the -s carriageway arms AT the truck's drawn edge (2258 m of 2262: v228's `mtDrawn` arms it the moment it is drawn), so turned round there it stands down in a frame (staged; o prints it). Unreachable by touch -- no car turns on the motorway, coming at it m sees it whole -- but any future way to leave the motorway right there (an exit, a turn) would cut it: arm a margin inside the drawn distance if that ever exists.
- [ ] (v229, the builder) the staged turn-away margins are thin where the speed is high: the sled 34 m (the Corvette's booster -s), the pad 58 m (the helicopter at 162 m/s), the barge 82 m (the booster). Pinned by o; a faster vehicle or a smaller drawFog goes red there first.
- [x] **Q-33** (v230: (a) o's edge exemption is the one key, `corvette truck -s booster away`; any other run armed at its edge is red. (b) h computes each piece's drawn distance and where it is drawn from (its drawFog), no literal. (c) race_event_checks: through d's, i's and p's whole races in all four cars, the pad counted 12x on the snow and 6x on the sky road, the sled 16x on the dunes, no stand-down, every count to its payoff; red with the pad's drawFog at 0.8 (1.25 km) and the sled's at 0.5 (0.78 km) -- the sled's at 0.8 stays green: on the dunes it counts within 1.25 km of him. (d) h: the pad's roar written 0 at its stand-down and every write after it 0, its arms from 0.44 rad to 0 with no swing out again; red with the stand-down's setTone dropped. (e) unreachable, measured: the rocket and the starship from both airports never come within 5.55 km of the pad (armR 1.4) and it never counts; in the booster rocket the pad's stack steps aside (heavyHeld) -- stated in h. (f) fireworksbarge_checks alone 495 s -> 358 s, no case dropped: the cost check's frames counted with the GL draws left out (the counts three's own, 10 and 20 both ways) -- drawn for real they left SwiftShader 78 s of rasterising that the next page's load waited behind; m/o's 7 pages -> 2 and j's 9 -> 3; the air runs start 200 m outside the drawn distance, not 3 km) (v229, the law-reviewer; v230's Part A) (a) check o's drawn-edge exemption (fireworksbarge_checks.js:813-822, :837) takes ANY car on ANY piece: pin it to the one stated key (the Corvette's booster, -s, the truck). (b) `2262` hand-copied at :591, :602: compute it per piece as m/o do (`drawnAt`). (c) the pad's (and the sled's, on the dunes) count INSIDE a race is unchecked: a race check that `countAway`/`lsStandDowns`/`sledStandDowns` stay 0 through a snow, a sky and a dunes race. (d) after an out-of-sight stand-down the pad's `lsRoar` is written 0 and its arms ease back (launchsite.js:640-646): unread; with a mutant. (e) the rocket and the booster rocket near the pad: can either be in a pad count and be taken away? measure; cover if reachable.
- [ ] (v230, the builder, Q-33 f) Modules that render frames for real to count draw calls queue SwiftShader work the next page's load then waits behind: fireworksbarge_checks' cost check left 78 s of it (its next page took 82 s to load, the rest 2.7 s). The same pattern -- `renderer.render` frame after frame for `info.render.calls` -- is in launchsite_checks:324, monstertruck_checks:321 and rocketsled_checks:400, and those three are SOLO for rendering frame after frame (harness_shards.js:47-49). Counted with the GL draws left out (three's counts are its own: fireworksbarge_checks 7), they may not need to be.
- [ ] (v230, the builder) fireworksbarge_checks alone is 358 s, at the 6-minute aim's edge; what is left is m/o (174 s: 89 runs, the cars driving 3.2 km by touch at the top step before anything arms) and ~30 fresh pages at ~2.7 s each. The next cut is a car start nearer the arm point (the drawn distance plus what the booster needs to reach 128 m/s), measured first.
- [ ] (v230, the builder, B6's crane mutants) the crane's own stand-down -- crReset's `countdownClear("crane")` -- is unobservable: dropped, no check goes red (crane_checks 49/49, the leaving matrix's crane rows the same), because every exit the crane has (switch, picker, relaunch) runs a fresh start whose countdownEndAll takes the numeral down in the same call. Belt and braces today; it would matter only if a way out of the crane ever skipped the fresh start. (A count left stuck is red at once: 30 of crane_checks; the sky class left on at the go was unjudged until v230's crane_checks go check.)

- [ ] **Q-35** (C1, measured) The monster truck wins 28 of 36 pinned noisy-hand races (78%: 5/6 on the oval, snow, beach and London; 4/6 on the dunes and the sky road), against the other three cars' 50-56% and v202's tuning to about half (11-12 in 20 a track). Six races a track is few, but four tracks at 5/6 is not noise. Inside the C1 band (15-85%), so not a KNOWN entry; the parent's call whether the truck's `aiCar` pace wants another look -- measure 20+ seeds a track with race_drive.js (RACE_TAPS=1) first, after C2 (which moves London anyway).
- [ ] **Q-36** (C1, measured) With the noisy hand he never finishes last: 0 of 144 pinned races; the weak hand is last in 39 of 144 and wins 3 (all in the monster truck, sky and London). So "he can come last" (v164) holds only for a much weaker hand; and the balance is a knife edge -- the rivals 5% stronger take the noisy hand from 60% wins to 6%. Not a bug; for the parent and the next playtest.

- [ ] **Q-34** (v230, the law-reviewer; Part A of the next release that touches these checks) (a) fireworksbarge_checks m/o: the air runs now start 200 m outside the drawn distance (the helicopter from rest) and only the speed STEP is judged (:770, :841-846): judge a speed-at-arm floor per air vehicle, so "at top speed" stays true (v230's margins printed 82/132/34/59 against v229's 82/132/34/58). (b) h's pad arms half (armsUp/armsAway, :617-631) has no stated mutant. (c) the cost check counts draw calls with GL draws stubbed (:282-296): "the same either way (10 and 20)" is pinned by nothing -- one real-draw comparison in the check, or drop the claim. (d) the crane's count running on under the menu (crane.js:265-270) is stated intended and unread: read the numeral, the rumble and the swing with the menu held open.
- [x] **Q-37** (v231: (a) a record run's receipt says `recorded`, never ok, and gate rule 11 says "recorded, not yet reproduced" until a compare run reproduces it (receiptVerdict, eight self-cases in the gate); (b) the check is "the weak hand comes last somewhere", the noisy hand's last places printed; (c) six pinned races, one a track, raced again every sweep on two fresh pages in reverse order, ~0.4 min; (d) the gate's self-proof mutates scripts/race_pin.json) (C1, the law-reviewer; C2's Part A, BEFORE its re-pin) (a) an `UPDATE_RACE_PIN=1` run never judges, yet writes a receipt with ok:true and the new pin's hash, and the gate reads only `hash` and `ok` (race_sweep.js:210-215, :241-243; gate.js:688-690): a record run must not satisfy the gate -- the receipt says `recorded`, and only a following compare run that reproduces the pin is ok. (b) the "he can come last" check sums both hands (race_sweep.js:178-179) and is green only on the weak hand: name it for what it holds (see Q-36, the parent's). (c) determinism is not a standing check: each sweep re-runs a few pinned races on a different page and in a different order and they must match. (d) the gate's self-proof does not mutate scripts/race_pin.json: a pin dropped from RACE_FILES would go unnoticed.
- [ ] (v231, the builder) With the noisy hand he now comes last once in 144 pinned races (London, after Q-1's fix; 0 before) -- for Q-36's question, not a bug. The weak hand still wins only in London and the sky (3 of 144).
- [x] **Q-38** (v232: (a) race_checks reads each scratch by name -- a made rcAtQ() on a top-level const line, one call site each, no literal -- red with rcAI on rcQBend (two sites) and with rcMove on `{}`; (b) a record run exits 1; (c) a 600 floor on the straight row (1278 measured) and a second case 1.56 m off the middle, both red with rcAI on rcQBend; (d) race_checks: 12 s of racing on the snow and London, rcAtQ called 0x, rcAt into 8 objects (4327 with the `{}` mutant), and the tunnel's q0 read on one line only; (e) rendered and looked at -- the far portal in the chase view inside and out, looking back at it from 70 m, his seat at 1850 and in landscape at 1830, the monster truck on the approach and the exit; and measured: through the tunnel from 160 m before to 200 m after, four cars x middle and both barriers, the game's own chase camera, rays to five points of his visible body against the lining, lamps, portals and mountain -- 0 frames of 11,568 with any hidden (the probe is red with the camera put 25 m aside: 450 frames). Nothing to fix) (v231, the law-reviewer and the render-critic; Part A of C3) (a) race_checks' "every rcAt call passes its own scratch" only counts a comma (:55-78): two sites sharing one scratch, or a game-side `rcAt(s, {})`, pass it -- make it read the scratch NAMES (each a declared rcAtQ(), each at one site, no literal), and say so in its title. (b) an `UPDATE_RACE_PIN=1` run still exits 0 (race_sweep.js:293): exit non-zero, the gate already refuses its receipt. (c) the Q-1 check stages one rival at lat 0 on line 0 with no floor on the `straight` row (london_race_checks.js:383): a floor, and one rival off the middle. (d) no standing check that the frame loop makes no scratch (the 0-in-40-s measurement was one-off), nor that nothing else writes rcTnQ.mid while rcBuildTunnel holds it. (e) frames not rendered: the FAR portal's cutting walls (chase, about at:2095, and looking back), a seat frame between 1830 and 1870 where the walls are largest, landscape seat at 1830, and the monster truck's chase view on the approach and the exit (does the whole wall stand between camera and car?) -- render, look, render-critic.
- [ ] **Q-39** (v233: (b) the cabin scan's rows carry raceOn() and race.phase, an in-race row is judged only in phase "race" and a world row only with no race on; (c) the scan dispatches `resize` after restoring the viewport; (g) car.js's armrest comment now says the landscape seat drew them as part of the slab -- (a), (d), (e), (f), (h) left for a race release) (v232, the law-reviewer round 2; Part A of the next release that touches the race) (a) no late landing is staged in the GRID phase under the lamps (audit_race_checks.js:214) -- the moment v232's prediction names; nor on a loop, flipped, or in the air. (b) the cabin scan's in-race rows never assert raceOn()/the phase (race_checks.js:664). (c) the scan restores the viewport without dispatching `resize` (:686): the next measure on the page can read 390x844's aspect. (d) in the first race of a cold load a swapped rival shoves at the stand-in's 7.6 x 3.4 m while drawn larger: compare drawn with shove size, decide whether to re-measure at the swap. (e) no standing check reads the page's stream position across a late landing; none that kit traffic sedans still draw after the stand-in's dispose (race.js:1290), nor that a second landing is a no-op. (f) race_sweep's record-run exit code has no self-case. (g) car.js's comment beside the removed armrests says no view drew them: wrong -- HEAD's landscape seat drew them at 39-53 scan points, part of the slab (r3); correct the comment. (h) render-critic round 3, frames not rendered: the Cybertruck landing mid-race; the portrait seat on the grid across a swap; the Cybertruck's own seat after the cabin fix; from the landscape seat on the grid the real Cybertruck's tail fills the windscreen below the lamps (as in every warm race).
- [ ] **Q-40** (v233, the law-reviewer and render-critic; Part A of the next toy-track release) (a) a short lift on the climb into the giant loop with the finger back down while still rolling back: by arithmetic the rollers throw him from mid-run at 24-34 m/s, he peels from up to 40 m and bangs (track.js:927-929); giantRoll (track_checks.js:495) waits 12 s and tests only the benign case -- stage it, measure it, and either feed it or stop saying he never falls. (b) giantRoll never sets the speed step: finger-off measured at one unstated step in one car; do slowest and fastest, three cars. (c) fork C after the loop: nothing measures that he can see both sign panels and get the full steer in during the ~66 m after the loop (v232 gave 80 m of straight); the lap sweep holds the steer all lap (:356). (d) the camera check (:583) casts against the channel meshes only -- not the lamp shade, the loop's legs, clips or fork C's gantry. (e) the loop's colour and the orange channel being whole either side of the split (track.js:331-338) are judged by no check. (f) the toy cars round the giant loop and him catching one there; where a peel from the top comes down. (g) critic: the unlit green deck is very dark and the car near black on it at the top; a blue rib stands across the trough between camera and car just after the loop (giant-out.png; also on the first loop); the olive band above the dash from the seat at the top -- old or new?; frames never rendered: seat going in and out, the fall and the come-back, the loop's feet and clearance beside the lamp. ROUND 2 (loop moved to D_safe): (b) is done (giantRoll: slowest and fastest step, three cars). (h) giantPeel's staged peels draw Math.random from the page's stream (track.js:981) and nothing re-seeds before the perf frame and noisy runs on the same page; the older peel check too. (i) nothing measures his view on D_loop and D_jump with the 48 m loop beside them. (j) "one more draw call" is not measured at the giant loop; tkRetryFor's run-of-rollers rule is exercised only there. (k) a held finger put slowly on a loop's lower climb at the slowest step hangs there for good (motor at v=0 = gravity at ~41 deg; same on the first loop on v232; never reached riding in) -- no check holds "never reached". (l) frames not rendered: left branch passing the green limb, right branch through the ring, top-down at the loop's foot, seat on the rollers and the S, fork D's sign from 40-60 m, the fall and come-back, a level landscape seat frame for the top-right roof slab.
- [ ] (v231, the builder) `rcAtOn` (raceevents.js) still returns a fresh object per call: build-time only (0 calls in a race's frame loop, measured), so left; the source check counts only `rcAt(` calls.
- [ ] (v232, the builder) A Playwright `waitForFunction` with no `polling` polls on the page's requestAnimationFrame, which every harness page stubs: if the condition is false at its first look it never looks again and waits out its whole timeout. Found by C3's repro (the rival GLBs let through, the wait sat 120 s; with `polling: 100` it returned at once). The model waits with `.catch(() => {})` -- race_checks:85, audit_race_checks:20, race_renders.js:47, corvette_checks:136, cybertruck_checks:122 and others -- then go on silently after 60-120 s, with the bodies still loading if they were. Give every such wait a clock `polling`, and make the model waits fail loudly.
- [ ] (v232, the builder) gate.js maps models.js to aircraft_orientation/cybertruck/corvette checks only: a models.js change (its loader calls `rcBodyLanded` since v232) does not select audit_race_checks, whose four C3 checks are what judge a body landing late. Add it to the map (gate.js's MODULES; left untouched by the C3 brief).
- [ ] (v232, the builder) After `page.setViewportSize` the game's camera aspect follows only on the window's resize event, which can run after the next `page.evaluate` starts: v232's cabin scan read the PREVIOUS viewport's aspect on three of its four viewports until it dispatched `resize` itself (its rows print `before`: 0.69 at 1180x820). race_checks' l and m (the door corner, the start lamps) and any other check that resizes then measures in one evaluate may be judging the wrong aspect. Dispatch resize (or wait for camera.aspect to match) in each.
- [ ] (v232, the builder; old behaviour, identical on v231) Off the line a rival that did not get the launch burst is drawn turned 35-50 degrees across its lane for about a third of a second: its drawn yaw is `atan2(latV, max(4, v))` (race.js:1689 and :1770, posed by rcPose), and at the green it is already steering across for its line at ~4 m/s while still doing 2-3 m/s. Measured on the oval, seed 5, him in the SUV, from each body's world quaternion against the track: Cybertruck -47 deg at frame 19 (v 3, latV -4.3), hatch -46 at frame 15, monster truck +37 at frame 15, all under 10 by about frame 40; the taxi, which bursts, 11; the Corvette and he 0-11. The same whether his finger is down or not, and frame-for-frame the same on v231. Drawing only: a minimum speed for the yaw's denominator larger than 4 (or the steer held until it is rolling) would keep them pointing down the road -- a feel/look call, not a bug fix.
- [ ] (v232, the builder) The rear-view mirror is drawn at the top right of the landscape driving-seat windscreen as a pale slate bar under the header (car.js carBuildCabin `hardParts`, the mirror, w 0.62 at y roof-0.13): the render-critic noted it in v232 round 2; it is the mirror, intended furniture, not changed. If he or the parent find it reads as a fault, the mirror's colour or a smaller one.
- [ ] (v232, the builder) In the first race of a cold load a rival on its stand-in races at the stand-in's size (7.6 x 3.4 m for the shoves) for the whole race, even after its real body lands (by design: the swap is drawing only, no mid-race size change); the next race measures the real body. So that one race's shoves depend on when the download landed. Unseen by the pin (every pinned race starts with the bodies landed). If it ever matters: per-car sizes in TUNE, measured once off the GLBs.
- [ ] **Q-41** (v235, the law-reviewer and render-critic, rounds 2-4; Part A of the first shuttle mission) (a) the engines lighting on the pad are hidden behind the orbiter until lift-off: a flame or orange flicker from "3", in chase and as a glow from the seat. (b) from the chase camera the ship covers what he aims at -- the next rings at the hand-over and the runway on short final. (c) from the seat nothing says he has rolled on to his back (no horizon), that the bay doors opened, or that the chute is out. (d) the tower sign at pad distance (~15 px) collapses to an I-beam blob: a wider cab or narrower foot. (e) the picker's heavy-rocket and shuttle cards are both an orange core with two white boosters. (f) the orbiter looks grey-olive in the New York and London side renders (shaded side?). (g) a yellow hoop and a red reticle from other set-pieces sit small inside the ring chain. (h) the visual hashes: HEAD against v235 moves six scenes by 13-19 cells (inside tolerance) and why is not stated. (i) the wander hand (seeds 17, 18) bangs many times on final before landing, as the plane does; PLAYTEST's v235 row names "banging short more than once and giving up" as the regression to watch. (j) frames never rendered: the seat during the roll with a horizon, the seat's own bang and reassembly, the house button's first appearance, the chute deploying and releasing, the boosters and tank after they leave frame, a missed ring, the pad before the count and after lift-off. ROUND 4 (law-reviewer PASS, its notes): (k) shuttle_checks ~1317: trucksAtHandOver and trucksOnFinal are recorded and never asserted -- assert both are home, so a hold that began late cannot pass. (l) shuttle_checks ~1414 / main.js ~127-138: the arrow's atEdge puts no bound on its slide along the edge -- bound it, or assert `out` when no button was in the way. (m) traffic.js:98-111: an air-traffic plane within 13 m sets state.exploding directly -- in the shuttle a bang with no alarm, past shBang (inherited from the plane, which has the same midair; traffic flies 90-230 m up within 700 m of the runway line, the band of his final): announce it or keep traffic off his path, and stage one in a check. (n) leave_matrix ~366, ~733: the shuttleGlide row leaves with the ring on screen, so "home arrow left up" cannot fail -- leave from a turned-away glide with the arrow asserted up; also behind the picker opened mid-glide. (o) the field sweep runs from one arrival direction per airport; the arrow when the target is the runway aim point past the last ring; the hold after a bang and come-back.
- [ ] (v235, the seed-4 hunt) The page's random stream is not repeatable across runs once the shuttle's lazy GLBs land: its position at the start of a flight varied (46,018 against 45,990 draws) and the launch steam cloud's reach with it (`steamFar` 115 m against 106 m between two runs of the same tree, both over the check's 100 m). It never touched a flight. Find what draws from the page stream when a model arrives (three.js ids on parse?) and put it on a quiet stream (`vkQuiet`'s way), or seed the steam.
- [x] (done in v235's retro: gate.js sends any file that touches the numeral to it, held to the check's own list by a drift test) (v235, the first full harness) `fireworksbarge_checks`' numeral source check went red on the shuttle's count and no builder had run it: gate.js's MODULES map does not send a new file that calls `spCountStep`/`countdownClear` to that module. Map it (any file naming those calls), so `--run` selects it.
- [ ] **Q-42** (SPEED, the law-reviewer's notes, round 2; Part A of the next harness release) (a) leave_matrix_checks ~1469, ~1725: invert `FRESH_ROWS` -- a row takes a fresh page unless it is on a proven-reuse list (the LEAVE_FRESH comparison its entry ticket), so a new mode's rows (the shuttle's missions) start fresh; a leftover that needs first-time state (a lazy model landing after he left) is not exercised on a reused page, and no seat row gets a fresh clean start; stale comments at ~91-93, ~1716. (b) harness_shards.js ~165: `HARNESS_GL=metal` is classed not-weakening though only 11 modules were proved both ways -- class it weak until a whole both-ways run is on file. (c) the SWITCHES table misses NOISY_VEH, NOISY_CITY, NOISY_STEP, NOISY_BOOST and HARNESS_GLFLAGS. (d) with a weakening switch the count line on stdout still reads N/N passed: put NOT A SHIPPING RUN on it. (e) harness_gl.js ~85-92: `killBrowser` returning false is read by nobody -- log it as a solo-phase problem. (f) nothing runs `noisy_prove.js`: it never exits non-zero on a difference and its default modes do not include the in-page comparison; make it a check or a gate receipt, print the first differing log entry, add a traffic-and-signal hash to its trace (one paced real-touch run in eight gave a different event log with an identical trace: the world around him differed, not he). (g) gate rule 21 reads only each `*_checks.js` file's own text: helpers, `Date.now()`, screenshots, toDataURL are not seen. (h) titan's in-page identity was proved on portrait-chase rows only; no isolated red run of its witness is on file. (i) six shards saturate the Mac (race_track 18.9 min against 13.2 at four).
- [ ] **Q-43** (v236, the law-reviewer and render-critic, rounds 3-5; Part A of the next shuttle mission) FOR THE PARENT'S EYE: (a) during the wait and the lift the house (which skips the mission) is the only gold-ringed control -- he may tap it before the hoop appears and never see the mission; consider dimming it until the hoop is up. SOUND: (b) london.js:1396 -- Tower Bridge shutting calls `thunk()` and a `noiseBurst` with no distance test: heard anywhere, in orbit mid-aim too (since v199; it is the let-go's own clank); gate the bridge's sounds by his distance from London. LOOKS: (c) the nose hoop clears the nose by 9-13 px from the seat and overlaps the nose tip in chase (port-chase-appear-2, land-chase-appear-2) -- more needs the aim's spot geometry moved, which the chase view shares. (d) land-chase-earth-sand-green: sand 52% against the 0.6 bar, a staging limit (the Earth cannot be turned far enough) -- a KNOWN FAIL that leaves shuttle_renders exiting 1, so its exit code no longer tells a new FACT failure from this one: stage it or mark it expected; the antenna runs into the dash line there and in land-chase-middrag. (e) held and seen from behind the satellite is a dull dark-gold box hiding the arm's elbow. (f) after a skip the freed satellite is not in the picture. (g) land-seat-baysat: the nose cropped, the left door under the buttons; port-chase-payoff/lit: the bay cut by the dash; the tail pods' saw-tooth from the seat window. CODE: (h) look-only literals outside TUNE in shuttlemission.js; ~110 Vector3 allocations a frame in the mission camera during the aim. (i) the seat fit places the hand after the let-go in the aim's frame `camQ`, not the live `sh.Q` (shuttlemission.js:530) -- turn the ship after the let-go in R4. (j) `t.dodge = null` on a traffic respawn is unstaged. CHECKS: (k) framing and hidden bodies after a view switch mid-aim; M2 on 820x1180; the 1.15x seat hoop compared with chase; a red run for R4d (a window kept open after the house press). (l) M16 rewinds the carrier's jet clock on the shared page and does not put it back. (n) RETRO v236: no playtest entry yet, nothing scored; the plan review before the build caught a timing window and a 3.5 s expiry before a line was written (keep it); `shuttle_renders.js` should assert each frame's CLAIM as a fact where it can (the critic blocked three times on frames that did not show what their names said). (m) stream_compare reaches SAME only through its retry: the load count is not repeatable on v235 either (38608/38616/38624; this tree once 38636) -- one SAME is not evidence until it is (with Q-41's lazy-model item). FRAMES NEVER RENDERED: the 25 s hands-off self-completion; the edge arrow to an off-screen hoop (is it letter-shaped?); the right hoop green, the left hoop held green in portrait; the moment the house is touched mid-aim.
- [ ] **Q-45** (v238, the mission picker; both reviewers, rounds 1-2; fold into the long missions' plans) FOR THE PARENT: (a) there is NO way back on the mission screen, as on the direction screen (opened by mistake: a card, then the menu) -- say if one is wanted; (b) a SLOW double tap on the shuttle's vehicle card flies the dock (the card under his finger once the cards come up full), stored and lit next time -- an unexplained run of docks is this. LOOKS / LAYOUT: (c) three cards at 768x1024 wrap 2+1 and SP6 calls it "even" -- fix the day the third mission ships; (d) the phone column is full at four cards (no room for a fifth or a "surprise me"); with four cards there is no room under them for the patch wall -- lay it out; (e) the dock card's colours (pale, lit, an orange ring) do not match the mission's opening (dark, unlit); (f) the two cards share one composition, each of four needs its own silhouette, and the shuttle under them does not read as a shuttle; (g) cards on the phone are 180 px in a 390 px column; (h) the dimmed HUD buttons ghost through the scrim behind every card screen. CHECKS: (i) M11 keeps the old spawn (origin 0): from his start two no-mission flights disagree on rnd because the clouds respawn by where the last flight left them -- make M11 work in his state by resetting the clouds before each of the pair; (j) the tap rule counts frames (18): at 120 Hz it is 0.15 s -- same exposure as HUD-6; (k) the dimmed cards and the tap rule while update() returns early (an eject behind the cards) are held by reading only; (l) SP10(b) records the slow double tap's outcome and does not pin it. NOT THIS CHANGE: (m) a blue motorway sign near the pad carries a white pictogram that may read as an I or a 1 (`1280x800-pressed-satellite.png` about x347 y382) -- render it close and judge.
- [ ] **Q-44** (v237, the law-reviewer and render-critic, rounds 1-2; fold what still applies into the rebuilt dock mission's plan) DECISIONS TAKEN, FOR THE PARENT: (a) his drag does nothing from the let-go to the end of the undock (7.4 s, 9.6 with the join; shuttlemission.js:974, :827) -- the builder's answer to a turned ship under a fixed camera, not asked for; the house gives the drag back at once. (b) the lit station drifts off in the picture through the turn and the burn after a completed dock (DK17's bar set at re-entry). LOOKS: (c) the house's gold ring is the same yellow as the hoop and the only coloured control before the hoop (with Q-43 a). (d) the lamp's dark phase is nearly invisible (dk-lamp-off). (e) dk-lit-1 looks like dk-contact; on a portrait iPad ~1.6 s of the 2.4 s light-up happens while the picture is still widening (25-97 of ~264 frames with part of the station out of the clear rect; only the end of `done` is asserted) -- assert each window is in the picture when it lights. (f) a skip while joined: sparks still ringing the port after the station has parted; in portrait chase the station pops out of frame. (g) his own ship's slab at the frame edge in the seat corners; the ring low near the dash at the back corners (seat c0-back, c1-back); the teal port on the Earth's blue limb; the station a stub at the top edge in the landscape wait. (h) yellow while the ring visibly overlaps the hoop's rim (he may lift early and get nothing). (i) the spent boosters on their parachutes ~3 km off turn near-black against the limb in every orbit (dashes on the horizon). CODE: (j) the giant toy track (191 draw calls) enters the dock seat camera's frustum from orbit, drawn and never seen -- do not draw the world below in orbit. (k) a pure UP drag slides along the top edge to a side corner, a different side in each view; from the start it slides sideways at once and nothing asserts direction or rest. CHECKS: (l) the house mid-aim from the CHASE view (the left-behind station through turn and burn); a finger held pushed over past the end of the undock; the glide to a stop after a dock skipped in join or lit; every way-home module still flies home only after a satellite. (m) RETRO, DONE 2026-12-08 (gate rule 2 now fails a function declared twice in one file; shown red on a planted `ldTbShut`): the gate's one-owner-per-name rule missed two declarations of one name in ONE file (`ldTbShut`, london.js: the second silently replaced the gate predicate and he drove through a shut Tower Bridge) -- a gate test for duplicate top-level function names within a file. FRAMES NEVER RENDERED: a lift with the ring half over the rim; the hands-off let-go itself; the seat at the instant of a skip while joined; a dock straight after a dock and after a satellite in one session; a dark Earth behind the grey station.

### PLAYTEST.md, 2026-12-11

#### Little Pilot — playtest log

The only judge that counts is the boy. The harness says the game works; this
file says whether it was worth building. `/cycle` reads it before choosing what
to build, and `/retro` scores each release's prediction against it.

**Parent: three lines after he plays, nothing more.** Say what he did, not what
you think it means. No entry is better than a guessed one.

##### What works / what does not

Written by `/retro`, only from three or more entries that agree.

- _(nothing yet — needs entries)_

##### Predictions

One line per release, written before it ships; marked by `/retro` only from an
entry below.

| build | he will … | outcome |
|---|---|---|
| v132 | find the toy track's exit lane on his own, and go again after falling out of a loop | open — the track was "the biggest hit" (2026-10-03); exit lane and loop falls not reported |
| v132 | get the first city junction to go where his finger pointed | open |
| v132 | be launched by the Mars ramps and drive at things on purpose | open |
| v133 | drive (or fly) back at the launch pad to make the rocket go again, and say "blast off" or count down with it | partial — found it and "likes the side boosters landing", wants to fly it (2026-10-03); going back and counting not reported |
| v134 | turn round and drive back past the brick wall to see the sled smash it again, and talk about the bricks flying | open |
| v135 | go back to the lake to set the fireworks off again, and ask to see them "one more time" | open |
| v136 | fly the helicopter down close to watch the monster truck squash the cars, and make the crunch noise himself | partial — found it and wants to DRIVE the truck (2026-10-03); helicopter and crunch not reported, and the helicopter blows up landing |
| v138 | in the car, look up from the road when the 5-4-3-2-1 starts and watch the rocket all the way up past the windscreen's edge | open |
| v138 | in the car, notice the brick wall's smash without being shown, and turn round at the next chance to drive past it again | open |
| v138 | in the car, slow down or stop by the lake to watch the fireworks finale (he is never asked to) | open |
| v138 | say the monster truck is "giant" or "huge", and drive up and down past it to make it jump again | open |
| v139 | land the helicopter on top of something (a tall building, the bridge or the big ship) on purpose, and take off again with no bang | open |
| v140 | on the toy track, hold left or right on purpose at a sign to choose the loop or the jump, and press the fast button to go faster | open |
| v141 | pick the monster truck, drive it off the big ramp, and go looking for houses and cars to squash (and say "crush" or make the noise) | open |
| v142 | pick the booster rocket, hold the throttle, and watch the two side boosters land without being told to look (and want to launch again to see it again) | open |
| v143 | drive the monster truck straight through houses from the driving seat on purpose, one after another, and laugh at the pieces |  open |
| v144 | pick the rocket sled, count "3-2-1" out loud with the lamps, and ride it through the brick wall again and again (more than three runs in a row without changing vehicle) | open |
| v145 | pick the crane, turn it to a different block of towers before each go (all three blocks within one sitting), and knock them down three or more times in a row without changing vehicle, making a "boom" or "crash" noise as they fall | open |
| v159 | pick the Corvette first, hold the booster down along the motorway for long stretches (more than ten seconds at a time) and look in the mirror or switch to the chase view to see the flames, making a "whoosh" or rocket noise | open |
| v160 | in New York with the Corvette, hold the booster down along the streets and say it is going fast, without noticing that it slows for every crossing; no more bangs in the city than with the SUV (none) | open |
| v161 | after a corner, he lets go for a moment and puts the finger straight back down at full, and the car carries on straight past the next street instead of turning again; nothing he notices, and no new complaints about the car "turning by itself" | open |
| v162 | driving around New York and California with a held finger, no bang into the back or side of a bus or car standing at a junction; the traffic still looks busy to him (cars queueing at reds, turning, crossing), and nothing he would call "stuck" |  open |
| v163 | in the chase view, turning a corner in New York or California, he never says the screen went black or that he cannot see the car; the camera coming in closer on a tight corner reads to him as normal |  open |
| v164 | he finds the chequered flag in a car and races; he wins some and loses some, and when he loses he says something like "again!" and taps the flag button rather than walking away; he talks about overtaking or the boost arrows; nothing about being stuck or the race being unfair |  open |
| v165 | when he wins he watches his car hop on the top step and says it is the winner or points at it; nothing about it flying away |  open |
| v166 | when he wins, he points at the cup on top of the podium or says he got the trophy; nobody asks why it is floating |  open |
| v167 | when he loses, he finds his own car on the screen straight away and watches it stop by the podium; he taps the flag to race again, not to get a better look |  open |
| v168 | nothing he sees changes: holding the booster to the end of the motorway, he turns round and goes again with no bang from behind |  open |
| v170 | he picks the dune card, and on the dunes he steers on purpose for the jumps and the dusty strip by the river, and asks for the "sand race" again |  open |
| v171 | he leans on a barrier with his finger held and keeps going without complaining about the bumping; he does not discover that hugging the wall wins (he still steers for the pads) |  open |
| v172 | in the monster truck he steers for the pads on a straight as often as in the other cars (he sees them coming); he does not say the monster view is "too high" |  open |
| v173 | he races whole races on the longer tracks without wandering off, and says nothing about them being too long or boring; on Desert Dunes he talks about the jumps (there are three now) | miss -- he played all the tracks and called racing "just circling the track" (2026-10-23): bored, though not with the length |
| v174 | he picks the mountain card, says "snow" or "tunnel" out loud, and races Snowy Peaks more than once in a sitting; he notices the car sliding wide on the icy hairpin or the lake without calling it unfair or crashing into a bank | partial -- he played Snowy Peaks (all the tracks, 2026-10-23); snow, tunnel, sliding not reported |
| v175 | he picks the beach card, makes a splash noise or says "water" or "splash" driving through the lagoon, and steers for the sandbar jump; he does not say the blue road is the sea or that he is "in the water" as if he had crashed | partial -- he played Beach Splash (all the tracks, 2026-10-23); splash and the jump not reported |
| v176 | he picks the sky card, says the road is "in the sky" or "up high" on the climb, steers for the sky jump, and asks for the sky race again; he does not say he is scared of falling off or that the blue road is the sea | partial -- he played Sky Glow Road (all the tracks, 2026-10-23); did not ask for it again, called racing "just circling" |
| v178 | nothing he would mention: in the Corvette's seat with the booster held he looks at the road ahead, not up at the mirror; asked where the flames are, he can still point to them in the mirror |  open |
| v179 | nothing he notices: every track, the runway and the cities look as before; on the iPad nothing he would call slow or jerky beside a race track or in a race |  open |
| v180 | nothing he would mention: on Snowy Peaks he calls the mountain with the tunnel "the snowy mountain", not a rock, and says nothing about grass or green on the snow |  open |
| v187 | in a race he steers for the glowing boxes on purpose, taps the big button as soon as a picture comes up, and talks about what he got ("giant!", "bubble", the ball); when a rival's ball spins him he laughs or says "again", not that it is unfair; he no longer says racing is just going round |  open |
| v189 | on Desert Dunes he points at the train or says "train!" before the jump, steers round at least one boulder on purpose, and asks for Desert Dunes again |  open |
| v190 | on Snowy Peaks he shouts or laughs when the avalanche comes down on the last lap, cheers or says "whoa" off the ski jump, and picks Snowy Peaks again |  open |
| v191 | on Beach Splash he points at the ship or says "boat!", steers off an orange ring on purpose at least once, and drives into a wave to make it splash |  open |
| v192 | on Sky Glow Road he steers to go through a ring on purpose (says "ring!" or aims at the next one), and leans or steers against a gust |  open |
| v193 | on the oval he shouts or laughs going upside down round the loop (or says "loop!"), and asks to race the oval again to do it again |  open |
| v194 | he holds his finger down through the three red lamps on purpose by his second race, and he cheers a flip or the slow-motion finish |  open |
| v188 | nothing he would mention: racing from the driving seat, every time he puts his finger down it steers -- no "it's not working" in the middle of the screen |  open |
| v181 | nothing he mentions about rocks or stones behind the car in a race; on Beach Splash he calls the white behind the car splashing or water |  open |
| v182 | nothing he mentions: at night in the Corvette's driving seat the mirror is dark like the sky, and when he holds the booster he still sees the flames in it |  open |
| v183 | nothing he mentions: on Snowy Peaks, the snow beside the track and behind the podium is all white, and he says nothing about mud or brown patches |  open |
| v184 | when he wins a race he looks up at the fireworks over the podium and points at them or says "fireworks"; nobody calls them rocks or blobs, and he still finds the flag button to race again |  open |
| v185 | nothing he mentions: flying or driving near Snowy Peaks, the snow round the track fades softly into the grass, with no zig-zag edge anyone points at |  open |
| v186 | nothing he notices: when he wins, each firework still bangs as it opens over the podium |  open |
| v197 | he taps the globe and picks London more than once; he names at least two landmarks out loud ("Big Ben", "Tower Bridge", "the big wheel") and flies under Tower Bridge on purpose; he hears Big Ben bong and says so; at least once he flies from New York across the sea to London |  open |
| v198 | he starts the car in London from the globe and drives over Tower Bridge more than once; he points out or names a red bus ("a double-decker", "a London bus") or a black taxi; he notices the cars driving on the other side (says so, or asks why) -- and he never gets stuck or lost driving there |  open |
| v199 | he waits at the gates (or hovers, or sails up) to watch Tower Bridge open for the tall ship, says "it's opening" or "the bridge goes up", and sails the speedboat up to it to make it open again |  open |
| v200 | he picks the London track card more than any other track for a while; he names something he races past ("Big Ben", "the bridge", "the palace"); he races it more than once though he may come last, and never gets stuck on a corner |  open |
| v201 | from the driving seat he watches the lamps and goes on green -- counts "three, two, one" with them or says "green!" |  open |
| v202 | he races the monster truck and wins some -- says "I won" in it, and picks it for a race again |  open |
| v203 | nothing he can see changes: no sign of it in play (a regression would be a boat or yacht that looks stuck or jittery) |  open |
| v204 | he notices the yellow fuel truck and the green cart waiting by the terminal and drives or taxis over to them |  open |
| v205 | nothing he can see changes (a regression would be runway lights that blink out as he turns towards them) |  open |
| v206 | he drives into the fuel truck on purpose to see what happens, and does it again |  open |
| v208 | nothing he notices (a regression would be the rainbow or the rings missing after a race, when he flies again) |  open |
| v209 | on Mars he spots the blinking light (or flies the drone over it), drives up to the sleepy rover, laughs or says "it woke up" when it beeps; drives round to make it follow him and stops to watch it spin; goes back to find it again on a later Mars visit |  open |
| v210 | on Mars he points at the stars falling ("stars!"), drives to them one after another and grins at each chime; he goes looking for the beams over the horizon; he cheers or says "fireworks" when the seventh sends them up, looks at the big star, and waits for (or asks for) the next shower |  open |
| v215 | nothing he notices: he no longer lands in dad's number pad from a double tap on the menu, no longer leaves London by carrying on after a relaunch there, and no longer sits frozen in the car wash after tapping the race flag (a regression would be the parent unable to get into dad mode, or the race flag missing after a wash) |  open |
| v216 | nothing he notices: the arrow home, the aiming dot and the helicopter's ring still step off his buttons as before (a regression would be one of them sitting on a button, or missing when it should show) |  open |
| v217 | probably nothing he remarks on: the menu is quiet behind its cards now instead of droning with the dive whistle, the tyres, the hull or the rocket (a regression would be silence where there should be sound after the cards close -- no tyres, no hull, no whistle in a dive, no rocket roar -- or a bang or pop as they go) |  open |
| v218 | at New York he follows the robot arrow (or hears the roar) round to the sea, shouts "the robot!" or "monster!", flies at it and keeps firing; whoops at the plates and sparks flying off; cheers or says "it fell down" at the splash and the fireworks; asks for it again or waits for it to come back (a regression would be fear -- turning away from it, not wanting to go near; or bangs he did not expect from flying into it, or the robot never seen because he never turns round) |  open |
| v219 | at the robot, when its eyes flash and the yellow ring and dots come up he swerves away or climbs, and laughs or shouts when the ball of junk splashes or the beam reaches where he was ("it missed me!"); says "it's throwing" or "laser"; when it does hit him he goes straight back at it; he shoots it while it winds up and sees it stop (a regression would be fear -- turning away from it for good, not wanting New York -- or not knowing where to steer: hit again and again without seeing the ring, or a bang he never saw coming) |  open |
| v220 | nothing he notices or remarks on: while the pieces fly after he flies the plane into a building the faster and slower buttons are gone and a tap where they were does nothing; it is back when he is put back together (a regression would be a speed button missing after the reassembly, a button flickering during the bang, or his speed different after a crash from what it was before it) |  open |
| v221 | nothing he notices or remarks on: changing vehicle, a fresh start and the menu button put away exactly what they did before (a regression would be something left behind after a change -- a helicopter's load, the cannon, the rover or astronaut, a race or a toy track still on, a tone hanging under the next vehicle -- or a different surprise event, ring line or traffic on the runway after a relaunch than the same relaunch gave before) |  open |
| v222 | probably nothing he remarks on: after the Moon, Mars or the station, the plane on the runway sounds like the plane at the airport (the apron's rumble, then the wind), and the car like the car, not the Moon's hollow hum; the sky and light are Earth's at once (a regression would be the Moon's hum or its dark sky back in the plane, the menu opened on the Moon taking him off it before he picks, or picking the rocket again not giving a fresh rocket on the pad) |  open |
| v223 | probably nothing he remarks on: chased by the police, he taps the menu and the siren stops while the cards are up; he picks a car and drives on with no police (a regression would be the siren still wailing on the cards or back after he picks, a chase ending when he crashes, or the menu changing anything when no one is chasing him) |  open |
| v224 | nothing he remarks on: the car sounds the same on the road, in the city, stopping and after a crash; a race started from a moving car has no tyre drone under it (a regression would be tyre noise cutting out or stuttering while he drives, or missing after a race) |  open |
| v225 | nothing he remarks on: in the harbour the seaplane still drones in, lands and takes off, and once it has flown off its engine fades away instead of humming on; the car sounds as in v224 (a regression would be the seaplane silent while it is landing or taking off, or any sound cutting out while he drives or sails) |  open |
| v226 | nothing he remarks on: flying south over the demolition and firing at it while the fireworks over the lake are counting, he sees one 3-2-1 and then the other, never a jumble of numbers and never a buzzing tick, and the towers still fall; the dunes race's lights count 3-2-1 cleanly with the rocket sled going after the green (a regression would be a countdown that never comes, a demolition that does not fall after he hits it, a number stuck on the screen, or a set-piece no longer going off when he points at it) |  open |
| v227 | he will probably remark on nothing: pressing the go arrow or ejecting while the fireworks barge or the monster truck is counting, the number just goes, and the fireworks or the jump are there to set off again next time he comes by; pointed at, both still count 3-2-1 and go off as before (a regression would be a count that vanishes while he is still watching it, or a barge or truck that no longer goes off when he points at it) |  open |
| v228 | he will probably remark on nothing: pointed at, the rocket sled still counts 3-2-1 with its lamps red, amber, green and runs through its wall; pressing the go arrow or ejecting while it counts, the number goes and the sled is there to set off next time (a regression would be a sled count that vanishes while he is still watching it, or a sled that no longer runs when he points at it) |  open |
| v229 | he will probably remark on nothing: pointed at, the launch pad still counts 5-4-3-2-1 up in the sky and the rocket lifts off, in the car, the plane and the helicopter, and in the snow and sky races as before; pressing the go arrow or ejecting while it counts, the number goes and the rocket is still on its pad for next time (a regression would be a pad count that vanishes while he is still watching it, or a rocket that no longer goes when he points at it) |  open |
| v230 | he will probably remark on nothing: in the crane, go still counts 3-2-1 up in the sky and the ball swings into the towers, and the other set-pieces count and go off as before, in the races too (a regression would be a crane count that never comes down, a swing that never starts, or a launch or sled run that stops going off during a race) |  open |
| v231 | he will probably remark on nothing: in the London race the other cars hold their line on the straights and cut the inside of the corner they are in, instead of drifting to the next corner early -- he may find them a little harder or easier to pass in the City corners, and he wins there about as often (18 of 24 measured races against 16); at the snow tunnel the snow walls of the cutting are whole, which he will not notice (a regression would be rivals bunching into a barrier, or a hole in the snow beside the tunnel mouth) |  open |
| v232 | he will see the SUV, the Cybertruck and the red Corvette on the grid of his very first race after opening the game, instead of grey saloons (and if one appears grey at the lamps it turns into its own car within a few seconds, without a pop he remarks on); the races themselves feel exactly as before (a regression would be a rival flickering, vanishing, or standing in the air when its car appears) |  open |
| v233 | he will shout that there is ANOTHER loop -- a big green one -- the first lap he goes straight on at the last fork, and will start letting that fork go straight on (not choosing the tall loop or the big jump) to ride it again (a regression would be falling out of the green loop on an ordinary lap -- it pushes him round unless he is somehow slow on its climb --, the toy track feeling slower, the forks' signs harder to read, or any other loop or jump suddenly failing him) |  open |
| v235 | he will pick the shuttle card the moment he sees it, hold the button through 3-2-1 and shout when the boosters fall away on their parachutes; in orbit he will find the pulsing house by himself, and after his first landing say "the parachute came out!" and fly it again straight away -- several flights in a row, more than any other vehicle that session (a regression would be: not knowing what to do in orbit, the roll on to its back confusing him, losing his shuttle in the booster smoke, the glide feeling like something being done to him rather than by him, or banging short of the runway more than once and giving up) |  open |
| v236 | in orbit he will see the gold satellite come up out of the bay on the white arm and say "a robot arm!" or "what's that?"; he will drag it at the glowing yellow hoop without being shown, lift his finger when it turns green and shout when the panels pop open and it lights up ("it opened!"); he will ask to launch again to do it again (a different corner next time), and press the house only after it has opened (a regression would be: pressing the house before the arm has moved because nothing seemed to be happening; dragging, finding the ship no longer turns, and stopping; not connecting his lift to the let-go ("it did it by itself" -- the arm only coasts in after 25 s of nothing); or the mission making orbit feel like a wait before the landing he wanted) | **hit, thin** (2026-12-07 entry: he flew the mission and his first word was "longer?" -- he found it, did it and wanted more; nothing was reported on the specifics: the hoop unshown, his lift as the let-go, the house) |
| v237 | on the flights that dock he will say "the space station!" as it comes down over the bay, drag the ship sideways under it at the yellow hoop without being shown, lift his finger when it turns green and watch it go up and clunk on, and point at the windows lighting up ("it's turning on!"); he will ask to launch again and be pleased when the next flight is the satellite and the one after the station again (a regression would be: dragging and expecting the ship to turn, then stopping when the ship slides instead; pressing the house while the station is still coming down because nothing seemed his to do; not seeing the hoop under the station from the seat; or asking "where did the station go?" when it drifts away) | open |
| v238 | after the shuttle's card he will see two pictures where the cities used to be, tap the station picture on purpose ("I want the space station!") and fly the dock, and next launch go straight for the satellite or the station by choice -- tapping the same one again when he liked it; a relaunch puts the shuttle back with his last mission's card lit (a regression would be: tapping the shuttle twice fast and wondering why nothing happened (the tap rule waits 0.3 s, the cards dimmed meanwhile); wanting a way back off the mission screen (there is none, as on the direction screen); or expecting New York / California and being lost). NOT THIS RELEASE: the house is still the only gold control before the hoop and now skips a mission he CHOSE (Q-43 a / Q-44 c, the parent's); the heavy's and the shuttle's vehicle cards look alike and now lead to different second screens (Q-41 e) | open |
| v239 | he picks the satellite card and does the whole act with his own finger, most steps after a short look, choosing a satellite on purpose ("the gold one!" / "the drum!") and wanting to fly it again with another one; THE LIFT, its own line: he keeps pulling up the track until the satellite is out (about four seconds of holding), and when he lets go and it stops he pulls again -- a regression would be a quick flick and a wait, or letting go mid-pull and thinking it is broken; the wings and the drum's skirt the same, each a short held pull; the 3-2-1 while he holds the satellite and the satellite flying off to a star are the moments he talks about; he finishes all ten without the house and no step feels long to him (a regression would be: tapping where a drag is wanted; lifting off during the count and not seeing why it stopped; a step where he waits for the help to finish it; the strip across the top read as buttons and tapped; the drawn round sight not read as "drag the knob into the circle"; or the house tapped mid-way). Scripted times: fastest 75-80 s, competent 89-94 s, slow (waits for the ghost each step) 324-334 s, hands-off 674 s; no held pull or hold over about 5 s. On the landscape phone the lift travels about 100 px and the skirt drops about 54 px, both the parent's named exceptions (2026-12-09, 2026-12-10); no check is red; he plays on the iPad. The 3-2-1 is placed clear of every button (full size on the iPad (but the portrait chase view of the gold and blue ones, a little smaller as before); on a narrow phone the 3 and the 2 a little smaller) -- a regression would be his finger reaching for the camera button under a numeral. Each wing's ring sits nearer its root (`wings.ringAt` 0.3). APPROVED BY THE PARENT (2026-12-09): no ship turning by his drag mid-mission; the mission's view from the seat until the tenth star; the house mid-mission restarts at step 1; after a minute the help picks the gold one; the lift and the wings move only while he pulls. NEXT: each remaining act at this size, one release each, then the FLIGHT that strings 3 or 4 of them with a short steering leg between | open |
| v240 | he picks the station card and does the whole act with his own finger, most steps after a short look; he says "it's coming!" as the station grows from a dot, laughs at the backflip and taps each tile patch as it stops, and shouts when the bell DINGs and the windows light up one by one ("it turned on!"); he puts the bags in their shapes without being shown and wants to fly it again; competent about a minute and a half (a regression would be: dragging the cross-on-cross and lifting before the crosses meet so it never creeps in, or dragging the module and expecting it to follow his finger straight across instead of along its way round) | open |

##### Entries

Newest first. Copy the block.

```
###### YYYY-MM-DD — vNNN — about N minutes
- Went to first / stayed longest:
- Did again and again / said out loud:
- Stuck, lost, bored, or broke:
```

###### 2026-12-07 — v236 (the shuttle's satellite mission) — from his dad
- Went to first / stayed longest: flew the satellite mission.
- Did again and again / said out loud: his first word was "longer?".
- Stuck, lost, bored, or broke: nothing reported; the mission was over too soon for him (the parent's reading: rebuild the shuttle missions long -- 10 to 13 steps, 8 to 12 minutes; the brief is at the top of QUEUE.md).

###### 2026-10-30 — v209 (the sleepy rover) — from his dad, as written in QUEUE.md
- Went to first / stayed longest: not recorded.
- Did again and again / said out loud: not recorded.
- Stuck, lost, bored, or broke: the parent found it "kind of a boring feature" and asked to be surprised: something to DO, with a big payoff.

###### 2026-10-29 — the build live then (v208) — from his dad, as written in QUEUE.md
- Went to first / stayed longest: "my son really enjoys the space themed things".
- Did again and again / said out loud: "the little drone on mars was super cool, we didn't even know it was there and discovered it".
- Stuck, lost, bored, or broke: nothing reported.

###### 2026-10-25 — an idea of his — from his dad, as written in QUEUE.md
- Went to first / stayed longest: not recorded.
- Did again and again / said out loud: London was "my son's idea" -- a third city across the sea.
- Stuck, lost, bored, or broke: nothing reported.

###### 2026-10-23 — v186 — from his dad
- Went to first / stayed longest: played all the race tracks.
- Did again and again / said out loud: says racing is "just circling the track".
- Stuck, lost, bored, or broke: bored -- nothing happens in a race but driving round.

###### 2026-10-19 — the build live today (v170/v171, the races) — from his dad
- Went to first / stayed longest: the races (the oval and Desert Dunes).
- Did again and again / said out loud: wants the tracks LONGER.
- Stuck, lost, bored, or broke: nothing reported.

###### 2026-10-03 — v138 — from his dad
- Went to first / stayed longest: loved the new set-pieces; the giant toy track was the biggest hit.
- Did again and again / said out loud: wants to FLY the new rocket (likes the side boosters landing); wants to DRIVE the monster truck.
- Stuck, lost, bored, or broke: helicopter gets the ground warning near land and blows up most times he tries to land.
