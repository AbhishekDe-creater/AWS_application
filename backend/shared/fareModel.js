/**
 * ShareRide – KIIT Student EV Fare & Cost Planning Model
 * Structured planning dataset stored in KIIT_ShareRide_FareModel (and local DB).
 * Note: Planning model inputs and formula-based estimates (not a live ride-hailing quote feed).
 */

const FARE_ASSUMPTIONS = {
  baseChargeInr: 50,
  distanceRatePerKmInr: 14,
  timeRatePerMinInr: 1.5,
  bookingPlatformFeeInr: 10,
  minimumFareInr: 100,
  maxPassengers: 4,
  evEfficiencyKmPerKwh: 6,
  electricityCostLowInrPerKwh: 8,
  electricityCostHighInrPerKwh: 12,
  waitingFreeMinutes: 5,
  waitingChargePerMinInr: 1.5,
  nightSurchargeAfter10PmInr: 20,
  parkingTollDefaultInr: 0,
  formulaText: "MAX(minimum, base + km*distanceRate + minutes*timeRate + bookingFee)",
  accuracyStatus:
    "Planning assumptions — validate with driver quotes, charging bills, and live route distances."
};

const ROUTE_FARES = [
  {
    routeId: "route-patia-square",
    destination: "Patia Square",
    canonicalPlace: "Patia Square",
    approxDistanceKm: 2,
    estimatedTimeMin: 8,
    fullCarFareInr: 100,
    perStudentSplit: { 1: 100, 2: 50, 3: 34, 4: 25 },
    evEnergyKwh: 0.33,
    status: "Approximate planning input"
  },
  {
    routeId: "route-infocity-square",
    destination: "Infocity Square",
    canonicalPlace: "Infocity Square",
    approxDistanceKm: 3,
    estimatedTimeMin: 10,
    fullCarFareInr: 117,
    perStudentSplit: { 1: 117, 2: 59, 3: 39, 4: 30 },
    evEnergyKwh: 0.5,
    status: "Approximate planning input"
  },
  {
    routeId: "route-nandankanan-zoo",
    destination: "Nandankanan Zoo",
    canonicalPlace: "Nandankanan",
    approxDistanceKm: 8,
    estimatedTimeMin: 20,
    fullCarFareInr: 202,
    perStudentSplit: { 1: 202, 2: 101, 3: 68, 4: 51 },
    evEnergyKwh: 1.33,
    status: "Approximate planning input"
  },
  {
    routeId: "route-jaydev-vihar",
    destination: "Jaydev Vihar",
    canonicalPlace: "Jaydev Vihar",
    approxDistanceKm: 8,
    estimatedTimeMin: 20,
    fullCarFareInr: 202,
    perStudentSplit: { 1: 202, 2: 101, 3: 68, 4: 51 },
    evEnergyKwh: 1.33,
    status: "Approximate planning input"
  },
  {
    routeId: "route-dn-regalia-mall",
    destination: "DN Regalia Mall",
    canonicalPlace: "DN Regalia Mall",
    approxDistanceKm: 14,
    estimatedTimeMin: 30,
    fullCarFareInr: 301,
    perStudentSplit: { 1: 301, 2: 151, 3: 101, 4: 76 },
    evEnergyKwh: 2.33,
    status: "Approximate planning input"
  },
  {
    routeId: "route-esplanade-one-mall",
    destination: "Esplanade One Mall",
    canonicalPlace: "Esplanade One Mall",
    approxDistanceKm: 10,
    estimatedTimeMin: 25,
    fullCarFareInr: 238,
    perStudentSplit: { 1: 238, 2: 119, 3: 80, 4: 60 },
    evEnergyKwh: 1.67,
    status: "Approximate planning input"
  },
  {
    routeId: "route-bhubaneswar-railway-station",
    destination: "Bhubaneswar Railway Station",
    canonicalPlace: "Master Canteen Railway Station",
    approxDistanceKm: 12,
    estimatedTimeMin: 28,
    fullCarFareInr: 270,
    perStudentSplit: { 1: 270, 2: 135, 3: 90, 4: 68 },
    evEnergyKwh: 2.0,
    status: "Approximate planning input"
  },
  {
    routeId: "route-bhubaneswar-airport",
    destination: "Bhubaneswar Airport",
    canonicalPlace: "Bhubaneswar Airport",
    approxDistanceKm: 14,
    estimatedTimeMin: 30,
    fullCarFareInr: 301,
    perStudentSplit: { 1: 301, 2: 151, 3: 101, 4: 76 },
    evEnergyKwh: 2.33,
    status: "Approximate planning input"
  },
  {
    routeId: "route-ram-mandir",
    destination: "Ram Mandir",
    canonicalPlace: "Ram Mandir",
    approxDistanceKm: 11,
    estimatedTimeMin: 25,
    fullCarFareInr: 252,
    perStudentSplit: { 1: 252, 2: 126, 3: 84, 4: 63 },
    evEnergyKwh: 1.83,
    status: "Approximate planning input"
  },
  {
    routeId: "route-baramunda-bus-stand",
    destination: "Baramunda Bus Stand",
    canonicalPlace: "Baramunda ISBT",
    approxDistanceKm: 13,
    estimatedTimeMin: 30,
    fullCarFareInr: 287,
    perStudentSplit: { 1: 287, 2: 144, 3: 96, 4: 72 },
    evEnergyKwh: 2.17,
    status: "Approximate planning input"
  },
  {
    routeId: "route-khandagiri-caves",
    destination: "Khandagiri Caves",
    canonicalPlace: "Khandagiri",
    approxDistanceKm: 18,
    estimatedTimeMin: 40,
    fullCarFareInr: 372,
    perStudentSplit: { 1: 372, 2: 186, 3: 124, 4: 93 },
    evEnergyKwh: 3.0,
    status: "Approximate planning input"
  },
  {
    routeId: "route-lingaraj-temple",
    destination: "Lingaraj Temple",
    canonicalPlace: "Lingaraj Temple (Old Town)",
    approxDistanceKm: 17,
    estimatedTimeMin: 35,
    fullCarFareInr: 351,
    perStudentSplit: { 1: 351, 2: 176, 3: 117, 4: 88 },
    evEnergyKwh: 2.83,
    status: "Approximate planning input"
  }
];

const TRIP_COST_MODEL = {
  sampleRoute: "Bhubaneswar Airport (14 km / 30 min)",
  totalTripCostInr: 300,
  components: [
    { component: "Driver payout", amountInr: 150, note: "Illustrative driver payment; validate with driver/operator quote" },
    { component: "Electricity / charging", amountInr: 25, note: "14 km ÷ 6 km/kWh × ₹8–₹12/kWh ≈ ₹19–₹28" },
    { component: "Tyres and maintenance", amountInr: 20, note: "Illustrative reserve; validate using service history" },
    { component: "Depreciation and insurance reserve", amountInr: 45, note: "Illustrative per-trip ownership reserve" },
    { component: "Platform and payment costs", amountInr: 30, note: "Illustrative combined platform & gateway allocation" },
    { component: "Operating contingency", amountInr: 30, note: "Illustrative buffer for operating costs" }
  ],
  disclaimer: "Illustrative planning assumptions, not verified invoices or actual driver accounts."
};

const MARKET_REFERENCES = [
  {
    reference: "Uber Go, Bhubaneswar",
    reportedFigure: "₹208 average / 22-minute trip",
    type: "Published average reference",
    caveat: "Not a fixed fare; dynamic pricing, category, pickup pin, traffic and time affect quotes.",
    sourceUrl: "https://www.uber.com/global/en/r/cities/bhubaneswar-odisha-in/"
  },
  {
    reference: "Local Dzire / Etios tariff",
    reportedFigure: "₹13/km",
    type: "Published local operator tariff",
    caveat: "Operator-specific; confirm minimum km, driver allowance, GST, parking and round-trip rules."
  },
  {
    reference: "Local sedan tariff",
    reportedFigure: "₹13/km",
    type: "Published local operator tariff",
    caveat: "Not necessarily EV; do not treat as an EV tariff."
  },
  {
    reference: "Local SUV tariff",
    reportedFigure: "₹18/km",
    type: "Published local operator tariff",
    caveat: "Different vehicle class; not directly comparable to compact EV."
  },
  {
    reference: "Taxigator estimate",
    reportedFigure: "₹7.70/km and ~₹66 start estimate",
    type: "Third-party estimate",
    caveat: "Indicative calculator data; validate against live quotes."
  },
  {
    reference: "KIIT transport information",
    reportedFigure: "Airport / station connectivity reference",
    type: "Official campus information",
    caveat: "Useful for route context, not a taxi fare quote.",
    sourceUrl: "https://kiit.ac.in/"
  }
];

function findRouteFareEstimate(destinationName, routeFares = ROUTE_FARES) {
  const q = String(destinationName || "").trim().toLowerCase();
  if (!q) return null;
  return (
    routeFares.find((r) => {
      const dest = r.destination.toLowerCase();
      const canonical = r.canonicalPlace.toLowerCase();
      return (
        dest === q ||
        canonical === q ||
        dest.includes(q) ||
        q.includes(dest) ||
        canonical.includes(q) ||
        q.includes(canonical)
      );
    }) || null
  );
}

function computeWorkbookFare({
  distanceKm = 14,
  durationMin = 30,
  passengersSharing = 4,
  parkingTolls = 0,
  isNight = false,
  assumptions = FARE_ASSUMPTIONS
}) {
  const dist = Math.max(0, Number(distanceKm) || 0);
  const mins = Math.max(0, Number(durationMin) || 0);
  const passengers = Math.max(1, Math.min(assumptions.maxPassengers || 4, Number(passengersSharing) || 1));
  const extras = Math.max(0, Number(parkingTolls) || 0);
  const nightFee = isNight ? assumptions.nightSurchargeAfter10PmInr : 0;

  const rawFormulaFare =
    assumptions.baseChargeInr +
    dist * assumptions.distanceRatePerKmInr +
    mins * assumptions.timeRatePerMinInr +
    assumptions.bookingPlatformFeeInr;
  const fullCarFareInr = Math.max(assumptions.minimumFareInr, Math.ceil(rawFormulaFare)) + extras + nightFee;
  const farePerStudentInr = Math.ceil(fullCarFareInr / passengers);
  const evEnergyKwh = Number((dist / assumptions.evEfficiencyKmPerKwh).toFixed(2));
  const electricityCostLowInr = Number((evEnergyKwh * assumptions.electricityCostLowInrPerKwh).toFixed(2));
  const electricityCostHighInr = Number((evEnergyKwh * assumptions.electricityCostHighInrPerKwh).toFixed(2));

  return {
    distanceKm: dist,
    durationMin: mins,
    passengersSharing: passengers,
    fullCarFareInr,
    farePerStudentInr,
    evEnergyKwh,
    electricityCostLowInr,
    electricityCostHighInr
  };
}

function buildInitialFareModelRecords() {
  return [
    ["ASSUMPTIONS", { recordType: "ASSUMPTIONS", recordKey: "DEFAULT", ...FARE_ASSUMPTIONS }],
    ["TRIP_COST_MODEL", { recordType: "TRIP_COST_MODEL", recordKey: "AIRPORT_300", ...TRIP_COST_MODEL }],
    ["MARKET_REFERENCES", { recordType: "MARKET_REFERENCES", recordKey: "BHUBANESWAR", items: MARKET_REFERENCES }],
    ...ROUTE_FARES.map((r) => [r.routeId, { recordType: "ROUTE_FARE", recordKey: r.routeId, ...r }])
  ];
}

module.exports = {
  FARE_ASSUMPTIONS,
  ROUTE_FARES,
  TRIP_COST_MODEL,
  MARKET_REFERENCES,
  findRouteFareEstimate,
  computeWorkbookFare,
  buildInitialFareModelRecords
};
