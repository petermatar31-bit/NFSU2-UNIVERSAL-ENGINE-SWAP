// Original procedural city layout for the Lebanon-inspired free-roam map.
// The road grid and world coordinates remain aligned with street-game.js.
const DISTRICTS = [
  { name: "Beirut Downtown", minX: 0, maxX: 3, minZ: 0, maxZ: 3, height: 1.28, palette: 0 },
  { name: "Hamra", minX: 4, maxX: 6, minZ: 0, maxZ: 3, height: 1.08, palette: 1 },
  { name: "Mar Mikhael", minX: 7, maxX: 9, minZ: 0, maxZ: 3, height: 1.18, palette: 2 },
  { name: "Coastal District", minX: 0, maxX: 9, minZ: 4, maxZ: 7, height: 0.92, palette: 3 }
];

export function createLebanonDistrict() {
  const blocks = [];

  for (let gx = 0; gx < 10; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      const district = DISTRICTS.find(item =>
        gx >= item.minX && gx <= item.maxX &&
        gz >= item.minZ && gz <= item.maxZ
      ) || DISTRICTS[0];

      const seed = gx * 17 + gz * 31 + 11;
      const height = (8 + (seed % 13)) * district.height;
      const style = (gx * 5 + gz * 3 + district.palette) % 6;

      blocks.push({
        id: `${gx}-${gz}`,
        x: gx,
        z: gz,
        district: district.name,
        height: Math.max(7, height),
        width: 21.2 + (seed % 4) * 0.55,
        depth: 21.2 + ((seed * 3) % 4) * 0.55,
        style,
        floors: Math.max(2, Math.floor(height / 2.7)),
        balconies: style === 0 || style === 2 || style === 4,
        rooftop: seed % 3 !== 0,
        storefront: gz > 3 || style === 1 || style === 5
      });
    }
  }

  return {
    name: "Lebanon City",
    districts: DISTRICTS.map(({ name }) => name),
    blocks
  };
}
