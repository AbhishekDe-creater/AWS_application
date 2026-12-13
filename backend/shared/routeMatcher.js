const { estimateRouteDistanceKm, calculateCarbonAndFuelSavings } = require("./calculators");

/**
 * Smart Ride Matching Algorithm (Exact 40 / 30 / 30 scoring out of 100):
 * - Destination / sub-stop match: 40% (0 - 40 pts)
 * - Pickup location proximity:    30% (0 - 30 pts)
 * - Departure time compatibility: 30% (0 - 30 pts)
 *
 * When a student provides both start (pickup) and destination:
 * - The student's destination MUST match either the driver's final destination
 *   OR an intermediate sub-stop (waypoint) along the route AFTER the pickup stop.
 */

const LOCATION_ALIASES = {
  "kiit campus 15": "kiit campus 15",
  "campus 15": "kiit campus 15",
  "c-15": "kiit campus 15",
  "kiit campus 6": "kiit campus 6",
  "campus 6": "kiit campus 6",
  "kp-7": "kp-7 hostel",
  "kp-7 hostel": "kp-7 hostel",
  "kp7": "kp-7 hostel",
  "kp-12": "kp-12 hostel",
  "qc-4": "qc-4 hostel",
  "kiit square": "kiit square",
  "patia": "patia square",
  "patia square": "patia square",
  "infocity": "infocity square",
  "infocity square": "infocity square",
  "nandankanan": "nandankanan",
  "jaydev vihar": "jaydev vihar",
  "jaydev bihar": "jaydev vihar",
  "vani vihar": "vani vihar",
  "rasulgarh": "rasulgarh",
  "esplanade": "esplanade one mall",
  "esplanade one": "esplanade one mall",
  "esplanade one mall": "esplanade one mall",
  "master canteen": "bhubaneswar railway station",
  "railway station": "bhubaneswar railway station",
  "bhubaneswar railway station": "bhubaneswar railway station",
  "master canteen railway station": "bhubaneswar railway station",
  "bbsr airport": "bhubaneswar airport",
  "airport": "bhubaneswar airport",
  "biju patnaik airport": "bhubaneswar airport",
  "bhubaneswar airport": "bhubaneswar airport",
  "cuttack": "cuttack",
  "cuttack bus terminal": "cuttack",
  "cuttack netaji bus terminal": "cuttack"
};

// Campus / neighborhood proximity clusters for PICKUP flexibility only (never used for destinations)
const PICKUP_ZONES = {
  kiit_campus: new Set([
    "kiit campus 15",
    "kiit campus 6",
    "kp-7 hostel",
    "kp-12 hostel",
    "qc-4 hostel",
    "kiit square",
    "patia square",
    "infocity square"
  ]),
  central_bbsr: new Set(["jaydev vihar", "vani vihar", "esplanade one mall", "rasulgarh"])
};

function normalizeLocation(value) {
  if (!value) return "";
  const cleaned = String(value).trim().toLowerCase().replace(/\s+/g, " ");
  return LOCATION_ALIASES[cleaned] || cleaned;
}

function inSamePickupZone(a, b) {
  for (const cluster of Object.values(PICKUP_ZONES)) {
    if (cluster.has(a) && cluster.has(b)) return true;
  }
  return false;
}

function matchStopSimilarity(queryNorm, stopNorm, { allowZoneCluster = false } = {}) {
  if (!queryNorm || !stopNorm) return 0;
  if (queryNorm === stopNorm) return 1.0;
  if (stopNorm.includes(queryNorm) || queryNorm.includes(stopNorm)) return 0.9;
  if (allowZoneCluster && inSamePickupZone(queryNorm, stopNorm)) return 0.75;
  return 0;
}

function findBestStopMatch(queryLoc, routeStops, { allowZoneCluster = false, minIndex = 0, maxIndex = routeStops.length - 1, preferEnd = false } = {}) {
  const q = normalizeLocation(queryLoc);
  if (!q) return { ratio: 0.75, matchedIndex: -1 };

  let bestRatio = 0;
  let bestIdx = -1;

  for (let idx = minIndex; idx <= maxIndex && idx < routeStops.length; idx++) {
    const stop = normalizeLocation(routeStops[idx]);
    let ratio = matchStopSimilarity(q, stop, { allowZoneCluster });

    // Slight tie-break if query matches the final destination directly
    if (preferEnd && idx === routeStops.length - 1 && ratio > 0) {
      ratio = Math.min(1.0, ratio + 0.05);
    }

    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestIdx = idx;
    }
  }

  return { ratio: bestRatio, matchedIndex: bestIdx };
}

function getMatchTier(score) {
  if (score >= 85) return { badge: "Excellent Match", tier: "EXCELLENT" };
  if (score >= 70) return { badge: "Good Match", tier: "GOOD" };
  if (score >= 50) return { badge: "Possible Match", tier: "POSSIBLE" };
  return { badge: "Low Match", tier: "LOW" };
}

function buildRouteStops(ride) {
  const pickup = ride.pickup || ride.origin;
  const waypoints = Array.isArray(ride.waypoints) ? ride.waypoints : [];
  return [pickup, ...waypoints, ride.destination].filter(Boolean);
}

/**
 * Scores a ride out of 100 using:
 * - Destination / sub-stop match: 40%
 * - Pickup proximity:             30%
 * - Time compatibility:           30%
 */
function scoreRideMatch(ride, query = {}) {
  const seatsRequired = Number(query.seats || 1);
  if (ride.status !== "OPEN" || ride.availableSeats < seatsRequired) {
    return { matched: false, matchScore: 0, reason: "Insufficient available seats" };
  }

  const stops = buildRouteStops(ride);
  const pickupQuery = (query.pickup || query.origin || "").trim();
  const destQuery = (query.destination || "").trim();

  const isUnspecifiedLiveDest =
    Boolean(ride.isLiveDriver) &&
    (!ride.destination || ride.destination.toLowerCase().includes("nearby / on request"));

  // If student specifies a destination, a live driver with NO destination set should NOT match arbitrary destinations
  if (destQuery && isUnspecifiedLiveDest && (!ride.waypoints || ride.waypoints.length === 0)) {
    return {
      matched: false,
      matchScore: 0,
      reason: "Driver has not specified a matching destination or sub-stop"
    };
  }

  // Pickup MUST strictly match the ride's start location or an intermediate stop before the final destination
  const pickupMaxIdx = stops.length > 1 && destQuery ? stops.length - 2 : stops.length - 1;
  const pickupEval = findBestStopMatch(pickupQuery, stops, {
    allowZoneCluster: false,
    minIndex: 0,
    maxIndex: pickupMaxIdx
  });

  if (pickupQuery && pickupEval.ratio === 0) {
    return {
      matched: false,
      matchScore: 0,
      reason: "Pickup location is not along this ride's route"
    };
  }

  // Destination MUST match either an intermediate sub-stop (after pickup) OR the final destination (exact/substring only)
  let destEval;
  if (!destQuery) {
    destEval = { ratio: isUnspecifiedLiveDest ? 0.85 : 0.75, matchedIndex: stops.length - 1 };
  } else {
    const destMinIdx = pickupQuery && pickupEval.matchedIndex >= 0 ? pickupEval.matchedIndex + 1 : 1;
    destEval = findBestStopMatch(destQuery, stops, {
      allowZoneCluster: false,
      minIndex: Math.min(destMinIdx, stops.length - 1),
      maxIndex: stops.length - 1,
      preferEnd: true
    });

    if (destEval.ratio === 0 || (pickupQuery && pickupEval.matchedIndex >= destEval.matchedIndex)) {
      return {
        matched: false,
        matchScore: 0,
        reason: "Ride destination and sub-stops do not cover your destination after pickup"
      };
    }
  }

  const destinationScore = Math.round(destEval.ratio * 40);
  const pickupScore = Math.round(pickupEval.ratio * 30);

  // Departure Time Compatibility: 30 pts (strict date & time-window enforcement when provided)
  let timeScore = 24;
  let timeDiffMinutes = null;
  let timeMismatch = false;

  const hasDateOnly = Boolean(
    query.departureDate && !query.preferredTime && !query.departureTime && !query.desiredDepartureIso
  );
  if (hasDateOnly) {
    const rideDateLocal = new Date(ride.departureTime).toLocaleDateString("en-CA");
    const rideDateUtc = String(ride.departureTime).slice(0, 10);
    if (rideDateLocal === query.departureDate || rideDateUtc === query.departureDate) {
      timeScore = 26;
    } else {
      timeScore = 0;
      timeMismatch = true;
    }
  } else {
    let desiredIso = query.desiredDepartureIso || query.departureTime || "";
    if (!desiredIso && query.departureDate) {
      desiredIso = `${query.departureDate}T${query.preferredTime}:00`;
    } else if (!desiredIso && query.preferredTime) {
      const rideDatePart = new Date(ride.departureTime).toLocaleDateString("en-CA");
      desiredIso = `${rideDatePart}T${query.preferredTime}:00`;
    }

    if (desiredIso) {
      const desiredMs = new Date(desiredIso).getTime();
      const actualMs = new Date(ride.departureTime).getTime();
      if (!Number.isNaN(desiredMs) && !Number.isNaN(actualMs)) {
        timeDiffMinutes = Math.round(Math.abs(actualMs - desiredMs) / 60000);
        const flexMinutes = Number(query.flexibleMinutes || query.timeWindowMinutes || 120);

        if (timeDiffMinutes > flexMinutes && query.strictWindow !== "false") {
          timeScore = 0;
          timeMismatch = true;
        } else if (timeDiffMinutes <= 15) {
          timeScore = 30;
        } else if (timeDiffMinutes <= 30) {
          timeScore = 26;
        } else if (timeDiffMinutes <= 60) {
          timeScore = 21;
        } else if (timeDiffMinutes <= 120) {
          timeScore = 15;
        } else {
          timeScore = 8;
        }
      }
    }
  }

  if (timeMismatch) {
    return {
      matched: false,
      matchScore: 0,
      reason: "Departure date or time is outside your selected schedule window"
    };
  }

  const matchScore = Math.min(100, destinationScore + pickupScore + timeScore);
  const { badge, tier } = getMatchTier(matchScore);

  const minThreshold = Number(query.minScore ?? 50);
  const matched = matchScore >= minThreshold;

  const distanceKm = estimateRouteDistanceKm(ride.pickup || ride.origin, ride.destination);
  const eco = calculateCarbonAndFuelSavings({
    distanceKm,
    sharedPassengers: seatsRequired,
    vehicleType: ride.vehicleType || "CAR",
    peopleTravelling: ride.totalSeats || Math.max(2, seatsRequired + 1)
  });

  return {
    matched,
    matchScore,
    matchBadge: badge,
    matchTier: tier,
    breakdown: {
      destinationScore,
      pickupScore,
      timeScore
    },
    timeDiffMinutes,
    estimatedCo2SavedKg: eco.estimatedCo2SavedKg,
    estimatedFuelSavedLiters: eco.estimatedFuelSavedLiters
  };
}

module.exports = {
  normalizeLocation,
  getMatchTier,
  buildRouteStops,
  scoreRideMatch
};
