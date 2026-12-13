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

- Three.js real-time 3D renderer with a third-person chase camera.
- Procedural Lebanon-inspired city districts with varied building heights,
  facade windows, balconies, shopfronts, rooftop water tanks, solar panels,
  antennas, sidewalks and street trees.
- Existing road-grid coordinates and free-roam simulation retained.
- Day/night lighting, traffic, car paint, engine selection and performance
  upgrade menus.
- Browser-persisted settings and touch controls.

## Engineering status

This is an evolving original browser game, not a one-to-one reproduction of
Need for Speed Underground 2. The current city is a stylized Lebanon-inspired
fictional environment, not a surveyed geographic map. The project should use
original or properly licensed code, models, textures, sounds and other assets;
commercial game source files and extracted proprietary assets are not included.

The bundled Three.js files are distributed under their included MIT license.
