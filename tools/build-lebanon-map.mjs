// Build a compact, attributed OSM extract for Sahel Alma–Jounieh.
// Primary source: Overpass API. Independent fallback: Geofabrik Lebanon PBF.
// © OpenStreetMap contributors, Open Database License (ODbL) 1.0.
import { mkdir, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const BOUNDS = { south: 33.95, west: 35.57, north: 34.03, east: 35.68 };
const WIDTH = 420;
const DEPTH = 336;
const bbox = `${BOUNDS.south},${BOUNDS.west},${BOUNDS.north},${BOUNDS.east}`;
const project = ([lon, lat]) => ({
  x: Number((((lon - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * WIDTH).toFixed(2)),
  z: Number((((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * DEPTH).toFixed(2))
});

let roads = [];
let buildings = [];
let sourceMethod = "Overpass API";

function consumeOverpass(osm) {
  for (const way of osm.elements) {
    if (!Array.isArray(way.geometry) || way.geometry.length < 2) continue;
    const points = way.geometry.map(p => project([p.lon, p.lat]));
    if (way.tags?.highway) {
      roads.push({ id: way.id, type: way.tags.highway, name: way.tags.name || "", oneway: way.tags.oneway || "no", points });
    } else if (way.tags?.building && points.length >= 4) {
      buildings.push({ id: way.id, type: way.tags.building, levels: Math.max(1, Math.min(18, Number.parseInt(way.tags["building:levels"] || "3", 10) || 3)), points });
    }
  }
}

const query = `[out:json][timeout:180];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|living_street|pedestrian)$"](${bbox});way["building"](${bbox}););out tags geom;`;
const endpoints = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter"
];

for (const endpoint of endpoints) {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(90000)
    });
    if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.elements)) throw new Error(data.remark || "Invalid Overpass response");
    consumeOverpass(data);
    if (roads.length >= 20 && buildings.length >= 20) break;
    roads = []; buildings = [];
    throw new Error("Overpass response contained too few mapped features");
  } catch (error) {
    console.warn(`Overpass source unavailable (${endpoint}): ${error.message}`);
  }
}

if (roads.length < 20 || buildings.length < 20) {
  console.warn("Trying Geofabrik Lebanon regional extract as an independent OSM data source.");
  try {
    const pbfUrl = "https://download.geofabrik.de/asia/lebanon-latest.osm.pbf";
    const response = await fetch(pbfUrl, { signal: AbortSignal.timeout(180000) });
    if (!response.ok) throw new Error(`Geofabrik HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length < 100000) throw new Error("Geofabrik PBF download is unexpectedly small");
    await mkdir("build/osm", { recursive: true });
    await writeFile("build/osm/lebanon.osm.pbf", bytes);
    await run("osmium", ["extract", "-b", `${BOUNDS.west},${BOUNDS.south},${BOUNDS.east},${BOUNDS.north}`, "build/osm/lebanon.osm.pbf", "-o", "build/osm/jounieh.osm.pbf", "--overwrite"], { maxBuffer: 16 * 1024 * 1024 });
    await run("osmium", ["export", "build/osm/jounieh.osm.pbf", "-o", "build/osm/jounieh.geojson", "--overwrite"], { maxBuffer: 16 * 1024 * 1024 });
    const { readFile } = await import("node:fs/promises");
    const geo = JSON.parse(await readFile("build/osm/jounieh.geojson", "utf8"));
    roads = []; buildings = [];
    for (const feature of geo.features || []) {
      const props = feature.properties || {};
      const geometry = feature.geometry;
      if (!geometry) continue;
      const rings = geometry.type === "LineString" ? [geometry.coordinates] :
        geometry.type === "Polygon" ? [geometry.coordinates[0]] :
        geometry.type === "MultiPolygon" ? geometry.coordinates.map(poly => poly[0]) : [];
      if (props.highway && rings[0]?.length >= 2) {
        roads.push({ id: props["@id"] || props.id || roads.length, type: props.highway, name: props.name || "", oneway: props.oneway || "no", points: rings[0].map(project) });
      } else if (props.building && rings[0]?.length >= 4) {
        buildings.push({ id: props["@id"] || props.id || buildings.length, type: props.building, levels: Math.max(1, Math.min(18, Number.parseInt(props["building:levels"] || "3", 10) || 3)), points: rings[0].map(project) });
      }
    }
    sourceMethod = "Geofabrik Lebanon PBF extract (OpenStreetMap)";
  } catch (error) {
    console.warn(`Geofabrik fallback failed: ${error.message}`);
  }
}

if (roads.length < 20 || buildings.length < 20) {
  console.warn(`No usable OSM extract (${roads.length} roads, ${buildings.length} buildings). Keeping procedural city fallback.`);
  process.exit(0);
}

const output = {
  schema: "nflrw-osm-1",
  source: "© OpenStreetMap contributors",
  sourceMethod,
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
console.log(`Built OSM map via ${sourceMethod}: ${roads.length} roads, ${buildings.length} building footprints.`);
