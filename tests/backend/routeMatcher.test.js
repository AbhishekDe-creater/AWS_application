const test = require("node:test");
const assert = require("node:assert/strict");

const { scoreRideMatch, normalizeLocation, getMatchTier } = require("../../backend/shared/routeMatcher");
const {
  calculateCarbonAndFuelSavings,
  calculatePerPersonContribution,
  calculateSharedRideSavings,
  computeWorkbookFare,
  estimateRouteDistanceKm,
  estimateRouteDurationMin,
  getBhubaneswarRouteEstimate,
  estimateRouteTravelTime
} = require("../../backend/shared/calculators");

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

  // Intermediate -> later intermediate (Patia Square -> Jaydev Vihar) MUST match
  const interToInter = scoreRideMatch(ride, {
    pickup: "Patia Square",
    destination: "Jaydev Vihar",
    departureTime: "2026-12-20T09:10:00.000Z",
    seats: 1
  });
  assert.equal(interToInter.matched, true);

  // Start outside driver's route (QC-4 Hostel is NOT start or intermediate) MUST NOT match
  const offRoutePickup = scoreRideMatch(ride, {
    pickup: "QC-4 Hostel",
    destination: "Bhubaneswar Airport",
    seats: 1
  });
  assert.equal(offRoutePickup.matched, false);

  // Wrong departure date MUST NOT match
  const wrongDate = scoreRideMatch(ride, {
    pickup: "KIIT Campus 15",
    destination: "Bhubaneswar Airport",
    departureDate: "2026-12-21",
    seats: 1
  });
  assert.equal(wrongDate.matched, false);

  // Outside flexible time window MUST NOT match
  const outsideTime = scoreRideMatch(ride, {
    pickup: "KIIT Campus 15",
    destination: "Bhubaneswar Airport",
    desiredDepartureIso: "2026-12-20T15:00:00.000Z",
    flexibleMinutes: 60,
    seats: 1
  });
  assert.equal(outsideTime.matched, false);

  assert.equal(getMatchTier(85).badge, "Excellent Match");
  assert.equal(getMatchTier(75).badge, "Good Match");
  assert.equal(getMatchTier(55).badge, "Possible Match");
});

test("calculates carbon footprint estimates, per-person cost sharing, and shared ride savings", () => {
  // Normal car (0.16 base rate): 4 people travelling over 10 km -> (0.16 - 0.16/4)*10 = 1.2 kg CO2
  const normalEco = calculateCarbonAndFuelSavings({
    distanceKm: 10,
    sharedPassengers: 3,
    vehicleType: "CAR",
    peopleTravelling: 4
  });
  assert.equal(normalEco.isEstimate, true);
  assert.equal(normalEco.estimatedCo2SavedKg, 1.2);
  assert.ok(normalEco.estimatedFuelSavedLiters > 0);

  // Auto-Rickshaw: divides 0.16 by 3 and subtracts from 0.16 -> (0.16 - 0.16/3)*15 = 1.6 kg CO2
  const autoEco = calculateCarbonAndFuelSavings({
    distanceKm: 15,
    sharedPassengers: 1,
    vehicleType: "AUTO"
  });
  assert.equal(autoEco.estimatedCo2SavedKg, 1.6);

  // EV vehicle: saves full 0.16 kg/km without subtraction -> 0.16 * 10 = 1.6 kg CO2
  const evEco = calculateCarbonAndFuelSavings({
    distanceKm: 10,
    sharedPassengers: 1,
    vehicleType: "EV"
  });
  assert.equal(evEco.estimatedCo2SavedKg, 1.6);

  assert.equal(calculatePerPersonContribution(300, 3), 100);

  // Money saved = total fare - student's paid share
  const s = calculateSharedRideSavings({ totalFare: 300, peopleSharing: 3, seatsBooked: 1 });
  assert.equal(s.totalFare, 300);
  assert.equal(s.perPersonShare, 100);
  assert.equal(s.amountPaid, 100);
  assert.equal(s.moneySavedInr, 200);

  // If 1 student pays all the fare -> 0 saved
  const soloPay = calculateSharedRideSavings({ totalFare: 300, peopleSharing: 3, seatsBooked: 3 });
  assert.equal(soloPay.moneySavedInr, 0);
});

test("computes accurate workbook EV fares, route distances, durations, and ROUNDUP student splits", () => {
  assert.equal(estimateRouteDistanceKm("KIIT Campus 15", "Bhubaneswar Airport"), 14);
  assert.equal(estimateRouteDurationMin("KIIT Campus 15", "Bhubaneswar Airport"), 35);

  const airportEst = getBhubaneswarRouteEstimate("KIIT Campus 15", "Bhubaneswar Airport");
  assert.deepEqual(airportEst.offPeakMinutes, { min: 30, max: 40 });
  assert.deepEqual(airportEst.peakMinutes, { min: 40, max: 55 });

  const stationTiming = estimateRouteTravelTime("Patia Square", "Master Canteen Railway Station");
  assert.equal(estimateRouteDistanceKm("Patia Square", "Master Canteen Railway Station"), 13);
  assert.deepEqual(stationTiming.offPeakMinutes, { min: 25, max: 35 });

  const airport4 = computeWorkbookFare({ distanceKm: 14, durationMin: 30, passengersSharing: 4 });
  assert.equal(airport4.fullCarFareInr, 301);
  assert.equal(airport4.farePerStudentInr, 76);
  assert.equal(airport4.evEnergyKwh, 2.33);

  const airport3 = computeWorkbookFare({ distanceKm: 14, durationMin: 30, passengersSharing: 3 });
  assert.equal(airport3.farePerStudentInr, 101);

  const patia3 = computeWorkbookFare({ distanceKm: 2, durationMin: 8, passengersSharing: 3 });
  assert.equal(patia3.fullCarFareInr, 100);
  assert.equal(patia3.farePerStudentInr, 34);

  const station4 = computeWorkbookFare({ distanceKm: 12, durationMin: 28, passengersSharing: 4 });
  assert.equal(station4.fullCarFareInr, 270);
  assert.equal(station4.farePerStudentInr, 68);
  assert.equal(station4.evEnergyKwh, 2.0);
});
