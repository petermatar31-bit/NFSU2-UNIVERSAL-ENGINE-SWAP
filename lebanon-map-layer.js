import * as THREE from "./vendor/three.module.min.js";

function mergeStaticGeometries(geometries) {
  const positions = [];
  const normals = [];
  const indices = [];
  let vertexOffset = 0;
  for (const geometry of geometries) {
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      if (normal) normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
    }
    const sourceIndices = geometry.index;
    if (sourceIndices) {
      for (let i = 0; i < sourceIndices.count; i++) indices.push(sourceIndices.getX(i) + vertexOffset);
    } else {
      for (let i = 0; i < position.count; i++) indices.push(i + vertexOffset);
    }
    vertexOffset += position.count;
    geometry.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  if (normals.length) merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  merged.setIndex(indices);
  if (!normals.length) merged.computeVertexNormals();
  merged.computeBoundingSphere();
  return merged;
}

const ROAD_WIDTH = {
  motorway: 9.5, trunk: 8.2, primary: 7.2, secondary: 6.2,
  tertiary: 5.2, residential: 4.1, unclassified: 3.8,
  service: 2.8, living_street: 3.2, pedestrian: 2.6
};

export async function addOpenStreetMapLayer(scene) {
  try {
    const response = await fetch(new URL("./assets/lebanon-jounieh-map.json", import.meta.url));
    if (!response.ok) throw new Error(`map data HTTP ${response.status}`);
    const data = await response.json();
    if (data.schema !== "nflrw-osm-1" || !data.roads?.length || !data.buildings?.length) {
      throw new Error("unsupported or incomplete map data");
    }

    const layer = new THREE.Group();
    layer.name = "OpenStreetMap Sahel Alma–Jounieh";
    const roadMaterial = new THREE.MeshStandardMaterial({
      color: "#34383b", roughness: 0.94, metalness: 0.02
    });
    const buildingMaterials = [
      new THREE.MeshStandardMaterial({ color: "#b9a58d", roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ color: "#969b9b", roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: "#c9b99f", roughness: 0.92 })
    ];

    const roadGeometry = new THREE.BoxGeometry(1, 0.055, 1);
    const segments = [];
    for (const road of data.roads) {
      const width = ROAD_WIDTH[road.type] || 3.8;
      for (let i = 1; i < road.points.length; i++) {
        const a = road.points[i - 1];
        const b = road.points[i];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const length = Math.hypot(dx, dz);
        if (length >= 0.5) segments.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, width, length, angle: Math.atan2(dx, dz) });
      }
    }
    const roadInstances = new THREE.InstancedMesh(roadGeometry, roadMaterial, segments.length);
    const dummy = new THREE.Object3D();
    segments.forEach((segment, index) => {
      dummy.position.set(segment.x, -0.075, segment.z);
      dummy.rotation.set(0, segment.angle, 0);
      dummy.scale.set(segment.width, 1, segment.length);
      dummy.updateMatrix();
      roadInstances.setMatrixAt(index, dummy.matrix);
    });
    roadInstances.instanceMatrix.needsUpdate = true;
    roadInstances.receiveShadow = true;
    layer.add(roadInstances);

    // Street markings: dashed centre lines on larger mapped roads.
    const markingMaterial = new THREE.MeshStandardMaterial({
      color: "#d9c58e", roughness: 0.72, metalness: 0.02,
      emissive: "#493a20", emissiveIntensity: 0.12
    });
    const dashGeometry = new THREE.BoxGeometry(0.13, 0.035, 2.25);
    const dashes = [];
    for (const road of data.roads) {
      if (!["motorway", "trunk", "primary", "secondary", "tertiary"].includes(road.type)) continue;
      for (let i = 1; i < road.points.length; i++) {
        const a = road.points[i - 1], b = road.points[i];
        const dx = b.x - a.x, dz = b.z - a.z;
        const length = Math.hypot(dx, dz);
        if (length < 8) continue;
        const angle = Math.atan2(dx, dz);
        const count = Math.floor(length / 8);
        for (let dash = 0; dash < count; dash++) {
          const t = (dash + 0.5) / count;
          dashes.push({ x: a.x + dx * t, z: a.z + dz * t, angle });
        }
      }
    }
    if (dashes.length) {
      const dashInstances = new THREE.InstancedMesh(dashGeometry, markingMaterial, dashes.length);
      dashes.forEach((dash, index) => {
        dummy.position.set(dash.x, -0.025, dash.z);
        dummy.rotation.set(0, dash.angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashInstances.setMatrixAt(index, dummy.matrix);
      });
      dashInstances.instanceMatrix.needsUpdate = true;
      layer.add(dashInstances);
    }

    // Coastal-town street furniture, batched into instanced meshes so
    // the denser real map remains practical on Android GPUs.
    const poleMaterial = new THREE.MeshStandardMaterial({ color: "#353c40", metalness: 0.72, roughness: 0.42 });
    const armMaterial = new THREE.MeshStandardMaterial({ color: "#3d4549", metalness: 0.62, roughness: 0.48 });
    const lampGlowMaterial = new THREE.MeshBasicMaterial({ color: "#ffd99a" });
    const poleGeometry = new THREE.CylinderGeometry(0.065, 0.105, 6.4, 7);
    const armGeometry = new THREE.BoxGeometry(1.65, 0.11, 0.13);
    const glowGeometry = new THREE.BoxGeometry(0.42, 0.1, 0.3);
    const lampSites = [];
    for (const road of data.roads) {
      if (!["primary", "secondary", "tertiary", "residential"].includes(road.type)) continue;
      for (let i = 1; i < road.points.length; i++) {
        const a = road.points[i - 1], b = road.points[i];
        const dx = b.x - a.x, dz = b.z - a.z;
        const length = Math.hypot(dx, dz);
        if (length < 24) continue;
        const angle = Math.atan2(dx, dz);
        const samples = Math.floor(length / 42);
        for (let sample = 0; sample < samples; sample++) {
          const t = (sample + 0.5) / samples;
          const side = (sample + i) % 2 ? 1 : -1;
          const halfRoad = (ROAD_WIDTH[road.type] || 3.8) * 0.5;
          const offset = halfRoad + 2.8;
          const x = a.x + dx * t + Math.cos(angle) * side * offset;
          const z = a.z + dz * t - Math.sin(angle) * side * offset;
          lampSites.push({ x, z, angle, side });
          if (lampSites.length >= 1800) break;
        }
        if (lampSites.length >= 1800) break;
      }
      if (lampSites.length >= 1800) break;
    }
    if (lampSites.length) {
      const poles = new THREE.InstancedMesh(poleGeometry, poleMaterial, lampSites.length);
      const arms = new THREE.InstancedMesh(armGeometry, armMaterial, lampSites.length);
      const glows = new THREE.InstancedMesh(glowGeometry, lampGlowMaterial, lampSites.length);
      lampSites.forEach((site, index) => {
        dummy.position.set(site.x, 3.2, site.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(index, dummy.matrix);
        const yaw = site.angle + (site.side > 0 ? Math.PI : 0);
        dummy.position.set(site.x - Math.cos(site.angle) * site.side * 0.72, 6.2, site.z + Math.sin(site.angle) * site.side * 0.72);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        arms.setMatrixAt(index, dummy.matrix);
        dummy.position.set(site.x - Math.cos(site.angle) * site.side * 1.42, 6.08, site.z + Math.sin(site.angle) * site.side * 1.42);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        glows.setMatrixAt(index, dummy.matrix);
      });
      poles.instanceMatrix.needsUpdate = true;
      arms.instanceMatrix.needsUpdate = true;
      glows.instanceMatrix.needsUpdate = true;
      layer.add(poles, arms, glows);
    }

    // Merge extruded footprints by material so thousands of buildings do not
    // become thousands of separate mobile-GPU draw calls.
    const mergedParts = buildingMaterials.map(() => []);
    let acceptedBuildings = 0;
    for (const building of data.buildings) {
      const points = building.points;
      const ring = points[0].x === points[points.length - 1].x &&
        points[0].z === points[points.length - 1].z ? points.slice(0, -1) : points;
      if (ring.length < 3 || ring.length > 80) continue;
      const shape = new THREE.Shape();
      shape.moveTo(ring[0].x, -ring[0].z);
      for (let i = 1; i < ring.length; i++) shape.lineTo(ring[i].x, -ring[i].z);
      shape.closePath();
      const height = Math.max(3, Math.min(48, building.levels * 3.05));
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: height, bevelEnabled: false, curveSegments: 1
      });
      geometry.rotateX(-Math.PI / 2);
      geometry.translate(0, 0.04, 0);
      const stableId = String(building.id ?? acceptedBuildings);
      const stableHash = [...stableId].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 7);
      const materialIndex = stableHash % buildingMaterials.length;
      mergedParts[materialIndex].push(geometry);
      acceptedBuildings++;
    }

    // Real facade rhythm for the OSM buildings: repeated window bays,
    // warm occupied rooms and dark unlit glass, batched for mobile GPUs.
    const facadeMaterials = [
      new THREE.MeshStandardMaterial({ color: "#263b49", roughness: 0.28, metalness: 0.28 }),
      new THREE.MeshStandardMaterial({ color: "#e5b879", emissive: "#b87535", emissiveIntensity: 0.55, roughness: 0.38 })
    ];
    const facadeGeometry = new THREE.BoxGeometry(0.82, 0.92, 0.075);
    const facadeCapacity = Math.min(36000, data.buildings.length * 24);
    const facadeInstances = facadeMaterials.map(material =>
      new THREE.InstancedMesh(facadeGeometry, material, facadeCapacity)
    );
    const facadeCounts = [0, 0];
    const facadeDummy = new THREE.Object3D();
    const rooftopSites = [];
    const solarSites = [];
    const putFacadeWindow = (x, y, z, rotationY, lit) => {
      const materialIndex = lit ? 1 : 0;
      const index = facadeCounts[materialIndex]++;
      if (index >= facadeCapacity) return;
      facadeDummy.position.set(x, y, z);
      facadeDummy.rotation.set(0, rotationY, 0);
      facadeDummy.scale.set(1, 1, 1);
      facadeDummy.updateMatrix();
      facadeInstances[materialIndex].setMatrixAt(index, facadeDummy.matrix);
    };
    for (const building of data.buildings) {
      const ring = building.points;
      if (!ring || ring.length < 4) continue;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const point of ring) {
        minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
        minZ = Math.min(minZ, point.z); maxZ = Math.max(maxZ, point.z);
      }
      const width = maxX - minX, depth = maxZ - minZ;
      if (width < 3 || depth < 3) continue;
      const height = Math.max(3, Math.min(48, building.levels * 3.05));
      const floors = Math.max(1, Math.floor((height - 1.1) / 2.8));
      const columnsX = Math.min(9, Math.max(1, Math.floor(width / 2.3)));
      const columnsZ = Math.min(9, Math.max(1, Math.floor(depth / 2.3)));
      const id = Number(String(building.id ?? 0).replace(/\D/g, "").slice(-5)) || 0;
      // Lebanese residential rooftops commonly carry water tanks and solar arrays.
      if (id % 3 === 0) rooftopSites.push({ x: minX + width * 0.28, z: minZ + depth * 0.28, y: height + 0.58 });
      if (id % 4 === 0 && width > 5 && depth > 4) solarSites.push({ x: minX + width * 0.66, z: minZ + depth * 0.62, y: height + 0.16, rotation: (id % 8) * Math.PI / 4 });
      for (let floor = 0; floor < floors; floor++) {
        const y = 1.65 + floor * 2.8;
        for (let column = 0; column < columnsX; column++) {
          const x = minX + (column + 0.5) * width / columnsX;
          const lit = (id + floor * 7 + column * 3) % 5 === 0;
          putFacadeWindow(x, y, minZ + 0.055, 0, lit);
          putFacadeWindow(x, y, maxZ - 0.055, 0, lit);
        }
        for (let column = 0; column < columnsZ; column++) {
          const z = minZ + (column + 0.5) * depth / columnsZ;
          const lit = (id + floor * 5 + column * 11) % 6 === 0;
          putFacadeWindow(minX + 0.055, y, z, Math.PI / 2, lit);
          putFacadeWindow(maxX - 0.055, y, z, Math.PI / 2, lit);
        }
      }
    }
    if (rooftopSites.length) {
      const tankMaterial = new THREE.MeshStandardMaterial({ color: "#aeb8b6", metalness: 0.18, roughness: 0.58 });
      const tankInstances = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.58, 0.58, 1.16, 10), tankMaterial, rooftopSites.length);
      const roofDummy = new THREE.Object3D();
      rooftopSites.forEach((site, index) => {
        roofDummy.position.set(site.x, site.y, site.z);
        roofDummy.rotation.set(0, 0, 0);
        roofDummy.scale.set(1, 1, 1);
        roofDummy.updateMatrix();
        tankInstances.setMatrixAt(index, roofDummy.matrix);
      });
      tankInstances.instanceMatrix.needsUpdate = true;
      layer.add(tankInstances);
    }
    if (solarSites.length) {
      const solarMaterial = new THREE.MeshStandardMaterial({ color: "#203c50", metalness: 0.72, roughness: 0.24, emissive: "#071521", emissiveIntensity: 0.12 });
      const solarInstances = new THREE.InstancedMesh(new THREE.BoxGeometry(2.15, 0.12, 1.25), solarMaterial, solarSites.length);
      const panelFrame = new THREE.InstancedMesh(new THREE.BoxGeometry(2.28, 0.08, 1.36), new THREE.MeshStandardMaterial({ color: "#737c7e", metalness: 0.65, roughness: 0.5 }), solarSites.length);
      solarSites.forEach((site, index) => {
        facadeDummy.position.set(site.x, site.y, site.z);
        facadeDummy.rotation.set(-0.12, site.rotation, 0);
        facadeDummy.scale.set(1, 1, 1);
        facadeDummy.updateMatrix();
        solarInstances.setMatrixAt(index, facadeDummy.matrix);
        facadeDummy.position.y = site.y - 0.06;
        facadeDummy.updateMatrix();
        panelFrame.setMatrixAt(index, facadeDummy.matrix);
      });
      solarInstances.instanceMatrix.needsUpdate = true;
      panelFrame.instanceMatrix.needsUpdate = true;
      layer.add(panelFrame, solarInstances);
    }

    for (let i = 0; i < facadeInstances.length; i++) {
      facadeInstances[i].count = facadeCounts[i];
      facadeInstances[i].instanceMatrix.needsUpdate = true;
      facadeInstances[i].frustumCulled = true;
      layer.add(facadeInstances[i]);
    }

    for (let materialIndex = 0; materialIndex < mergedParts.length; materialIndex++) {
      const parts = mergedParts[materialIndex];
      if (!parts.length) continue;
      const merged = mergeStaticGeometries(parts);
      const mesh = new THREE.Mesh(merged, buildingMaterials[materialIndex]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      layer.add(mesh);
      parts.forEach(part => part.dispose());
    }

    scene.add(layer);
    console.info("OpenStreetMap layer loaded", data.area, data.counts, "rendered buildings:", acceptedBuildings);
    return { loaded: true, area: data.area, counts: data.counts };
  } catch (error) {
    console.warn("OSM map layer unavailable; retaining procedural fallback.", error);
    return { loaded: false, error: error.message };
  }
}
