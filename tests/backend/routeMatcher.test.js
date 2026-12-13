const test = require("node:test");
const assert = require("node:assert/strict");

const { scoreRideMatch, normalizeLocation, getMatchTier } = require("../../backend/shared/routeMatcher");
const { calculateCarbonAndFuelSavings, calculatePerPersonContribution } = require("../../backend/shared/calculators");

test("normalizes common KIIT & Bhubaneswar location aliases", () => {
  assert.equal(normalizeLocation("  C-15 "), "kiit campus 15");
  assert.equal(normalizeLocation("BBSR Airport"), "bhubaneswar airport");
  assert.equal(normalizeLocation("Master Canteen"), "bhubaneswar railway station");
});

test("computes 40/30/30 smart match scores and tier badges accurately", () => {
  const ride = {
    rideId: "ride-corridor",
    pickup: "KIIT Campus 15",
    waypoints: ["Patia Square", "Jaydev Vihar"],
    destination: "Bhubaneswar Airport",
    departureTime: "2026-12-20T09:00:00.000Z",
    availableSeats: 2,
    vehicleType: "CAR",
    status: "OPEN"
  };

  const exactMatch = scoreRideMatch(ride, {
    pickup: "KIIT Campus 15",
    destination: "Bhubaneswar Airport",
    departureTime: "2026-12-20T09:05:00.000Z",
    seats: 1
  });
  assert.equal(exactMatch.matched, true);
  assert.equal(exactMatch.matchScore, 100);
  assert.equal(exactMatch.matchBadge, "Excellent Match");
  assert.deepEqual(exactMatch.breakdown, {
    destinationScore: 40,
    pickupScore: 30,
    timeScore: 30
  });

  // Sub-stop before final destination MUST match
  const subStopMatch = scoreRideMatch(ride, {
    pickup: "KIIT Campus 15",
    destination: "Jaydev Vihar",
    departureTime: "2026-12-20T09:05:00.000Z",
    seats: 1
  });
  assert.equal(subStopMatch.matched, true);

  // Unrelated destination (even another transit hub like Railway Station) must NOT match unless in sub-stops
  const unrelatedDest = scoreRideMatch(ride, {
    pickup: "KIIT Campus 15",
    destination: "Bhubaneswar Railway Station",
    seats: 1
  });
  assert.equal(unrelatedDest.matched, false);

  // Reverse direction along same route should NOT match
  const reverse = scoreRideMatch(ride, {
    pickup: "Bhubaneswar Airport",
    destination: "Patia Square",
    seats: 1
  });
  assert.equal(reverse.matched, false);

  assert.equal(getMatchTier(85).badge, "Excellent Match");
  assert.equal(getMatchTier(75).badge, "Good Match");
  assert.equal(getMatchTier(55).badge, "Possible Match");
});

test("calculates carbon footprint estimates and per-person cost sharing", () => {
  const eco = calculateCarbonAndFuelSavings({ distanceKm: 18, sharedPassengers: 2 });
  assert.equal(eco.isEstimate, true);
  assert.ok(eco.estimatedCo2SavedKg > 0);
  assert.ok(eco.estimatedFuelSavedLiters > 0);
  assert.equal(calculatePerPersonContribution(300, 3), 100);
});
