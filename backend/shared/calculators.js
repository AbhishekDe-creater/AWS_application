/**
 * Documented Environmental & Cost-Sharing Estimators for KIIT ShareRide.
 * All environmental values are clearly labeled informational estimates:
 * - Assumed average passenger car emission factor: 0.192 kg CO2 / km (DEFRA/EPA petrol passenger car average)
 * - Assumed average fuel economy: 14 km / liter
 * - Route distances estimated from KIIT Bhubaneswar corridor lookup table (fallback: 12 km)
 */

const { calculateHaversineRoadKm } = require("./locations");

const EMISSION_FACTOR_KG_PER_KM = 0.192;
const KM_PER_LITER_FUEL = 14;

const ROUTE_DISTANCES_KM = {
  "kiit campus 15|bhubaneswar airport": 18,
  "kiit campus 15|master canteen railway station": 14,
  "kiit campus 15|cuttack netaji bus terminal": 20,
  "kiit campus 15|esplanade one mall": 11,
  "kiit campus 6|bhubaneswar airport": 17,
  "kiit campus 6|master canteen railway station": 13,
  "kp-7 hostel|bhubaneswar airport": 18,
  "kp-7 hostel|master canteen railway station": 14,
  "kiit square|bhubaneswar airport": 17,
  "kiit square|master canteen railway station": 13,
  "kiit square|cuttack netaji bus terminal": 19,
  "patia square|bhubaneswar airport": 15,
  "patia square|master canteen railway station": 11
};

function estimateRouteDistanceKm(pickup, destination) {
  const p = String(pickup || "").trim().toLowerCase();
  const d = String(destination || "").trim().toLowerCase();
  return (
    ROUTE_DISTANCES_KM[`${p}|${d}`] ||
    ROUTE_DISTANCES_KM[`${d}|${p}`] ||
    calculateHaversineRoadKm(pickup, destination) ||
    12
  );
}

function calculateCarbonAndFuelSavings({ distanceKm = 12, sharedPassengers = 1 }) {
  const riders = Math.max(0, Number(sharedPassengers) || 0);
  const dist = Math.max(1, Number(distanceKm) || 12);
  // Each shared passenger replaces 1 solo vehicle trip of `dist` km
  const avoidedSoloKm = dist * riders;
  const estimatedCo2SavedKg = Number((avoidedSoloKm * EMISSION_FACTOR_KG_PER_KM).toFixed(2));
  const estimatedFuelSavedLiters = Number((avoidedSoloKm / KM_PER_LITER_FUEL).toFixed(2));
  return {
    distanceKm: dist,
    emissionFactorKgPerKm: EMISSION_FACTOR_KG_PER_KM,
    estimatedCo2SavedKg,
    estimatedFuelSavedLiters,
    isEstimate: true
  };
}

/**
 * Informational cost-sharing calculator (no payment collection).
 * Estimated per-person contribution = Total estimated trip cost / Number of confirmed passengers
 * (or total riders when previewing before bookings arrive).
 */
function calculatePerPersonContribution(totalEstimatedCost, confirmedPassengerCount) {
  const total = Math.max(0, Number(totalEstimatedCost) || 0);
  const count = Math.max(1, Number(confirmedPassengerCount) || 1);
  return Math.round(total / count);
}

module.exports = {
  EMISSION_FACTOR_KG_PER_KM,
  KM_PER_LITER_FUEL,
  estimateRouteDistanceKm,
  calculateCarbonAndFuelSavings,
  calculatePerPersonContribution
};
