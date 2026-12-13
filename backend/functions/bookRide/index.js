const crypto = require("crypto");
const db = require("../../shared/db");
const { getAuthUser } = require("../../shared/auth");
const { calculateSharedRideSavings, calculateCarbonAndFuelSavings, estimateRouteDistanceKm } = require("../../shared/calculators");
const { sendNotification } = require("../../shared/notifier");
const {
  created,
  badRequest,
  unauthorized,
  notFound,
  conflict,
  serverError,
  parseBody
} = require("../../shared/response");

exports.handler = async (event) => {
  try {
    const authUser = getAuthUser(event);
    if (!authUser) {
      return unauthorized("Please sign in to request a seat.");
    }

    const body = parseBody(event);
    const rideId = (body.rideId || "").trim();
    const seatsRequested = Number(body.seatsRequested ?? body.seatsBooked ?? 1);

    if (!rideId) {
      return badRequest("rideId is required.");
    }
    if (!Number.isInteger(seatsRequested) || seatsRequested < 1 || seatsRequested > 4) {
      return badRequest("seatsRequested must be an integer between 1 and 4.");
    }

    const ride = await db.getRideById(rideId);
    if (!ride) {
      return notFound("Ride not found.");
    }
    if (ride.driverId === authUser.userId) {
      return badRequest("Drivers cannot book seats on their own rides.");
    }
    if (ride.status !== "OPEN" || ride.availableSeats < seatsRequested) {
      return conflict("Not enough available seats on this ride.");
    }

    // Prevent duplicate active request by same passenger
    const existing = await db.listBookingsByRide(rideId);
    const duplicate = existing.find(
      (b) =>
        b.passengerId === authUser.userId &&
        (b.status === "PENDING" || b.status === "CONFIRMED")
    );
    if (duplicate) {
      return conflict("You already have an active booking or pending request for this ride.");
    }

    const passengerProfile = await db.getUserById(authUser.userId);
    const now = new Date().toISOString();
    const perPerson = Number(ride.estimatedPerPersonCost || ride.pricePerSeat || 0);
    const vehicleType = String(ride.vehicleType || "CAR").toUpperCase();
    const peopleSharing =
      vehicleType === "AUTO" ? 3 : ride.totalSeats > 1 ? ride.totalSeats : 2;
    const distanceKm = ride.distanceKm || estimateRouteDistanceKm(ride.pickup || ride.origin, ride.destination);
    const totalFare = Number(ride.estimatedCost || 0) || perPerson * peopleSharing;
    const savingsInfo = calculateSharedRideSavings({
      totalFare,
      peopleSharing,
      seatsBooked: seatsRequested,
      pricePerSeat: perPerson
    });
    const ecoInfo = calculateCarbonAndFuelSavings({
      distanceKm,
      sharedPassengers: seatsRequested,
      vehicleType,
      peopleTravelling: peopleSharing
    });

    const booking = {
      bookingId: `bkg-${crypto.randomUUID().slice(0, 8)}`,
      rideId: ride.rideId,
      driverId: ride.driverId,
      driverName: ride.driverName,
      driverPhone: ride.driverPhone || "",
      passengerId: authUser.userId,
      passengerName: passengerProfile?.name || passengerProfile?.fullName || authUser.name,
      passengerRoll: passengerProfile?.rollNumber || authUser.rollNumber || "",
      passengerDepartment: passengerProfile?.department || "",
      passengerVerified: Boolean(passengerProfile?.verified ?? true),
      passengerPhone: passengerProfile?.phone || authUser.phone || "",
      pickup: ride.pickup || ride.origin,
      origin: ride.pickup || ride.origin,
      destination: ride.destination,
      departureTime: ride.departureTime,
      preferredPickupTime: (body.preferredPickupTime || "").trim(),
      pickupPoint: (body.pickupPoint || ride.pickup || ride.origin).trim(),
      passengerNote: (body.passengerNote || "").trim(),
      vehicleType,
      distanceKm,
      seatsRequested,
      seatsBooked: seatsRequested,
      totalFare: savingsInfo.totalFare,
      peopleSharing: savingsInfo.peopleSharing,
      perPersonShare: savingsInfo.perPersonShare,
      estimatedContribution: savingsInfo.amountPaid,
      estimatedSavingsInr: savingsInfo.moneySavedInr,
      estimatedCo2SavedKg: ecoInfo.estimatedCo2SavedKg,
      status: "PENDING",
      createdAt: now,
      updatedAt: now
    };

    await db.putBooking(booking);

    // Notify driver via Amazon SES / SNS
    await sendNotification({
      userId: ride.driverId,
      type: "BOOKING_REQUEST",
      title: `New Seat Request from ${booking.passengerName}`,
      message: `${booking.passengerName} requested ${seatsRequested} seat(s) for ${booking.pickup} -> ${booking.destination}.`,
      rideId: ride.rideId,
      bookingId: booking.bookingId
    });

    const { driverPhone, ...passengerSafeBooking } = booking;
    return created({
      message: "Seat request sent! The driver will review and respond shortly.",
      booking: passengerSafeBooking
    });
  } catch (err) {
    if (err.message === "Invalid JSON request body") {
      return badRequest(err.message);
    }
    return serverError(err.message);
  }
};
