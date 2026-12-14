// THE LIGHT PRESETS (the showpiece): every number of a time of day in one place. Colours are linear RGB.
// The world looks down the runway along -Z; azimuth is measured from that direction, positive to the right.
export const PRESETS = {
  // golden hour: the sun low ahead and to the left, so the plane's near side is lit, shadows run long toward the
  // camera's right, the city stands hazy against the glow and the water carries the glitter
  golden: {
    sunAz: -21, sunEl: 12,
    sunLight: [1.0, 0.62, 0.34], sunIntensity: 5.4,
    sunCol: [1.0, 0.62, 0.3],
    zenith: [0.09, 0.2, 0.5], horizonSun: [1.05, 0.56, 0.3], horizonAnti: [0.5, 0.42, 0.6], ground: [0.13, 0.12, 0.11],
    glow: [1.3, 9.0, 2.6, 1.0],
    cloudLit: [1.6, 0.85, 0.5], cloudDark: [0.3, 0.27, 0.44], cloud: [0.56, 0.95],
    envIntensity: 1.0, exposure: 0.76,
    haze: [0.00052, 0.012, 0.9],          // density per metre, fall with height, the most it may hide
    hazeTint: [1.0, 0.92, 0.86],
    windowsLit: 0.08, lampGlow: 1.0,
    grade: { lift: [0.012, 0.016, 0.034], gain: [1.06, 1.0, 0.92], sat: 1.12, contrast: 1.08 },
    bloom: 0.085, vignette: 0.3,
    water: { deep: [0.015, 0.06, 0.1], shallow: [0.05, 0.16, 0.2] },
    shimmer: 1.0,
  },
  // clear midday: a high sun from behind the right shoulder, blue air, white puffs
  midday: {
    sunAz: 128, sunEl: 50,
    sunLight: [1.0, 0.95, 0.86], sunIntensity: 5.2,
    sunCol: [1.0, 0.96, 0.88],
    zenith: [0.1, 0.3, 0.8], horizonSun: [0.62, 0.8, 1.0], horizonAnti: [0.55, 0.75, 1.0], ground: [0.2, 0.22, 0.2],
    glow: [0.4, 8.0, 1.0, 1.0],
    cloudLit: [1.55, 1.52, 1.5], cloudDark: [0.5, 0.58, 0.74], cloud: [0.53, 0.95],
    envIntensity: 1.1, exposure: 0.74,
    haze: [0.00042, 0.006, 0.82],
    hazeTint: [1.0, 1.0, 1.0],
    windowsLit: 0.0, lampGlow: 0.3,
    grade: { lift: [0.008, 0.012, 0.022], gain: [1.03, 1.0, 0.97], sat: 1.2, contrast: 1.08 },
    bloom: 0.06, vignette: 0.24,
    water: { deep: [0.01, 0.07, 0.14], shallow: [0.04, 0.2, 0.27] },
    shimmer: 0.5,
  },
};
