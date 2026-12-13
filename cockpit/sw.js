const CACHE_NAME = "little-pilot-cockpit-v246";
const ASSETS = [
  "./",
  "./index.html",
  "./three.min.js",
  "./js/nozoom.js",
  "./GLTFLoader.js",
  "./models/airliner-delta.glb",
  "./models/airliner-emirates.glb",
  "./models/car.glb",
  "./models/cybertruck.glb",
  "./models/corvette.glb",
  "./models/speedboat.glb",
  "./models/yacht.glb",
  "./models/fighter.glb",
  "./models/shuttle-stack.glb",
  "./models/shuttle-orbiter.glb",
  "./js/tune.js",
  "./js/terrain.js",
  "./js/art.js",
  "./textures/atlas.webp",
  "./textures/atlas-detail.webp",
  "./js/scene.js",
  "./js/sky.js",
  "./js/ambient.js",
  "./js/landing.js",
  "./js/solids.js",
  "./js/scenery.js",
  "./js/citydata.js",
  "./js/city.js",
  "./models/city-ny.glb",
  "./models/city-ca.glb",
  "./models/city-ldn.glb",
  "./js/traffic.js",
  "./js/landmarks.js",
  "./js/audio.js",
  "./js/engines.js",
  "./audio/engines/index.json",
  "./js/voice.js",
  "./audio/voice/sat/open.mp3",
  "./audio/voice/sat/step1.mp3",
  "./audio/voice/sat/step2.mp3",
  "./audio/voice/sat/step3.mp3",
  "./audio/voice/sat/step4.mp3",
  "./audio/voice/sat/step5.mp3",
  "./audio/voice/sat/step6.mp3",
  "./audio/voice/sat/step7.mp3",
  "./audio/voice/sat/step8.mp3",
  "./audio/voice/sat/step9.mp3",
  "./audio/voice/sat/step10.mp3",
  "./audio/voice/sat/cheer1.mp3",
  "./audio/voice/sat/cheer2.mp3",
  "./audio/voice/sat/cheer3.mp3",
  "./audio/voice/sat/cheer4.mp3",
  "./audio/voice/sat/cheer5.mp3",
  "./audio/voice/sat/cheer6.mp3",
  "./audio/voice/sat/cheer7.mp3",
  "./audio/voice/sat/cheer8.mp3",
  "./audio/voice/sat/hint1.mp3",
  "./audio/voice/sat/hint2.mp3",
  "./audio/voice/sat/hint3.mp3",
  "./audio/voice/sat/hint4.mp3",
  "./audio/voice/sat/hint5.mp3",
  "./audio/voice/sat/hint6.mp3",
  "./audio/voice/sat/hint7.mp3",
  "./audio/voice/sat/hint8.mp3",
  "./audio/voice/sat/hint9.mp3",
  "./audio/voice/sat/hint10.mp3",
  "./audio/voice/sat/count.mp3",
  "./audio/voice/sat/celebrate.mp3",
  "./js/hud.js",
  "./js/explosion.js",
  "./js/toyfinish.js",
  "./js/vehicle.js",
  "./js/collision.js",
  "./js/state.js",
  "./js/vehicles.js",
  "./js/speed.js",
  "./js/buttons.js",
  "./js/input.js",
  "./js/flight.js",
  "./js/heli.js",
  "./js/rocket.js",
  "./js/recovery.js",
  "./js/rover.js",
  "./js/station.js",
  "./js/eventpool.js",
  "./js/events.js",
  "./js/setpieces.js",
  "./js/marsbase.js",
  "./js/workshop.js",
  "./js/toyworld.js",
  "./js/models.js",
  "./js/vehiclekit.js",
  "./js/highway.js",
  "./js/streets.js",
  "./js/car.js",
  "./js/corvette.js",
  "./js/lights.js",
  "./js/police.js",
  "./js/harbor.js",
  "./js/lock.js",
  "./js/boat.js",
  "./js/yacht.js",
  "./js/seaevents.js",
  "./js/track.js",
  "./js/launchsite.js",
  "./js/rocketsled.js",
  "./js/fireworksbarge.js",
  "./js/titan.js",
  "./js/monstertruck.js",
  "./js/monster.js",
  "./js/heavy.js",
  "./js/shuttle.js",
  "./js/missionkit.js",
  "./js/shuttlemission.js",
  "./js/sledride.js",
  "./js/crane.js",
  "./js/race.js",
  "./js/raceitems.js",
  "./js/raceevents.js",
  "./js/london.js",
  "./js/valley.js",
  "./js/dadmode.js",
  "./js/dadair.js",
  "./js/dad_dam.js",
  "./js/dad_doolittle.js",
  "./js/dad_apollo.js",
  "./js/dad_hudson.js",
  "./js/dad_x1.js",
  "./js/main.js",
  "./js/eject.js",
  // (v246) the parent's measuring page, `?bench=1` (ART.md step 1): loaded only on that param, cached so it runs offline
  "./js/bench.js",
  "./js/vendor/three-r128/CopyShader.js",
  "./js/vendor/three-r128/LuminosityHighPassShader.js",
  "./js/vendor/three-r128/EffectComposer.js",
  "./js/vendor/three-r128/RenderPass.js",
  "./js/vendor/three-r128/ShaderPass.js",
  "./js/vendor/three-r128/UnrealBloomPass.js",
  "./manifest.json",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    // cache: "reload" bypasses the HTTP cache so a long-cached three.min.js
    // can't survive a CACHE_NAME bump.
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS.map((a) => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("little-pilot-cockpit-") && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
      // Only cache good responses: a transient 404/502 must not become permanent.
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }).catch((err) => {
      // (v246) offline, a page opened with a query (`?bench=1`, the parent's measuring page) is the cached page
      if (event.request.mode === "navigate") return caches.match(event.request, { ignoreSearch: true }).then((r) => r || Promise.reject(err));
      throw err;
    }))
  );
});
