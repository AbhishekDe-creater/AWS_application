const crypto = require("crypto");
const db = require("../../shared/db");
const { getAuthUser } = require("../../shared/auth");
const { sendNotification } = require("../../shared/notifier");
const {
  estimateRouteDistanceKm,
  calculateCarbonAndFuelSavings,
  calculateSharedRideSavings
} = require("../../shared/calculators");
const {
  ok,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  serverError
} = require("../../shared/response");

function sanitizeBookingForPassenger(booking) {
  if (booking.status === "CONFIRMED") return booking;
  const { driverPhone, ...safe } = booking;
  return safe;
}

function sanitizeBookingForDriver(booking) {
  if (booking.status === "CONFIRMED") return booking;
  const { passengerPhone, ...safe } = booking;
  return safe;
}

exports.handler = async (event) => {
  try {
    const authUser = getAuthUser(event);
    if (!authUser) {
      return unauthorized("Authentication required.");
    }

    const method = (event?.httpMethod || event?.requestContext?.http?.method || "GET").toUpperCase();
    const path = event?.path || event?.rawPath || "";
    const idParam = event?.pathParameters?.id || event?.pathParameters?.bookingId;

    // GET /api/bookings/my
    if (method === "GET" && path.endsWith("/bookings/my")) {
      const bookings = await db.listBookingsByPassenger(authUser.userId);
      return ok({ bookings: bookings.map(sanitizeBookingForPassenger) });
    }

    // GET /api/bookings/driver (Driver only)
    if (method === "GET" && path.endsWith("/bookings/driver")) {
      const profile = await db.getUserById(authUser.userId);
      if ((profile?.role || authUser.role) !== "DRIVER") {
        return forbidden("Only verified Drivers can access passenger booking requests.");
      }
      const bookings = await db.listBookingsForDriver(authUser.userId);
      return ok({ bookings: bookings.map(sanitizeBookingForDriver) });
    }

    // GET /api/trips/my
    if (method === "GET" && path.endsWith("/trips/my")) {
      const trips = await db.listTripsForUser(authUser.userId);
      return ok({ trips });
    }

    // PATCH /api/trips/{id}/complete (Driver owner only)
    if (method === "PATCH" && path.includes("/trips/") && path.endsWith("/complete")) {
      const profile = await db.getUserById(authUser.userId);
      if ((profile?.role || authUser.role) !== "DRIVER") {
        return forbidden("Only Drivers can update trip completion status.");
      }
      if (!idParam) return badRequest("tripId or rideId is required.");

      let trip = (await db.getTripById(idParam)) || (await db.getTripByRideId(idParam));
      const ride = await db.getRideById(trip ? trip.rideId : idParam);
      if (!ride) return notFound("Ride/Trip not found.");
      if (ride.driverId !== authUser.userId) {
        return forbidden("You can only manage your own trips.");
      }

      const body = typeof event.body === "string" ? JSON.parse(event.body || "{}") : event.body || {};
      const nextStatus = (body.status || "COMPLETED").toUpperCase();
      if (!["STARTED", "COMPLETED"].includes(nextStatus)) {
        return badRequest("status must be STARTED or COMPLETED.");
      }

      const bookings = await db.listBookingsByRide(ride.rideId);
      const confirmed = bookings.filter((b) => b.status === "CONFIRMED");
      const totalPassengers = confirmed.reduce((sum, b) => sum + (b.seatsRequested || 1), 0);
      const distanceKm = ride.distanceKm || estimateRouteDistanceKm(ride.pickup || ride.origin, ride.destination);
      const rideVehicleType = String(ride.vehicleType || "CAR").toUpperCase();
      const peopleSharing =
        rideVehicleType === "AUTO"
          ? 3
          : ride.totalSeats > 1
          ? Math.max(ride.totalSeats, totalPassengers)
          : Math.max(2, totalPassengers + 1);
      const eco = calculateCarbonAndFuelSavings({
        distanceKm,
        sharedPassengers: totalPassengers,
        vehicleType: rideVehicleType,
        peopleTravelling: peopleSharing
      });

      const now = new Date().toISOString();
      if (!trip) {
        trip = {
          tripId: `trip-${crypto.randomUUID().slice(0, 8)}`,
          rideId: ride.rideId,
          driverId: ride.driverId,
          driverName: ride.driverName,
          pickup: ride.pickup || ride.origin,
          destination: ride.destination,
          departureTime: ride.departureTime,
          passengers: confirmed.map((b) => ({
            passengerId: b.passengerId,
            passengerName: b.passengerName,
            seatsBooked: b.seatsRequested
          })),
          createdAt: now
        };
      }

      const tripFareEarned = confirmed.reduce(
        (sum, b) =>
          sum +
          Number(
            b.estimatedContribution ??
              (b.seatsRequested || 1) * (ride.estimatedPerPersonCost ?? ride.pricePerSeat ?? 0)
          ),
        0
      );

      const updatedTrip = {
        ...trip,
        completionStatus: nextStatus,
        totalPassengers,
        fareEarnedInr: tripFareEarned,
        distanceKm,
        estimatedCo2SavedKg: eco.estimatedCo2SavedKg,
        estimatedFuelSavedLiters: eco.estimatedFuelSavedLiters,
        updatedAt: now
      };
      await db.putTrip(updatedTrip);
      await db.updateRideStatus(ride.rideId, nextStatus === "STARTED" ? "IN_PROGRESS" : "COMPLETED");

      // Credit cumulative driver & passenger stats on completion
      if (nextStatus === "COMPLETED" && trip.completionStatus !== "COMPLETED") {
        const driverProfile = await db.getUserById(ride.driverId);
        if (driverProfile) {
          await db.putUser({
            ...driverProfile,
            ridesOffered: (driverProfile.ridesOffered || 0) + 1,
            passengersTransported: (driverProfile.passengersTransported || 0) + totalPassengers,
            moneyEarnedInr: (driverProfile.moneyEarnedInr || 0) + tripFareEarned,
            co2SavedKg: Number(((driverProfile.co2SavedKg || 0) + eco.estimatedCo2SavedKg).toFixed(2)),
            updatedAt: now
          });
        }
        const totalFare =
          Number(ride.estimatedCost || 0) ||
          Number(ride.pricePerSeat || ride.estimatedPerPersonCost || 0) * peopleSharing;

        for (const b of confirmed) {
          const pax = await db.getUserById(b.passengerId);
          if (pax) {
            const paxEco = calculateCarbonAndFuelSavings({
              distanceKm,
              sharedPassengers: 1,
              vehicleType: rideVehicleType,
              peopleTravelling: b.peopleSharing || peopleSharing
            });
            const paxSavings = calculateSharedRideSavings({
              totalFare: b.totalFare || totalFare,
              peopleSharing: b.peopleSharing || peopleSharing,
              seatsBooked: b.seatsRequested || b.seatsBooked || 1,
              pricePerSeat: ride.pricePerSeat || ride.estimatedPerPersonCost || 0
            });
            await db.putUser({
              ...pax,
              ridesTaken: (pax.ridesTaken || 0) + 1,
              co2SavedKg: Number(((pax.co2SavedKg || 0) + paxEco.estimatedCo2SavedKg).toFixed(2)),
              moneySavedInr: (pax.moneySavedInr || 0) + paxSavings.moneySavedInr,
              updatedAt: now
            });
          }
        }
      }

      return ok({ message: `Trip marked as ${nextStatus}.`, trip: updatedTrip });
    }

    // PATCH /api/bookings/{id}/accept | /reject | /cancel
    if (method === "PATCH" && idParam) {
      const booking = await db.getBookingById(idParam);
      if (!booking) return notFound("Booking not found.");

      const action = path.endsWith("/accept")
        ? "ACCEPT"
        : path.endsWith("/reject")
        ? "REJECT"
        : path.endsWith("/cancel")
        ? "CANCEL"
        : null;

      if (!action) return badRequest("Unsupported booking action.");

      if (action === "ACCEPT" || action === "REJECT") {
        const profile = await db.getUserById(authUser.userId);
        if ((profile?.role || authUser.role) !== "DRIVER" || booking.driverId !== authUser.userId) {
          return forbidden("Only the ride's Driver can accept or reject this request.");
        }
        if (booking.status !== "PENDING") {
          return conflict(`Booking is already ${booking.status}.`);
        }

        if (action === "ACCEPT") {
          // Re-check seat availability & decrement atomically to prevent overbooking
          try {
            await db.reserveRideSeats(booking.rideId, booking.seatsRequested || 1);
          } catch (err) {
            if (err.name === "ConditionalCheckFailedException") {
              return conflict("Not enough seats remaining on this ride to accept this request.");
            }
            throw err;
          }

          const updated = await db.updateBookingStatus(idParam, "CONFIRMED");

          // Add confirmed passenger to Trip record
          const trip = await db.getTripByRideId(booking.rideId);
          if (trip) {
            const passengers = Array.isArray(trip.passengers) ? [...trip.passengers] : [];
            passengers.push({
              passengerId: booking.passengerId,
              passengerName: booking.passengerName,
              passengerRoll: booking.passengerRoll,
              seatsBooked: booking.seatsRequested || 1
            });
            await db.putTrip({ ...trip, passengers, updatedAt: new Date().toISOString() });
          }

          await sendNotification({
            userId: booking.passengerId,
            type: "BOOKING_ACCEPTED",
            title: "Ride Request Accepted!",
            message: `${booking.driverName} accepted your ${booking.seatsRequested} seat(s) for ${booking.pickup} -> ${booking.destination}.`,
            rideId: booking.rideId,
            bookingId: booking.bookingId
          });

          return ok({ message: "Booking accepted and seats reserved.", booking: updated });
        }

        const rejected = await db.updateBookingStatus(idParam, "REJECTED");
        await sendNotification({
          userId: booking.passengerId,
          type: "BOOKING_REJECTED",
          title: "Seat Request Declined",
          message: `Your request for ${booking.pickup} -> ${booking.destination} was declined.`,
          rideId: booking.rideId,
          bookingId: booking.bookingId
        });

        return ok({ message: "Booking request rejected.", booking: rejected });
      }

      // CANCEL by passenger owner
      if (booking.passengerId !== authUser.userId) {
        return forbidden("Only the passenger who created this request can cancel it.");
      }
      if (!["PENDING", "CONFIRMED"].includes(booking.status)) {
        return conflict(`Cannot cancel a booking with status ${booking.status}.`);
      }

      if (booking.status === "CONFIRMED") {
        await db.releaseRideSeats(booking.rideId, booking.seatsRequested || 1);
        const trip = await db.getTripByRideId(booking.rideId);
        if (trip && Array.isArray(trip.passengers)) {
          await db.putTrip({
            ...trip,
            passengers: trip.passengers.filter((p) => p.passengerId !== authUser.userId),
            updatedAt: new Date().toISOString()
          });
        }
      }

      const cancelled = await db.updateBookingStatus(idParam, "CANCELLED");
      await sendNotification({
        userId: booking.driverId,
        type: "BOOKING_CANCELLED",
        title: `Booking Cancelled by ${booking.passengerName}`,
        message: `${booking.passengerName} cancelled their ${booking.seatsRequested} seat request for ${booking.pickup} -> ${booking.destination}.`,
        rideId: booking.rideId,
        bookingId: booking.bookingId
      });

      return ok({ message: "Booking cancelled.", booking: cancelled });
    }

    return badRequest("Unsupported bookings endpoint.");
  } catch (err) {
    return serverError(err.message);
  }
};
