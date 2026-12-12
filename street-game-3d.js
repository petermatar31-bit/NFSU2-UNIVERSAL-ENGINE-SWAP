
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
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 700);

  const ambient = new THREE.HemisphereLight("#b9d9f5", "#252b35", 1.5);
  const sun = new THREE.DirectionalLight("#ffe0b2", 2.1);

  sun.position.set(-70, 120, 40);
  scene.add(ambient, sun);

  // Procedural asphalt texture
  function createAsphaltTexture() {
    const canvasTexture = document.createElement("canvas");
    canvasTexture.width = 256;
    canvasTexture.height = 256;

    const ctx = canvasTexture.getContext("2d");
    ctx.fillStyle = "#292c30";
    ctx.fillRect(0, 0, 256, 256);

    let seed = 17;

    function random() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (let i = 0; i < 9000; i++) {
      const shade = Math.floor(35 + random() * 35);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(
        random() * 256,
        random() * 256,
        1 + random() * 2,
        1 + random() * 2
      );
    }

    for (let i = 0; i < 30; i++) {
      ctx.strokeStyle = "rgba(110,115,120,0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(random() * 256, random() * 256);
      ctx.lineTo(random() * 256, random() * 256);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvasTexture);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    return texture;
  }

  const asphaltTexture = createAsphaltTexture();

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_WIDTH, WORLD_DEPTH),
    new THREE.MeshStandardMaterial({
      color: "#a99c83",
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.set(WORLD_WIDTH / 2, -0.35, WORLD_DEPTH / 2);
  scene.add(ground);

  // Sea
  const seaMaterial = new THREE.MeshStandardMaterial({
    color: "#36778c",
    roughness: 0.3,
    metalness: 0.25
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
    color: "#ffffff",
    map: asphaltTexture,
    roughness: 0.94,
    metalness: 0.02
  });

  const curbMaterial = new THREE.MeshStandardMaterial({
    color: "#aaa99e",
    roughness: 0.9
  });

  const centerLineMaterial = new THREE.MeshStandardMaterial({
    color: "#f3bd57",
    emissive: "#50300b",
    roughness: 0.7
  });

  const edgeLineMaterial = new THREE.MeshStandardMaterial({
    color: "#d4dedc",
    roughness: 0.7
  });

  function addRoad(width, depth, x, z) {
    const material = roadMaterial.clone();
    material.map = asphaltTexture.clone();
    material.map.repeat.set(
      Math.max(1, width / 12),
      Math.max(1, depth / 12)
    );
    material.map.needsUpdate = true;

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      material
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
        temp.rotation.set(0, 0, 0);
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
        temp.rotation.set(0, 0, 0);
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

  // Road markings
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
      if (Math.min(z % GRID, GRID - (z % GRID)) < ROAD_WIDTH / 2 + 2) {
        continue;
      }

      temp.position.set(x * GRID, -0.045, z);
      temp.updateMatrix();
      verticalDashes.setMatrixAt(verticalCount++, temp.matrix);
    }
  }

  for (let z = 0; z <= 7; z++) {
    for (let x = 10; x < WORLD_WIDTH - 8; x += 9) {
      if (Math.min(x % GRID, GRID - (x % GRID)) < ROAD_WIDTH / 2 + 2) {
        continue;
      }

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
    emissiveIntensity: 0.35,
    roughness: 0.35
  });

  const windowGeometry = new THREE.BoxGeometry(1.25, 0.9, 0.09);
  const windows = new THREE.InstancedMesh(
    windowGeometry,
    windowMaterial,
    6000
  );

  let windowCount = 0;

  const trimMaterial = new THREE.MeshStandardMaterial({
    color: "#454b50",
    metalness: 0.35,
    roughness: 0.7
  });

  const balconyMaterial = new THREE.MeshStandardMaterial({
    color: "#343a40",
    metalness: 0.6,
    roughness: 0.55
  });

  for (let gx = 0; gx < 10; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      const x = gx * GRID + GRID / 2;
      const z = gz * GRID + GRID / 2;

      const width = 22.6;
      const depth = 22.6;
      const height = 8 + ((gx * 7 + gz * 13) % 13);

      const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        buildingMaterials[(gx * 3 + gz * 5) % buildingMaterials.length]
      );

      building.position.set(x, height / 2, z);
      scene.add(building);

      // Roof details
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.4, 1.1, depth * 0.35),
        trimMaterial
      );

      roof.position.set(
        x - width * 0.16,
        height + 0.55,
        z - depth * 0.12
      );

      scene.add(roof);

      // Building base
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.5, 0.55, depth + 0.5),
        trimMaterial
      );

      base.position.set(x, 0.28, z);
      scene.add(base);

      // Front and side windows
      for (let y = 2.1; y < height - 1; y += 2.5) {
        for (let column = 0; column < 4; column++) {
          const offset = (column - 1.5) * 4.2;

          temp.position.set(x + offset, y, z + depth / 2 + 0.07);
          temp.rotation.set(0, 0, 0);
          temp.updateMatrix();
          windows.setMatrixAt(windowCount++, temp.matrix);

          temp.position.set(x + width / 2 + 0.07, y, z + offset);
          temp.rotation.set(0, Math.PI / 2, 0);
          temp.updateMatrix();
          windows.setMatrixAt(windowCount++, temp.matrix);
        }
      }

      // Metal facade strips
      for (let floor = 3; floor < height; floor += 2.5) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(width + 0.2, 0.07, 0.16),
          balconyMaterial
        );

        strip.position.set(x, floor, z + depth / 2 + 0.1);
        scene.add(strip);
      }

      // Small rooftop equipment
      const equipment = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 1.2, 2),
        trimMaterial
      );

      equipment.position.set(
        x + width * 0.18,
        height + 1.15,
        z + depth * 0.12
      );

      scene.add(equipment);
    }
  }

  windows.count = windowCount;
  windows.instanceMatrix.needsUpdate = true;
  scene.add(windows);

  // Trees
  const treeTrunkMaterial = new THREE.MeshStandardMaterial({
    color: "#49372e",
    roughness: 1
  });

  const treeCanopyMaterial = new THREE.MeshStandardMaterial({
    color: "#284b3a",
    roughness: 1
  });

  for (let gx = 0; gx < 9; gx++) {
    for (let gz = 0; gz < 7; gz++) {
      if ((gx + gz) % 3 !== 0) continue;

      const x = gx * GRID + 10;
      const z = gz * GRID + 10;

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.32, 2.4, 8),
        treeTrunkMaterial
      );

      trunk.position.set(x, 1.2, z);

      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 10, 8),
        treeCanopyMaterial
      );

      canopy.position.set(x, 3, z);

      scene.add(trunk, canopy);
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

  const neonMaterials = [
    new THREE.MeshBasicMaterial({ color: "#00cfff" }),
    new THREE.MeshBasicMaterial({ color: "#ff36a5" }),
    new THREE.MeshBasicMaterial({ color: "#ff9c36" })
  ];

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

        const arm = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.09, 0.09),
          poleMaterial
        );

        arm.position.set(x - side * 0.55, 5.8, z);

        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.15, 0.4),
          lampMaterial
        );

        lamp.position.set(x - side * 1.1, 5.7, z);

        scene.add(pole, arm, lamp);
      }
    }
  }

  // Neon accents
  for (let gx = 0; gx < 10; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      if ((gx + gz) % 3 !== 0) continue;

      const x = gx * GRID + GRID / 2;
      const z = gz * GRID + 10;
      const material = neonMaterials[(gx + gz) % neonMaterials.length];

      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 0.65, 0.16),
        material
      );

      sign.position.set(x, 5, z);
      scene.add(sign);
    }
  }

  // Player and traffic cars
  const playerCar = createCar("#0876d1", true);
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

    const sky = night ? "#070e1a" : "#91b8ca";

    scene.background = new THREE.Color(sky);

    scene.fog = new THREE.Fog(
      sky,
      night ? 85 : 140,
      night ? 320 : 430
    );

    ambient.intensity = night ? 0.55 : 1.5;
    ambient.color.set(night ? "#526c91" : "#b9d9f5");
    ambient.groundColor.set(night ? "#111722" : "#252b35");

    sun.intensity = night ? 0.06 : 2.1;

    windowMaterial.emissiveIntensity = night ? 2.0 : 0.35;
    windowMaterial.color.set(night ? "#ffd08a" : "#9bb2b8");

    seaMaterial.color.set(night ? "#102d43" : "#36778c");
    seaMaterial.emissive = new THREE.Color(
      night ? "#071522" : "#000000"
    );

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

// Improved sports car model
function createCar(color, isPlayer) {
  const group = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.68,
    roughness: 0.24
  });

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: "#10151b",
    roughness: 0.65
  });

  const glassMaterial = new THREE.MeshStandardMaterial({
    color: "#102b3c",
    metalness: 0.45,
    roughness: 0.16,
    side: THREE.DoubleSide
  });

  const chromeMaterial = new THREE.MeshStandardMaterial({
    color: "#aebbc4",
    metalness: 0.9,
    roughness: 0.2
  });

  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: "#eaf7ff",
    emissive: "#bdeaff",
    emissiveIntensity: 0.7,
    metalness: 0.2,
    roughness: 0.15
  });

  const tailLightMaterial = new THREE.MeshStandardMaterial({
    color: "#ff343b",
    emissive: "#ff101b",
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

  // Sculpted main body
  function createBodyGeometry() {
    const sections = [
      { z: 2.75, width: 1.72, bottom: 0.56, top: 1.02 },
      { z: 2.05, width: 2.18, bottom: 0.55, top: 1.22 },
      { z: 1.1, width: 2.32, bottom: 0.55, top: 1.34 },
      { z: -1.25, width: 2.3, bottom: 0.55, top: 1.3 },
      { z: -2.25, width: 2.08, bottom: 0.55, top: 1.18 },
      { z: -2.75, width: 1.82, bottom: 0.58, top: 1.0 }
    ];

    const vertices = [];

    for (const section of sections) {
      const half = section.width / 2;

      vertices.push(
        -half, section.bottom, section.z,
         half, section.bottom, section.z,
         half, section.top, section.z,
        -half, section.top, section.z
      );
    }

    const indices = [];

    for (let i = 0; i < sections.length - 1; i++) {
      const a = i * 4;
      const b = (i + 1) * 4;

      for (let side = 0; side < 4; side++) {
        const next = (side + 1) % 4;

        indices.push(
          a + side, b + side, b + next,
          a + side, b + next, a + next
        );
      }
    }

    indices.push(
      0, 1, 2, 0, 2, 3
    );

    const last = (sections.length - 1) * 4;

    indices.push(
      last, last + 2, last + 1,
      last, last + 3, last + 2
    );

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return geometry;
  }

  const body = new THREE.Mesh(
    createBodyGeometry(),
    bodyMaterial
  );

  body.material.side = THREE.DoubleSide;
  group.add(body);

  // Front and rear bumpers
  box(2.05, 0.25, 0.24, darkMaterial, 0, 0.62, 2.72);
  box(2.05, 0.25, 0.24, darkMaterial, 0, 0.62, -2.72);

  // Front grille
  box(0.85, 0.22, 0.08, darkMaterial, 0, 0.91, 2.78);

  // Hood details
  box(0.08, 0.035, 1.25, chromeMaterial, -0.78, 1.35, 1.65);
  box(0.08, 0.035, 1.25, chromeMaterial, 0.78, 1.35, 1.65);

  // Cabin
  function cabinGeometry() {
    const vertices = [
      -0.94, 1.26, 0.95,
       0.94, 1.26, 0.95,
       0.88, 1.28, -1.52,
      -0.88, 1.28, -1.52,
      -0.73, 2.02, 0.2,
       0.73, 2.02, 0.2,
       0.69, 1.95, -0.88,
      -0.69, 1.95, -0.88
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

  const cabin = new THREE.Mesh(cabinGeometry(), glassMaterial);
  cabin.material.side = THREE.DoubleSide;
  group.add(cabin);

  // Roof
  box(1.43, 0.12, 1.28, bodyMaterial, 0, 2.02, -0.36);

  // Window pillars
  for (const side of [-1, 1]) {
    box(0.09, 0.68, 0.1, darkMaterial, side * 0.72, 1.62, 0.2);
    box(0.09, 0.58, 0.1, darkMaterial, side * 0.7, 1.59, -0.95);
  }

  // Side skirts
  for (const side of [-1, 1]) {
    box(0.16, 0.22, 2.8, bodyMaterial, side * 1.12, 0.72, -0.05);
  }

  // Rear spoiler
  box(2.0, 0.08, 0.18, darkMaterial, 0, 1.9, -2.55);

  const spoilerLeg = box(0.08, 0.32, 0.08, darkMaterial, 0, 1.73, -2.5);

  // Wheels, rims and wheel arches
  for (const side of [-1, 1]) {
    for (const z of [-1.6, 1.6]) {
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.61, 0.61, 0.42, 20),
        darkMaterial
      );

      tire.rotation.z = Math.PI / 2;
      tire.position.set(side * 1.15, 0.62, z);
      group.add(tire);

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.37, 0.37, 0.45, 16),
        chromeMaterial
      );

      rim.rotation.z = Math.PI / 2;
      rim.position.set(side * 1.15, 0.62, z);
      group.add(rim);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.47, 12),
        darkMaterial
      );

      hub.rotation.z = Math.PI / 2;
      hub.position.set(side * 1.15, 0.62, z);
      group.add(hub);

      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.67, 0.07, 8, 24, Math.PI),
        bodyMaterial
      );

      arch.rotation.y = Math.PI / 2;
      arch.position.set(side * 1.13, 0.65, z);
      group.add(arch);
    }
  }

  // Headlights and rear lights
  const headlightMeshes = [];

  for (const side of [-1, 1]) {
    const headlight = box(
      0.52, 0.16, 0.12,
      headlightMaterial,
      side * 0.68, 1.13, 2.72
    );

    headlightMeshes.push(headlight);

    box(
      0.56, 0.2, 0.12,
      tailLightMaterial,
      side * 0.65, 1.08, -2.73
    );

    // Side mirrors
    box(
      0.25, 0.12, 0.3,
      darkMaterial,
      side * 1.15, 1.48, 0.55
    );
  }

  // Exhausts
  for (const side of [-1, 1]) {
    const exhaust = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12),
      chromeMaterial
    );

    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(side * 0.65, 0.65, -2.82);
    group.add(exhaust);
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
    headlightMeshes,
    paint: color
  };
}
