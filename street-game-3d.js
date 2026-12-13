import { createLebanonDistrict } from "./city-world.js";
import { addOpenStreetMapLayer } from "./lebanon-map-layer.js";
import * as THREE from "./vendor/three.module.min.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

const SCALE = 0.1;
const GRID = 42;
const ROAD_WIDTH = 15.4;
const WORLD_WIDTH = 420;
const WORLD_DEPTH = 336;

const PLAYER_MODEL =
  "./assets/rachels_nissan_350z_nfs_underground_2.glb";

export function createStreetRenderer(canvas, traffic, playerCarId = "NISSAN_350Z") {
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
  let cameraMode = "chase";

  // Night-racing sky: a deterministic star field and a soft moon give the
  // coastal map a real horizon instead of a flat solid-colour background.
  const starPositions = new Float32Array(520 * 3);
  let starSeed = 9137;
  const starRandom = () => {
    starSeed = (starSeed * 16807) % 2147483647;
    return (starSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 520; i++) {
    const angle = starRandom() * Math.PI * 2;
    const radius = 100 + starRandom() * 310;
    starPositions[i * 3] = WORLD_WIDTH / 2 + Math.cos(angle) * radius;
    starPositions[i * 3 + 1] = 48 + starRandom() * 190;
    starPositions[i * 3 + 2] = WORLD_DEPTH / 2 + Math.sin(angle) * radius;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const starField = new THREE.Points(starGeometry, new THREE.PointsMaterial({
    color: "#dceaff", size: 0.9, sizeAttenuation: true,
    transparent: true, opacity: 0.78, depthWrite: false
  }));
  starField.visible = false;
  scene.add(starField);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 20, 16),
    new THREE.MeshStandardMaterial({ color: "#dce6ef", emissive: "#9bb7d6", emissiveIntensity: 0.65, roughness: 0.92 })
  );
  moon.position.set(WORLD_WIDTH * 0.72, 138, WORLD_DEPTH * 0.22);
  moon.visible = false;
  scene.add(moon);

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

  // Mediterranean Sea to the west, coastal strip and Mount Lebanon foothills inland.
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(150, WORLD_DEPTH + 80),new THREE.MeshStandardMaterial({color:"#174c68",roughness:.28,metalness:.18}));
  sea.rotation.x=-Math.PI/2; sea.position.set(-72,-.52,WORLD_DEPTH/2); scene.add(sea);
  const shore = new THREE.Mesh(new THREE.PlaneGeometry(18,WORLD_DEPTH+10),new THREE.MeshStandardMaterial({color:"#b7a17b",roughness:1}));
  shore.rotation.x=-Math.PI/2; shore.position.set(4,-.46,WORLD_DEPTH/2); scene.add(shore);
  for(let i=0;i<3;i++){const ridge=new THREE.Mesh(new THREE.ConeGeometry(28+i*9,36+i*12,7),new THREE.MeshStandardMaterial({color:["#777c70","#626d62","#505f58"][i],roughness:1,flatShading:true}));ridge.position.set(405+i*22,15+i*4,55+i*105);ridge.scale.set(1.9,1,2.1);scene.add(ridge);}
  const coastalRoad=new THREE.Mesh(new THREE.PlaneGeometry(10,WORLD_DEPTH),new THREE.MeshStandardMaterial({color:"#34383a",roughness:.88}));
  coastalRoad.rotation.x=-Math.PI/2; coastalRoad.position.set(42,-.105,WORLD_DEPTH/2);scene.add(coastalRoad);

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

  const fallbackRoadGroup = new THREE.Group();
  fallbackRoadGroup.name = "Procedural road-grid fallback";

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
    fallbackRoadGroup.add(road);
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
      fallbackRoadGroup.add(line);
    }
  }

  for (let z = 0; z <= 7; z++) {
    for (let x = 8; x < WORLD_WIDTH - 8; x += 9) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.04, 0.18),
        lineMaterial
      );

      line.position.set(x, -0.045, z * GRID);
      fallbackRoadGroup.add(line);
    }
  }

  scene.add(fallbackRoadGroup);
  const mapLayerPromise = addOpenStreetMapLayer(scene).then(result => {
    if (result.loaded) {
      fallbackRoadGroup.visible = false;
      proceduralCityGroup.visible = false;
      console.info("Using mapped Lebanon roads", result.counts);
    }
    return result;
  });

  // Lebanon-inspired city blocks: varied districts, balconies, shopfronts and rooftops.
  const proceduralCityGroup = new THREE.Group();
  proceduralCityGroup.name = "Procedural Lebanon city fallback";
  const districtLayout = createLebanonDistrict();
  const buildingColors = [
    "#b6a18a", "#8f9698", "#c2b49c",
    "#777e82", "#a58b7c", "#d0c2a8"
  ];
  const buildingMaterials = buildingColors.map(color =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.78,
      metalness: 0.06
    })
  );
  const windowMaterials = [
    new THREE.MeshStandardMaterial({ color: "#b9d4df", metalness: 0.42, roughness: 0.2 }),
    new THREE.MeshStandardMaterial({ color: "#f4c98a", emissive: "#d98239", emissiveIntensity: 0.75, roughness: 0.3 })
  ];
  // Batch thousands of facade panes into two GPU instanced draws for mobile.
  const windowCapacity = 7000;
  const windowGeometry = new THREE.BoxGeometry(1.35, 1.12, 0.09);
  const windowInstances = windowMaterials.map(material => {
    const instances = new THREE.InstancedMesh(windowGeometry, material, windowCapacity);
    instances.frustumCulled = true;
    instances.castShadow = false;
    instances.receiveShadow = false;
    return instances;
  });
  const windowCounts = [0, 0];
  const windowDummy = new THREE.Object3D();
  function addWindow(materialIndex, px, py, pz, rotationY = 0) {
    const index = windowCounts[materialIndex]++;
    if (index >= windowCapacity) return;
    windowDummy.position.set(px, py, pz);
    windowDummy.rotation.set(0, rotationY, 0);
    windowDummy.scale.set(1, 1, 1);
    windowDummy.updateMatrix();
    windowInstances[materialIndex].setMatrixAt(index, windowDummy.matrix);
  }
  const balconyMaterial = new THREE.MeshStandardMaterial({ color: "#5d6264", metalness: 0.68, roughness: 0.42 });
  const concreteMaterial = new THREE.MeshStandardMaterial({ color: "#c4b8a3", roughness: 0.94 });
  const roofMaterial = new THREE.MeshStandardMaterial({ color: "#77736b", roughness: 0.9 });
  const tankMaterial = new THREE.MeshStandardMaterial({ color: "#8e9898", metalness: 0.25, roughness: 0.5 });
  const awningMaterials = ["#a84f3e", "#d4b36c", "#456a79", "#8b5748"].map(color =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
  );

  for (const block of districtLayout.blocks) {
    const x = block.x * GRID + GRID / 2;
    const z = block.z * GRID + GRID / 2;
    const { width, depth, height } = block;

    // A raised sidewalk/plaza pad frames each block without changing the road grid.
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(28.2, 0.28, 28.2),
      concreteMaterial
    );
    sidewalk.position.set(x, -0.19, z);
    sidewalk.receiveShadow = true;
    proceduralCityGroup.add(sidewalk);

    const building = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      buildingMaterials[block.style]
    );
    building.position.set(x, height / 2, z);
    building.castShadow = true;
    building.receiveShadow = true;
    proceduralCityGroup.add(building);

    // Roof parapet gives the skyline a more architectural silhouette.
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.35, 0.42, depth + 0.35),
      roofMaterial
    );
    parapet.position.set(x, height + 0.18, z);
    parapet.castShadow = true;
    proceduralCityGroup.add(parapet);

    const rows = Math.max(2, Math.floor((height - 2.2) / 2.55));
    const columns = 3;
    for (let row = 0; row < rows; row++) {
      const y = 1.65 + row * 2.45;
      if (y > height - 1.05) continue;

      for (let column = 0; column < columns; column++) {
        const offset = (column - 1) * (width * 0.29);
        const lit = (block.x * 7 + block.z * 11 + row * 3 + column) % 4 === 0;
        const paneMaterial = windowMaterials[lit ? 1 : 0];

        const materialIndex = lit ? 1 : 0;
        addWindow(materialIndex, x + offset, y, z + depth / 2 + 0.07);
        addWindow(materialIndex, x + offset, y, z - depth / 2 - 0.07);
        addWindow(materialIndex, x + width / 2 + 0.07, y, z + offset, Math.PI / 2);
      }

      // Repeating balconies are a defining detail of the residential blocks.
      if (block.balconies && row % 2 === 0) {
        const balcony = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.78, 0.16, 1.05),
          concreteMaterial
        );
        balcony.position.set(x, y - 0.82, z + depth / 2 + 0.55);
        balcony.castShadow = true;
        proceduralCityGroup.add(balcony);

        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.78, 0.72, 0.08),
          balconyMaterial
        );
        rail.position.set(x, y - 0.43, z + depth / 2 + 1.02);
        proceduralCityGroup.add(rail);
      }
    }

    if (block.storefront) {
      const shopBand = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.82, 1.25, 0.16),
        awningMaterials[block.style % awningMaterials.length]
      );
      shopBand.position.set(x, 1.9, z + depth / 2 + 0.13);
      proceduralCityGroup.add(shopBand);

      const shopGlass = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.8, 1.45, 0.08),
        windowMaterials[0]
      );
      shopGlass.position.set(x, 0.82, z + depth / 2 + 0.12);
      proceduralCityGroup.add(shopGlass);
    }

    if (block.rooftop) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 1.55, 12),
        tankMaterial
      );
      tank.position.set(x + width * 0.25, height + 1.05, z - depth * 0.2);
      tank.castShadow = true;
      proceduralCityGroup.add(tank);

      const solarPanel = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.12, 1.55),
        new THREE.MeshStandardMaterial({ color: "#253d4b", metalness: 0.65, roughness: 0.28 })
      );
      solarPanel.position.set(x - width * 0.22, height + 0.48, z + depth * 0.18);
      solarPanel.rotation.x = -0.16;
      proceduralCityGroup.add(solarPanel);

      const antenna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.055, 2.4, 6),
        balconyMaterial
      );
      antenna.position.set(x - width * 0.3, height + 1.35, z - depth * 0.25);
      proceduralCityGroup.add(antenna);
    }
  }

  for (let i = 0; i < windowInstances.length; i++) {
    windowInstances[i].count = windowCounts[i];
    windowInstances[i].instanceMatrix.needsUpdate = true;
    proceduralCityGroup.add(windowInstances[i]);
  }

  // Small planted street trees soften the hard city grid.
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: "#594638", roughness: 1 });
  const foliageMaterial = new THREE.MeshStandardMaterial({ color: "#42634d", roughness: 1 });
  for (let gx = 0; gx < 10; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      if ((gx + gz) % 3 !== 0) continue;
      const x = gx * GRID + (gx % 2 ? 14 : 28);
      const z = gz * GRID + 7;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.2, 7), trunkMaterial);
      trunk.position.set(x, 1.1, z);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15, 9, 7), foliageMaterial);
      crown.position.set(x, 2.65, z);
      crown.castShadow = true;
      proceduralCityGroup.add(trunk, crown);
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

        proceduralCityGroup.add(pole, lamp);
      }
    }
  }

  scene.add(proceduralCityGroup);

  // Shared reflection target is created before fallback cars are constructed.
  const environmentTarget = new THREE.WebGLCubeRenderTarget(128, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter
  });

  // Create a temporary car while the real model loads.
  function createCar(color, isPlayer = false, carId = "NISSAN_350Z") {
    const group = new THREE.Group();

    const bodyMaterial = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMap: environmentTarget.texture,
      envMapIntensity: 0.9
    });

    const darkMaterial = new THREE.MeshStandardMaterial({
      color: "#10151b",
      roughness: 0.65
    });

    const isCompactHatch = carId === "PEUGEOT_206";
    const isE30 = carId === "BMW_M3_E30";
    let bodyGeometry;
    if (isE30) {
      // Beveled plan-view shell: squared E30 proportions with tapered
      // front/rear corners instead of a plain rectangular block.
      const shell = new THREE.Shape();
      shell.moveTo(-0.88, -2.24);
      shell.lineTo(0.88, -2.24);
      shell.lineTo(1.02, -1.98);
      shell.lineTo(1.02, 1.82);
      shell.lineTo(0.88, 2.22);
      shell.lineTo(-0.88, 2.22);
      shell.lineTo(-1.02, 1.82);
      shell.lineTo(-1.02, -1.98);
      shell.closePath();
      bodyGeometry = new THREE.ExtrudeGeometry(shell, {
        depth: 0.72, bevelEnabled: true, bevelSegments: 3,
        steps: 1, bevelSize: 0.075, bevelThickness: 0.075, curveSegments: 2
      });
      bodyGeometry.rotateX(-Math.PI / 2);
    } else {
      bodyGeometry = new THREE.BoxGeometry(isCompactHatch ? 1.95 : 2.1, 0.75, isCompactHatch ? 4.25 : 5.2);
    }
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = isE30 ? 0.49 : 0.85;
    group.add(body);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(
        isCompactHatch ? 1.48 : isE30 ? 1.52 : 1.55,
        isE30 ? 0.14 : 0.85,
        isCompactHatch ? 2.15 : isE30 ? 1.72 : 2.35
      ),
      new THREE.MeshStandardMaterial({
        color: "#10171c", metalness: 0.32, roughness: 0.3
      })
    );

    cabin.position.set(0, isE30 ? 2.12 : 1.55, isCompactHatch ? -0.2 : -0.15);
    group.add(cabin);

    for (const side of [-1, 1]) {
      for (const z of (isCompactHatch ? [-1.35, 1.35] : isE30 ? [-1.48, 1.48] : [-1.65, 1.65])) {
        const wheelPivot = new THREE.Group();
        wheelPivot.position.set(side * (isCompactHatch ? 1.0 : isE30 ? 1.09 : 1.08), 0.55, z);
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 0.4, 20),
          darkMaterial
        );
        wheel.rotation.z = Math.PI / 2;
        wheelPivot.add(wheel);
        if (isE30) {
          const steelMaterial = new THREE.MeshStandardMaterial({ color: "#aeb1b2", metalness: 0.38, roughness: 0.78 });
          const steelWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.415, 16), steelMaterial);
          steelWheel.rotation.z = Math.PI / 2;
          wheelPivot.add(steelWheel);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.43, 10), darkMaterial);
          hub.rotation.z = Math.PI / 2;
          wheelPivot.add(hub);
          const rimLip = new THREE.Mesh(
            new THREE.TorusGeometry(0.255, 0.025, 7, 24),
            new THREE.MeshStandardMaterial({ color: "#d2d4d3", metalness: 0.62, roughness: 0.48 })
          );
          rimLip.rotation.y = Math.PI / 2;
          rimLip.position.x = side * 0.215;
          wheelPivot.add(rimLip);
        }
        group.add(wheelPivot);
        rollingWheels.push(wheelPivot);
        if (z > 0) steeringWheels.push(wheelPivot);
      }
    }

    if (isE30) {
      // A visibly mismatched, primer-grey replacement front bumper.
      const bumper = new THREE.Mesh(
        new THREE.BoxGeometry(2.16, 0.25, 0.22),
        new THREE.MeshStandardMaterial({ color: "#777b7d", roughness: 0.9 })
      );
      bumper.position.set(0, 0.56, 2.28);
      group.add(bumper);
      // Subtle scrape marks on the rear quarter panels.
      const scrapeMaterial = new THREE.MeshStandardMaterial({ color: "#777879", roughness: 0.96 });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const scrape = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 0.34), scrapeMaterial);
          scrape.position.set(side * 1.055, 0.87 - i * 0.045, -1.72 + i * 0.12);
          group.add(scrape);
        }
      }
      const rearPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.18, 0.035),
        new THREE.MeshStandardMaterial({ color: "#b9b8ad", roughness: 0.72 })
      );
      rearPlate.position.set(0, 0.78, -2.29);
      group.add(rearPlate);

      // E30-specific bodywork: squared glass, front kidney grille, twin round
      // lamps, wheel-arch lips, door seams and period-correct trim.
      const trim = new THREE.MeshStandardMaterial({ color: "#171b1e", metalness: 0.58, roughness: 0.48 });
      const chrome = new THREE.MeshStandardMaterial({ color: "#aeb4b5", metalness: 0.82, roughness: 0.28 });
      const glass = new THREE.MeshPhysicalMaterial({ color: "#172d3a", metalness: 0.22, roughness: 0.12, transparent: true, opacity: 0.84, clearcoat: 0.8 });
      const lampGlass = new THREE.MeshPhysicalMaterial({ color: "#d9e5e7", roughness: 0.16, metalness: 0.12, clearcoat: 1 });
      const redLens = new THREE.MeshStandardMaterial({ color: "#8f2024", emissive: "#300609", roughness: 0.25 });
      const addDetail = (geometry, material, position, rotation = null) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(position[0], position[1], position[2]);
        if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        return mesh;
      };

      // Hood, trunk and subtle pressed-metal ridges.
      addDetail(new THREE.BoxGeometry(1.78, 0.055, 1.15), bodyMaterial, [0, 1.245, 1.55]);
      addDetail(new THREE.BoxGeometry(1.78, 0.05, 0.72), bodyMaterial, [0, 1.245, -1.78]);
      for (const side of [-1, 1]) {
        addDetail(new THREE.BoxGeometry(0.035, 0.025, 1.0), trim, [side * 0.68, 1.28, 1.53]);
      }

      // Upright windscreen, rear screen and four separate side-glass panels.
      addDetail(new THREE.BoxGeometry(1.48, 0.62, 0.055), glass, [0, 1.78, 0.88], [-0.42, 0, 0]);
      addDetail(new THREE.BoxGeometry(1.48, 0.55, 0.055), glass, [0, 1.78, -1.15], [0.38, 0, 0]);
      // Thin black A/B/C pillars make the greenhouse read as a real coupe.
      for (const side of [-1, 1]) {
        addDetail(new THREE.BoxGeometry(0.065, 0.68, 0.075), trim, [side * 0.79, 1.79, 0.86], [-0.42, 0, 0]);
        addDetail(new THREE.BoxGeometry(0.065, 0.62, 0.075), trim, [side * 0.79, 1.78, -1.12], [0.38, 0, 0]);
        addDetail(new THREE.BoxGeometry(0.055, 0.64, 0.07), trim, [side * 0.84, 1.78, -0.35]);
      }
      for (const side of [-1, 1]) {
        addDetail(new THREE.BoxGeometry(0.055, 0.58, 0.88), glass, [side * 0.83, 1.78, 0.18]);
        addDetail(new THREE.BoxGeometry(0.055, 0.54, 0.78), glass, [side * 0.83, 1.77, -0.86]);
        addDetail(new THREE.BoxGeometry(0.09, 0.16, 0.24), trim, [side * 1.12, 1.32, 0.2]);
        addDetail(new THREE.BoxGeometry(0.045, 0.035, 0.42), chrome, [side * 1.075, 1.08, -0.12]);
        addDetail(new THREE.BoxGeometry(0.045, 0.035, 0.38), trim, [side * 1.075, 1.08, -0.62]);
        // Distinct wheel-arch rings sit around the existing steel wheels.
        for (const z of [-1.48, 1.48]) {
          addDetail(new THREE.TorusGeometry(0.61, 0.045, 7, 24), trim, [side * 1.105, 0.57, z], [0, Math.PI / 2, 0]);
        }
        addDetail(new THREE.BoxGeometry(0.08, 0.08, 0.24), trim, [side * 1.12, 1.35, 1.05]);
      }

      // Twin round headlights and the narrow twin-kidney grille.
      for (const side of [-1, 1]) {
        for (const offset of [-0.25, 0.25]) {
          addDetail(new THREE.CylinderGeometry(0.19, 0.19, 0.075, 20), trim, [side * 0.65 + offset * 0.5, 0.99, 2.285], [Math.PI / 2, 0, 0]);
          addDetail(new THREE.CylinderGeometry(0.145, 0.145, 0.082, 20), lampGlass, [side * 0.65 + offset * 0.5, 0.99, 2.33], [Math.PI / 2, 0, 0]);
        }
      }
      for (const side of [-1, 1]) {
        addDetail(new THREE.BoxGeometry(0.19, 0.34, 0.045), trim, [side * 0.115, 0.96, 2.31]);
      }
      addDetail(new THREE.BoxGeometry(1.5, 0.07, 0.045), chrome, [0, 0.73, 2.315]);
      addDetail(new THREE.BoxGeometry(1.65, 0.1, 0.06), trim, [0, 0.48, 2.33]);

      // Rear light clusters, black window seals and a low, squared rear valance.
      for (const side of [-1, 1]) {
        addDetail(new THREE.BoxGeometry(0.48, 0.25, 0.07), trim, [side * 0.72, 0.99, -2.31]);
        addDetail(new THREE.BoxGeometry(0.2, 0.19, 0.08), redLens, [side * 0.82, 1.0, -2.36]);
        addDetail(new THREE.BoxGeometry(0.12, 0.19, 0.08), chrome, [side * 0.63, 1.0, -2.36]);
      }
      addDetail(new THREE.BoxGeometry(1.7, 0.12, 0.1), trim, [0, 0.48, -2.32]);
      addDetail(new THREE.BoxGeometry(0.18, 0.12, 0.16), chrome, [-0.62, 0.48, -2.39]);

      // Door shut-lines and a restrained black side skirt complete the boxy profile.
      for (const side of [-1, 1]) {
        addDetail(new THREE.BoxGeometry(0.018, 0.42, 1.05), trim, [side * 1.064, 0.92, -0.1]);
        addDetail(new THREE.BoxGeometry(0.045, 0.13, 1.55), trim, [side * 1.09, 0.39, 0]);
      }
    }

    const lights = [];
    const headlightMeshes = [];
    const rollingWheels = [];
    const steeringWheels = [];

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

        headlight.position.set(side * 0.65, 1.05, isCompactHatch ? 2.14 : isE30 ? 2.28 : 2.62);
        group.add(headlight);
        headlightMeshes.push(headlight);

        const light = new THREE.PointLight("#d8efff", 9, 28, 2);
        light.position.set(side * 0.66, 1.2, isCompactHatch ? 2.3 : isE30 ? 2.48 : 2.8);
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
      rollingWheels,
      steeringWheels,
      paint: color,
      model: null
    };
  }

  // Player car
  const playerCar = createCar(playerCarId === "BMW_M3_E30" ? "#292b2e" : playerCarId === "PEUGEOT_206" ? "#899395" : "#0876d1", true, playerCarId);
  scene.add(playerCar.group);

  // Load the real Nissan 350Z from your GitHub assets folder.
  const loader = new GLTFLoader();

  if (playerCarId === "NISSAN_350Z") loader.load(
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

      // Keep original texture maps, while adding the captured city to reflective surfaces.
      model.traverse(object => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) {
            if (!material) continue;
            material.envMap = environmentTarget.texture;
            material.envMapIntensity = 0.72;
            if (material.isMeshPhysicalMaterial) {
              material.clearcoat = Math.max(material.clearcoat || 0, 0.55);
              material.clearcoatRoughness = Math.min(material.clearcoatRoughness ?? 0.3, 0.2);
            }
            material.needsUpdate = true;
          }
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
        "Player car model failed to load. Using fallback car.",
        error
      );
    }
  );

  // Traffic cars
  const trafficCars = traffic.map(car => {
    const model = createCar(car.color, false, car.carId || "NISSAN_350Z");
    scene.add(model.group);
    return model;
  });

  // Capture a static local city environment for convincing car-paint reflections.
  const environmentCamera = new THREE.CubeCamera(0.1, 520, environmentTarget);
  environmentCamera.position.set(WORLD_WIDTH / 2, 5, WORLD_DEPTH / 2);
  scene.add(environmentCamera);
  const savedPlayerVisibility = playerCar.group.visible;
  const savedTrafficVisibility = trafficCars.map(car => car.group.visible);
  playerCar.group.visible = false;
  trafficCars.forEach(car => { car.group.visible = false; });
  environmentCamera.update(renderer, scene);
  playerCar.group.visible = savedPlayerVisibility;
  trafficCars.forEach((car, index) => { car.group.visible = savedTrafficVisibility[index]; });
  scene.remove(environmentCamera);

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
    starField.visible = night;
    moon.visible = night;
    sun.position.set(night ? -45 : -70, night ? 95 : 120, night ? 70 : 40);

    playerCar.lights.forEach(light => {
      light.visible = night;
    });

    playerCar.headlightMeshes.forEach(light => {
      light.material.emissiveIntensity = night ? 3.5 : 0.7;
    });
  }

  return {
    setCameraMode(mode) {
      if (mode === "chase" || mode === "hood") cameraMode = mode;
    },

    resize(width, height, quality) {
      const resolution =
        quality === "Performance" ? 0.75 :
        quality === "Cinematic" ? 1.2 : 1;

      renderer.setPixelRatio(
        Math.min(1.35, (window.devicePixelRatio || 1) * resolution)
      );
      const shadowSize = quality === "Performance" ? 512 : quality === "Cinematic" ? 2048 : 1024;
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      sun.shadow.needsUpdate = true;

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
      const playerWheelSpin = (player.speed || 0) * 0.016 / 0.55;
      const playerSteer = Math.max(-0.42, Math.min(0.42, (player.lateralSpeed || 0) * 0.018));
      playerCar.rollingWheels.forEach(wheel => { wheel.rotation.x += playerWheelSpin; });
      playerCar.steeringWheels.forEach(wheel => { wheel.rotation.y = playerSteer; });

      trafficCars.forEach((model, index) => {
        const car = traffic[index];

        model.group.visible = trafficEnabled && (!car.isRival || (Boolean(car.route) && car.unlocked === true));

        model.group.position.set(
          car.x * SCALE,
          0,
          car.y * SCALE
        );

        model.group.rotation.y = Math.PI / 2 - car.angle;
        const trafficWheelSpin = (car.speed || 0) * 0.016 / 0.55;
        const trafficSteer = Math.max(-0.42, Math.min(0.42, (car.lateralSpeed || 0) * 0.018));
        model.rollingWheels.forEach(wheel => { wheel.rotation.x += trafficWheelSpin; });
        model.steeringWheels.forEach(wheel => { wheel.rotation.y = trafficSteer; });
      });

      const speed = Math.min(Math.abs(player.speed) * SCALE, 30);
      const followDistance = 14 + speed * 0.1;
      const hoodView = cameraMode === "hood";
      const desiredCamera = hoodView
        ? new THREE.Vector3(
            x + forwardX * 1.55,
            1.28,
            z + forwardZ * 1.55
          )
        : new THREE.Vector3(
            x - forwardX * followDistance,
            5.5 + speed * 0.05,
            z - forwardZ * followDistance
          );

      camera.position.lerp(desiredCamera, hoodView ? 0.28 : 0.12);
      camera.lookAt(
        x + forwardX * (hoodView ? 24 : 4),
        hoodView ? 1.65 : 1.15,
        z + forwardZ * (hoodView ? 24 : 4)
      );
      // Speed lens and subtle chassis roll make acceleration and drifting
      // read through the camera, not only through the HUD.
      const targetFov = (hoodView ? 70 : 68) + Math.min(10, speed * 0.34);
      if (Math.abs(camera.fov - targetFov) > 0.25) {
        camera.fov += (targetFov - camera.fov) * 0.12;
        camera.updateProjectionMatrix();
      }
      const lateralRoll = Math.max(-0.045, Math.min(0.045, (player.lateralSpeed || 0) * 0.0022));
      camera.rotation.z = -lateralRoll;

      renderer.render(scene, camera);
    }
  };
}
