export const KIIT_PLACES = [
  { name: "KIIT Campus 15", lat: 20.3545, lng: 85.8187, zone: "kiit_campus", isHub: true },
  { name: "KIIT Campus 6", lat: 20.353, lng: 85.82, zone: "kiit_campus", isHub: true },
  { name: "KIIT Campus 25", lat: 20.3635, lng: 85.8172, zone: "kiit_campus", isHub: true },
  { name: "Silicon University", lat: 20.3506, lng: 85.8063, zone: "kiit_campus", isHub: false },
  { name: "KP-7 Hostel", lat: 20.357, lng: 85.8208, zone: "kiit_campus", isHub: false },
  { name: "KP-12 Hostel", lat: 20.359, lng: 85.823, zone: "kiit_campus", isHub: false },
  { name: "QC-4 Hostel", lat: 20.351, lng: 85.816, zone: "kiit_campus", isHub: false },
  { name: "KIIT Square", lat: 20.3536, lng: 85.8264, zone: "kiit_campus", isHub: true },
  { name: "Patia Square", lat: 20.3568, lng: 85.8249, zone: "kiit_campus", isHub: true },
  { name: "Infocity Square", lat: 20.3377, lng: 85.814, zone: "kiit_campus", isHub: true },
  { name: "Sailashree Vihar", lat: 20.3338, lng: 85.8087, zone: "north_bbsr", isHub: false },
  { name: "Chandrasekharpur", lat: 20.3267, lng: 85.8185, zone: "north_bbsr", isHub: true },
  { name: "Kalinga Hospital Square", lat: 20.3208, lng: 85.8173, zone: "north_bbsr", isHub: false },
  { name: "Nandankanan", lat: 20.3974, lng: 85.8178, zone: "north_bbsr", isHub: false },
  { name: "Jaydev Vihar", lat: 20.2961, lng: 85.817, zone: "central_bbsr", isHub: true },
  { name: "Kalinga Stadium", lat: 20.2911, lng: 85.8256, zone: "central_bbsr", isHub: false },
  { name: "Acharya Vihar", lat: 20.2969, lng: 85.8331, zone: "central_bbsr", isHub: true },
  { name: "Vani Vihar", lat: 20.2896, lng: 85.842, zone: "central_bbsr", isHub: true },
  { name: "Saheed Nagar", lat: 20.2898, lng: 85.8453, zone: "central_bbsr", isHub: false },
  { name: "Rasulgarh", lat: 20.2862, lng: 85.862, zone: "central_bbsr", isHub: true },
  { name: "Nayapalli", lat: 20.2932, lng: 85.8075, zone: "central_bbsr", isHub: false },
  { name: "Baramunda ISBT", lat: 20.2775, lng: 85.7989, zone: "transit_hub", isHub: true },
  { name: "Khandagiri", lat: 20.2569, lng: 85.7792, zone: "south_bbsr", isHub: true },
  { name: "AIIMS Bhubaneswar", lat: 20.2319, lng: 85.7753, zone: "south_bbsr", isHub: true },
  { name: "Esplanade One Mall", lat: 20.2647, lng: 85.841, zone: "central_bbsr", isHub: false },
  { name: "Master Canteen Railway Station", lat: 20.2678, lng: 85.84, zone: "transit_hub", isHub: true },
  { name: "Kalpana Square", lat: 20.2557, lng: 85.8422, zone: "south_bbsr", isHub: false },
  { name: "Lingaraj Temple (Old Town)", lat: 20.2382, lng: 85.8337, zone: "south_bbsr", isHub: false },
  { name: "Bhubaneswar Airport", lat: 20.2444, lng: 85.8178, zone: "transit_hub", isHub: true },
  { name: "Cuttack Netaji Bus Terminal", lat: 20.4675, lng: 85.8793, zone: "cuttack", isHub: true }
];

export const KIIT_LOCATIONS = KIIT_PLACES.map((p) => p.name);

const ALIAS_TO_CANONICAL = {
  "campus 15": "KIIT Campus 15",
  "c-15": "KIIT Campus 15",
  "campus 6": "KIIT Campus 6",
  "campus 25": "KIIT Campus 25",
  "silicon": "Silicon University",
  "kp-7": "KP-7 Hostel",
  "kp7": "KP-7 Hostel",
  "kp-12": "KP-12 Hostel",
  "qc-4": "QC-4 Hostel",
  "patia": "Patia Square",
  "infocity": "Infocity Square",
  "cspur": "Chandrasekharpur",
  "kalinga hospital": "Kalinga Hospital Square",
  "baramunda": "Baramunda ISBT",
  "aiims": "AIIMS Bhubaneswar",
  "kalpana": "Kalpana Square",
  "old town": "Lingaraj Temple (Old Town)",
  "lingaraj temple": "Lingaraj Temple (Old Town)",
  "esplanade": "Esplanade One Mall",
  "esplanade one": "Esplanade One Mall",
  "master canteen": "Master Canteen Railway Station",
  "railway station": "Master Canteen Railway Station",
  "bhubaneswar railway station": "Master Canteen Railway Station",
  "bbsr airport": "Bhubaneswar Airport",
  "airport": "Bhubaneswar Airport",
  "biju patnaik airport": "Bhubaneswar Airport",
  "cuttack": "Cuttack Netaji Bus Terminal",
  "cuttack bus terminal": "Cuttack Netaji Bus Terminal"
};

// Arterial Bhubaneswar road intersections & graph for accurate street-level routing offline/when OSRM is blocked
const BBSR_ROAD_NODES = {
  c25: [20.3635, 85.8172],
  c15: [20.3545, 85.8187],
  c6: [20.353, 85.82],
  kp7: [20.357, 85.8208],
  kp12: [20.359, 85.823],
  qc4: [20.351, 85.816],
  silicon: [20.3506, 85.8063],
  kiit_sq: [20.3536, 85.8264],
  patia_sq: [20.3568, 85.8249],
  nandan: [20.3974, 85.8178],
  infocity_jct: [20.344, 85.8165],
  infocity_sq: [20.3377, 85.814],
  sailashree: [20.3338, 85.8087],
  cspur: [20.3267, 85.8185],
  kalinga_hosp: [20.3208, 85.8173],
  jaydev: [20.2961, 85.817],
  stadium: [20.2911, 85.8256],
  acharya: [20.2969, 85.8331],
  vani: [20.2896, 85.842],
  saheed: [20.2898, 85.8453],
  rasulgarh: [20.2862, 85.862],
  nayapalli: [20.2932, 85.8075],
  baramunda: [20.2775, 85.7989],
  khandagiri: [20.2569, 85.7792],
  aiims: [20.2319, 85.7753],
  master_canteen: [20.2678, 85.84],
  esplanade: [20.2647, 85.841],
  ag_sq: [20.2662, 85.8265],
  airport_rd: [20.2535, 85.8212],
  airport: [20.2444, 85.8178],
  kalpana: [20.2557, 85.8422],
  old_town: [20.2382, 85.8337],
  cuttack_rd: [20.415, 85.868],
  cuttack: [20.4675, 85.8793]
};

const BBSR_EDGES = [
  ["nandan", "c25"], ["c25", "c15"], ["c15", "kp7"], ["kp7", "kp12"], ["kp12", "patia_sq"],
  ["c15", "c6"], ["c6", "kiit_sq"], ["c15", "qc4"], ["qc4", "silicon"], ["silicon", "infocity_sq"],
  ["c15", "infocity_jct"], ["infocity_jct", "infocity_sq"], ["infocity_sq", "sailashree"],
  ["kiit_sq", "patia_sq"], ["patia_sq", "cspur"], ["infocity_sq", "cspur"], ["sailashree", "cspur"],
  ["cspur", "kalinga_hosp"], ["kalinga_hosp", "jaydev"], ["jaydev", "nayapalli"],
  ["jaydev", "stadium"], ["jaydev", "acharya"], ["jaydev", "ag_sq"],
  ["stadium", "acharya"], ["acharya", "vani"], ["vani", "saheed"], ["saheed", "rasulgarh"],
  ["vani", "master_canteen"], ["master_canteen", "esplanade"], ["esplanade", "kalpana"],
  ["kalpana", "old_town"], ["master_canteen", "ag_sq"], ["ag_sq", "airport_rd"],
  ["airport_rd", "airport"], ["kalpana", "airport_rd"], ["nayapalli", "baramunda"],
  ["baramunda", "khandagiri"], ["khandagiri", "aiims"], ["khandagiri", "airport_rd"],
  ["rasulgarh", "cuttack_rd"], ["patia_sq", "cuttack_rd"], ["cuttack_rd", "cuttack"]
];

const PLACE_TO_NODE = {
  "KIIT Campus 25": "c25",
  "KIIT Campus 15": "c15",
  "KIIT Campus 6": "c6",
  "KP-7 Hostel": "kp7",
  "KP-12 Hostel": "kp12",
  "QC-4 Hostel": "qc4",
  "Silicon University": "silicon",
  "KIIT Square": "kiit_sq",
  "Patia Square": "patia_sq",
  "Nandankanan": "nandan",
  "Infocity Square": "infocity_sq",
  "Sailashree Vihar": "sailashree",
  "Chandrasekharpur": "cspur",
  "Kalinga Hospital Square": "kalinga_hosp",
  "Jaydev Vihar": "jaydev",
  "Kalinga Stadium": "stadium",
  "Acharya Vihar": "acharya",
  "Vani Vihar": "vani",
  "Saheed Nagar": "saheed",
  "Rasulgarh": "rasulgarh",
  "Nayapalli": "nayapalli",
  "Baramunda ISBT": "baramunda",
  "Khandagiri": "khandagiri",
  "AIIMS Bhubaneswar": "aiims",
  "Master Canteen Railway Station": "master_canteen",
  "Esplanade One Mall": "esplanade",
  "Kalpana Square": "kalpana",
  "Lingaraj Temple (Old Town)": "old_town",
  "Bhubaneswar Airport": "airport",
  "Cuttack Netaji Bus Terminal": "cuttack"
};

function distDeg(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function shortestNodePath(startId, endId) {
  if (!startId || !endId || startId === endId) return startId ? [BBSR_ROAD_NODES[startId]] : [];
  const adj = new Map();
  for (const [u, v] of BBSR_EDGES) {
    if (!adj.has(u)) adj.set(u, []);
    if (!adj.has(v)) adj.set(v, []);
    const w = distDeg(BBSR_ROAD_NODES[u], BBSR_ROAD_NODES[v]);
    adj.get(u).push({ id: v, w });
    adj.get(v).push({ id: u, w });
  }
  const dist = new Map([[startId, 0]]);
  const prev = new Map();
  const unvisited = new Set(Object.keys(BBSR_ROAD_NODES));

  while (unvisited.size > 0) {
    let curr = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        curr = id;
      }
    }
    if (!curr || curr === endId || best === Infinity) break;
    unvisited.delete(curr);
    for (const edge of adj.get(curr) || []) {
      const alt = best + edge.w;
      if (alt < (dist.get(edge.id) ?? Infinity)) {
        dist.set(edge.id, alt);
        prev.set(edge.id, curr);
      }
    }
  }

  const ids = [];
  let step = endId;
  while (step) {
    ids.unshift(step);
    if (step === startId) break;
    step = prev.get(step);
  }
  if (ids[0] !== startId) return [BBSR_ROAD_NODES[startId], BBSR_ROAD_NODES[endId]];
  return ids.map((id) => BBSR_ROAD_NODES[id]);
}

function findNearestRoadNode(lat, lng) {
  let bestId = "jaydev";
  let bestD = Infinity;
  for (const [id, coord] of Object.entries(BBSR_ROAD_NODES)) {
    const d = distDeg([lat, lng], coord);
    if (d < bestD) {
      bestD = d;
      bestId = id;
    }
  }
  return bestId;
}

/**
 * Build a realistic Bhubaneswar road-corridor polyline connecting ordered stops.
 */
export function buildBhubaneswarRoadPath(points) {
  if (!points || points.length < 2) return (points || []).map((p) => [p.lat, p.lng]);
  const full = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const nodeA = PLACE_TO_NODE[a.canonicalName] || findNearestRoadNode(a.lat, a.lng);
    const nodeB = PLACE_TO_NODE[b.canonicalName] || findNearestRoadNode(b.lat, b.lng);
    const seg = shortestNodePath(nodeA, nodeB);
    seg.forEach((coord, idx) => {
      if (i > 0 && idx === 0) return;
      full.push(coord);
    });
  }
  return full;
}

export function findPlaceCoords(name) {
  if (!name) return null;
  const cleaned = String(name).trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) return null;
  const canonical = ALIAS_TO_CANONICAL[cleaned];
  if (canonical) {
    return KIIT_PLACES.find((p) => p.name === canonical) || null;
  }
  const exact = KIIT_PLACES.find((p) => p.name.toLowerCase() === cleaned);
  if (exact) return exact;
  return (
    KIIT_PLACES.find(
      (p) => p.name.toLowerCase().includes(cleaned) || cleaned.includes(p.name.toLowerCase())
    ) || null
  );
}

export function getRideRoutePoints(ride) {
  if (!ride) return [];
  if (Array.isArray(ride.routeCoordinates) && ride.routeCoordinates.length > 0) {
    return ride.routeCoordinates;
  }
  const stops = [ride.pickup || ride.origin, ...(ride.waypoints || []), ride.destination].filter(Boolean);
  return stops
    .map((s) => {
      const found = findPlaceCoords(s);
      return found ? { name: s, canonicalName: found.name, lat: found.lat, lng: found.lng } : null;
    })
    .filter(Boolean);
}

export const getRideRouteCoordinates = getRideRoutePoints;

export function estimateDistanceKm(pickup, destination) {
  const a = findPlaceCoords(pickup);
  const b = findPlaceCoords(destination);
  if (!a || !b) return 12;
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.max(1, Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 1.3));
}

export const VEHICLE_LABELS = {
  CAR: "Car",
  BIKE: "Two-Wheeler",
  CAB_SPLIT: "Cab Split"
};

export function formatDateTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatTimeOnly(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
}
