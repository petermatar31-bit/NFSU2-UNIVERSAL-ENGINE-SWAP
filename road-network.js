const ROAD_WIDTH = {
  motorway: 9.5, trunk: 8.2, primary: 7.2, secondary: 6.2,
  tertiary: 5.2, residential: 4.1, unclassified: 3.8,
  service: 2.8, living_street: 3.2, pedestrian: 2.6
};

export async function loadRoadNetwork() {
  const response = await fetch("./assets/lebanon-jounieh-map.json");
  if (!response.ok) throw new Error(`Map data HTTP ${response.status}`);
  const data = await response.json();
  if (data.schema !== "nflrw-osm-1" || !Array.isArray(data.roads) || !data.roads.length) {
    throw new Error("No valid OSM road network");
  }
  const segments = [];
  for (const road of data.roads) {
    const points = road.points || [];
    const halfWidth = (ROAD_WIDTH[road.type] || 3.8) * 5.0 + 5.5;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const ax = a.x * 10, ay = a.z * 10;
      const bx = b.x * 10, by = b.z * 10;
      const dx = bx - ax, dy = by - ay;
      const lengthSquared = dx * dx + dy * dy;
      if (lengthSquared < 1) continue;
      segments.push({ ax, ay, dx, dy, lengthSquared, halfWidth });
    }
  }
  if (!segments.length) throw new Error("OSM road network contains no usable segments");
  return { segments, area: data.area, counts: data.counts };
}

export function isOnMappedRoad(network, x, y) {
  for (const segment of network.segments) {
    const px = x - segment.ax, py = y - segment.ay;
    const t = Math.max(0, Math.min(1,
      (px * segment.dx + py * segment.dy) / segment.lengthSquared
    ));
    const dx = px - t * segment.dx;
    const dy = py - t * segment.dy;
    if (dx * dx + dy * dy <= segment.halfWidth * segment.halfWidth) return true;
  }
  return false;
}
