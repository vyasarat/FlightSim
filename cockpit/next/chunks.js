// THE NEW LIGHT'S SHADER CHUNKS (cockpit/next/, the engine spike). Patched once, before the game's first script, so
// every program the game compiles has them. Each part is its own switch (boot.js: ?lt=a,b,c,d).
//
// (a) LINEAR LIGHT WITHOUT TOUCHING A COLOUR. Every colour in the game is a display colour (a hex in TUNE.palette, a
// vertex colour baked by Blender, a canvas texture) and its shader patches (art.js, lookcity.js, vehiclekit.js) do
// their arithmetic on display colours. Turning three's colour management on would convert some of those and not
// others. Instead the conversion is ONE line in the shader, after every patch has run and before any light:
//   lit materials (Lambert, Phong, standard): diffuseColor and the emissive go to linear at the top of the
//     lights_*_fragment chunk (the last thing before lighting; art.js writes at specularmap_fragment, before it);
//   unlit ones (basic, points, sprites, lines): the finished colour goes to linear at opaque_fragment, times G.
// G is 1 when the frame is drawn straight to the screen (three then tone-maps the lit ones and encodes everything:
// an unlit colour comes out exactly as authored). With the finishing passes (d) the frame is linear HDR and the
// passes expose, tone-map and encode it all: G = 1 / exposure, so an unlit colour still comes out as authored (the
// neutral curve leaves it alone below 0.76) -- and anything unlit and bright sits above 1.0 in the buffer, where the
// bloom finds it. The fog's colour gets the same treatment in that mode (it is mixed after the light).
// Custom ShaderMaterials (the sky, the stars, glows) are not chunks: light.js wraps their main().
//
// (c) TWO SHADOW MAPS, ONE SUN (the showpiece's patch, turned round): light 0 is the game's sun with its tight map on
// him; light 1 is a wide box that adds no light. Light 0 reads the tight map where it reaches and the wide one
// elsewhere.

const done = [], missed = [];
function rep(T, name, from, to) {
  const s = T.ShaderChunk[name];
  if (typeof s !== 'string' || !s.includes(from)) { missed.push(name + ': ' + String(from).slice(0, 50)); return; }
  T.ShaderChunk[name] = s.replace(from, to); done.push(name);
}
function pre(T, name, code) {
  if (typeof T.ShaderChunk[name] !== 'string') { missed.push(name); return; }
  T.ShaderChunk[name] = code + '\n' + T.ShaderChunk[name]; done.push(name);
}

export function patchLight(T, parts, NEXT) {
  if (parts.a) {
    const g = (+NEXT.tone.gamma).toFixed(3), G = (parts.d ? 1 / NEXT.tone.exposure : 1).toFixed(5);
    T.ShaderChunk.common += `
#define NEXT_G ${G}
vec3 nextLin( vec3 c ) { c = max( c, vec3( 0.0 ) ); return pow( min( c, vec3( 1.0 ) ), vec3( ${g} ) ) * max( c, vec3( 1.0 ) ); }   // (over 1 -- an HDR glint, a glow -- it is already light: left as it is)
`;
    const lit = 'diffuseColor.rgb = nextLin( diffuseColor.rgb ); totalEmissiveRadiance = nextLin( totalEmissiveRadiance ) * NEXT_G;';
    for (const k of ['lights_lambert_fragment', 'lights_phong_fragment', 'lights_physical_fragment', 'lights_toon_fragment']) pre(T, k, lit);
    pre(T, 'opaque_fragment', `#if ! defined( LAMBERT ) && ! defined( PHONG ) && ! defined( STANDARD ) && ! defined( TOON ) && ! defined( NEXT_RAW )
	outgoingLight = nextLin( outgoingLight ) * NEXT_G;
#endif`);
    if (parts.d) {
      T.ShaderChunk.fog_pars_fragment += `
#ifdef USE_FOG
	#ifdef NEXT_RAW
		#define nextFog( c ) ( c )
	#else
		#define nextFog( c ) ( pow( clamp( c, vec3( 0.0 ), vec3( 1.0 ) ), vec3( ${g} ) ) * ${G} )
	#endif
#endif
`;
      rep(T, 'fog_fragment', 'mix( gl_FragColor.rgb, fogColor, fogFactor )', 'mix( gl_FragColor.rgb, nextFog( fogColor ), fogFactor )');
    }
  }
  if (parts.c) {
    const B = NEXT.shadow.blend;
    T.ShaderChunk.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
float nextSunShadow() {
	DirectionalLightShadow s0 = directionalLightShadows[ 0 ];
	DirectionalLightShadow s1 = directionalLightShadows[ 1 ];
	float wide = getShadow( directionalShadowMap[ 1 ], s1.shadowMapSize, s1.shadowIntensity, s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[ 1 ] );
	vec3 q = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;
	vec2 e = abs( q.xy - 0.5 ) * 2.0;
	float edge = max( e.x, e.y );
	if ( edge < 1.0 && q.z > 0.0 && q.z < 1.0 ) {
		float tight = getShadow( directionalShadowMap[ 0 ], s0.shadowMapSize, s0.shadowIntensity, s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[ 0 ] );
		return min( wide, mix( tight, 1.0, smoothstep( ${(+B[0]).toFixed(3)}, ${(+B[1]).toFixed(3)}, edge ) ) );
	}
	return wide;
}
#endif
`;
    const from = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
    rep(T, 'lights_fragment_begin', from, `
		#if NUM_DIR_LIGHT_SHADOWS > 1
			directLight.color *= ( directLight.visible && receiveShadow ) ? ( UNROLLED_LOOP_INDEX == 0 ? nextSunShadow() : 1.0 ) : 1.0;
		#else
			${from}
		#endif`);
  }
  return { done, missed };
}
