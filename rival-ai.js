// Lightweight road-network rival drivers for NEED FOR LEBANON,RACING WORLD.
// Routes are assembled from the generated OpenStreetMap road graph.
function key(x, y) { return Math.round(x) + ":" + Math.round(y); }

function sampleRoute(route, distance) {
  const total = route.totalLength || 1;
  let remaining = ((distance % total) + total) % total;
  let low = 0, high = route.points.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (route.points[mid].distance < remaining) low = mid + 1;
    else high = mid;
  }
  const b = route.points[Math.max(1, low)];
  const a = route.points[Math.max(0, low - 1)];
  const span = Math.max(0.001, b.distance - a.distance);
  const t = Math.max(0, Math.min(1, (remaining - a.distance) / span));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function buildRoute(network, originX, originY, seed) {
  const adjacency = new Map();
  const add = (from, to) => {
    const k = key(from.x, from.y);
    let list = adjacency.get(k);
    if (!list) adjacency.set(k, list = []);
    list.push({ x: to.x, y: to.y, edge: key(to.x, to.y) });
  };

  for (const segment of network.segments) {
    const a = { x: segment.ax, y: segment.ay };
    const b = { x: segment.ax + segment.dx, y: segment.ay + segment.dy };
    add(a, b); add(b, a);
  }

  let nearest = null, nearestDistance = Infinity;
  for (const segment of network.segments) {
    const px = originX - segment.ax, py = originY - segment.ay;
    const t = Math.max(0, Math.min(1, (px * segment.dx + py * segment.dy) / segment.lengthSquared));
    const x = segment.ax + t * segment.dx, y = segment.ay + t * segment.dy;
    const distance = (originX - x) ** 2 + (originY - y) ** 2;
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = { x, y, a: { x: segment.ax, y: segment.ay }, b: { x: segment.ax + segment.dx, y: segment.ay + segment.dy } };
    }
  }
  if (!nearest) return null;

  const first = Math.hypot(nearest.x - nearest.a.x, nearest.y - nearest.a.y) <
    Math.hypot(nearest.x - nearest.b.x, nearest.y - nearest.b.y) ? nearest.a : nearest.b;
  const points = [{ x: nearest.x, y: nearest.y, distance: 0 }];
  let current = first, previous = null, previousEdge = null;
  let distanceAlong = Math.hypot(first.x - nearest.x, first.y - nearest.y);
  points.push({ x: first.x, y: first.y, distance: distanceAlong });

  for (let step = 0; step < 420; step++) {
    const options = (adjacency.get(key(current.x, current.y)) || [])
      .filter(candidate => key(candidate.x, candidate.y) !== previousEdge);
    if (!options.length) break;
    const incoming = previous ? { x: current.x - previous.x, y: current.y - previous.y } : { x: 1, y: 0 };
    options.sort((u, v) => {
      const score = p => {
        const dx = p.x - current.x, dy = p.y - current.y;
        const length = Math.hypot(dx, dy) || 1;
        const forward = (dx * incoming.x + dy * incoming.y) / (length * (Math.hypot(incoming.x, incoming.y) || 1));
        const tie = ((Math.round(p.x * 7 + p.y * 11) + seed * 13) % 17) * 0.0001;
        return forward + tie;
      };
      return score(v) - score(u);
    });
    const next = options[0];
    const segmentLength = Math.hypot(next.x - current.x, next.y - current.y);
    if (segmentLength < 0.5) break;
    distanceAlong += segmentLength;
    points.push({ x: next.x, y: next.y, distance: distanceAlong });
    previous = current;
    previousEdge = key(current.x, current.y);
    current = { x: next.x, y: next.y };
  }

  if (points.length < 8 || distanceAlong < 500) return null;
  // Return along the same connected streets so the route loops without teleporting.
  const outwardPoints = points.slice();
  for (let i = outwardPoints.length - 2; i >= 0; i--) {
    const prior = points[points.length - 1];
    const back = outwardPoints[i];
    distanceAlong += Math.hypot(back.x - prior.x, back.y - prior.y);
    points.push({ x: back.x, y: back.y, distance: distanceAlong });
  }
  return { points, totalLength: distanceAlong };
}

export function createRivalFleet(network, origin) {
  if (!network?.segments?.length) return [];
  const definitions = [
    { id: "rami", name: "Rami “The Falcon” Haddad", carId: "MITSUBISHI_LANCER", color: "#101318", speed: 116, seed: 1 },
    { id: "layla", name: "Layla Nassar", carId: "BMW_M3_E30", color: "#e7e7df", speed: 104, seed: 2 },
    { id: "sami", name: "Sami “Wrench” Mansour", carId: "NISSAN_240SX", color: "#1765c5", speed: 98, seed: 3 }
  ];
  return definitions.map((definition, index) => {
    const route = buildRoute(network, origin.x, origin.y, definition.seed);
    if (!route) return null;
    const distance = 24 + index * 34;
    const point = sampleRoute(route, distance);
    const ahead = sampleRoute(route, distance + 8);
    return {
      ...definition, isRival: true, route, distance,
      x: point.x, y: point.y,
      angle: Math.atan2(ahead.y - point.y, ahead.x - point.x),
      speed: 0, baseSpeed: definition.speed, targetSpeed: definition.speed
    };
  }).filter(Boolean);
}

export function updateRival(car, dt) {
  if (!car?.route) return;
  const point = sampleRoute(car.route, car.distance);
  const ahead = sampleRoute(car.route, car.distance + 18);
  const targetAngle = Math.atan2(ahead.y - point.y, ahead.x - point.x);
  const difference = ((targetAngle - car.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  // Ease off for sharper mapped-road corners, then accelerate on straights.
  car.targetSpeed = car.baseSpeed * (1 - Math.min(0.45, Math.abs(difference) / Math.PI * 0.45));
  car.speed += (car.targetSpeed - car.speed) * Math.min(1, dt * 0.7);
  car.distance += car.speed * dt;
  const current = sampleRoute(car.route, car.distance);
  car.x = current.x;
  car.y = current.y;
  const next = sampleRoute(car.route, car.distance + 18);
  const heading = Math.atan2(next.y - current.y, next.x - current.x);
  let steering = ((heading - car.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  car.angle += steering * Math.min(1, dt * 5);
}
