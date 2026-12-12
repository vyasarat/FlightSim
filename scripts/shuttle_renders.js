"use strict";
// The space shuttle (v235), rendered through the game's own loop to LOOK at -- one flight per camera,
// paused at each moment and painted, landscape and portrait, chase and seat:
//   steam      the count, the main engines lit: the steam billowing out sideways from the pad
//   liftoff    off the pad, beside the tower
//   onback     on its back, arcing over, the boosters' trails behind
//   canopies   both boosters under their canopies, in the ORDINARY chase view (the camera holds them in frame)
//   tanksep    the tank dropping away at the edge of space
//   orbit      the doors open over the Earth, the house pulsing
//   -- he presses the house --
//   turn       the doors shut, half way through the turn tail-first
//   burn       its engines firing, tail-first
//   reentry    at the belly's peak glow
//   handover   the glide begins: the first rings ahead
//   sturn      banked in an S-turn, rings ahead
//   shortfinal the wheels coming down, the runway ahead
//   touchdown  on the main wheels
//   chute      the drag chute streaming
//   stopped    stopped on the runway, the celebration
//   bang       a dive into the ground off the runway (its own flight), and
//   comeback   back at the last ring he flew through
//   ny / london  short final at New York and at London (their own flights)
//   card       the picker, and the shuttle's card
// (round 2) and: ignition (the go arrow), boostersep (the moment they peel off), tanksep 1-2 s after release,
//   predoors (orbit just before the doors open), orbit + orbit2 (the house, two frames of its pulse), wheels (a
//   RENDER-ONLY camera low at the side, the wheels on their way down), touchdown/chute/stopped at New York and London
//   too, and sign (a render-only close-up of the motorway's exit board nearest the pad)
// (round 3) and: lift (the engines lit at zero, before it rises), doors (the bay doors half open), orbit + orbit2 half a
//   second apart (the house's pulse), rings (the first ring as the rings appear), arrow (the home arrow pointing at a
//   ring off his screen), and render-only low side frames at the instant of touchdown at all three airports (td-side)
// (v236) and the mission, in the one flight between the house's two frames and its press: baysat (the satellite in the
//   open bay, the arm folded), grapple (the hand closed on it), liftmid (up out of the bay), aim (the spot at the cap's
//   corner, as drawn), aim-left / aim-right / aim-near (staged: each spot, the satellite half way to it), inside (in the
//   spot, green), letgo (the hand open), unfoldhalf, payoff (the flash and the sparks), lit (panels lit, its tip glowing),
//   done (the arm folded, the satellite drifting); and two flights of the house mid-mission: skip-lift (pressed with the
//   satellite in the hand: it floats free as the doors close) and skip-turn (half way through the turn). Each frame
//   asserts its own fact (FACT lines; any FAIL and the run exits 1).
// (v236 round 2) and: cut (the seat's cut to the bay as the doors begin to open), appear-0/1/2 (each hoop as it appears,
//   the satellite at rest), pulsepeak (the hoop at its pulse's peak beside the steady house), middrag (mid-drag, the
//   finger drawn by a RENDER-ONLY dot), liftout (lifted outside the hoop: nothing drops), earth-* (the hoop yellow and
//   green over four turns of the Earth: cloud, land, sand, sea -- the Earth turned for the picture only), aim-turned (the
//   ship turned hard in the lift), skip-side (the house from the lift, from the side: a render-only camera). The rim's
//   drawn arc is read off the PIXELS of each green frame (RIM lines). MISSION=1: the mission's frames only (the flight
//   from the pad to the payoff, and the mission's flights). RED=1: round 1's aim geometry, sparks and pulsing house
//   (for the FACTs' red run).
// (v240: RETIRED -- the dock is a twelve-step act now, rendered by scripts/shuttle_dock_renders.js; MISSION=dock and
//   MISSION=all refuse and say so. What follows is v237's.)
// (v237) MISSION=dock: the dock's flight instead, every step, chase and seat, landscape and portrait (DOCK_SCENES), each
//   frame's CLAIM a FACT (the station drawn and the rocket's not, the ring, hoop and port where the name says, green when
//   in, the whole station lit at the payoff); MISSION=all: the satellite's frames and then the dock's. Every flight's
//   mission is PINNED (the pool's own draw alternates). A FACT that fails for a reason written in EXPECTED is counted
//   apart and leaves the exit code 0 (Q-43 d: the sand frame the Earth cannot be turned far enough for); any other, 1.
//   node scripts/shuttle_renders.js [root]   -> evidence/shuttle/b3/  (OUT=... to move it; ONLY=name,name to pick)
const path = require("path"), fs = require("fs");
const { launch, openGame, serve } = require("./art_rig.js");

// [name, until, then]: step at 1/60 until `until`; `then` runs once after the picture (the house, pressed)
const SCENES = [
  ["ignition", "sh.phase === 'count' && sh.mains && sh.c.t <= 2.2"],
  ["steam", "sh.phase === 'count' && sh.mains && sh.c.t <= 1.0"],
  ["lift", "sh.phase === 'climb' && sh.t >= 0.05"],
  ["liftoff", "sh.phase === 'climb' && sh.t >= 4.5"],
  ["onback", "sh.phase === 'climb' && sh.t >= 17"],
  ["boostersep", "sh.phase === 'climb' && sh.srbGone && window.__lp.state.gameT - sh.sepAt >= 0.6"],
  ["canopies", "typeof shCanopyHold === 'function' && shCanopyHold() > 0.99 && sh.boosters.length === 2 && sh.boosters.every(b => b.mode === 'open' && b.t > 1.4)"],
  ["tanksep", "sh.tankGone && window.__lp.state.gameT - sh.tankAt >= 1.6"],
  ["housefirst", "sh.phase === 'orbit' && sh.ot >= 0.05"],   // (v236, Q-41 j) the house's first frame
  ["predoors", "sh.phase === 'orbit' && sh.ot >= TUNE.shuttle.doorsAfter * 0.7"],
  ["cut", "sh.phase === 'orbit' && sh.m && sh.m.step === 'wait' && sh.doors > 0.02 && sh.doors < 0.25"],
  ["doors", "sh.phase === 'orbit' && sh.ot >= TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT * 0.5"],
  ["baysat", "sh.phase === 'orbit' && sh.m && sh.m.step === 'wait' && sh.doors >= 1"],
  ["orbit", "sh.phase === 'orbit' && sh.ot >= TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT + 1.5"],
  ["orbit2", "sh.phase === 'orbit' && sh.ot >= TUNE.shuttle.doorsAfter + TUNE.shuttle.doorsT + 2.0"],
  // (v236) the mission
  ["grapple", "sh.m.step === 'lift' && sh.m.held && sh.m.t >= TUNE.shuttle.mission.sat.liftT * TUNE.shuttle.mission.sat.gripAt + 0.3"],
  ["liftmid", "sh.m.step === 'lift' && sh.m.t >= TUNE.shuttle.mission.sat.liftT * 0.78"],
  // (round 3) lifted clear and at rest: the lift's last frame, before the hoop exists
  ["liftout", "sh.m.step === 'lift' && sh.m.t >= TUNE.shuttle.mission.sat.liftT - 5 / 60"],
  ["aim", "sh.m.step === 'aim' && sh.m.t >= 0.5", "stage:appear:0"],
  ["appear-0", "window.__f-- <= 0", "stage:appear:1"],
  ["appear-1", "window.__f-- <= 0", "stage:appear:2"],
  ["appear-2", "window.__f-- <= 0", "stage:pulse"],
  ["pulsepeak", "window.__f-- <= 0 && Math.sin(window.__lp.state.gameT * TUNE.shuttle.mission.spot.pulseRate) > 0.97", "stage:dim"],
  ["pulsedim", "window.__f-- <= 0 && Math.sin(window.__lp.state.gameT * TUNE.shuttle.mission.spot.pulseRate) < -0.97", "stage:drag"],
  ["middrag", "window.__f-- <= 0", "stage:miss"],
  // (round 3) a miss: the finger lifted with the satellite outside the hoop; and the same a second on
  ["miss", "window.__f-- <= 0", "stage:wait1"],
  ["miss-1s", "window.__f-- <= 0", "stage:0"],
  ["aim-left", "window.__f-- <= 0", "stage:1"],
  ["aim-right", "window.__f-- <= 0", "stage:2"],
  ["aim-near", "window.__f-- <= 0", "stage:in"],
  // (round 3) the hoop over each of the Earth's four surfaces, green and yellow: the Earth turned (for the picture
  // only) until that surface is what lies behind the hoop, read off its texture and then off the picture
  ["inside", "window.__f-- <= 0 && sh.m.inside", "stage:earth:cloud:in"],
  ["earth-cloud-green", "window.__f-- <= 0", "stage:earth:cloud:out"],
  ["earth-cloud-yellow", "window.__f-- <= 0", "stage:earth:sea:in"],
  ["earth-sea-green", "window.__f-- <= 0", "stage:earth:sea:out"],
  ["earth-sea-yellow", "window.__f-- <= 0", "stage:earth:sand:in"],
  ["earth-sand-green", "window.__f-- <= 0", "stage:earth:sand:out"],
  ["earth-sand-yellow", "window.__f-- <= 0", "stage:earth:land:in"],
  ["earth-land-green", "window.__f-- <= 0", "stage:earth:land:out"],
  ["earth-land-yellow", "window.__f-- <= 0", "stage:in"],
  ["letgo", "sh.m.step === 'release' && sh.m.t >= 0.3"],
  ["unfoldhalf", "sh.m.step === 'unfold' && sh.m.unfold >= 0.5"],
  // (round 3) the sparks a second apart (payoff-0, payoff-1) about the one at their largest (payoff)
  ["payoff-0", "sh.m.step === 'done' && sh.m.sparkT >= 0.1"],
  ["payoff", "sh.m.step === 'done' && sh.m.sparkT >= TUNE.shuttle.mission.payoff.sparkLife * 0.45"],   // (round 2: at the sparks' largest -- spread out, not yet fading)
  ["payoff-1", "sh.m.step === 'done' && sh.m.sparkT >= 1.1"],
  ["lit", "sh.m.step === 'done' && sh.m.payT >= 1.6"],
  // (round 3) the mission camera's last frame (the arm home, the lit satellite drifting off), then the one after the cut
  ["done", "sh.m.step === 'done' && sh.m.payT >= TUNE.shuttle.mission.payoff.flashT + TUNE.shuttle.mission.payoff.hold - 0.08"],
  ["done-after", "sh.m.step === 'done' && sh.m.stowed && sh.m.payT >= 4.3", "home"],
  ["turn", "sh.phase === 'turn' && sh.t >= TUNE.shuttle.home.turnAfter + TUNE.shuttle.home.turnT * 0.5"],
  ["burn", "sh.phase === 'burn' && sh.t >= 1.5"],
  ["reentry", "sh.phase === 'reentry' && sh.heat >= TUNE.shuttle.home.glow.peak * 0.97"],
  ["rings", "sh.phase === 'reentry' && sh.w.re && sh.w.re.s > sh.w.re.len * 0.6"],
  ["handover", "sh.phase === 'glide' && sh.t >= 1.2"],
  ["sturn", "sh.phase === 'glide' && Math.abs(sh.w.bank) >= 14 && sh.w.eaten >= 3"],
  ["wheels", "sh.phase === 'final' && sh.gear >= 0.55", null, "wheels"],
  ["shortfinal", "sh.phase === 'final' && sh.gear >= 0.9"],
  ["td-side", "sh.phase === 'rollout'", null, "tdside"],
  ["touchdown", "sh.phase === 'rollout' && sh.w.rollT >= 0.1"],
  ["chute", "sh.phase === 'rollout' && sh.chuteT >= 1.6"],
  ["stopped", "sh.phase === 'stopped' && sh.w.stopT >= 1.2"],
];
// (v236) what each mission frame must show, read off the game as painted (FACT lines)
const FACTS = {
  housefirst: "!el.skipBtn.classList.contains('hidden') && el.skipBtn.dataset.target === 'house' && sh.ot < 0.2",
  // in the seat the bay is behind him: still the forward view until the arm's first move cuts to the aft deck (grapple)
  cut: "sh.m.step === 'wait' && sh.doors > 0 && sh.doors < 0.25 && (state.viewChase ? !shmAftView() : shmAftView())",
  baysat: "sh.m.step === 'wait' && !sh.m.held && B.sat.visible && onPic(B.sat.position)",
  grapple: "sh.m.held && B.sat.visible && armDrawn() && X.armPx() >= 8 && X.bands()",
  liftmid: "sh.m.held && B.sat.visible && onPic(B.sat.position) && X.noBody()",
  aim: "B.spotRing.visible && B.sat.visible && X.framed() && X.noBody()",
  "appear-0": "sh.m.spot === 0 && X.atRest() && X.framed() && X.noBody()",
  "appear-1": "sh.m.spot === 1 && X.atRest() && X.framed() && X.noBody()",
  "appear-2": "sh.m.spot === 2 && X.atRest() && X.framed() && X.noBody()",
  pulsepeak: "Math.sin(state.gameT * TUNE.shuttle.mission.spot.pulseRate) > 0.9 && X.framed()",
  middrag: "sh.m.commanded && !sh.m.inside && state.touching && X.calm() && X.pic().inRect",
  // lifted clear and at rest: the lift's end, the hoop not yet drawn, the satellite at the cap's centre (the hand on it)
  liftout: "sh.m.step === 'lift' && sh.m.held && !B.spotRing.visible && !B.spotEdge.visible && X.atCentre() < 0.1 && B.sat.visible && inner(B.sat.position, 0.8)",
  pulsedim: "Math.sin(state.gameT * TUNE.shuttle.mission.spot.pulseRate) < -0.9 && X.framed()",
  // a miss: lifted with it outside the hoop -- still held, the hoop still up and yellow, nothing let go; and a second on
  miss: "(window.__missAt = { T: sh.m.T, rel: flags.shmReleases || 0 }) && sh.m.step === 'aim' && sh.m.held && !sh.m.inside && !state.touching && B.spotRing.visible && B.spotRing.material.color.getHex() === TUNE.palette.warning && X.calm() && X.pic().inRect && X.pic().gap > 0",
  "miss-1s": "sh.m.T - window.__missAt.T >= 0.95 && (flags.shmReleases || 0) === window.__missAt.rel && sh.m.step === 'aim' && sh.m.held && !sh.m.inside && B.spotRing.visible && B.spotRing.material.color.getHex() === TUNE.palette.warning && X.calm() && X.pic().inRect",
  "aim-turned": "Math.abs(sh.look.yaw) > 10 && X.framed() && X.noBody()",
  "skip-side": "!!sh.m.free && B.sat.visible && sh.doors <= 0.5",
  "aim-left": "sh.m.spot === 0 && B.spotRing.visible && onPic(B.sat.position) && onPic(B.spotRing.position)",
  "aim-right": "sh.m.spot === 1 && B.spotRing.visible && onPic(B.sat.position) && onPic(B.spotRing.position)",
  "aim-near": "sh.m.spot === 2 && B.spotRing.visible && onPic(B.sat.position) && onPic(B.spotRing.position)",
  inside: "sh.m.inside && B.spotRing.material.color.getHex() === TUNE.palette.green && onPic(B.sat.position) && X.calm() && X.pic().inRect",
  letgo: "!!sh.m.free && !sh.m.held && sh.m.fingers > 0.5 && onPic(B.sat.position) && X.calm() && X.noBody()",
  unfoldhalf: "sh.m.unfold > 0.3 && sh.m.unfold < 1 && onPic(B.sat.position) && X.calm() && X.noBody()",
  "payoff-0": "B.sparks.visible && (window.__spread0 = X.sparkSpread()) > 0 && X.sparksOn(6) >= 20 && X.noBody()",
  payoff: "B.sparks.visible && X.sparksOn(12) >= 20 && inner(B.sat.position, 0.6) && X.noBody()",
  // a second on the sparks have flown OUT (as sparks: their middle spread at least twice what it was), still drawn
  "payoff-1": "B.sparks.visible && X.sparkSpread() >= 2 * window.__spread0 && X.sparksOn(4, 0.3) >= 15",
  lit: "sh.m.lit >= 0.99 && B.tipGlow.visible && inner(B.sat.position, 0.6) && X.noBody()",
  // the mission camera's last frame: the arm home and drawn, the lit satellite on the picture; then the cut back
  done: "sh.m.stowed && armDrawn() && B.sat.visible && sh.m.lit >= 0.99 && inner(B.sat.position, 0.9) && shm.camW > 0 && (state.viewChase || shmAftView())",
  "done-after": "sh.m.stowed && !shmAftView() && shm.camW === 0",
  "skip-lift": "sh.phase === 'turn' && !!sh.m.free && B.sat.visible && sh.doors < 0.9",
  "skip-turn": "sh.phase === 'turn' && sh.m.stowed && !B.spotRing.visible && !B.flash.visible",
};
// (the earth frames' surface and contrast FACTs are read off the picture, below: EARTH)
for (const k of ["cloud", "sea", "sand", "land"]) {
  FACTS["earth-" + k + "-green"] = "sh.m.inside && B.spotRing.material.color.getHex() === TUNE.palette.green && X.pic().inRect && X.earthTex().centre === '" + k + "'";
  FACTS["earth-" + k + "-yellow"] = "!sh.m.inside && B.spotRing.material.color.getHex() === TUNE.palette.warning && X.pic().inRect && X.earthTex().centre === '" + k + "'";
}
// (v237) THE DOCK: [name, until, then] as SCENES; `then` "dstage:..." stages the aim (a start, half way, in the hoop)
const DOCK_SCENES = [
  ["dk-cut", "sh.phase === 'orbit' && sh.m && sh.m.step === 'wait' && sh.doors > 0.02 && sh.doors < 0.25"],
  ["dk-wait", "sh.m.step === 'wait' && sh.doors >= 1"],
  ["dk-close", "sh.m.step === 'close' && sh.m.t >= TUNE.shuttle.mission.dock.closeT * 0.5"],
  // (r2) the hoop's first frame, its dimmest pulse, the lamp dark and lit (hands-off: nothing moves in the aim's first 25 s)
  ["dk-appear", "sh.m.step === 'aim' && shm.built.dock.hoopRing.visible"],
  ["dk-pulsedim", "sh.m.step === 'aim' && shm.built.dock.hoopRing.scale.x / shScale() <= TUNE.shuttle.mission.dock.hoop.r * (1 - TUNE.shuttle.mission.dock.hoop.pulse * 0.97)"],
  ["dk-lamp-off", "sh.m.step === 'aim' && Math.floor((window.__lp.state.gameT || 0) / (TUNE.shuttle.mission.dock.station.blink / 2)) % 2 === 0"],
  ["dk-lamp-on", "sh.m.step === 'aim' && Math.floor((window.__lp.state.gameT || 0) / (TUNE.shuttle.mission.dock.station.blink / 2)) % 2 === 1"],
  ["dk-aim", "sh.m.step === 'aim' && sh.m.t >= 0.5", "dstage:start:0"],
  ["dk-start-0", "window.__f-- <= 0", "dstage:start:1"],
  ["dk-start-1", "window.__f-- <= 0", "dstage:start:2"],
  ["dk-start-2", "window.__f-- <= 0", "dstage:half"],
  ["dk-middrag", "window.__f-- <= 0", "dstage:corner"],
  ["dk-corner", "window.__f-- <= 0", "dstage:c:0:left"],
  // (r2) every corner of the slide from each start: the ring seen whole, apart from the port
  ["dk-c0-left", "window.__f-- <= 0", "dstage:c:0:right"],
  ["dk-c0-right", "window.__f-- <= 0", "dstage:c:0:back"],
  ["dk-c0-back", "window.__f-- <= 0", "dstage:c:1:left"],
  ["dk-c1-left", "window.__f-- <= 0", "dstage:c:1:right"],
  ["dk-c1-right", "window.__f-- <= 0", "dstage:c:1:back"],
  ["dk-c1-back", "window.__f-- <= 0", "dstage:c:2:left"],
  ["dk-c2-left", "window.__f-- <= 0", "dstage:c:2:right"],
  ["dk-c2-right", "window.__f-- <= 0", "dstage:c:2:back"],
  ["dk-c2-back", "window.__f-- <= 0", "dstage:in"],
  ["dk-inside", "window.__f-- <= 0 && sh.m.inside"],
  ["dk-join", "sh.m.step === 'join' && sh.m.t >= TUNE.shuttle.mission.dock.joinT * 0.5"],
  ["dk-contact", "sh.m.step === 'lit' && sh.m.sparkT >= TUNE.shuttle.mission.dock.payoff.sparkLife * 0.45"],
  ["dk-lit-1", "sh.m.step === 'lit' && sh.m.lit >= 1 / 3"],
  ["dk-lit-2", "sh.m.step === 'lit' && sh.m.lit >= 2 / 3"],
  ["dk-lit", "sh.m.step === 'done' && sh.m.t >= TUNE.shuttle.mission.dock.payoff.hold - 0.2"],
  ["dk-undock", "sh.m.step === 'home' && sh.m.t >= TUNE.shuttle.mission.dock.payoff.undockT * 0.5"],
  ["dk-after", "sh.m.step === 'home' && sh.m.undocked && shm.camW === 0", "home"],
  ["dk-turn", "sh.phase === 'turn' && sh.t >= TUNE.shuttle.home.turnAfter + TUNE.shuttle.home.turnT * 0.5"],
];
// (r2) the dock's other flights, each from the pad: [name, until, then] (a name starting "_" is a step, not a picture)
const DOCK_FLIGHTS = [
  // the aim with the ship's look turned: his drag held through the wait and the close, let go as the aim begins
  ["turned", [["_t0", "sh.m && sh.m.key === 'dock' && sh.m.step === 'wait' && sh.doors >= 1", "dstage:drag11"], ["_t1", "sh.m.step === 'aim'", "dstage:nodrag"], ["dk-aim-turned", "window.__f-- <= 0"]]],
  // hands-off to the end: the coast in (the first wait staged past: no finger for the parent's 25 s) and green by itself
  ["handsoff", [["_h0", "sh.m && sh.m.step === 'aim' && sh.m.t >= 0.3", "dstage:handsoff"], ["dk-coast", "sh.m.step === 'aim' && sh.m.assistM > 1.5 && !sh.m.inside"], ["dk-coast-in", "sh.m.step === 'aim' && sh.m.inside"]]],
  // a release outside the hoop: dragged away, lifted; a few frames on, and a second on (the coast in under way)
  ["miss", [["_m0", "sh.m && sh.m.step === 'aim' && sh.m.t >= 0.3", "dstage:away"], ["_m1", "window.__f-- <= 0", "dstage:lift"], ["dk-miss", "window.__f-- <= 0", "dstage:wait62"], ["dk-miss-1s", "window.__f-- <= 0"]]],
  // the house: in the aim (slid, his finger down), in the join, docked; the frame after, and half a second on
  ["skipaim", [["_a0", "sh.m && sh.m.step === 'aim' && sh.m.t >= 0.3", "dstage:half"], ["dk-skip-aim", "window.__f-- <= 0", "dhome"], ["dk-skip-aim-next", "window.__f-- <= 0", "dstage:wait29"], ["dk-skip-aim-half", "window.__f-- <= 0"]]],
  ["skipjoin", [["_j0", "sh.m && sh.m.step === 'aim' && sh.m.t >= 0.3", "dstage:in"], ["dk-skip-join", "sh.m.step === 'join' && sh.m.t >= TUNE.shuttle.mission.dock.joinT * 0.5", "dhome"], ["dk-skip-join-next", "window.__f-- <= 0", "dstage:wait29"], ["dk-skip-join-half", "window.__f-- <= 0"]]],
  ["skiplit", [["_l0", "sh.m && sh.m.step === 'aim' && sh.m.t >= 0.3", "dstage:in"], ["dk-skip-lit", "sh.m.step === 'lit' && sh.m.t >= 0.5", "dhome"], ["dk-skip-lit-next", "window.__f-- <= 0", "dstage:wait29"], ["dk-skip-lit-half", "window.__f-- <= 0"]]],
];
const DOCK_FACTS = {
  "dk-cut": "sh.m.key === 'dock' && sh.m.step === 'wait' && sh.doors > 0 && (state.viewChase ? !shmAftView() : shmAftView()) && D.station.visible && !station.visible",
  "dk-wait": "D.station.visible && !station.visible && Y.collar() && Y.on(Y.port()) && !D.hoopRing.visible && Y.whole(Y.portPts())",
  "dk-close": "sh.m.down > 0.2 && sh.m.down < 0.9 && D.station.visible && Y.collar() && Y.whole(Y.portPts()) && Y.calm()",
  "dk-aim": "D.hoopRing.visible && D.hoopRing.material.color.getHex() === TUNE.palette.warning && Y.framed() && Y.calm() && Y.noBody()",
  "dk-start-0": "sh.m.k === 0 && sh.m.lat === 0 && sh.m.fore === 0 && Y.framed() && Y.side() === Y.sideWant()",
  "dk-start-1": "sh.m.k === 1 && sh.m.lat === 0 && sh.m.fore === 0 && Y.framed() && Y.side() === Y.sideWant()",
  "dk-start-2": "sh.m.k === 2 && sh.m.lat === 0 && sh.m.fore === 0 && Y.framed() && Y.apart()",
  "dk-middrag": "state.touching && !sh.m.inside && Y.framed() && Y.calm() && Y.offPx() > 8",
  "dk-corner": "Y.framed() && Math.abs(Math.abs(sh.m.lat) - TUNE.shuttle.mission.dock.slide.lat) < 0.01 && !sh.m.inside",
  "dk-inside": "sh.m.inside && D.hoopRing.material.color.getHex() === TUNE.palette.green && Y.framed() && Y.calm()",
  "dk-join": "sh.m.oy > 0.5 && sh.m.oy < TUNE.shuttle.mission.dock.station.gap && Y.whole(Y.ringPts()) && Y.whole(Y.portPts()) && Y.calm()",
  "dk-contact": "D.sparks.visible && sh.m.oy === TUNE.shuttle.mission.dock.station.gap && sh.m.lit > 0.2 && sh.m.lit < 1 && Y.whole(Y.portPts())",
  "dk-lit": "sh.m.lit === 1 && Y.stationWhole() && Y.winsIn() === D.nWin && Y.noBody()",
  "dk-undock": "sh.m.oy > 0 && sh.m.oy < TUNE.shuttle.mission.dock.station.gap && !!sh.m.sFree && D.station.visible && Y.on(D.station.position)",
  "dk-after": "sh.m.undocked && sh.m.lat === 0 && sh.m.fore === 0 && sh.m.oy === 0 && !shmAftView() && shm.camW === 0 && window.__lp.vehicleModel.position.distanceTo(sh.P) === 0",
  "dk-turn": "sh.phase === 'turn' && !D.hoopRing.visible && !D.sparks.visible && window.__lp.vehicleModel.position.distanceTo(sh.P) === 0",
  // (r2)
  "dk-appear": "sh.m.step === 'aim' && sh.m.t < 4 / 60 && D.hoopRing.visible && D.hoopRing.material.color.getHex() === TUNE.palette.warning && Y.framed() && Y.seen() && Y.gap() >= 16",
  "dk-pulsedim": "D.hoopRing.scale.x / shScale() <= TUNE.shuttle.mission.dock.hoop.r * (1 - TUNE.shuttle.mission.dock.hoop.pulse * 0.85) && D.hoopRing.visible && !sh.m.inside && Y.framed() && Y.rimPx() >= 2",
  "dk-lamp-off": "sh.m.step === 'aim' && Y.lamp() === 'off'",
  "dk-lamp-on": "sh.m.step === 'aim' && Y.lamp() === 'on'",
  "dk-lit-1": "sh.m.step === 'lit' && sh.m.lit >= 1 / 3 && sh.m.lit < 2 / 3 && Y.litN() === Math.floor(sh.m.lit * D.nWin) && Y.on(Y.port())",
  "dk-lit-2": "sh.m.step === 'lit' && sh.m.lit >= 2 / 3 && sh.m.lit < 1 && Y.litN() === Math.floor(sh.m.lit * D.nWin) && Y.on(Y.port())",
  "dk-aim-turned": "sh.m.step === 'aim' && Math.abs(sh.look.yaw) > 0.1 && !state.touching && Y.framed() && Y.seen() && Y.gap() >= 16",
  "dk-coast": "sh.m.step === 'aim' && !state.touching && sh.m.assistM > 1 && !sh.m.inside && D.hoopRing.material.color.getHex() === TUNE.palette.warning && Y.framed() && Y.seen()",
  "dk-coast-in": "sh.m.step === 'aim' && !state.touching && sh.m.assistM > 1 && sh.m.inside && D.hoopRing.material.color.getHex() === TUNE.palette.green && Y.framed() && Y.seen()",
  "dk-miss": "sh.m.step === 'aim' && !state.touching && !sh.m.inside && sh.m.commanded && sh.m.idleT < TUNE.shuttle.mission.dock.slide.back && sh.m.assistM === 0 && Y.framed()",
  "dk-miss-1s": "sh.m.step === 'aim' && !state.touching && sh.m.idleT >= 1 && sh.m.assistM > 0 && Y.framed()",
  "dk-skip-aim": "sh.m.step === 'aim' && state.touching && Math.hypot(sh.m.lat, sh.m.fore) > 1 && Y.calm() && Y.framed()",
  "dk-skip-join": "sh.m.step === 'join' && sh.m.oy > 1 && Y.calm()",
  "dk-skip-lit": "sh.m.step === 'lit' && sh.m.oy === TUNE.shuttle.mission.dock.station.gap && Y.on(Y.port())",
};
for (const k of [0, 1, 2]) for (const nm of ["left", "right", "back"]) {
  // the corner as staged; green exactly when it is the hoop's own corner; the ring seen whole, apart from the port
  DOCK_FACTS["dk-c" + k + "-" + nm] = "sh.m.k === " + k + " && Y.atCorner('" + nm + "') && (Y.atHoop() ? sh.m.inside : !sh.m.inside) && Y.framed() && Y.seen() && Y.gap() >= 16";
}
for (const st of ["aim", "join", "lit"]) {
  // the house pressed: the frame after (the hoop gone at once, the ship starting back, never jumped) and half a second on
  DOCK_FACTS["dk-skip-" + st + "-next"] = "sh.m.step === 'home' && sh.m.skipped && !D.hoopRing.visible && (st === 'lit' || !D.sparks.visible) && Y.off() <= window.__off0 + 1e-6 && Y.off() > window.__off0 * 0.5".replace("st === 'lit'", st === "lit" ? "true" : "false");
  DOCK_FACTS["dk-skip-" + st + "-half"] = "sh.m.step === 'home' && sh.m.skipped && !D.hoopRing.visible && Y.off() < window.__off0 * 0.5";
}
// (Q-43 d) the FACT failures known and written down: counted apart, leaving the exit code 0. Each names its reason.
const EXPECTED = {
  "land-chase-earth-sand-green earth": "Q-43 d: the Earth cannot be turned far enough for sand to fill 60% round the hoop in landscape chase (52% on v236); a staging limit, not the game",
};
function dockKit() {
  const L = window.__lp, C = L.camera, D = shm.built.dock, K = TUNE.shuttle.mission.dock, V = THREE.Vector3;
  const P = p => { C.updateMatrixWorld(); return p.clone().project(C); };
  const R = () => shmRect(), inR = q => { const r = R(); return q.z < 1 && q.x >= r.x0 - 0.005 && q.x <= r.x1 + 0.005 && q.y >= r.y0 - 0.005 && q.y <= r.y1 + 0.005; };
  const circ = (c, r, n) => { const out = [], ax = new V(1, 0, 0).applyQuaternion(sh.Q), az = new V(0, 0, 1).applyQuaternion(sh.Q), s = shScale(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; out.push(c.clone().addScaledVector(ax, Math.cos(a) * r * s).addScaledVector(az, Math.sin(a) * r * s)); } return out; };
  const Y = {
    ring() { const m = sh.m; return shmWorld(shmDockRing(m.ext, new V()).add(new V(m.lat, m.oy, -m.fore)), new V()); },
    hoop() { return shmWorld(shmDockHoop(sh.m.k, new V()), new V()); },
    port() { return D.station.position.clone(); },
    ringPts() { return circ(Y.ring(), K.collar.ringR + K.collar.ringTube, 16); },
    hoopPts() { return circ(Y.hoop(), D.hoopRing.scale.x / shScale(), 24); },
    portPts() { return circ(Y.port(), K.station.portR + K.station.portTube, 12); },
    on(p) { const q = P(p); return q.z < 1 && Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95; },
    whole(pts) { return pts.every(p => inR(P(p))); },
    collar() { const c = L.vehicleModel.userData.collar; for (let o = c; o; o = o.parent) if (!o.visible) return false; return !!c && sh.m.ext > 0.5; },
    framed() { return Y.whole(Y.ringPts()) && Y.whole(Y.hoopPts()) && Y.whole(Y.portPts()); },
    calm() { return getComputedStyle(el.skipBtn).animationName === "none" && !el.skipBtn.classList.contains("hidden"); },
    // where the hoop is from the ring at the start, as he sees it (the larger screen axis)
    side() { const a = P(Y.ring()), b = P(Y.hoop()), dx = (b.x - a.x) * innerWidth, dy = (b.y - a.y) * innerHeight; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "ahead" : "behind"); },
    // where the start puts the hoop: right (+lat), left (-lat) or ahead (+fore) of the ship
    sideWant() { const T = shmDockT(sh.m.k); return T[0] > 0.1 ? "right" : T[0] < -0.1 ? "left" : "ahead"; },
    // the ring and the hoop apart on the screen: their middles further apart than the hoop's drawn radius
    apart() { const a = P(Y.ring()), b = P(Y.hoop()), e = P(Y.hoopPts()[0]); return Math.hypot((a.x - b.x) * innerWidth, (a.y - b.y) * innerHeight) > Math.hypot((e.x - b.x) * innerWidth, (e.y - b.y) * innerHeight); },
    offPx() { const a = P(Y.ring()), b = P(shmWorld(shmDockRing(sh.m.ext, new V()), new V())); return Math.hypot((a.x - b.x) * innerWidth / 2, (a.y - b.y) * innerHeight / 2); },
    stationWhole() { const bb = shmDockStationBox(), st = D.station; st.updateMatrixWorld(true); for (let q = 0; q < 8; q++) if (!inR(P(new V(q & 1 ? bb.max.x : bb.min.x, q & 2 ? bb.max.y : bb.min.y, q & 4 ? bb.max.z : bb.min.z).applyMatrix4(st.matrixWorld)))) return false; return true; },
    winsIn() { const st = D.station; st.updateMatrixWorld(true); return D.wins.filter(w => inR(P(w.clone().applyMatrix4(st.matrixWorld)))).length; },
    // (r2) the ring's whole outline (its torus) seen past the station and his ship; its gap to the port on the screen (px)
    outline(c, R0, t, n) { const u = new V(0, 1, 0).applyQuaternion(sh.Q).multiplyScalar(shScale()); return [...circ(c, R0 + t, n), ...circ(c, R0 - t, n), ...circ(c.clone().addScaledVector(u, t), R0, n), ...circ(c.clone().addScaledVector(u, -t), R0, n)]; },
    seen() {
      C.updateMatrixWorld(); L.scene.updateMatrixWorld(true);
      const rc = new THREE.Raycaster(), drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }, bl = [];
      L.vehicleModel.traverse(o => { if (o.isMesh && drawn(o) && !/^collar/.test(o.name) && o.material && !o.material.blending) bl.push(o); }); D.station.traverse(o => { if (o.isMesh && drawn(o)) bl.push(o); });
      return Y.outline(Y.ring(), K.collar.ringR, K.collar.ringTube, 12).every(p => { const dir = p.clone().sub(C.position), d = dir.length(); rc.set(C.position, dir.normalize()); rc.far = d * 0.995; return rc.intersectObjects(bl, false).length === 0; });
    },
    gap() {
      const px = p => { const q = P(p); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight }; };
      const hull = (Q) => { Q = Q.slice().sort((a, b) => a.x - b.x || a.y - b.y); const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); const lo = [], up = []; for (const p of Q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = Q.length - 1; i >= 0; i--) { const p = Q[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } up.pop(); lo.pop(); return lo.concat(up); };
      const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
      const segD = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
      const A = hull(Y.outline(Y.ring(), K.collar.ringR, K.collar.ringTube, 12).map(px)), B = hull(Y.outline(Y.port(), K.station.portR, K.station.portTube, 12).map(px));
      if (A.some(p => inPoly(p, B)) || B.some(p => inPoly(p, A))) return -1;
      let m = 1e9; for (const p of A) for (let i = 0; i < B.length; i++) m = Math.min(m, segD(p, B[i], B[(i + 1) % B.length])); for (const p of B) for (let i = 0; i < A.length; i++) m = Math.min(m, segD(p, A[i], A[(i + 1) % A.length]));
      return m;
    },
    atCorner(nm) { const S = K.slide, c = { left: [-S.lat, 0], right: [S.lat, 0], back: [0, -S.fore] }[nm]; return Math.hypot(sh.m.lat - c[0], sh.m.fore - c[1]) < 0.01; },
    atHoop() { const T = shmDockT(sh.m.k); return Math.hypot(sh.m.lat - T[0], sh.m.fore - T[1]) < 0.01; },
    // the hoop's rim drawn this many px thick
    rimPx() { const c = P(Y.hoop()), r = D.hoopRing.scale.x, t = r * K.hoop.tube / 2, cam = new V().setFromMatrixColumn(C.matrixWorld, 0), a = P(Y.hoop().addScaledVector(cam, r - t)), b = P(Y.hoop().addScaledVector(cam, r + t)); return Math.hypot((a.x - b.x) * innerWidth / 2, (a.y - b.y) * innerHeight / 2); },
    near(ca, i, c) { return Math.abs(ca.getX(i) - c.r) < 2e-3 && Math.abs(ca.getY(i) - c.g) < 2e-3 && Math.abs(ca.getZ(i) - c.b) < 2e-3; },
    lamp() { const ca = D.lights.geometry.attributes.color, i = D.lightRange[D.nWin + 1][0]; return Y.near(ca, i, D.col.lampOff) ? "off" : Y.near(ca, i, D.col.lampOn) ? "on" : Y.near(ca, i, D.col.lampDocked) ? "docked" : "?"; },
    litN() { const ca = D.lights.geometry.attributes.color; let n = 0; for (let w = 0; w < D.nWin; w++) if (Y.near(ca, D.lightRange[w][0], D.col.lit)) n++; return n; },
    off() { return L.vehicleModel.position.distanceTo(sh.P); },
    noBody() { C.updateMatrixWorld(); return BODIES.filter(b => !b.dock && b.mesh && b.mesh.visible).every(b => { const q = new V(b.x, b.y, b.z).project(C); return q.z >= 1 || Math.abs(q.x) > 1.2 || Math.abs(q.y) > 1.2; }); },
  };
  return Y;
}
// the frames whose hoop's rim is read off the pixels: the drawn arc at least RIM_MIN of the rim (green ones a FACT)
const RIM = /^(inside|earth-\w+-green|earth-\w+-yellow|appear-\d|pulsepeak|pulsedim|aim-turned)$/, RIM_MIN = 0.7;
// (round 3) the yellow frames whose rim is a FACT too: the dimmest pulse, and every earth frame
const RIM_YELLOW = /^(pulsedim|earth-\w+-yellow)$/;
// (round 3) the earth frames: the surface behind the hoop and the rim's contrast against it, read off the picture
// (EARTH_SHARE: the named surface the commonest behind the hoop and at least this share of the rays inside and round it)
const EARTH = /^earth-(\w+)-(green|yellow)$/, EARTH_SHARE = 0.6, CONTRAST_MIN = 0.7, EARTH_SEEN = 0.4;   // (a view with less Earth than EARTH_SEEN round every hoop gets no earth frames)
// what the facts read: the picture of the aim (as the mission checks' R2 reads it), the house, Mars and the Moon, the sparks
function factKit() {
  const L = window.__lp, C = L.camera, B = shm.built.satellite, SP = TUNE.shuttle.mission.spot, V = THREE.Vector3;
  const P = p => { C.updateMatrixWorld(); const q = p.clone().project(C); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight, q.z]; };
  const X = {
    pic() {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const o of B.sat.children.slice(0, 2)) { o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox; for (let q = 0; q < 8; q++) { const [x, y] = P(new V(q & 1 ? gb.max.x : gb.min.x, q & 2 ? gb.max.y : gb.min.y, q & 4 ? gb.max.z : gb.min.z).applyMatrix4(o.matrixWorld)); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
      const c = P(B.spotRing.position), right = new V().setFromMatrixColumn(C.matrixWorld, 0);
      const e = P(B.spotRing.position.clone().addScaledVector(right, B.spotRing.scale.x * (1 + SP.tubeIn / 2 + SP.edge))), r = Math.hypot(e[0] - c[0], e[1] - c[1]);
      const dx = Math.max(x0 - c[0], 0, c[0] - x1), dy = Math.max(y0 - c[1], 0, c[1] - y1), R = shmRect(), nx = q => q / innerWidth * 2 - 1, ny = q => 1 - q / innerHeight * 2;
      const hw = el.skipBtn.getBoundingClientRect().width;
      const f = sh.m.inside ? 1 : 1 + SP.pulse * Math.sin((L.state.gameT || 0) * SP.pulseRate);   // (its size at the pulse's middle)
      return { sat: Math.max(x1 - x0, y1 - y0) / Math.min(innerWidth, innerHeight), ring: 2 * r / f / hw, gap: Math.hypot(dx, dy) - r,
               inRect: c[2] < 1 && nx(c[0] - r) >= R.x0 - 0.005 && nx(c[0] + r) <= R.x1 + 0.005 && ny(c[1] + r) >= R.y0 - 0.005 && ny(c[1] - r) <= R.y1 + 0.005 };
    },
    calm() { return getComputedStyle(el.skipBtn).animationName === "none" && !el.skipBtn.classList.contains("hidden"); },
    // A-1, A-2, A-8 as the mission checks pin them: apart, whole in the clear rect, big enough, the house steady
    framed() { const p = X.pic(), ch = L.state.viewChase; return p.gap >= 8 && p.inRect && p.sat >= (ch ? 0.22 : 0.15) && p.ring >= (ch ? 1.5 : 1.3) && X.calm(); },
    atRest() { const A = TUNE.shuttle.mission.aim; return Math.hypot(sh.m.lat - A.center[0], sh.m.fore - A.center[1]) < 1e-6; },
    // (A-6) no Moon or Mars disc drawn anywhere in the picture
    noBody() {
      // (its middle projected, its disc's radius in the picture's own units each way: no part of it inside the frame)
      C.updateMatrixWorld(); const tv = Math.tan(C.fov * Math.PI / 360), th = tv * C.aspect;
      return BODIES.filter(b => !b.dock && b.mesh && b.mesh.visible).every(b => {
        const w = new V(b.x, b.y, b.z), z = -w.clone().applyMatrix4(C.matrixWorldInverse).z, n = w.distanceTo(C.position), t = Math.tan(Math.asin(Math.min(1, b.r / n)));
        if (z <= 0) return n > b.r;   // (behind him)
        const q = w.project(C); return Math.abs(q.x) > 1 + t / th || Math.abs(q.y) > 1 + t / tv;
      });
    },
    // (A-9) live sparks on the screen drawn at least `px` across (and at least `op` opaque)
    sparksOn(px, op = 0.9) {
      const pos = B.sparks.geometry.attributes.position, m = B.sparks.material; let n = 0; C.updateMatrixWorld();
      for (let i = 0; i < pos.count; i++) {
        const w = new V().fromBufferAttribute(pos, i).applyMatrix4(B.sparks.matrixWorld), q = w.clone().project(C), z = w.clone().applyMatrix4(C.matrixWorldInverse).z;
        if (q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && z < 0 && m.size * (innerHeight / 2) / -z >= px && m.opacity >= op) n++;
      }
      return n;
    },
    // (round 3) the sparks' spread on the picture: the median distance (px) of each from the satellite's middle
    sparkSpread() {
      const pos = B.sparks.geometry.attributes.position, c = P(B.sat.position), d = [];
      for (let i = 0; i < pos.count; i++) { const q = P(new V().fromBufferAttribute(pos, i).applyMatrix4(B.sparks.matrixWorld)); if (q[2] < 1) d.push(Math.hypot(q[0] - c[0], q[1] - c[1])); }
      d.sort((a, b) => a - b); return d.length ? d[d.length >> 1] : 0;
    },
    // (round 3) the satellite lifted to the cap's centre: the hand's distance from it (raw m)
    atCentre() { const A = TUNE.shuttle.mission.aim; return sh.m.tip.distanceTo(shmCapPoint(A.center[0], A.center[1], new V())); },
    // (round 3) the surface behind the hoop. A colour's class, the same for the Earth's texture and the picture's pixels
    cls(R, G, Bl) {
      const d = (r, g, b) => Math.hypot(R - r, G - g, Bl - b);
      if (Math.min(R, G, Bl) > 165 && Math.max(R, G, Bl) - Math.min(R, G, Bl) < 55) return "cloud";
      if (Bl > R + 40 && Bl >= G) return "sea";
      if (d(217, 194, 126) < 45) return "sand";
      if (d(103, 163, 78) < 50 || d(168, 160, 107) < 40) return "land";
      return "other";
    },
    // points round the hoop (as the camera sees it, the hoop facing it): ring-radius multiples k at n angles
    ringPts(k, n) { const ring = B.spotRing; ring.updateMatrixWorld(); const out = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; out.push(new V(Math.cos(a) * k, Math.sin(a) * k, 0).applyMatrix4(ring.matrixWorld)); } return out; },
    // what a ray from the camera through world point w meets first: the ship or the satellite ("ship"), the Earth (its
    // texture's class there), or nothing ("space")
    behind(w) { return X.blocked(w) ? "ship" : X.behindTex(w); },
    blocked(w) {
      C.updateMatrixWorld(); const o = C.position.clone(), dir = w.clone().sub(o).normalize();
      const rc = new THREE.Raycaster(o, dir); rc.camera = C;
      const hits = rc.intersectObjects([window.__lp.vehicleModel, B.sat].filter(Boolean), true).filter(h => { for (let p = h.object; p; p = p.parent) if (!p.visible) return false; return true; });
      return hits.length > 0 && hits[0].distance < o.distanceTo(w) * 50;
    },
    // the Earth's texture where the ray through w meets it (his ship not asked)
    behindTex(w) {
      const E = sh.built.earthSphere, img = X._img || (X._img = (() => { const im = E.material.map.image, cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height; const g = cv.getContext("2d"); g.drawImage(im, 0, 0); return { W: im.width, H: im.height, D: g.getImageData(0, 0, im.width, im.height).data }; })());
      C.updateMatrixWorld(); E.updateMatrixWorld(true);
      const o = C.position.clone(), dir = w.clone().sub(o).normalize();
      const c = new V(); E.getWorldPosition(c); const r = TUNE.shuttle.earth.r * new V().setFromMatrixScale(E.matrixWorld).x;
      const oc = o.clone().sub(c), b = oc.dot(dir), q = oc.lengthSq() - r * r, disc = b * b - q;
      const tE = disc < 0 ? Infinity : -b - Math.sqrt(disc);
      if (!Number.isFinite(tE) || tE < 0) return "space";
      const lp = E.worldToLocal(o.clone().addScaledVector(dir, tE)), R0 = lp.length();
      const th = Math.acos(Math.max(-1, Math.min(1, lp.y / R0))); let ph = Math.atan2(lp.z, -lp.x); if (ph < 0) ph += Math.PI * 2;
      const px = Math.floor(ph / (Math.PI * 2) * img.W) % img.W, py = Math.min(img.H - 1, Math.floor(th / Math.PI * img.H)), k = (py * img.W + px) * 4;
      return X.cls(img.D[k], img.D[k + 1], img.D[k + 2]);
    },
    // the texture's word on the hoop: its centre and the shares round it (outside the dark edge)
    // (inside the hoop and round it: the rays his ship or the satellite do not stop; `centre` is the commonest)
    earthTex() { const out = { shares: {} }; const pts = [B.spotRing.position.clone(), ...X.ringPts(0.6, 12), ...X.ringPts(1.45, 24)].filter(p => !X.blocked(p)); for (const p of pts) { const k = X.behindTex(p); out.shares[k] = (out.shares[k] || 0) + 1 / pts.length; } out.centre = Object.keys(out.shares).sort((a, b) => out.shares[b] - out.shares[a])[0]; out.n = pts.length; return out; },
    // turn the Earth (the picture only) until `want` lies behind the hoop: the centre, and as much round it as can be
    earthAim(want) {
      const E = sh.built.earthSphere, pts = [B.spotRing.position.clone(), ...X.ringPts(1.45, 24), ...X.ringPts(1.7, 24), ...X.ringPts(0.6, 12)];
      const ry0 = E.rotation.y, rx0 = E.rotation.x; let best = { score: -1, ry: ry0, rx: rx0 };
      const free = pts.map(p => !X.blocked(p)), fp = pts.filter((p, j) => free[j]);
      for (let a = 0; a < 46 && best.score < 0.95; a++) {
        const rx = (a % 2 ? 1 : -1) * Math.ceil(a / 2) * 0.04;
        for (let i = 0; i < 720; i++) {
          E.rotation.x = rx; E.rotation.y = i / 720 * Math.PI * 2;
          let hit = 0; for (const p of fp) if (X.behindTex(p) === want) hit++;
          const score = fp.length ? hit / fp.length : 0; if (score > best.score) best = { score, ry: E.rotation.y, rx };
          if (score >= 0.95) break;
        }
      }
      E.rotation.x = best.rx; E.rotation.y = best.ry; E.updateMatrixWorld(true);
      return { want, score: +best.score.toFixed(2), free: free.filter(Boolean).length, of: pts.length };
    },
    armPx() { const p = L.vehicleModel.userData.arm.userData.parts.upper, a = new V().setFromMatrixPosition(p.matrixWorld), r = new V().setFromMatrixColumn(C.matrixWorld, 0), t = TUNE.shuttle.mission.arm.thick * shScale(); const [x0, y0] = P(a), [x1, y1] = P(a.clone().addScaledVector(r, t)); return Math.hypot(x1 - x0, y1 - y0); },
    bands() { const P2 = L.vehicleModel.userData.arm.userData.parts; return !!(P2.bandU && P2.bandL && P2.bandU.visible && P2.bandL.visible); },
  };
  return X;
}
const FLIGHTS2 = [
  // (v236) the house pressed mid-mission: with the satellite in the hand (it floats free as the doors shut), and on through the turn
  { name: "skiplift", mission: true, orbit: {}, homeAt: "sh.m && sh.m.step === 'lift' && sh.m.held && sh.m.t >= TUNE.shuttle.mission.sat.liftT * 0.7",
    scenes: [["skip-lift", "sh.phase === 'turn' && sh.t >= 0.5"], ["skip-turn", "sh.phase === 'turn' && sh.t >= TUNE.shuttle.home.turnAfter + TUNE.shuttle.home.turnT * 0.5"]] },
  // (v236 round 2) the house from the lift seen from the side (render-only camera): the satellite whisked clear as the
  // doors shut; and the aim with the ship turned hard in the lift (his drag at the look's limits)
  { name: "skipside", mission: true, orbit: {}, homeAt: "sh.m && sh.m.step === 'lift' && sh.m.held && sh.m.t >= TUNE.shuttle.mission.sat.liftT * 0.7",
    scenes: [["skip-side", "sh.phase === 'turn' && sh.doors <= 0.5", "side"]] },
  { name: "turned", mission: true, orbit: {}, noHome: true, hand: "lookmax", scenes: [["aim-turned", "sh.m && sh.m.step === 'aim' && sh.m.t >= 0.3"]] },
  // the bang and the come-back: dive after three rings
  { name: "bang", orbit: {}, hand: "dive3", scenes: [["bang", "window.__lp.state.exploding && window.__lp.state.explodeTimer <= 1.5"], ["comeback", "!window.__lp.state.exploding && sh.w && sh.w.bangs >= 1 && sh.t >= 0.8"]] },
  // (round 4) the arrow to the next ring, the ring WHOLLY off his screen: turned 100 deg off the path high in the glide
  // (pale sky behind it), and turned right round on New York's final (the ground and the city behind it)
  { name: "arrow", orbit: {}, hand: "turn,100,glide", scenes: [["arrow-sky", "el.homeArrow.classList.contains('on') && window.__held >= 90"]] },
  { name: "arrowny", orbit: { x: 0, z: -2000, h: Math.PI }, hand: "turn,180,final", scenes: [["arrow-ground", "el.homeArrow.classList.contains('on') && window.__held >= 90"]] },
  { name: "ny", orbit: { x: 0, z: -2000, h: Math.PI }, scenes: [["ny", "sh.phase === 'final' && sh.w.sNear <= 650"], ["ny-td-side", "sh.phase === 'rollout'", "tdside"], ["ny-touchdown", "sh.phase === 'rollout' && sh.w.rollT >= 0.1"],
    ["ny-chute", "sh.phase === 'rollout' && sh.chuteT >= 1.6"], ["ny-stopped", "sh.phase === 'stopped' && sh.w.stopT >= 1.2"]] },
  { name: "london", orbit: { x: 0, z: 5300, h: Math.PI }, scenes: [["london", "sh.phase === 'final' && sh.w.sNear <= 650"], ["london-td-side", "sh.phase === 'rollout'", "tdside"], ["london-touchdown", "sh.phase === 'rollout' && sh.w.rollT >= 0.1"],
    ["london-chute", "sh.phase === 'rollout' && sh.chuteT >= 1.6"], ["london-stopped", "sh.phase === 'stopped' && sh.w.stopT >= 1.2"]] },
];

async function render(root) {
  const out = process.env.OUT || path.resolve(__dirname, "..", "evidence", "shuttle", "b4");
  let only = process.env.ONLY ? process.env.ONLY.split(",") : null;
  // (v240) v237's dock is gone, rebuilt as a twelve-step act: its renders are scripts/shuttle_dock_renders.js
  if (process.env.MISSION === "dock" || process.env.MISSION === "all") { console.error("MISSION=dock is retired with v237's dock (v240): run node scripts/shuttle_dock_renders.js"); process.exit(2); }
  const MISSION = !!process.env.MISSION, RED = !!process.env.RED;
  const DOCK = process.env.MISSION === "dock" || process.env.MISSION === "all", SAT = !DOCK || process.env.MISSION === "all";
  // MISSION: the frames from the doors to the payoff, and the mission's flights (the flight still flown from the pad)
  const MSET = ["cut", "baysat", "grapple", "liftmid", "liftout", "aim", "appear-0", "appear-1", "appear-2", "pulsepeak", "pulsedim", "middrag", "miss", "miss-1s", "aim-left", "aim-right", "aim-near", "inside",
    ...["cloud", "sea", "sand", "land"].flatMap(k => ["earth-" + k + "-green", "earth-" + k + "-yellow"]), "letgo", "unfoldhalf", "payoff-0", "payoff", "payoff-1", "lit", "done", "done-after", "skip-lift", "skip-turn", "skip-side", "aim-turned"];
  if (MISSION && !only) only = MSET.concat(DOCK_SCENES.map(d => d[0]), DOCK_FLIGHTS.flatMap(([, sc]) => sc.map(d => d[0]).filter(n => n[0] !== "_")));
  const lastScene = MISSION || (only && only.every(n => MSET.includes(n))) ? "done-after" : null;
  fs.mkdirSync(out, { recursive: true });
  const port = +(process.env.PORT || 8197), srv = serve(root, port), browser = await launch();
  const factFails = [], expectedFails = [];
  for (const [orient, size] of [["land", { width: 1280, height: 800 }], ["port", { width: 820, height: 1180 }]]) {
    const errors = [];
    const page = await openGame(browser, port, { ...size, errors });
    await page.evaluate(() => { window.__lp.api.skipScreens(); for (let i = 0; i < 3; i++) window.__paint(); });
    await page.evaluate((src) => { window.__factKit = new Function("return (" + src + ")")(); }, factKit.toString());
    await page.evaluate((src) => { window.__dockKit = new Function("return (" + src + ")")(); }, dockKit.toString());
    if (RED) await page.evaluate(() => {
      // round 1, as it was: the cap about the shoulder, centred off to starboard, four spots (the tail one too), the old
      // sparks, the hoop depth-tested, and the house pulsing through the aim
      const M = TUNE.shuttle.mission, A = M.aim, P = M.payoff;
      A.pivot = M.arm.shoulder.slice(); shmPivot.fromArray(A.pivot); A.center = [10, -32]; A.lat = 30; A.fore = 22; A.vMin = -1; A.corners = [[-1, 0], [1, 0], [0, 1], [0, -1]];
      P.sparks = 28; P.sparkSize = 5; P.sparkV = 14; P.sparkLife = 1.4;
      shmAimPts = null;
      if (shm.built) { shm.built = null; }
      const st = document.createElement("style"); st.textContent = '#skipBtn[data-target="house"][data-calm] { animation: homePulse 1.4s ease-in-out infinite !important; }'; document.head.appendChild(st);
      window.__redDepth = true;
    });
    // (round 3, B-7) the arm and spark FACTs seen red once: the arm hidden, the sparks shrunk
    if (process.env.ARMRED || process.env.SPARKRED) await page.evaluate(([a, sp]) => { if (sp) TUNE.shuttle.mission.payoff.sparkSize = 0.1; if (sp && shm.built && shm.built.satellite) shm.built.satellite.sparks.material.size = 0.1; window.__armRed = !!a; }, [!!process.env.ARMRED, !!process.env.SPARKRED]);
    await page.screenshot({ timeout: 180000 });
    const fail = (label) => { if (EXPECTED[label]) { expectedFails.push(label); console.log(`EXPECTED ${label}: ${EXPECTED[label]}`); } else factFails.push(label); };
    const fact = async (name, label) => {
      if (DOCK_FACTS[name]) {
        const ok = await page.evaluate((fact) => { try { return !!new Function("sh", "D", "Y", "TUNE", "state", "return " + fact)(sh, shm.built.dock, window.__dockKit(), TUNE, window.__lp.state); } catch (e) { return false; } }, DOCK_FACTS[name]);
        const why = ok ? "" : "  " + await page.evaluate(() => { try { const Y = window.__dockKit(), D = shm.built.dock, m = sh.m; return JSON.stringify({ step: m.step, k: m.k, t: +m.t.toFixed(2), lat: +m.lat.toFixed(2), fore: +m.fore.toFixed(2), oy: +m.oy.toFixed(2), inside: m.inside, lit: m.lit, ring: Y.whole(Y.ringPts()), hoop: D.hoopRing.visible && Y.whole(Y.hoopPts()), port: Y.whole(Y.portPts()), calm: Y.calm(), side: Y.side(), st: D.station.visible, real: station.visible, seen: Y.seen(), gap: +Y.gap().toFixed(1), rim: +Y.rimPx().toFixed(1), lamp: Y.lamp(), litN: Y.litN(), whole: Y.stationWhole() }); } catch (e) { return String(e); } });
        console.log((ok ? "FACT PASS " : "FACT FAIL ") + `${label}: ` + DOCK_FACTS[name] + why);
        if (!ok) fail(label);
        return;
      }
      if (!FACTS[name]) return;
      const ok = await page.evaluate((fact) => {
        const L = window.__lp, B = shm.built.satellite, C = L.camera;
        const onPic = (p) => { C.updateMatrixWorld(); const q = p.clone().project(C); return q.z < 1 && Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95; };
        // well inside the picture: the satellite's middle within r of the centre (both axes, -1..1), not half cut off
        const inner = (p, r) => { C.updateMatrixWorld(); const q = p.clone().project(C); return q.z < 1 && Math.abs(q.x) < r && Math.abs(q.y) < r; };
        const armDrawn = () => { for (let o = L.vehicleModel.userData.arm; o; o = o.parent) if (!o.visible) return false; return true; };
        try { return !!new Function("sh", "B", "onPic", "armDrawn", "TUNE", "inner", "X", "return " + fact)(sh, B, onPic, armDrawn, TUNE, inner, window.__factKit()); } catch (e) { return false; }
      }, FACTS[name]);
      const why = ok ? "" : "  " + await page.evaluate(() => { try { const X = window.__factKit(), p = X.pic(); return JSON.stringify({ sat: +p.sat.toFixed(3), ring: +p.ring.toFixed(2), gap: Math.round(p.gap), inRect: p.inRect, calm: X.calm(), noBody: X.noBody(), step: sh.m && sh.m.step, inside: sh.m && sh.m.inside, held: sh.m && sh.m.held }); } catch (e) { return String(e); } });
      console.log((ok ? "FACT PASS " : "FACT FAIL ") + `${label}: ` + FACTS[name] + why);
      if (!ok) fail(label);
    };
    const shoot = async (name, view) => {
      const em = EARTH.exec(name);
      if (em) {
        // (round 3) a view whose hoops have too little Earth round them gets no earth frames: the log says what is behind them
        const pick = await page.evaluate(() => window.__earthPick);
        if (pick.earth < EARTH_SEEN) {
          const bd = await page.evaluate(() => { const X = window.__factKit(), out = {}; for (const p of X.ringPts(1.45, 24)) { const k = X.behind(p); out[k] = (out[k] || 0) + 1; } return out; });
          const ok = (bd.ship || 0) + (bd.space || 0) >= 24 * (1 - EARTH_SEEN);
          console.log(`${ok ? "FACT PASS" : "FACT FAIL"} ${orient}-${view}-${name} NOT SHOT: in this view the most Earth round any hoop is ${Math.round(pick.earth * 100)}% (spot ${pick.k}); behind the hoop: ${JSON.stringify(bd)} of 24 rays (ship = his own orbiter or the satellite)`);
          if (!ok) factFails.push(`${orient}-${view}-${name} backdrop`);
          return;
        }
        const aimed = await page.evaluate((w) => window.__factKit().earthAim(w), em[1]);
        console.log(`EARTH ${orient}-${view}-${name}: turned for the picture -- ${JSON.stringify(aimed)}`);
      }
      // (the T-0 flash is a 110 ms real-time class: the sim runs faster than the clock, so it is taken off here)
      await page.evaluate(() => { for (let i = 0; i < 2; i++) window.__paint(); el.flash.style.transition = "none"; el.flash.classList.remove("on"); });
      // (middrag) the finger, RENDER-ONLY: a ring where it landed and a dot where it is now
      if (name === "middrag") await page.evaluate(() => {
        const d = window.__drag || [0, 0], span = Math.min(innerWidth, innerHeight), cx = innerWidth / 2, cy = innerHeight / 2;
        const mk = (x, y, css) => { const e = document.createElement("div"); e.className = "__fingerDot"; e.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;z-index:99999;pointer-events:none;${css}`; document.body.appendChild(e); };
        mk(cx, cy, "border:3px dashed rgba(255,255,255,0.8)");
        mk(cx + d[0] * span * TUNE.dragRangeX, cy - d[1] * span * TUNE.dragRangeY, "background:rgba(255,80,200,0.85);border:3px solid #fff");
      });
      await page.waitForTimeout(60);
      const f = path.join(out, `${orient}-${view}-${name}.png`);
      const png = await page.screenshot({ path: f, timeout: 180000 });
      await page.evaluate(() => document.querySelectorAll(".__fingerDot").forEach(e => e.remove()));
      console.log("wrote", f);
      await fact(name, `${orient}-${view}-${name}`);
      if (name === "aim") {
        // (A-6) the Mars reader can see: the same camera turned to look at Mars says a body is in the picture
        const sees = await page.evaluate(() => { const C = window.__lp.camera, q = C.quaternion.clone(), b = BODIES.find(x => x.name === "mars");
          const vis = b.mesh.visible; b.mesh.visible = true;
          C.lookAt(b.x, b.y, b.z); C.updateMatrixWorld(); const r = window.__factKit().noBody(); C.quaternion.copy(q); C.updateMatrixWorld(); b.mesh.visible = vis; return r === false; });
        console.log((sees ? "FACT PASS " : "FACT FAIL ") + `${orient}-${view}-mars-seen: the body reader, the camera turned to Mars, sees it`);
        if (!sees) factFails.push(`${orient}-${view}-mars-seen`);
      }
      if (RIM.test(name)) {
        // the rim read off the picture: 120 points round its middle line, each pixel the rim's own hue (green: green over
        // red and blue; yellow: red and green over blue), the share of the rim that is on the screen and drawn as itself
        const r = await page.evaluate(async (b64) => {
          const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
          const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0);
          const D = g.getImageData(0, 0, cv.width, cv.height).data, sx = cv.width / innerWidth, sy = cv.height / innerHeight;
          const B = shm.built.satellite, C = window.__lp.camera, green = !!sh.m.inside, ring = B.spotRing; C.updateMatrixWorld(); ring.updateMatrixWorld();
          let n = 0, hit = 0;
          for (let i = 0; i < 120; i++) {
            const a = i / 120 * Math.PI * 2, q = new THREE.Vector3(Math.cos(a), Math.sin(a), 0).applyMatrix4(ring.matrixWorld).project(C);
            const x = Math.round((q.x + 1) / 2 * innerWidth * sx), y = Math.round((1 - q.y) / 2 * innerHeight * sy); n++;
            if (q.z >= 1 || x < 0 || y < 0 || x >= cv.width || y >= cv.height) continue;
            const k = (y * cv.width + x) * 4, R = D[k], G = D[k + 1], Bl = D[k + 2];
            if (green ? G > R + 30 && G > Bl + 30 : R > Bl + 60 && G > Bl + 40 && R > 150) hit++;
          }
          return { green, arc: +(hit / n).toFixed(2) };
        }, png.toString("base64"));
        const ok = r.arc >= RIM_MIN, isFact = r.green || RIM_YELLOW.test(name);
        console.log(`RIM ${isFact ? (ok ? "FACT PASS" : "FACT FAIL") : "(yellow)"} ${orient}-${view}-${name}: the rim drawn as itself on ${Math.round(r.arc * 100)}% of its arc (at least ${RIM_MIN * 100}% when green, at the dimmest pulse and over the Earth)`);
        if (isFact && !ok) factFails.push(`${orient}-${view}-${name} rim`);
      }
      if (em) {
        // the surface behind the hoop and the rim against it, read off the PICTURE: 48 rays outside the dark edge (1.45 and
        // 1.7 x the rim), each pixel's class (those meeting his ship skipped); and at 48 angles the rim, its dark edge and
        // the backdrop: the rim stands out where its colour is far from the backdrop's, or the dark edge is darker than both
        const readPic = (b64) => page.evaluate(async ([b64, want]) => {
          const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
          const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0);
          const D = g.getImageData(0, 0, cv.width, cv.height).data, sx = cv.width / innerWidth, sy = cv.height / innerHeight, C = window.__lp.camera, X = window.__factKit();
          const px = (w) => { const q = w.clone().project(C), x = Math.round((q.x + 1) / 2 * innerWidth * sx), y = Math.round((1 - q.y) / 2 * innerHeight * sy); if (q.z >= 1 || x < 0 || y < 0 || x >= cv.width || y >= cv.height) return null; const k = (y * cv.width + x) * 4; return [D[k], D[k + 1], D[k + 2]]; };
          const lum = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
          const shares = {}; let n = 0;
          for (const w of [...X.ringPts(0.6, 12), ...X.ringPts(1.45, 24), ...X.ringPts(1.7, 24)]) { if (X.behind(w) === "ship") continue; const c = px(w); if (!c) continue; n++; const k = X.cls(...c); shares[k] = (shares[k] || 0) + 1; }
          for (const k in shares) shares[k] = +(shares[k] / n).toFixed(2);
          // (the dark edge read in the middle of the part of it the rim leaves showing: the green rim is thicker)
          const SP = TUNE.shuttle.mission.spot, half = (sh.m.inside ? SP.tubeIn : SP.tube) / 2, eo = SP.tubeIn / 2 + SP.edge;
          const rim = X.ringPts(1.0, 48), edge = X.ringPts(1 + (half + eo) / 2, 48), back = X.ringPts(1.45, 48); let m = 0, pass = 0; const eg = [];
          for (let i = 0; i < 48; i++) {
            if (X.behind(back[i]) === "ship") continue; const a = px(rim[i]), e = px(edge[i]), b = px(back[i]); if (!a || !e || !b) continue; m++;
            const ok = dist(a, b) >= 90 || (lum(b) - lum(e) >= 35 && lum(a) - lum(e) >= 60); if (ok) pass++;
            if (eg.length < 3) eg.push({ rim: a, edge: e, back: b });
          }
          return { want, n, shares, contrast: m ? +(pass / m).toFixed(2) : 0, of: m, eg };
        }, [b64, em[1]]);
        const r = await readPic(png.toString("base64"));
        const top = Object.keys(r.shares).sort((a, b) => r.shares[b] - r.shares[a])[0];
        const ok = r.n >= 12 && top === em[1] && (r.shares[em[1]] || 0) >= EARTH_SHARE && r.contrast >= CONTRAST_MIN;
        console.log(`EARTH ${ok ? "FACT PASS" : "FACT FAIL"} ${orient}-${view}-${name}: behind the hoop on the picture ${JSON.stringify(r.shares)} of ${r.n} rays (${em[1]} the commonest and at least ${Math.round(EARTH_SHARE * 100)}%, inside the hoop and round it); the rim stands out on ${Math.round(r.contrast * 100)}% of ${r.of} angles (at least ${CONTRAST_MIN * 100}%) e.g. ${JSON.stringify(r.eg)}`);
        if (!ok) fail(`${orient}-${view}-${name} earth`);
        if (name === "earth-sand-yellow") {
          // the reader can see, and what carries the yellow rim over sand: the same picture with the dark edge hidden
          await page.evaluate(() => { shm.built.satellite.spotEdge.material.visible = false; window.__lp.noRender = false; window.__lp.renderer.render(window.__lp.scene, window.__lp.camera); window.__lp.noRender = true; });
          const png2 = await page.screenshot({ timeout: 180000 });
          await page.evaluate(() => { shm.built.satellite.spotEdge.material.visible = true; });
          const r2 = await readPic(png2.toString("base64"));
          console.log(`EARTH ${orient}-${view}-${name} WITHOUT THE DARK EDGE (render-only): the rim stands out on ${Math.round(r2.contrast * 100)}% of ${r2.of} angles e.g. ${JSON.stringify(r2.eg)}`);
        }
      }
    };
    // a RENDER-ONLY camera (never the game's): painted once, then the camera put where the picture wants it and drawn
    const shootCam = async (name, view, cam) => {
      await page.evaluate((cam) => {
        for (let i = 0; i < 2; i++) window.__paint();
        const L = window.__lp, C = L.camera, V = THREE.Vector3;
        if (cam === "tdside") {
          // the instant of touchdown: low at the side, level with the wheels, the runway under them
          const h = sh.w.heading, f = new V(-Math.sin(h), 0, -Math.cos(h)), r = new V(Math.cos(h), 0, -Math.sin(h));
          const g = Math.max(terrainEff(sh.P.x, sh.P.z), TUNE.waterLevel);
          C.position.copy(sh.P).addScaledVector(r, 46).addScaledVector(f, 6); C.position.y = g + 2.2;
          C.up.set(0, 1, 0); C.lookAt(sh.P.x - f.x * 4, g + 3, sh.P.z - f.z * 4);
        } else if (cam === "wheels") {
          // low at the side and a little ahead, looking up at the belly: the wheels on their way down
          const h = sh.w.heading, f = new V(-Math.sin(h), 0, -Math.cos(h)), r = new V(Math.cos(h), 0, -Math.sin(h));
          C.position.copy(sh.P).addScaledVector(r, 34).addScaledVector(f, 18).add(new V(0, -9, 0));
          C.up.set(0, 1, 0); C.lookAt(sh.P.x, sh.P.y - 3, sh.P.z);
        } else if (cam === "side") {
          // off the ship's starboard side at bay height, level with it, far enough for the ship and the satellite both
          const r = new V(1, 0, 0).applyQuaternion(sh.Q), u = new V(0, 1, 0).applyQuaternion(sh.Q), s = shScale();
          C.position.copy(sh.P).addScaledVector(r, 120 * s).addScaledVector(u, 14 * s);
          C.up.copy(u); C.lookAt(sh.P.clone().addScaledVector(u, 14 * s));
        } else if (cam === "sign") {
          const LS = TUNE.launchSite;
          const ex = highway.exits.slice().sort((a, b) => Math.hypot(a.bx - LS.x, a.bz - LS.z) - Math.hypot(b.bx - LS.x, b.bz - LS.z))[0];
          const at = hwySampleAt(ex.s * highway.length), fx = -at.fx, fz = -at.fz;   // the board faces the traffic coming toward it
          const y = ex.y + HW.boardH;
          C.position.set(ex.bx - at.fx * 38, y + 2, ex.bz - at.fz * 38);
          C.up.set(0, 1, 0); C.lookAt(ex.bx, y, ex.bz);
          window.__signAt = { s: ex.s, icon: ex.icon, to: ex.to, bx: Math.round(ex.bx), bz: Math.round(ex.bz), fromPad: Math.round(Math.hypot(ex.bx - LS.x, ex.bz - LS.z)), face: [fx, fz] };
        }
        C.updateMatrixWorld();
        L.renderer.render(L.scene, C);
      }, cam);
      const f = path.join(out, `${orient}-${view}-${name}.png`);
      await page.screenshot({ path: f, timeout: 180000 });
      console.log("wrote", f, cam === "sign" ? JSON.stringify(await page.evaluate(() => window.__signAt)) : "");
      await fact(name, `${orient}-${view}-${name}`);
    };
    const runTo = (until, hand) => page.evaluate(([until, hand]) => {
      const L = window.__lp, test = new Function("sh", "TUNE", "el", "return " + until);
      if (window.__armRed && L.vehicleModel && L.vehicleModel.userData.arm && !L.vehicleModel.userData.arm.__red) { const a = L.vehicleModel.userData.arm; a.__red = true; Object.defineProperty(a, "visible", { get: () => false, set() {}, configurable: true }); }
      if (window.__redDepth && shm.built && shm.built.satellite) { const B = shm.built.satellite; B.spotRing.material.depthTest = true; B.spotEdge.material.depthTest = true; }
      for (let i = 0; i < 60 * 240; i++) {
        if (test(sh, TUNE, el)) return true;
        if (sh.phase === "pad" || sh.phase === "count") L.state.throttleHeld = until.indexOf("'count'") >= 0 || until.indexOf("'pad'") < 0;
        else L.state.throttleHeld = false;
        if (hand === "dive3" && sh.w && (sh.phase === "glide" || sh.phase === "final") && sh.w.eaten >= 3 && !(sh.w.bangs >= 1) && !L.state.exploding) L.api.setStick(0, -1);
        else if (window.__drag) L.api.setStick(window.__drag[0], window.__drag[1]);
        else if (hand === "lookmax") { if (sh.m && sh.m.step === "lift") L.api.setStick(1, 1); else L.api.clearStick(); }
        else if (hand && hand.startsWith("turn,") && sh.w && !L.state.exploding) {
          // held turned `off` deg from where he was going once in `ph` (frame by frame), the camera following
          const [, off, ph] = hand.split(","), go = ph === "final" ? sh.phase === "final" && sh.w.sNear <= 1800 : sh.phase === "glide" && sh.t > 3;
          if (window.__h0 === undefined && go) { window.__h0 = sh.w.heading; window.__held = 0; }
          if (window.__h0 !== undefined) { sh.w.heading = window.__h0 + (+off) * Math.PI / 180; window.__held++; }
          L.api.clearStick();
        }
        else L.api.clearStick();
        L.update(1 / 60);
      }
      return false;
    }, [until, hand || null]);
    for (const view of ["chase", "seat"]) {
      await page.evaluate((view) => {
        const L = window.__lp;
        L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens();
        L.api.setView(view === "chase");
        shmChoose("satellite");   // (v237) pinned: the satellite's flight; (v238) chosen through the card's own step
        window.__n = 0;
        confetti.length = 0;   // (the last flight's celebration: the render run's leftover, never the game's -- confetti lives 3.4 s, the pad comes 6 s after the stop)
      }, view);
      // the GLBs: wait for both to land (they are fetched the first time he picks it)
      await page.waitForFunction(() => modelState.shuttleOrbiter === "ready" && modelState.shuttleStack === "ready", null, { timeout: 60000 }).catch(() => console.log("models not ready"));
      await page.evaluate(() => { for (let i = 0; i < 5; i++) window.__lp.update(1 / 60); });
      if (view === "chase" && (!only || only.includes("sign"))) await shootCam("sign", "close", "sign");
      for (const [name, until, then, cam] of (SAT ? SCENES : [])) {
        const ok = await runTo(until);
        if (!ok) { console.log("never reached", name, view); break; }
        if (!only || only.includes(name)) { if (cam) { if (view === "chase") await shootCam(name, "render", cam); } else await shoot(name, view); }
        if (lastScene && name === lastScene) break;
        if (then === "home") await page.evaluate(() => shHome());
        else if (then && then.startsWith("stage:")) await page.evaluate((k) => {
          const A = TUNE.shuttle.mission.aim, m = sh.m, L = window.__lp;
          // (round 3) a second on, as it is: nothing touched
          if (k === "wait1") { window.__f = 60; return; }
          window.__f = 3; m.idleT = 0; m.settleT = 0; m.holdT = 0; window.__drag = null;
          // (round 2) each hoop as it appears: the satellite at rest in the middle, the camera as the aim begins
          if (k.startsWith("appear:")) { m.spot = +k.slice(7); m.lat = A.center[0]; m.fore = A.center[1]; m.inside = false; m.cSnap = true; return; }
          if (k === "pulse" || k === "dim") { m.spot = 1; m.lat = A.center[0]; m.fore = A.center[1]; m.inside = false; window.__f = 1; return; }
          // mid-drag: toward spot 1 on the screen, held 0.35 s
          if (k === "drag") { m.spot = 1; m.lat = A.center[0]; m.fore = A.center[1]; m.inside = false; L.update(1 / 60);
            const H = (p) => { const q = p.clone().project(L.camera); return [q.x, q.y]; }, lf = shmSpotLF(1);
            const a = H(shm.built.satellite.sat.position), b = H(shmWorld(shmHeldAt(shmCapPoint(lf[0], lf[1], new THREE.Vector3()), new THREE.Vector3()), new THREE.Vector3()));
            const dx = (b[0] - a[0]) * innerWidth, dy = (b[1] - a[1]) * innerHeight, n = Math.hypot(dx, dy) || 1;
            window.__drag = [dx / n, dy / n]; window.__f = 21; return; }
          // a miss: he pushed it, and lifted with it pushed 15 deg the other way from spot 0 (clear of the hoop) (the finger up), a few frames on
          if (k === "miss") { L.api.clearStick(); m.commanded = true; m.spot = 0; m.lat = A.center[0] + 15; m.fore = A.center[1]; m.inside = false; window.__f = 6; return; }
          // the hoop over the Earth's surfaces: the hoop with the most Earth round it in this view (the Earth is turned at
          // the shot, for the picture only), green inside, yellow outside
          if (k.startsWith("earth:")) { const [, e, io] = k.split(":");
            if (io === "in") { const X = window.__factKit(); let best = { k: 1, earth: -1 };
              for (let s = 0; s < TUNE.shuttle.mission.aim.corners.length; s++) { m.spot = s; L.update(1 / 60); const pts = X.ringPts(1.45, 24), n = pts.filter(p => { const b = X.behind(p); return b !== "ship" && b !== "space"; }).length / pts.length; if (n > best.earth) best = { k: s, earth: +n.toFixed(2) }; }
              window.__earthPick = best; m.idleT = 0; }
            m.spot = window.__earthPick.k; const lf = shmSpotLF(m.spot); if (io === "in") { m.lat = lf[0]; m.fore = lf[1]; } else { m.lat = A.center[0]; m.fore = A.center[1]; m.inside = false; } return; }
          if (k === "in") { const lf = shmSpotLF(m.spot); m.lat = lf[0]; m.fore = lf[1]; return; }
          m.spot = +k; const lf = shmSpotLF(m.spot);
          m.lat = A.center[0] + (lf[0] - A.center[0]) * 0.5; m.fore = A.center[1] + (lf[1] - A.center[1]) * 0.5;
        }, then.slice(6));
      }
      // (v237) the dock's flight, from the pad, pinned
      if (DOCK) {
        for (const [fname, fscenes] of [["main", DOCK_SCENES], ...DOCK_FLIGHTS]) {
        if (only && !fscenes.some(([n]) => only.includes(n))) continue;
        await page.evaluate((view) => { const L = window.__lp; L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); L.api.clearStick(); L.api.setView(view === "chase"); confetti.length = 0; shmChoose("dock"); window.__drag = null; }, view);
        for (const [name, until, then] of fscenes) {
          const ok = await runTo(until);
          if (!ok) { console.log("never reached", fname, name, view); factFails.push(`${orient}-${view}-${name} never reached`); break; }
          if (name[0] !== "_" && (!only || only.includes(name))) await shoot(name, view);
          if (then === "home") await page.evaluate(() => shHome());
          else if (then && then.startsWith("dstage:")) await page.evaluate((k) => {
            const m = sh.m, K = TUNE.shuttle.mission.dock, L = window.__lp;
            window.__f = 3; m.idleT = 0; m.settleT = 0; m.holdT = 0; m.inside = false; window.__drag = null; L.api.clearStick();
            if (k.startsWith("start:")) { m.k = +k.slice(6); m.lat = 0; m.fore = 0; m.cSnap = true; return; }
            const T = shmDockT(m.k);
            // mid-drag: half way to the hoop, his finger held toward it on the screen
            if (k === "half") { m.lat = T[0] * 0.5; m.fore = T[1] * 0.5; L.update(1 / 60); const Y = window.__dockKit(), a = Y.ring().project(L.camera), b = Y.hoop().project(L.camera), dx = (b.x - a.x) * innerWidth, dy = (b.y - a.y) * innerHeight, n = Math.hypot(dx, dy) || 1; window.__drag = [dx / n * 0.3, dy / n * 0.3]; window.__f = 4; return; }
            // the slide's far corner, away from the hoop: as far as his drag can take it
            // (the corner farthest from the hoop: the other side, or, the hoop behind, the right-hand vertex)
            if (k === "corner") { m.lat = T[0] > 0.1 ? -K.slide.lat : K.slide.lat; m.fore = 0; return; }
            if (k === "in") { m.lat = T[0]; m.fore = T[1]; return; }
            // (r2) a corner from a start, the camera snapped to that start's
            if (k.startsWith("c:")) { const [, kk, nm] = k.split(":"); m.k = +kk; const c = { left: [-K.slide.lat, 0], right: [K.slide.lat, 0], back: [0, -K.slide.fore] }[nm]; m.lat = c[0]; m.fore = c[1]; m.cSnap = true; return; }
            if (k === "drag11") { window.__drag = [1, 1]; return; }
            if (k === "nodrag") { m.lat = 0; m.fore = 0; window.__f = 18; return; }
            // (the parent's 25 s first wait staged past: the coast in starts at once)
            if (k === "handsoff") { m.lat = 0; m.fore = 0; m.idleT = K.slide.firstWait; m.commanded = false; return; }
            if (k === "away") { m.lat = 0; m.fore = 0; L.update(1 / 60); const Y = window.__dockKit(), a = Y.ring().project(L.camera), b = Y.hoop().project(L.camera), dx = (b.x - a.x) * innerWidth, dy = (b.y - a.y) * innerHeight, n = Math.hypot(dx, dy) || 1; window.__drag = [-dx / n, -dy / n]; window.__f = 15; return; }
            if (k === "lift") { window.__f = 6; return; }
            if (k.startsWith("wait")) { window.__f = +k.slice(4); return; }
          }, then.slice(7));
          else if (then === "dhome") await page.evaluate(() => { const L = window.__lp; window.__drag = null; L.api.clearStick(); window.__off0 = L.vehicleModel.position.distanceTo(sh.P); shHome(); window.__f = 1; });
        }
        await page.evaluate(() => { window.__drag = null; window.__lp.api.clearStick(); });
        }
        await page.evaluate(() => { window.__drag = null; window.__lp.api.clearStick(); });
      }
      for (const F of (SAT ? FLIGHTS2 : [])) {
        if (only && !F.scenes.some(([n]) => only.includes(n))) continue;
        if (MISSION && !F.mission) continue;
        await page.evaluate(([o, chase]) => {
          const L = window.__lp, S = L.state;
          L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens(); L.api.clearStick(); L.api.setView(chase);
          confetti.length = 0;
          for (let i = 0; i < 10; i++) L.update(1 / 60);
          shmChoose("satellite");   // (v237) pinned: the satellite's flight; (v238) chosen through the card's own step
          L.api.setThrottle(true);
          for (let i = 0; i < 12 * 140 && !(sh.phase === "orbit" && sh.doors >= 1); i++) { if (sh.phase !== "pad" && sh.phase !== "count") L.api.setThrottle(false); L.update(1 / 12); }
          L.api.setThrottle(false);
          if (o.z !== undefined) {
            S.x = o.x; S.z = o.z; sh.az = o.h; sh.look.yaw = sh.look.pitch = 0;
            shBasisQ(new THREE.Vector3(-Math.sin(o.h), 0, -Math.cos(o.h)), new THREE.Vector3(0, 1, 0), sh.qOrb); sh.qSep.copy(sh.qOrb);
          }
          for (let i = 0; i < 40; i++) L.update(1 / 60);
          window.__h0 = undefined; window.__held = 0;
          if (!o.homeAt && !o.noHome) shHome();
        }, [Object.assign({ homeAt: F.homeAt, noHome: F.noHome }, F.orbit), view === "chase"]);
        if (F.homeAt) { await runTo(F.homeAt); await page.evaluate(() => shHome()); }
        for (const [name, until, cam] of F.scenes) {
          const ok = await runTo(until, F.hand);
          if (!ok) { console.log("never reached", name, view); break; }
          if (!only || only.includes(name)) { if (cam) { if (view === "chase") await shootCam(name, "render", cam); } else await shoot(name, view); }
        }
        await page.evaluate(() => window.__lp.api.clearStick());
      }
    }
    // the picker, and the card
    if (!MISSION && (!only || only.includes("card"))) {
      await page.evaluate(() => {
        const L = window.__lp;
        L.api.setVehicle("shuttle"); spawnAtAirport(shmPadAirport());   /* (v238 r2) as his mission card spawns him */ L.api.skipScreens();
        for (let i = 0; i < 10; i++) L.update(1 / 60);
        el.screenVehicle.classList.remove("hiddenS");
        document.querySelector('.vehCard[data-v="shuttle"]').scrollIntoView({ block: "center" });
        window.__paint();
      });
      await page.screenshot({ path: path.join(out, `${orient}-picker.png`), timeout: 180000 });
      await page.locator('.vehCard[data-v="shuttle"]').screenshot({ path: path.join(out, `${orient}-card.png`) });
    }
    console.log("errors:", JSON.stringify(errors.slice(0, 5)));
    await page.close();
  }
  await browser.close(); srv.close();
  if (expectedFails.length) console.log("EXPECTED FAILS (counted apart, written in EXPECTED): " + expectedFails.join(", "));
  if (factFails.length) { console.log("FACT FAILS: " + factFails.join(", ")); process.exitCode = 1; }
  else console.log(`FACTS: no unexpected failure (${expectedFails.length} expected)`);
}
module.exports = render;
if (require.main === module) {
  const args = process.argv.slice(2), root = args[0] && fs.existsSync(path.join(args[0], "cockpit")) ? args[0] : path.join(__dirname, "..");
  render(path.resolve(root));
}
