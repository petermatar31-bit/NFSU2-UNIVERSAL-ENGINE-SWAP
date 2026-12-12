
import * as THREE from "./vendor/three.module.min.js";

const SCALE = 0.1;
const GRID = 42;
const ROAD_WIDTH = 15.4;
const WORLD_WIDTH = 420;
const WORLD_DEPTH = 336;

export function createStreetRenderer(canvas, traffic) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 700);

  const ambient = new THREE.HemisphereLight("#d3eaff", "#48515a", 1.8);
  const sun = new THREE.DirectionalLight("#ffe1b3", 2.4);

  sun.position.set(-70, 120, 40);
  scene.add(ambient, sun);

  // Ground
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: "#bcae91",
    roughness: 1
  });

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_WIDTH, WORLD_DEPTH),
    groundMaterial
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.set(WORLD_WIDTH / 2, -0.35, WORLD_DEPTH / 2);
  scene.add(ground);

  // Sea
  const seaMaterial = new THREE.MeshStandardMaterial({
    color: "#4b8da0",
    roughness: 0.32,
    metalness: 0.18
  });

  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(34, WORLD_DEPTH + 30),
    seaMaterial
  );

  sea.rotation.x = -Math.PI / 2;
  sea.position.set(15, -0.2, WORLD_DEPTH / 2);
  scene.add(sea);

  // Roads
  const roadMaterial = new THREE.MeshStandardMaterial({
    color: "#252a30",
    roughness: 0.78,
    metalness: 0.12
  });

  const curbMaterial = new THREE.MeshStandardMaterial({
    color: "#b1a994",
    roughness: 0.9
  });

  const centerLineMaterial = new THREE.MeshStandardMaterial({
    color: "#f0ac55",
    emissive: "#512c12",
    roughness: 0.75
  });

  const edgeLineMaterial = new THREE.MeshStandardMaterial({
    color: "#bfd8d8",
    emissive: "#132e34",
    roughness: 0.75
  });

  function addRoad(width, depth, x, z) {
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      roadMaterial
    );

    road.rotation.x = -Math.PI / 2;
    road.position.set(x, -0.12, z);
    scene.add(road);
  }

  for (let x = 0; x <= 9; x++) {
    addRoad(ROAD_WIDTH, WORLD_DEPTH, x * GRID, WORLD_DEPTH / 2);
  }

  for (let z = 0; z <= 7; z++) {
    addRoad(WORLD_WIDTH, ROAD_WIDTH, WORLD_WIDTH / 2, z * GRID);
  }

  // Curbs and road edges
  const temp = new THREE.Object3D();
  const segmentLength = GRID - ROAD_WIDTH;

  const verticalCurbs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.55, 0.18, segmentLength),
    curbMaterial,
    160
  );

  const horizontalCurbs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(segmentLength, 0.18, 0.55),
    curbMaterial,
    160
  );

  const verticalEdges = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.12, 0.05, segmentLength),
    edgeLineMaterial,
    160
  );

  const horizontalEdges = new THREE.InstancedMesh(
    new THREE.BoxGeometry(segmentLength, 0.05, 0.12),
    edgeLineMaterial,
    160
  );

  let verticalCount = 0;
  let horizontalCount = 0;
  let verticalEdgeCount = 0;
  let horizontalEdgeCount = 0;

  for (let x = 0; x <= 9; x++) {
    for (const side of [-1, 1]) {
      for (let gz = 0; gz < 8; gz++) {
        const z = gz * GRID + GRID / 2;
        const curbX = x * GRID + side * ROAD_WIDTH / 2;
        const edgeX = x * GRID + side * (ROAD_WIDTH / 2 - 0.9);

        temp.position.set(curbX, -0.02, z);
        temp.updateMatrix();
        verticalCurbs.setMatrixAt(verticalCount, temp.matrix);

        temp.position.set(edgeX, -0.04, z);
        temp.updateMatrix();
        verticalEdges.setMatrixAt(verticalEdgeCount++, temp.matrix);

        verticalCount++;
      }
    }
  }

  for (let z = 0; z <= 7; z++) {
    for (const side of [-1, 1]) {
      for (let gx = 0; gx < 10; gx++) {
        const x = gx * GRID + GRID / 2;
        const curbZ = z * GRID + side * ROAD_WIDTH / 2;
        const edgeZ = z * GRID + side * (ROAD_WIDTH / 2 - 0.9);

        temp.position.set(x, -0.02, curbZ);
        temp.updateMatrix();
        horizontalCurbs.setMatrixAt(horizontalCount, temp.matrix);

        temp.position.set(x, -0.04, edgeZ);
        temp.updateMatrix();
        horizontalEdges.setMatrixAt(horizontalEdgeCount++, temp.matrix);

        horizontalCount++;
      }
    }
  }

  verticalCurbs.count = verticalCount;
  horizontalCurbs.count = horizontalCount;
  verticalEdges.count = verticalEdgeCount;
  horizontalEdges.count = horizontalEdgeCount;

  scene.add(
    verticalCurbs,
    horizontalCurbs,
    verticalEdges,
    horizontalEdges
  );

  // Road center markings
  const verticalDashes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.2, 0.045, 3.5),
    centerLineMaterial,
    400
  );

  const horizontalDashes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(3.5, 0.045, 0.2),
    centerLineMaterial,
    400
  );

  verticalCount = 0;
  horizontalCount = 0;

  for (let x = 0; x <= 9; x++) {
    for (let z = 10; z < WORLD_DEPTH - 8; z += 9) {
      if (
        Math.min(z % GRID, GRID - (z % GRID)) <
        ROAD_WIDTH / 2 + 2
      ) continue;

      temp.position.set(x * GRID, -0.045, z);
      temp.updateMatrix();
      verticalDashes.setMatrixAt(verticalCount++, temp.matrix);
    }
  }

  for (let z = 0; z <= 7; z++) {
    for (let x = 10; x < WORLD_WIDTH - 8; x += 9) {
      if (
        Math.min(x % GRID, GRID - (x % GRID)) <
        ROAD_WIDTH / 2 + 2
      ) continue;

      temp.position.set(x, -0.045, z * GRID);
      temp.updateMatrix();
      horizontalDashes.setMatrixAt(horizontalCount++, temp.matrix);
    }
  }

  verticalDashes.count = verticalCount;
  horizontalDashes.count = horizontalCount;

  scene.add(verticalDashes, horizontalDashes);

  // City buildings
  const buildingColors = [
    "#9c8e7c",
    "#b4a58c",
    "#77838a",
    "#9d8580",
    "#878b83"
  ];

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: "#ffcb81",
    emissive: "#bf6e25",
    emissiveIntensity: 0.08,
    roughness: 0.55
  });

  const windowGeometry = new THREE.BoxGeometry(1.2, 0.85, 0.08);

  const windows = new THREE.InstancedMesh(
    windowGeometry,
    windowMaterial,
    6000
  );

  let windowCount = 0;

  for (let gx = 0; gx < 10; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      const x = gx * GRID + GRID / 2;
      const z = gz * GRID + GRID / 2;

      const width = 22.6;
      const depth = 22.6;
      const height = 8 + ((gx * 7 + gz * 13) % 13);

      const material = new THREE.MeshStandardMaterial({
        color: buildingColors[(gx * 3 + gz * 5) % buildingColors.length],
        roughness: 0.88
      });

      const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        material
      );

      building.position.set(x, height / 2, z);
      scene.add(building);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.34, 1.2, depth * 0.3),
        new THREE.MeshStandardMaterial({
          color: "#6d6c65",
          roughness: 0.9
        })
      );

      roof.position.set(
        x - width * 0.18,
        height + 0.6,
        z - depth * 0.12
      );

      scene.add(roof);

      for (let y = 2.1; y < height - 1; y += 2.5) {
        for (let column = 0; column < 4; column++) {
          const offset = (column - 1.5) * 4.2;

          temp.position.set(x + offset, y, z + depth / 2 + 0.06);
          temp.rotation.set(0, 0, 0);
          temp.updateMatrix();
          windows.setMatrixAt(windowCount++, temp.matrix);

          temp.position.set(x + width / 2 + 0.06, y, z + offset);
          temp.rotation.set(0, Math.PI / 2, 0);
          temp.updateMatrix();
          windows.setMatrixAt(windowCount++, temp.matrix);
        }
      }
    }
  }

  windows.count = windowCount;
  windows.instanceMatrix.needsUpdate = true;
  scene.add(windows);

  // Trees
  const treeTrunkMaterial = new THREE.MeshStandardMaterial({
    color: "#59463a",
    roughness: 1
  });

  const treeCanopyMaterial = new THREE.MeshStandardMaterial({
    color: "#546d4e",
    roughness: 1
  });

  for (let gx = 0; gx < 9; gx++) {
    for (let gz = 0; gz < 7; gz++) {
      if ((gx + gz) % 3 !== 0) continue;

      const x = gx * GRID + 10;
      const z = gz * GRID + 10;

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.35, 2.4, 7),
        treeTrunkMaterial
      );

      trunk.position.set(x, 1.2, z);

      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 8, 6),
        treeCanopyMaterial
      );

      canopy.position.set(x, 3, z);

      scene.add(trunk, canopy);
    }
  }

  // Street neon accents (emissive lamps, no expensive point lights)
  const neonColors = ["#00ccff", "#ff00aa", "#ff6600"];

  for (let gx = 0; gx < 10; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      if ((gx + gz) % 2 !== 0) continue;

      const x = gx * GRID + 5;
      const z = gz * GRID + 5;
      const color = neonColors[(gx + gz) % neonColors.length];

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.1, 6, 6),
        new THREE.MeshStandardMaterial({
          color: "#30343a",
          metalness: 0.6,
          roughness: 0.6
        })
      );

      pole.position.set(x, 3, z);

      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 6),
        new THREE.MeshBasicMaterial({ color })
      );

      lamp.position.set(x, 6.1, z);

      scene.add(pole, lamp);
    }
  }

  // Cars
  const playerCar = createCar("#1778cb", true);
  scene.add(playerCar.group);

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

    const sky = night ? "#08111d" : "#8fb9ca";

    scene.background = new THREE.Color(sky);

    scene.fog = new THREE.Fog(
      sky,
      night ? 90 : 140,
      night ? 330 : 430
    );

    ambient.intensity = night ? 0.75 : 1.8;

    ambient.color.set(
      night ? "#5b7598" : "#d3eaff"
    );

    ambient.groundColor.set(
      night ? "#151a25" : "#48515a"
    );

    sun.intensity = night ? 0.08 : 2.4;

    windowMaterial.emissiveIntensity = night ? 2.2 : 0.08;

    windowMaterial.color.set(
      night ? "#ffd28c" : "#73969a"
    );

    seaMaterial.color.set(
      night ? "#12344a" : "#4b8da0"
    );

    seaMaterial.emissive = new THREE.Color(
      night ? "#071522" : "#000000"
    );

    playerCar.lights.forEach(light => {
      light.visible = night;
    });
  }

  return {
    resize(width, height, quality) {
      const resolution =
        quality === "Performance" ? 0.75 :
        quality === "Cinematic" ? 1.4 : 1;

      renderer.setPixelRatio(
        Math.min(
          1.5,
          (window.devicePixelRatio || 1) * resolution
        )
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

      const speed = Math.min(
        Math.abs(player.speed) * SCALE,
        30
      );

      const followDistance = 14 + speed * 0.1;

      const desiredCamera = new THREE.Vector3(
        x - forwardX * followDistance,
        6 + speed * 0.05,
        z - forwardZ * followDistance
      );

      camera.position.lerp(desiredCamera, 0.12);

      camera.lookAt(
        x + forwardX * 4,
        1.2,
        z + forwardZ * 4
      );

      renderer.render(scene, camera);
    }
  };
}

// Car model
function createCar(color, isPlayer) {
  const group = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.55,
    roughness: 0.28
  });

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: "#101519",
    roughness: 0.56
  });

  const glassMaterial = new THREE.MeshStandardMaterial({
    color: "#173443",
    metalness: 0.4,
    roughness: 0.2,
    side: THREE.DoubleSide
  });

  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: "#eaf7ff",
    emissive: "#bdeaff",
    emissiveIntensity: 3.0
  });

  const tailLightMaterial = new THREE.MeshStandardMaterial({
    color: "#fc5251",
    emissive: "#ff252c",
    emissiveIntensity: 2.5
  });

  function box(width, height, depth, material, x, y, z) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material
    );

    mesh.position.set(x, y, z);
    group.add(mesh);

    return mesh;
  }

  function cabinGeometry() {
    const vertices = [
      -0.9, 1.28, 1.05,
       0.9, 1.28, 1.05,
       0.9, 1.28, -1.55,
      -0.9, 1.28, -1.55,
      -0.72, 2.05, 0.25,
       0.72, 2.05, 0.25,
       0.72, 2.05, -0.9,
      -0.72, 2.05, -0.9
    ];

    const faces = [
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
      [4, 5, 6, 7]
    ];

    const indices = faces.flatMap(([a, b, c, d]) => [
      a, b, c,
      a, c, d
    ]);

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return geometry;
  }

  // Main body
  box(2.4, 0.75, 5.3, bodyMaterial, 0, 0.9, 0);
  box(2.25, 0.35, 1.65, bodyMaterial, 0, 1.3, 1.7);
  box(2.2, 0.3, 1.15, bodyMaterial, 0, 1.25, -2.05);

  group.add(
    new THREE.Mesh(cabinGeometry(), glassMaterial)
  );

  box(1.45, 0.14, 1.2, bodyMaterial, 0, 2.08, -0.32);
  box(2.2, 0.18, 0.3, darkMaterial, 0, 0.8, 2.72);
  box(2.2, 0.18, 0.3, darkMaterial, 0, 0.8, -2.72);
  box(2.05, 0.14, 0.32, bodyMaterial, 0, 2.05, -2.52);

  // Wheels and lights
  for (const side of [-1, 1]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.42, 12),
      darkMaterial
    );

    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 1.18, 0.62, 1.6);
    group.add(wheel);

    const rearWheel = wheel.clone();
    rearWheel.position.z = -1.6;
    group.add(rearWheel);

    box(0.12, 0.14, 0.8, bodyMaterial, side * 1.22, 1.2, 0);

    box(
      0.5, 0.16, 0.12,
      headlightMaterial,
      side * 0.66, 1.14, 2.68
    );

    box(
      0.5, 0.16, 0.12,
      tailLightMaterial,
      side * 0.66, 1.1, -2.68
    );
  }

  const lights = [];

  if (isPlayer) {
    for (const side of [-1, 1]) {
      const light = new THREE.PointLight(
        "#d8efff",
        9,
        28,
        2
      );

      light.position.set(side * 0.66, 1.2, 2.8);
      light.visible = false;

      group.add(light);
      lights.push(light);
    }
  }

  return {
    group,
    bodyMaterial,
    lights,
    paint: color
  };
}
