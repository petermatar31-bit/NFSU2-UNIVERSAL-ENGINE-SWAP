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
