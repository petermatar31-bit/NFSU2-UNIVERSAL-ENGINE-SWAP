import * as THREE from "./vendor/three.module.min.js";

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
    for (const road of data.roads) {
      const width = ROAD_WIDTH[road.type] || 3.8;
      for (let i = 1; i < road.points.length; i++) {
        const a = road.points[i - 1];
        const b = road.points[i];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const length = Math.hypot(dx, dz);
        if (length < 0.5) continue;
        const mesh = new THREE.Mesh(roadGeometry, roadMaterial);
        mesh.position.set((a.x + b.x) / 2, -0.075, (a.z + b.z) / 2);
        mesh.scale.set(width, 1, length);
        mesh.rotation.y = Math.atan2(dx, dz);
        mesh.receiveShadow = true;
        layer.add(mesh);
      }
    }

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
      const material = buildingMaterials[Number(building.id) % buildingMaterials.length];
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = 0.04;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      layer.add(mesh);
    }

    scene.add(layer);
    console.info("OpenStreetMap layer loaded", data.area, data.counts);
    return { loaded: true, area: data.area, counts: data.counts };
  } catch (error) {
    console.warn("OSM map layer unavailable; retaining procedural fallback.", error);
    return { loaded: false, error: error.message };
  }
}
