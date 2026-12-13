# Credits

Third-party code and assets the game ships, with where each came from and its licence. (ART.md: keep this file.)

## three.js r128 post-processing (v246)

`cockpit/js/vendor/three-r128/`: CopyShader.js, LuminosityHighPassShader.js, EffectComposer.js, RenderPass.js,
ShaderPass.js and UnrealBloomPass.js, copied unchanged from three.js r128's own non-module `examples/js/`
(`three@0.128.0` on npm, the same release as `cockpit/three.min.js`). MIT licence, copyright 2010-2021 three.js
authors; the licence text ships beside them as `LICENSE`. Loaded only by the parent's measuring page (`?bench=1`,
`cockpit/js/bench.js`) for its bloom setting; the game never parses them.

## three.js

`cockpit/three.min.js` and `cockpit/GLTFLoader.js`: three.js r128, MIT licence, copyright 2010-2021 three.js authors.
