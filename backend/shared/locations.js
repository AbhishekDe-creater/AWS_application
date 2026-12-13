/**
 * Canonical KIIT University & Bhubaneswar corridor locations with GPS coordinates.
 * Shared across route distance calculation, ride enrichment, and the /api/locations endpoint.
 */

const KIIT_PLACES = [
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

const PLACE_ALIAS_MAP = {
  "kiit campus 15": "KIIT Campus 15",
  "campus 15": "KIIT Campus 15",
  "c-15": "KIIT Campus 15",
  "kiit campus 6": "KIIT Campus 6",
  "campus 6": "KIIT Campus 6",
  "kiit campus 25": "KIIT Campus 25",
  "campus 25": "KIIT Campus 25",
  "silicon": "Silicon University",
  "silicon university": "Silicon University",
  "kp-7": "KP-7 Hostel",
  "kp-7 hostel": "KP-7 Hostel",
  "kp7": "KP-7 Hostel",
  "kp-12": "KP-12 Hostel",
  "kp-12 hostel": "KP-12 Hostel",
  "qc-4": "QC-4 Hostel",
  "qc-4 hostel": "QC-4 Hostel",
  "kiit square": "KIIT Square",
  "patia": "Patia Square",
  "patia square": "Patia Square",
  "infocity": "Infocity Square",
  "infocity square": "Infocity Square",
  "chandrasekharpur": "Chandrasekharpur",
  "cspur": "Chandrasekharpur",
  "sailashree vihar": "Sailashree Vihar",
  "kalinga hospital": "Kalinga Hospital Square",
  "kalinga hospital square": "Kalinga Hospital Square",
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
  "dhauli": "Dhauli Shanti Stupa",
  "dhauli shanti stupa": "Dhauli Shanti Stupa",
  "udayagiri and khandagiri caves": "Khandagiri",
  "baramunda bus terminal": "Baramunda ISBT",
  "jaydev vihar": "Jaydev Vihar",
  "jaydev bihar": "Jaydev Vihar",
  "kalinga stadium": "Kalinga Stadium",
  "acharya vihar": "Acharya Vihar",
  "vani vihar": "Vani Vihar",
  "saheed nagar": "Saheed Nagar",
  "rasulgarh": "Rasulgarh",
  "nayapalli": "Nayapalli",
  "baramunda": "Baramunda ISBT",
  "baramunda isbt": "Baramunda ISBT",
  "baramunda bus stand": "Baramunda ISBT",
  "khandagiri": "Khandagiri",
  "khandagiri caves": "Khandagiri",
  "aiims": "AIIMS Bhubaneswar",
  "aiims bhubaneswar": "AIIMS Bhubaneswar",
  "esplanade": "Esplanade One Mall",
  "esplanade one": "Esplanade One Mall",
  "esplanade one mall": "Esplanade One Mall",
  "dn regalia": "DN Regalia Mall",
  "dn regalia mall": "DN Regalia Mall",
  "ram mandir": "Ram Mandir",
  "master canteen": "Master Canteen Railway Station",
  "railway station": "Master Canteen Railway Station",
  "bhubaneswar railway station": "Master Canteen Railway Station",
  "master canteen railway station": "Master Canteen Railway Station",
  "kalpana": "Kalpana Square",
  "kalpana square": "Kalpana Square",
  "old town": "Lingaraj Temple (Old Town)",
  "lingaraj temple": "Lingaraj Temple (Old Town)",
  "bbsr airport": "Bhubaneswar Airport",
  "airport": "Bhubaneswar Airport",
  "biju patnaik airport": "Bhubaneswar Airport",
  "bhubaneswar airport": "Bhubaneswar Airport",
  "cuttack": "Cuttack Netaji Bus Terminal",
  "cuttack bus terminal": "Cuttack Netaji Bus Terminal",
  "cuttack netaji bus terminal": "Cuttack Netaji Bus Terminal"
};

const PLACE_BY_LOWER = new Map(KIIT_PLACES.map((p) => [p.name.toLowerCase(), p]));

/**
 * Resolve a location name or alias to its canonical KIIT_PLACES entry, if known.
 */
function findPlaceByName(name) {
  if (!name) return null;
  const cleaned = String(name).trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) return null;
  const canonical = PLACE_ALIAS_MAP[cleaned];
  if (canonical && PLACE_BY_LOWER.has(canonical.toLowerCase())) {
    return PLACE_BY_LOWER.get(canonical.toLowerCase());
  }
  if (PLACE_BY_LOWER.has(cleaned)) {
    return PLACE_BY_LOWER.get(cleaned);
  }
  for (const place of KIIT_PLACES) {
    const lower = place.name.toLowerCase();
    if (lower.includes(cleaned) || cleaned.includes(lower)) {
      return place;
    }
  }
  return null;
}

/**
 * Calculate approximate urban road distance in km between two named places using Haversine * 1.3.
 */
function calculateHaversineRoadKm(placeA, placeB) {
  const a = typeof placeA === "string" ? findPlaceByName(placeA) : placeA;
  const b = typeof placeB === "string" ? findPlaceByName(placeB) : placeB;
  if (!a || !b) return null;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const straightKm = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.max(1, Math.round(straightKm * 1.3));
}

function getRideRouteCoordinates(ride) {
  const stops = [ride.pickup || ride.origin, ...(ride.waypoints || []), ride.destination].filter(Boolean);
  return stops
    .map((stop) => {
      const found = findPlaceByName(stop);
      return found ? { name: stop, canonicalName: found.name, lat: found.lat, lng: found.lng } : null;
    })
    .filter(Boolean);
}

module.exports = {
  KIIT_PLACES,
  findPlaceByName,
  calculateHaversineRoadKm,
  getRideRouteCoordinates
};
