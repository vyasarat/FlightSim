// THE FINISHING PASSES FOR THE REAL GAME (cockpit/next/, the engine spike; after the showpiece's cockpit/look/js/post.js)
//
// The game's frame -- both of look.js's passes, the far sky and then the world -- is drawn into ONE multisampled
// half-float target whose depth is kept (begin() ... end()); then:
//   1. ambient occlusion from that depth (a share of the frame's size, depth-aware blur): the dark in corners and
//      under things. The sky's pass is behind a depth clear, so the sky takes none.
//   2. a composite: the frame times the occlusion (shade goes cool, not grey)
//   3. bloom: a soft-kneed bright pass down a mip chain and back up
//   4. the grade: exposure, the Khronos neutral curve, lift / gain, contrast, saturation, a light vignette, dither,
//      and the display encoding
// `linear` false (the passes switched on without the linear light, ?lt=d alone): the frame is already display
// colours, so step 4 skips the exposure, the curve and the encoding.
// The game's own fog stays the haze: it is tuned so that nothing he aims at is hidden, and the rings ignore it.
// Every number is NEXT.post (tune.js); the tier's buffer sizes NEXT.tiers.
export function makePost(T, renderer, NEXT, linear) {
  const P = NEXT.post;
  const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
  const tri = new T.BufferGeometry();
  tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new T.Mesh(tri, null); quad.frustumCulled = false;
  const qscene = new T.Scene(); qscene.add(quad);
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qscene, cam); };
  const mk = (fs, uniforms) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const HF = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
  const DEPTH = /* glsl */`
    uniform sampler2D tDepth; uniform mat4 uInvProj;
    vec3 viewPos( vec2 uv ) { float d = texture2D( tDepth, uv ).x; vec4 v = uInvProj * vec4( uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 ); return v.xyz / v.w; }`;

  let frame = null, ao0, ao1, comp, mips = [], W = 0, H = 0, opts = { ao: true, aoScale: 0.5, bloomScale: 0.5, samples: 4 };

  const aoMat = mk(/* glsl */`
    ${DEPTH}
    uniform vec2 uPx; uniform float uProjScale; uniform float uRadius; uniform float uIntensity; uniform vec2 uFar;
    varying vec2 vUv;
    float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
    void main() {
      float d = texture2D( tDepth, vUv ).x;
      if ( d >= 0.99999 ) { gl_FragColor = vec4( 1.0 ); return; }
      vec3 P = viewPos( vUv );
      vec3 r = viewPos( vUv + vec2( uPx.x, 0.0 ) ), l = viewPos( vUv - vec2( uPx.x, 0.0 ) );
      vec3 u = viewPos( vUv + vec2( 0.0, uPx.y ) ), b = viewPos( vUv - vec2( 0.0, uPx.y ) );
      vec3 dx = abs( r.z - P.z ) < abs( P.z - l.z ) ? r - P : P - l;
      vec3 dy = abs( u.z - P.z ) < abs( P.z - b.z ) ? u - P : P - b;
      vec3 N = normalize( cross( dx, dy ) );
      float dist = - P.z;
      float R = uRadius * ( 1.0 + dist * 0.03 );          // a wider reach far away: buildings and trees sit in their own shade
      float rpx = clamp( R * uProjScale / dist, 3.0, 70.0 );
      float n = ign( gl_FragCoord.xy );
      float sum = 0.0;
      const int NS = 11;
      for ( int i = 0; i < NS; i ++ ) {
        float a = ( float( i ) + n ) / float( NS );
        float ang = a * 6.2831853 * 2.61 + n * 6.2831853;
        vec2 off = vec2( cos( ang ), sin( ang ) ) * ( 0.08 + a ) * rpx * uPx;
        vec3 v = viewPos( vUv + off ) - P;
        float vv = dot( v, v ), vn = dot( v, N );
        float f = max( 1.0 - vv / ( R * R ), 0.0 );
        sum += f * f * max( vn - 0.012 * dist - 0.01, 0.0 ) / ( vv + 0.004 * R * R );
      }
      float ao = max( 0.0, 1.0 - sum * uIntensity * R * 2.0 / float( NS ) );
      ao = mix( ao, 1.0, smoothstep( uFar.x, uFar.y, dist ) );
      gl_FragColor = vec4( ao, dist, 0.0, 1.0 );
    }`, { tDepth: { value: null }, uInvProj: { value: new T.Matrix4() }, uPx: { value: new T.Vector2() }, uProjScale: { value: 1 }, uRadius: { value: P.ao.radius }, uIntensity: { value: P.ao.intensity }, uFar: { value: new T.Vector2(P.ao.farFade[0], P.ao.farFade[1]) } });

  const blurMat = mk(/* glsl */`
    uniform sampler2D tAO; uniform vec2 uDir; varying vec2 vUv;
    void main() {
      vec2 c = texture2D( tAO, vUv ).xy;
      float sum = c.x * 0.2, wsum = 0.2;
      for ( int i = -4; i <= 4; i ++ ) {
        if ( i == 0 ) continue;
        vec2 s = texture2D( tAO, vUv + uDir * float( i ) ).xy;
        float w = ( 0.18 - 0.03 * abs( float( i ) ) ) * max( 0.0, 1.0 - abs( s.y - c.y ) / ( 0.04 * c.y + 0.05 ) );
        sum += s.x * w; wsum += w;
      }
      gl_FragColor = vec4( sum / wsum, c.y, 0.0, 1.0 );
    }`, { tAO: { value: null }, uDir: { value: new T.Vector2() } });

  const compMat = mk(/* glsl */`
    uniform sampler2D tScene; uniform sampler2D tAO; uniform sampler2D tDepth; uniform float uAO; uniform vec3 uTint;
    varying vec2 vUv;
    void main() {
      vec3 col = texture2D( tScene, vUv ).rgb;
      if ( uAO > 0.0 && texture2D( tDepth, vUv ).x < 0.99999 ) col *= pow( vec3( mix( 1.0, texture2D( tAO, vUv ).x, uAO ) ), uTint );
      gl_FragColor = vec4( col, 1.0 );
    }`, { tScene: { value: null }, tAO: { value: null }, tDepth: { value: null }, uAO: { value: 1 }, uTint: { value: new T.Vector3(...P.ao.tint) } });

  // bloom: 13-tap downsample (a soft knee on the first), 9-tap tent upsample
  const downMat = mk(/* glsl */`
    uniform sampler2D tSrc; uniform vec2 uPx; uniform float uKnee; varying vec2 vUv;
    vec3 pre( vec3 c ) {
      if ( uKnee <= 0.0 ) return c;
      c = min( c, vec3( 40.0 ) );
      float br = max( c.r, max( c.g, c.b ) );
      float soft = clamp( br - uKnee + 0.5, 0.0, 1.0 ); soft = soft * soft * 0.5;
      return c * max( soft, br - uKnee ) / max( br, 1e-4 );
    }
    void main() {
      vec3 a = pre( texture2D( tSrc, vUv + uPx * vec2( -2.0, 2.0 ) ).rgb ), b = pre( texture2D( tSrc, vUv + uPx * vec2( 0.0, 2.0 ) ).rgb ), c = pre( texture2D( tSrc, vUv + uPx * vec2( 2.0, 2.0 ) ).rgb );
      vec3 d = pre( texture2D( tSrc, vUv + uPx * vec2( -2.0, 0.0 ) ).rgb ), e = pre( texture2D( tSrc, vUv ).rgb ), f = pre( texture2D( tSrc, vUv + uPx * vec2( 2.0, 0.0 ) ).rgb );
      vec3 g = pre( texture2D( tSrc, vUv + uPx * vec2( -2.0, -2.0 ) ).rgb ), h = pre( texture2D( tSrc, vUv + uPx * vec2( 0.0, -2.0 ) ).rgb ), i = pre( texture2D( tSrc, vUv + uPx * vec2( 2.0, -2.0 ) ).rgb );
      vec3 j = pre( texture2D( tSrc, vUv + uPx * vec2( -1.0, 1.0 ) ).rgb ), k = pre( texture2D( tSrc, vUv + uPx * vec2( 1.0, 1.0 ) ).rgb );
      vec3 l = pre( texture2D( tSrc, vUv + uPx * vec2( -1.0, -1.0 ) ).rgb ), m = pre( texture2D( tSrc, vUv + uPx * vec2( 1.0, -1.0 ) ).rgb );
      gl_FragColor = vec4( e * 0.125 + ( a + c + g + i ) * 0.03125 + ( b + d + f + h ) * 0.0625 + ( j + k + l + m ) * 0.125, 1.0 );
    }`, { tSrc: { value: null }, uPx: { value: new T.Vector2() }, uKnee: { value: 0 } });
  const upMat = mk(/* glsl */`
    uniform sampler2D tSrc; uniform vec2 uPx; varying vec2 vUv;
    void main() {
      vec3 s = texture2D( tSrc, vUv ).rgb * 4.0;
      s += ( texture2D( tSrc, vUv + uPx * vec2( 1.0, 0.0 ) ).rgb + texture2D( tSrc, vUv + uPx * vec2( -1.0, 0.0 ) ).rgb + texture2D( tSrc, vUv + uPx * vec2( 0.0, 1.0 ) ).rgb + texture2D( tSrc, vUv + uPx * vec2( 0.0, -1.0 ) ).rgb ) * 2.0;
      s += texture2D( tSrc, vUv + uPx ).rgb + texture2D( tSrc, vUv - uPx ).rgb + texture2D( tSrc, vUv + uPx * vec2( 1.0, -1.0 ) ).rgb + texture2D( tSrc, vUv + uPx * vec2( -1.0, 1.0 ) ).rgb;
      gl_FragColor = vec4( s / 16.0, 1.0 );
    }`, { tSrc: { value: null }, uPx: { value: new T.Vector2() } });
  upMat.blending = T.AdditiveBlending; upMat.transparent = true;

  const finalMat = mk(/* glsl */`
    uniform sampler2D tComp; uniform sampler2D tBloom; uniform float uBloom; uniform float uExposure; uniform vec3 uLift; uniform vec3 uGain;
    uniform float uSat; uniform float uContrast; uniform float uVignette; uniform float uAspect; uniform float uLinear; uniform float uGamma;
    varying vec2 vUv;
    // the Khronos PBR Neutral curve: hue and saturation kept until the very top (his red plane stays red)
    vec3 neutral( vec3 c ) {
      float x = min( c.r, min( c.g, c.b ) );
      float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
      c -= offset;
      float peak = max( c.r, max( c.g, c.b ) );
      if ( peak < 0.76 ) return c;
      float d = 1.0 - 0.76;
      float newPeak = 1.0 - d * d / ( peak + d - 0.76 );
      c *= newPeak / peak;
      float g = 1.0 - 1.0 / ( 0.15 * ( peak - newPeak ) + 1.0 );
      return mix( c, vec3( newPeak ), g );
    }
    float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
    void main() {
      vec3 col = texture2D( tComp, vUv ).rgb + texture2D( tBloom, vUv ).rgb * uBloom;
      vec3 g;
      if ( uLinear > 0.5 ) {
        col = neutral( col * uExposure );
        // the grade: the shadows lifted toward blue, the highlights pulled warm
        float l = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) );
        col = max( col * mix( vec3( 1.0 ), uGain, smoothstep( 0.0, 0.7, l ) ) + uLift * ( 1.0 - smoothstep( 0.0, 0.45, l ) ), 0.0 );
        g = pow( col, vec3( 1.0 / uGamma ) );
      } else g = clamp( col, 0.0, 1.0 );
      g = mix( vec3( 0.5 ), g, uContrast );
      float lg = dot( g, vec3( 0.2126, 0.7152, 0.0722 ) );
      g = mix( vec3( lg ), g, uSat );
      vec2 q = ( vUv - 0.5 ) * vec2( uAspect > 1.0 ? 1.0 : uAspect, uAspect > 1.0 ? 1.0 / uAspect : 1.0 );
      g *= 1.0 - uVignette * smoothstep( 0.25, 0.85, length( q ) * 1.25 );
      g += ( ign( gl_FragCoord.xy ) - 0.5 ) / 255.0;
      gl_FragColor = vec4( clamp( g, 0.0, 1.0 ), 1.0 );
    }`, {
    tComp: { value: null }, tBloom: { value: null }, uBloom: { value: linear ? P.bloom.strength : P.bloom.strengthDisplay }, uExposure: { value: NEXT.tone.exposure },
    uLift: { value: new T.Vector3(...P.grade.lift) }, uGain: { value: new T.Vector3(...P.grade.gain) }, uSat: { value: linear ? P.grade.sat : 1 }, uContrast: { value: linear ? P.grade.contrast : 1 },
    uVignette: { value: P.vignette }, uAspect: { value: 1 }, uLinear: { value: linear ? 1 : 0 }, uGamma: { value: NEXT.tone.gamma },
  });

  function resize(w, h, o) {
    Object.assign(opts, o || {});
    W = w; H = h;
    for (const t of [frame, ao0, ao1, comp, ...mips]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); }
    const depth = new T.DepthTexture(w, h, T.UnsignedIntType);
    depth.minFilter = depth.magFilter = T.NearestFilter;
    frame = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: opts.samples, depthTexture: depth, depthBuffer: true, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    const aw = Math.max(2, Math.round(w * opts.aoScale)), ah = Math.max(2, Math.round(h * opts.aoScale));
    ao0 = new T.WebGLRenderTarget(aw, ah, HF); ao1 = new T.WebGLRenderTarget(aw, ah, HF);
    comp = new T.WebGLRenderTarget(w, h, HF);
    mips = [];
    let mw = Math.round(w * opts.bloomScale), mh = Math.round(h * opts.bloomScale);
    for (let i = 0; i < P.bloom.mips && mw > 8 && mh > 8; i++) { mips.push(new T.WebGLRenderTarget(mw, mh, HF)); mw = Math.round(mw / 2); mh = Math.round(mh / 2); }
    finalMat.uniforms.uAspect.value = w / h;
  }

  // the game draws into `frame` (light.js points the renderer at it), then end() finishes it onto the screen
  function end(camera) {
    const tone = renderer.toneMapping, auto = renderer.autoClear, info = renderer.info, reset = info.autoReset;
    renderer.toneMapping = T.NoToneMapping; renderer.autoClear = true; info.autoReset = false;
    try {
      const inv = camera.projectionMatrixInverse;
      if (opts.ao) {
        const u = aoMat.uniforms;
        u.tDepth.value = frame.depthTexture; u.uInvProj.value.copy(inv); u.uPx.value.set(1 / ao0.width, 1 / ao0.height);
        u.uProjScale.value = 0.5 * ao0.height * camera.projectionMatrix.elements[5];
        pass(aoMat, ao0);
        blurMat.uniforms.tAO.value = ao0.texture; blurMat.uniforms.uDir.value.set(1 / ao0.width, 0); pass(blurMat, ao1);
        blurMat.uniforms.tAO.value = ao1.texture; blurMat.uniforms.uDir.value.set(0, 1 / ao0.height); pass(blurMat, ao0);
      }
      const c = compMat.uniforms;
      c.tScene.value = frame.texture; c.tAO.value = ao0.texture; c.tDepth.value = frame.depthTexture; c.uAO.value = opts.ao ? 1 : 0;
      pass(compMat, comp);
      let src = comp;
      for (let i = 0; i < mips.length; i++) {
        downMat.uniforms.tSrc.value = src.texture; downMat.uniforms.uPx.value.set(1 / src.width, 1 / src.height);
        downMat.uniforms.uKnee.value = i === 0 ? (linear ? P.bloom.knee : P.bloom.kneeDisplay) : 0;
        pass(downMat, mips[i]); src = mips[i];
      }
      renderer.autoClear = false;
      for (let i = mips.length - 1; i > 0; i--) {
        upMat.uniforms.tSrc.value = mips[i].texture; upMat.uniforms.uPx.value.set(1 / mips[i].width, 1 / mips[i].height);
        pass(upMat, mips[i - 1]);
      }
      renderer.autoClear = true;
      finalMat.uniforms.tComp.value = comp.texture; finalMat.uniforms.tBloom.value = mips[0].texture;
      pass(finalMat, null);
    } finally {
      renderer.setRenderTarget(null);
      renderer.toneMapping = tone; renderer.autoClear = auto; info.autoReset = reset;
    }
  }
  return { resize, end, get frame() { return frame; }, get size() { return [W, H]; }, get opts() { return opts; }, final: finalMat, aoMat };
}
