const db = require("../../shared/db");
const { getAuthUser } = require("../../shared/auth");
const { sendNotification } = require("../../shared/notifier");
const { calculatePerPersonContribution } = require("../../shared/calculators");
const { getRideRouteCoordinates } = require("../../shared/locations");
const {
  ok,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  serverError,
  parseBody
} = require("../../shared/response");

exports.handler = async (event) => {
  try {
    const authUser = getAuthUser(event);
    if (!authUser) {
      return unauthorized("Authentication required.");
    }

    const profile = await db.getUserById(authUser.userId);
    if ((profile?.role || authUser.role) !== "DRIVER") {
      return forbidden("Only Drivers can edit or cancel rides.");
    }

    const rideId = event?.pathParameters?.id || event?.pathParameters?.rideId;
    if (!rideId) {
      return badRequest("rideId path parameter is required.");
    }

    const ride = await db.getRideById(rideId);
    if (!ride) return notFound("Ride not found.");
    if (ride.driverId !== authUser.userId) {
      return forbidden("You cannot modify or cancel rides created by other drivers.");
    }

    const method = (event?.httpMethod || event?.requestContext?.http?.method || "DELETE").toUpperCase();

    // PATCH /api/rides/{id} — edit eligible ride details
    if (method === "PATCH") {
      if (ride.status === "CANCELLED" || ride.status === "COMPLETED") {
        return conflict(`Cannot edit a ride with status ${ride.status}.`);
      }

      const body = parseBody(event);
      const nextSeats = body.totalSeats !== undefined ? Number(body.totalSeats) : ride.totalSeats;
      const bookedSeats = ride.totalSeats - ride.availableSeats;
      if (!Number.isInteger(nextSeats) || nextSeats < bookedSeats || nextSeats > 6) {
        return badRequest(`totalSeats must be between ${Math.max(1, bookedSeats)} and 6.`);
      }

      const nextCost = body.estimatedCost !== undefined ? Number(body.estimatedCost) : ride.estimatedCost;
      const nextPickup = body.pickup !== undefined ? String(body.pickup).trim() : ride.pickup;
      const nextDest = body.destination !== undefined ? String(body.destination).trim() : ride.destination;
      const nextWaypoints =
        body.waypoints !== undefined
          ? Array.isArray(body.waypoints)
            ? body.waypoints.map((w) => String(w).trim()).filter(Boolean)
            : String(body.waypoints || "")
                .split(",")
                .map((w) => w.trim())
                .filter(Boolean)
          : ride.waypoints || [];

      const updatedRide = {
        ...ride,
        pickup: nextPickup,
        origin: nextPickup,
        destination: nextDest,
        waypoints: nextWaypoints,
        routeCoordinates: getRideRouteCoordinates({
          pickup: nextPickup,
          waypoints: nextWaypoints,
          destination: nextDest
        }),
        departureTime: body.departureTime ? new Date(body.departureTime).toISOString() : ride.departureTime,
        totalSeats: nextSeats,
        availableSeats: nextSeats - bookedSeats,
        estimatedCost: nextCost,
        estimatedPerPersonCost:
          body.estimatedPerPersonCost !== undefined
            ? Number(body.estimatedPerPersonCost)
            : calculatePerPersonContribution(nextCost, nextSeats),
        notes: body.notes !== undefined ? String(body.notes).trim() : ride.notes,
        status:
          body.status && ["OPEN", "IN_PROGRESS", "COMPLETED"].includes(body.status)
            ? body.status
            : nextSeats - bookedSeats > 0
            ? "OPEN"
            : "FULL",
        updatedAt: new Date().toISOString()
      };

      await db.putRide(updatedRide);
      return ok({ message: "Ride updated successfully.", ride: updatedRide });
    }

    // DELETE /api/rides/{id} (or cancel)
    if (ride.status === "CANCELLED") {
      return conflict("This ride is already cancelled.");
    }

    const cancelledRide = await db.updateRideStatus(rideId, "CANCELLED");
    const trip = await db.getTripByRideId(rideId);
    if (trip) {
      await db.putTrip({ ...trip, completionStatus: "CANCELLED", updatedAt: new Date().toISOString() });
    }

    const bookings = await db.listBookingsByRide(rideId);
    const activeBookings = bookings.filter((b) => ["PENDING", "CONFIRMED"].includes(b.status));

    await Promise.all(
      activeBookings.map(async (b) => {
        await db.updateBookingStatus(b.bookingId, "CANCELLED");
        await sendNotification({
          userId: b.passengerId,
          type: "RIDE_CANCELLED",
          title: "Ride Cancelled by Driver",
          message: `${ride.driverName} cancelled the ride from ${ride.pickup || ride.origin} to ${ride.destination}.`,
          rideId: ride.rideId,
          bookingId: b.bookingId
        });
      })
    );

    return ok({
      message: "Ride cancelled and passengers notified.",
      ride: cancelledRide,
      notifiedPassengers: activeBookings.length
    });
  } catch (err) {
    if (err.message === "Invalid JSON request body") {
      return badRequest(err.message);
    }
    return serverError(err.message);
  }
};
