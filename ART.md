# Art sprint (the parent, 2026-12-12)

The game looks flat and cheap next to good browser games, and nobody has ever worked on its looks.
Fix that without losing readability. Queued right after his current shuttle acts (`QUEUE.md`).

- **Target look:** `reference/look-target.png`, saved there by the parent. `reference/` is gitignored, and the deploy ships only
  `cockpit/`, so it never reaches the repo or the server. Chunky rounded shapes, textured surfaces,
  soft warm light and shadows, lots of small props, one consistent toy-like style.
- **Stay on three.js r128:** no upgrade, no build step.
- **Draw calls:** under 250 in the busiest view.

## Readability first

- The brightest colours and the rim light are only for his vehicle and the things he acts on.
- Fog never hides the next ring.
- Anything between the camera and his vehicle fades.

## Step 1: measure on the real iPad

Build a hidden page, `?bench=1`, that flies a fixed 20-second path over the New York runway and
tests one setting at a time:

- pixel ratio 1 / 1.5 / 2
- log depth on / off
- shadows off / 1024 / 2048
- bloom on / off, at half resolution
- tone mapping
- instanced vs merged props

The screen caps at 60, so it also draws the scene 2x and 4x per frame to show the spare headroom.
Big green / amber / red bars, so the parent can photograph the result. Every "too slow for an
iPad" rule is a guess until that photo arrives.

## Step 2: one slice, the New York runway at take-off, looking at the city and the sea

In this order, one commit each, with before and after pictures from the same spot:

1. Drop the logarithmic depth buffer: set near/far per scene, and layer the far sky and the
   planets in space. It costs a lot on this GPU.
2. A gradient sky dome with a sun glow, and fog in the horizon's colour, so the distance fades into
   sky, not grey.
3. One lighting rig: a warm sun plus a sky light that is cool above and warm below, so shadows are
   bluish, not black.
4. One shared colour atlas where every colour is a soft vertical gradient, used by everything, so
   far more geometry merges.
5. Bevel the boxes, and bake soft contact shadows into vertex colours, in the Blender city
   generator (`scripts/city/`).
6. A soft blob shadow under every vehicle and prop, and one tight real shadow that follows him.
7. Water that looks like water: moving sparkle, sky colour at glancing angles, foam at the shore.
8. Props, lots of them: awnings, benches, lamps, planters, crates, boats, flags, trees that sway.
   - Use free CC0 sets, recoloured to the game's palette through the Blender pipeline: KayKit
     City Builder Bits, Kenney City Kits and Car Kit, Quaternius nature.
   - Show them to the parent in the slice before spreading them.
   - Build the landmarks with the generator, in the same style.
   - Keep a CREDITS file.
   - Not Hunyuan3D, and not Tripo's free tier.
9. His own vehicle: a rim of light, squash and stretch on take-off and landing, a dust puff.
10. Bloom, only if step 1 shows the iPad can afford it. CLAUDE.md's "no post-processing" rule
    stands until then.

## Then

Show the parent the slice at day, dusk and night, next to the reference. If they say it is clearly
better:

- Roll it across the world, one place per release, through one shared style file: the palette,
  the materials, and lighting presets per place.
- Update CLAUDE.md's rendering rules to match what the iPad measurement showed.
