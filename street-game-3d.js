import { createLebanonDistrict } from "./city-world.js";
import * as THREE from "./vendor/three.module.min.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

const SCALE = 0.1;
const GRID = 42;
const ROAD_WIDTH = 15.4;
const WORLD_WIDTH = 420;
const WORLD_DEPTH = 336;

const PLAYER_MODEL =
  "./assets/rachels_nissan_350z_nfs_underground_2.glb";

export function createStreetRenderer(canvas, traffic) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance"
  });

  // Soft shadow support
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#070e1a");
  scene.fog = new THREE.Fog("#070e1a", 85, 360);

  const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 700);

  const ambient = new THREE.HemisphereLight("#b9d9f5", "#252b35", 1.25);
  const sun = new THREE.DirectionalLight("#ffe0b2", 2.0);

  sun.position.set(-70, 120, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -220;
  sun.shadow.camera.right = 220;
  sun.shadow.camera.top = 180;
  sun.shadow.camera.bottom = -180;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 320;
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.025;

  scene.add(ambient, sun);

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_WIDTH, WORLD_DEPTH),
    new THREE.MeshStandardMaterial({
      color: "#77766d",
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.position.set(WORLD_WIDTH / 2, -0.35, WORLD_DEPTH / 2);
  scene.add(ground);

  // Asphalt
  const asphaltCanvas = document.createElement("canvas");
  asphaltCanvas.width = 256;
  asphaltCanvas.height = 256;

  const ctx = asphaltCanvas.getContext("2d");
  ctx.fillStyle = "#292c30";
  ctx.fillRect(0, 0, 256, 256);

  let seed = 17;

  function random() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  for (let i = 0; i < 7000; i++) {
    const shade = Math.floor(35 + random() * 35);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(random() * 256, random() * 256, 2, 2);
  }

  const asphaltTexture = new THREE.CanvasTexture(asphaltCanvas);
  asphaltTexture.colorSpace = THREE.SRGBColorSpace;
  asphaltTexture.wrapS = THREE.RepeatWrapping;
  asphaltTexture.wrapT = THREE.RepeatWrapping;

  const roadMaterial = new THREE.MeshStandardMaterial({
    map: asphaltTexture,
    color: "#ffffff",
    roughness: 0.95
  });

  function addRoad(width, depth, x, z) {
    const material = roadMaterial.clone();
    material.map = asphaltTexture.clone();
    material.map.repeat.set(
      Math.max(1, width / 12),
      Math.max(1, depth / 12)
    );

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      material
    );

    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    road.position.set(x, -0.12, z);
    scene.add(road);
  }

  for (let x = 0; x <= 9; x++) {
    addRoad(ROAD_WIDTH, WORLD_DEPTH, x * GRID, WORLD_DEPTH / 2);
  }

  for (let z = 0; z <= 7; z++) {
    addRoad(WORLD_WIDTH, ROAD_WIDTH, WORLD_WIDTH / 2, z * GRID);
  }

  // Road markings
  const lineMaterial = new THREE.MeshBasicMaterial({
    color: "#d7b46b"
  });

  for (let x = 0; x <= 9; x++) {
    for (let z = 8; z < WORLD_DEPTH - 8; z += 9) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.04, 3.2),
        lineMaterial
      );

      line.position.set(x * GRID, -0.045, z);
      scene.add(line);
    }
  }

  for (let z = 0; z <= 7; z++) {
    for (let x = 8; x < WORLD_WIDTH - 8; x += 9) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.04, 0.18),
        lineMaterial
      );

      line.position.set(x, -0.045, z * GRID);
      scene.add(line);
    }
  }

  // City buildings
  const buildingColors = [
    "#777b80",
    "#91877b",
    "#687783",
    "#88736f",
    "#777d78",
    "#9a907e"
  ];

  const buildingMaterials = buildingColors.map(color =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.82,
      metalness: 0.08
    })
  );

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: "#ffd69a",
    emissive: "#ff9b42",
    emissiveIntensity: 1.2,
    roughness: 0.35
  });

  for (let gx = 0; gx < 10; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      const x = gx * GRID + GRID / 2;
      const z = gz * GRID + GRID / 2;

      const height = 8 + ((gx * 7 + gz * 13) % 13);
      const width = 22.6;
      const depth = 22.6;

      const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        buildingMaterials[(gx * 3 + gz * 5) % buildingMaterials.length]
      );

      building.position.set(x, height / 2, z);
      building.castShadow = true;
      building.receiveShadow = true;
      scene.add(building);

      // Windows
      for (let y = 2.2; y < height - 1; y += 2.5) {
        for (let column = 0; column < 4; column++) {
          const offset = (column - 1.5) * 4.2;

          const frontWindow = new THREE.Mesh(
            new THREE.BoxGeometry(1.25, 0.9, 0.08),
            windowMaterial
          );

          frontWindow.position.set(
            x + offset,
            y,
            z + depth / 2 + 0.08
          );

          scene.add(frontWindow);
        }
      }
    }
  }

  // Streetlights
  const poleMaterial = new THREE.MeshStandardMaterial({
    color: "#30353b",
    metalness: 0.75,
    roughness: 0.35
  });

  const lampMaterial = new THREE.MeshBasicMaterial({
    color: "#ffe0a0"
  });

  for (let gx = 0; gx < 10; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      if ((gx + gz) % 2 !== 0) continue;

      for (const side of [-1, 1]) {
        const x = gx * GRID + side * 9.5;
        const z = gz * GRID + 12;

        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.11, 6, 8),
          poleMaterial
        );

        pole.position.set(x, 3, z);

        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.15, 0.4),
          lampMaterial
        );

        lamp.position.set(x - side * 1.1, 5.7, z);

        scene.add(pole, lamp);
      }
    }
  }

  // Create a temporary car while the real model loads.
  function createCar(color, isPlayer = false) {
    const group = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.65,
      roughness: 0.25
    });

    const darkMaterial = new THREE.MeshStandardMaterial({
      color: "#10151b",
      roughness: 0.65
    });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.75, 5.2),
      bodyMaterial
    );

    body.position.y = 0.85;
    group.add(body);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.85, 2.35),
      new THREE.MeshStandardMaterial({
        color: "#142d3c",
        metalness: 0.4,
        roughness: 0.2
      })
    );

    cabin.position.set(0, 1.55, -0.15);
    group.add(cabin);

    for (const side of [-1, 1]) {
      for (const z of [-1.65, 1.65]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 0.4, 16),
          darkMaterial
        );

        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(side * 1.08, 0.55, z);
        group.add(wheel);
      }
    }

    const lights = [];
    const headlightMeshes = [];

    if (isPlayer) {
      for (const side of [-1, 1]) {
        const headlightMaterial = new THREE.MeshStandardMaterial({
          color: "#eaf7ff",
          emissive: "#bdeaff",
          emissiveIntensity: 0.7
        });

        const headlight = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.15, 0.1),
          headlightMaterial
        );

        headlight.position.set(side * 0.65, 1.05, 2.62);
        group.add(headlight);
        headlightMeshes.push(headlight);

        const light = new THREE.PointLight("#d8efff", 9, 28, 2);
        light.position.set(side * 0.66, 1.2, 2.8);
        light.visible = false;
        group.add(light);
        lights.push(light);
      }
    }

    // Car shadows
    group.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    return {
      group,
      bodyMaterial,
      lights,
      headlightMeshes,
      paint: color,
      model: null
    };
  }

  // Player car
  const playerCar = createCar("#0876d1", true);
  scene.add(playerCar.group);

  // Load the real Nissan 350Z from your GitHub assets folder.
  const loader = new GLTFLoader();

  loader.load(
    new URL(PLAYER_MODEL, import.meta.url).href,

    gltf => {
      const model = gltf.scene;

      model.updateMatrixWorld(true);

      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());

      // Fit the model to the game's car dimensions.
      const longestSide = Math.max(size.x, size.z);
      const modelScale = longestSide > 0 ? 5.5 / longestSide : 1;

      model.scale.setScalar(modelScale);

      model.position.set(
        -center.x * modelScale,
        -bounds.min.y * modelScale,
        -center.z * modelScale
      );

      // Keep the model's original materials and textures.
      model.traverse(object => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });

      // Hide the temporary car.
      for (const child of [...playerCar.group.children]) {
        if (!playerCar.lights.includes(child)) {
          child.visible = false;
        }
      }

      playerCar.group.add(model);
      playerCar.model = model;

      console.log("Nissan 350Z loaded successfully.");
    },

    undefined,

    error => {
      console.error(
        "Nissan 350Z model failed to load. Using fallback car.",
        error
      );
    }
  );

  // Traffic cars
  const trafficCars = traffic.map(car => {
    const model = createCar(car.color, false);
    scene.add(model.group);
    return model;
  });

  // Day and night
  const time = { night: null };

  function updateTimeOfDay(night) {
    if (time.night === night) return;

    time.night = night;

    const sky = night ? "#070e1a" : "#91b8ca";

    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.Fog(sky, night ? 85 : 140, night ? 320 : 430);

    ambient.intensity = night ? 0.55 : 1.5;
    ambient.color.set(night ? "#526c91" : "#b9d9f5");
    ambient.groundColor.set(night ? "#111722" : "#252b35");

    sun.intensity = night ? 0.06 : 2.1;

    playerCar.lights.forEach(light => {
      light.visible = night;
    });

    playerCar.headlightMeshes.forEach(light => {
      light.material.emissiveIntensity = night ? 3.5 : 0.7;
    });
  }

  return {
    resize(width, height, quality) {
      const resolution =
        quality === "Performance" ? 0.75 :
        quality === "Cinematic" ? 1.2 : 1;

      renderer.setPixelRatio(
        Math.min(1.5, (window.devicePixelRatio || 1) * resolution)
      );

      renderer.setSize(
        Math.max(1, width),
        Math.max(1, height),
        false
      );

      camera.aspect = Math.max(1, width) / Math.max(1, height);
      camera.updateProjectionMatrix();
    },

    render({ player, night, paint, trafficEnabled }) {
      updateTimeOfDay(night);

      if (playerCar.paint !== paint) {
        playerCar.paint = paint;
        playerCar.bodyMaterial.color.set(paint);
      }

      const x = player.x * SCALE;
      const z = player.y * SCALE;

      const forwardX = Math.cos(player.angle);
      const forwardZ = Math.sin(player.angle);

      playerCar.group.position.set(x, 0, z);
      playerCar.group.rotation.y = Math.PI / 2 - player.angle;

      trafficCars.forEach((model, index) => {
        const car = traffic[index];

        model.group.visible = trafficEnabled;

        model.group.position.set(
          car.x * SCALE,
          0,
          car.y * SCALE
        );

        model.group.rotation.y = Math.PI / 2 - car.angle;
      });

      const speed = Math.min(Math.abs(player.speed) * SCALE, 30);
      const followDistance = 14 + speed * 0.1;

      const desiredCamera = new THREE.Vector3(
        x - forwardX * followDistance,
        5.5 + speed * 0.05,
        z - forwardZ * followDistance
      );

      camera.position.lerp(desiredCamera, 0.12);

      camera.lookAt(
        x + forwardX * 4,
        1.15,
        z + forwardZ * 4
      );

      renderer.render(scene, camera);
    }
  };
}
