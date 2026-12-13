/**
 * Documented Environmental, Route Timing & Cost-Sharing Estimators for KIIT ShareRide.
 * - Carbon footprint base rate: 0.16 kg CO2/km
 * - Route distances & off-peak/peak travel times grounded in backend/database/bhubaneswar-routes.json
 * - EV fare model formulas grounded in KIIT_ShareRide_FareModel
 */

const { calculateHaversineRoadKm } = require("./locations");
const {
  FARE_ASSUMPTIONS,
  ROUTE_FARES,
  findRouteFareEstimate,
  computeWorkbookFare
} = require("./fareModel");
const BHUBANESWAR_ROUTE_DATA = require("../database/bhubaneswar-routes.json");

const EMISSION_FACTOR_KG_PER_KM = 0.16;
const KM_PER_LITER_FUEL = 14;

const ROUTE_ALIASES = {
  "kiit": "kiit university",
  "kiit campus": "kiit university",
  "kiit university": "kiit university",
  "kiit campus 15 (school of cs)": "kiit campus 15",
  "campus 15": "kiit campus 15",
  "c-15": "kiit campus 15",
  "campus 6": "kiit campus 6",
  "campus 25": "kiit campus 25",
  "kp7": "kp-7 hostel",
  "kp-7": "kp-7 hostel",
  "kp-12": "kp-12 hostel",
  "qc4": "qc-4 hostel",
  "qc-4": "qc-4 hostel",
  "patia": "patia square",
  "infocity": "infocity square",
  "nandankanan": "nandankanan zoological park",
  "nandankanan zoo": "nandankanan zoological park",
  "airport": "biju patnaik international airport",
  "bbsr airport": "biju patnaik international airport",
  "bhubaneswar airport": "biju patnaik international airport",
  "railway station": "bhubaneswar railway station",
  "master canteen railway station": "bhubaneswar railway station",
  "master canteen": "bhubaneswar railway station",
  "baramunda isbt": "baramunda bus terminal",
  "baramunda bus stand": "baramunda bus terminal",
  "khandagiri": "udayagiri and khandagiri caves",
  "khandagiri caves": "udayagiri and khandagiri caves",
  "lingaraj temple (old town)": "lingaraj temple",
  "dn regalia": "dn regalia mall",
  "cuttack netaji bus terminal": "cuttack"
};

const KIIT_ORIGIN_ALIASES = new Set([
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

function normalizeRouteName(value) {
  const cleaned = String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
  return ROUTE_ALIASES[cleaned] || cleaned;
}

const ROUTE_BY_NAME = new Map(
  (BHUBANESWAR_ROUTE_DATA.destinations || []).map((item) => [normalizeRouteName(item.name), item])
);

function getBhubaneswarRouteEstimate(pickup, destination) {
  const p = normalizeRouteName(pickup);
  const d = normalizeRouteName(destination);
  if (KIIT_ORIGIN_ALIASES.has(p)) {
    const item = ROUTE_BY_NAME.get(d);
    if (item) {
      return {
        distanceKm: item.distanceKm,
        offPeakMinutes: item.offPeakMinutes,
        peakMinutes: item.peakMinutes,
        estimateStatus: item.estimateStatus,
        destinationName: item.name
      };
    }
  }
  if (KIIT_ORIGIN_ALIASES.has(d)) {
    const item = ROUTE_BY_NAME.get(p);
    if (item) {
      return {
        distanceKm: item.distanceKm,
        offPeakMinutes: item.offPeakMinutes,
        peakMinutes: item.peakMinutes,
        estimateStatus: item.estimateStatus,
        destinationName: item.name
      };
    }
  }
  return null;
}

function estimateRouteDistanceKm(pickup, destination) {
  const estimate = getBhubaneswarRouteEstimate(pickup, destination);
  if (estimate) return estimate.distanceKm;

  const isFromKiit = KIIT_ORIGIN_ALIASES.has(normalizeRouteName(pickup));
  if (isFromKiit) {
    const fareRow = findRouteFareEstimate(destination, ROUTE_FARES);
    if (fareRow) return fareRow.approxDistanceKm;
  }

  return calculateHaversineRoadKm(pickup, destination) || 12;
}

function estimateRouteTravelTime(pickup, destination) {
  const estimate = getBhubaneswarRouteEstimate(pickup, destination);
  if (estimate) {
    return {
      offPeakMinutes: estimate.offPeakMinutes,
      peakMinutes: estimate.peakMinutes,
      estimateStatus: estimate.estimateStatus
    };
  }
  const distKm = estimateRouteDistanceKm(pickup, destination);
  const offMin = Math.max(5, Math.round((distKm / 28) * 60) + 2);
  const peakMin = Math.max(offMin + 4, Math.round((distKm / 19) * 60) + 4);
  return {
    offPeakMinutes: { min: offMin, max: offMin + 10 },
    peakMinutes: { min: peakMin, max: peakMin + 12 },
    estimateStatus: "road_speed_estimate"
  };
}

function estimateRouteDurationMin(pickup, destination) {
  const estimate = getBhubaneswarRouteEstimate(pickup, destination);
  if (estimate?.offPeakMinutes) {
    return Math.round((estimate.offPeakMinutes.min + estimate.offPeakMinutes.max) / 2);
  }
  const fareRow = findRouteFareEstimate(destination, ROUTE_FARES);
  if (fareRow) return fareRow.estimatedTimeMin;
  const distKm = estimateRouteDistanceKm(pickup, destination);
  return Math.max(8, Math.round((distKm / 26) * 60) + 3);
}

function calculateCarbonAndFuelSavings({
  distanceKm = 12,
  sharedPassengers = 1,
  vehicleType = "CAR",
  peopleTravelling = null
}) {
  const dist = Math.max(1, Number(distanceKm) || 12);
  const type = String(vehicleType || "CAR").trim().toUpperCase();

  let perKmSaved = 0;
  let people = 1;

  if (type === "EV") {
    perKmSaved = EMISSION_FACTOR_KG_PER_KM;
    people = Math.max(1, Number(peopleTravelling) || Math.max(1, Number(sharedPassengers) || 1));
  } else if (type === "AUTO") {
    perKmSaved = EMISSION_FACTOR_KG_PER_KM - EMISSION_FACTOR_KG_PER_KM / 3;
    people = 3;
  } else {
    people = Math.max(1, Number(peopleTravelling) || Math.max(2, Number(sharedPassengers) || 2));
    perKmSaved = EMISSION_FACTOR_KG_PER_KM - EMISSION_FACTOR_KG_PER_KM / people;
  }

  const estimatedCo2SavedKg = Number(Math.max(0, dist * perKmSaved).toFixed(2));
  const riders = Math.max(0, Number(sharedPassengers) || 0);
  const avoidedSoloKm = dist * riders;
  const estimatedFuelSavedLiters = Number((avoidedSoloKm / KM_PER_LITER_FUEL).toFixed(2));
  return {
    distanceKm: dist,
    vehicleType: type,
    peopleTravelling: people,
    emissionFactorKgPerKm: EMISSION_FACTOR_KG_PER_KM,
    perKmSavedKg: Number(perKmSaved.toFixed(4)),
    estimatedCo2SavedKg,
    estimatedFuelSavedLiters,
    isEstimate: true
  };
}

/**
 * Per-person share = ROUNDUP(totalFare / passengers, 0) matching Fare Model workbook.
 */
function calculatePerPersonContribution(totalEstimatedCost, confirmedPassengerCount) {
  const total = Math.max(0, Number(totalEstimatedCost) || 0);
  const count = Math.max(1, Number(confirmedPassengerCount) || 1);
  return Math.ceil(total / count);
}

/**
 * Shared ride savings calculator:
 * perPersonShare = ROUNDUP(totalFare / peopleSharing, 0)
 * amountPaid = perPersonShare * seatsBooked
 * moneySavedInr = max(0, totalFare - amountPaid)
 */
function calculateSharedRideSavings({
  totalFare = 0,
  peopleSharing = 1,
  seatsBooked = 1,
  pricePerSeat = 0
}) {
  const people = Math.max(1, Number(peopleSharing) || 1);
  const seats = Math.max(1, Number(seatsBooked) || 1);
  const resolvedTotalFare =
    Number(totalFare) > 0
      ? Math.round(Number(totalFare))
      : Math.round(Math.max(0, Number(pricePerSeat) || 0) * people);
  const perPersonShare = Math.ceil(resolvedTotalFare / people);
  const amountPaid = perPersonShare * seats;
  const moneySavedInr = Math.max(0, resolvedTotalFare - amountPaid);

  return {
    totalFare: resolvedTotalFare,
    peopleSharing: people,
    perPersonShare,
    amountPaid,
    moneySavedInr
  };
}

module.exports = {
  EMISSION_FACTOR_KG_PER_KM,
  KM_PER_LITER_FUEL,
  FARE_ASSUMPTIONS,
  estimateRouteDistanceKm,
  estimateRouteDurationMin,
  getBhubaneswarRouteEstimate,
  estimateRouteTravelTime,
  calculateCarbonAndFuelSavings,
  calculatePerPersonContribution,
  calculateSharedRideSavings,
  computeWorkbookFare
};
