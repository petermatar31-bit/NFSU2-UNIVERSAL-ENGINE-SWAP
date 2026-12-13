# NEED FOR LEBANON,RACING WORLD

An original mobile-and-desktop 3D street-racing project inspired by the visual
language and tuning culture of early-2000s underground racing games. The game
keeps its existing 10 × 8 free-roam road grid and develops it into a
Lebanon-inspired urban environment.

## Run locally

Start a local static server from the repository root:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Use WASD or arrow keys on desktop; on phones,
use the on-screen steering, brake and accelerator controls.

## Current systems

- Three.js real-time 3D renderer with switchable chase and hood cameras.
- Procedural Lebanon-inspired city districts with varied building heights,
  facade windows, balconies, shopfronts, rooftop water tanks, solar panels,
  antennas, sidewalks and street trees. Repeated facade windows are GPU-instanced
  to reduce draw calls on mobile devices.
- Lebanon regional setting: Tripoli/Batroun, Byblos, Jounieh Bay, Beirut/Mar Mikhael, Baabda foothills and Sidon Coast. The Sahel Alma–Jounieh road/building layer is now generated from OpenStreetMap ways during the Pages build, projected into the local 3D world, and rendered with instanced road segments and merged building geometry. If the map-data build or fetch fails, the renderer retains the procedural road fallback.
- Existing road-grid coordinates and free-roam simulation retained.
- Day/night lighting, traffic, reflective PBR car materials with a captured
  city environment, car paint, engine selection and performance upgrade menus.
- Performance, Balanced and Cinematic graphics profiles with adjustable shadow
  map resolution.
- Story campaign: Alfred Matar, a 23-year-old mechanic from Sahel Alma in Jounieh, begins with a faded-black BMW M3 E30 featuring a mismatched front bumper, scraped rear quarter and basic steel wheels. The expanded narrative contains 25 chapters and 25 sequential checkpoint events, rival characters and persistent prize-credit rewards.
- Character profile, original illustrated portrait, outfit and starter-car presentation, plus a 25-scene play/pause cinematic with narration text and optional browser speech voiceover. Race checkpoints include a direction arrow and distance.
- Synthesized Web Audio powertrain: RPM-responsive engine tone, automatic gear-shift transients, braking and tire-skid effects. Audio starts only after the player taps the sound control, as required by mobile-browser audio policies.
- Browser-persisted settings and touch controls.

## Engineering status

The 25-chapter/25-event campaign is an expanded content foundation; a verified 50-hour completion time is not yet implemented or measured. The 3D world now has real OpenStreetMap road geometry and building footprints for the Sahel Alma–Jounieh extract, but this is not yet a complete Lebanon-wide map or a 100%-accurate surveyed reconstruction. Other story destinations and checkpoint routes still need real mapped regional data and route validation: that requires licensed/authoritative geographic road and building datasets, terrain/elevation data, landmark references and extensive location-by-location validation. This is an evolving original browser game, not a one-to-one reproduction of
Need for Speed Underground 2. The current city is a stylized Lebanon-inspired
fictional environment, not a surveyed geographic map. The project should use
original or properly licensed code, models, textures, sounds and other assets;
commercial game source files and extracted proprietary assets are not included.

The bundled Three.js files are distributed under their included MIT license.
