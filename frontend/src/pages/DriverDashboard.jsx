import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle, Car, Users, Clock, CheckCircle2, Wallet, MapPin, Radio } from "lucide-react";
import { rideService } from "../services/rideService";
import { bookingService } from "../services/bookingService";
import { authService } from "../services/authService";
import { KIIT_LOCATIONS, formatDateTime } from "../assets/locations";
import RideMap from "../components/RideMap";

function defaultLiveDeparture() {
  const d = new Date(Date.now() + 20 * 60 * 1000);
  return {
    date: d.toLocaleDateString("en-CA"),
    time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
  };
}

export default function DriverDashboard({ user }) {
  const [rides, setRides] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const initialTiming = (() => {
    if (user?.liveDepartureTime && !Number.isNaN(new Date(user.liveDepartureTime).getTime())) {
      const d = new Date(user.liveDepartureTime);
      return {
        date: d.toLocaleDateString("en-CA"),
        time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
      };
    }
    return defaultLiveDeparture();
  })();

  const initialVehicleType = String(user?.vehicle?.type || "CAR").toUpperCase();
  const [liveForm, setLiveForm] = useState({
    currentLocation: user?.currentLocation || "KIIT Campus 15",
    headingTo: user?.headingTo === "Nearby / On Request" ? "" : user?.headingTo || "",
    waypoints: Array.isArray(user?.liveWaypoints) ? user.liveWaypoints.join(", ") : "",
    vehicleType: initialVehicleType,
    availableSeats: Math.min(initialVehicleType === "AUTO" ? 3 : 4, user?.liveSeats || 3),
    estimatedPerPersonCost: user?.livePerPersonCost ?? 60,
    departureDate: initialTiming.date,
    departureTimeOnly: initialTiming.time
  });
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveMessage, setLiveMessage] = useState(null);

  async function loadDriverData() {
    try {
      const [rRes, bRes, tRes] = await Promise.all([
        rideService.getDriverRides(),
        bookingService.getDriverBookings(),
        bookingService.getMyTrips()
      ]);
      setRides(rRes.rides || []);
      setBookings(bRes.bookings || []);
      setTrips(tRes.trips || []);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDriverData();
  }, []);

  function applyTimeOffset(minutesAhead) {
    const d = new Date(Date.now() + minutesAhead * 60 * 1000);
    setLiveForm((p) => ({
      ...p,
      departureDate: d.toLocaleDateString("en-CA"),
      departureTimeOnly: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
    }));
  }

  async function handleGoActive(e) {
    e.preventDefault();
    setLiveBusy(true);
    setLiveMessage(null);
    try {
      const departureIso =
        liveForm.departureDate && liveForm.departureTimeOnly
          ? new Date(`${liveForm.departureDate}T${liveForm.departureTimeOnly}:00`).toISOString()
          : new Date(Date.now() + 15 * 60 * 1000).toISOString();

      const res = await authService.updateDriverLocation({
        isActive: true,
        currentLocation: liveForm.currentLocation,
        headingTo: liveForm.headingTo,
        waypoints: liveForm.waypoints,
        vehicleType: liveForm.vehicleType,
        availableSeats: Math.min(liveForm.vehicleType === "AUTO" ? 3 : 4, Number(liveForm.availableSeats) || 1),
        estimatedPerPersonCost: Number(liveForm.estimatedPerPersonCost),
        departureTime: departureIso
      });
      setLiveMessage({ type: "success", text: res.message });
      await loadDriverData();
    } catch (err) {
      setLiveMessage({ type: "error", text: err.message });
    } finally {
      setLiveBusy(false);
    }
  }

  async function handleGoOffline() {
    setLiveBusy(true);
    setLiveMessage(null);
    try {
      const res = await authService.updateDriverLocation({ isActive: false });
      setLiveMessage({ type: "success", text: res.message });
      await loadDriverData();
    } catch (err) {
      setLiveMessage({ type: "error", text: err.message });
    } finally {
      setLiveBusy(false);
    }
  }

  const activeRides = rides.filter((r) => ["OPEN", "FULL", "IN_PROGRESS"].includes(r.status));
  const pendingRequests = bookings.filter((b) => b.status === "PENDING");
  const confirmedBookings = bookings.filter((b) => b.status === "CONFIRMED");
  const completedTrips = trips.filter((t) => t.completionStatus === "COMPLETED");

  const totalSharedSeats = confirmedBookings.reduce((sum, b) => sum + (b.seatsRequested || 1), 0);
  const estimatedContributions = confirmedBookings.reduce(
    (sum, b) => sum + (b.estimatedContribution || 0),
    0
  );

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Driver Dashboard — {user?.name || user?.fullName}</h1>
            <p>
              Verified Ride Provider • {user?.vehicle?.model || "Vehicle Registered"}{" "}
              {user?.vehicle?.plateNumber ? `(${user.vehicle.plateNumber})` : ""}
            </p>
          </div>
          <Link to="/driver/create-ride" className="btn btn-primary">
            <PlusCircle size={17} /> Create Scheduled Ride
          </Link>
        </div>

        {/* Live Driver Location & Availability Panel */}
        <div
          className="card"
          style={{
            marginBottom: "1.5rem",
            borderColor: user?.isActive ? "var(--emerald-500)" : "var(--slate-200)",
            background: user?.isActive ? "var(--emerald-50)" : "#fff"
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Radio size={18} color={user?.isActive ? "#059669" : "#64748b"} />
                Live Driver Location & Availability
              </h2>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.85rem", color: "var(--slate-600)" }}>
                Set your current campus location so nearby students around that place can see and book you.
              </p>
            </div>

            {user?.isActive ? (
              <span className="badge badge-green">ACTIVE at {user.currentLocation}</span>
            ) : (
              <span className="badge badge-slate">OFFLINE (Hidden from students)</span>
            )}
          </div>

          {liveMessage && (
            <div className={`alert ${liveMessage.type === "error" ? "alert-error" : "alert-success"}`}>
              {liveMessage.text}
            </div>
          )}

          <form onSubmit={handleGoActive}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "0.75rem",
                alignItems: "end"
              }}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="driver-current-loc">
                  <MapPin size={13} /> Your Current Location
                </label>
                <input
                  id="driver-current-loc"
                  list="driver-live-locations"
                  required
                  className="input"
                  placeholder="e.g. KIIT Campus 15"
                  value={liveForm.currentLocation}
                  onChange={(e) => setLiveForm((p) => ({ ...p, currentLocation: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="driver-heading-to">Destination</label>
                <input
                  id="driver-heading-to"
                  list="driver-live-locations"
                  className="input"
                  placeholder="e.g. Bhubaneswar Airport"
                  value={liveForm.headingTo}
                  onChange={(e) => setLiveForm((p) => ({ ...p, headingTo: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="driver-live-waypoints">Sub-Stops Before Destination</label>
                <input
                  id="driver-live-waypoints"
                  className="input"
                  placeholder="e.g. Patia Square, Jaydev Vihar"
                  value={liveForm.waypoints}
                  onChange={(e) => setLiveForm((p) => ({ ...p, waypoints: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="driver-live-vtype">Vehicle Type</label>
                <select
                  id="driver-live-vtype"
                  className="select"
                  value={liveForm.vehicleType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setLiveForm((p) => ({
                      ...p,
                      vehicleType: nextType,
                      availableSeats:
                        nextType === "AUTO" ? Math.min(3, Number(p.availableSeats) || 3) : p.availableSeats
                    }));
                  }}
                >
                  <option value="CAR">Normal Car</option>
                  <option value="EV">EV Vehicle ⚡</option>
                  <option value="AUTO">Auto-Rickshaw (Max 3)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="driver-live-seats">
                  Available Seats {liveForm.vehicleType === "AUTO" ? "(Max 3)" : "(Max 4)"}
                </label>
                <input
                  id="driver-live-seats"
                  type="number"
                  min={1}
                  max={liveForm.vehicleType === "AUTO" ? 3 : 4}
                  className="input"
                  value={liveForm.availableSeats}
                  onChange={(e) => {
                    const maxAllowed = liveForm.vehicleType === "AUTO" ? 3 : 4;
                    setLiveForm((p) => ({
                      ...p,
                      availableSeats: Math.min(maxAllowed, Math.max(1, Number(e.target.value) || 1))
                    }));
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="driver-live-cost">Est. ₹ / Seat</label>
                <input
                  id="driver-live-cost"
                  type="number"
                  min={0}
                  max={2000}
                  className="input"
                  value={liveForm.estimatedPerPersonCost}
                  onChange={(e) => setLiveForm((p) => ({ ...p, estimatedPerPersonCost: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="driver-live-date">Departure Date</label>
                <input
                  id="driver-live-date"
                  type="date"
                  className="input"
                  value={liveForm.departureDate}
                  onChange={(e) => setLiveForm((p) => ({ ...p, departureDate: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="driver-live-time">
                  Departure Time
                  <span style={{ marginLeft: "0.4rem", fontWeight: 600 }}>
                    <button type="button" className="swap-btn" style={{ padding: "1px 5px", marginRight: "3px" }} onClick={() => applyTimeOffset(15)}>+15m</button>
                    <button type="button" className="swap-btn" style={{ padding: "1px 5px", marginRight: "3px" }} onClick={() => applyTimeOffset(30)}>+30m</button>
                    <button type="button" className="swap-btn" style={{ padding: "1px 5px" }} onClick={() => applyTimeOffset(60)}>+1h</button>
                  </span>
                </label>
                <input
                  id="driver-live-time"
                  type="time"
                  className="input"
                  value={liveForm.departureTimeOnly}
                  onChange={(e) => setLiveForm((p) => ({ ...p, departureTimeOnly: e.target.value }))}
                />
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button type="submit" className="btn btn-primary" disabled={liveBusy} style={{ height: "42px" }}>
                  {user?.isActive ? "Update Location" : "Go Active & Share Location"}
                </button>
                {user?.isActive && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={liveBusy}
                    onClick={handleGoOffline}
                    style={{ height: "42px" }}
                  >
                    Go Offline
                  </button>
                )}
              </div>
            </div>
          </form>

          <datalist id="driver-live-locations">
            {KIIT_LOCATIONS.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>

          <div style={{ marginTop: "1rem" }}>
            <RideMap
              pickup={liveForm.currentLocation}
              destination={liveForm.headingTo}
              waypoints={liveForm.waypoints}
              rides={activeRides}
              onPickLocation={(kind, loc) =>
                setLiveForm((p) => ({
                  ...p,
                  [kind === "pickup" ? "currentLocation" : "headingTo"]: loc
                }))
              }
              title="Live Broadcast & Active Route Map"
              subtitle="Preview your live pickup zone & sub-stops; click pins to update location"
              height={280}
            />
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: "1.5rem" }}>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Car size={18} /> Active Rides
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>{activeRides.length}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)" }}>
              {completedTrips.length} completed trips
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--amber-700)", fontWeight: 700 }}>
              <Clock size={18} /> Pending / Confirmed
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>
              {pendingRequests.length} / {confirmedBookings.length}
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)" }}>
              {totalSharedSeats} total shared seats confirmed
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Wallet size={18} /> Est. Cost Contributions
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>
              ₹{estimatedContributions}
            </div>
            <div style={{ fontSize: "0.74rem", color: "var(--slate-600)" }}>
              Informational estimate only (no payment processing)
            </div>
          </div>
        </div>

        {loading ? (
          <div className="card">Loading driver dashboard...</div>
        ) : (
          <div className="grid-2">
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <Users size={18} color="#059669" /> Pending Passenger Requests ({pendingRequests.length})
                </h3>
                <Link to="/driver/requests" className="btn btn-secondary btn-sm">
                  Review All
                </Link>
              </div>
              {pendingRequests.length === 0 ? (
                <p style={{ color: "var(--slate-600)", marginBottom: 0 }}>No pending seat requests.</p>
              ) : (
                <div style={{ display: "grid", gap: "0.65rem" }}>
                  {pendingRequests.slice(0, 4).map((b) => (
                    <div key={b.bookingId} style={{ padding: "0.65rem", background: "var(--slate-50)", borderRadius: "10px" }}>
                      <strong>{b.passengerName}</strong> requested {b.seatsRequested} seat(s)
                      <div style={{ fontSize: "0.82rem", color: "var(--slate-600)" }}>
                        {b.pickup} → {b.destination} • {formatDateTime(b.departureTime)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <CheckCircle2 size={18} color="#059669" /> Active & Scheduled Rides ({activeRides.length})
                </h3>
                <Link to="/driver/manage-rides" className="btn btn-secondary btn-sm">
                  Manage Rides
                </Link>
              </div>
              {activeRides.length === 0 ? (
                <p style={{ color: "var(--slate-600)", marginBottom: 0 }}>
                  You have no active rides. Go Active above or{" "}
                  <Link to="/driver/create-ride" style={{ color: "var(--emerald-700)", fontWeight: 600 }}>
                    Create a scheduled ride
                  </Link>
                  .
                </p>
              ) : (
                <div style={{ display: "grid", gap: "0.65rem" }}>
                  {activeRides.slice(0, 4).map((r) => (
                    <div key={r.rideId} style={{ padding: "0.65rem", background: "var(--slate-50)", borderRadius: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <strong>{r.pickup || r.origin} → {r.destination}</strong>
                        <span className="badge badge-green">{r.availableSeats}/{r.totalSeats} open</span>
                      </div>
                      <div style={{ fontSize: "0.82rem", color: "var(--slate-600)" }}>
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
