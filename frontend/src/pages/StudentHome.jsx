import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Leaf,
  Wallet,
  Clock,
  CheckCircle2,
  Rocket,
  Sparkles,
  ShieldCheck,
  Navigation,
  CreditCard,
  Repeat
} from "lucide-react";
import BookingCard from "../components/BookingCard";
import { authService } from "../services/authService";
import { bookingService } from "../services/bookingService";
import { formatDateTime } from "../assets/locations";

function computeBookingSavings(booking) {
  if (typeof booking?.estimatedSavingsInr === "number") {
    return Math.max(0, Math.round(booking.estimatedSavingsInr));
  }
  const seats = Math.max(1, Number(booking?.seatsRequested || booking?.seatsBooked || 1));
  const paid = Math.max(0, Number(booking?.estimatedContribution || 0));
  const people = Math.max(1, Number(booking?.peopleSharing || 2));
  const totalFare = Number(booking?.totalFare || 0) || Math.round((paid / seats) * people);
  return Math.max(0, totalFare - paid);
}

function computeBookingCo2(booking) {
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

export default function StudentHome({ user }) {
  const [liveUser, setLiveUser] = useState(user);
  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    try {
      const [bRes, tRes, pRes] = await Promise.all([
        bookingService.getMyBookings(),
        bookingService.getMyTrips(),
        authService.getProfile().catch(() => null)
      ]);
      setBookings(bRes.bookings || []);
      setTrips(tRes.trips || []);
      if (pRes?.user) {
        setLiveUser(pRes.user);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLiveUser(user);
  }, [user]);

  useEffect(() => {
    loadDashboard();
    function handleFocus() {
      loadDashboard();
    }
    window.addEventListener("focus", handleFocus);
    const timer = setInterval(handleFocus, 10000);
    return () => {
      window.removeEventListener("focus", handleFocus);
      clearInterval(timer);
    };
  }, []);

  const upcoming = bookings.filter((b) => b.status === "CONFIRMED");
  const pending = bookings.filter((b) => b.status === "PENDING");
  const completedTrips = trips.filter((t) => t.completionStatus === "COMPLETED");

  // Cumulative persisted savings + upcoming confirmed rides not yet marked COMPLETED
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
  const totalMoneySavedInr = (liveUser?.moneySavedInr || 0) + upcomingConfirmedSavings;
  const totalCo2SavedKg = Number(((liveUser?.co2SavedKg || 0) + upcomingConfirmedCo2).toFixed(2));

  return (
    <section className="page-section home-beige-page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Welcome back, {liveUser?.name || liveUser?.fullName}</h1>
            <p>Student / Passenger Dashboard • Verified @kiit.ac.in Member</p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <Link to="/student/find-ride" className="btn btn-primary btn-sm">
              Find Rides &amp; Live Map
            </Link>
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: "1.75rem" }}>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", color: "var(--sap-green-dark)", fontWeight: 700 }}>
              <span className="home-stat-icon"><Wallet size={17} /></span>
              <span>Estimated Money Saved</span>
            </div>
            <div className="home-stat-num">
              ₹{totalMoneySavedInr}
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)", marginTop: "0.25rem" }}>
              Full fare − your share (subtracted from solo fare) • accumulates every ride
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", color: "var(--sap-green-dark)", fontWeight: 700 }}>
              <span className="home-stat-icon"><Leaf size={17} /></span>
              <span>Carbon Footprint Saved</span>
            </div>
            <div className="home-stat-num">
              {totalCo2SavedKg} kg CO₂
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)", marginTop: "0.25rem" }}>
              Base 0.16 kg/km • Normal: 0.16 − 0.16÷riders • Auto: 0.16 − 0.16÷3 • EV: full 0.16/km
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", color: "var(--sap-green-dark)", fontWeight: 700 }}>
              <span className="home-stat-icon"><CheckCircle2 size={17} /></span>
              <span>Upcoming &amp; Pending</span>
            </div>
            <div className="home-stat-num">
              {upcoming.length} / {pending.length}
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)", marginTop: "0.25rem" }}>Confirmed rides / Pending requests</div>
          </div>
        </div>

        {/* Future Aspects of Organization & Upcoming Ride Features */}
        <div className="grid-2" style={{ marginBottom: "2rem" }}>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <Rocket size={19} color="#087f5b" />
              <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Future Aspects of the Organization</h2>
            </div>
            <p style={{ marginTop: 0, fontSize: "0.86rem", color: "var(--slate-600)" }}>
              Scaling KIIT ShareRide from a campus carpool pilot into a unified, sustainable student mobility network.
            </p>
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <div className="home-feature-tile" style={{ padding: "0.75rem", borderRadius: "10px" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--emerald-900)", fontSize: "0.9rem" }}>
                  <Leaf size={15} /> Zero-Emission Campus EV Shuttles
                </strong>
                <div style={{ fontSize: "0.81rem", color: "var(--slate-700)", marginTop: "0.2rem" }}>
                  Scheduled electric shuttle loops linking KP/QC hostels, Campus 15, Patia Square, and Master Canteen.
                </div>
              </div>
              <div className="home-feature-tile" style={{ padding: "0.75rem", borderRadius: "10px" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--slate-900)", fontSize: "0.9rem" }}>
                  <ShieldCheck size={15} color="#087f5b" /> Inter-University Verified Grid
                </strong>
                <div style={{ fontSize: "0.81rem", color: "var(--slate-700)", marginTop: "0.2rem" }}>
                  Extending verified `.ac.in` campus carpooling across Patia, Infocity, Bhubaneswar Airport, and Cuttack.
                </div>
              </div>
              <div className="home-feature-tile" style={{ padding: "0.75rem", borderRadius: "10px" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--slate-900)", fontSize: "0.9rem" }}>
                  <Wallet size={15} color="#087f5b" /> Green Mobility Reward Credits
                </strong>
                <div style={{ fontSize: "0.81rem", color: "var(--slate-700)", marginTop: "0.2rem" }}>
                  Cumulative fare savings and CO₂ milestones converted into student sustainability badges &amp; transport perks.
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <Sparkles size={19} color="#087f5b" />
              <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Upcoming Features for Rides</h2>
            </div>
            <p style={{ marginTop: 0, fontSize: "0.86rem", color: "var(--slate-600)" }}>
              Next-generation ride capabilities coming soon for verified KIIT student commuters.
            </p>
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <div className="home-feature-tile" style={{ padding: "0.75rem", borderRadius: "10px" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--slate-900)", fontSize: "0.9rem" }}>
                  <Navigation size={15} color="#087f5b" /> Live GPS Telemetry &amp; Pickup ETA
                </strong>
                <div style={{ fontSize: "0.81rem", color: "var(--slate-700)", marginTop: "0.2rem" }}>
                  Real-time driver turn-by-turn progress on Bhubaneswar corridors with instant 5-minute arrival alerts.
                </div>
              </div>
              <div className="home-feature-tile" style={{ padding: "0.75rem", borderRadius: "10px" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--slate-900)", fontSize: "0.9rem" }}>
                  <CreditCard size={15} color="#087f5b" /> One-Tap UPI Fair-Split Settlement
                </strong>
                <div style={{ fontSize: "0.81rem", color: "var(--slate-700)", marginTop: "0.2rem" }}>
                  Automatic equal split (`total fare ÷ riders`) settled transparently via UPI when trips complete.
                </div>
              </div>
              <div className="home-feature-tile" style={{ padding: "0.75rem", borderRadius: "10px" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--slate-900)", fontSize: "0.9rem" }}>
                  <Repeat size={15} color="#087f5b" /> Recurring Semester Commute Passes
                </strong>
                <div style={{ fontSize: "0.81rem", color: "var(--slate-700)", marginTop: "0.2rem" }}>
                  Set weekday morning &amp; evening hostel-to-campus schedules once and stay auto-matched with regular drivers.
                </div>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="card">Loading your dashboard activity...</div>
        ) : (
          <div className="grid-2">
            <div className="home-section-panel" style={{ padding: "1.2rem" }}>
              <h2 style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.45rem", marginTop: 0 }}>
                <CheckCircle2 size={18} color="#087f5b" /> Upcoming Bookings ({upcoming.length})
              </h2>
              {upcoming.length === 0 ? (
                <div className="home-feature-tile" style={{ padding: "0.9rem", borderRadius: "10px", color: "var(--slate-600)" }}>
                  No confirmed upcoming rides yet.{" "}
                  <Link to="/student/find-ride" style={{ color: "var(--sap-green-dark)", fontWeight: 700 }}>
                    Find a ride
                  </Link>
                </div>
              ) : (
                <div style={{ display: "grid", gap: "0.9rem" }}>
                  {upcoming.slice(0, 3).map((b) => (
                    <BookingCard key={b.bookingId} booking={b} role="passenger" />
                  ))}
                </div>
              )}
            </div>

            <div className="home-section-panel" style={{ padding: "1.2rem" }}>
              <h2 style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.45rem", marginTop: 0 }}>
                <Clock size={18} color="#b45309" /> Pending Booking Requests ({pending.length})
              </h2>
              {pending.length === 0 ? (
                <div className="home-feature-tile" style={{ padding: "0.9rem", borderRadius: "10px", color: "var(--slate-600)" }}>
                  No pending requests right now.
                </div>
              ) : (
                <div style={{ display: "grid", gap: "0.9rem" }}>
                  {pending.slice(0, 3).map((b) => (
                    <BookingCard key={b.bookingId} booking={b} role="passenger" />
                  ))}
                </div>
              )}

              <h2 style={{ fontSize: "1.15rem", marginTop: "1.5rem" }}>
                Recent Completed Trips ({completedTrips.length})
              </h2>
              {completedTrips.length === 0 ? (
                <div className="home-feature-tile" style={{ padding: "0.9rem", borderRadius: "10px", color: "var(--slate-600)" }}>
                  No completed shared trips yet.
                </div>
              ) : (
                <div style={{ display: "grid", gap: "0.75rem" }}>
                  {completedTrips.slice(0, 3).map((t) => (
                    <div key={t.tripId} className="card">
                      <strong>{t.pickup} → {t.destination}</strong>
                      <div style={{ fontSize: "0.82rem", color: "var(--slate-600)", marginTop: "0.25rem" }}>
                        {formatDateTime(t.departureTime)} • Est. {t.estimatedCo2SavedKg} kg CO₂ avoided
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
