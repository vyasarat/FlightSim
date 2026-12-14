// EVERY NUMBER OF THE NEW LIGHT (cockpit/next/, the engine spike). The game's own numbers stay in cockpit/js/tune.js;
// nothing here is read by his game.
export const NEXT = {
  // what a quality tier costs (?q=): MSAA samples of the frame, the occlusion and bloom buffers' share of the frame,
  // the two shadow maps, and how far the standard materials reach: `vehicle` his vehicle only (lookmat.js's table),
  // `objects` everything built but the ground, `all` the ground too
  tiers: {
    high: { samples: 4, ao: true, aoScale: 0.5, bloomScale: 0.5, shadowHero: 2048, shadowWide: 4096, standard: 'all' },
    med: { samples: 4, ao: true, aoScale: 0.5, bloomScale: 0.25, shadowHero: 2048, shadowWide: 2048, standard: 'objects' },
    low: { samples: 2, ao: false, aoScale: 0.5, bloomScale: 0.25, shadowHero: 1024, shadowWide: 1024, standard: 'vehicle' },
  },
  // (a) colour and tone. The palette is authored as display colours; `gamma` takes them to linear light in the
  // shader. `exposure` and the Khronos neutral curve bring the lit frame back (the curve leaves a colour alone until
  // near white, so his red plane stays red). Unlit things -- rings, lamps, signals, runway paint, the sky -- are
  // written so that they come out of the curve as authored.
  tone: { gamma: 2.2, exposure: 0.85 },
  // the game's two lights under linear light: the sun stronger against the fill (in display space a 3:1 light ratio
  // reads as 1.6:1 once encoded), and with (b) the fill handed to the sky's own light
  light: {
    sunGain: 1.55, hemiGain: 0.9,          // (a) alone: the hemisphere fill is still the only ambient
    sunGainEnv: 1.75, hemiGainEnv: 0.3,    // (b): the environment is the ambient; a little of the fill kept as bounce
    envIntensity: 1.0, envDiffuse: 0.85,    // (b) scene.environmentIntensity, and the share of it that lights (lookmat.js cut it to its own)
    envIntensityLegacy: 1.0,               // (b) without (a): the game's gamma-space light, lookmat.js's own share kept
    envSun: 6, envGlow: 0.3,               // (b) the sun in lookmat.js's map (its own: 36 and 0.55)
    vehEnv: 0.55,                          // (b) lookmat.js's envMapIntensity table for his vehicle, times this
    envSat: 0.25, envTint: [1.06, 1.0, 0.92],   // (b) the ambient share of the map: how much of its colour is kept, and a warm tint
  },
  // (b) Lambert / Phong -> standard, in place: roughness from Phong's shininess (1 - shininess / shinyOver, clamped),
  // Lambert's own; a Phong material with a bright specular is part metal
  mat: {
    lambertRough: 0.88, phongRough: [0.42, 0.95], shinyOver: 150,
    metalSpecular: 0.2, metal: 0.35, envMapIntensity: 1.0,
    sweepEvery: 30,                        // frames between looks for materials the world has since built
  },
  // (c) shadows: the game's tight box on him (lookmat.js) keeps the first map; a second, wide box round what the
  // camera looks at carries the buildings', trees' and traffic's shadows. One sun: the wide light adds no light.
  shadow: {
    heroSoft: 2.4, wideSoft: 1.6,          // the blur of each, in texels (r187's PCF: five taps on a rotated disk)
    wide: 150, wideAhead: 0.55,            // the wide box's half-size (m) and how far ahead of the camera its middle sits (x wide)
    wideDepth: 900, wideBias: -0.0006, wideNormalBias: 0.25,
    blend: [0.82, 1.0],                    // where the tight map hands over to the wide one (share of its half-size)
    intensity: 1e-5,
  },
  // (d) the finishing passes
  post: {
    ao: { radius: 0.9, intensity: 1.1, farFade: [250, 700], tint: [1.25, 1.1, 0.92] },
    bloom: { strength: 0.07, knee: 1.05, mips: 6, strengthDisplay: 0.05, kneeDisplay: 0.92 },
    grade: { lift: [0.006, 0.009, 0.018], gain: [1.03, 1.0, 0.97], sat: 1.07, contrast: 1.06 },
    vignette: 0.16,
  },
};
