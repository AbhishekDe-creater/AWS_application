import { BHUBANESWAR_ROUTE_ESTIMATES, ROUTE_DATA_NOTICE } from "./bhubaneswarRoutes";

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
  { name: "Shikhar Chandi Temple", lat: 20.3712, lng: 85.8143, zone: "kiit_campus", isHub: false },
  { name: "Infocity Square", lat: 20.3377, lng: 85.814, zone: "kiit_campus", isHub: true },
  { name: "Rail Vihar", lat: 20.3282, lng: 85.8205, zone: "north_bbsr", isHub: false },
  { name: "Sailashree Vihar", lat: 20.3338, lng: 85.8087, zone: "north_bbsr", isHub: false },
  { name: "Chandrasekharpur", lat: 20.3267, lng: 85.8185, zone: "north_bbsr", isHub: true },
  { name: "Kalinga Hospital Square", lat: 20.3208, lng: 85.8173, zone: "north_bbsr", isHub: false },
  { name: "Nandankanan", lat: 20.3974, lng: 85.8178, zone: "north_bbsr", isHub: false },
  { name: "Ekamra Kanan", lat: 20.3046, lng: 85.8049, zone: "central_bbsr", isHub: false },
  { name: "Jaydev Vihar", lat: 20.2961, lng: 85.817, zone: "central_bbsr", isHub: true },
  { name: "Kalinga Stadium", lat: 20.2911, lng: 85.8256, zone: "central_bbsr", isHub: false },
  { name: "Regional Science Centre", lat: 20.2981, lng: 85.8336, zone: "central_bbsr", isHub: false },
  { name: "Pathani Samanta Planetarium", lat: 20.2952, lng: 85.8312, zone: "central_bbsr", isHub: false },
  { name: "Acharya Vihar", lat: 20.2969, lng: 85.8331, zone: "central_bbsr", isHub: true },
  { name: "Vani Vihar", lat: 20.2896, lng: 85.842, zone: "central_bbsr", isHub: true },
  { name: "Saheed Nagar", lat: 20.2898, lng: 85.8453, zone: "central_bbsr", isHub: false },
  { name: "BMC Bhawani Mall", lat: 20.2867, lng: 85.8449, zone: "central_bbsr", isHub: false },
  { name: "Rasulgarh", lat: 20.2862, lng: 85.862, zone: "central_bbsr", isHub: true },
  { name: "Nayapalli", lat: 20.2932, lng: 85.8075, zone: "central_bbsr", isHub: false },
  { name: "Baramunda ISBT", lat: 20.2775, lng: 85.7989, zone: "transit_hub", isHub: true },
  { name: "Khandagiri", lat: 20.2569, lng: 85.7792, zone: "south_bbsr", isHub: true },
  { name: "AIIMS Bhubaneswar", lat: 20.2319, lng: 85.7753, zone: "south_bbsr", isHub: true },
  { name: "Esplanade One Mall", lat: 20.2647, lng: 85.841, zone: "central_bbsr", isHub: false },
  { name: "Master Canteen Railway Station", lat: 20.2678, lng: 85.84, zone: "transit_hub", isHub: true },
  { name: "Biju Patnaik Park", lat: 20.2591, lng: 85.8266, zone: "central_bbsr", isHub: false },
  { name: "Odisha State Museum", lat: 20.2565, lng: 85.8413, zone: "south_bbsr", isHub: false },
  { name: "Kala Bhoomi", lat: 20.2463, lng: 85.814, zone: "south_bbsr", isHub: false },
  { name: "Kalpana Square", lat: 20.2557, lng: 85.8422, zone: "south_bbsr", isHub: false },
  { name: "Lingaraj Temple (Old Town)", lat: 20.2382, lng: 85.8337, zone: "south_bbsr", isHub: false },
  { name: "Bhubaneswar Airport", lat: 20.2444, lng: 85.8178, zone: "transit_hub", isHub: true },
  { name: "Ram Mandir", lat: 20.2738, lng: 85.8404, zone: "central_bbsr", isHub: false },
  { name: "DN Regalia Mall", lat: 20.2448, lng: 85.7782, zone: "south_bbsr", isHub: false },
  { name: "Dhauli Shanti Stupa", lat: 20.1924, lng: 85.8396, zone: "south_bbsr", isHub: false },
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
  "baramunda bus stand": "Baramunda ISBT",
  "baramunda bus terminal": "Baramunda ISBT",
  "nandankanan": "Nandankanan",
  "nandankanan zoo": "Nandankanan",
  "nandankanan zoological park": "Nandankanan",
  "shikhar chandi temple": "Shikhar Chandi Temple",
  "rail vihar": "Rail Vihar",
  "ekamra kanan": "Ekamra Kanan",
  "regional science centre": "Regional Science Centre",
  "pathani samanta planetarium": "Pathani Samanta Planetarium",
  "bmc bhawani mall": "BMC Bhawani Mall",
  "biju patnaik park": "Biju Patnaik Park",
  "odisha state museum": "Odisha State Museum",
  "kala bhoomi": "Kala Bhoomi",
  "dhauli shanti stupa": "Dhauli Shanti Stupa",
  "aiims": "AIIMS Bhubaneswar",
  "kalpana": "Kalpana Square",
  "old town": "Lingaraj Temple (Old Town)",
  "lingaraj temple": "Lingaraj Temple (Old Town)",
  "khandagiri caves": "Khandagiri",
  "udayagiri and khandagiri caves": "Khandagiri",
  "esplanade": "Esplanade One Mall",
  "esplanade one": "Esplanade One Mall",
  "dn regalia": "DN Regalia Mall",
  "dn regalia mall": "DN Regalia Mall",
  "ram mandir": "Ram Mandir",
  "master canteen": "Master Canteen Railway Station",
  "railway station": "Master Canteen Railway Station",
  "bhubaneswar railway station": "Master Canteen Railway Station",
  "bbsr airport": "Bhubaneswar Airport",
  "airport": "Bhubaneswar Airport",
  "biju patnaik airport": "Bhubaneswar Airport",
  "biju patnaik international airport": "Bhubaneswar Airport",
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
  ram_mandir: [20.2738, 85.8404],
  esplanade: [20.2647, 85.841],
  ag_sq: [20.2662, 85.8265],
  airport_rd: [20.2535, 85.8212],
  airport: [20.2444, 85.8178],
  dn_regalia: [20.2448, 85.7782],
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
  ["vani", "ram_mandir"], ["ram_mandir", "master_canteen"], ["master_canteen", "esplanade"], ["esplanade", "kalpana"],
  ["kalpana", "old_town"], ["master_canteen", "ag_sq"], ["ag_sq", "airport_rd"],
  ["airport_rd", "airport"], ["kalpana", "airport_rd"], ["nayapalli", "baramunda"],
  ["baramunda", "khandagiri"], ["khandagiri", "aiims"], ["aiims", "dn_regalia"], ["khandagiri", "dn_regalia"], ["khandagiri", "airport_rd"],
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
  "Ram Mandir": "ram_mandir",
  "Esplanade One Mall": "esplanade",
  "Kalpana Square": "kalpana",
  "Lingaraj Temple (Old Town)": "old_town",
  "Bhubaneswar Airport": "airport",
  "DN Regalia Mall": "dn_regalia",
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

const CATALOGUE_ALIAS_TO_NAME = {
  "master canteen railway station": "bhubaneswar railway station",
  "bhubaneswar railway station": "bhubaneswar railway station",
  "master canteen": "master canteen",
  "bhubaneswar airport": "biju patnaik international airport",
  "biju patnaik airport": "biju patnaik international airport",
  "nandankanan": "nandankanan zoological park",
  "nandankanan zoo": "nandankanan zoological park",
  "khandagiri": "udayagiri and khandagiri caves",
  "khandagiri caves": "udayagiri and khandagiri caves",
  "baramunda isbt": "baramunda bus terminal",
  "baramunda bus stand": "baramunda bus terminal",
  "lingaraj temple (old town)": "lingaraj temple",
  "cuttack netaji bus terminal": "cuttack"
};

const KIIT_ORIGINS_SET = new Set([
  "kiit university",
  "kiit campus 15",
  "kiit campus 6",
  "kiit campus 25",
  "kp-7 hostel",
  "kp-12 hostel",
  "qc-4 hostel",
  "kiit square",
  "patia square"
]);

const ROUTE_BY_NAME_FRONTEND = new Map(
  BHUBANESWAR_ROUTE_ESTIMATES.map((item) => [item.name.toLowerCase(), item])
);

function resolveCatalogueEntry(placeName) {
  const cleaned = String(placeName || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) return null;
  const canonicalPlace = ALIAS_TO_CANONICAL[cleaned]?.toLowerCase() || cleaned;
  const mapped = CATALOGUE_ALIAS_TO_NAME[canonicalPlace] || CATALOGUE_ALIAS_TO_NAME[cleaned] || canonicalPlace;
  return ROUTE_BY_NAME_FRONTEND.get(mapped) || ROUTE_BY_NAME_FRONTEND.get(cleaned) || null;
}

function isPeakHourIso(departureIso = null) {
  const dt = departureIso ? new Date(departureIso) : new Date();
  if (Number.isNaN(dt.getTime())) return false;
  const mins = dt.getHours() * 60 + dt.getMinutes();
  return (mins >= 480 && mins <= 660) || (mins >= 1020 && mins <= 1230);
}

function measureLatLngPolylineKm(coords) {
  if (!Array.isArray(coords) || coords.length < 2) return 0;
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    const dLat = toRad(b[0] - a[0]);
    const dLng = toRad(b[1] - a[1]);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
    total += 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }
  return total;
}

export function getBhubaneswarRouteTiming(pickup, destination, departureIso = null) {
  const pLower = String(pickup || "").trim().toLowerCase().replace(/\s+/g, " ");
  const dLower = String(destination || "").trim().toLowerCase().replace(/\s+/g, " ");
  const pCanonical = ALIAS_TO_CANONICAL[pLower]?.toLowerCase() || pLower;
  const dCanonical = ALIAS_TO_CANONICAL[dLower]?.toLowerCase() || dLower;

  const isPOriginKiit = KIIT_ORIGINS_SET.has(pCanonical) || KIIT_ORIGINS_SET.has(pLower);
  const isDOriginKiit = KIIT_ORIGINS_SET.has(dCanonical) || KIIT_ORIGINS_SET.has(dLower);
  const peak = isPeakHourIso(departureIso);

  if (isPOriginKiit || isDOriginKiit) {
    const targetName = isPOriginKiit ? destination : pickup;
    const entry = resolveCatalogueEntry(targetName);
    if (entry) {
      const range = peak ? entry.peakMinutes : entry.offPeakMinutes;
      const estimatedMinutes = Math.round((range.min + range.max) / 2);
      return {
        distanceKm: entry.distanceKm,
        estimatedMinutes,
        offPeakMinutes: entry.offPeakMinutes,
        peakMinutes: entry.peakMinutes,
        isPeakWindow: peak,
        estimateStatus: entry.estimateStatus,
        notice: ROUTE_DATA_NOTICE
      };
    }
  }

  const a = findPlaceCoords(pickup);
  const b = findPlaceCoords(destination);
  if (a && b) {
    const path = buildBhubaneswarRoadPath([
      { canonicalName: a.name, lat: a.lat, lng: a.lng },
      { canonicalName: b.name, lat: b.lat, lng: b.lng }
    ]);
    const rawPolyKm = measureLatLngPolylineKm(path);
    const roadKm = Math.max(1, Math.round(rawPolyKm * 1.06));
    const offMin = Math.max(5, Math.round((roadKm / 28) * 60) + 2);
    const peakMin = Math.max(offMin + 4, Math.round((roadKm / 19) * 60) + 5);
    const offPeakMinutes = { min: offMin, max: offMin + 10 };
    const peakMinutes = { min: peakMin, max: peakMin + 12 };
    const activeRange = peak ? peakMinutes : offPeakMinutes;
    return {
      distanceKm: roadKm,
      estimatedMinutes: Math.round((activeRange.min + activeRange.max) / 2),
      offPeakMinutes,
      peakMinutes,
      isPeakWindow: peak,
      estimateStatus: "road_graph_estimate",
      notice: ROUTE_DATA_NOTICE
    };
  }

  return {
    distanceKm: 12,
    estimatedMinutes: 30,
    offPeakMinutes: { min: 25, max: 35 },
    peakMinutes: { min: 35, max: 45 },
    isPeakWindow: peak,
    estimateStatus: "legacy_fallback",
    notice: ROUTE_DATA_NOTICE
  };
}

export function estimateDistanceKm(pickup, destination) {
  return getBhubaneswarRouteTiming(pickup, destination).distanceKm;
}

export function estimateRouteSummary(pickup, destination, seats = 4, departureIso = null) {
  const timing = getBhubaneswarRouteTiming(pickup, destination, departureIso);
  const distanceKm = timing.distanceKm;
  const durationMin = timing.estimatedMinutes;
  const rawFare = 50 + distanceKm * 14 + durationMin * 1.5 + 10;
  const fullCarFareInr = Math.max(100, Math.ceil(rawFare));
  const count = Math.max(1, Number(seats) || 1);
  return {
    distanceKm,
    durationMin,
    offPeakMinutes: timing.offPeakMinutes,
    peakMinutes: timing.peakMinutes,
    fullCarFareInr,
    perStudentFareInr: Math.ceil(fullCarFareInr / count),
    evEnergyKwh: Number((distanceKm / 6).toFixed(2))
  };
}

export const VEHICLE_LABELS = {
  CAR: "Normal Car",
  EV: "EV Vehicle ⚡",
  AUTO: "Auto-Rickshaw",
  CAB_SPLIT: "Normal Car"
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
