const crypto = require("crypto");
const db = require("../../shared/db");
const { getAuthUser } = require("../../shared/auth");
const { estimateRouteDistanceKm, calculatePerPersonContribution } = require("../../shared/calculators");
const { getRideRouteCoordinates } = require("../../shared/locations");
const { created, badRequest, unauthorized, forbidden, serverError, parseBody } = require("../../shared/response");

exports.handler = async (event) => {
  try {
    const authUser = getAuthUser(event);
    if (!authUser) {
      return unauthorized("Authentication required.");
    }

    // Backend RBAC: Students cannot create or publish rides
    const profile = await db.getUserById(authUser.userId);
    const effectiveRole = profile?.role || authUser.role;
    if (effectiveRole !== "DRIVER") {
      return forbidden("Only verified Drivers can create and publish rides.");
    }
    if (profile && !profile.verified) {
      return forbidden("Your driver profile must be verified before publishing rides.");
    }

    const body = parseBody(event);
    const pickup = (body.pickup || body.origin || "").trim();
    const destination = (body.destination || "").trim();
    const departureTime = body.departureTime;
    const totalSeats = Number(body.totalSeats);
    const estimatedCost = Number(body.estimatedCost ?? body.pricePerSeat ?? 0);

    if (!pickup || !destination) {
      return badRequest("Both pickup location and destination are required.");
    }
    if (pickup.toLowerCase() === destination.toLowerCase()) {
      return badRequest("Pickup location and destination cannot be the same.");
    }
    if (!departureTime || Number.isNaN(new Date(departureTime).getTime())) {
      return badRequest("A valid departure date and time is required.");
    }
    if (!Number.isInteger(totalSeats) || totalSeats < 1 || totalSeats > 6) {
      return badRequest("totalSeats must be an integer between 1 and 6.");
    }
    if (Number.isNaN(estimatedCost) || estimatedCost < 0 || estimatedCost > 10000) {
      return badRequest("estimatedCost must be between 0 and 10000 INR.");
    }

    const waypoints = Array.isArray(body.waypoints)
      ? body.waypoints.map((w) => String(w).trim()).filter(Boolean)
      : String(body.waypoints || "")
          .split(",")
          .map((w) => w.trim())
          .filter(Boolean);

    const perPersonEstimate =
      body.estimatedPerPersonCost !== undefined && body.estimatedPerPersonCost !== ""
        ? Number(body.estimatedPerPersonCost)
        : calculatePerPersonContribution(estimatedCost, totalSeats);

    const vehicleType = ["CAR", "BIKE", "CAB_SPLIT"].includes(body.vehicleType)
      ? body.vehicleType
      : profile?.vehicle?.type || "CAR";

    const vehicleDetails =
      (body.vehicleDetails || "").trim() ||
      (profile?.vehicle?.model
        ? `${profile.vehicle.model}${profile.vehicle.plateNumber ? ` • ${profile.vehicle.plateNumber}` : ""}`
        : "Verified Campus Vehicle");

    const now = new Date().toISOString();
    const rideId = `ride-${crypto.randomUUID().slice(0, 8)}`;
    const distanceKm = estimateRouteDistanceKm(pickup, destination);

    const ride = {
      rideId,
      driverId: authUser.userId,
      driverName: profile?.name || profile?.fullName || authUser.name,
      driverRoll: profile?.rollNumber || authUser.rollNumber || "Verified Driver",
      driverVerified: Boolean(profile?.verified ?? true),
      driverPhone: profile?.phone || authUser.phone || "",
      pickup,
      origin: pickup,
      destination,
      waypoints,
      departureTime: new Date(departureTime).toISOString(),
      totalSeats,
      availableSeats: totalSeats,
      estimatedCost,
      estimatedPerPersonCost: perPersonEstimate,
      pricePerSeat: perPersonEstimate,
      vehicleType,
      vehicleDetails,
      notes: (body.notes || body.instructions || "").trim(),
      distanceKm,
      routeCoordinates: getRideRouteCoordinates({ pickup, waypoints, destination }),
      status: "OPEN",
      createdAt: now,
      updatedAt: now
    };

    await db.putRide(ride);

    // Initialize linked Trip record in Trips table
    const trip = {
      tripId: `trip-${crypto.randomUUID().slice(0, 8)}`,
      rideId,
      driverId: authUser.userId,
      driverName: ride.driverName,
      pickup,
      destination,
      departureTime: ride.departureTime,
      passengers: [],
      completionStatus: "SCHEDULED",
      distanceKm,
      estimatedCo2SavedKg: 0,
      estimatedFuelSavedLiters: 0,
      createdAt: now,
      updatedAt: now
    };
    await db.putTrip(trip);

    return created({
      message: "Ride published to KIIT ShareRide!",
      ride,
      trip
    });
  } catch (err) {
    if (err.message === "Invalid JSON request body") {
      return badRequest(err.message);
    }
    return serverError(err.message);
  }
};
