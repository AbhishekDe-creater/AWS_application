export function computeBookingSavings(booking) {
  if (typeof booking?.estimatedSavingsInr === "number") {
    return Math.max(0, Math.round(booking.estimatedSavingsInr));
  }
  const seats = Math.max(1, Number(booking?.seatsRequested || booking?.seatsBooked || 1));
  const paid = Math.max(0, Number(booking?.estimatedContribution || 0));
  const people = Math.max(1, Number(booking?.peopleSharing || 2));
  const totalFare = Number(booking?.totalFare || 0) || Math.round((paid / seats) * people);
  return Math.max(0, totalFare - paid);
}

export function computeBookingCo2(booking) {
  if (typeof booking?.estimatedCo2SavedKg === "number") {
    return booking.estimatedCo2SavedKg;
  }
  const dist = Math.max(1, Number(booking?.distanceKm || 12));
  const type = String(booking?.vehicleType || "CAR").toUpperCase();
  const baseRate = 0.16;
  if (type === "EV") {
    return Number((dist * baseRate).toFixed(2));
  }
  if (type === "AUTO") {
    return Number((dist * (baseRate - baseRate / 3)).toFixed(2));
  }
  const people = Math.max(1, Number(booking?.peopleSharing || 2));
  return Number((dist * (baseRate - baseRate / people)).toFixed(2));
}

/**
 * Computes cumulative persisted student savings/CO2 plus upcoming CONFIRMED
 * bookings whose rides have not yet been marked COMPLETED.
 */
export function computeCumulativeStudentStats({ user, bookings = [], trips = [] }) {
  const upcoming = bookings.filter((b) => b.status === "CONFIRMED");
  const pending = bookings.filter((b) => b.status === "PENDING");
  const completedTrips = trips.filter((t) => t.completionStatus === "COMPLETED");
  const completedRideIds = new Set(completedTrips.map((t) => t.rideId));
  const upcomingConfirmedBookings = upcoming.filter((b) => !completedRideIds.has(b.rideId));

  const upcomingConfirmedSavings = upcomingConfirmedBookings.reduce(
    (sum, b) => sum + computeBookingSavings(b),
    0
  );
  const upcomingConfirmedCo2 = upcomingConfirmedBookings.reduce(
    (sum, b) => sum + computeBookingCo2(b),
    0
  );

  return {
    upcoming,
    pending,
    completedTrips,
    upcomingConfirmedBookings,
    totalMoneySavedInr: (user?.moneySavedInr || 0) + upcomingConfirmedSavings,
    totalCo2SavedKg: Number(((user?.co2SavedKg || 0) + upcomingConfirmedCo2).toFixed(2))
  };
}
