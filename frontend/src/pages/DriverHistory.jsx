import { useEffect, useState } from "react";
import { Users, Wallet, CheckCircle2 } from "lucide-react";
import { authService } from "../services/authService";
import { rideService } from "../services/rideService";
import { bookingService } from "../services/bookingService";
import { formatDateTime } from "../assets/locations";

export default function DriverHistory() {
  const [driverProfile, setDriverProfile] = useState(null);
  const [rides, setRides] = useState([]);
  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      authService.getProfile().catch(() => null),
      rideService.getDriverRides(),
      bookingService.getMyTrips(),
      bookingService.getDriverBookings().catch(() => ({ bookings: [] }))
    ])
      .then(([pRes, rRes, tRes, bRes]) => {
        if (pRes?.user) setDriverProfile(pRes.user);
        setRides(rRes.rides || []);
        setTrips(tRes.trips || []);
        setBookings(bRes.bookings || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const completedTrips = trips.filter((t) => t.completionStatus === "COMPLETED");
  const cancelledRides = rides.filter((r) => r.status === "CANCELLED");

  const completedTripPassengers = completedTrips.reduce((sum, t) => sum + (t.totalPassengers || 0), 0);
  const completedTripFare = completedTrips.reduce((sum, t) => sum + Number(t.fareEarnedInr || 0), 0);

  // Cumulative totals persisted across past & future trips without double-counting
  const totalPassengersDriven = Math.max(driverProfile?.passengersTransported || 0, completedTripPassengers);
  const totalMoneyEarned = Math.max(driverProfile?.moneyEarnedInr || 0, completedTripFare);

  const completedRideIds = new Set(completedTrips.map((t) => t.rideId));
  const upcomingConfirmed = bookings.filter(
    (b) => b.status === "CONFIRMED" && !completedRideIds.has(b.rideId)
  );
  const upcomingConfirmedSeats = upcomingConfirmed.reduce((sum, b) => sum + (b.seatsRequested || 1), 0);
  const upcomingConfirmedFare = upcomingConfirmed.reduce(
    (sum, b) => sum + Number(b.estimatedContribution || 0),
    0
  );

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Driver Trip History &amp; Earnings</h1>
            <p>Track cumulative passengers driven and fare money collected across your rides</p>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: "1.5rem" }}>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Users size={18} /> Passengers Transported
            </div>
            <div style={{ fontSize: "1.85rem", fontWeight: 800, marginTop: "0.35rem" }}>
              {totalPassengersDriven}
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--slate-600)", marginTop: "0.2rem" }}>
              People driven till now across {completedTrips.length} completed trips
              {upcomingConfirmedSeats > 0 ? ` • ${upcomingConfirmedSeats} confirmed upcoming` : ""}
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Wallet size={18} /> Money Earned
            </div>
            <div style={{ fontSize: "1.85rem", fontWeight: 800, marginTop: "0.35rem" }}>
              ₹{totalMoneyEarned}
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--slate-600)", marginTop: "0.2rem" }}>
              Fare collected across all rides (adds with each completed trip)
              {upcomingConfirmedFare > 0 ? ` • +₹${upcomingConfirmedFare} confirmed upcoming` : ""}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="card">Loading trip history...</div>
        ) : (
          <div className="grid-2">
            <div>
              <h2 style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <CheckCircle2 size={18} color="#087f5b" /> Completed Rides ({completedTrips.length})
              </h2>
              {completedTrips.length === 0 ? (
                <div className="card" style={{ color: "var(--slate-600)" }}>No completed trips yet.</div>
              ) : (
                <div style={{ display: "grid", gap: "0.8rem" }}>
                  {completedTrips.map((t) => (
                    <div key={t.tripId} className="card">
                      <strong>{t.pickup} → {t.destination}</strong>
                      <div style={{ fontSize: "0.84rem", color: "var(--slate-600)", marginTop: "0.25rem" }}>
                        {formatDateTime(t.departureTime)} • {t.totalPassengers || 0} passenger(s) • ₹{t.fareEarnedInr ?? 0} fare earned
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 style={{ fontSize: "1.15rem" }}>Cancelled Rides ({cancelledRides.length})</h2>
              {cancelledRides.length === 0 ? (
                <div className="card" style={{ color: "var(--slate-600)" }}>No cancelled rides.</div>
              ) : (
                <div style={{ display: "grid", gap: "0.8rem" }}>
                  {cancelledRides.map((r) => (
                    <div key={r.rideId} className="card">
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <strong>{r.pickup || r.origin} → {r.destination}</strong>
                        <span className="badge badge-rose">CANCELLED</span>
                      </div>
                      <div style={{ fontSize: "0.84rem", color: "var(--slate-600)", marginTop: "0.25rem" }}>
                        {formatDateTime(r.departureTime)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
