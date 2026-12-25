"use strict";
// ---------------------------------------------------------------------------
// WORKING RULES -- MISSION CONTROL'S VOICE (v245, every act v247; VOICE.md is binding, and its scripts are the parent's,
// word for word).
//
// THE ONE OWNER of speech: nothing else in the game starts a spoken line. It tells the shuttle's five acts
// (shuttlemission.js) and says a mission's NAME when he taps its card; everything else is silent. It READS the act
// (sh.m, its kit run m.k) once a frame and writes nothing of it: the steps never wait for the voice, and an act flown
// with the voice off (vo.off, a HARNESS-ONLY switch: no code under cockpit/ sets it) is the same act frame for frame.
//
// THE TABLE (VO_ACTS): each act's lines by its rows' KEYS, never by index alone -- VOICE.md numbers each act's lines in
// its row order (the rescue's carry and finish split by his choice, sh.m.choice: home or boost). voice_checks VO1b
// holds the table to the registry: every row of every act has a step line and a hint, and nothing else is listed.
// Each act: its opening, a step line and a hint per row, its celebration (`end`: the row whose PAYOFF it plays at),
// and the satellite alone its 3-2-1 (`count`) and its celebration in two halves (`halves`).
// THE CHEERS (v252; the parent, 2026-12-13: "Mission Control is so proud" came up too often): each act's `cheers` maps
// every row but its `end` to its OWN cheer(s) (VOICE.md's `### act cheers`, cockpit/audio/voice/cheers/), no two rows of
// an act sharing one; VO_CHEER_ANY is the general pool. A cheer is the row's own (a general one about one time in
// TUNE.voice.cheerAny), never one already said in this act -- so never twice running -- and every row has one left.
// "Mission Control is so proud!" (VO_PROUD) is no row's cheer: it is said ONCE, right before the celebration (the
// satellite's: before its second half, as the picture arrives), and nowhere else.
//
// THE FILES: cockpit/audio/voice/<dir>/<id>.mp3, each in sw.js ASSETS (cached for offline). Fetched and decoded through
// the game's own audio context (audio.js audioCtx: made on his first touch, as iPad Safari unlocks audio). MEMORY (the
// iPad): only ONE act's lines are decoded at a time -- his chosen act's (shm.chosen, or the act he is flying), from the
// moment he is in the shuttle; choosing another drops the first, and leaving the shuttle drops it. (v252) The act's
// lines include its own cheers, the general pool and "so proud" (no other act's cheers). The five names stay (small);
// they are decoded when the mission screen opens (voLoadNames, input.js), so his tap never misses. A line whose file
// is not decoded yet is dropped, not waited for.
//
// THE CLOCK is the game's: vo.t advances by the frame's dt (voFrame, called at the top of update(), flight.js), never
// by performance.now (the harness stubs rAF). A line speaks from t0 to t0 + its length; on the audio clock it is
// scheduled no earlier than the last one stops, so the two clocks both say one voice at a time.
//
// ONE LINE AT A TIME (vo.cur). A new line waits for the one speaking, or CUTS it (faded over TUNE.voice.cutFade, then
// stopped; the next starts after) when it matters more:
//   - he finishes a step: its step line or its hint is cut, and a CHEER plays (the row's own, or one of the general
//     pool; never one said before in this act; the voice's own stream); ONE cheer waits at most (v252 r2): the newest
//     step's -- a step done before the last one's cheer could start takes its place, a step already moved past is not
//     cheered -- dropped if it cannot start within cheerLate of his step (or of the opening's or the cheer's end it
//     waits on), and never said where it would hold the step's line he is now on past lineLate
//   - the act's PAYOFF (its `end` row done): "so proud", cutting whatever speaks, then at once the celebration, instead
//     of a cheer -- the dock's
//     as the goodbye loop and flash begin, the telescope's as the gallery's last picture (Saturn) shows, the rescue's
//     home or boost line (his choice) as it is stowed or climbs to the star, the ride's as the sun rises
//   - the satellite's booster: "Three", "two", "one" (three parts of count.mp3) each cut in under its own digit while
//     his finger holds the count (he lets go: the count stands down and its voice is cut with it); it fires: the
//     celebration's first half; the picture arrives: "so proud", then its second half
// THE ORDER: the opening as the act starts (only within openLate of it; its file still loading, it is waited for that long), a breath, then step 1's line. Each step's line
// as its step starts (the kit's "do"), once, after the last line and a breath -- and DROPPED if he has already done the
// step (stale). A step's HINT if he stalls: hintAt of no progress (the kit's own idle clock), hintGap since the voice
// last spoke, and only if it ends hintClear before the kit's ghost hand (t3) -- so the hint always comes first.
// THE NAME (voName, from the mission card's tap in input.js -- the tap is the user gesture, so the audio is unlocked):
// it starts at the tap that closes the mission screen, cutting nothing he needs (nothing speaks behind the cards). The
// launch never waits for it; the act's opening queues after it and never cuts it.
//
// THE NEXT ONE ALREADY ON (v293, voTail): he may tap the radio button while a rescue's "so proud" or its celebration is still being said. That one is said
// to its end, a breath, and then the next one's opening, however far he has got in it by then; neither is cut. Any way out ends both.
//
// SILENCE: nothing plays behind the picker (menuOpen), in pieces (a bang), with the page hidden, or once he has left
// the act (the house, a vehicle switch, another mission, anything that ends sh.m) -- the name the same, out of the
// shuttle: the line speaking is cut that frame and nothing is queued. The picker put away, the act's voice goes on (a
// step line it cut is said again).
// DUCKING: while a line speaks the engine (engines.js engVoiceDuck) and the roar (audio.js audioVoiceDuck) sit at
// TUNE.voice.duck; back to 1 the frame it stops. The game has no sound-off state; the voice goes through the master gain.
// Every number is in TUNE.voice. Nothing of it is drawn: zero text.
//
// (v255) THE PICKER (the parent, 2026-12-13: "Add voice to the picker"; VOICE.md "The picker"): every card he taps says
// its name -- a vehicle's (input.js, the vehicle card), a place's (the place screen's and the globe's, london.js), the
// rocket's destination's -- with voCard(kind, key), a `pick` line (VO_PICK, cockpit/audio/voice/picker/); a mission card
// says its name as since v247. Each is called AFTER the tap's own work: the start never waits for it, and with the voice
// off (vo.off) the tap is the same, frame, state and draws. THE NEWEST TAP WINS: a pick cuts whatever speaks (faded over
// cutFade; a step line cut is said again, as behind the picker) and starts at once; a mission's name cuts a pick the same
// way; nothing queues. A pick is the one line that plays BEHIND the cards (the next screen comes up under it) and on into
// the game, in or out of the shuttle: only a newer tap, a bang, the page hidden or the voice off cut it (voPickCuts); an
// act's lines wait for it to end, as for any line.
// (v256; the parent, 2026-12-13: "download and decode all of them while the game is loading, before his first touch, so
// the only thing waiting on the touch is permission to play") THE PICKER'S FILES are fetched AND DECODED as the page
// loads, all 23, before any touch, and kept, small, for the session (vo.pickBufs). The decode runs in a load-time
// decoder of its own (voPickLoadCtx: an OfflineAudioContext, which makes no sound and so needs no touch) -- NOT in the
// game's audio context: audio.js still makes and resumes that on his first touch, exactly as before, for everything.
// Where that context then runs at another rate than TUNE.voice.pickRate, each line is decoded once more in it (till
// then the first decode plays, resampled). A fetch or a decode that fails is tried pickRetry more time(s), then left.
// Every later launch has the files from the service worker's cache (sw.js ASSETS, the very URL voPickUrl asks for;
// voice_checks VP11) -- never add a query or a fetch option to that request.
// A NAME NOT READY AT ITS TAP (not decoded, or the audio not yet running) waits (vo.pickWant, one only: the newest)
// and is said the frame it can be, WITH NO TIME LIMIT, WHILE HE IS STILL ON THE PICKER (menuOpen). Once he has left
// the picker (the game started) a name not decoded is dropped that frame: it never arrives late over the game. One
// decoded and waiting only for the audio to run (his first touch) is said over the start if the audio runs within
// pickUnlock of the tap. The page hidden drops whatever waits (the clock stands still while hidden). voPickWaits.
// (v269) THE PLANES' TOWER (the parent, QUEUE.md 1b; VOICE.md "The planes' tower"): a second voice, Matilda, for the
// planes only (vehKind() "plane": the little plane, both jets, the fighter). voTowerFrame READS the flight once a frame
// (state.phase, state.approachLatch, flags.touchdown, where he is against AIRPORTS) and writes none of it. Four events:
// the take-off (TAXI -> ROLL), lined up (the approach latch rising; never twice within tower.approachGap), the
// touchdown (flags.touchdown up, LANDED), the hello (the first time this session he is airborne within
// tower.helloDist of an airport whose place he has not been at; on the ground in range -- where he starts -- counts as
// been, silently). A few variants each (VO_TOWER), never the same twice running, on the tower's own stream. Same-frame
// events: the last of [take-off, lined up, hello, touchdown] wins (the skip button: the hello beats lined up). ONE
// line: the newest of hers cuts hers (cutFade; but "lined up" waits for her hello, helloHold); Brian speaking (a picker line, a name) -- hers waits up to tower.wait,
// else is dropped; a newer card tap cuts hers. QUIET (cut, nothing queued, nothing said for it after): a bang or the
// eject, dad mode, out of a plane, behind the picker, the page hidden, the voice off. A hello found in range during a
// bang, the picker or the page hidden waits for him to be back (it is not used up). Her files (tower/, VO_TOWER_FILES)
// are fetched and decoded as the page loads, with the picker's (VO_EARLY_FILES), so the first take-off has its line.
// ---------------------------------------------------------------------------
const VO = TUNE.voice;
// each act: its folder, its rows' lines by KEY (the number in VOICE.md: stepN and hintN; { home, boost } by his choice),
// the row whose payoff is its celebration, and the celebration's file (by his choice where it has two)
const VO_ACTS = {
  satellite: { dir: "sat", end: "booster", celebrate: "celebrate", count: true, halves: true,
    rows: { doors: "1", choose: "2", reach: "3", capture: "4", lift: "5", antennas: "6", wings: "7", release: "8", back: "9", booster: "10" },
    cheers: { doors: ["doors_open"], choose: ["good_choice"], reach: ["right_there"], capture: ["perfect_catch"], lift: ["up_it_goes"],
              antennas: ["antennas_out"], wings: ["wings_open"], release: ["its_free"], back: ["nice_and_safe"] } },
  dock: { dir: "dock", end: "undock", celebrate: "celebrate",
    rows: { approach: "1", lock: "2", park: "3", flip: "4", arc: "5", cross: "6", hooks: "7", hatch: "8", bell: "9", module: "10", bags: "11", undock: "12" },
    cheers: { approach: ["here_it_comes"], lock: ["found_it"], park: ["perfect_parking"], flip: ["all_fixed"], arc: ["round_we_go"], cross: ["right_on_target"],
              hooks: ["were_docked"], hatch: ["door_open"], bell: ["ding_dong"], module: ["its_in"], bags: ["all_packed"] } },
  telescope: { dir: "telescope", end: "gallery", celebrate: "celebrate",
    rows: { star: "1", capture: "2", lower: "3", astronaut: "4", carry: "5", bolts: "6", camera: "7", wing: "8", gyros: "9", release: "10", gallery: "11" },
    cheers: { star: ["here_it_comes"], capture: ["got_it"], lower: ["nice_and_gentle"], astronaut: ["all_aboard"], carry: ["right_there"], bolts: ["bolts_out"],
              camera: ["new_camera"], wing: ["new_wing"], gyros: ["all_in"], release: ["back_to_work"] } },
  rescue: { dir: "rescue", end: "finish", celebrate: { home: "celebrate_home", boost: "celebrate_boost" },
    rows: { jetpack: "1", fly: "2", approach: "3", spin: "4", thrusters: "5", debris: "6", probe: "7", fuel: "8", panel: "9", plugs: "10",
            antenna: "11", wipe: "12", patch: "13", rivets: "14", dish: "15", crank: "16", wake: "17", unplug: "18", photo: "19", choose: "20",
            carry: { home: "21home", boost: "21boost" }, ret: "22", finish: { home: "23home", boost: "23boost" } },
    cheers: { jetpack: ["strapped_in"], fly: ["through_the_hoops"], approach: ["nice_and_close"], spin: ["no_more_spinning"], thrusters: ["all_quiet"],
              debris: ["in_the_bag"], probe: ["got_it"], fuel: ["full_tank"], panel: ["lid_open"], plugs: ["plugged_in"], antenna: ["nice_and_straight"],
              wipe: ["sparkly_clean"], patch: ["hole_patched"], rivets: ["nice_and_tight"], dish: ["facing_home"], crank: ["charged_up"], wake: ["rise_and_shine"],
              unplug: ["cables_free"], photo: ["great_picture"], choose: ["good_choice"], carry: { home: ["hooked_on"], boost: ["rocket_on"] }, ret: ["welcome_back"] } },
  jetride: { dir: "jetride", end: "sunrise", celebrate: "celebrate",
    rows: { clip: "1", go: "2", hoops: "3", wave: "4", window: "5", pilot: "6", tools: "7", loop: "8", sparkles: "9", lights: "10",
            tail: "11", bell: "12", slalom: "13", earth: "14", stars: "15", comet: "16", swoop: "17", land: "18", sunrise: "19" },
    cheers: { clip: ["clipped_on"], go: ["off_we_go"], hoops: ["through_the_hoops"], wave: ["hello_camera"], window: ["squeaky_clean"], pilot: ["pilot_waved"],
              tools: ["tools_away"], loop: ["what_a_loop"], sparkles: ["pop_pop"], lights: ["lights_on"], tail: ["up_at_tail"], bell: ["ding_ding"],
              slalom: ["zig_zag"], earth: ["look_glow"], stars: ["twinkle"], comet: ["whoosh"], swoop: ["home_again"], land: ["soft_landing"] } },
  // (v275) the helicopter's mountain rescue (helirescue.js; rsq.m, not sh.m): recorded 2026-12-22. A rescue whose lines have
  // no files yet carries `unrecorded: true` (none asked for, only its shared cheers); scripts/voice_install.js takes it out
  // (v286) the rescues are built from parts too (their files' parts and where): `_all` ids are one line for every mission
  climber: { dir: "climber", end: "land", kind: "heli",
    open: { by: "who", climber: "open", painter: "open_painter", baker: "open_baker", tuba: "open_tuba" },
    celebrate: { by: "end", family: "celebrate_family", dogs: "celebrate_dogs", party: "celebrate_party" },
    rows: { fly: { by: "where", snow: "1", red: "1_red", green: "1_green" }, hover: { by: "wrong", balloon: "2_balloon", snowball: "2_snowball", ladder: "2_ladder" }, door: "3", lower: "4_all", hook: "5_all", clip: "6_all",
            up: { by: "surprise", goat: "7_goat", gull: "7_gull", gust: "7_gust" }, aboard: "8_all", home: { by: "end", family: "9_family", dogs: "9_dogs", party: "9_party" }, land: "10" },
    hints: { fly: "1", hover: "2", lower: "4", up: "7", aboard: "8", home: "9" },
    cheers: { fly: ["right_there"], hover: ["nice_and_close"], door: ["door_open"], lower: ["nice_and_gentle"], hook: ["hooked_on"], clip: ["clipped_on"],
              up: ["up_it_goes"], aboard: ["all_aboard"], home: ["home_again"] } },
  // (v279) the speedboat's ship rescue (boatrescue.js)
  ship: { dir: "ship", end: "loose", kind: "boat",
    open: { by: "who", sailors: "open_sailors", cake: "open_cake", duck: "open_duck" },
    celebrate: { by: "end", family: "celebrate", band: "celebrate_band", dogs: "celebrate_dogs" },
    rows: { out: { by: "where", rocks: "1", light: "1_light", palm: "1_palm" }, along: { by: "wrong", smoke: "2_smoke", octopus: "2_octopus", weed: "2_weed" }, throw: "3", tie: "4", turn: "5", pull: "6",
            tow: { by: "surprise", dolphins: "7_dolphins", gull: "7_gull", seal: "7_seal" }, bridge: "8", in: { by: "end", family: "9_family", band: "9_band", dogs: "9_dogs" }, loose: "10" },
    hints: { out: "1", along: "2", tow: "7", in: "9" },
    cheers: { out: ["right_there"], along: ["nice_and_close"], throw: ["hooked_on"], tie: ["nice_and_tight"], turn: ["nice_and_straight"], pull: ["off_we_go"],
              tow: ["through_the_hoops"], bridge: ["up_it_goes"], in: ["home_again"] } },
  // (v278) the monster truck's: the bus out of the mud (truckrescue.js)
  bus: { dir: "bus", end: "honk", kind: "monster",
    open: { by: "who", school: "open", band: "open_band", icecream: "open_icecream" },
    celebrate: { by: "end", family: "celebrate", party: "celebrate_party", sheep: "celebrate_sheep" },
    rows: { go: { by: "where", field: "1", farm: "1_farm", pond: "1_pond" }, back: { by: "wrong", cow: "2_cow", ducks: "2_ducks", tree: "2_tree" }, line: "3", hook: "4", lock: "5", mats: "6",
            pull: { by: "surprise", pig: "7_pig", frog: "7_frog", goose: "7_goose" }, tow: "8", free: "9", honk: { by: "end", family: "10", party: "10_party", sheep: "10_sheep" } },
    hints: { go: "1", back: "2", pull: "7", honk: "10_all" },
    cheers: { go: ["right_there"], back: ["perfect_parking"], line: ["nice_and_gentle"], hook: ["right_on_target"], lock: ["hooked_on"], mats: ["all_in"],
              pull: ["whoosh"], tow: ["through_the_hoops"], free: ["nice_and_safe"] } },
  // (v285) the Starship's double catch (doublecatch.js, dc.m). `extra`: lines it asks for itself; the first half's own ending (`half`, `half2`) at `crew`, the ship's boom and its surprises (doublecatch2.js, v289)
  catch: { dir: "catch", open: "open", end: "stack", celebrate: { home: "celebrate", boost: "celebrate2" }, kind: "rocket", veh: "starship", extra: ["safe", "hover", "s_engine", "s_engine_ok", "half", "half2", "boom", "s_wind", "s_night", "s_fog"],
    rows: { go: "1", tip: "2", light: "3", split: "4", turn: "5", burn: "6", fins: "7", slow: "8", open: "9", arms: "10", horn: "11", crew: "12",
            off: "13", door: "14", sats: "15", photo: "16", earth: "17", brake: "18", belly: "19", glow: "20", point: "21", flip: "22", arms2: "23", stack: "24" },
    cheers: { go: ["lift_off"], tip: ["over_we_go"], light: ["ship_is_lit"], split: ["bye_booster"], turn: ["turned_round"], burn: ["flying_home"],
              fins: ["steady_now"], slow: ["slowing_down"], open: ["arms_wide"], arms: ["caught_it"], horn: ["honk_honk"],
              crew: ["off_we_go"], off: ["all_quiet"], door: ["doors_open"], sats: ["off_you_pop"], photo: ["great_picture"], earth: ["round_the_world"], brake: ["whoosh"], belly: ["belly_first"], glow: ["nice_and_safe"],
              point: ["right_on_target"], flip: ["up_it_goes"], arms2: ["perfect_catch"] } },
  // (v283) Captain Kite's robbers (kiterobbers.js): a mission of parts. { by: part, choice: id }: the line of the part it was
  // built with (m.parts); a cheer with a folder in its name is the act's own file
  robbers: { dir: "robbers", end: "home", kind: "hero",
    open: { by: "loot", cake: "open_cake", trumpet: "open_trumpet", teddy: "open_teddy" },
    celebrate: { by: "loot", cake: "celebrate_cake", trumpet: "celebrate_trumpet", teddy: "celebrate_teddy" },
    rows: { find1: { by: "nick", tiptoe: "1_tiptoe", hop: "1_hop", twirl: "1_twirl" }, wrap1: "2", take1: "3", drop1: "4",
            find2: { by: "paul", roll: "5_roll", march: "5_march", skip: "5_skip", tub: "5_tub" }, wrap2: "6", take2: "7", drop2: "8",
            home: { by: "loot", cake: "9_cake", trumpet: "9_trumpet", teddy: "9_teddy" } },
    hints: { find1: "1", find2: "5", home: "9" },
    cheers: { find1: ["robbers/cheer1"], wrap1: ["robbers/cheer2"], take1: ["robbers/cheer3"], drop1: ["robbers/cheer4"], find2: ["robbers/cheer5"], wrap2: ["robbers/cheer6"], take2: ["robbers/cheer7"], drop2: ["robbers/cheer8"] } },
  // (v293) Captain Kite and the cat on the roof (kitecat.js), and the runaway balloon (kiteballoon.js): the same, and each surprise is a row of its own
  cat: { dir: "cat", end: "party", kind: "hero",
    open: { by: "who", pumpkin: "open_pumpkin", socks: "open_socks", button: "open_button" },
    celebrate: { by: "end", milk: "celebrate_milk", wool: "celebrate_wool", nap: "celebrate_nap" },
    rows: { find: { by: "where", tower: "1_tower", garden: "1_garden", washing: "1_washing" }, wake: "2", birds: "3", hello: "4", after: "5", climb: "6",
            carry: { by: "who", pumpkin: "7_pumpkin", socks: "7_socks", button: "7_button" }, give: { by: "who", pumpkin: "8_pumpkin", socks: "8_socks", button: "8_button" },
            party: { by: "end", milk: "9_milk", wool: "9_wool", nap: "9_nap" } },
    hints: { find: "1", carry: "7", give: "8" },
    cheers: { find: ["cat/cheer1"], wake: ["cat/cheer2"], birds: ["cat/cheer3"], hello: ["cat/cheer4"], after: ["cat/cheer5"], climb: ["cat/cheer6"], carry: ["cat/cheer7"], give: ["cat/cheer8"] } },
  balloon: { dir: "balloon", end: "party", kind: "hero",
    open: { by: "which", snail: "open_snail", octopus: "open_octopus", bunch: "open_bunch" },
    celebrate: { by: "end", hundred: "celebrate_hundred", parade: "celebrate_parade", bounce: "celebrate_bounce" },
    rows: { find: { by: "where", zigzag: "1_zigzag", bob: "1_bob", round: "1_round" }, catch: "2", again: "3", duck: "4", lift: "5",
            tow: { by: "whose", poppy: "6_poppy", drum: "6_drum", seller: "6_seller" }, tie: "7", pump: "8",
            party: { by: "end", hundred: "9_hundred", parade: "9_parade", bounce: "9_bounce" } },
    hints: { find: "1", tow: "6" },
    cheers: { find: ["balloon/cheer1"], catch: ["balloon/cheer2"], again: ["balloon/cheer3"], duck: ["balloon/cheer4"], lift: ["balloon/cheer5"], tow: ["balloon/cheer6"], tie: ["balloon/cheer7"], pump: ["balloon/cheer8"] } },
};
// the general pool (every act), and the end's "so proud" (said once, right before the celebration)
const VO_CHEER_ANY = ["great_job", "you_did_it", "perfect", "well_done", "brilliant", "thats_it", "nice_flying"];
const VO_PROUD = "so_proud";
const VO_CHEER_DIR = "cheers/";
function voCheerFile(id) { return id.includes("/") ? id : VO_CHEER_DIR + id; }
// every cheer one act may say (its rows' own, both ways where his choice splits a row; the pool; "so proud")
function voActCheers(key) {
  const A = VO_ACTS[key], out = [];
  if (!A || !A.cheers) return out;
  const add = (id) => { if (out.indexOf(id) < 0) out.push(id); };
  for (const v of Object.values(A.cheers)) for (const l of (Array.isArray(v) ? [v] : Object.values(v))) for (const id of l) add(id);
  for (const id of VO_CHEER_ANY) add(id);
  add(VO_PROUD);
  return out;
}
const VO_NAME_FILES = Object.keys(VO_ACTS).filter(k => !VO_ACTS[k].kind).map(k => "names/" + k);
// (v255) the picker's lines, by the card's own key (index.html: a vehicle card's data-v, a place card's data-place and
// the globe's data-city, a destination card's data-dest); VOICE.md `### act picker` holds their words
const VO_PICK = {
  veh: ["car", "cybertruck", "corvette", "monster", "sled", "crane", "hero", "speedboat", "yacht", "prop", "helicopter", "starship", "rocket", "heavy",
        "shuttle", "airlinerDelta", "airlinerEmirates", "fighter"],
  place: ["ny", "ca", "ldn"],
  dest: ["moon", "mars", "station"],
};
const VO_PICK_DIR = "picker/";
const VO_PICK_FILES = [].concat(VO_PICK.veh, VO_PICK.place, VO_PICK.dest).map(k => VO_PICK_DIR + k);
// (v269) the planes' tower (Matilda): each event's variants, the hello's by the place (vehicles.js PLACES); VOICE.md
// `### act tower` holds their words
const VO_TOWER = {
  takeoff: ["takeoff1", "takeoff2", "takeoff3"],
  landing: ["landing1", "landing2", "landing3"],
  touchdown: ["touchdown1", "touchdown2", "touchdown3"],
  hello: { ny: ["hello_ny1", "hello_ny2"], ca: ["hello_ca1", "hello_ca2"], ldn: ["hello_ldn1", "hello_ldn2"] },
};
const VO_TOWER_DIR = "tower/";
const VO_TOWER_FILES = [].concat(VO_TOWER.takeoff, VO_TOWER.landing, VO_TOWER.touchdown, ...Object.values(VO_TOWER.hello)).map(k => VO_TOWER_DIR + k);
// the lines decoded as the page loads, before any touch: the picker's and the tower's
const VO_EARLY_FILES = VO_PICK_FILES.concat(VO_TOWER_FILES);
// a table entry, by his choice where it has two
function voPick(v, m) {
  if (v && v.by) return v[m && m.parts ? m.parts[v.by] : Object.keys(v)[1]];
  return v && typeof v === "object" && !Array.isArray(v) ? v[m && m.choice === "boost" ? "boost" : "home"] : v;
}
// every file of one act (its opening, a step line and a hint per row, its celebration(s), the satellite's count)
// (v286) `parts`: only the lines a mission built with those says (a part not in it yet: every choice of it)
function voActFiles(key, parts) {
  const A = VO_ACTS[key];
  return !A ? [] : (A.unrecorded ? [] : voActLines(key, parts)).concat(voActCheers(key).filter(id => !(A.unrecorded && id.includes("/"))).map(voCheerFile));
}
// ... its own lines alone, recorded or not (v275)
function voActLines(key, parts) {
  const A = VO_ACTS[key];
  if (!A) return [];
  const each = v => (v && v.by && parts && v[parts[v.by]] ? [v[parts[v.by]]] : v && typeof v === "object" ? Object.keys(v).filter(k => k !== "by").map(k => v[k]) : [v]);
  const out = each(A.open || "open").map(o => A.dir + "/" + o);
  for (const r of Object.values(A.rows)) for (const s of each(r)) out.push(A.dir + "/step" + s);
  for (const k in A.rows) for (const s of each((A.hints && A.hints[k]) || A.rows[k])) out.push(A.dir + "/hint" + s);
  for (const c of each(A.celebrate)) out.push(A.dir + "/" + c);
  for (const x of A.extra || []) out.push(A.dir + "/" + x);   // (v285) lines the act asks for itself (m.say)
  if (A.count) out.push(A.dir + "/count");
  return out;
}
const vo = {
  off: false,             // HARNESS-ONLY: the voice off (nothing under cockpit/ sets it)
  bufs: {},               // "dir/id" -> decoded line: the cheers, the names, and ONE act's lines (vo.actKey)
  actKey: null, actWant: null, actSig: "", gen: 0, namesLoading: false, failed: 0,
  t: 0,                   // the voice's clock: game time
  cur: null,              // the line speaking: { n, id, file, kind, step, t0, t1, cut, why, at, stop } + its nodes
  m: null,                // the act it is telling (sh.m, by identity)
  tail: false, follow: false, tailOff: null,   // (v293) voTail: the next one is on already; this one began so
  said: [], doneSeen: [], openDone: true, tAct: 0,
  pend: { cheer: null, celeb1: null, celeb2: null },   // (v252 r2: ONE cheer waits at most -- the newest step's)
  doAt: [], lineFree: 0,   // (v252 r2) when each step's "do" began; when the last line not a cheer let the next one start
  cheered: [], proudSaid: false,   // the cheers said in this act (none twice); "so proud" said (once, at the end)
  lastEnd: -1e9, breathUntil: 0, digit: 0, picSeen: false, hintArmed: true,
  lastCheer: null, seed: VO.seed >>> 0,
  audioFree: 0,           // the audio clock's time the last line stops
  duck: 1,
  seq: 0, log: [], drops: [],
  // (v255, v256) the picker's lines: each one's bytes (kept: a second decode needs them) and its decoded line; the ones
  // being decoded, how often each failed, the ones decoded in the game's own context; the load-time decoder (undefined:
  // not asked for yet; null: this browser has none); the one tap waiting to be said ({ id, file, t })
  pickBytes: {}, pickBufs: {}, pickBusy: {}, pickFails: {}, pickLive: {}, pickCtx: undefined, pickWant: null,
  // (v269) the tower: last frame's flight (in a plane, its phase, the approach latch, the touchdowns), the places he
  // has been at this session, the one line waiting ({ id, file, ev, t }), each event's last variant, the last "lined
  // up", its own stream
  tw: { on: false, phase: null, latch: false, td: 0, seen: {}, pend: null, last: {}, apAt: -1e9, seed: ((VO.tower && VO.tower.seed) || 1) >>> 0 },
};

// ---- the files ----------------------------------------------------------------------------------------------
function voCanLoad() { return typeof audioCtx !== "undefined" && !!audioCtx; }
// one file fetched and decoded; kept only if `keep()` still says so when it is done (an act dropped meanwhile: not)
function voFetch(file, keep) {
  fetch(VO.dir + file + ".mp3")
    .then(r => (r.ok ? r.arrayBuffer() : null))
    .then(ab => {
      if (!ab || !audioCtx) { vo.failed++; return; }
      // (the callback form: older iPad Safari's decodeAudioData returns no promise)
      const p = audioCtx.decodeAudioData(ab, b => { if (keep()) vo.bufs[file] = b; }, () => { vo.failed++; });
      if (p && p.catch) p.catch(() => {});
    })
    .catch(() => { vo.failed++; });
}
// the five names (input.js, as the mission screen opens: decoded before his tap)
function voLoadNames() { if (vo.namesLoading || !voCanLoad()) return; vo.namesLoading = true; for (const f of VO_NAME_FILES) voFetch(f, () => true); }
// one act's lines decoded, every other act's dropped
function voLoadAct(key) {
  if (vo.actKey === key) return;
  voDropAct();
  if (!key || !VO_ACTS[key] || !voCanLoad()) return;
  vo.actKey = key;
  const gen = ++vo.gen;
  for (const f of voActFiles(key)) voFetch(f, () => vo.gen === gen);
}
// (v286) A RESCUE'S: only the lines of the missions that may come next (rsqVoiced), each with the parts it is built from. The ones no longer
// wanted are let go, the new ones fetched; one on its way is not asked for twice
function voLoadParts(list) {
  let sig = ""; for (const q of list) { sig += q.key; for (const k in q.parts) sig += "/" + q.parts[k]; }
  if (vo.actSig === sig) return;
  if (!vo.actSig) voDropAct();
  const was = vo.actWant || new Set(), want = new Set(); for (const q of list) for (const f of voActFiles(q.key, q.parts || undefined)) want.add(f);
  vo.actKey = list[0].key; vo.actSig = sig; vo.actWant = want;
  for (const f of was) if (!want.has(f)) delete vo.bufs[f];
  for (const f of want) if (!was.has(f) && !vo.bufs[f]) voFetch(f, () => !!vo.actWant && vo.actWant.has(f));
}
function voDropAct() {
  if (vo.actWant) for (const f of vo.actWant) delete vo.bufs[f]; else if (vo.actKey) for (const f of voActFiles(vo.actKey)) delete vo.bufs[f];
  vo.actWant = null; vo.actSig = "";
  vo.actKey = null; vo.gen++;
}
// once a frame: in the shuttle, the names and his act's lines (its cheers among them) (the act he flies, else the one he chose);
// out of it, no act's lines
function voLoadFrame() {
  const inShuttle = typeof vehKind === "function" && vehKind() === "shuttle";
  if (!inShuttle) {   // (v275) a rescue's vehicle: its act's lines, ready before it calls
    const R = typeof rsqVoiced === "function" ? rsqVoiced().filter(q => VO_ACTS[q.key]) : [];
    if (voTail() && !R.includes(vo.m)) R.push(vo.m);   // (v293: its celebration is still to be said)
    // (v287) one vehicle's own act, no rescue: the Starship's double catch, all of its lines
    const A = R.length || typeof vehKind !== "function" ? null : Object.keys(VO_ACTS).find(k => VO_ACTS[k].veh && VO_ACTS[k].veh === state.vehicleKey && VO_ACTS[k].kind === vehKind());
    if (!R.length && !A) { if (vo.actKey) voDropAct(); } else if (voCanLoad()) { if (A) voLoadAct(A); else voLoadParts(R); }
    return;
  }
  if (!voCanLoad()) return;
  voLoadNames();
  const want = typeof sh !== "undefined" && sh.m ? sh.m.key
    : typeof shm !== "undefined" && typeof shmValid === "function" && shmValid(shm.chosen) ? shm.chosen
    : typeof shmDefault === "function" ? shmDefault() : null;
  if (want && VO_ACTS[want] && want !== vo.actKey) voLoadAct(want);
}
// (v256) THE PICKER'S LINES, READY BEFORE HIS FIRST TOUCH: fetched as the page loads (from the service worker's cache
// on every launch after the first: each is in sw.js ASSETS under exactly this URL, voice_checks VP11) and DECODED then
// too, in a load-time decoder of their own (an OfflineAudioContext: it makes no sound, so it needs no touch) -- never in
// the game's audio context, which is still made and resumed on his first touch exactly as before (audio.js). A decoded
// line is plain samples and plays in any context. A fetch or a decode that fails is tried pickRetry more time(s), then
// left: nothing waits on it.
function voPickUrl(f) { return VO.dir + f + ".mp3"; }
function voPickFetch() {
  if (typeof fetch !== "function") return;
  const get = (f, left) => {
    const again = () => { if (left > 0) get(f, left - 1); else vo.failed++; };
    fetch(voPickUrl(f)).then(r => (r.ok ? r.arrayBuffer() : null)).then(ab => { if (ab) { vo.pickBytes[f] = ab; voPickDecode(); } else again(); }).catch(again);
  };
  for (const f of VO_EARLY_FILES) get(f, VO.pickRetry);
}
function voPickLoadCtx() {
  if (vo.pickCtx === undefined) {
    vo.pickCtx = null;
    try { const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (OC) vo.pickCtx = new OC(1, 1, VO.pickRate); } catch (e) {}
  }
  return vo.pickCtx;
}
// whatever is fetched and wants decoding, decoded: in the game's context once it exists, till then in the load-time one
// (a browser with neither yet: at his first touch, as v255 did). Wanted: a line not decoded (with a try left), and --
// once the game's context exists -- a line decoded at another rate than it runs at, ONCE (till that is done the first
// decode plays, resampled). Called as each file arrives, every frame and at every card's tap.
function voPickDecode() {
  const live = voCanLoad() ? audioCtx : null, ctx = live || voPickLoadCtx();
  if (!ctx) return;
  for (const f of VO_EARLY_FILES) {
    const ab = vo.pickBytes[f], b = vo.pickBufs[f];
    if (!ab || vo.pickBusy[f]) continue;
    const first = !b && (vo.pickFails[f] || 0) <= VO.pickRetry;
    const again = !!b && !!live && !vo.pickLive[f] && b.sampleRate !== live.sampleRate;
    if (!first && !again) continue;
    vo.pickBusy[f] = true; if (live) vo.pickLive[f] = true;
    let sync = true;
    const done = (buf) => {
      if (!vo.pickBusy[f]) return;
      vo.pickBusy[f] = false;
      if (buf) vo.pickBufs[f] = buf;
      else { vo.failed++; vo.pickFails[f] = (vo.pickFails[f] || 0) + 1; if (!sync) voPickDecode(); }   // (its one more try, now)
    };
    // (the callback form: older iPad Safari's decodeAudioData returns no promise; a copy: decoding empties its bytes)
    try { const p = ctx.decodeAudioData(ab.slice(0), x => done(x), () => done(null)); if (p && p.catch) p.catch(() => {}); } catch (e) { done(null); }
    sync = false;
  }
}
// every file the act he is set for needs, decoded (its cheers among them; with the names)
function voWanted() { return VO_NAME_FILES.concat(vo.actWant ? [...vo.actWant] : vo.actKey ? voActFiles(vo.actKey) : []); }
function voReady() { return !!vo.actKey && voWanted().every(f => !!vo.bufs[f]); }

// ---- one line -----------------------------------------------------------------------------------------------
function voDrop(id, why, step) { vo.drops.push({ n: vo.seq, id, why, t: +vo.t.toFixed(3), step: step === undefined ? null : step }); if (vo.drops.length > 200) vo.drops.splice(0, vo.drops.length - 200); }
// start a line now (the file `file`, or the part `seg` = [offset, length] s of it); false if it cannot sound
function voSay(id, kind, step, file, seg) {
  const b = vo.bufs[file] || vo.pickBufs[file];
  if (!b || !audioCtx || audioCtx.state !== "running" || !masterGain) { voDrop(id, !b ? "unloaded" : "nosound"); return false; }
  const off = seg ? seg[0] : 0, dur = seg ? Math.max(0.05, Math.min(seg[1], b.duration - off)) : b.duration;
  const now = audioCtx.currentTime, at = Math.max(now, vo.audioFree);
  const src = audioCtx.createBufferSource(), g = audioCtx.createGain();
  src.buffer = b; g.gain.value = VO.gain;
  src.connect(g); g.connect(masterGain);
  src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (e) {} };
  src.start(at, off, dur);
  vo.audioFree = at + dur;
  const e = { n: vo.seq++, id, file, kind, step, t0: vo.t, t1: vo.t + dur, cut: null, why: null, at, stop: at + dur };
  vo.log.push(e); if (vo.log.length > 600) vo.log.splice(0, vo.log.length - 600);
  vo.cur = Object.assign({ e, src, g }, e);
  return true;
}
// the line speaking, cut cleanly: faded, then stopped (or, still waiting on the audio clock, never started)
function voCut(why) {
  const c = vo.cur;
  if (!c) return;
  vo.cur = null;
  let stop = c.stop;
  if (audioCtx) {
    const now = audioCtx.currentTime;
    try {
      if (c.at > now) { stop = c.at; c.src.stop(c.at); }
      else { stop = Math.min(c.stop, now + VO.cutFade); c.g.gain.setTargetAtTime(0, now, VO.cutFade / 4); c.src.stop(stop); }
    } catch (err) {}
  }
  vo.audioFree = Math.min(vo.audioFree, stop);
  c.e.cut = vo.t; c.e.why = why; c.e.stop = stop;
  vo.lastEnd = vo.t; if (c.kind !== "cheer") vo.lineFree = vo.t;
  return c;
}
// everything quiet and nothing waiting; `pause`: the act goes on after (a step line or the opening cut is said again);
// `keepName`: a mission's name speaking goes on (the act it named is only now beginning, or the last one ending)
// (v255) a picker line goes on through all of that but what cuts it: a newer tap, a bang, the page hidden, the voice off
function voPickCuts(why) { return why === "pick" || why === "name" || why === "bang" || why === "hidden" || why === "off"; }
function voStop(why, pause, keepName) {
  const k = vo.cur && vo.cur.kind;
  const c = (keepName && k === "name") || (k === "pick" && !voPickCuts(why)) ? null : voCut(why);
  if (c && pause) { if (c.kind === "step") vo.said[c.step] = false; if (c.kind === "open") vo.openDone = false; }
  vo.pend.cheer = null; vo.pend.celeb1 = vo.pend.celeb2 = null;
  vo.digit = 0;
  voDuckSet();
}
function voDuckSet() {
  vo.duck = vo.cur ? VO.duck : 1;
  if (typeof engVoiceDuck === "function") engVoiceDuck(vo.duck);
  if (typeof audioVoiceDuck === "function") audioVoiceDuck(vo.duck);
}
// a cheer for row i of act m: the row's own (or, about one time in cheerAny, one of the general pool), never one this
// act has said, never the one just said (the voice's own stream, never the page's); null if none is left
function voRnd() { vo.seed = (vo.seed * 1664525 + 1013904223) >>> 0; return vo.seed / 4294967296; }
function voCheerPick(m, i) {
  const A = VO_ACTS[m.key], own = (A.cheers && voPick(A.cheers[m.k.rows[i].key], m)) || [];
  const fresh = (l) => l.filter(id => vo.cheered.indexOf(id) < 0 && id !== vo.lastCheer && id !== VO_PROUD);
  const mine = fresh(own), any = fresh(VO_CHEER_ANY), u = voRnd();
  const from = mine.length && (!any.length || u >= VO.cheerAny) ? mine : any.length ? any : null;
  if (!from) return null;
  return from[Math.floor(voRnd() * from.length) % from.length];
}

// ---- the name (input.js: the mission card's tap, after it closed the screen) ------------------------------------
function voName(key) {
  if (vo.off || !VO_ACTS[key]) return false;
  if (vo.pickWant) { voDrop(vo.pickWant.id, "newer"); vo.pickWant = null; }   // (v255) the newest tap wins: a picker line still waiting is not said
  voStop("name", false);
  const ok = voSay("name:" + key, "name", -1, "names/" + key);
  voDuckSet();
  return ok;
}
// why a name may not go on: "" if it may
function voNameQuiet() {
  if (vo.off) return "off";
  if (typeof vehKind === "function" && vehKind() !== "shuttle") return "left";
  if (state.exploding) return "bang";
  if (typeof menuOpen === "function" && menuOpen()) return "picker";
  if (typeof document !== "undefined" && document.hidden) return "hidden";
  return "";
}

// ---- (v255) the picker: a card's line at its tap (input.js, london.js; after the tap's own work) ---------------------
function voCard(kind, key) {
  if (vo.off || !VO_PICK[kind] || VO_PICK[kind].indexOf(key) < 0) return false;
  voPickDecode();
  const id = "pick:" + key, file = VO_PICK_DIR + key;
  if (vo.pickWant) { voDrop(vo.pickWant.id, "newer"); vo.pickWant = null; }   // the newest tap wins: one waits at most
  voStop("pick", true);   // the newest tap wins: whatever speaks is cut (a step line cut is said again)
  const ok = !!vo.pickBufs[file] && voCanSound() && voSay(id, "pick", -1, file);
  if (!ok) vo.pickWant = { id, file, t: vo.t };   // not ready: said the frame it is (voPickFrame)
  voDuckSet();
  return ok;
}
function voCanSound() { return !!audioCtx && audioCtx.state === "running" && !!masterGain; }
// why a picker line may not go on: "" if it may
function voPickQuiet() {
  if (vo.off) return "off";
  if (state.exploding) return "bang";
  if (typeof document !== "undefined" && document.hidden) return "hidden";
  return "";
}
// (v256) the tap waiting to be said, and why it no longer is ("" while it still waits). ON THE PICKER (any of its
// screens up) it waits as long as it takes -- for its decode or for the audio -- and is said the frame it can be. OFF
// the picker (its tap started the game, or he put the cards away) a name not decoded is dropped at once: it never
// arrives late over the game; one DECODED and waiting only for the audio to run (his first touch: the permission to
// play is the one thing that waits on his finger) is still said if the audio runs within pickUnlock of the tap. The
// page hidden drops it (the handler at the foot): the clock stands still while hidden, so nothing may wait across it.
function voPickWaits(W) {
  if (vo.off) return "off";
  if (typeof menuOpen === "function" && menuOpen()) return "";
  if (!vo.pickBufs[W.file]) return "left";
  return vo.t > W.t + VO.pickUnlock ? "late" : "";
}
// every frame, first: the waiting pick said when it can be (or dropped); the pick speaking ended, or cut
function voPickFrame() {
  const W = vo.pickWant;
  if (W) {
    const gone = voPickWaits(W);
    if (gone) { vo.pickWant = null; voDrop(W.id, gone); }
    else if (vo.pickBufs[W.file] && voCanSound() && !voPickQuiet()) { vo.pickWant = null; voStop("pick", true); voSay(W.id, "pick", -1, W.file); voDuckSet(); }
  }
  const c = vo.cur;
  if (!c || c.kind !== "pick") return;
  const why = voPickQuiet();
  if (why) voStop(why, false);
  else if (vo.t >= c.t1 - 1e-9) { vo.cur = null; vo.lastEnd = c.t1; vo.breathUntil = c.t1 + VO.breath; voDuckSet(); }
}

// ---- (v269) the planes' tower ---------------------------------------------------------------------------------
// why the tower may not speak: "" if it may
function voTowerQuiet() {
  if (vo.off) return "off";
  if (typeof dadActive === "function" && dadActive()) return "dad";
  if (typeof vehKind !== "function" || vehKind() !== "plane") return "left";
  if (state.exploding || (typeof eject !== "undefined" && eject.active)) return "bang";
  if (typeof menuOpen === "function" && menuOpen()) return "picker";
  if (typeof document !== "undefined" && document.hidden) return "hidden";
  return "";
}
// one of an event's variants, never the one it said last (the tower's own stream)
// (v272) after the frame (flight.js update): a bang or an eject this frame cuts her line now, not a frame later
function voTowerAfter() {
  if (typeof vo === "undefined" || !vo.cur || vo.cur.kind !== "tower") return;
  if (!(state.exploding || (typeof eject !== "undefined" && eject.active))) return;
  if (vo.tw.pend) { voDrop(vo.tw.pend.id, "bang"); vo.tw.pend = null; }
  voCut("bang"); voDuckSet();
}
function voTowerPick(key, list) {
  const W = vo.tw;
  W.seed = (W.seed * 1664525 + 1013904223) >>> 0;
  const from = list.length > 1 ? list.filter(id => id !== W.last[key]) : list;
  const id = from[Math.floor((W.seed / 4294967296) * from.length) % from.length];
  W.last[key] = id;
  return id;
}
// every frame out of an act (voFrame): the flight read, its events found, the one line said or dropped
function voTowerFrame() {
  const W = vo.tw, TT = VO.tower, quiet = voTowerQuiet();
  const plane = typeof vehKind === "function" && vehKind() === "plane" && !(typeof dadActive === "function" && dadActive());
  const ph = state.phase, latch = !!state.approachLatch, td = flags.touchdown || 0;
  const ev = [];
  if (plane && W.on) {
    if (W.phase === "TAXI" && ph === "ROLL") ev.push({ ev: "takeoff", key: "takeoff", list: VO_TOWER.takeoff });
    if (!W.latch && latch && ph === "AIRBORNE" && vo.t - W.apAt >= TT.approachGap) { W.apAt = vo.t; ev.push({ ev: "landing", key: "landing", list: VO_TOWER.landing }); }
    if (td > W.td && ph === "LANDED") ev.push({ ev: "touchdown", key: "touchdown", list: VO_TOWER.touchdown });
  }
  if (plane && typeof AIRPORTS !== "undefined" && typeof placeOfAirport === "function") {
    const ground = !W.on || ph === "TAXI" || ph === "ROLL" || ph === "LANDED";
    for (let i = 0; i < AIRPORTS.length; i++) {
      const p = placeOfAirport(i), dz = state.z - AIRPORTS[i].cz;
      if (W.seen[p] || !VO_TOWER.hello[p] || state.x * state.x + dz * dz > TT.helloDist * TT.helloDist) continue;
      if (ground) { W.seen[p] = true; continue; }
      if (quiet === "bang" || quiet === "picker" || quiet === "hidden") continue;   // said once he is back
      W.seen[p] = true;
      ev.push({ ev: "hello", key: "hello_" + p, list: VO_TOWER.hello[p] });
    }
  }
  W.on = plane; W.phase = ph; W.latch = latch; W.td = td;
  if (quiet) {
    if (W.pend) { voDrop(W.pend.id, quiet); W.pend = null; }
    for (const e of ev) voDrop("tower:" + e.ev, quiet);
    if (vo.cur && vo.cur.kind === "tower") { voCut(quiet); voDuckSet(); }
    return;
  }
  if (ev.length) {
    for (let j = 0; j < ev.length - 1; j++) voDrop("tower:" + ev[j].ev, "together");
    if (W.pend) voDrop(W.pend.id, "newer");
    const e = ev[ev.length - 1], id = voTowerPick(e.key, e.list);
    W.pend = { id, file: VO_TOWER_DIR + id, ev: e.ev, t: vo.t };
  }
  const c = vo.cur;
  if (c && c.kind === "tower" && vo.t >= c.t1 - 1e-9) { vo.cur = null; vo.lastEnd = c.t1; }
  const P = W.pend;
  if (P) {
    // Brian speaking: wait, briefly (tower.wait). Her hello speaking and "lined up" due (flying straight in, the approach
    // latches a few seconds after the hello): it waits for the hello to end (at most tower.helloHold), never cuts it
    const brian = vo.cur && vo.cur.kind !== "tower", hello = vo.cur && vo.cur.kind === "tower" && /^hello_/.test(vo.cur.id) && P.ev === "landing";
    if (brian || hello) { if (vo.t - P.t > (brian ? TT.wait : TT.helloHold)) { voDrop(P.id, "busy"); W.pend = null; } }
    else {
      W.pend = null;
      if (vo.cur) voCut("newer");   // the newest of hers cuts the last
      voSay(P.id, "tower", -1, P.file);
    }
  }
  // (the duck: voLoose, right after)
}

// ---- (v276) the hero's whoops: Captain Kite's own boy's voice (hero.js; VOICE.md) -----------------------------------
// asked for at a fast bottom or a big letting-go; said only now and then, never the same twice running, never over a line
const VO_HERO = ["woohoo", "whee", "herewego", "yippee"], VO_HERO_DIR = "hero/";
const VO_HERO_FILES = VO_HERO.map(k => VO_HERO_DIR + k);
const voHero = { loading: false, next: 0, last: null, ask: -1e9, seed: ((TUNE.hero && TUNE.hero.voice.seed) || 1) >>> 0 };
function voHeroRnd() { voHero.seed = (voHero.seed * 1664525 + 1013904223) >>> 0; return voHero.seed / 4294967296; }
function voHeroWhoop() { voHero.ask = vo.t; }
function voHeroQuiet() {
  if (vo.off) return "off";
  if (typeof heActive !== "function" || !heActive()) return "left";
  if (menuOpen()) return "picker";
  return document.hidden ? "hidden" : "";
}
function voHeroFrame() {
  const H = voHero, V = TUNE.hero.voice, why = voHeroQuiet(), c = vo.cur;
  if (c && c.kind === "hero") {
    if (why) { voCut(why); voDuckSet(); } else if (vo.t >= c.t1 - 1e-9) { vo.cur = null; vo.lastEnd = c.t1; }
  }
  if (why) { H.ask = -1e9; return; }
  if (!H.loading && voCanLoad()) { H.loading = true; for (const f of VO_HERO_FILES) voFetch(f, () => true); }
  if (vo.t - H.ask > V.late) return;
  H.ask = -1e9;
  if (vo.cur || vo.t < H.next || voHeroRnd() > V.odds) return;
  const from = VO_HERO.filter(id => id !== H.last && vo.bufs[VO_HERO_DIR + id]);
  if (!from.length) return;   // (none here: silent)
  const id = from[Math.floor(voHeroRnd() * from.length) % from.length];
  if (voSay(id, "hero", -1, VO_HERO_DIR + id)) { H.last = id; H.next = vo.t + V.gap; }
}

// ---- the act ------------------------------------------------------------------------------------------------
function voAct() {
  if (typeof sh !== "undefined" && sh.m && VO_ACTS[sh.m.key] && sh.m.k) return sh.m;
  const r = dcAct() || (typeof rsqAct === "function" ? rsqAct() : null);   // (v285: the double catch)   // (v275) a rescue, from its radio call to its end (rescuekit.js)
  return r && VO_ACTS[r.key] && r.k ? r : null;
}
// (v293) the mission he has just done: its "so proud" and its celebration, still to be said or being said. They are said to their end, whatever he taps meanwhile
// (the radio button is there before they are over); only then the next one's opening. Every way out ends that too (rsqReset).
function voTail() { const m = vo.m, c = vo.cur; return !!m && !!m.won && m !== vo.tailOff && (!!vo.pend.celeb1 || (!!c && (c.kind === "proud" || c.kind === "celebrate"))); }
function voTailEnd() { vo.tailOff = vo.m; }
// a row's line (`kind` step or hint): its id, the file's name in the act's folder
function voLineId(m, i, kind) { const A = VO_ACTS[m.key], key = m.k.rows[i].key, s = voPick((kind === "hint" && A.hints && A.hints[key]) || A.rows[key], m); return s ? kind + s : null; }
// why it may not speak now: "" if it may
function voQuiet(m) {
  if (vo.off) return "off";
  if (m.skipped || m.step === "home" || (m.gone && !voTail())) return "left";
  const kind = VO_ACTS[m.key].kind || "shuttle";
  if (typeof vehKind === "function" && vehKind() !== kind) return "left";
  if (kind === "shuttle" && typeof shActive === "function" && !shActive()) return "left";
  if (state.exploding) return "bang";
  if (typeof menuOpen === "function" && menuOpen()) return "picker";
  if (typeof document !== "undefined" && document.hidden) return "hidden";
  return "";
}
function voBegin(m) {
  vo.m = m; vo.follow = vo.tail; vo.tail = false;   // (`follow`: begun while the last one's celebration was being said)
  if (!m) return;
  vo.said = m.k.rows.map(() => false); vo.doneSeen = m.k.done.slice();
  vo.openDone = false; vo.tAct = vo.t; vo.digit = 0; vo.picSeen = m.pic > 0; vo.hintArmed = true;
  vo.pend.cheer = null; vo.pend.celeb1 = vo.pend.celeb2 = null;
  vo.breathUntil = vo.follow ? Math.max(vo.t, vo.lastEnd + VO.breath) : vo.t;
  vo.cheered = []; vo.proudSaid = false;
  vo.doAt = []; vo.lineFree = vo.t;
}
// the newest step done (the kit's own), -1 none
function voLastDone(k) { for (let i = k.done.length - 1; i >= 0; i--) if (k.done[i]) return i; return -1; }
// he has just done step i (the kit's do->pay)
function voDone(m, i) {
  const A = VO_ACTS[m.key];
  if (!vo.said[i]) { vo.said[i] = true; voDrop(voLineId(m, i, "step"), "stale"); }
  if (m.k.rows[i].key === A.end) { if (vo.pend.cheer) voDrop("cheer", "end", vo.pend.cheer.step); vo.pend.cheer = null; voCut(A.halves ? "fired" : "payoff"); vo.pend.celeb1 = { exp: vo.t + VO.celebLate, proud: !A.halves }; return; }
  if (vo.cur && (vo.cur.kind === "step" || vo.cur.kind === "hint" || vo.cur.kind === "hero")) voCut("done");
  // (v252, "every step gets a cheer") its lateness counted from the end of the opening or the cheer still speaking (the
  // first steps are often done under the opening; a quick one under the last one's cheer). (v252 r2, the review) ONE
  // waits at most: a newer step done before the last one's cheer could start takes its place (the older one is stale)
  const P = vo.pend, base = Math.max(vo.t, vo.cur && (vo.cur.kind === "open" || vo.cur.kind === "cheer") ? vo.cur.t1 : 0);
  if (P.cheer) voDrop("cheer", "newer", P.cheer.step);
  P.cheer = { exp: base + VO.cheerLate, step: i };
}
// the name speaking out of an act: cut by any silence, or ended
function voLoose() {
  const c = vo.cur;
  if (c && c.kind === "name") {
    const why = voNameQuiet();
    if (why) voStop(why, false);
    else if (vo.t >= c.t1 - 1e-9) { vo.cur = null; vo.lastEnd = c.t1; vo.breathUntil = c.t1 + VO.breath; }
  } else if (c && c.kind !== "pick" && c.kind !== "tower" && c.kind !== "hero") voStop("left", false);   // (v269: the tower's are voTowerFrame's)
  if (vo.cur || vo.duck !== 1) voDuckSet();
}

// ---- every frame (flight.js update(), first thing) ------------------------------------------------------------
function voFrame(dt) {
  vo.t += dt;
  voLoadFrame();
  voPickDecode();   // (v256) the picker's lines: a try left over, or the game's context just made (another rate: once more)
  voPickFrame();
  let m = voAct();
  if (m !== vo.m && voTail()) { m = vo.m; vo.tail = true; }
  if (m !== vo.m) { voStop("left", false, true); voBegin(m); }
  if (!m) { voTowerFrame(); voHeroFrame(); voLoose(); return; }
  const why = voQuiet(m);
  if (why) { if (vo.cur || vo.pend.cheer || vo.pend.celeb1 || vo.pend.celeb2 || vo.digit || vo.duck !== 1) voStop(why, why !== "left" && why !== "off"); return; }
  const A = VO_ACTS[m.key], k = m.k, row = k.rows[k.i];   // (`unrecorded`, v275: voSay drops a line with no file)
  // what he has done since the last frame (a step the harness's staging door wrote done is not his: no cheer)
  for (let i = 0; i < k.done.length; i++) {
    if (!k.done[i] || vo.doneSeen[i]) continue;
    vo.doneSeen[i] = true;
    if (i === k.i && k.phase === "pay") voDone(m, i);
    else vo.said[i] = true;
  }
  // (the satellite's) the count: each digit's word as it comes up under his held finger; the count let go, its word cut
  const counting = !!A.count && row.key === "booster" && k.phase === "do" && !!(m.counting || m.aCounting);
  const digit = counting ? clamp(Math.ceil(m.cnt.t), 1, VO.count.length) : 0;
  if (digit !== vo.digit) {
    if (digit > 0) { voCut("count"); voSay("count" + digit, "count", k.i, A.dir + "/count", VO.count[VO.count.length - digit]); }
    else if (vo.cur && vo.cur.kind === "count" && !m.fired) voCut("stood");
    vo.digit = digit;
  }
  // (the satellite's) the picture arriving on the control screen
  if (A.halves && !vo.picSeen && m.pic > 0) { vo.picSeen = true; vo.pend.celeb2 = { exp: vo.t + VO.celebLate, proud: true }; }
  // the line speaking, ended
  if (vo.cur && vo.t >= vo.cur.t1 - 1e-9) {
    const c = vo.cur; vo.cur = null; vo.lastEnd = c.t1;
    vo.breathUntil = c.t1 + (c.kind === "open" ? VO.breathOpen : VO.breath);
    if (c.kind !== "cheer") vo.lineFree = vo.breathUntil;
  }
  if (!k.fin && k.phase === "do" && vo.doAt[k.i] === undefined) vo.doAt[k.i] = vo.t;
  if (k.idle < VO.hintAt) vo.hintArmed = true;
  if (vo.pend.cheer && m.say && m.say.length) { voDrop("cheer", "newer", vo.pend.cheer.step); vo.pend.cheer = null; }   // (v285: the act's own line stands in for it)
  // what comes next, if nothing speaks
  if (!vo.cur) {
    const P = vo.pend;
    for (const key of ["celeb1", "celeb2"]) if (P[key] && vo.t > P[key].exp) { voDrop(key, "late"); P[key] = null; }
    if (P.cheer && vo.t > P.cheer.exp) { voDrop("cheer", "late", P.cheer.step); P.cheer = null; }
    // (v252 r2) only the step just finished is cheered (the newest done; a step already moved past is not)
    if (P.cheer && P.cheer.step !== voLastDone(k)) { voDrop("cheer", "stale", P.cheer.step); P.cheer = null; }
    // ("so proud", once, right before the celebration: the celebration waits for it, its lateness counted from its end)
    const proud = (Q) => {
      if (!Q.proud || vo.proudSaid) return false;
      Q.proud = false; vo.proudSaid = true;
      if (!voSay(VO_PROUD, "proud", k.i, VO_CHEER_DIR + VO_PROUD)) return false;
      Q.exp = vo.cur.t1 + VO.celebLate; return true;
    };
    if (P.celeb1) {
      if (!proud(P.celeb1)) {
        P.celeb1 = null;
        if (A.halves) voSay("celebrate1", "celebrate", k.i, A.dir + "/celebrate", VO.celebrate[0]);
        else { const id = voPick(A.celebrate, m); voSay(id, "celebrate", k.i, A.dir + "/" + id); }
      }
    }
    else if (P.celeb2 && vo.t >= vo.lastEnd) { if (!proud(P.celeb2)) { P.celeb2 = null; voSay("celebrate2", "celebrate", k.i, A.dir + "/celebrate", VO.celebrate[1]); } }
    else if (P.cheer) {
      const s = P.cheer.step, c = voCheerPick(m, s), b = c && vo.bufs[voCheerFile(c)]; P.cheer = null;
      // (v252 r2) never a cheer that would hold the step's line he is now on past lineLate of when it could have started
      const lineWaits = !k.fin && k.phase === "do" && !vo.said[k.i] && vo.doAt[k.i] !== undefined;
      if (!c) voDrop("cheer", "none", s);
      else if (lineWaits && b && vo.t + b.duration + VO.breath > Math.max(vo.doAt[k.i], vo.lineFree) + VO.lineLate) voDrop("cheer", "line", s);
      else if (voSay(c, "cheer", s, voCheerFile(c))) { vo.cheered.push(c); vo.lastCheer = c; }
    }
    else if (vo.t >= vo.breathUntil && !k.fin && !m.fin) {
      if (!vo.openDone && k.i === 0 && vo.t - vo.tAct <= VO.openLate && voCanLoad() && !A.unrecorded && !vo.bufs[A.dir + "/" + (A.open ? voPick(A.open, m) : "open")]) {
        // (v292) he tapped at once and its file is on its way still: the opening says what this is and why, so it is waited for
      } else if (!vo.openDone) {
        vo.openDone = true;
        if (((k.i === 0 && k.phase === "do") || vo.follow) && vo.t - vo.tAct <= VO.openLate) { const o = A.open ? voPick(A.open, m) : "open"; voSay(typeof A.open === "string" ? o : "open", "open", -1, A.dir + "/" + o); }
        else voDrop("open", "late");
      } else if (m.say && m.say.length) {   // (v285) a line of the act's own, asked for once
        const x = m.say.shift(); voSay(x, "extra", k.i, A.dir + "/" + x);
      } else if (k.phase === "do" && !vo.said[k.i]) {
        vo.said[k.i] = true;
        const id = voLineId(m, k.i, "step");
        if (counting) voDrop(id, "counting");
        else voSay(id, "step", k.i, A.dir + "/" + id);
      } else if (k.phase === "do" && vo.hintArmed && !counting && k.lvl < 3 && k.idle >= VO.hintAt && vo.t - vo.lastEnd >= VO.hintGap) {
        const id = voLineId(m, k.i, "hint"), b = vo.bufs[A.dir + "/" + id];
        if (b && k.idle + b.duration + VO.hintClear <= MK.ladder.t3) { vo.hintArmed = false; voSay(id, "hint", k.i, A.dir + "/" + id); }
      }
    }
  }
  if (A.kind === "hero" && !vo.cur) voHeroFrame();   // (v283) Kite's own whoop, where nobody else is speaking
  voDuckSet();
}
// what the harness reads
function voState() {
  return { ready: voReady(), loaded: Object.keys(vo.bufs).length, failed: vo.failed, speaking: vo.cur ? vo.cur.id : null, duck: vo.duck, t: vo.t,
           act: vo.m ? vo.m.key : null, actKey: vo.actKey, lines: vo.seq };
}
// the page hidden (the iPad's home button, the lock): quiet at once, not at the next frame (none runs while hidden)
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  if (vo.pickWant) { voDrop(vo.pickWant.id, "hidden"); vo.pickWant = null; }   // (v256) a name still waiting is not said after
  if (vo.cur) voStop("hidden", true);
});
// (v256) the picker's lines fetched AND decoded as the page loads: his first card's tap waits only for the audio to run
if (typeof document !== "undefined") voPickFetch();
