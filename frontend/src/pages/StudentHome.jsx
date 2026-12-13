import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Leaf, Wallet, Clock, CheckCircle2, Compass, Radio, MapPin } from "lucide-react";
import SearchBar from "../components/SearchBar";
import RideCard from "../components/RideCard";
import BookingCard from "../components/BookingCard";
import RideMap from "../components/RideMap";
import { bookingService } from "../services/bookingService";
import { rideService } from "../services/rideService";
import { KIIT_LOCATIONS, formatDateTime } from "../assets/locations";

export default function StudentHome({ user }) {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [nearbyDrivers, setNearbyDrivers] = useState([]);
  const [studentLocation, setStudentLocation] = useState("KIIT Campus 15");
  const [searchedLocation, setSearchedLocation] = useState("KIIT Campus 15");
  const [selectedDriverRideId, setSelectedDriverRideId] = useState(null);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadNearbyDrivers(loc = studentLocation) {
    try {
      const res = await rideService.getActiveDrivers({ location: loc });
      setNearbyDrivers(res.drivers || []);
    } catch {
      setNearbyDrivers([]);
    }
  }

  async function loadDashboard() {
    try {
      const [bRes, tRes] = await Promise.all([
        bookingService.getMyBookings(),
        bookingService.getMyTrips()
      ]);
      setBookings(bRes.bookings || []);
      setTrips(tRes.trips || []);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    loadNearbyDrivers(searchedLocation);
    function handleFocus() {
      loadDashboard();
      loadNearbyDrivers(searchedLocation);
    }
    window.addEventListener("focus", handleFocus);
    const timer = setInterval(handleFocus, 10000);
    return () => {
      window.removeEventListener("focus", handleFocus);
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchedLocation]);

  function handleSearch(filters) {
    const params = new URLSearchParams();
    if (filters.pickup) params.set("pickup", filters.pickup);
    if (filters.destination) params.set("destination", filters.destination);
    if (filters.departureDate) params.set("departureDate", filters.departureDate);
    if (filters.preferredTime) params.set("preferredTime", filters.preferredTime);
    if (filters.flexibleMinutes) params.set("flexibleMinutes", String(filters.flexibleMinutes));
    if (filters.seats) params.set("seats", String(filters.seats));
    navigate(`/student/find-ride?${params.toString()}`);
  }

  async function handleBookNearby(payload) {
    setBookingBusy(true);
    setFeedback(null);
    try {
      const res = await bookingService.requestSeat(payload);
      setNearbyDrivers((prev) =>
        prev.map((r) =>
          r.rideId === payload.rideId
            ? { ...r, myBookingStatus: res.booking?.status || "PENDING", myBookingId: res.booking?.bookingId }
            : r
        )
      );
      setFeedback({ type: "success", message: res.message });
      await Promise.all([loadDashboard(), loadNearbyDrivers(studentLocation)]);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBookingBusy(false);
    }
  }

  const upcoming = bookings.filter((b) => b.status === "CONFIRMED");
  const pending = bookings.filter((b) => b.status === "PENDING");
  const completedTrips = trips.filter((t) => t.completionStatus === "COMPLETED");

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Welcome back, {user?.name || user?.fullName}</h1>
            <p>Student / Passenger Dashboard • Verified @kiit.ac.in Member</p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <Link to="/student/find-ride" className="btn btn-primary btn-sm">
              Open Live Ride Map
            </Link>
            <Link to="/student/travel-board" className="btn btn-secondary btn-sm">
              <Compass size={16} /> Term Break Travel Board
            </Link>
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: "1.5rem" }}>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-600)", fontWeight: 700 }}>
              <Wallet size={18} /> Estimated Money Saved
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>
              ₹{user?.moneySavedInr || 0}
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)" }}>Informational estimate vs solo commute</div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-600)", fontWeight: 700 }}>
              <Leaf size={18} /> Carbon Footprint Saved
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>
              {user?.co2SavedKg || 0} kg CO₂
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)" }}>Estimated using 0.192 kg CO₂/km factor</div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-600)", fontWeight: 700 }}>
              <CheckCircle2 size={18} /> Upcoming & Pending
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>
              {upcoming.length} / {pending.length}
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)" }}>Confirmed rides / Pending requests</div>
          </div>
        </div>

        {/* Live Active Drivers Near Student's Location + Map */}
        <div className="card" style={{ marginBottom: "1.75rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
              marginBottom: "1rem"
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: "1.18rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Radio size={18} color="#087f5b" /> Active Drivers Around Your Location
              </h2>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.84rem", color: "var(--slate-600)" }}>
                Verified drivers currently online near your campus pickup hub appear live on the map and below.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchedLocation(studentLocation);
                loadNearbyDrivers(studentLocation);
              }}
              style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}
            >
              <MapPin size={16} color="#087f5b" />
              <input
                list="student-home-locs"
                className="input"
                style={{ width: "210px" }}
                placeholder="Your location..."
                value={studentLocation}
                onChange={(e) => setStudentLocation(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Refresh Nearby
              </button>
              <datalist id="student-home-locs">
                {KIIT_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </form>
          </div>

          {feedback && (
            <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-success"}`}>
              {feedback.message}
            </div>
          )}

          <div style={{ marginBottom: "1.1rem" }}>
            <RideMap
              pickup={searchedLocation}
              rides={nearbyDrivers}
              selectedRideId={selectedDriverRideId}
              onSelectRide={(ride) => setSelectedDriverRideId(ride.rideId)}
              onPickLocation={(kind, loc) => {
                if (kind === "pickup") {
                  setStudentLocation(loc);
                  setSearchedLocation(loc);
                  loadNearbyDrivers(loc);
                }
              }}
              title="Live Campus Driver Radar"
              subtitle={`Active verified drivers near ${searchedLocation || "KIIT Campus"}`}
              height={320}
            />
          </div>

          {nearbyDrivers.length === 0 ? (
            <div style={{ padding: "0.85rem", background: "var(--slate-50)", borderRadius: "10px", color: "var(--slate-600)", fontSize: "0.9rem" }}>
              No drivers are currently active around <strong>{studentLocation || "this area"}</strong>.
              When a verified driver goes active near here, they will appear immediately on the radar and here.
            </div>
          ) : (
            <div className="grid-2">
              {nearbyDrivers.map((ride) => (
                <RideCard
                  key={ride.rideId}
                  ride={ride}
                  isSelected={selectedDriverRideId === ride.rideId}
                  onPreviewMap={(r) => setSelectedDriverRideId(r.rideId)}
                  isOwnRide={user?.userId === ride.driverId}
                  isBooking={bookingBusy}
                  onBook={handleBookNearby}
                />
              ))}
            </div>
          )}
        </div>

        <div style={{ marginBottom: "2rem" }}>
          <h2 style={{ fontSize: "1.15rem", marginBottom: "0.65rem" }}>Search Scheduled & Live Rides</h2>
          <SearchBar onSearch={handleSearch} buttonLabel="Smart Match" />
        </div>

        {loading ? (
          <div className="card">Loading your dashboard activity...</div>
        ) : (
          <div className="grid-2">
            <div>
              <h2 style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <CheckCircle2 size={18} color="#087f5b" /> Upcoming Bookings ({upcoming.length})
              </h2>
              {upcoming.length === 0 ? (
                <div className="card" style={{ color: "var(--slate-600)" }}>
                  No confirmed upcoming rides yet.{" "}
                  <Link to="/student/find-ride" style={{ color: "var(--emerald-600)", fontWeight: 600 }}>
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

            <div>
              <h2 style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Clock size={18} color="#b45309" /> Pending Booking Requests ({pending.length})
              </h2>
              {pending.length === 0 ? (
                <div className="card" style={{ color: "var(--slate-600)" }}>No pending requests right now.</div>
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
                <div className="card" style={{ color: "var(--slate-600)" }}>No completed shared trips yet.</div>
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
