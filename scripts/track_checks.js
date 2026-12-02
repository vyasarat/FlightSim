"use strict";
// ---------------------------------------------------------------------------
// THE GIANT TOY TRACK (v130), driven the way he drives it.
//
//   1. a finger held from the tower completes the run and lands in the net, and
//      the net throws him back up to the tower -- both forks the safe way;
//   2. both forks by a FULL steer held through the approach (the corkscrew and
//      the gap jump), and a steer that is not full goes the safe way;
//   3. a finger off on a loop: he rolls back, and with it down again goes on;
//   4. into a loop too slowly: he peels off, goes bang, and comes back just
//      before it -- and then makes it;
//   5. a toy car rear-ended: both bang, both come back;
//   6. the noisy finger (noisy_drive.js's hand, by touch events) for five
//      minutes on the track: never stuck, and the log is the verdict;
//   7. the frame at the triple loop (SwiftShader: calls and tris are the proxy);
//   8. no text, the props never solid, its exit crossing nothing.
// Renders -- from the seat on the drop, upside down in the loop, from the air --
// are scripts/track_renders.js, and are LOOKED at.
// ---------------------------------------------------------------------------
const { makeHand, mulberry } = require("./noisy_drive.js");

// (v234) his speed arriving at each section of the track on v233 -- before the huge jump was laid -- by name
// (segment|type#nth on it; a fork's branch is its fork's "in"; "ski:lip" leaving the ski-jump), lap by lap, from
// the deck with a held finger, at every speed step, hands-off (0), held right (R) and held left (L), as the
// steps run below measures it (V234_ARRIVALS=1 prints the table it measured; re-pinned from v233 as it stood,
// and reproduced there to the hundredth before the jump was laid)
// (v233) how long he sees both panels of each fork's sign whole, in one go, before passing under it, on v232
// (seconds; track_checks' sight check measures it the same way; V233_SIGHT=1 prints the table it measured).
// (v234) fork B's row (main1) re-pinned: measured on v233 as it stood with the track's world matrices brought up to
// date first -- the bookshelf in front of fork B's sign; before, it stood at the world's origin in this check. The
// other forks' rows measured that way are within 0.04 s of these (one cell) and are kept as they were. v234's fork B
// sign, with its new left panel, is held to this row, both panels whole.
const V232_SIGHT = {
  "820x1180": {
    "chase:0": {"main0":0,"main1":0.87,"main2":3.85,"main3":2.75},
    "chase:1": {"main0":0,"main1":0.75,"main2":3.38,"main3":2.73},
    "chase:2": {"main0":0.08,"main1":0.63,"main2":3.03,"main3":2.5},
    "chase:3": {"main0":0.2,"main1":0.48,"main2":2.48,"main3":2.2},
    "chase:4": {"main0":0.18,"main1":0.35,"main2":2.03,"main3":2.75},
    "seat:0": {"main0":0,"main1":1.48,"main2":3.62,"main3":2.3},
    "seat:1": {"main0":0,"main1":1.25,"main2":3.07,"main3":2.25},
    "seat:2": {"main0":0,"main1":1.05,"main2":2.68,"main3":2.05},
    "seat:3": {"main0":0,"main1":0.78,"main2":2.18,"main3":1.77},
    "seat:4": {"main0":0,"main1":0.63,"main2":1.78,"main3":1.5},
  },
  "1180x820": {
    "chase:0": {"main0":0.68,"main1":0.87,"main2":4.73,"main3":2.75},
    "chase:1": {"main0":0.65,"main1":0.75,"main2":4.03,"main3":2.73},
    "chase:2": {"main0":0.55,"main1":0.63,"main2":3.55,"main3":2.5},
    "chase:3": {"main0":0.45,"main1":0.48,"main2":2.83,"main3":2.2},
    "chase:4": {"main0":0.37,"main1":0.35,"main2":2.32,"main3":2.75},
    "seat:0": {"main0":0,"main1":1.48,"main2":4.43,"main3":2.3},
    "seat:1": {"main0":0,"main1":1.25,"main2":3.68,"main3":2.25},
    "seat:2": {"main0":0,"main1":1.05,"main2":3.17,"main3":2.05},
    "seat:3": {"main0":0,"main1":0.78,"main2":2.52,"main3":1.77},
    "seat:4": {"main0":0,"main1":0.63,"main2":2.05,"main3":1.5},
  },
};
// (v234) what the huge jump (fork B held left) may change downstream on the held-left laps, m/s by key ("*" for any
// other). Every kicker caps his speed and he comes down steeply: off it he reaches the sofa slower at the faster steps
// (measured: up to 9.4 m/s at the top step, 1.4 at the slowest), round the lamp by up to 4; the rollers after the lamp
// give it back -- from there to the net within 0.4 m/s, and off the ski-jump's lip within 0.1
// (v234 round 5) from his seat, his own cabin cast too, the landing goes under the bonnet at the earliest this many seconds
// before touchdown, inside the 1.5 s judged (0: not before the last 0.3 s, which is not judged from either view)
const SEAT_BONNET_S = 0;
// (v234 round 5) the older jumps on v233 as it stood (oldJumpSig, run on the v233 copy): the stated pin
const OLDJUMP_V233 = {
  "B_stunt:0": {"landF":403,"land":["B_stunt:1",40.52,33.2],"sig":[[-497.93,17.38,-4287],[-506.58,17.38,-4287],[-515.78,17.38,-4287],[-525.04,17.38,-4287],[-534.25,17.38,-4287],[-543.37,17.38,-4287],[-552.38,17.39,-4287],[-561.23,17.39,-4287.58],[-569.5,17.39,-4290.2],[-577.21,17.39,-4294.08],[-584.85,17.39,-4297.91],[-594.83,15.96,-4314.16],[-604.33,15.76,-4324.98],[-612.75,16.31,-4327.91],[-620.87,16.62,-4328.71],[-628.91,16.42,-4328.92],[-636.94,15.62,-4328.98],[-644.96,14.23,-4329],[-652.97,12.22,-4329],[-659.86,11.27,-4322.57],[-665.14,13.39,-4306.85]]},
  "B_stunt:4": {"landF":376,"land":["B_stunt:1",68.59,38.88],"sig":[[-512.85,17.38,-4287],[-523.28,17.38,-4287],[-533.84,17.38,-4287],[-544.47,17.38,-4287],[-555.13,17.39,-4287.05],[-565.51,17.39,-4288.91],[-575.18,17.39,-4293.17],[-584.54,17.39,-4297.73],[-596.73,15.84,-4317.35],[-607.6,16.25,-4325.84],[-617.6,17.15,-4328.15],[-627.36,17.74,-4328.77],[-637.07,17.8,-4328.94],[-646.76,17.27,-4328.99],[-656.44,16.13,-4329],[-666.12,14.39,-4329],[-675.8,12.03,-4329],[-685.48,9.05,-4329],[-691.52,11.21,-4308.6],[-700.1,11.65,-4303.06]]},
  "C_jump:0": {"landF":249,"land":["C_jump:1",11.46,27.56],"sig":[[-896.15,41.39,-4514.98],[-896.05,41.39,-4521.6],[-876.3,40.61,-4531.4],[-870.26,41.29,-4538.89],[-868.62,41.96,-4545.6],[-868.18,42.19,-4552.1],[-868.06,41.85,-4558.55],[-868.02,40.91,-4564.98],[-868.01,39.36,-4571.41],[-880.78,41.18,-4577.03],[-891.88,42.94,-4581.45]]},
  "C_jump:4": {"landF":266,"land":["C_jump:1",46.55,32.86],"sig":[[-878.79,40.69,-4529.69],[-870.93,41.58,-4538.9],[-868.8,42.72,-4547.16],[-868.23,43.49,-4555.16],[-868.07,43.71,-4563.1],[-868.03,43.34,-4571.01],[-868.02,42.36,-4578.92],[-868.01,40.76,-4586.83],[-868.01,38.55,-4594.73],[-868.01,35.74,-4602.64],[-877.89,34.89,-4608.88],[-891.1,36.16,-4614.65]]},
  "D_jump:0": {"landF":332,"land":["D_jump:1",28.52,29.97],"sig":[[-894.16,19.39,-4940.48],[-894.06,19.39,-4948.14],[-894.04,19.84,-4954.7],[-873.62,21.02,-4964.99],[-868.09,23.02,-4972.63],[-866.59,24.79,-4979.56],[-866.18,26.05,-4986.3],[-866.07,26.73,-4992.98],[-866.04,26.8,-4999.65],[-866.03,26.27,-5006.31],[-866.03,25.12,-5012.98],[-866.03,23.36,-5019.64],[-866.03,20.99,-5026.3],[-866.03,18,-5032.97],[-866.03,14.4,-5039.63],[-885.75,17.55,-5043.64],[-891.79,17.25,-5049.83]]},
  "D_jump:4": {"landF":346,"land":["D_jump:1",68.6,33.43],"sig":[[-894.05,19.64,-4952.83],[-875.07,20.95,-4964],[-868.48,23.44,-4973.15],[-866.69,25.85,-4981.49],[-866.21,27.79,-4989.6],[-866.08,29.16,-4997.65],[-866.04,29.92,-5005.68],[-866.03,30.08,-5013.71],[-866.03,29.62,-5021.74],[-866.03,28.55,-5029.77],[-866.03,26.87,-5037.8],[-866.03,24.58,-5045.83],[-866.03,21.67,-5053.86],[-866.03,18.16,-5061.89],[-866.03,14.03,-5069.92],[-866.03,9.28,-5077.95],[-886.44,10.93,-5082.67],[-891.97,10.88,-5090.05]]},
};
const JUMP_AFTER = { "main2|straight#0": 10, "main2|hump#0": 9, "main2|straight#1": 4.5, "main2|spiral#0": 4,
  "main2|straight#2": 1, "main2|booster#0": 1, "ski:lip": 0.15, "*": 0.5 };
const V233_ARRIVALS = {
  "10": {"deck|straight#0":0.11,"main0|drop#0":10.11,"main0:in":10.11,"main0|straight#0":26.89,"main0|turn#0":26.06,"main0|straight#1":22.19,"main0|booster#0":22.11,"main0|loop#0":34.16,"main0|straight#2":31.21,"A_safe|straight#0":29.38,"A:in":29.38,"main1|turn#0":23.75,"main1|straight#0":21.43,"main1|shelf#0":21.34,"main1|straight#1":21.18,"main1|booster#0":21.13,"main1|straight#2":39.46,"B_safe|straight#0":37.58,"B:in":37.58,"main2|straight#0":28.55,"main2|hump#0":28.08,"main2|straight#1":25.88,"main2|spiral#0":25.36,"main2|straight#2":18.26,"main2|booster#0":18.67,"main2|straight#3":37.87,"C_safe|straight#0":32.07,"C:in":32.07,"main3|drop#0":23.6,"main3|straight#0":29.7,"main3|booster#0":29.15,"main3|straight#1":39.5,"D_safe|straight#0":33.95,"D:in":33.95,"D_safe|booster#0":31.18,"D_safe|booster#1":39.28,"D_safe|loop#0":39.44,"D_safe|straight#1":34.92,"D_safe|sbend#0":34.63,"D_safe|straight#2":33.03,"main4|straight#0":26.69,"main4|booster#0":26.29,"main4|straight#1":39.43,"main4|loop#0":38.76,"main4|straight#2":35.34,"main4|loop#1":35.07,"main4|straight#3":32.18,"main4|loop#2":31.9,"main4|straight#4":29.62,"main4|ski#0":28.6,"ski:lip":23.84},
  "20": {"deck|straight#0":0.11,"main0|drop#0":10.53,"main0:in":10.53,"main0|straight#0":28.67,"main0|turn#0":28.09,"main0|straight#1":26.37,"main0|booster#0":26.34,"main0|loop#0":37.49,"main0|straight#2":34.51,"A_safe|straight#0":32.54,"A:in":32.54,"main1|turn#0":27.49,"main1|straight#0":26.22,"main1|shelf#0":26.15,"main1|straight#1":26.02,"main1|booster#0":25.98,"main1|straight#2":45.14,"B_safe|straight#0":43.05,"B:in":43.05,"main2|straight#0":33.05,"main2|hump#0":32.54,"main2|straight#1":30.15,"main2|spiral#0":29.6,"main2|straight#2":22.64,"main2|booster#0":22.97,"main2|straight#3":40.45,"C_safe|straight#0":34.37,"C:in":34.37,"main3|drop#0":27.04,"main3|straight#0":32.48,"main3|booster#0":31.89,"main3|straight#1":44.38,"D_safe|straight#0":38.31,"D:in":38.31,"D_safe|booster#0":35.29,"D_safe|booster#1":46.29,"D_safe|loop#0":45.96,"D_safe|straight#1":39.88,"D_safe|sbend#0":39.58,"D_safe|straight#2":37.81,"main4|straight#0":30.85,"main4|booster#0":30.44,"main4|straight#1":46.05,"main4|loop#0":45.3,"main4|straight#2":41.25,"main4|loop#1":40.93,"main4|straight#3":37.52,"main4|loop#2":37.21,"main4|straight#4":34.45,"main4|ski#0":33.31,"ski:lip":26.57},
  "30": {"deck|straight#0":0.15,"main0|drop#0":12.85,"main0:in":12.85,"main0|straight#0":33.21,"main0|turn#0":33.5,"main0|straight#1":34.35,"main0|booster#0":34.37,"main0|loop#0":43.47,"main0|straight#2":41.05,"A_safe|straight#0":39.26,"A:in":39.26,"main1|turn#0":36.18,"main1|straight#0":35.36,"main1|shelf#0":35.3,"main1|straight#1":35.21,"main1|booster#0":35.17,"main1|straight#2":50.8,"B_safe|straight#0":48.51,"B:in":48.51,"main2|straight#0":38.45,"main2|hump#0":38.12,"main2|straight#1":37.49,"main2|spiral#0":37.22,"main2|straight#2":32.17,"main2|booster#0":32.4,"main2|straight#3":46.05,"C_safe|straight#0":39.66,"C:in":39.66,"main3|drop#0":35.66,"main3|straight#0":40.02,"main3|booster#0":39.51,"main3|straight#1":50.15,"D_safe|straight#0":43.42,"D:in":43.42,"D_safe|booster#0":40.31,"D_safe|booster#1":51.66,"D_safe|loop#0":57.29,"D_safe|straight#1":49.27,"D_safe|sbend#0":48.93,"D_safe|straight#2":46.79,"main4|straight#0":39.14,"main4|booster#0":38.81,"main4|straight#1":52.18,"main4|loop#0":51.33,"main4|straight#2":46.7,"main4|loop#1":46.35,"main4|straight#3":42.92,"main4|loop#2":42.58,"main4|straight#4":40.59,"main4|ski#0":39.57,"ski:lip":29.21},
  "40": {"deck|straight#0":0.2,"main0|drop#0":15.02,"main0:in":15.02,"main0|straight#0":37.85,"main0|turn#0":38.91,"main0|straight#1":42.23,"main0|booster#0":42.28,"main0|loop#0":49.94,"main0|straight#2":48.83,"A_safe|straight#0":47.7,"A:in":47.7,"main1|turn#0":45.62,"main1|straight#0":44.98,"main1|shelf#0":44.94,"main1|straight#1":44.85,"main1|booster#0":44.82,"main1|straight#2":57.91,"B_safe|straight#0":55.29,"B:in":55.29,"main2|straight#0":47.3,"main2|hump#0":47.07,"main2|straight#1":46.63,"main2|spiral#0":46.43,"main2|straight#2":42.2,"main2|booster#0":42.37,"main2|straight#3":53.57,"C_safe|straight#0":48.46,"C:in":48.46,"main3|drop#0":45.34,"main3|straight#0":48.93,"main3|booster#0":48.54,"main3|straight#1":57.47,"D_safe|straight#0":50.8,"D:in":50.8,"D_safe|booster#0":48.64,"D_safe|booster#1":58.3,"D_safe|loop#0":59.93,"D_safe|straight#1":53.6,"D_safe|sbend#0":53.26,"D_safe|straight#2":51.48,"main4|straight#0":46.95,"main4|booster#0":46.78,"main4|straight#1":58.5,"main4|loop#0":57.58,"main4|straight#2":53.33,"main4|loop#1":53,"main4|straight#3":50.59,"main4|loop#2":50.36,"main4|straight#4":49.02,"main4|ski#0":48.3,"ski:lip":30.54},
  "00": {"deck|straight#0":0.11,"main0|drop#0":9.32,"main0:in":9.32,"main0|straight#0":25.39,"main0|turn#0":24.6,"main0|straight#1":20.46,"main0|booster#0":20.33,"main0|loop#0":33.23,"main0|straight#2":30.24,"A_safe|straight#0":28.43,"A:in":28.43,"main1|turn#0":22.91,"main1|straight#0":19.09,"main1|shelf#0":18.7,"main1|straight#1":17.79,"main1|booster#0":17.42,"main1|straight#2":39.21,"B_safe|straight#0":37.35,"B:in":37.35,"main2|straight#0":28.36,"main2|hump#0":27.88,"main2|straight#1":24.89,"main2|spiral#0":24.39,"main2|straight#2":13.73,"main2|booster#0":14.14,"main2|straight#3":35.91,"C_safe|straight#0":30.32,"C:in":30.32,"main3|drop#0":22.14,"main3|straight#0":28.67,"main3|booster#0":28.13,"main3|straight#1":39.39,"D_safe|straight#0":33.84,"D:in":33.84,"D_safe|booster#0":31.08,"D_safe|booster#1":39.15,"D_safe|loop#0":39.34,"D_safe|straight#1":34.45,"D_safe|sbend#0":34.17,"D_safe|straight#2":32.58,"main4|straight#0":26.29,"main4|booster#0":25.92,"main4|straight#1":39.5,"main4|loop#0":38.79,"main4|straight#2":35.39,"main4|loop#1":35.12,"main4|straight#3":32.2,"main4|loop#2":31.94,"main4|straight#4":29.49,"main4|ski#0":28.46,"ski:lip":23.72},
  "0R": {"deck|straight#0":0.11,"main0|drop#0":9.32,"main0:in":9.32,"main0|straight#0":25.39,"main0|turn#0":24.6,"main0|straight#1":20.46,"main0|booster#0":20.33,"main0|loop#0":33.23,"main0|straight#2":30.24,"A_stunt|sbend#0":28.43,"A:in":28.43,"A_stunt|corkscrew#0":26.96,"A_stunt|sbend#1":23.79,"main1|turn#0":22.47,"main1|straight#0":18.67,"main1|shelf#0":18.29,"main1|straight#1":17.39,"main1|booster#0":17.01,"main1|straight#2":39.26,"B_stunt|sbend#0":37.39,"B:in":37.39,"B_stunt|kicker#0":35.56,"B_stunt|landing#0":34.18,"B_stunt|straight#0":33.37,"B_stunt|sbend#1":30.36,"main2|straight#0":28.86,"main2|hump#0":28.37,"main2|straight#1":25.33,"main2|spiral#0":24.83,"main2|straight#2":13.75,"main2|booster#0":14.16,"main2|straight#3":35.92,"C_jump|sbend#0":30.35,"C:in":30.35,"C_jump|booster#0":28.77,"C_jump|kicker#0":39.31,"C_jump|landing#0":32.27,"C_jump|straight#0":31.76,"C_jump|sbend#1":28.9,"main3|drop#0":27.39,"main3|straight#0":32.46,"main3|booster#0":31.87,"main3|straight#1":39.18,"D_jump|sbend#0":33.66,"D:in":33.66,"D_jump|booster#0":31.75,"D_jump|kicker#0":39.43,"D_jump|landing#0":32.42,"D_jump|straight#0":31.74,"D_jump|sbend#1":26.77,"main4|straight#0":25.14,"main4|booster#0":24.78,"main4|straight#1":39.24,"main4|loop#0":38.54,"main4|straight#2":35.15,"main4|loop#1":34.88,"main4|straight#3":31.99,"main4|loop#2":31.74,"main4|straight#4":29.3,"main4|ski#0":28.28,"ski:lip":23.48},
  "0L": {"deck|straight#0":0.11,"main0|drop#0":9.32,"main0:in":9.32,"main0|straight#0":25.39,"main0|turn#0":24.6,"main0|straight#1":20.46,"main0|booster#0":20.33,"main0|loop#0":33.23,"main0|straight#2":30.24,"A_safe|straight#0":28.43,"A:in":28.43,"main1|turn#0":22.91,"main1|straight#0":19.09,"main1|shelf#0":18.7,"main1|straight#1":17.79,"main1|booster#0":17.42,"main1|straight#2":39.21,"B_safe|straight#0":37.35,"B:in":37.35,"main2|straight#0":28.36,"main2|hump#0":27.88,"main2|straight#1":24.89,"main2|spiral#0":24.39,"main2|straight#2":13.73,"main2|booster#0":14.14,"main2|straight#3":35.91,"C_loop|sbend#0":30.32,"C:in":30.32,"C_loop|straight#0":28.56,"C_loop|booster#0":25.9,"C_loop|loop#0":38.22,"C_loop|straight#1":34.88,"C_loop|sbend#1":32.53,"main3|drop#0":30.56,"main3|straight#0":34.91,"main3|booster#0":34.27,"main3|straight#1":39.4,"D_loop|sbend#0":33.85,"D:in":33.85,"D_loop|straight#0":31.72,"D_loop|booster#0":27.33,"D_loop|loop#0":39.48,"D_loop|straight#1":35.3,"D_loop|sbend#1":31.83,"main4|straight#0":29.65,"main4|booster#0":29.24,"main4|straight#1":39.3,"main4|loop#0":38.63,"main4|straight#2":35.22,"main4|loop#1":34.95,"main4|straight#3":32.06,"main4|loop#2":31.81,"main4|straight#4":29.35,"main4|ski#0":28.33,"ski:lip":23.6},
  "1R": {"deck|straight#0":0.11,"main0|drop#0":10.11,"main0:in":10.11,"main0|straight#0":26.89,"main0|turn#0":26.06,"main0|straight#1":22.19,"main0|booster#0":22.11,"main0|loop#0":34.16,"main0|straight#2":31.21,"A_stunt|sbend#0":29.38,"A:in":29.38,"A_stunt|corkscrew#0":27.87,"A_stunt|sbend#1":24.71,"main1|turn#0":23.35,"main1|straight#0":21.34,"main1|shelf#0":21.26,"main1|straight#1":21.13,"main1|booster#0":21.09,"main1|straight#2":39.42,"B_stunt|sbend#0":37.54,"B:in":37.54,"B_stunt|kicker#0":35.68,"B_stunt|landing#0":34.35,"B_stunt|straight#0":33.54,"B_stunt|sbend#1":30.55,"main2|straight#0":29.03,"main2|hump#0":28.54,"main2|straight#1":26.11,"main2|spiral#0":25.6,"main2|straight#2":18.27,"main2|booster#0":18.69,"main2|straight#3":37.89,"C_jump|sbend#0":32.09,"C:in":32.09,"C_jump|booster#0":30.47,"C_jump|kicker#0":39.25,"C_jump|landing#0":32.22,"C_jump|straight#0":31.7,"C_jump|sbend#1":28.84,"main3|drop#0":27.34,"main3|straight#0":32.43,"main3|booster#0":31.84,"main3|straight#1":39.15,"D_jump|sbend#0":33.63,"D:in":33.63,"D_jump|booster#0":31.71,"D_jump|kicker#0":39.44,"D_jump|landing#0":32.38,"D_jump|straight#0":31.71,"D_jump|sbend#1":26.72,"main4|straight#0":25.11,"main4|booster#0":24.73,"main4|straight#1":39.19,"main4|loop#0":38.5,"main4|straight#2":35.14,"main4|loop#1":34.85,"main4|straight#3":31.97,"main4|loop#2":31.71,"main4|straight#4":29.49,"main4|ski#0":28.47,"ski:lip":23.73},
  "1L": {"deck|straight#0":0.11,"main0|drop#0":10.11,"main0:in":10.11,"main0|straight#0":26.89,"main0|turn#0":26.06,"main0|straight#1":22.19,"main0|booster#0":22.11,"main0|loop#0":34.16,"main0|straight#2":31.21,"A_safe|straight#0":29.38,"A:in":29.38,"main1|turn#0":23.75,"main1|straight#0":21.43,"main1|shelf#0":21.34,"main1|straight#1":21.18,"main1|booster#0":21.13,"main1|straight#2":39.46,"B_safe|straight#0":37.58,"B:in":37.58,"main2|straight#0":28.55,"main2|hump#0":28.08,"main2|straight#1":25.88,"main2|spiral#0":25.36,"main2|straight#2":18.26,"main2|booster#0":18.67,"main2|straight#3":37.87,"C_loop|sbend#0":32.07,"C:in":32.07,"C_loop|straight#0":30.25,"C_loop|booster#0":27.49,"C_loop|loop#0":39.34,"C_loop|straight#1":35.92,"C_loop|sbend#1":33.5,"main3|drop#0":31.49,"main3|straight#0":35.64,"main3|booster#0":35,"main3|straight#1":39.25,"D_loop|sbend#0":33.71,"D:in":33.71,"D_loop|straight#0":31.6,"D_loop|booster#0":27.22,"D_loop|loop#0":39.33,"D_loop|straight#1":35.2,"D_loop|sbend#1":31.74,"main4|straight#0":29.55,"main4|booster#0":29.14,"main4|straight#1":39.21,"main4|loop#0":38.55,"main4|straight#2":35.15,"main4|loop#1":34.89,"main4|straight#3":31.99,"main4|loop#2":31.74,"main4|straight#4":29.51,"main4|ski#0":28.48,"ski:lip":23.76},
  "2R": {"deck|straight#0":0.11,"main0|drop#0":10.53,"main0:in":10.53,"main0|straight#0":28.67,"main0|turn#0":28.09,"main0|straight#1":26.37,"main0|booster#0":26.34,"main0|loop#0":37.49,"main0|straight#2":34.51,"A_stunt|sbend#0":32.54,"A:in":32.54,"A_stunt|corkscrew#0":30.95,"A_stunt|sbend#1":28.49,"main1|turn#0":27.6,"main1|straight#0":26.25,"main1|shelf#0":26.18,"main1|straight#1":26.04,"main1|booster#0":26,"main1|straight#2":45.15,"B_stunt|sbend#0":43.07,"B:in":43.07,"B_stunt|kicker#0":41,"B_stunt|landing#0":37.99,"B_stunt|straight#0":37.62,"B_stunt|sbend#1":34.72,"main2|straight#0":33.06,"main2|hump#0":32.55,"main2|straight#1":30.15,"main2|spiral#0":29.61,"main2|straight#2":22.64,"main2|booster#0":22.98,"main2|straight#3":40.45,"C_jump|sbend#0":34.37,"C:in":34.37,"C_jump|booster#0":32.67,"C_jump|kicker#0":43.13,"C_jump|landing#0":32.91,"C_jump|straight#0":32.45,"C_jump|sbend#1":29.63,"main3|drop#0":28.4,"main3|straight#0":33.34,"main3|booster#0":32.75,"main3|straight#1":45.2,"D_jump|sbend#0":39.04,"D:in":39.04,"D_jump|booster#0":36.9,"D_jump|kicker#0":46.27,"D_jump|landing#0":33.07,"D_jump|straight#0":32.47,"D_jump|sbend#1":27.81,"main4|straight#0":27.03,"main4|booster#0":26.9,"main4|straight#1":44.4,"main4|loop#0":43.66,"main4|straight#2":39.77,"main4|loop#1":39.44,"main4|straight#3":36.17,"main4|loop#2":35.9,"main4|straight#4":33.45,"main4|ski#0":32.32,"ski:lip":26.54},
  "2L": {"deck|straight#0":0.11,"main0|drop#0":10.53,"main0:in":10.53,"main0|straight#0":28.67,"main0|turn#0":28.09,"main0|straight#1":26.37,"main0|booster#0":26.34,"main0|loop#0":37.49,"main0|straight#2":34.51,"A_safe|straight#0":32.54,"A:in":32.54,"main1|turn#0":27.49,"main1|straight#0":26.22,"main1|shelf#0":26.15,"main1|straight#1":26.02,"main1|booster#0":25.98,"main1|straight#2":45.14,"B_safe|straight#0":43.05,"B:in":43.05,"main2|straight#0":33.05,"main2|hump#0":32.54,"main2|straight#1":30.15,"main2|spiral#0":29.6,"main2|straight#2":22.64,"main2|booster#0":22.97,"main2|straight#3":40.45,"C_loop|sbend#0":34.37,"C:in":34.37,"C_loop|straight#0":32.46,"C_loop|booster#0":29.58,"C_loop|loop#0":40.57,"C_loop|straight#1":36.99,"C_loop|sbend#1":34.55,"main3|drop#0":32.49,"main3|straight#0":36.42,"main3|booster#0":35.79,"main3|straight#1":46.03,"D_loop|sbend#0":39.77,"D:in":39.77,"D_loop|straight#0":37.38,"D_loop|booster#0":32.45,"D_loop|loop#0":44.53,"D_loop|straight#1":39.71,"D_loop|sbend#1":35.92,"main4|straight#0":33.55,"main4|booster#0":33.11,"main4|straight#1":46.08,"main4|loop#0":45.32,"main4|straight#2":41.27,"main4|loop#1":40.95,"main4|straight#3":37.53,"main4|loop#2":37.23,"main4|straight#4":34.46,"main4|ski#0":33.32,"ski:lip":26.56},
  "3R": {"deck|straight#0":0.15,"main0|drop#0":12.85,"main0:in":12.85,"main0|straight#0":33.21,"main0|turn#0":33.5,"main0|straight#1":34.35,"main0|booster#0":34.37,"main0|loop#0":43.47,"main0|straight#2":41.05,"A_stunt|sbend#0":39.26,"A:in":39.26,"A_stunt|corkscrew#0":38.13,"A_stunt|sbend#1":36.83,"main1|turn#0":36.3,"main1|straight#0":35.4,"main1|shelf#0":35.35,"main1|straight#1":35.24,"main1|booster#0":35.2,"main1|straight#2":50.83,"B_stunt|sbend#0":48.53,"B:in":48.53,"B_stunt|kicker#0":46.32,"B_stunt|landing#0":38.25,"B_stunt|straight#0":38.11,"B_stunt|sbend#1":36.09,"main2|straight#0":35.75,"main2|hump#0":35.66,"main2|straight#1":36.41,"main2|spiral#0":36.24,"main2|straight#2":31.99,"main2|booster#0":32.22,"main2|straight#3":46.28,"C_jump|sbend#0":39.82,"C:in":39.82,"C_jump|booster#0":38.53,"C_jump|kicker#0":47.66,"C_jump|landing#0":33.4,"C_jump|straight#0":33.59,"C_jump|sbend#1":32.21,"main3|drop#0":32.97,"main3|straight#0":38.5,"main3|booster#0":38.12,"main3|straight#1":49.24,"D_jump|sbend#0":42.62,"D:in":42.62,"D_jump|booster#0":40.49,"D_jump|kicker#0":51.05,"D_jump|landing#0":33.51,"D_jump|straight#0":33.72,"D_jump|sbend#1":31.94,"main4|straight#0":32.88,"main4|booster#0":33.05,"main4|straight#1":48.56,"main4|loop#0":47.77,"main4|straight#2":43.78,"main4|loop#1":43.47,"main4|straight#3":41.08,"main4|loop#2":40.8,"main4|straight#4":39.55,"main4|ski#0":38.7,"ski:lip":28.89},
  "3L": {"deck|straight#0":0.15,"main0|drop#0":12.85,"main0:in":12.85,"main0|straight#0":33.21,"main0|turn#0":33.5,"main0|straight#1":34.35,"main0|booster#0":34.37,"main0|loop#0":43.47,"main0|straight#2":41.05,"A_safe|straight#0":39.26,"A:in":39.26,"main1|turn#0":36.18,"main1|straight#0":35.36,"main1|shelf#0":35.3,"main1|straight#1":35.21,"main1|booster#0":35.17,"main1|straight#2":50.8,"B_safe|straight#0":48.51,"B:in":48.51,"main2|straight#0":38.45,"main2|hump#0":38.12,"main2|straight#1":37.49,"main2|spiral#0":37.22,"main2|straight#2":32.17,"main2|booster#0":32.4,"main2|straight#3":46.05,"C_loop|sbend#0":39.66,"C:in":39.66,"C_loop|straight#0":38.26,"C_loop|booster#0":36.8,"C_loop|loop#0":46.08,"C_loop|straight#1":42.66,"C_loop|sbend#1":40.11,"main3|drop#0":38.52,"main3|straight#0":41.75,"main3|booster#0":41.09,"main3|straight#1":51.25,"D_loop|sbend#0":44.43,"D:in":44.43,"D_loop|straight#0":41.79,"D_loop|booster#0":37.85,"D_loop|loop#0":48.61,"D_loop|straight#1":43.98,"D_loop|sbend#1":40.08,"main4|straight#0":38.32,"main4|booster#0":38.05,"main4|straight#1":51.86,"main4|loop#0":51.02,"main4|straight#2":46.45,"main4|loop#1":46.11,"main4|straight#3":42.74,"main4|loop#2":42.4,"main4|straight#4":40.48,"main4|ski#0":39.48,"ski:lip":29.12},
  "4R": {"deck|straight#0":0.2,"main0|drop#0":15.02,"main0:in":15.02,"main0|straight#0":37.85,"main0|turn#0":38.91,"main0|straight#1":42.23,"main0|booster#0":42.28,"main0|loop#0":49.94,"main0|straight#2":48.83,"A_stunt|sbend#0":47.7,"A:in":47.7,"A_stunt|corkscrew#0":46.96,"A_stunt|sbend#1":46.09,"main1|turn#0":45.71,"main1|straight#0":45.02,"main1|shelf#0":44.98,"main1|straight#1":44.88,"main1|booster#0":44.85,"main1|straight#2":57.94,"B_stunt|sbend#0":55.31,"B:in":55.31,"B_stunt|kicker#0":53.09,"B_stunt|landing#0":39.1,"B_stunt|straight#0":39.18,"B_stunt|sbend#1":39.08,"main2|straight#0":40.45,"main2|hump#0":40.8,"main2|straight#1":43.61,"main2|spiral#0":43.69,"main2|straight#2":41.55,"main2|booster#0":41.75,"main2|straight#3":53.42,"C_jump|sbend#0":48.4,"C:in":48.4,"C_jump|booster#0":47.48,"C_jump|kicker#0":54.65,"C_jump|landing#0":33.45,"C_jump|straight#0":34.47,"C_jump|sbend#1":34.78,"main3|drop#0":37.47,"main3|straight#0":44.09,"main3|booster#0":44.12,"main3|straight#1":54.33,"D_jump|sbend#0":49.13,"D:in":49.13,"D_jump|booster#0":47.92,"D_jump|kicker#0":56.9,"D_jump|landing#0":33.74,"D_jump|straight#0":34.62,"D_jump|sbend#1":35.98,"main4|straight#0":38.53,"main4|booster#0":39,"main4|straight#1":53.41,"main4|loop#0":52.66,"main4|straight#2":50.37,"main4|loop#1":50.15,"main4|straight#3":48.9,"main4|loop#2":48.7,"main4|straight#4":48.04,"main4|ski#0":47.46,"ski:lip":30.4},
  "4L": {"deck|straight#0":0.2,"main0|drop#0":15.02,"main0:in":15.02,"main0|straight#0":37.85,"main0|turn#0":38.91,"main0|straight#1":42.23,"main0|booster#0":42.28,"main0|loop#0":49.94,"main0|straight#2":48.83,"A_safe|straight#0":47.7,"A:in":47.7,"main1|turn#0":45.62,"main1|straight#0":44.98,"main1|shelf#0":44.94,"main1|straight#1":44.85,"main1|booster#0":44.82,"main1|straight#2":57.91,"B_safe|straight#0":55.29,"B:in":55.29,"main2|straight#0":47.3,"main2|hump#0":47.07,"main2|straight#1":46.63,"main2|spiral#0":46.43,"main2|straight#2":42.2,"main2|booster#0":42.37,"main2|straight#3":53.57,"C_loop|sbend#0":48.46,"C:in":48.46,"C_loop|straight#0":47.43,"C_loop|booster#0":46.31,"C_loop|loop#0":53.98,"C_loop|straight#1":51.12,"C_loop|sbend#1":49.16,"main3|drop#0":47.91,"main3|straight#0":50.6,"main3|booster#0":50.1,"main3|straight#1":58.51,"D_loop|sbend#0":51.44,"D:in":51.44,"D_loop|straight#0":49.55,"D_loop|booster#0":46.91,"D_loop|loop#0":56.02,"D_loop|straight#1":51.98,"D_loop|sbend#1":48.97,"main4|straight#0":47.63,"main4|booster#0":47.42,"main4|straight#1":58.69,"main4|loop#0":57.7,"main4|straight#2":53.44,"main4|loop#1":53.11,"main4|straight#3":50.65,"main4|loop#2":50.42,"main4|straight#4":49.05,"main4|ski#0":48.33,"ski:lip":30.54},
};

// in the page: helpers every check shares
function install() {
  const L = window.__lp, st = L.state, T = L.trk;
  L.noRender = true;
  const range = () => (L.TUNE.dragRangeX * Math.min(innerWidth, innerHeight)) / (L.TUNE.car.dragRangeX * innerWidth);
  window.__tk = {
    // on to the start deck by the lift, from the end of its road
    board() {
      L.api.skipScreens();
      L.api.setVehicle("car"); L.api.spawnAt(0, 0);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      const p = L.tkLiftPad();
      st.x = p.x; st.z = p.z; st.y = L.terrainEff(p.x, p.z); st.speed = 0; st.exploding = false;
      L.api.clearStick();
      for (let i = 0; i < 60 * 6 && (!T.on || T.lift); i++) L.update(1 / 60);
      return T.on && !T.lift;
    },
    // a finger: down or not, and a steer as a fraction of FULL LOCK (1 = full)
    finger(down, steer) {
      if (!down) { L.api.clearStick(); return; }
      st.touching = true; st.touchIsPoint = false; st.ctrlPitch = 0;
      st.ctrlBank = (steer || 0) / range();
    },
    frame() { L.update(1 / 60); return { seg: T.seg, s: T.s, v: T.v, air: !!T.air, bang: !!T.bang, bounce: !!T.bounce, lift: !!T.lift }; },
    flags() { const f = L.flags; return { net: f.trackNet || 0, runs: f.trackRuns || 0, crashes: f.trackCrashes || 0, peels: f.trackPeels || 0,
                                        reass: f.trackReassembles || 0, gaps: f.trackGapLandings || 0, forks: { ...(f.trackForks || {}) }, hits: f.trackCarHits || 0 }; },
    at(segId, s, v) { T.seg = segId; T.s = s; T.v = v; T.air = null; T.bang = null; T.bounce = null; T.lift = null; T.on = true; },
    // the s of the first sample of a type on a segment
    sOf(segId, type, which) {
      const S = T.segs[segId].S; let n = 0;
      for (let k = 0; k < S.length; k++) if (S[k].type === type && (k === 0 || S[k - 1].type !== type)) { if (n++ === (which || 0)) return S[k].s; }
      return null;
    },
    // (v233) on to the start deck in this car (the SUV, the Cybertruck or the Corvette: every car that can board)
    boardAs(veh) {
      L.trackReset(); L.api.setVehicle(veh); L.api.spawnAt(0, 0);
      for (let i = 0; i < 10; i++) L.update(1 / 60);
      const p = L.tkLiftPad();
      st.x = p.x; st.z = p.z; st.y = L.terrainEff(p.x, p.z); st.speed = 0; st.exploding = false;
      L.api.clearStick();
      for (let i = 0; i < 60 * 6 && (!T.on || T.lift); i++) L.update(1 / 60);
      return T.on && !T.lift && L.vehKind() === veh;
    },
    // (v233) the giant loop, read off the table and the laid track: where it starts and ends on its
    // segment, the start of the run of rollers that feeds it, its radius and its step sideways; null
    // if there is none (v232)
    giant() {
      const def = L.TK.segments.find(d => d.sections.some(x => x.type === "loop" && x.color));
      if (!def) return null;
      const si = def.sections.findIndex(x => x.type === "loop" && x.color), sec = def.sections[si], S = T.segs[def.id].S;
      const ks = S.filter(q => q.sec === si);
      let k = S.indexOf(ks[0]) - 1;
      while (k > 0 && S[k - 1].type === "booster") k--;
      const e = ks[0];
      return { seg: def.id, si, R: sec.radius, off: sec.offset, color: sec.color, s0: ks[0].s, s1: ks[ks.length - 1].s, feed: S[k].type === "booster" ? S[k].s : null,
               entry: { x: e.x, y: e.y, z: e.z, tx: e.tx, ty: e.ty, tz: e.tz, lx: e.ny * e.tz - e.nz * e.ty, lz: e.nx * e.ty - e.ny * e.tx } };
    },
    // (v234) the huge jump, read off the table: the gap that names its own ring (on v233 there is none, and this is
    // the longest gap: fork D's big jump), the piece he leaves it from and the one he lands on, its kicker, where he
    // comes back if he falls short there (tkRetryFor, as a bang asks it), and the samples of its lip and landing
    huge() {
      const gaps = [];
      for (const d of L.TK.segments) d.sections.forEach((x, i) => { if (x.type === "gap") gaps.push({ d, i, x }); });
      gaps.sort((a, b) => (b.x.ring ? 1e6 : 0) + b.x.len - (a.x.ring ? 1e6 : 0) - a.x.len);
      const g = gaps[0], nth = g.d.sections.slice(0, g.i).filter(x => x.type === "gap").length;
      const lip = g.d.id + ":" + nth, land = g.d.id + ":" + (nth + 1), ks = g.d.sections.slice(0, g.i).map(x => x.type).lastIndexOf("kicker");
      const P = T.segs[lip], Q = T.segs[land], a = P.S[P.S.length - 1], b = Q.S[0], kick = P.S.find(q => q.sec === ks);
      // the run of rollers right before its kicker, read off the samples (not off tkRetryFor): where a fall must bring him back
      let r = P.S.indexOf(kick) - 1; const rolls = r >= 0 && P.S[r].type === "booster"; while (rolls && r > 0 && P.S[r - 1].type === "booster") r--;
      const stem = L.TK.segments.find(d => d.fork && [d.fork.safe, d.fork.stunt, d.fork.left].includes(g.d.id));
      return { seg: g.d.id, lip, land, gap: g.x.len, cap: g.d.sections[ks].capV, rise: g.d.sections[ks].rise, kickS: kick.s, lipLen: P.len, landLen: Q.len,
               way: stem ? (stem.fork.left === g.d.id ? -1 : stem.fork.stunt === g.d.id ? 1 : 0) : 0,
               runStart: rolls ? { seg: lip, s: Math.max(0, P.S[r].s - 2) } : null,
               next: (gaps[1] || {}).d ? gaps[1].d.id : null, feed: L.tkRetryFor(lip, P.len),
               lipQ: { x: a.x, y: a.y, z: a.z, tx: a.tx, tz: a.tz }, landQ: { x: b.x, y: b.y, z: b.z } };
    },
    endOf(segId, type, which) {
      const S = T.segs[segId].S; let n = 0;
      for (let k = 0; k < S.length; k++) if (S[k].type === type && (k === S.length - 1 || S[k + 1].type !== type)) { if (n++ === (which || 0)) return S[k].s; }
      return null;
    },
  };
  return true;
}

// Run a finger pattern from the deck until the net throws him back (or time).
function runFrom([steer, secs, deckSteer]) {
  const tk = window.__tk, L = window.__lp, T = L.trk;
  const f0 = tk.flags();
  const seen = new Set();
  let f = 0, maxV = 0;
  for (; f < 60 * secs; f++) {
    // the deck's own fork is the way off: its steer is `deckSteer` (hands-off
    // by default), the rest of the run's is `steer`
    tk.finger(true, T.seg === "deck" ? (deckSteer || 0) : steer);
    const o = tk.frame();
    seen.add(o.seg); maxV = Math.max(maxV, o.v);
    if (tk.flags().runs > f0.runs) break;
  }
  tk.finger(false);
  const f1 = tk.flags();
  const d = k => f1[k] - f0[k];
  const forks = {};
  for (const k of Object.keys(f1.forks)) forks[k] = (f1.forks[k] || 0) - (f0.forks[k] || 0);
  return { secs: +(f / 60).toFixed(1), net: d("net"), runs: d("runs"), crashes: d("crashes"), peels: d("peels"), gaps: d("gaps"),
           forks, segs: [...seen], maxV: +maxV.toFixed(1), backOnDeck: T.seg === T.order[0].id && T.s < 1, on: T.on };
}

// ---- (v234, Q-40 a) A SHORT LIFT ON A LOOP'S CLIMB, riding in from a lap: a held finger hands-off from the start
// deck brings him to each loop at the speed a lap gives him; on its climb the finger comes off -- at the foot, and
// at every twentieth of the loop up to a quarter of the way round -- for 0.2 s to 8 s, and goes down again wherever
// he then is (rolling back, if he is). Never a fall, never a bang, and on round, at the slowest and the fastest
// step, for the first loop and the giant one. A loop's roll-back staged slower than a lap ever brings him (put on its
// climb at 12 m/s, the finger down again as he rolls back over the rollers: the reviewer's arithmetic) is measured
// and printed, not asserted: riding in, he never gets there.
async function liftChecks(page, check) {
  const r = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk;
    const R0 = Math.random; let sd = 0x2b1d5eed;          // a staged peel draws a spin: never from the page's stream
    Math.random = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const out = { cases: 0, rolled: 0, bad: [], staged: [], laps: {} };
    try {
      tk.boardAs("car"); L.api.setView(true);
      const k0 = st.speedStep, n = L.spdStepsFor("car").length, G = tk.giant();
      const loops = [{ name: "first", seg: "main0", s0: tk.sOf("main0", "loop"), s1: tk.endOf("main0", "loop"), feed: tk.sOf("main0", "booster") }];
      if (G) loops.push({ name: "giant", seg: G.seg, s0: G.s0, s1: G.s1, feed: G.feed });
      const past = (lp) => (T.seg === lp.seg && T.s > lp.s1 + 5) || T.cameFrom[T.seg] === lp.seg;
      for (const k of [0, n - 1]) {
        st.speedStep = k;
        tk.at("deck", 0, 0);
        const snap = {};
        for (let f = 0; f < 60 * 200 && Object.keys(snap).length < loops.length; f++) {
          tk.finger(true, 0); tk.frame();
          for (const lp of loops) if (!snap[lp.name] && T.seg === lp.seg && T.s >= lp.feed - 20 && !T.air && !T.bang) snap[lp.name] = { s: T.s, v: T.v, came: { ...T.cameFrom } };
        }
        for (const lp of loops) {
          const sn = snap[lp.name];
          if (!sn) { out.bad.push({ k, loop: lp.name, noLap: true }); continue; }
          out.laps[lp.name + ":" + k] = +sn.v.toFixed(1);
          const len = lp.s1 - lp.s0;
          for (const at of [0, 0.05, 0.1, 0.15, 0.2, 0.25]) for (const lift of [0.2, 0.5, 1, 2, 4, 8]) {
            const f0 = tk.flags();
            tk.at(lp.seg, sn.s, sn.v); Object.assign(T.cameFrom, sn.came);
            let phase = 0, t = 0, rolled = false, through = false, downRolling = false, offFrames = 0, p1Frames = 0, onClimb = null;
            for (let f = 0; f < 60 * 40 && !through; f++) {
              if (phase === 0 && T.seg === lp.seg && T.s >= lp.s0 + at * len) { phase = 1; onClimb = +(T.s - lp.s0).toFixed(1); }
              if (phase === 1) { t += 1 / 60; if (t >= lift) { phase = 2; downRolling = T.v < 0; } }
              tk.finger(phase !== 1, 0);
              if (phase === 1) { p1Frames++; if (!L.state.touching) offFrames++; }      // (round 3) the finger really is off, frame by frame
              tk.frame();
              if (phase >= 1 && T.v < -0.5) rolled = true;
              if (T.bang || T.air) break;
              through = past(lp);
            }
            tk.finger(false);
            const f1 = tk.flags(), res = { k, loop: lp.name, at, lift, rolled, downRolling, through, offFrames, onClimb, phase, peels: f1.peels - f0.peels, crashes: f1.crashes - f0.crashes };
            out.cases++; if (rolled) out.rolled++;
            // (round 3) the lift happened, on the climb, off every frame of it: for its whole length and then down again --
            // or, a lift longer than the ride round, off all the way until he was through
            const lifted = phase >= 1 && onClimb !== null && onClimb <= 0.25 * len + 1 && offFrames === p1Frames && p1Frames > 0 &&
              (phase === 2 ? offFrames >= Math.round(lift * 60) - 1 : through);
            if (lifted) { out.lifted = (out.lifted || 0) + 1; if (phase === 2) out.downAgain = (out.downAgain || 0) + 1; }
            if (!lifted || !through || res.peels || res.crashes) out.bad.push(res);
          }
        }
      }
      // staged, never reached riding in: put on the climb slowly, finger off; down again as he rolls back -- at the
      // foot of the loop, and 10 and 20 m back over the rollers -- at the slowest step
      st.speedStep = 0;
      for (const lp of loops) for (const back of [0, 10, 20]) {
        const f0 = tk.flags();
        tk.at(lp.seg, lp.s0 + 3, 12);
        let phase = 0, through = false, vDown = null;
        for (let f = 0; f < 60 * 40 && !through; f++) {
          if (phase === 0 && T.v < 0 && T.s <= lp.s0 - back) { phase = 1; vDown = +T.v.toFixed(1); }
          tk.finger(phase === 1, 0); tk.frame();
          if (T.bang) break;
          through = past(lp);
        }
        tk.finger(false);
        const f1 = tk.flags();
        out.staged.push({ loop: lp.name, back, vDown, through, peels: f1.peels - f0.peels, crashes: f1.crashes - f0.crashes });
        for (let i = 0; i < 60 * 3 && T.bang; i++) tk.frame();
      }
      st.speedStep = k0;
    } finally { Math.random = R0; tk.finger(false); }
    return out;
  });
  console.log("TRACK SHORT LIFT, STAGED SLOWER THAN A LAP (measured, not asserted): " + JSON.stringify(r.staged));
  check(`track (v234, Q-40 a): riding in from a lap, a finger lifted on the climb into the first loop and the giant loop -- at its foot and up to a quarter of the way round, for 0.2 s to 8 s, and down again wherever he is -- never a fall, never a bang, and on round, at the slowest and the fastest step (${r.cases} lifts, every one seen off, frame by frame, from the climb: ${r.downAgain} put down again on the loop, the rest still off when he was through; he rolled back in ${r.rolled}; lap speeds ${JSON.stringify(r.laps)})`,
    r.cases === 2 * 2 * 36 && r.lifted === r.cases && r.bad.length === 0, JSON.stringify(r.bad.slice(0, 6)));
}

// ---- (v234) THE HUGE JUMP: the longest gap on the track (tk.huge), asked of where he really is. One flight: from
// (seg, s, v) with a finger (held hands-off, off, or a function of the frame), until he has come down on the far
// side, gone bang, or 200 s; where he left the lip, how high he flew over it, where he came down and how long he
// was in the air. In the page, on a stream of its own (a fall draws nothing, a peel would).
function jumpInstall() {
  const tk = window.__tk, L = window.__lp, T = L.trk;
  tk.fly = (seg, s, v, held, path, lipId, steer) => {
    const f0 = tk.flags();
    let g0 = null;
    tk.at(seg, s, v);
    let take = null, top = -1e9, td = null, airT = 0, f = 0;
    const pts = [];
    for (; f < 60 * 200; f++) {
      tk.finger(typeof held === "function" ? held() : held, T.seg === "deck" ? 0 : (steer || 0)); tk.frame();
      if (T.air && T.air.kind === "gap" && !take && (!lipId || T.seg === lipId) && (g0 = tk.flags().gaps) !== null) take = { x: T.air.x, y: T.air.y, z: T.air.z, v: +Math.hypot(T.air.vx, T.air.vy, T.air.vz).toFixed(2), seg: T.seg, to: T.air.to };
      if (take && T.air) { top = Math.max(top, T.air.y); airT = T.air.t; if (path && f % 3 === 0) pts.push([T.air.x, T.air.y, T.air.z, T.air.t]); }
      if (T.bang) break;
      if (take && !T.air && tk.flags().gaps > g0) { td = { x: L.state.x, y: L.state.y, z: L.state.z, seg: T.seg, s: +T.s.toFixed(1), v: +T.v.toFixed(1) }; break; }
    }
    tk.finger(false);
    const f1 = tk.flags();
    return { take, td, lip: take ? take.seg : null, land: td ? td.seg : null, v: take ? take.v : null,
             dist: take && td ? +Math.hypot(td.x - take.x, td.z - take.z).toFixed(1) : null, apex: take ? +(top - take.y).toFixed(1) : null,
             air: td ? +(airT + 1 / 60).toFixed(2) : null, crashes: f1.crashes - f0.crashes, peels: f1.peels - f0.peels, landed: f1.gaps - (g0 === null ? f0.gaps : g0), pts };
  };
  // (round 5) his drawn car against a landing deck: the lowest corner of the model's own box, carried where it is drawn,
  // less the deck's height under that corner (the nearest sample of `landId` within a metre along and the channel across;
  // a corner over no deck is not asked). Negative = through the deck.
  tk.sink = (landId) => {
    const m = L.vehicleModel, Q = T.segs[landId];
    if (!tk._LB || tk._LBm !== m) {
      // the body as drawn: its VISIBLE meshes only (a hidden child -- the Corvette's booster flame -- is not his car), in
      // the MODEL'S OWN frame (each mesh's world matrix behind the inverse of the model's): wherever the model and whatever
      // it hangs from stand when this is first asked, the box is the same -- taken in the world with the model moved to the
      // origin it carried its parent's place into every later answer (0 m at rest alone, -0.27 m after other checks)
      m.updateMatrixWorld(true);
      const B0 = new THREE.Box3(), bb = new THREE.Box3(), inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), rel = new THREE.Matrix4();
      m.traverse(o => { if (!o.isMesh || !o.geometry) return; for (let q = o; q && q !== m.parent; q = q.parent) if (!q.visible && q !== m) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); rel.multiplyMatrices(inv, o.matrixWorld);
        // a WHEEL is round and it spins: the box of its turned box grows and shrinks with the angle it stopped at (up to
        // 0.27 m between one run order and another) -- so a wheel is its own box, unturned, at its hub
        let wheel = false; for (let q = o; q && q !== m; q = q.parent) if (/^wheel/i.test(q.name || "")) wheel = true;
        if (wheel) { const g = o.geometry.boundingBox, c = g.getCenter(new THREE.Vector3()).applyMatrix4(rel), h = g.getSize(new THREE.Vector3()).multiplyScalar(0.5), r = Math.max(h.y, h.z);
          bb.min.set(c.x - h.x, c.y - r, c.z - r); bb.max.set(c.x + h.x, c.y + r, c.z + r); B0.union(bb); }
        else B0.union(bb.copy(o.geometry.boundingBox).applyMatrix4(rel)); });
      (tk._LBlog = tk._LBlog || []).push({ veh: L.state.vehicle, minY: +B0.min.y.toFixed(3), maxY: +B0.max.y.toFixed(3), parent: m.parent && m.parent.type, py: +m.position.y.toFixed(2) });
      tk._LB = B0; tk._LBm = m; }
    m.updateMatrixWorld(true);
    const B = tk._LB, V = new THREE.Vector3(); let worst = 1e9;
    for (const x of [B.min.x, B.max.x]) for (const y of [B.min.y, B.max.y]) for (const z of [B.min.z, B.max.z]) {
      V.set(x, y, z).applyMatrix4(m.matrixWorld);
      let best = null, bd = 1e9; for (const q of Q.S) { const dx = V.x - q.x, dz = V.z - q.z, al = Math.abs(dx * q.tx + dz * q.tz), lat = Math.abs(dx * q.tz - dz * q.tx);
        if (al < 1 && lat < L.TK.width / 2 + L.TK.wallT && al < bd) { bd = al; best = q; } }
      if (best) worst = Math.min(worst, V.y - best.y);
    }
    return worst;
  };
  // the drawn forward of his car (the model faces -z)
  tk.drawnFwd = () => new THREE.Vector3(0, 0, -1).applyQuaternion(L.vehicleModel.quaternion);
  tk.quiet = (fn) => { const R0 = Math.random; let sd = 0x6a09e667; Math.random = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
                       try { return fn(); } finally { Math.random = R0; tk.finger(false); } };
  return true;
}

async function jumpChecks(page, check) {
  await page.evaluate(jumpInstall);
  // ---- the flights: every car that can board, every speed step; from a lap (a held finger from the start deck, held
  // the jump's way at its fork -- fork B held LEFT) and from a standing start where a fall there brings him back (its
  // feeder); and with the finger OFF: at a standstill on its rollers (the rollers alone), and lifted from a lap the
  // moment he is on its way. Against fork D's big jump (v233's biggest), from a lap and from its rollers, at every step.
  const fl = await page.evaluate(() => window.__tk.quiet(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = { runs: [], D: [] };
    const H = tk.huge(); out.H = H;
    const n = L.spdStepsFor("car").length, feedSeg = T.segs[H.feed.seg];
    const rollEnd = (() => { let s = H.feed.s + 2; for (const q of feedSeg.S) if (q.s > s && q.type === "booster") s = q.s; return s; })();
    for (const veh of ["car", "cybertruck", "corvette"]) {
      out.boarded = (out.boarded || 0) + (tk.boardAs(veh) ? 1 : 0);
      L.api.setView(true);
      const k0 = st.speedStep;
      for (let k = 0; k < n; k++) {
        st.speedStep = k;
        const lift = () => T.segs[T.seg].def.id !== H.seg;
        for (const [from, a] of [["lap", ["deck", 0, 0, true, false, null, H.way]], ["feed", [H.feed.seg, H.feed.s, 0, true]], ["feedOff", [H.feed.seg, H.feed.s + 2.5, 0, false]], ["lapOff", ["deck", 0, 0, lift, false, null, H.way]]]) {
          const r = tk.fly(...a); delete r.pts;
          out.runs.push({ veh, k, from, ...r, kept: st.speedStep === k && L.vehKind() === veh && T.on });
        }
      }
      st.speedStep = k0;
    }
    tk.boardAs("car"); L.api.setView(true);
    const k0 = st.speedStep, Df = L.tkRetryFor("D_jump:0", T.segs["D_jump:0"].len);
    out.Drise = L.TK.segments.find(d => d.id === "D_jump").sections.find(x => x.type === "kicker").rise;
    for (let k = 0; k < n; k++) { st.speedStep = k;
      const r = tk.fly(Df.seg, Df.s, 0, true); delete r.pts; out.D.push({ k, from: "feed", ...r });
      const q = tk.fly("deck", 0, 0, true, false, "D_jump:0", 1); delete q.pts; out.D.push({ k, from: "lap", ...q }); }
    st.speedStep = k0;
    return out;
  }));
  const H = fl.H || {}, mine = (fl.runs || []).filter(r => r.from === "lap" || r.from === "feed"), off = (fl.runs || []).filter(r => r.from.endsWith("Off"));
  const ok = r => r.lip === H.lip && r.land === H.land && r.landed === 1 && r.crashes === 0 && r.peels === 0 && r.kept;
  const span = (rs, k) => rs.length ? [Math.min(...rs.map(r => r[k])), Math.max(...rs.map(r => r[k]))] : [null, null];
  const nums = { dist: span(mine, "dist"), apex: span(mine, "apex"), air: span(mine, "air"), lipV: span(mine, "v"), D: { dist: span(fl.D || [], "dist"), apex: span(fl.D || [], "apex"), air: span(fl.D || [], "air") }, void: [H.gap, 52] };
  console.log("TRACK HUGE JUMP FLIGHTS " + JSON.stringify(nums) + " " + JSON.stringify((fl.runs || []).filter(r => r.veh === "car").map(r => [r.k, r.from, r.v, r.dist, r.apex, r.air, r.td && r.td.s])));
  check(`track (v234): a held finger flies the SUV, the Cybertruck and the Corvette over the huge jump (fork B held left) and lands it, at every speed step -- from a lap and from a standing start where a fall there brings him back -- no bang (${mine.length} flights: ${nums.dist[0]}-${nums.dist[1]} m, ${nums.apex[0]}-${nums.apex[1]} m over the lip, ${nums.air[0]}-${nums.air[1]} s in the air)`,
    H.seg !== "D_jump" && fl.boarded === 3 && mine.length === 30 && mine.every(ok), JSON.stringify(mine.filter(r => !ok(r)).slice(0, 4)));
  // against the big jump the same way at the SAME step -- from a lap (held right all the way, for the big one) and
  // from a standstill at each one's rollers: his flight over the huge one, in every car, at least twice as high over
  // the track he took off from (the top of the flight over its run-in: kicker and flight together, what he sees) and
  // 1.2 times as long in the air. How far, and the gap, are printed: it is a launcher, it goes UP, not along.
  const per = (fl.D || []).map(d => { const m = mine.filter(r => r.k === d.k && r.from === d.from);
    return { k: d.k, from: d.from, ok: d.landed === 1, dist: [Math.min(...m.map(r => r.dist)), d.dist],
             high: [+(Math.min(...m.map(r => r.apex)) + H.rise).toFixed(1), +(d.apex + fl.Drise).toFixed(1)], air: [Math.min(...m.map(r => r.air)), d.air] }; });
  const ratio = k => +Math.min(...per.map(p => p[k][0] / p[k][1])).toFixed(2);
  check(`track (v234): the huge jump is clearly the biggest -- at every speed step, from a lap and from a standstill at its rollers, in every car, his flight over it goes at least ${ratio("high")} times as high over the track he left as over the big jump, and ${ratio("air")} times as long in the air (lap, slowest to fastest step: ${per.filter(p => p.from === "lap").map(p => `${p.high[0]}/${p.high[1]} m up, ${p.air[0]}/${p.air[1]} s`).join("; ")}; as far: ${ratio("dist")} times; its gap ${H.gap} m against 52)`,
    H.seg !== "D_jump" && per.length === 10 && per.every(p => p.ok) && ratio("high") >= 2 && ratio("air") >= 1.2, JSON.stringify(per));
  check(`track (v234): finger OFF, the rollers alone carry him over the huge jump -- from a standstill on them, and lifted from a lap the moment he is on its way -- and he lands it, in every car at every step (lip ${span(off, "v")[0]}-${span(off, "v")[1]} m/s)`,
    H.seg !== "D_jump" && off.length === 30 && off.every(ok), JSON.stringify(off.filter(r => !ok(r)).slice(0, 4)));

  // ---- falling short (staged: on its kicker far too slowly -- nothing in a lap brings him there that slow): he falls,
  // goes bang, and comes back at the start of the rollers that feed it, his car, his step and the track his; and from
  // there, finger down, hands-off, he flies it and lands
  const sh = await page.evaluate(() => window.__tk.quiet(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = {};
    const H = tk.huge();
    for (const veh of ["car", "corvette"]) for (const kk of ["slow", "fast"]) {
      tk.boardAs(veh); L.api.setView(true);
      const k0 = st.speedStep, k = kk === "slow" ? 0 : L.spdStepsFor("car").length - 1; st.speedStep = k;
      const f0 = tk.flags();
      tk.at(H.lip, H.lipLen - 6, 14); tk.finger(false);
      let air = false, bang = false, back = null;
      for (let i = 0; i < 60 * 12; i++) { const o = tk.frame(); if (o.air) air = true; if (o.bang) bang = true; if (bang && !o.bang) { back = { seg: o.seg, s: +o.s.toFixed(1), v: +o.v.toFixed(1) }; break; } }
      const kept = st.speedStep === k && L.vehKind() === veh && T.on && tk.flags().runs === f0.runs;
      const roll = back ? T.segs[back.seg].S[Math.min(T.segs[back.seg].S.length - 1, Math.round((back.s + 2.5) / L.TK.ds))].type : null;
      const again = back ? tk.fly(back.seg, back.s, 0, true) : {};
      out[veh + ":" + kk] = { air, bang, back, run: H.runStart, feed: { seg: H.feed.seg, s: +H.feed.s.toFixed(1) }, roll, kept, landedShort: (tk.flags().gaps - f0.gaps) - (again.landed || 0), again: { lip: again.lip, land: again.land, crashes: again.crashes } };
      st.speedStep = k0;
    }
    return out;
  }));
  check("track (v234): short of the huge jump's landing (staged: on its kicker far too slowly) he falls, goes bang and comes back at the start of the run of rollers right before its kicker, on its own way -- his car, his step and the track his -- and from there, finger down, flies it and lands",
    Object.keys(sh).length === 4 && Object.values(sh).every(r => r.air && r.bang && r.back && r.run && r.back.seg === r.run.seg && Math.abs(r.back.s - r.run.s) < 0.5 && r.roll === "booster" &&
      r.kept && r.landedShort === 0 && r.again.lip === fl.H.lip && r.again.land === fl.H.land && r.again.crashes === 0) && fl.H.seg !== "D_jump", JSON.stringify(sh));
}

async function jumpClearChecks(page, check) {
  await page.evaluate(jumpInstall);
  // ---- what the huge jump stands in, and what is round and over the whole of its flight: its segment (the run
  // in, the kicker, the landing) crosses no road, runway, solid or other piece of track within a channel's reach,
  // no ring or sign stands over it, none of its legs through track or solid, all of it in the scenery's corridor,
  // never into the sand; and the flight itself -- the farthest (the top step from a lap) and the shortest (the
  // rollers alone, the slowest step), a car's size round every point -- clear of every other piece of track, every
  // ring but its own (which it flies through, clear of the tube), every sign, prop, gantry, leg and the tower,
  // and nothing solid
  const c = await page.evaluate(() => window.__tk.quiet(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, TK = L.TK, HW = L.HW, out = {};
    const H = tk.huge(), n = L.spdStepsFor("car").length;
    tk.boardAs("car"); L.api.setView(true);
    const k0 = st.speedStep;
    st.speedStep = n - 1; const far = tk.fly("deck", 0, 0, true, true, null, H.way);
    st.speedStep = 0; const near = tk.fly(H.feed.seg, H.feed.s + 2.5, 0, false, true);
    st.speedStep = k0;
    out.flights = [far.dist, near.dist];
    const flight = far.pts.concat(near.pts).filter(p => p[3] > 0.15);      // off the lip: the car, a metre over its wheels
    const own = T.order.filter(p => p.def.id === H.seg), S = own.flatMap(p => p.S);
    const reach = TK.width / 2 + TK.wallT, CAR = 3;
    out.n = S.length; out.fn = flight.length;
    // roads: the motorway and every road off it, flat distance
    let road = 1e9, at = null;
    for (const q of S.concat(flight.map(p => ({ x: p[0], z: p[2] })))) {
      const h = L.hwyNearest(q.x, q.z), d = Math.abs(h.lateral) - (HW.medianW / 2 + HW.laneW * 3);
      if (d < road) { road = d; at = "motorway"; }
      for (const ex of L.highway.exits.concat(T.back ? [T.back] : [])) for (const p of ex.spur || []) { const dd = Math.hypot(p.x - q.x, p.z - q.z); if (dd < road) { road = dd; at = ex.to || ex.icon || "spur"; } }
    }
    out.road = { min: +road.toFixed(1), at };
    out.runway = +Math.min(...L.AIRPORTS.map(a => Math.min(...S.map(q => Math.hypot(q.x - (a.cx || 0), q.z - a.cz))) - L.TUNE.runwayLength / 2)).toFixed(0);
    // every other piece of track: from its segment (a channel's width, wall to wall) and from the flight (a car's
    // size outside the walls); where its fork and merge meet the other ways, at either end, is asked of neither
    const ends = [own[0].S[0], own[own.length - 1].S[own[own.length - 1].S.length - 1]];
    let tr = 1e9, trAt = null, fly = 1e9, flyAt = null;
    for (const p of T.order) { if (p.def.id === H.seg) continue;
      for (let k = 0; k < p.S.length; k += 2) { const o = p.S[k];
        if (ends.some(E => Math.hypot(o.x - E.x, o.y - E.y, o.z - E.z) < 40)) continue;
        for (let j = 0; j < S.length; j += 2) { const q = S[j], d = Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z); if (d < tr) { tr = d; trAt = p.id + "@" + Math.round(o.s) + " / " + q.s.toFixed(0); } }
        for (const f of flight) { const d = Math.hypot(o.x - f[0], o.y - (f[1] + 1), o.z - f[2]); if (d < fly) { fly = d; flyAt = p.id + "@" + Math.round(o.s); } }
      } }
    out.track = { min: +tr.toFixed(1), at: trAt, need: TK.width + 2 * TK.wallT + 0.5 };
    out.flyTrack = { min: +fly.toFixed(1), at: flyAt, need: reach + CAR };
    // and where it has risen off the line it shares with the other ways at the fork (its kicker), nothing is excused:
    // the gap jump's S must have cleared it, wall to wall
    let rise = 1e9, riseAt = null; const y0 = own[0].S[0].y;
    for (const q of S) { if (q.y - y0 < 0.3 || q.ny < 0.5) continue;
      for (const p of T.order) { if (p.def.id === H.seg) continue; for (let k = 0; k < p.S.length; k += 2) { const o = p.S[k], d = Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z); if (d < rise) { rise = d; riseAt = p.id + "@" + Math.round(o.s) + " / " + q.s.toFixed(0); } } } }
    out.risen = { min: +rise.toFixed(1), at: riseAt };
    // over it and round the flight: rings (by their tube), signs, props, the gantries and the tower (by their boxes), legs
    const P = new THREE.Vector3(), inv = new THREE.Matrix4(), over = [], near2 = [];
    let ownRing = null;
    for (const r of T.rings || []) {
      r.updateMatrixWorld(true); inv.copy(r.matrixWorld).invert();
      const R = r.geometry.parameters.radius, tube = r.geometry.parameters.tube;
      const isOwn = Math.hypot(r.position.x - (H.lipQ.x + H.landQ.x) / 2, r.position.z - (H.lipQ.z + H.landQ.z) / 2) < 1;
      let m = 1e9; for (const q of S) { P.set(q.x, q.y, q.z).applyMatrix4(inv); m = Math.min(m, Math.hypot(Math.hypot(P.x, P.y) - R, P.z) - tube); }
      if (m < reach + TK.wallH + 0.5) over.push("ring");
      let mf = 1e9, through = 1e9;
      for (const f of flight) { P.set(f[0], f[1] + 1, f[2]).applyMatrix4(inv); mf = Math.min(mf, Math.hypot(Math.hypot(P.x, P.y) - R, P.z) - tube); if (Math.abs(P.z) < 2) through = Math.min(through, R - tube - Math.hypot(P.x, P.y)); }
      // its own ring stands over no other piece of track either (the plain way runs 24 m to its right)
      let mo = 1e9; if (isOwn) for (const p of T.order) { if (p.def.id === H.seg) continue; for (let k = 0; k < p.S.length; k += 4) { const o = p.S[k]; P.set(o.x, o.y, o.z).applyMatrix4(inv); mo = Math.min(mo, Math.hypot(Math.hypot(P.x, P.y) - R, P.z) - tube); } }
      if (isOwn) ownRing = { R: +R.toFixed(1), clearOfTube: +mf.toFixed(1), insideBy: +through.toFixed(1), otherTrack: +mo.toFixed(1) };
      else if (mf < CAR) near2.push("ring@" + r.position.x.toFixed(0));
    }
    out.ownRing = ownRing;
    const boxes = [];
    for (const sg of T.signs || []) sg.g.traverse(o => { if (o.isMesh) boxes.push(["sign@" + sg.seg, o]); });
    for (const pr of T.props || []) pr.g.traverse(o => { if (o.isMesh) boxes.push([pr.kind, o]); });
    if (T.gantry) T.gantry.traverse(o => { if (o.isMesh) boxes.push(["gantry", o]); });
    if (T.tower) T.tower.traverse(o => { if (o.isMesh) boxes.push(["tower", o]); });
    for (const [kind, o] of boxes) {
      const b = new THREE.Box3().setFromObject(o);
      if (kind.startsWith("sign") && S.some(q => b.clone().expandByScalar(reach + 0.5).containsPoint(P.set(q.x, q.y, q.z)))) over.push(kind);
      if (flight.some(f => b.clone().expandByScalar(CAR).containsPoint(P.set(f[0], f[1] + 1, f[2])))) near2.push(kind);
    }
    for (const l of T.legs) if (!S.some(q => Math.hypot(q.x - l.x, q.z - l.z) < 0.01) && flight.some(f => Math.hypot(f[0] - l.x, f[2] - l.z) < CAR + 1.1 && f[1] < l.y1 + CAR)) near2.push("leg");
    out.over = [...new Set(over)]; out.nearFlight = [...new Set(near2)];
    // the registry: nothing solid at its channel or round the flight
    const solids = [];
    for (const q of S) L.forEachSolid(b => { if (L.solidTest(b, q.x, q.y, q.z, reach)) solids.push(L.solidKind ? L.solidKind(b) : b.kind); });
    for (const f of flight) L.forEachSolid(b => { if (L.solidTest(b, f[0], f[1] + 1, f[2], CAR)) solids.push("flight:" + (L.solidKind ? L.solidKind(b) : b.kind)); });
    out.solids = [...new Set(solids)];
    // its legs: none through other track or a solid
    const legs = T.legs.filter(l => S.some(q => Math.hypot(q.x - l.x, q.z - l.z) < 0.01)), legBad = [];
    for (const l of legs) {
      for (const p of T.order) for (const o of p.S) if (Math.hypot(o.x - l.x, o.z - l.z) < TK.width / 2 + TK.wallT + 1.1 && o.y < l.y1 - 1 && o.y > l.y0 && !(p.def.id === H.seg && Math.abs(o.y - l.y1) < 3)) { legBad.push(p.id + "@" + Math.round(o.s)); break; }
      for (let y = l.y0 + 1; y < l.y1 - 1; y += 3) L.forEachSolid(b => { if (L.solidTest(b, l.x, y, l.z, 1.1)) legBad.push("solid"); });
    }
    out.legs = { n: legs.length, bad: [...new Set(legBad)].slice(0, 5) };
    out.corridor = +Math.max(...S.map(q => L.hwyCorridorDist(q.x, q.z))).toFixed(1);
    out.ground = +Math.min(...S.filter(q => q.ny > 0.5).map(q => q.y - TK.deckT - Math.max(L.terrainEff(q.x, q.z), L.TUNE.waterLevel))).toFixed(1);
    out.flightGround = +Math.min(...flight.map(f => f[1] - Math.max(L.terrainEff(f[0], f[2]), L.TUNE.waterLevel))).toFixed(1);
    return out;
  }));
  check("track (v234): the huge jump crosses nothing and nothing is in its way -- no road, spur or runway near it, nothing solid, no other piece of track within a channel's width of it, no ring or sign over it, no leg through track or solid, all of it in the scenery's corridor and clear of the sand; and its whole flight, farthest and shortest, clear of every other piece of track, ring, sign, prop, gantry, leg and the tower by a car's size, and through the middle of its own ring",
    c.n > 200 && c.fn > 40 && c.flights.every(f => f > 0) && c.road.min > 60 && c.runway > 300 && c.track.min >= c.track.need && c.risen.min >= c.track.need && c.flyTrack.min >= c.flyTrack.need && c.solids.length === 0 && c.over.length === 0 && c.nearFlight.length === 0 &&
      c.ownRing && c.ownRing.insideBy > 3 && c.ownRing.clearOfTube > 3 && c.ownRing.otherTrack >= 5.8 && c.legs.n > 0 && c.legs.bad.length === 0 && c.corridor < 9 && c.ground > 0.5, JSON.stringify(c));
}

// ---- the cameras over the huge jump, portrait and landscape: from behind (the jump's camera, out to the side),
// his car on the screen with nothing in front of it every frame he is in the air; and from behind and from his
// seat, where he will come down on the screen with nothing in front of it for the last second and a half before
// he does. Cast against everything of the track (the channel, its clips, legs, rollers, rings, signs, gantries,
// props, the tower, the net) but the toy cars.
async function jumpCamChecks(page, check) {
  await page.evaluate(jumpInstall);
  const cams = {};
  for (const [vw, vh] of [[820, 1180], [1180, 820]]) {
    await page.setViewportSize({ width: vw, height: vh });
    cams[`${vw}x${vh}`] = await page.evaluate(() => window.__tk.quiet(() => {
      window.dispatchEvent(new Event("resize"));
      const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, cam = L.camera, out = {};
      const H = tk.huge();
      tk.boardAs("car");
      const k0 = st.speedStep, n = L.spdStepsFor("car").length;
      const carMeshes = new Set(); for (const c of T.cars) c.mesh.traverse(o => carMeshes.add(o));
      // (round 2) the world matrices of what is cast against: with the page not rendering, nothing updates them, and a
      // ring nobody had updated sat at the world's origin -- this check then saw it only when an earlier check
      // (the clearance check's ring test) had happened to update it: order-dependent, found by mutant m6
      T.g.updateMatrixWorld(true);
      const occ = T.g.children.filter(o => !carMeshes.has(o) && !o.isLine);
      const rc = new THREE.Raycaster(), P = new THREE.Vector3(), D = new THREE.Vector3(), Rt = new THREE.Vector3(), B = new THREE.Box3();
      const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      const onScreen = v => { P.copy(v).project(cam); return Math.abs(P.x) < 0.95 && Math.abs(P.y) < 0.95 && P.z < 1; };
      let lastHit = null;
      const seen = (v, slack, extra) => { D.copy(v).sub(cam.position); const d = D.length(); rc.set(cam.position, D.normalize()); rc.far = d;
        const h = rc.intersectObjects(extra ? occ.concat(extra) : occ, true).find(x => !x.object.isLine && vis(x.object));
        lastHit = h ? (h.object.geometry ? h.object.geometry.type : h.object.type) + (h.object.isInstancedMesh ? "[inst]" : "") + (T.rings.includes(h.object) ? "#ring" + T.rings.indexOf(h.object) : "") : null; return !h || h.distance > d - slack; };
      // (round 3) the screen as he sees it: every button up now, by its real rectangle, and the dash along the bottom
      const rects = () => { const R = [];
        for (const id of Object.keys(L.BUTTONS)) { const e = document.getElementById(id); if (!e || e.classList.contains("hidden")) continue;
          const b = e.getBoundingClientRect(); if (b.width > 2 && b.height > 2 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden") R.push({ id, l: b.left, r: b.right, t: b.top, b: b.bottom }); }
        return R; };
      const dash = document.getElementById("dash"), dashTop = dash ? dash.getBoundingClientRect().top : innerHeight;
      // his car's box on the screen, in pixels: the model's own box (measured once, the model at rest at the origin),
      // its eight corners carried where the model is drawn and projected -- a world-aligned box round a car pitched
      // up 60 degrees would be half again its size
      let LB = null;
      const carBox = () => { const m = L.vehicleModel;
        if (!LB) { const p0 = m.position.clone(), q0 = m.quaternion.clone(); m.position.set(0, 0, 0); m.quaternion.identity(); m.updateMatrixWorld(true);
          LB = new THREE.Box3().setFromObject(m); m.position.copy(p0); m.quaternion.copy(q0); }
        m.updateMatrixWorld(true);
        let l = 1e9, r = -1e9, t = 1e9, bt = -1e9;
        for (const x of [LB.min.x, LB.max.x]) for (const y of [LB.min.y, LB.max.y]) for (const z of [LB.min.z, LB.max.z]) {
          P.set(x, y, z).applyMatrix4(m.matrixWorld).project(cam); const px = (P.x + 1) / 2 * innerWidth, py = (1 - P.y) / 2 * innerHeight;
          l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); bt = Math.max(bt, py); }
        return { l, r, t, b: bt }; };
      // (round 5) the rail camera's own framing, measured: settled on level rollers (the far end of the landing), from
      // behind, how far below the dash's top edge his box's lowest projected corner sits -- the camera's steady state
      L.api.setView(true); tk.at(H.land, T.segs[H.land].len - 30, 0);
      for (let i = 0; i < 90; i++) { tk.finger(false); tk.frame(); }
      cam.updateMatrixWorld(true); out.restLow = Math.max(0, Math.round(carBox().b - dashTop));
      for (const k of [0, n - 1]) for (const from of ["feed", "lap"]) for (const chase of [true, false]) {
        st.speedStep = k; L.api.setView(chase);
        const start = from === "lap" ? ["deck", 0, 0] : [H.feed.seg, H.feed.s, 0], steer = from === "lap" ? H.way : 0;
        const pre = tk.fly(...start, true, false, H.lip, steer);              // where and when he comes down
        const key = (chase ? "chase:" : "seat:") + from + ":" + k;
        if (!pre.td) { out[key] = { noFlight: true }; continue; }
        const td = new THREE.Vector3(pre.td.x, pre.td.y + 2, pre.td.z);       // the ramp where he comes down, over its walls
        tk.at(...start);
        const btn = rects();
        const r = { air: 0, carOff: 0, carHidden: 0, takeoff: 0, last: 0, landOff: 0, landHidden: 0, worst: null, hidBy: null,
                    boxOut: 0, underBtn: 0, btnIds: [], maxCx: 0, maxRoll: 0, post: 0, bonnet: 0 };
        for (let f = 0; f < 60 * 200; f++) {
          tk.finger(true, T.seg === "deck" ? 0 : steer); tk.frame();
          const mine = T.air && T.air.kind === "gap" && T.air.to === H.land;
          if (!mine) {
            if (r.air && !T.air) {
              // (round 5) and for 2 s after he lands, from behind: the whole car on the screen, clear of every button
              if (chase) { cam.updateMatrixWorld(true); const bx = carBox();
                if (r.post >= 60) r.climbLow = Math.max(r.climbLow || 0, Math.round(bx.b - dashTop));   // after 1 s: measured, printed, queued
                else if (bx.l < 0 || bx.r > innerWidth || bx.t < 0 || bx.b > dashTop) { r.postOut = (r.postOut || 0) + 1; r.postAt = r.postAt || { f: r.post, l: Math.round(bx.l), r: Math.round(bx.r), t: Math.round(bx.t), b: Math.round(bx.b), dash: Math.round(dashTop) }; }
                if (r.post < 60) for (const q of btn) if (bx.l < q.r && bx.r > q.l && bx.t < q.b && bx.b > q.t) { r.postBtn = (r.postBtn || 0) + 1; break; } }
              if (++r.post >= 120) break;
            }
            continue;
          }
          cam.updateMatrixWorld(true); r.air++;
          const fail = [];
          // the horizon, both views: how far the camera is rolled off level
          Rt.set(1, 0, 0).applyQuaternion(cam.quaternion); const roll = Math.abs(Math.asin(Math.max(-1, Math.min(1, Rt.y)))) * 180 / Math.PI;
          r.maxRoll = Math.max(r.maxRoll, +roll.toFixed(1)); if (roll > 5) fail.push("roll");
          // his car is five points -- its middle, nose, tail, roof and underside: hidden when every one is; frames with any
          // point behind something are counted and held to five (the camera rides inside his ring as he flies through it:
          // from outside, its near side swept across the whole car for 6-7 frames -- the first placement, refused)
          if (chase) { const Tp = L.tkPose.T, c0 = new THREE.Vector3(L.tkPose.x, L.tkPose.y + 1, L.tkPose.z);
            const pts = [c0, c0.clone().addScaledVector(Tp, 2.2), c0.clone().addScaledVector(Tp, -2.2), c0.clone().setY(c0.y + 1), c0.clone().setY(c0.y - 0.7)];
            if (!onScreen(c0)) { r.carOff++; fail.push("carOff"); }
            else { const hidPts = pts.map(p => !seen(p, 2)), hid = hidPts.filter(Boolean).length; if (hid) r.strip = (r.strip || 0) + 1;
              if (hidPts[0]) r.old = (r.old || 0) + 1;          // the old views' rule (v233's loop check): his middle, one ray
              if (hid >= 3) r.mid = (r.mid || 0) + 1;
              if (hid === pts.length) { if (T.air.t < 0.25) r.takeoff++; else { r.carHidden++; fail.push("carHidden"); r.hidBy = r.hidBy || lastHit;
                if (!r.hidAt) { const rg = T.rings[T.rings.length - 1]; r.hidAt = { by: lastHit, t: +T.air.t.toFixed(2), cam: [cam.position.x - rg.position.x, cam.position.y - rg.position.y, cam.position.z - rg.position.z].map(v => +v.toFixed(1)), car: [L.tkPose.x - rg.position.x, L.tkPose.y - rg.position.y, L.tkPose.z - rg.position.z].map(v => +v.toFixed(1)) }; } } } }
            // (round 3) the whole car on the screen, above the dash, clear of every button, and centre or left of it
            const bx = carBox();
            if (bx.l < 0 || bx.r > innerWidth || bx.t < 0 || bx.b > dashTop) { r.boxOut++; fail.push("boxOut"); r.outAt = r.outAt || { t: +T.air.t.toFixed(2), l: Math.round(bx.l), r: Math.round(bx.r), t0: Math.round(bx.t), b: Math.round(bx.b) }; }
            for (const q of btn) if (bx.l < q.r && bx.r > q.l && bx.t < q.b && bx.b > q.t) { r.underBtn++; if (!r.btnIds.includes(q.id)) r.btnIds.push(q.id); fail.push("under:" + q.id); r.btnAt = r.btnAt || { t: +T.air.t.toFixed(2), l: Math.round(bx.l), r: Math.round(bx.r), t0: Math.round(bx.t), b: Math.round(bx.b) }; break; }
            r.maxCx = Math.max(r.maxCx, +(((bx.l + bx.r) / 2) / innerWidth).toFixed(2)); }
          if (T.air.t > pre.air - 1.5 && T.air.t < pre.air - 0.3) { r.last++;
            if (!onScreen(td)) { r.landOff++; fail.push("landOff"); } else if (!seen(td, 3)) { r.landHidden++; fail.push("landHidden"); r.hidBy = r.hidBy || lastHit; }
            // (round 5) from the seat, his own cabin too: where he comes down goes under the bonnet before he gets there --
            // measured: the earliest it does, as time before touchdown, held to SEAT_BONNET_S
            else if (!chase && !seen(td, 3, [L.car.cabin])) r.bonnet = Math.max(r.bonnet, +(pre.air - T.air.t).toFixed(2)); }
          if (fail.length && !r.worst) r.worst = { t: +T.air.t.toFixed(2), fail };
        }
        tk.finger(false);
        out[key] = r;
      }
      out.restLow = { restLow: out.restLow };
      tk.finger(false); st.speedStep = k0; L.api.setView(true);
      return out;
    }));
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  const restLow = Object.fromEntries(Object.entries(cams).map(([v, o]) => [v, o.restLow.restLow]));
  for (const o of Object.values(cams)) delete o.restLow;
  const rows = Object.entries(cams).flatMap(([v, o]) => Object.entries(o).map(([k, r]) => ({ v, k, ...r })));
  const ch = rows.filter(r => r.k.startsWith("chase"));
  const seatB = Math.max(...rows.filter(r => r.k.startsWith("seat")).map(r => r.bonnet || 0));
  const bad = rows.filter(r => r.noFlight || r.air < 120 || r.last < 40 || r.carOff || r.carHidden || r.landOff || r.landHidden || r.takeoff > 5 || (r.strip || 0) > 5 ||
    r.post < 120 || r.postOut || r.postBtn || (r.bonnet || 0) > SEAT_BONNET_S ||
    r.boxOut || r.underBtn || r.maxRoll > 5 || (r.k.startsWith("chase") && r.maxCx > 0.6));
  check(`track (v234): over the huge jump -- from a lap held left and from its rollers, slowest and fastest step, portrait and landscape -- from behind his whole car is on the screen every frame he is in the air, above the dash, clear of every button's rectangle and centre or left of it (its middle at most ${Math.max(...ch.map(r => r.maxCx))} of the width), with nothing in front of it (any point of it behind something: ${ch.map(r => r.strip || 0).join("/")} frames; by the old views' rule -- his middle, one ray -- ${ch.map(r => r.old || 0).join("/")}); the horizon within 5 degrees of level, from behind and from his seat (at most ${Math.max(...rows.map(r => r.maxRoll))}); for 1 s after he lands the whole car still on the screen, above the dash and clear of every button (on level rollers the rail camera's steady framing has his box wholly above the dash -- ${JSON.stringify(restLow)} px under it; in the next second, on the climb out, its lowest corner dips up to ${Math.max(...ch.map(r => r.climbLow || 0))} px under the dash -- measured, queued); and the ramp where he comes down on the screen and in sight from 1.5 s before -- from behind until it is under his wheels (0.3 s before), from his seat too, his own cabin cast as well (under the bonnet only in the last 0.3 s, which is not judged: earliest found ${seatB} s) (${rows.length} flights, ${rows.map(r => r.air).join("/")} frames)`,
    rows.length === 16 && bad.length === 0, JSON.stringify(bad.slice(0, 6)));
}

// ---- (round 5) TOUCHDOWN: he lands ON the deck. Every frame from the last second of the flight to half a second
// after he comes down, the lowest corner of his drawn car is no more than 0.25 m below the deck under it -- on the
// huge jump from a lap held left and from its rollers, every step, in every car; and his drawn car turns from his
// flight to the deck's slope by at most 15 degrees in the frame he lands. The three older jumps' numbers are printed
// (their landing is v233's, unchanged: see the pin below).
async function jumpTouchChecks(page, check) {
  await page.evaluate(jumpInstall);
  const t = await page.evaluate(() => window.__tk.quiet(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = { huge: [], old: {} };
    const H = tk.huge(), n = L.spdStepsFor("car").length;
    const ride = (start, steer, lip, land) => {
      tk.at(...start); let worst = 1e9, rail = 1e9, inAir = false, after = -1, snap = null, prevF = null, prevAirT = 0, done = false;
      for (let f = 0; f < 60 * 200 && !done; f++) {
        tk.finger(true, T.seg === "deck" ? 0 : steer); tk.frame();
        const mine = T.air && T.air.kind === "gap" && T.seg === lip;
        if (mine) { inAir = true; prevAirT = T.air.t; if (T.air.vy < 0) { worst = Math.min(worst, tk.sink(land)); } prevF = tk.drawnFwd(); continue; }
        if (inAir && after < 0 && !T.air) { after = 0; snap = +(prevF.angleTo(tk.drawnFwd()) * 180 / Math.PI).toFixed(1); }
        if (after >= 0) { rail = Math.min(rail, tk.sink(land)); if (++after > 30) done = true; }
        if (T.bang) done = true;
      }
      return { sink: +worst.toFixed(2), rail: +rail.toFixed(2), snap, landed: after >= 0 };
    };
    out.rest = {};
    for (const veh of ["car", "cybertruck", "corvette"]) {
      tk.boardAs(veh); L.api.setView(true); const k0 = st.speedStep;
      // how far his drawn car sits below the deck at rest on the level (the model's own box against the track he is on)
      tk.at(H.land, T.segs[H.land].len - 30, 0); for (let i = 0; i < 30; i++) { tk.finger(false); tk.frame(); } out.rest[veh] = +tk.sink(H.land).toFixed(2);
      for (let k = 0; k < n; k++) { st.speedStep = k;
        out.huge.push({ veh, k, from: "lap", ...ride(["deck", 0, 0], H.way, H.lip, H.land) });
        out.huge.push({ veh, k, from: "feed", ...ride([H.feed.seg, H.feed.s, 0], 0, H.lip, H.land) }); }
      st.speedStep = k0;
    }
    tk.boardAs("car"); L.api.setView(true); const k0 = st.speedStep;
    for (const id of ["B_stunt", "C_jump", "D_jump"]) for (const k of [0, n - 1]) { st.speedStep = k;
      const f = id === "B_stunt" ? { seg: "main1", s: tk.sOf("main1", "booster") - 2 } : L.tkRetryFor(id + ":0", T.segs[id + ":0"].len);
      out.old[id + ":" + k] = ride([f.seg, f.s, 0], 1, id + ":0", id + ":1"); }
    st.speedStep = k0;
    out.lblog = tk._LBlog;
    return out;
  }));
  console.log("TRACK TOUCHDOWN BOX " + JSON.stringify(t.lblog));
  // in the air: his drawn car at most 0.25 m into the deck; on the rail from the moment he lands: no deeper than that car
  // sits on level track (the model's own wheels and sills -- `rest`) plus 0.25 (a stiff car on the landing's curve)
  const worst = Math.min(...t.huge.map(r => r.sink)), snap = Math.max(...t.huge.map(r => r.snap || 0));
  const railBad = t.huge.filter(r => r.rail < t.rest[r.veh] - 0.25), railW = Math.min(...t.huge.map(r => +(r.rail - t.rest[r.veh]).toFixed(2)));
  console.log("TRACK TOUCHDOWN (older jumps, unchanged, printed): " + JSON.stringify(t.old));
  console.log("TRACK TOUCHDOWN (the huge jump): " + JSON.stringify(t.huge.map(r => [r.veh, r.k, r.from, r.sink, r.rail, r.snap])) + " resting: " + JSON.stringify(t.rest));
  check(`track (v234): he lands ON the huge jump's deck -- coming down, his drawn car at most 0.25 m below the deck under it (worst ${worst} m); landed, no deeper than the car sits on level track plus 0.25 (worst ${railW} m past that; at rest ${JSON.stringify(t.rest)}); and turning at most 15 degrees in the frame he lands (worst ${snap}), from a lap held left and from its rollers, every step, every car (${t.huge.length} flights)`,
    t.huge.length === 30 && t.huge.every(r => r.landed && r.sink >= -0.25 && r.snap !== null && r.snap <= 15) && railBad.length === 0, JSON.stringify(t.huge.filter(r => !(r.landed && r.sink >= -0.25 && r.snap <= 15) || r.rail < t.rest[r.veh] - 0.25).slice(0, 4)));
}

// ---- (round 5) THE OLDER JUMPS' CAMERA IS v233's: a per-frame signature -- the chase camera's position every 15
// frames from 2 s on its rollers (the camera settled) to half a second after he lands, and the frame he lands, where
// and how fast -- over the gap, middle and big jumps, held right, slowest and fastest step, against OLDJUMP_V233,
// measured on v233 as it stood (the stated pin; OLDJUMP_PRINT=1 prints what this tree gives)
function oldJumpSig() {
  const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, cam = L.camera, out = {};
  tk.boardAs("car"); L.api.setView(true); const k0 = st.speedStep, n = L.spdStepsFor("car").length;
  for (const id of ["B_stunt", "C_jump", "D_jump"]) for (const k of [0, n - 1]) {
    st.speedStep = k;
    const f = id === "B_stunt" ? { seg: "main1", s: tk.sOf("main1", "booster") - 2 } : L.tkRetryFor(id + ":0", T.segs[id + ":0"].len);
    tk.at(f.seg, f.s, 0);
    const sig = []; let flew = false, landF = -1, land = null;
    for (let i = 0; i < 60 * 30; i++) {
      tk.finger(true, 1); tk.frame();
      if (T.air) flew = true;
      if (flew && !T.air && landF < 0) { landF = i; land = [T.seg, +T.s.toFixed(2), +T.v.toFixed(2)]; }
      if (i >= 120 && i % 15 === 0) sig.push([cam.position.x, cam.position.y, cam.position.z].map(v => +v.toFixed(2)));
      if (landF >= 0 && i > landF + 30) break;
    }
    out[id + ":" + k] = { landF, land, sig };
  }
  tk.finger(false); st.speedStep = k0;
  return out;
}
async function oldJumpCamCheck(page, check) {
  await page.evaluate(jumpInstall);
  const now = await page.evaluate(oldJumpSig);
  if (process.env.OLDJUMP_PRINT) console.log("OLDJUMP " + JSON.stringify(now));
  const bad = [];
  for (const [k, was] of Object.entries(OLDJUMP_V233)) { const n = now[k];
    if (!n || n.landF !== was.landF || JSON.stringify(n.land) !== JSON.stringify(was.land) || n.sig.length !== was.sig.length) { bad.push({ k, was: was.landF, now: n && n.landF }); continue; }
    let m = 0; for (let i = 0; i < was.sig.length; i++) for (let j = 0; j < 3; j++) m = Math.max(m, Math.abs(was.sig[i][j] - n.sig[i][j]));
    if (m > 0.01) bad.push({ k, maxDiff: m }); }
  check(`track (v234): the gap, middle and big jumps are v233's -- the frame he lands, where and how fast, and the chase camera every 15 frames from his rollers to half a second after, held right, slowest and fastest step (${Object.keys(OLDJUMP_V233).length} flights against the pin measured on v233)`,
    Object.keys(OLDJUMP_V233).length === 6 && bad.length === 0, JSON.stringify(bad.slice(0, 4)));
}

// ---- (round 3) FINGER OFF AFTER THE FLIGHT: nothing is ever stuck. (i) the finger off from the moment he leaves the
// lip, at every step: he comes down, the rollers on the climb throw him on, and he is over the sofa -- never left
// swinging in the landing's valley; (ii) at rest at the bottom of that valley, the finger put down at the slowest step:
// over the sofa; (iii) where a short fall brings him back (2 m before the jump's rollers, at rest): finger off he stays
// there, and the finger down from exactly there flies it and lands
async function jumpAfterChecks(page, check) {
  await page.evaluate(jumpInstall);
  const a = await page.evaluate(() => window.__tk.quiet(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = { off: {}, valley: null, retry: null };
    const H = tk.huge(), humpEnd = tk.endOf("main2", "hump");
    tk.boardAs("car"); L.api.setView(true);
    const k0 = st.speedStep, n = L.spdStepsFor("car").length;
    const over = () => T.seg === "main2" && T.s > humpEnd;
    for (let k = 0; k < n; k++) {
      st.speedStep = k; tk.at(H.feed.seg, H.feed.s, 0);
      let flew = false, f = 0, back = 0, lastV = 1;
      for (; f < 60 * 90 && !over(); f++) { if (T.air) flew = true; tk.finger(!flew, 0); tk.frame(); if (T.v < 0 && lastV >= 0) back++; lastV = T.v; if (T.bang) break; }
      out.off[k] = { flew, over: over(), secs: +(f / 60).toFixed(1), rolledBack: back, bang: !!T.bang };
    }
    // the bottom of the valley: the lowest point of its landing piece
    const Q = T.segs[H.land], low = Q.S.reduce((m, q) => q.y < m.y ? q : m);
    st.speedStep = 0; tk.at(H.land, low.s, 0);
    let f = 0; for (; f < 60 * 60 && !over(); f++) { tk.finger(true, 0); tk.frame(); }
    out.valley = { s: +low.s.toFixed(1), over: over(), secs: +(f / 60).toFixed(1) };
    // where a short fall brings him back
    const R = H.runStart; tk.at(R.seg, R.s, 0);
    for (let i = 0; i < 60 * 5; i++) { tk.finger(false); tk.frame(); }
    const stayed = T.seg === R.seg && Math.abs(T.s - R.s) < 0.05 && Math.abs(T.v) < 0.05;
    const r = tk.fly(R.seg, R.s, 0, true); delete r.pts;
    out.retry = { stayed, lip: r.lip, land: r.land, landed: r.landed, crashes: r.crashes };
    st.speedStep = k0; tk.finger(false);
    return out;
  }));
  check(`track (v234): finger off from the moment he leaves the huge jump's lip, at every speed step, he comes down and is carried on over the sofa -- never left swinging in the landing's valley (${Object.values(a.off).map(o => o.secs + " s").join(", ")}); at rest at the valley's bottom, the finger down at the slowest step takes him over the sofa (${a.valley.secs} s); and where a short fall brings him back, finger off he stays at rest and the finger down from there flies it and lands`,
    Object.keys(a.off).length === 5 && Object.values(a.off).every(o => o.flew && o.over && !o.bang) && a.valley.over && a.retry.stayed && a.retry.lip && a.retry.land && a.retry.landed === 1 && a.retry.crashes === 0, JSON.stringify(a));
}

// ---- (v234 round 6) NEVER LEFT SWINGING IN THE LANDING'S VALLEY. From the huge jump's landing to the top of the sofa's
// climb, at every 6 m along it and every speed step, he is put where a held-left lap brings him, at the speed it brings
// him there (one reference flight per step, finger down), and the finger comes off: (a) off for good -- within
// VALLEY.secs he is carried over the sofa or comes to rest, his direction reversing at most VALLEY.reversals times, and
// never swinging (no reversal after VALLEY.settle s); (b) off for each allowance length (a tap under liftGrace, just
// over it, 1 s, 3 s) and down again wherever he then is -- over the sofa within VALLEY.secs.
const VALLEY = { secs: 40, reversals: 2, settle: 25, step: 6, lifts: [0.3, 0.5, 1, 3] };
async function jumpValleyChecks(page, check) {
  await page.evaluate(jumpInstall);
  const a = await page.evaluate((VALLEY) => window.__tk.quiet(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = { rows: [], ref: {} };
    const H = tk.huge(), humpS = tk.sOf("main2", "hump"), humpEnd = tk.endOf("main2", "hump");
    const Q2 = T.segs.main2, top = Q2.S.filter(q => q.s >= humpS && q.s <= humpEnd).reduce((m, q) => q.y > m.y ? q : m);
    tk.boardAs("car"); L.api.setView(true);
    const k0 = st.speedStep, n = L.spdStepsFor("car").length;
    const over = () => T.seg !== H.land && !(T.seg === "main2" && T.s <= top.s + 2) && !T.segs[T.seg].def.id.startsWith(H.seg);
    // the stretch: the landing piece from its start, then main2 to the sofa's top
    const pts = [];
    for (let s = 0; s < T.segs[H.land].len - 1; s += VALLEY.step) pts.push([H.land, s]);
    for (let s = 0; s <= top.s; s += VALLEY.step) pts.push(["main2", s]);
    for (let k = 0; k < n; k++) {
      st.speedStep = k;
      // the reference: from its feed, finger down, his speed as he crosses each point
      const ref = {}; tk.at(H.feed.seg, H.feed.s, 0);
      for (let f = 0; f < 60 * 60 && !(T.seg === "main2" && T.s > top.s); f++) { tk.finger(true, 0); tk.frame();
        for (const [sg, s] of pts) { const key = sg + ":" + s; if (!(key in ref) && T.seg === sg && T.s >= s && !T.air) ref[key] = T.v; } }
      out.ref[k] = ref;
      // at the speed the lap brings him, and stopped there (a finger that held him back, a slow step's crawl up the sofa)
      for (const [sg, s] of pts) for (const still of [false, true]) {
        const key = sg + ":" + s; if (!(key in ref)) { out.rows.push({ k, at: key, noRef: true }); continue; }
        const v0 = still ? 0 : ref[key];
        // (a) off for good
        tk.at(sg, s, v0); let rev = 0, lastRev = 0, lastSign = 0, f = 0, rest = 0, done = null;
        for (; f < 60 * VALLEY.secs; f++) { tk.finger(false); tk.frame();
          if (T.bang || T.air) { done = T.bang ? "bang" : "air"; break; }
          const sg2 = Math.abs(T.v) > 0.05 ? Math.sign(T.v) : 0; if (sg2 && lastSign && sg2 !== lastSign) { rev++; lastRev = f / 60; } if (sg2) lastSign = sg2;
          if (over()) { done = "over"; break; }
          rest = Math.abs(T.v) < 0.05 ? rest + 1 : 0; if (rest >= 120) { done = "rest"; break; } }
        const row = { k, at: key, v: +v0.toFixed(1), off: { done, secs: +(f / 60).toFixed(1), rolledBack: rev, lastRev: +lastRev.toFixed(1), seg: T.seg, s: +T.s.toFixed(1) } };
        // (b) off for each allowance length, then down again
        row.lifts = VALLEY.lifts.map(len => {
          tk.at(sg, s, v0); let g = 0, ok = false;
          for (; g < 60 * VALLEY.secs; g++) { tk.finger(g >= len * 60, 0); tk.frame(); if (T.bang || T.air) break; if (T.seg === "main2" && T.s > top.s + 2) { ok = true; break; } }
          return ok ? +(g / 60).toFixed(1) : null; });
        out.rows.push(row);
      }
    }
    st.speedStep = k0; tk.finger(false);
    return out;
  }), VALLEY);
  const rows = a.rows, offBad = rows.filter(r => r.noRef || !r.off || !["over", "rest"].includes(r.off.done) || r.off.rolledBack > VALLEY.reversals || (r.off.rolledBack && r.off.lastRev > VALLEY.settle));
  const liftBad = rows.filter(r => r.lifts && r.lifts.some(x => x === null));
  const ok = rows.filter(r => r.off);
  if (process.env.VALLEY_ROWS) console.log("VALLEY_ROWS " + JSON.stringify(rows));
  check(`track (v234): never left swinging in the huge jump's landing valley -- the finger lifted anywhere from its landing to the top of the sofa's climb (every ${VALLEY.step} m, every speed step, at the speed a held-left lap brings him there and stopped there: ${rows.length} cases): off for good, he is carried over the sofa or comes to rest within ${VALLEY.secs} s (longest ${Math.max(...ok.map(r => r.off.secs))} s; over ${ok.filter(r => r.off.done === "over").length}, at rest ${ok.filter(r => r.off.done === "rest").length}), his direction reversing at most ${VALLEY.reversals} times (most ${Math.max(...ok.map(r => r.off.rolledBack))}) and never after ${VALLEY.settle} s; and off for ${VALLEY.lifts.join(", ")} s then down again wherever he is, over the sofa (longest ${Math.max(...ok.flatMap(r => r.lifts.filter(x => x !== null)))} s)`,
    rows.length >= 5 * 30 && offBad.length === 0 && liftBad.length === 0, JSON.stringify({ off: offBad.slice(0, 5), lifts: liftBad.slice(0, 3) }));
}

// ---- the toy cars go straight on: they never take the huge jump (held left at fork B), in a minute and a half of
// running the course; and where its way rejoins, right behind one of them, at speed, finger down: never a bang
async function jumpCarChecks(page, check) {
  await page.evaluate(jumpInstall);
  const t = await page.evaluate(() => window.__tk.quiet(() => {
    const tk = window.__tk, L = window.__lp, T = L.trk, out = { onIt: 0 };
    const H = tk.huge(), own = new Set(T.order.filter(p => p.def.id === H.seg).map(p => p.id));
    // him off the track, on the motorway: the cars run the course on their own (on the start deck they would wait for him)
    L.trackReset(); L.api.setVehicle("car"); L.api.spawnAt(0, 0); tk.finger(false);
    const seen = new Set();
    for (let i = 0; i < 60 * 120; i++) { L.update(1 / 60); for (const c of T.cars) { seen.add(c.seg); if (own.has(c.seg)) out.onIt++; } }
    out.reachedMain2 = seen.has("main2") && seen.has("B_safe");
    tk.boardAs("car"); L.api.setView(true);
    const last = T.order.filter(p => p.def.id === H.seg).pop(), c = T.cars[0], keep = { seg: c.seg, s: c.s, gone: c.gone };
    const f0 = tk.flags(), n0 = L.flags.trackCarNudges || 0;
    c.seg = "B_safe"; c.s = T.segs.B_safe.len - 1; c.gone = 0; c.mesh.visible = true;
    tk.at(last.id, last.len - 1.5, 44);
    for (let f = 0; f < 60 * 3; f++) { tk.finger(true, 0); tk.frame(); }
    tk.finger(false);
    out.rejoin = { crashes: tk.flags().crashes - f0.crashes, nudges: (L.flags.trackCarNudges || 0) - n0 };
    Object.assign(c, keep); c.mesh.visible = c.gone <= 0;
    return out;
  }));
  check("track (v234): the toy cars go straight on and never take the huge jump; and where its way rejoins right behind one of them, at speed, finger down, it is nudged on ahead -- never a bang",
    t.onIt === 0 && t.reachedMain2 && t.rejoin.crashes === 0 && t.rejoin.nudges > 0, JSON.stringify(t));
}

// ---- the frame in the air over the huge jump (from behind, its camera out to the side, the ring and the landing
// in view), against a plain motorway frame -- SwiftShader: calls and tris are the iPad proxy, ms only a bound
async function jumpPerf(page, check) {
  await page.evaluate(jumpInstall);
  const perf = await page.evaluate(() => window.__tk.quiet(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, r = L.renderer;
    const measure = () => {
      L.noRender = false; r.info.autoReset = false;
      const ms = []; let calls = 0, tris = 0;
      for (let i = 0; i < 24; i++) {
        r.info.reset();
        const q = window.__rafQueue.splice(0), t1 = performance.now();
        if (q.length) q[q.length - 1](window.__simTime += 1000 / 60);
        r.getContext().finish();
        ms.push(performance.now() - t1); calls = r.info.render.calls; tris = r.info.render.triangles;
      }
      L.noRender = true; r.info.autoReset = true;
      ms.sort((a, b) => a - b);
      return { ms: +ms[12].toFixed(1), calls, tris };
    };
    const H = tk.huge();
    tk.boardAs("car"); L.api.setView(true);
    tk.at(H.feed.seg, H.feed.s, 0);
    for (let i = 0; i < 60 * 30 && !(T.air && T.air.t > 1.6); i++) { tk.finger(true, 0); tk.frame(); }
    tk.finger(false);
    const A = T.air ? { ...T.air } : null;
    const air = A ? measure() : null;           // the frames run on in the air: it is the flight that is measured
    L.trackReset(); L.api.setVehicle("car"); L.api.spawnAt(0, 0);
    for (let i = 0; i < 60; i++) L.update(1 / 60);
    const road = measure();
    return { air, road };
  }));
  console.log("TRACK HUGE JUMP FRAME (SwiftShader: calls/tris are the iPad proxy, ms only a bound): " + JSON.stringify(perf));
  check("track (v234): the frame in the air over the huge jump costs no more than a plain motorway frame and a handful of draw calls (SwiftShader proxy)",
    !!perf.air && perf.air.calls <= perf.road.calls + 40 && perf.air.tris <= perf.road.tris * 1.6 + 60000, JSON.stringify(perf));
}

module.exports = async function trackChecks({ newPage, check }) {
  const { page, errors } = await newPage(1024, 768);
  await page.evaluate(install);
  const boarded = await page.evaluate(() => window.__tk.board());
  check("track: from the end of its road, the lift takes the car up the back of the tower on to the start deck", boarded);

  // ---- 1. a held finger, hands-off at the forks
  const held = await page.evaluate(runFrom, [0, 150]);
  check("track: a finger held from the tower completes the run -- drop, banked turn, loop, corkscrew fork, booster, gap fork, sofa, spiral, the two three-way forks straight on, triple loop, ski-jump -- lands in the net and is thrown back up to the tower, with no bang",
    held.net === 1 && held.runs === 1 && held.crashes === 0 && held.peels === 0 && held.backOnDeck &&
    held.forks["deck:safe"] === 1 && held.forks["main0:safe"] === 1 && held.forks["main1:safe"] === 1 &&
    held.forks["main2:safe"] === 1 && held.forks["main3:safe"] === 1, JSON.stringify(held));

  // ---- 2. both forks by a held FULL steer; a steer short of full goes safe
  const right = await page.evaluate(runFrom, [1, 150]);
  check("track: every fork by a FULL steer held right through the approach -- the double corkscrew and all three jumps (each landed), and still into the net",
    right.forks["main0:stunt"] === 1 && right.forks["main1:stunt"] === 1 && right.forks["main2:stunt"] === 1 && right.forks["main3:stunt"] === 1 &&
    right.gaps === 3 && right.net === 1 && right.crashes === 0, JSON.stringify(right));
  const light = await page.evaluate(runFrom, [0.55, 150]);
  const left = await page.evaluate(runFrom, [-1, 150]);
  // (v234) fork B is three-way now: fork A is the one two-way fork, where a held left is still the safe way
  check("track: a steer short of full is straight on at every fork, and a held left is the safe way at the two-way fork (the city's turn rule: only a full steer held is a choice)",
    ["main0", "main1", "main2", "main3"].every(k => light.forks[k + ":safe"] === 1) && left.forks["main0:safe"] === 1 &&
    light.net === 1 && left.net === 1 && light.gaps === 0, JSON.stringify({ light, left }));
  check("track: at the three-way forks a FULL steer held LEFT is the third way each time -- the huge jump (v234, landed), the loop by the lamp and the tall loop -- with no fall, and into the net",
    left.forks["main1:left"] === 1 && left.forks["main2:left"] === 1 && left.forks["main3:left"] === 1 && left.gaps === 1 && left.peels === 0 && left.crashes === 0 && left.net === 1, JSON.stringify(left));

  // ---- 2b. THE WAY OFF: the exit lane off the start deck. A full steer held
  // right through the deck takes it, down beside the tower and on to the road
  // back; hands-off, a light steer or a held left stays on the track.
  const stay = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, T = L.trk, out = {};
    for (const [k, st] of [["handsOff", 0], ["light", 0.55], ["left", -1]]) {
      tk.at("deck", 0, 0);
      const f0 = (L.flags.trackForks || {})["deck:safe"] || 0;
      for (let i = 0; i < 60 * 6 && T.seg === "deck"; i++) { tk.finger(true, st); tk.frame(); }
      tk.finger(false);
      out[k] = { stayed: T.on && T.seg === "main0", counted: ((L.flags.trackForks || {})["deck:safe"] || 0) - f0 };
    }
    return out;
  });
  check("track: hands-off, a light steer or a held left goes past the exit lane and on round the track",
    stay.handsOff.stayed && stay.light.stayed && stay.left.stayed, JSON.stringify(stay));
  const off = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, back = T.back;
    tk.at("deck", 0, 0);
    const c0 = L.flags.carCrashes || 0, l0 = L.flags.trackLeaves || 0;
    let tookLane = false, left = false, merged = false, f = 0, onBack = false, bang = null;
    const h0 = { ...(L.flags.solidHits || {}) }, t0 = L.flags.hwyTrafficHit || 0;
    for (; f < 60 * 90 && !merged; f++) {
      // a full steer right through the deck, then hands-off
      tk.finger(true, T.on && T.seg === "deck" ? 1 : 0);
      L.update(1 / 60);
      if (T.on && T.seg === "exit") tookLane = true;
      // what it was, if anything went bang: for the log, never for the verdict
      if (!bang && (L.flags.carCrashes || 0) > c0) {
        const h = L.flags.solidHits || {}, d = {};
        for (const k in h) if (h[k] !== (h0[k] || 0)) d[k] = h[k] - (h0[k] || 0);
        bang = { t: +(f / 60).toFixed(1), x: Math.round(st.x), z: Math.round(st.z), y: Math.round(st.y), v: Math.round(st.speed), onTrack: !!T.on, seg: T.seg,
                 solid: d, traffic: (L.flags.hwyTrafficHit || 0) - t0, spur: !!L.car.spurRec };
      }
      if (!T.on && (L.flags.trackLeaves || 0) > l0) left = true;
      if (left && L.car.spurRec === back) onBack = true;
      const n = L.hwyNearest(st.x, st.z);
      if (left && Math.abs(n.lateral) < L.highway.halfW - 2 && Math.sign(n.lateral) === T.exit.side &&
          Math.abs(L.wrapPi(st.heading - Math.atan2(-n.fx * (T.exit.side > 0 ? 1 : -1), -n.fz * (T.exit.side > 0 ? 1 : -1)))) < 0.6) merged = true;
    }
    tk.finger(false);
    const gantry = !!T.gantry && T.gantry.children.length >= 4;
    return { tookLane, left, onBack, merged, secs: +(f / 60).toFixed(1), crashes: (L.flags.carCrashes || 0) - c0, gantry, bang,
             forks: { exit: (L.flags.trackForks || {})["deck:stunt"] || 0 } };
  });
  check("track: a full steer held right through the start deck takes the exit lane under its gantry (the motorway's icon), down beside the tower, and the road back merges him on to the motorway going the way he came -- no bang",
    off.tookLane && off.left && off.onBack && off.merged && off.crashes === 0 && off.gantry, JSON.stringify(off));
  // ---- 2b. THE MERGE, over many traffic layouts. The exit-lane run above
  // touched a traffic car at the merge in some full runs and not others: where
  // the traffic stands then is not fixed by the seed alone. Swept over layouts
  // (scripts/merge_sweep.js), the LIVE build (v132) banged in 4 of 60 -- layouts
  // 7, 23, 29 and 40. The cause: `car.merging` said he was joining the +1
  // carriageway (the track's road back writes no `lat`, and `lat || 1` is +1),
  // while he was joining the -1, so the traffic in the lane he joined never saw
  // him. This runs those four and eight more, each with the traffic laid out
  // afresh from its own seed, and the page's own random stream put back after.
  const sweep = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk;
    const R = Math.random, res = [];
    try {
      for (const r of [7, 23, 29, 40, 0, 1, 2, 3, 4, 5, 6, 8]) {
        tk.board();
        tk.at("deck", 0, 0);
        let seed = (0x9E3779B1 * (r + 1)) >>> 0;
        Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (const t of L.highway.traffic) { t.alive = false; t.respawn = 0; }
        const c0 = L.flags.carCrashes || 0, h0 = L.flags.hwyTrafficHit || 0, l0 = L.flags.trackLeaves || 0;
        let left = false, merged = false, side = 0, joined = 0;
        for (let f = 0; f < 60 * 60 && !merged; f++) {
          tk.finger(true, T.on && T.seg === "deck" ? 1 : 0);
          L.update(1 / 60);
          if (!T.on && (L.flags.trackLeaves || 0) > l0) left = true;
          if (L.car.merging) side = L.car.merging;
          const n = L.hwyNearest(st.x, st.z);
          if (left && Math.abs(n.lateral) < L.highway.halfW - 2 && Math.sign(n.lateral) === T.exit.side) { merged = true; joined = Math.sign(n.lateral); }
        }
        for (let i = 0; i < 60 * 5; i++) { tk.finger(false); L.update(1 / 60); }
        res.push({ r, merged, side, joined, bangs: (L.flags.carCrashes || 0) - c0, touches: (L.flags.hwyTrafficHit || 0) - h0 });
      }
    } finally { Math.random = R; tk.finger(false); }
    return res;
  });
  check(`track: off the toy track and on to the motorway over 12 traffic layouts (the 4 that banged on v132 among them): the side he is told he is merging into is the side he joins, and no bang, no touch, in any`,
    sweep.length === 12 && sweep.every(x => x.merged && x.side === x.joined && x.bangs === 0 && x.touches === 0), JSON.stringify(sweep));
  // and back on: board again for what follows
  await page.evaluate(() => window.__tk.board());

  // ---- 3. finger off on a loop: rolls back, and goes on when it comes down again
  const roll = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, T = L.trk;
    const s0 = tk.sOf("main0", "loop"), s1 = tk.endOf("main0", "loop");
    tk.at("main0", s0 + 2, 11);
    tk.finger(false);
    let back = false, maxS = 0, peel0 = tk.flags().peels;
    for (let i = 0; i < 60 * 8; i++) { const o = tk.frame(); if (o.seg === "main0") maxS = Math.max(maxS, o.s); if (o.v < -0.5) back = true; }
    const stoppedAt = +T.s.toFixed(1);
    tk.finger(true, 0);
    let through = false;
    for (let i = 0; i < 60 * 25 && !through; i++) { const o = tk.frame(); if ((o.seg === "main0" && o.s > s1 + 5) || o.seg !== "main0") through = true; }
    tk.finger(false);
    return { back, climbedTo: +(maxS - s0).toFixed(1), loopLen: +(s1 - s0).toFixed(1), stoppedAt, through, peels: tk.flags().peels - peel0, bang: !!T.bang };
  });
  check("track: a finger off on a loop -- he rolls back down it and settles; with the finger down again he goes on round",
    roll.back && roll.through && roll.peels === 0, JSON.stringify(roll));

  // ---- 4. too slow into a loop: peels off, bang, back just before it, then makes it
  // (v234, Q-40 h) a staged peel draws its tumble from Math.random: on a stream of its own, the page's put back after
  const peel = await page.evaluate(() => { const R0 = Math.random; let sd = 0x3243f6a8; Math.random = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }; try {
    const tk = window.__tk, L = window.__lp, T = L.trk;
    const s0 = tk.sOf("main4", "loop"), s1 = tk.endOf("main4", "loop", 2);
    const f0 = tk.flags();
    tk.at("main4", s0 + 1, 19);
    tk.finger(false);
    let fell = false, bang = false, back = null;
    for (let i = 0; i < 60 * 10; i++) {
      const o = tk.frame();
      if (o.air) fell = true;
      if (o.bang) bang = true;
      if (bang && !o.bang && back === null) { back = { seg: o.seg, s: +o.s.toFixed(1) }; break; }
    }
    const boosterS = tk.sOf("main4", "booster", 0);
    tk.finger(true, 0);
    let made = false;
    for (let i = 0; i < 60 * 30 && !made; i++) { const o = tk.frame(); if (o.seg === "main4" && o.s > s1 + 3) made = true; if (o.air && T.air.kind === "ski") made = true; }
    tk.finger(false);
    const f1 = tk.flags();
    return { fell, bang, back, loopAt: +s0.toFixed(1), boosterAt: +boosterS.toFixed(1), made, peels: f1.peels - f0.peels, crashes: f1.crashes - f0.crashes, reass: f1.reass - f0.reass };
  } finally { Math.random = R0; } });
  check("track: into the triple loop too slowly he peels off, tumbles and goes bang -- and comes back just before it, at the booster that feeds it, and with the finger down makes it round",
    peel.fell && peel.bang && peel.peels >= 1 && peel.reass >= 1 && peel.back && peel.back.seg === "main4" &&
    peel.back.s <= peel.loopAt && peel.back.s >= peel.boosterAt - 3 && peel.made, JSON.stringify(peel));

  // ---- 4b. short at the gap: the other way off -- bang, and back at its booster
  const gap = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, T = L.trk;
    const f0 = tk.flags();
    tk.at("B_stunt:0", T.segs["B_stunt:0"].len - 8, 17);      // on the kicker, far too slow
    tk.finger(false);
    let air = false, bang = false, back = null;
    for (let i = 0; i < 60 * 8; i++) {
      const o = tk.frame();
      if (o.air) air = true;
      if (o.bang) bang = true;
      if (bang && !o.bang) { back = { seg: o.seg, s: +o.s.toFixed(1) }; break; }
    }
    const boosterS = tk.sOf("main1", "booster");
    return { air, bang, back, boosterAt: +boosterS.toFixed(1), landed: tk.flags().gaps - f0.gaps };
  });
  check("track: short of the landing at the gap he falls, goes bang and comes back at the booster that feeds the jump -- the one other way off the track",
    gap.air && gap.bang && gap.landed === 0 && gap.back && gap.back.seg === "main1" && Math.abs(gap.back.s - gap.boosterAt) < 4, JSON.stringify(gap));

  // ---- 4b'. the two new jumps (v140): too slow off each kicker he falls, goes
  // bang and comes back at the booster just before it -- with the speed to go again
  const short2 = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, T = L.trk, out = {};
    for (const id of ["C_jump:0", "D_jump:0"]) {
      const f0 = tk.flags();
      tk.at(id, T.segs[id].len - 10, 14);
      tk.finger(false);
      let air = false, bang = false, back = null;
      for (let i = 0; i < 60 * 8; i++) {
        const o = tk.frame();
        if (o.air) air = true;
        if (o.bang) bang = true;
        if (bang && !o.bang) { back = { seg: o.seg, s: +o.s.toFixed(1) }; break; }
      }
      out[id] = { air, bang, back, boosterAt: +tk.sOf(id, "booster").toFixed(1), landed: tk.flags().gaps - f0.gaps };
      // and from that booster, finger down, he makes it
      tk.finger(true, 0);
      let made = false;
      for (let i = 0; i < 60 * 12 && !made; i++) { tk.frame(); if (tk.flags().gaps > f0.gaps) made = true; }
      tk.finger(false);
      out[id].thenMade = made;
    }
    return out;
  });
  check("track: short of the landing at the middle and the big jump he falls, goes bang and comes back at the booster that feeds each -- and from there, finger down, he lands it",
    Object.values(short2).every(r => r.air && r.bang && r.landed === 0 && r.back && Math.abs(r.back.s - r.boosterAt) < 4 && r.thenMade) &&
    short2["C_jump:0"].back.seg === "C_jump:0" && short2["D_jump:0"].back.seg === "D_jump:0", JSON.stringify(short2));

  // ---- 4b''. the speed steps (v140): the car's own pair, in its own slot, on the
  // track -- and at every step, every way, the whole run with no bang
  const steps = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = { ways: {} };
    const vis = id => !document.getElementById(id).classList.contains("hidden");
    tk.at("deck", 0, 0); tk.frame();
    out.pair = vis("slowBtn") && vis("fastBtn") && L.BUTTONS.slowBtn.slot === "topRight3" && L.BUTTONS.fastBtn.slot === "topRight2";
    const n = L.spdStepsFor("car").length;
    // (v233) and his speed ARRIVING at each section, by name (segment|type#nth of that type on it; a fork's
    // branch is its fork's "in"), and leaving the ski-jump's lip: what the existing track gives him, lap by lap
    const name = {}, branchOf = {};
    for (const d of L.TK.segments) { const c = {}; name[d.id] = d.sections.map(x => x.type + "#" + (c[x.type] = (c[x.type] === undefined ? 0 : c[x.type] + 1))); }
    for (const d of L.TK.segments) if (d.fork) for (const w of ["safe", "stunt", "left"]) if (d.fork[w]) branchOf[d.fork[w]] = d.fork[w].split("_")[0];
    out.arr = {};
    for (let k = 0; k < n; k++) for (const steer of [0, 1, -1]) {
      st.speedStep = k;
      tk.at("deck", 0, 0);
      const f0 = tk.flags(), r0 = f0.runs, arr = {};
      let f = 0, last = null;
      for (; f < 60 * 200; f++) {
        tk.finger(true, T.seg === "deck" ? 0 : steer); tk.frame();
        if (tk.flags().runs > r0) break;
        if (T.air && T.air.kind === "ski" && !("ski:lip" in arr)) arr["ski:lip"] = +Math.hypot(T.air.vx, T.air.vy, T.air.vz).toFixed(2);
        if (T.air || T.bounce || T.bang || T.lift) continue;
        const def = T.segs[T.seg].def, q = L.tkAt(T.segs[T.seg], T.s), key = def.id + "|" + name[def.id][q.sec];
        if (key !== last && !(key in arr)) { arr[key] = +T.v.toFixed(2); if (branchOf[def.id] && q.sec === 0 && T.s < 3) arr[branchOf[def.id] + ":in"] = arr[key]; }
        last = key;
      }
      tk.finger(false);
      const f1 = tk.flags(), way = k + (steer > 0 ? "R" : steer < 0 ? "L" : "0");
      out.ways[way] = { secs: +(f / 60).toFixed(1), net: f1.net - f0.net, crashes: f1.crashes - f0.crashes, peels: f1.peels - f0.peels, gaps: f1.gaps - f0.gaps };
      out.arr[way] = arr;
    }
    st.speedStep = L.spdStepsFor("car").indexOf(1);
    return out;
  });
  const sw = steps.ways, ks = Object.keys(sw);
  check("track: the speed steps are the car's own pair in its own slot on the track, and they change the ride -- the top step's lap at least a quarter quicker than the bottom's",
    steps.pair && sw["0" + "0"].secs >= sw[(ks.length / 3 - 1) + "0"].secs * 1.33, JSON.stringify({ pair: steps.pair, slow: sw["00"], fast: sw[(ks.length / 3 - 1) + "0"] }));
  // (v234) held left flies the huge jump at fork B: one jump landed; held right, the three on the right; hands-off none
  check("track: at EVERY speed step, hands-off, held right and held left, the whole run into the net with no bang and no fall (every jump landed: the kickers cap his speed -- the three right-hand jumps held right, the huge jump held left)",
    ks.every(k => sw[k].net === 1 && sw[k].crashes === 0 && sw[k].peels === 0 && sw[k].gaps === (k.endsWith("R") ? 3 : k.endsWith("L") ? 1 : 0)), JSON.stringify(sw));

  // ---- (v233) THE GIANT LOOP: green, 48 m tall, on fork D's straight-on way, fed by two runs of rollers end
  // to end. Asked of where he really is: his height over the loop's entry, which way up his car is drawn (the
  // model's own up), and where he comes out (stepped `offset` to his left, running the way he went in), in
  // every car that can board, at every speed step
  if (process.env.V234_ARRIVALS) console.log("V234_ARRIVALS " + JSON.stringify(steps.arr));
  {
    // (v234) his speed arriving at every section is v233's to the hundredth (the lap is deterministic: on v233 the
    // table reproduced exactly), at every step and hand -- except what the huge jump feeds. Hands-off and held right
    // never meet it: v233's to the hundredth from the deck to the net. Held left takes it at fork B (on v233 a held
    // left there went straight on: those B_safe rows are its way no longer); his speed arriving on it (B:in) is still
    // compared, and after it every key is allowed JUMP_AFTER's stated change and no more.
    const rows = [];
    for (const [way, was] of Object.entries(V233_ARRIVALS)) {
      const now = steps.arr[way] || {}, takes = way.endsWith("L");
      let after = false;
      for (const k of Object.keys(was)) {
        if (takes && k.split("|")[0] === "B_safe") continue;
        const down = takes && after, tol = down ? (JUMP_AFTER[k] !== undefined ? JUMP_AFTER[k] : JUMP_AFTER["*"]) : 0.01;
        rows.push({ way, k, was: was[k], now: now[k], d: now[k] === undefined ? null : +(now[k] - was[k]).toFixed(2), tol, down });
        if (k === "B:in") after = true;
      }
    }
    const off = rows.filter(r => r.d === null || Math.abs(r.d) > r.tol + 1e-9);
    const worst = (b) => rows.filter(r => r.down === b && r.d !== null).reduce((m, r) => Math.abs(r.d) > Math.abs(m.d) ? r : m, { d: 0 });
    if (process.env.V234_ARRIVALS) console.log("V234_ARRIVAL_ROWS " + JSON.stringify(rows.filter(r => r.down)));
    check(`track (v234): his speed arriving at every section is v233's to the hundredth on every way the huge jump does not feed -- every hands-off and every held-right lap from the deck to the net, and held left up to fork B (worst ${JSON.stringify(worst(false))}); held left, after the huge jump, within its stated change (worst ${JSON.stringify(worst(true))}), at all ${Object.keys(V233_ARRIVALS).length} steps and hands`,
      rows.length >= 15 * 40 && off.length === 0, JSON.stringify(off.slice(0, 8)));
  }
  const giant = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = { runs: [] };
    const G0 = tk.giant();
    if (!G0) return { missing: true };
    const n = L.spdStepsFor("car").length;
    // one ride: from (seg, s, v), finger held hands-off, until he is off the loop's segment or 40 s
    const ride = (s, v) => {
      const G = tk.giant(), E = G.entry, f0 = tk.flags();
      tk.at(G.seg, s, v);
      let top = -1e9, atTop = null, out1 = null, f = 0, inLoop = false;
      for (; f < 60 * 40 && T.seg === G.seg && !T.air && !T.bang; f++) {
        tk.finger(true, 0); tk.frame();
        if (T.seg !== G.seg) break;
        const q = L.tkAt(T.segs[T.seg], T.s);
        if (q.sec === G.si) {
          inLoop = true;
          const h = L.state.y - E.y;
          if (h > top) { top = h; const m = L.vehicleModel, up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion); atTop = { h: +h.toFixed(1), N: +L.tkPose.N.y.toFixed(2), model: +up.y.toFixed(2), v: +T.v.toFixed(1) }; }
        } else if (inLoop && !out1 && T.s > G.s1 + 0.5) {
          const dx = L.state.x - E.x, dz = L.state.z - E.z;
          out1 = { lat: +(dx * E.lx + dz * E.lz).toFixed(2), dy: +(L.state.y - E.y).toFixed(2), dot: +(L.tkPose.T.x * E.tx + L.tkPose.T.y * E.ty + L.tkPose.T.z * E.tz).toFixed(4), v: +T.v.toFixed(1) };
        }
      }
      tk.finger(false);
      const f1 = tk.flags();
      return { top: atTop, out: out1, next: T.seg, secs: +(f / 60).toFixed(1), peels: f1.peels - f0.peels, crashes: f1.crashes - f0.crashes };
    };
    for (const veh of ["car", "cybertruck", "corvette"]) {
      out.boarded = (out.boarded || 0) + (tk.boardAs(veh) ? 1 : 0);
      L.api.setView(true);
      const k0 = st.speedStep;              // the step is each vehicle's own (speed.js): put back each one's
      for (let k = 0; k < n; k++) {
        st.speedStep = k;
        const G = tk.giant();
        // from a standing start at the start of its rollers, and arriving at lap speed off the spiral
        out.runs.push({ veh, k, from: "feed", ...(G.feed === null ? { noRollers: true } : ride(G.feed, 0)) });
        out.runs.push({ veh, k, from: "lap", ...ride(L.trk.segs[G.seg].S.find(q => q.type === "booster").s - 12, 22) });
      }
      st.speedStep = k0;
    }
    out.G = { R: G0.R, off: G0.off, color: G0.color, next: T.segs[G0.seg].next, drawn: !!(T.channels && T.channels[G0.color] && T.channels[G0.color].visible !== false) };
    return out;
  });
  {
    const G = giant.G || {}, bad = (giant.runs || []).filter(r => !(r.top && r.top.h >= 2 * G.R - 1.5 && r.top.N < -0.95 && r.top.model < -0.9 &&
      r.out && Math.abs(r.out.lat - G.off) < 0.6 && Math.abs(r.out.dy) < 0.6 && r.out.dot > 0.999 && r.next === giant.G.next && r.peels === 0 && r.crashes === 0));
    check(`track (v233): a held finger takes the SUV, the Cybertruck and the Corvette round the giant ${G.color} loop at every speed step -- from a standing start at its rollers and at lap speed: ${G.R ? 2 * G.R : "?"} m up and upside down at its top (the car drawn upside down), out the far side ${G.off} m to his left running the way he went in, and on to what follows it (${G.next}), no fall, no bang`,
      !giant.missing && giant.boarded === 3 && giant.runs.length === 30 && G.drawn && bad.length === 0,
      JSON.stringify(giant.missing ? giant : { bad: bad.slice(0, 4), slowestTop: giant.runs.reduce((m, r) => r.top && r.top.v < m.v ? { v: r.top.v, veh: r.veh, k: r.k, from: r.from } : m, { v: 1e9 }) }));
  }

  // ---- (v233) too slow into the giant loop: he peels off, goes bang, comes back at the START of the rollers
  // that feed it -- both runs, or from the second alone he would only fall out again -- with nothing taken,
  // and from there a held finger (the slowest step) takes him round
  const giantPeel = await page.evaluate(() => { const R0 = Math.random; let sd = 0x85a308d3; Math.random = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }; try {   // (v234, Q-40 h)
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = {};
    if (!tk.giant()) return { missing: true };
    for (const veh of ["car", "cybertruck", "corvette"]) {
      tk.boardAs(veh); L.api.setView(true);
      const G = tk.giant(), k0 = st.speedStep, f0 = tk.flags();
      // fast enough to climb past where the loop must pull (slower, he only rolls back down), too slow to go round
      tk.at(G.seg, G.s0 + 1, Math.sqrt(3.8 * 9.8 * G.R));
      tk.finger(false);
      let fell = false, bang = false, back = null;
      for (let i = 0; i < 60 * 12; i++) {
        const o = tk.frame();
        if (o.air) fell = true;
        if (o.bang) bang = true;
        if (bang && !o.bang && back === null) { back = { seg: o.seg, s: +o.s.toFixed(1), v: +o.v.toFixed(1) }; break; }
      }
      const kept = { step: st.speedStep === k0, veh: L.vehKind() === veh, on: T.on, runs: tk.flags().runs === f0.runs };
      st.speedStep = 0;
      tk.finger(true, 0);
      let made = false, topN = 1;
      for (let i = 0; i < 60 * 30 && !made; i++) {
        const o = tk.frame();
        if (o.seg === G.seg && L.tkAt(T.segs[o.seg], o.s).sec === G.si) topN = Math.min(topN, L.tkPose.N.y);
        if ((o.seg === G.seg && o.s > G.s1 + 5) || T.cameFrom[o.seg] === G.seg) made = !o.bang && !o.air;
      }
      tk.finger(false); st.speedStep = k0;
      const f1 = tk.flags();
      out[veh] = { seg: G.seg, fell, bang, back, feed: G.feed === null ? null : +G.feed.toFixed(1), loopAt: +G.s0.toFixed(1), kept, made, topN: +topN.toFixed(2), peels: f1.peels - f0.peels, reass: f1.reass - f0.reass };
    }
    return out;
  } finally { Math.random = R0; } });
  check("track (v233): into the giant loop too slowly he peels off, tumbles and goes bang -- and comes back at the start of the rollers that feed it (both runs, on its own branch: he need not choose it again), his car, his speed step and the track all his, and with a held finger at the slowest step goes round, in every car",
    !giantPeel.missing && Object.values(giantPeel).length === 3 && Object.values(giantPeel).every(r => r.fell && r.bang && r.peels === 1 && r.reass === 1 && r.back && r.back.seg === r.seg && r.feed !== null && r.back.s <= r.feed + 0.5 && r.back.s >= r.feed - 3 &&
      r.kept.step && r.kept.veh && r.kept.on && r.kept.runs && r.made && r.topN < -0.95), JSON.stringify(giantPeel));

  // ---- (v233) finger off on the way in: on the climb he rolls back and is never stuck -- the finger down
  // again takes him round; and lifted on the rollers at a standstill, the rollers alone take him round
  const giantRoll = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, out = {};
    const G = tk.giant();
    if (!G || G.feed === null) return { missing: !G, noRollers: !!G };
    const past = o => (o.seg === G.seg && o.s > G.s1 + 5) || T.cameFrom[o.seg] === G.seg;
    for (const veh of ["car", "cybertruck", "corvette"]) {
      tk.boardAs(veh); L.api.setView(true);
      const k0 = st.speedStep;
      for (const k of [0, L.spdStepsFor("car").length - 1]) {      // the slowest step and the fastest
        st.speedStep = k;
        const f0 = tk.flags();
        tk.at(G.seg, G.s0 + 3, 12);
        tk.finger(false);
        let back = false, low = 1e9;
        for (let i = 0; i < 60 * 12; i++) { const o = tk.frame(); if (o.v < -0.5) back = true; if (o.seg === G.seg) low = Math.min(low, o.s); }
        tk.finger(true, 0);
        let through = false, f = 0;
        for (; f < 60 * 40 && !through; f++) { const o = tk.frame(); if (past(o)) through = !o.bang && !o.air; }
        tk.finger(false);
        const f1 = tk.flags();
        // and hands off the screen altogether, at a standstill on the start of its rollers
        tk.at(G.seg, G.feed, 0);
        let alone = false;
        for (let i = 0; i < 60 * 20 && !alone; i++) { const o = tk.frame(); if (past(o)) alone = !o.bang && !o.air; }
        const f2 = tk.flags();
        out[veh + ":" + k] = { back, rolledTo: +(low - G.s0).toFixed(1), through, secs: +(f / 60).toFixed(1), rollersAlone: alone,
                               peels: f2.peels - f0.peels, crashes: f2.crashes - f0.crashes };
      }
      st.speedStep = k0;
    }
    return out;
  });
  check("track (v233): a finger off on the climb into the giant loop -- he rolls back down and is never stuck: the finger down again takes him round; and lifted at a standstill on its rollers, the rollers alone take him round -- no fall, no bang, in every car at the slowest and the fastest step",
    !giantRoll.missing && !giantRoll.noRollers && Object.keys(giantRoll).length === 6 && Object.values(giantRoll).every(r => r.back && r.rolledTo < 0 && r.through && r.rollersAlone && r.peels === 0 && r.crashes === 0), JSON.stringify(giantRoll));

  await liftChecks(page, check);

  // ---- (v233) the giant loop and its S cross nothing: no road (the motorway, every spur and exit, the track's
  // own exit lane and road back), runway, solid or other piece of track within a channel's reach, no leg of it
  // through track or solid, and all of it inside the corridor the streamed scenery keeps off
  const giantClear = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, T = L.trk, TK = L.TK, HW = L.HW;
    const G = tk.giant();
    if (!G) return { missing: true };
    const S = T.segs[G.seg].S, mine = S.filter(q => q.sec >= G.si - 1 && q.sec <= G.si + 3);   // its new rollers, the loop, its straight, its S
    const reach = TK.width / 2 + TK.wallT, out = { n: mine.length };
    // the motorway and every road off it (exits, spurs, the track's own road back): flat distance
    let road = 1e9, roadAt = null;
    for (const q of mine) {
      const h = L.hwyNearest(q.x, q.z); const d = Math.abs(h.lateral) - (HW.medianW / 2 + HW.laneW * 3);
      if (d < road) { road = d; roadAt = "motorway"; }
      for (const ex of L.highway.exits.concat(T.back ? [T.back] : [])) for (const p of ex.spur || []) { const dd = Math.hypot(p.x - q.x, p.z - q.z); if (dd < road) { road = dd; roadAt = ex.to || ex.icon || "spur"; } }
    }
    out.road = { min: +road.toFixed(1), at: roadAt };
    out.runway = Math.min(...L.AIRPORTS.map(a => Math.min(...mine.map(q => Math.hypot(q.x - (a.cx || 0), q.z - a.cz))) - L.TUNE.runwayLength / 2));
    // every other piece of track, the exit lane among them
    let tr = 1e9, trAt = null;
    const ends = [S[0], S[S.length - 1]];
    for (const p of T.order) for (let k = 0; k < p.S.length; k += 2) {
      const o = p.S[k];
      for (let j = 0; j < mine.length; j += 2) {
        if (p.id === G.seg && Math.abs(o.s - mine[j].s) < 40) continue;      // the channel it runs on (its own entry and exit ARE asked: they pass 10 m apart)
        if (ends.some(E => Math.hypot(o.x - E.x, o.y - E.y, o.z - E.z) < 40 && Math.hypot(mine[j].x - E.x, mine[j].y - E.y, mine[j].z - E.z) < 40)) continue;   // where branches meet it, at either end
        const d = Math.hypot(o.x - mine[j].x, o.y - mine[j].y, o.z - mine[j].z);
        if (d < tr) { tr = d; trAt = p.id + "@" + Math.round(o.s) + " / @" + Math.round(mine[j].s); }
      }
    }
    out.track = { min: +tr.toFixed(1), at: trAt, need: TK.width + 2 * TK.wallT + 0.5 };
    // what stands over the track, all 48 m of it: the rings over the jumps and the signs' gantries
    // (a ring is a torus: asked of its tube, not its box -- the big jump's ring reaches over the straight-on way
    // 14 m up, as it did on v232; every sign's posts, beam and panels by their own boxes)
    const over = [], P = new THREE.Vector3(), inv = new THREE.Matrix4();
    let ringMin = 1e9;
    for (const r of T.rings || []) {
      r.updateMatrixWorld(true); inv.copy(r.matrixWorld).invert();
      const R = r.geometry.parameters.radius, tube = r.geometry.parameters.tube;
      for (const q of mine) { P.set(q.x, q.y, q.z).applyMatrix4(inv); ringMin = Math.min(ringMin, Math.hypot(Math.hypot(P.x, P.y) - R, P.z) - tube); }
    }
    if (ringMin < reach + TK.wallH + 0.5) over.push("ring");
    for (const sg of T.signs || []) sg.g.traverse(o => { if (!o.isMesh) return;
      const box = new THREE.Box3().setFromObject(o).expandByScalar(reach + 0.5);
      if (mine.some(q => box.containsPoint(P.set(q.x, q.y, q.z)))) over.push("sign@" + sg.seg); });
    out.over = [...new Set(over)]; out.ringClear = +ringMin.toFixed(1);
    // the registry: nothing solid within the channel's reach of it
    const solids = [];
    for (const q of mine) L.forEachSolid(b => { if (L.solidTest(b, q.x, q.y, q.z, reach)) solids.push(L.solidKind ? L.solidKind(b) : b.kind); });
    out.solids = [...new Set(solids)];
    // its legs: none through another piece of track or a solid
    const legs = T.legs.filter(l => mine.some(q => Math.hypot(q.x - l.x, q.z - l.z) < 0.01));
    let legBad = [];
    for (const l of legs) {
      for (const p of T.order) for (const o of p.S) if (Math.hypot(o.x - l.x, o.z - l.z) < TK.width / 2 + TK.wallT + 1.1 && o.y < l.y1 - 1 && o.y > l.y0 && !(p.id === G.seg && Math.abs(o.y - l.y1) < 3)) { legBad.push(p.id + "@" + Math.round(o.s)); break; }
      for (let y = l.y0 + 1; y < l.y1 - 1; y += 3) L.forEachSolid(b => { if (L.solidTest(b, l.x, y, l.z, 1.1)) legBad.push("solid"); });
    }
    out.legs = { n: legs.length, bad: [...new Set(legBad)].slice(0, 5) };
    // the corridor the scenery keeps off: every metre of it claimed
    out.corridor = +Math.max(...mine.map(q => L.hwyCorridorDist(q.x, q.z))).toFixed(1);
    out.ground = +Math.min(...mine.filter(q => q.ny > 0.5).map(q => q.y - TK.deckT - Math.max(L.terrainEff(q.x, q.z), L.TUNE.waterLevel))).toFixed(1);
    return out;
  });
  check("track (v233): the giant loop, its rollers and its S cross nothing -- no road, spur or the track's own exit lane and road back near it, no runway, nothing solid within its walls, no other piece of track within a channel's width (the tall loop and the big jump beside it), no ring or sign gantry over its 48 m, none of its legs through track or solid, and all of it in the corridor the scenery keeps off",
    !giantClear.missing && giantClear.n > 300 && giantClear.road.min > 60 && giantClear.runway > 300 && giantClear.track.min >= giantClear.track.need && giantClear.solids.length === 0 && giantClear.over.length === 0 &&
    giantClear.legs.n > 0 && giantClear.legs.bad.length === 0 && giantClear.corridor < 9 && giantClear.ground > 0.5, JSON.stringify(giantClear));

  // ---- (v233) the cameras ride the giant loop as they ride the first: portrait and landscape, from behind
  // and from his seat, every frame round it -- from behind, his car on the screen with nothing of the track
  // between, and the track 20 m ahead of him on the screen; from the seat, the track 10 m ahead on the screen
  // and in sight (20 m round the first loop's 15 m radius turns him 76 degrees: that track is overhead, out of the windscreen).
  // The first loop is held to the same, so the bar is the one the track already met.
  const cams = {};
  for (const [vw, vh] of [[820, 1180], [1180, 820]]) {
    await page.setViewportSize({ width: vw, height: vh });
    cams[`${vw}x${vh}`] = await page.evaluate(() => {
      window.dispatchEvent(new Event("resize"));
      const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, cam = L.camera, out = {};
      const G = tk.giant();
      if (!G || G.feed === null) return { missing: true };
      tk.boardAs("car");
      const k0 = st.speedStep; st.speedStep = L.spdStepsFor("car").indexOf(1);
      const first = { seg: "main0", si: T.segs.main0.S.find(q => q.type === "loop").sec, feed: tk.sOf("main0", "booster") };
      const meshes = [T.channel].concat(Object.values(T.channels || {}));
      // (v234, Q-40 d) his car is cast against EVERYTHING of the track that can stand in front of it -- the
      // channel, its clips and legs, the rollers, the rings, the signs and gantries, the props, the tower -- all but
      // the toy cars; the track ahead, as v233, against the channel
      const carMeshes = new Set(); for (const c of T.cars) c.mesh.traverse(o => carMeshes.add(o));
      T.g.updateMatrixWorld(true);              // (v234) not rendering, nothing else updates what is cast against
      const everything = T.g.children.filter(o => !carMeshes.has(o) && !o.isLine);
      // ... but the connector clips, round the GIANT loop from behind: one of them stands between for one frame on v233
      // as it stood (s 101, both orientations) -- an old view, left out and queued, not changed in v234 (QUEUE)
      const clips = T.g.children.find(o => o.isInstancedMesh && o.geometry.type === "BoxGeometry");
      const noClips = everything.filter(o => o !== clips);
      // ... and fork A's sign round the FIRST loop: its gantry stands at the loop's foot and is between the camera and
      // him for 41 frames on v233 as it stood (once the world matrices are honest) -- an old view, left out and queued
      const signA = (T.signs || []).find(sg => sg.seg === "main0"), noSignA = everything.filter(o => !signA || o !== signA.g);
      const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      const rc = new THREE.Raycaster(), P = new THREE.Vector3(), D = new THREE.Vector3();
      const onScreen = v => { P.copy(v).project(cam); return Math.abs(P.x) < 0.95 && Math.abs(P.y) < 0.95 && P.z < 1; };
      const seen = (v, slack, all) => { D.copy(v).sub(cam.position); const d = D.length(); rc.set(cam.position, D.normalize()); rc.far = d;
        const h = all ? rc.intersectObjects(all, true).find(x => !x.object.isLine && vis(x.object)) : rc.intersectObjects(meshes, false)[0]; return !h || h.distance > d - slack; };
      for (const [name, L0] of [["first", first], ["giant", { seg: G.seg, si: G.si, feed: G.feed }]]) for (const chase of [true, false]) {
        L.api.setView(chase);
        tk.at(L0.seg, L0.feed, 0);
        const r = { frames: 0, carOff: 0, carHidden: 0, aheadOff: 0, aheadHidden: 0, aspect: +cam.aspect.toFixed(2), win: +(innerWidth / innerHeight).toFixed(2), worst: null };
        for (let f = 0; f < 60 * 20; f++) {
          tk.finger(true, 0); tk.frame();
          if (T.seg !== L0.seg || T.air || T.bang) { if (r.frames) break; continue; }
          const q = L.tkAt(T.segs[T.seg], T.s);
          if (q.sec !== L0.si) { if (r.frames) break; continue; }
          cam.updateMatrixWorld(true);
          r.frames++;
          const car = new THREE.Vector3(L.tkPose.x + L.tkPose.N.x, L.tkPose.y + L.tkPose.N.y, L.tkPose.z + L.tkPose.N.z);
          const a = L.tkStep(T.seg, T.s, chase ? 20 : 10), qa = L.tkAt(T.segs[a.seg], a.s), ahead = new THREE.Vector3(qa.x + qa.nx * 0.5, qa.y + qa.ny * 0.5, qa.z + qa.nz * 0.5);
          const fail = [];
          if (chase) { if (!onScreen(car)) { r.carOff++; fail.push("carOff"); } else if (!seen(car, 2, name === "giant" ? noClips : noSignA)) { r.carHidden++; fail.push("carHidden"); }
                       else if (!seen(car, 2, everything)) r.carClipped = (r.carClipped || 0) + 1; }
          if (!onScreen(ahead)) { r.aheadOff++; fail.push("aheadOff"); } else if (!seen(ahead, 2.5)) { r.aheadHidden++; fail.push("aheadHidden"); }
          if (fail.length && !r.worst) r.worst = { s: +T.s.toFixed(0), up: +L.tkPose.N.y.toFixed(2), fail };
        }
        out[name + (chase ? ":chase" : ":seat")] = r;
      }
      tk.finger(false); st.speedStep = k0; L.api.setView(true);
      return out;
    });
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  {
    const rows = Object.entries(cams).flatMap(([v, o]) => o.missing ? [{ v, missing: true }] : Object.entries(o).map(([k, r]) => ({ v, k, ...r })));
    const bad = rows.filter(r => r.missing || r.frames < 60 || r.carOff || r.carHidden || r.aheadOff || r.aheadHidden || r.aspect !== r.win);
    check(`track (v233, v234 Q-40 d): round the giant loop, portrait and landscape, the chase camera keeps his car on the screen with nothing of the track between them -- the channel, legs, rollers, rings, signs, gantries, props, the tower -- but two old views, measured and queued: round the giant loop a clip, round the first loop fork A's sign (${rows.filter(r => r.carClipped).map(r => r.v + " " + r.k + " " + r.carClipped).join(", ") || "no"} frames, as on v233) -- and the track ahead in view, and from his seat the track 10 m ahead is in view -- every frame, as round the first loop (${rows.map(r => `${r.v} ${r.k} ${r.frames}`).join(", ")} frames)`,
      rows.length === 8 && bad.length === 0, JSON.stringify(bad));
  }

  // ---- (v233) THE SIGNS STAY READABLE: for every fork's sign, the longest he sees BOTH its panels whole --
  // every corner and the middle of each on the screen, with nothing in front (the track, its legs and clips,
  // the gantries, the props, his own car or cabin) -- in one go before he passes under it, riding a lap
  // hands-off with a held finger, from behind and from his seat, portrait and landscape, at every speed step;
  // against v232's (V232_SIGHT, measured the same way; V233_SIGHT=1 prints the table). Round 2 put the giant
  // loop in front of fork C's sign and cut 2.1-2.4 s to 0.4-0.6 s: this is the check that says so. And after
  // the giant loop there is nothing to read: no sign stands between it and the net.
  const sight = {};
  for (const [vw, vh] of [[820, 1180], [1180, 820]]) {
    await page.setViewportSize({ width: vw, height: vh });
    sight[`${vw}x${vh}`] = await page.evaluate(() => {
      window.dispatchEvent(new Event("resize"));
      const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, cam = L.camera, out = {};
      tk.boardAs("car");
      const k0 = st.speedStep;
      // (v234) the world matrices of everything cast against: the page does not render, so nothing else updates them --
      // on v233 the props, the tower and the other gantries stood at the world's origin here unless an earlier check had
      // updated them (it never had): V232_SIGHT's fork B row was measured without the bookshelf in front of its sign
      T.g.updateMatrixWorld(true);
      const carMeshes = new Set(); for (const c of T.cars) c.mesh.traverse(o => carMeshes.add(o));
      const channels = [T.channel].concat(Object.values(T.channels || {}));
      // per sign: what can stand in front of it -- the channels' triangles within 300 m cut into 25 m cells (so a
      // ray tests a few small meshes, not the whole track), and every other thing of the track
      const prep = T.signs.map(sg => {
        const cells = {}, cx = sg.g.position.x, cz = sg.g.position.z;
        for (const m of channels) {
          const p = m.geometry.attributes.position.array, ix = m.geometry.index.array;
          for (let i = 0; i < ix.length; i += 3) {
            const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, x = (p[a] + p[b] + p[c]) / 3, z = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
            if (Math.hypot(x - cx, z - cz) > 300) continue;
            const key = Math.floor(x / 25) + "," + Math.floor(z / 25);
            (cells[key] || (cells[key] = [])).push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]);
          }
        }
        const occ = Object.values(cells).map(P => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeBoundingSphere();
          const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); mm.updateMatrixWorld(true); return mm; });
        for (const ch of T.g.children) if (!channels.includes(ch) && ch !== sg.g && !carMeshes.has(ch)) occ.push(ch);
        const pts = sg.panels.map(p => { const g = p.mesh.geometry; g.computeBoundingBox(); const b = g.boundingBox;
          return { mesh: p.mesh, loc: [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => new THREE.Vector3(u * b.max.x * 0.95, v * b.max.y * 0.95, b.max.z + 0.02)) }; });
        return { sg, occ, pts };
      });
      const rc = new THREE.Raycaster(), V = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3();
      const clear = (P, extra) => {
        P.sg.g.updateMatrixWorld(true);
        for (const p of P.pts) for (const lp of p.loc) {
          V.copy(lp).applyMatrix4(p.mesh.matrixWorld);
          N.copy(V).project(cam);
          if (!(Math.abs(N.x) <= 1 && Math.abs(N.y) <= 1 && N.z < 1 && N.z > -1)) return false;
          D.copy(V).sub(cam.position); const d = D.length(); rc.set(cam.position, D.normalize()); rc.far = d - 0.3;
          if (rc.intersectObjects(P.occ.concat(extra), true).some(x => { for (let q = x.object; q; q = q.parent) if (!q.visible) return false; return true; })) return false;
        }
        return true;
      };
      for (const chase of [true, false]) for (let k = 0; k < L.spdStepsFor("car").length; k++) {
        st.speedStep = k; L.api.setView(chase);
        tk.at("deck", 0, 0);
        const r0 = tk.flags().runs, run = {}, best = {};
        for (let f = 0; f < 60 * 200; f++) {
          tk.finger(true, 0); tk.frame();
          if (tk.flags().runs > r0) break;
          if (T.air || T.bounce || T.bang || T.lift) continue;
          cam.updateMatrixWorld(true);
          const extra = chase ? [L.vehicleModel] : [L.car.cabin];
          for (const P of prep) {
            const id = P.sg.seg;
            if (T.seg !== id || id in best) continue;
            if (T.s >= P.sg.s) { best[id] = +(run[id] || 0).toFixed(2); continue; }          // passing under it: the run he had
            if (P.sg.s - T.s > 200) continue;
            if (clear(P, extra)) { run[id] = (run[id] || 0) + 1 / 60; } else if (run[id]) { best["last:" + id] = run[id]; run[id] = 0; }
          }
        }
        tk.finger(false);
        // the run that was going when he passed under it, or the last one he had before it
        for (const P of prep) { const id = P.sg.seg; if (!best[id] && best["last:" + id]) best[id] = +best["last:" + id].toFixed(2); delete best["last:" + id]; }
        out[(chase ? "chase" : "seat") + ":" + k] = best;
      }
      st.speedStep = k0; L.api.setView(true);
      // nothing to read after the giant loop: no sign on the way from it to the net
      const G = tk.giant(); let after = G && T.signs.some(sg => sg.seg === G.seg && sg.s > G.s1) ? [G.seg] : [], id = G ? T.segs[G.seg].next : null;
      for (let n = 0; id && n < 20; n++) { if (T.signs.some(sg => sg.seg === id)) after.push(id); id = T.segs[id].next; }
      out.signsAfterGiant = G ? after : null;
      return out;
    });
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  if (process.env.V233_SIGHT) console.log("V233_SIGHT " + JSON.stringify(sight));
  {
    const rows = [];
    for (const [vp, o] of Object.entries(V232_SIGHT)) for (const [view, signs] of Object.entries(o)) for (const [id, was] of Object.entries(signs)) {
      const now = sight[vp] && sight[vp][view] ? sight[vp][view][id] : undefined;
      rows.push({ vp, view, id, was, now, d: now === undefined ? null : +(now - was).toFixed(2) });
    }
    const bad = rows.filter(r => r.d === null || r.d < -0.1);
    const after = Object.values(sight).map(o => o.signsAfterGiant);
    check(`track (v233): every fork's sign is as readable as on v232 -- both panels whole and in sight, in one go before he passes under it, from behind and from his seat, portrait and landscape, every speed step, no less than v232's less 0.1 s (${rows.length} cases; shortest now ${Math.min(...rows.map(r => r.now === undefined ? 0 : r.now))} s); and after the giant loop no sign to read`,
      rows.length >= 4 * 2 * 2 * 5 && bad.length === 0 && after.every(a => Array.isArray(a) && a.length === 0), JSON.stringify({ bad: bad.slice(0, 8), after }));
  }

  // ---- (v234) the huge jump: the flights, the fall, what is round it, the cameras, the toy cars, the frame
  await jumpChecks(page, check);
  await jumpClearChecks(page, check);
  await jumpCamChecks(page, check);
  await jumpAfterChecks(page, check);
  await jumpValleyChecks(page, check);
  await jumpTouchChecks(page, check);
  await oldJumpCamCheck(page, check);
  await jumpCarChecks(page, check);
  await jumpPerf(page, check);

  // ---- 4b'''. the forks he can see coming: a sign over the stem before every
  // fork that goes somewhere, the ride that way drawn on it; and every branch
  // comes back exactly on the line it left
  const signs = await page.evaluate(() => {
    const L = window.__lp, T = L.trk, TK = L.TK, out = { signs: [], merges: [] };
    // which ride each way really is, from the table
    const rideOf = id => { const d = TK.segments.find(x => x.id === id), t = d.sections.map(s => s.type); if (d.sections.some(s => s.type === "gap" && s.ring)) return "bigjump"; return t.includes("gap") ? "jump" : t.includes("corkscrew") ? "spring" : t.includes("loop") ? "loop" : null; };
    for (const sg of T.signs) {
      const seg = T.segs[sg.seg], q = L.tkAt(seg, sg.s);
      const lx = q.ny * q.tz - q.nz * q.ty, lz = q.nx * q.ty - q.ny * q.tx;     // his left, as the track's frame has it
      sg.g.updateMatrixWorld(true);
      const sides = sg.panels.map(p => {
        const w = new THREE.Vector3(); p.mesh.getWorldPosition(w);
        const lat = (w.x - q.x) * lx + (w.z - q.z) * lz;             // + = on his left
        const want = rideOf(p.side < 0 ? seg.def.fork.left : seg.def.fork.stunt);
        return { side: p.side, onHisLeft: lat > 0, ride: p.ride, want };
      });
      out.signs.push({ seg: sg.seg, before: +(seg.len - sg.s).toFixed(0), approach: seg.fork.approach, three: !!seg.fork.left, sides });
    }
    for (const def of TK.segments) if (def.merge) {
      const e = T.order.filter(p => p.def === def).slice(-1)[0].S.slice(-1)[0];
      const safeId = TK.segments.find(d => d.id === def.merge).from;
      const se = T.order.filter(p => p.def.id === safeId).slice(-1)[0].S.slice(-1)[0];
      out.merges.push({ id: def.id, off: +Math.hypot(e.x - se.x, e.y - se.y, e.z - se.z).toFixed(2), dot: +(e.tx * se.tx + e.ty * se.ty + e.tz * se.tz).toFixed(4) });
    }
    return out;
  });
  check("track: a sign over the track before every fork that goes somewhere (four), well before its approach, and all three three-way forks signed (v234: fork B is three-way)",
    signs.signs.length === 4 && signs.signs.every(s => s.before >= s.approach + 10) && signs.signs.filter(s => s.three).length === 3, JSON.stringify(signs.signs));
  check("track: every sign shows each ride on the side it is on -- the left panel on his left with the left way's ride, the right with the right's",
    signs.signs.every(s => s.sides.every(p => p.onHisLeft === (p.side < 0) && p.ride === p.want)), JSON.stringify(signs.signs.map(s => s.sides)));

  // ---- a branch rejoining right behind a toy car, at speed, finger down: the
  // car is nudged on ahead -- a held finger never bangs (v140)
  const rejoin = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, T = L.trk, out = {};
    for (const [br, safe] of [["C_jump:1", "C_safe"], ["D_loop", "D_safe"], ["C_loop", "C_safe"]]) {
      const c = T.cars[0], f0 = tk.flags(), n0 = L.flags.trackCarNudges || 0;
      // both a metre from the merge, him half a metre behind it and much faster:
      // they come out on to the line together (v139's code banged him here)
      c.seg = safe; c.s = T.segs[safe].len - 1; c.gone = 0; c.mesh.visible = true;
      tk.at(br, T.segs[br].len - 1.5, 44);
      let f = 0;
      for (; f < 60 * 3; f++) { tk.finger(true, 0); tk.frame(); }
      tk.finger(false);
      out[br] = { crashes: tk.flags().crashes - f0.crashes, nudges: (L.flags.trackCarNudges || 0) - n0, carAhead: c.seg === T.seg ? +(c.s - T.s).toFixed(1) : c.seg };
    }
    return out;
  });
  check("track: a branch rejoining right behind a toy car at speed, finger down -- never a bang (it is nudged on ahead, or outruns him)",
    Object.values(rejoin).every(r => r.crashes === 0 && r.nudges > 0), JSON.stringify(rejoin));
  check("track: every branch rejoins exactly where the straight-on way does, running the same way",
    signs.merges.length === 11 && signs.merges.every(m => m.off < 0.1 && m.dot > 0.998), JSON.stringify(signs.merges));

  // ---- 4c. its own exit: a full steer held at the orange-loop board takes him
  // off the motorway, down its road to the lift, and up
  const exit = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, ex = T.exit;
    L.trackReset(); L.api.setVehicle("car"); L.api.spawnAt(0, 0);
    for (let i = 0; i < 20; i++) L.update(1 / 60);
    // on the carriageway whose right the exit is on, 700 m before it
    const dir = ex.side > 0 ? 1 : -1;               // travelling +s keeps the +lat side on the right
    const s0 = ex.s * L.highway.length - dir * 700, q = L.hwySampleAt(s0);
    const lat = ex.side * (L.HW.medianW / 2 + L.HW.laneW * 1.5);
    st.x = q.x - q.fz * lat; st.z = q.z + q.fx * lat; st.y = q.y; st.heading = Math.atan2(-q.fx * dir, -q.fz * dir);
    st.speed = L.CAR.cruise; st.exploding = false;
    for (const t of L.highway.traffic) if (t.alive && Math.abs(t.s - s0) < 400) { t.alive = false; t.respawn = 3; }
    let boarded = false, f = 0;
    const c0 = L.flags.carCrashes || 0, hits = [];
    for (; f < 60 * 70 && !boarded; f++) {
      const n = L.hwyNearest(st.x, st.z), to = (ex.s * L.highway.length - n.s) * dir;
      // a full steer to the right at the mouth, until he is on its road
      const hold = to < 60 && to > -40 && !L.car.onSpurRoad;
      tk.finger(true, hold ? 1 : 0);
      const cc = L.flags.carCrashes || 0;
      L.update(1 / 60);
      if ((L.flags.carCrashes || 0) > cc) { const p = L.tkLiftPad(); hits.push({ x: Math.round(st.x), z: Math.round(st.z), toPad: Math.round(Math.hypot(st.x - p.x, st.z - p.z)), hits: JSON.stringify(L.flags.solidHits || {}).slice(-120) }); }
      if (T.on) boarded = true;
    }
    tk.finger(false);
    return { boarded, secs: +(f / 60).toFixed(1), crashes: (L.flags.carCrashes || 0) - c0, hits };
  });
  check("track: its own exit -- a full steer held at the board (an orange loop) takes him off the motorway, down its road to the foot of the lift, and up",
    exit.boarded && exit.crashes === 0, JSON.stringify(exit));

  // ---- 7. the frame at the triple loop, against a plain motorway frame
  const perf = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, r = L.renderer;
    const measure = () => {
      L.noRender = false; r.info.autoReset = false;
      const ms = []; let calls = 0, tris = 0;
      for (let i = 0; i < 24; i++) {
        r.info.reset();
        const q = window.__rafQueue.splice(0), t1 = performance.now();
        if (q.length) q[q.length - 1](window.__simTime += 1000 / 60);
        r.getContext().finish();
        ms.push(performance.now() - t1); calls = r.info.render.calls; tris = r.info.render.triangles;
      }
      L.noRender = true; r.info.autoReset = true;
      ms.sort((a, b) => a - b);
      return { ms: +ms[12].toFixed(1), calls, tris };
    };
    L.api.setView(true);
    const loopS = tk.sOf("main4", "loop");
    tk.at("main4", loopS + 20, 28);
    for (let i = 0; i < 30; i++) { T.v = 28; tk.frame(); }
    const loop = measure();
    L.trackReset(); L.api.setVehicle("car"); L.api.spawnAt(0, 0);
    for (let i = 0; i < 60; i++) L.update(1 / 60);
    const road = measure();
    return { loop, road };
  });
  console.log("TRACK FRAME (SwiftShader: calls/tris are the iPad proxy, ms only a bound): " + JSON.stringify(perf));
  check("track: the frame at the triple loop costs no more than a plain motorway frame and a handful of draw calls (SwiftShader proxy)",
    perf.loop.calls <= perf.road.calls + 40 && perf.loop.tris <= perf.road.tris * 1.6 + 60000, JSON.stringify(perf));

  // ---- 5. a toy car he closes on gets out of his way (v140: the motorway's
  // promise -- fast is his, a held finger never bangs), at the top step too;
  // and they never run into him from behind, they wait
  const rear = await page.evaluate(() => {
    const tk = window.__tk, L = window.__lp, st = L.state, T = L.trk, c = T.cars[0];
    const f0 = tk.flags();
    const s = tk.sOf("main1", "booster") + 30;
    c.seg = "main1"; c.s = s; c.gone = 0; c.mesh.visible = true;
    const k0 = st.speedStep; st.speedStep = L.spdStepsFor("car").length - 1;
    tk.at("main1", s - 40, 36);
    tk.finger(true, 0);
    let hit = false, minAhead = 1e9;
    for (let i = 0; i < 60 * 6; i++) { tk.frame(); if (tk.flags().hits > f0.hits) hit = true; if (c.seg === T.seg) minAhead = Math.min(minAhead, c.s - T.s); }
    tk.finger(false); st.speedStep = k0;
    const carGone = c.gone > 0, back = c.mesh.visible;
    // and they wait behind him: him stopped, one coming up behind
    tk.at("main1", 60, 0); c.seg = "main1"; c.s = 5; c.gone = 0;
    let minGap = 1e9;
    for (let i = 0; i < 60 * 6; i++) { tk.frame(); if (c.seg === "main1") minGap = Math.min(minGap, T.s - c.s); }
    return { hit, carGone, minAhead: +minAhead.toFixed(1), back, crashes: tk.flags().crashes - f0.crashes, waitGap: +minGap.toFixed(1) };
  });
  check("track: a toy car he closes on at the top step outruns him -- no bang, it stays ahead; and a toy car never runs into him, it waits behind",
    !rear.carGone && rear.minAhead > 7.5 && rear.crashes === 0 && rear.waitGap > 20, JSON.stringify(rear));

  // ---- 6. the noisy finger, by touch events, five simulated minutes
  const noisy = await noisyRun(page, 300, 1);
  console.log("TRACK NOISY LOG (seed 1)\n" + noisy.log.filter(e => !["lift", "overshoot"].includes(e.type)).map(e => "  " + JSON.stringify(e)).join("\n"));
  check("track: a noisy four-year-old's finger (wobble, lifts, overshoots) for five minutes on the track -- never stuck, every fork the way the hand meant, round and into the net again and again",
    noisy.summary.stuck === 0 && noisy.summary.wrongWay === 0 && noisy.summary.leftUnasked === 0 && noisy.summary.runs >= 3 && noisy.summary.errors === 0, JSON.stringify(noisy.summary));
  // (v234) and the same hand, always meaning the huge jump at fork B (held left), three minutes, on the iPad as he
  // holds it (portrait): never stuck, the left way taken every time it meant it, THIS jump landed each time, no bang
  const { page: pp3 } = await newPage(820, 1180);
  await pp3.evaluate(install);
  const hugeLand = await pp3.evaluate(() => { const L = window.__lp, d = L.TK.segments.find(x => x.sections.some(y => y.type === "gap" && y.ring)); return d ? d.id + ":1" : null; });
  const hugeHand = await noisyRun(pp3, 180, 3, false, undefined, { main1: -1 });
  await pp3.context().close();
  console.log("TRACK NOISY HUGE-JUMP LOG (seed 3, fork B held left)\n" + hugeHand.log.filter(e => !["lift", "overshoot"].includes(e.type)).map(e => "  " + JSON.stringify(e)).join("\n"));
  check("track (v234): the noisy finger, always meaning the huge jump at fork B (held left), for three minutes in portrait -- every time the left way, and every time that jump landed (counted on its own landing), never stuck, no bang",
    !!hugeLand && hugeHand.summary.stuck === 0 && hugeHand.summary.wrongWay === 0 && hugeHand.summary.crashes === 0 && hugeHand.summary.errors === 0 && (hugeHand.summary.forks["main1:left"] || 0) >= 2 &&
      (hugeHand.summary.landings[hugeLand] || 0) >= hugeHand.log.filter(e => e.type === "fork" && e.fork === "main1" && e.took === "left" && e.sim < 180 - 15).length &&
      (hugeHand.summary.landings[hugeLand] || 0) <= hugeHand.summary.forks["main1:left"], JSON.stringify({ land: hugeLand, ...hugeHand.summary }));
  // and the way off, by the same hand: it decides part-way round a lap
  const leave = await noisyRun(page, 240, 7, false, 37);
  console.log("TRACK NOISY LEAVE LOG (seed 7)\n" + leave.log.filter(e => !["lift", "overshoot"].includes(e.type)).map(e => "  " + JSON.stringify(e)).join("\n"));
  check("track: the noisy finger can leave -- deciding part-way round a lap, it holds toward the exit lane at the next start deck and is off the track within one lap, the right way",
    leave.summary.leftWithinOneLap && leave.summary.wrongWay === 0 && leave.summary.stuck === 0, JSON.stringify(leave.summary));

  // ---- 8. no text; props never solid; the exit crosses nothing
  const misc = await page.evaluate(() => {
    const L = window.__lp, T = L.trk;
    let propSolid = 0;
    L.forEachSolid(b => { if (!b.mesh) return; for (let p = b.mesh; p; p = p.parent) if (T.props.some(pr => pr.g === p)) { propSolid++; return; } });
    const text = [...document.querySelectorAll("body *")].filter(e => e.offsetParent !== null && e.childElementCount === 0 && /[A-Za-z]{2,}/.test(e.textContent || "")).map(e => e.textContent.trim()).slice(0, 5);
    return { propSolid, props: T.props.map(p => p.kind), crossings: L.roadCrossings(), exit: !!T.exit && T.exit.icon === "loop", text };
  });
  check("track: the sofa, the bookshelf and the lamp are scenery he weaves through and never solid; its exit (an orange loop on the board) crosses nothing; no text anywhere",
    misc.propSolid === 0 && misc.props.length === 3 && misc.crossings.length === 0 && misc.exit && misc.text.length === 0, JSON.stringify(misc));

  // ---- 9. it never passes through itself: every part clear of every other,
  // wall to wall, except where the pieces of a fork meet
  const self = await page.evaluate(() => {
    const L = window.__lp, T = L.trk, need = L.TK.width + 2 * L.TK.wallT + 0.5;
    const joins = [];
    for (const p of T.order) joins.push(p.S[0], p.S[p.S.length - 1]);
    const atJoin = q => joins.some(j => Math.hypot(q.x - j.x, q.y - j.y, q.z - j.z) < 50);
    const pts = [];
    for (const p of T.order) for (let k = 0; k < p.S.length; k += 4) pts.push({ seg: p.id, q: p.S[k] });
    let min = 1e9, worst = null;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const A = pts[i], B = pts[j];
      if (A.seg === B.seg && Math.abs(A.q.s - B.q.s) < 40) continue;
      if (atJoin(A.q) && atJoin(B.q)) continue;
      const d = Math.hypot(A.q.x - B.q.x, A.q.y - B.q.y, A.q.z - B.q.z);
      if (d < min) { min = d; worst = A.seg + "@" + Math.round(A.q.s) + " / " + B.seg + "@" + Math.round(B.q.s); }
    }
    let ground = 1e9;
    for (const p of T.order) for (const q of p.S) if (q.ny > 0.5) ground = Math.min(ground, q.y - L.TK.deckT - Math.max(L.terrainEff(q.x, q.z), L.TUNE.waterLevel));
    return { min: +min.toFixed(1), need: +need.toFixed(1), worst, groundClear: +ground.toFixed(1) };
  });
  check("track: it never passes through itself (every part clear of every other, wall to wall) and never dips into the sand",
    self.min >= self.need && self.groundClear > 0.5, JSON.stringify(self));

  check("track: no browser or frame errors", errors.length === 0, JSON.stringify(errors.slice(0, 5)));

  // ---- the speed pair on the track in PORTRAIT, the way he holds the iPad
  {
    const { page: pp } = await newPage(768, 1024);
    await pp.evaluate(install);
    const pr = await pp.evaluate(() => {
      const tk = window.__tk, L = window.__lp; tk.board(); tk.frame();
      const vis = id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return !e.classList.contains("hidden") && r.width > 20 && r.right <= innerWidth && r.bottom <= innerHeight; };
      return { on: L.trk.on, slow: vis("slowBtn"), fast: vis("fastBtn"), clashes: L.btnSlotClashes().length };
    });
    check("track: in portrait too, the speed pair is on screen while he is on the track, and nothing shares its slots", pr.on && pr.slow && pr.fast && pr.clashes === 0, JSON.stringify(pr));
    await pp.close();
  }
  await page.context().close();
};

// The noisy hand on the track. What it MEANS: keep the finger down; at each
// fork, one time in two, hold a full steer (a random side) through the
// approach. Stuck is: finger down, on the rail, and no ground covered for
// `stuckSecs`. The log is the verdict.
// `leaveAfter`: at that many seconds the hand decides it wants off, and from
// then on means a full steer right at the start deck. It must be off the track
// at the first deck it comes to: within one lap of deciding.
// `force` (v234): { fork: side } -- at that fork the hand always means that side (its draw is still made, so the rest
// of its stream is the seed's own): a run that is sure to hold LEFT at fork B, the huge jump.
async function noisyRun(page, seconds, seed, real, leaveAfter, force) {
  await page.evaluate(install);
  const cdp = await page.context().newCDPSession(page);
  const geo = await page.evaluate(() => {
    window.__tk.board();
    const L = window.__lp;
    return { width: innerWidth, height: innerHeight, dragPx: L.TUNE.car.dragRangeX * innerWidth, dragYPx: L.TUNE.dragRangeY * Math.min(innerWidth, innerHeight) };
  });
  const rand = mulberry(seed), log = [], t0 = Date.now();
  let simT = 0;
  const L = (type, info) => log.push({ real: +((Date.now() - t0) / 1000).toFixed(2), sim: +simT.toFixed(2), type, ...info });
  const hand = makeHand(rand, geo);
  const send = e => e.type === "touchEnd" ? cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    : cdp.send("Input.dispatchTouchEvent", { type: e.type, touchPoints: [{ x: Math.round(e.x), y: Math.round(e.y), id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  const S = { stuck: 0, lastProgT: 0, prog: 0, lastKey: null, forkN: {}, runs0: 0, errors: 0, meaning: {} };
  L("start", { seed, seconds, where: "the start deck" });
  const f0 = await page.evaluate(() => window.__tk.flags());
  Object.assign(S.forkN, f0.forks);
  for (let f = 0; f < seconds * 60; f++) {
    if (real) { const due = t0 + f * 1000 / 60, now = Date.now(); if (due > now) await new Promise(r => setTimeout(r, due - now)); }
    simT = f / 60;
    for (const e of hand.frame(simT, L)) await send(e);
    const o = await page.evaluate(() => {
      const L = window.__lp, T = L.trk, seg = T.segs[T.seg];
      L.update(1 / 60);
      const toFork = seg.fork ? seg.len - T.s : null;
      const left = {}; for (const p of T.order) if (p.fork) left[p.id] = !!p.fork.left;
      return { left, seg: T.seg, s: T.s, v: T.v, air: !!T.air, airTo: T.air && T.air.kind === "gap" ? T.air.to : null, bang: !!T.bang, bounce: !!T.bounce, lift: !!T.lift, on: T.on,
               toFork, approach: seg.fork ? seg.fork.approach : 0, forks: { ...(L.flags.trackForks || {}) }, fe: L.frameErrors || 0 };
    });
    if (o.fe) S.errors = o.fe;
    // (round 3) a landing, by the piece he came down on: in the air for it last frame, on it now
    if (S.airTo && !o.air && o.seg === S.airTo) { S.landings = S.landings || {}; S.landings[S.airTo] = (S.landings[S.airTo] || 0) + 1; }
    S.airTo = o.airTo;
    // what the hand means: at a fork's approach, sometimes a full hold
    if (leaveAfter !== undefined && simT >= leaveAfter && S.decided === undefined) {
      S.decided = simT; S.deckPasses = 0;
      L("decides to leave", { at: o.seg + "@" + Math.round(o.s) });
    }
    if (o.seg === "deck" && S.lastSeg !== "deck" && S.decided !== undefined) S.deckPasses++;
    S.lastSeg = o.seg;
    // flying back to the tower in the net's throw, or riding the lift: the start
    // deck is what is coming, and he holds for it now if he means to
    const toDeck = (o.bounce || o.lift) && S.meaning.deck === undefined;
    const fseg = toDeck ? "deck" : o.seg, toFork = toDeck ? 0 : o.toFork, appr = toDeck ? 0 : o.approach;
    if (toFork !== null && toFork < appr + 40 && S.meaning[fseg] === undefined) {
      // at the deck the fork is the way off: he holds toward it only once he
      // wants to leave; otherwise he means to stay (straight on, or a left)
      let side = fseg === "deck" ? (S.decided !== undefined ? 1 : (rand() < 0.5 ? 0 : -1))
                                    : rand() < 0.5 ? 0 : (rand() < 0.5 ? 1 : -1);
      if (force && force[fseg] !== undefined) side = force[fseg];
      S.meaning[fseg] = side; hand.intent = side; S.intentFor = fseg;
      L("fork ahead", { fork: fseg, means: side === 1 ? (fseg === "deck" ? "hold right (the way off)" : "hold right (stunt)") : side === -1 ? (o.left && o.left[fseg] ? "hold left (the loop)" : "hold left (safe)") : "straight (safe)" });
    }
    if (S.decided !== undefined && !o.on) {
      S.left = simT;
      L("left the track", { secsAfterDeciding: +(simT - S.decided).toFixed(1), deckPasses: S.deckPasses });
      break;
    }
    // a fork just taken: its counter ticked this frame
    for (const [k, n] of Object.entries(o.forks)) {
      if ((S.forkN[k] || 0) === n) continue;
      S.forkN[k] = n;
      const [fork, way] = k.split(":");
      const meant = S.meaning[fork] === 1 ? "stunt" : (S.meaning[fork] === -1 && o.left[fork]) ? "left" : "safe";
      L("fork", { fork, meant, took: way, verdict: meant === way ? "ok" : "WRONG WAY" });
      if (meant !== way) S.wrong = (S.wrong || 0) + 1;
      delete S.meaning[fork];
      // let go of THIS fork's hold -- not one already taken up for the next
      if (S.intentFor === fork && hand.intent !== 0) hand.release(simT, L);
      if (S.intentFor === fork) S.intentFor = null;
    }
    if (!o.on && S.decided === undefined && !S.leftUnasked) { S.leftUnasked = 1; L("LEFT THE TRACK UNASKED", { at: simT }); }
    // progress: ground covered on the rail, or a scripted moment (lift, flight, bang, net)
    const key = o.seg + ":" + Math.floor(o.s / 5);
    if (o.air || o.bang || o.bounce || o.lift || key !== S.lastKey) { S.lastProgT = simT; S.lastKey = key; }
    if (simT - S.lastProgT > 20 && hand.down) { S.stuck++; L("STUCK", { seg: o.seg, s: +o.s.toFixed(1), v: +o.v.toFixed(2) }); S.lastProgT = simT; }
    if (o.bounce && !S.inNet) { S.inNet = true; L("net", {}); S.meaning = {}; } else if (!o.bounce) S.inNet = false;
    if (o.bang && !S.inBang) { S.inBang = true; L("bang", { seg: o.seg, s: +o.s.toFixed(1) }); } else if (!o.bang) S.inBang = false;
  }
  await send({ type: "touchEnd" });
  const f1 = await page.evaluate(() => window.__tk.flags());
  const summary = { seconds, seed, runs: f1.runs - f0.runs, crashes: f1.crashes - f0.crashes, peels: f1.peels - f0.peels,
                    gaps: f1.gaps - f0.gaps, stuck: S.stuck, wrongWay: S.wrong || 0, errors: S.errors,
                    forks: Object.fromEntries(Object.keys(f1.forks).map(k => [k, f1.forks[k] - (f0.forks[k] || 0)]).filter(e => e[1])), landings: S.landings || {} };
  if (leaveAfter !== undefined) Object.assign(summary, { decidedAt: S.decided, leftAt: S.left === undefined ? null : +S.left.toFixed(1),
    leftWithinOneLap: S.left !== undefined && S.deckPasses <= 1, deckPasses: S.deckPasses });
  if (leaveAfter === undefined) summary.leftUnasked = S.leftUnasked || 0;
  L("end", summary);
  return { log, summary };
}
module.exports.noisyRun = noisyRun;
module.exports.v234 = { jumpValleyChecks, liftChecks, jumpChecks, jumpClearChecks, jumpCamChecks, jumpAfterChecks, jumpTouchChecks, oldJumpCamCheck, jumpCarChecks, jumpPerf };
module.exports.oldJumpSig = oldJumpSig;
module.exports.jumpInstall = jumpInstall;
module.exports.install = install;

// node scripts/track_checks.js noisy [seconds=300] [seed=1] [root] [--real]
if (require.main === module && process.argv[2] === "noisy") {
  (async () => {
    const path = require("path"), fs = require("fs");
    const { launch, openGame, serve } = require("./art_rig.js");
    const [, , , secs, seed, rootArg] = process.argv;
    const real = process.argv.includes("--real");
    const lv = process.argv.find(a => a.startsWith("--leave="));
    const fc = process.argv.find(a => a.startsWith("--force="));          // --force=main1:-1 (always held left at fork B)
    const force = fc ? Object.fromEntries(fc.slice(8).split(",").map(x => [x.split(":")[0], +x.split(":")[1]])) : undefined;
    const root = path.resolve(rootArg && !rootArg.startsWith("--") ? rootArg : path.join(__dirname, ".."));
    const port = +(process.env.PORT || 8197), srv = serve(root, port), browser = await launch();
    const page = await openGame(browser, port, { width: 820, height: 1180 });
    const res = await noisyRun(page, +(secs || 300), +(seed || 1), real, lv ? +lv.slice(8) : undefined, force);
    for (const e of res.log) if (!["lift", "overshoot"].includes(e.type) || process.env.ALL) console.log(JSON.stringify(e));
    console.log("SUMMARY " + JSON.stringify(res.summary));
    const out = path.resolve(__dirname, "..", "evidence", "track");
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, `noisy-seed${seed || 1}.json`), JSON.stringify(res, null, 1));
    await browser.close(); srv.close();
  })();
}
