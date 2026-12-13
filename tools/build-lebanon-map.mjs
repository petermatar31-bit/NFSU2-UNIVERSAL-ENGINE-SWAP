// Build a compact, attributed OSM extract for the Sahel Alma–Jounieh game area.
// Source: OpenStreetMap contributors, ODbL 1.0. Generated during GitHub Actions.
import { mkdir, writeFile } from "node:fs/promises";

const BOUNDS = { south: 33.95, west: 35.57, north: 34.03, east: 35.68 };
const WIDTH = 420;
const DEPTH = 336;
const bbox = `${BOUNDS.south},${BOUNDS.west},${BOUNDS.north},${BOUNDS.east}`;
const query = `[out:json][timeout:180];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|living_street|pedestrian)$"](${bbox});way["building"](${bbox}););out tags geom;`;
const endpoints = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter"
];
let osm;
let lastError;
for (const endpoint of endpoints) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(210000)
      });
      if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
      const candidate = await response.json();
      if (!Array.isArray(candidate.elements)) {
        throw new Error(candidate.remark || `Overpass returned an invalid response: ${JSON.stringify(candidate).slice(0, 220)}`);
      }
      osm = candidate;
      break;
    } catch (error) {
      lastError = error;
      console.warn(`OSM request failed (${endpoint}, attempt ${attempt + 1}): ${error.message}`);
      await new Promise(resolve => setTimeout(resolve, 5000 * (attempt + 1)));
    }
  }
  if (osm) break;
}
if (!osm) {
  console.warn(`OpenStreetMap extract unavailable (${lastError?.message || "unknown error"}). Deployment will continue with the clearly marked procedural fallback.`);
  process.exit(0);
}

const project = ({ lat, lon }) => ({
  x: Number((((lon - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * WIDTH).toFixed(2)),
  z: Number((((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * DEPTH).toFixed(2))
});
const roads = [];
const buildings = [];
for (const way of osm.elements) {
  if (!Array.isArray(way.geometry) || way.geometry.length < 2) continue;
  const points = way.geometry.map(point => project({ lat: point.lat, lon: point.lon }));
  if (way.tags?.highway) {
    roads.push({
      id: way.id,
      type: way.tags.highway,
      name: way.tags.name || "",
      oneway: way.tags.oneway || "no",
      points
    });
  } else if (way.tags?.building && points.length >= 4) {
    buildings.push({
      id: way.id,
      type: way.tags.building,
      levels: Math.max(1, Math.min(18, Number.parseInt(way.tags["building:levels"] || "3", 10) || 3)),
      points
    });
  }
}
if (roads.length < 20 || buildings.length < 20) {
  throw new Error(`OSM extract unexpectedly small: ${roads.length} roads, ${buildings.length} buildings. Refusing to publish an empty-looking map.`);
}
const output = {
  schema: "nflrw-osm-1",
  source: "© OpenStreetMap contributors",
  license: "Open Database License (ODbL) 1.0",
  attribution: "https://www.openstreetmap.org/copyright",
  area: "Sahel Alma–Jounieh, Lebanon",
  bounds: BOUNDS,
  world: { width: WIDTH, depth: DEPTH },
  counts: { roads: roads.length, buildings: buildings.length },
  roads,
  buildings
};
await mkdir("assets", { recursive: true });
await writeFile("assets/lebanon-jounieh-map.json", JSON.stringify(output));
console.log(`Built OSM map: ${roads.length} roads, ${buildings.length} building footprints.`);
