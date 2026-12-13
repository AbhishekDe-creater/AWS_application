const db = require("../../shared/db");
const { getAuthUser } = require("../../shared/auth");
const { scoreRideMatch } = require("../../shared/routeMatcher");
const { estimateRouteDistanceKm, calculateCarbonAndFuelSavings } = require("../../shared/calculators");
const { KIIT_PLACES, getRideRouteCoordinates } = require("../../shared/locations");
const { ok, unauthorized, forbidden, notFound, serverError } = require("../../shared/response");

function sanitizeRideForPublic(ride) {
  const { driverPhone, ...rest } = ride;
  return rest;
}

function getTimeWindowBucket(isoString) {
  const hour = new Date(isoString).getHours();
  if (hour >= 5 && hour < 12) return "MORNING";
  if (hour >= 12 && hour < 17) return "AFTERNOON";
  if (hour >= 17 && hour < 21) return "EVENING";
  return "NIGHT";
}

function categorizeBoardGroup(destination) {
  const d = String(destination || "").toLowerCase();
  if (d.includes("airport")) return "KIIT to Bhubaneswar Airport";
  if (d.includes("railway") || d.includes("master canteen") || d.includes("station")) {
    return "KIIT to Bhubaneswar Railway Station";
  }
  if (d.includes("cuttack")) return "KIIT to Cuttack";
  return "KIIT to Other Destinations";
}

exports.handler = async (event) => {
  try {
    const path = event?.path || event?.rawPath || "";
    if (path.endsWith("/locations")) {
      const fareModel = await db.getFareModel();
      return ok({ places: KIIT_PLACES, count: KIIT_PLACES.length, fareModel });
    }
    if (path.endsWith("/fare-model")) {
      const fareModel = await db.getFareModel();
      return ok({ fareModel });
    }

    const authUser = getAuthUser(event);
    if (!authUser) {
      return unauthorized("Sign in with your verified KIIT account to view rides.");
    }

    const query = event?.queryStringParameters || {};
    const rideIdParam = event?.pathParameters?.id || event?.pathParameters?.rideId;

    // GET /api/rides/{id}
    if (rideIdParam) {
      const ride = await db.getRideById(rideIdParam);
      if (!ride) return notFound("Ride not found.");

      const bookings = await db.listBookingsByRide(rideIdParam);
      const isDriverOwner = ride.driverId === authUser.userId;
      const myConfirmed = bookings.some(
        (b) => b.passengerId === authUser.userId && b.status === "CONFIRMED"
      );

      return ok({
        ride: isDriverOwner || myConfirmed ? ride : sanitizeRideForPublic(ride),
        bookings: isDriverOwner
          ? bookings
          : bookings.filter((b) => b.passengerId === authUser.userId)
      });
    }

    // Driver's own rides: GET /api/rides?mine=true
    if (path.endsWith("/mine") || query.mine === "true") {
      const profile = await db.getUserById(authUser.userId);
      if ((profile?.role || authUser.role) !== "DRIVER") {
        return forbidden("Only drivers can view their offered rides.");
      }
      const myRides = await db.listRidesByDriver(authUser.userId);
      const enriched = await Promise.all(
        myRides.map(async (ride) => {
          const bookings = await db.listBookingsByRide(ride.rideId);
          return { ...ride, bookings };
        })
      );
      return ok({ rides: enriched, count: enriched.length });
    }

    const [openRides, myBookings] = await Promise.all([
      db.listOpenRides(),
      db.listBookingsByPassenger(authUser.userId)
    ]);

    const myActiveBookingByRide = new Map();
    for (const b of myBookings) {
      if (b.status === "PENDING" || b.status === "CONFIRMED") {
        myActiveBookingByRide.set(b.rideId, b);
      }
    }

    function withMyBookingStatus(rideObj) {
      const booking = myActiveBookingByRide.get(rideObj.rideId);
      return {
        ...rideObj,
        routeCoordinates: rideObj.routeCoordinates || getRideRouteCoordinates(rideObj),
        myBookingStatus: booking ? booking.status : null,
        myBookingId: booking ? booking.bookingId : null
      };
    }

    // GET /api/rides/match (Smart 40/30/30 Matching)
    if (path.endsWith("/match") || path.endsWith("/search")) {
      const seatsNeeded = Number(query.seats || 1);
      const vehicleFilter = (query.vehicleType || "ALL").toUpperCase();
      const hasCriteria = Boolean(
        (query.pickup || query.origin || "").trim() ||
          (query.destination || "").trim() ||
          (query.departureDate || "").trim() ||
          (query.departureTime || "").trim() ||
          (query.desiredDepartureIso || "").trim()
      );

      const matches = [];
      for (const ride of openRides) {
        if (vehicleFilter !== "ALL" && ride.vehicleType !== vehicleFilter) continue;

        if (!hasCriteria) {
          if (ride.availableSeats >= seatsNeeded) {
            const dist = ride.distanceKm || estimateRouteDistanceKm(ride.pickup || ride.origin, ride.destination);
            const eco = calculateCarbonAndFuelSavings({
              distanceKm: dist,
              sharedPassengers: seatsNeeded,
              vehicleType: ride.vehicleType || "CAR",
              peopleTravelling: ride.totalSeats || Math.max(2, seatsNeeded + 1)
            });
            matches.push(
              withMyBookingStatus({
                ...sanitizeRideForPublic(ride),
                matchScore: 90,
                matchBadge: "Excellent Match",
                matchTier: "EXCELLENT",
                estimatedCo2SavedKg: eco.estimatedCo2SavedKg,
                estimatedFuelSavedLiters: eco.estimatedFuelSavedLiters
              })
            );
          }
          continue;
        }

        const evalResult = scoreRideMatch(ride, query);
        if (evalResult.matched) {
          matches.push(
            withMyBookingStatus({
              ...sanitizeRideForPublic(ride),
              matchScore: evalResult.matchScore,
              matchBadge: evalResult.matchBadge,
              matchTier: evalResult.matchTier,
              breakdown: evalResult.breakdown,
              timeDiffMinutes: evalResult.timeDiffMinutes,
              estimatedCo2SavedKg: evalResult.estimatedCo2SavedKg,
              estimatedFuelSavedLiters: evalResult.estimatedFuelSavedLiters
            })
          );
        }
      }

      matches.sort((a, b) => {
        if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
        return new Date(a.departureTime) - new Date(b.departureTime);
      });

      return ok({ rides: matches, count: matches.length });
    }

    // GET /api/rides — Term Break Travel Board & general listing
    const destFilter = (query.destination || "").trim().toLowerCase();
    const pickupFilter = (query.pickup || query.origin || "").trim().toLowerCase();
    const dateFilter = (query.date || "").trim();
    const windowFilter = (query.timeWindow || "").trim().toUpperCase();

    const filtered = openRides
      .filter((ride) => {
        if (destFilter && !ride.destination.toLowerCase().includes(destFilter)) return false;
        const p = (ride.pickup || ride.origin || "").toLowerCase();
        const waypoints = (ride.waypoints || []).join(" ").toLowerCase();
        if (pickupFilter && !p.includes(pickupFilter) && !waypoints.includes(pickupFilter)) return false;
        if (dateFilter) {
          const localDate = new Date(ride.departureTime).toLocaleDateString("en-CA");
          const utcDate = String(ride.departureTime).slice(0, 10);
          if (localDate !== dateFilter && utcDate !== dateFilter) return false;
        }
        if (windowFilter && windowFilter !== "ALL" && getTimeWindowBucket(ride.departureTime) !== windowFilter) {
          return false;
        }
        return true;
      })
      .map((ride) =>
        withMyBookingStatus({
          ...sanitizeRideForPublic(ride),
          boardGroup: categorizeBoardGroup(ride.destination),
          timeWindow: getTimeWindowBucket(ride.departureTime)
        })
      );

    return ok({
      rides: filtered,
      count: filtered.length
    });
  } catch (err) {
    return serverError(err.message);
  }
};
