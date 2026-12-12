# Midnight Beirut — Street Run

A free, original 3D browser driving prototype with a fictional Beirut-inspired
city grid and a third-person chase camera. It runs on desktop and mobile
browsers without a game download.

## Play

From this directory, start a local server:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Drive with **WASD** or the arrow keys; on phones,
use the on-screen steering, brake, and accelerator buttons.

## Prototype features

- Third-person 3D free drive with moving traffic, a coast-side city grid, and
  day/night lighting.
- Original procedural 3D cars and city blocks with night lighting, detailed
  streets, a coast-side environment, and paint selection for the 29-car roster.
- Performance, graphics, and body-shop panels.
- Engine swaps and three upgrade stages using the existing engine-swap
  controller and performance-shop modules.
- Synthesized Web Audio engine preview; it is not a recording of a real car.
- Engine selection, upgrades, paint, traffic, and display settings saved in
  browser storage.

This is a lightweight, stylized 3D prototype, not a geographically accurate
Lebanon map or a production-scale racing game. Scene models are original
procedural geometry; the existing car roster is reference data and is not
accompanied by game models or textures. Three.js is bundled locally under its
MIT license. Engine specifications in the catalogue are approximate reference
values. No commercial game files or extracted game assets are included.
