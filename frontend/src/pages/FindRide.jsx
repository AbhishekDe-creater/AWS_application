import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpDown, Search } from "lucide-react";
import RideCard from "../components/RideCard";
import RideMap from "../components/RideMap";
import { rideService } from "../services/rideService";
import { bookingService } from "../services/bookingService";
import { KIIT_LOCATIONS } from "../assets/locations";

export default function FindRide({ user }) {
  const [searchParams] = useSearchParams();
  const [rides, setRides] = useState([]);
  const [vehicleType, setVehicleType] = useState("ALL");
  const [selectedRideId, setSelectedRideId] = useState(null);
  const [filters, setFilters] = useState(() => ({
    pickup: searchParams.get("pickup") || searchParams.get("origin") || "",
    destination: searchParams.get("destination") || "",
    departureDate: searchParams.get("departureDate") || "",
    preferredTime: searchParams.get("preferredTime") || "",
    flexibleMinutes: Number(searchParams.get("flexibleMinutes") || 120),
    seats: Number(searchParams.get("seats") || 1)
  }));
  const [loading, setLoading] = useState(true);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [toast, setToast] = useState("");
  const resultsRef = useRef(null);
  const mapRef = useRef(null);

  async function runSearch(nextFilters = filters, nextVehicleType = vehicleType) {
    setFilters(nextFilters);
    setLoading(true);
    setFeedback(null);
    try {
      const res = await rideService.matchRides({ ...nextFilters, vehicleType: nextVehicleType });
      const matched = res.rides || [];
      setRides(matched);
      if (matched.length > 0 && !matched.some((r) => r.rideId === selectedRideId)) {
        setSelectedRideId(null);
      }
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runSearch(filters, vehicleType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleType]);

  // Refresh ride booking statuses live
  useEffect(() => {
    function handleFocus() {
      rideService
        .matchRides({ ...filters, vehicleType })
        .then((res) => setRides(res.rides || []))
        .catch(() => {});
    }
    window.addEventListener("focus", handleFocus);
    const timer = setInterval(handleFocus, 10000);
    return () => {
      window.removeEventListener("focus", handleFocus);
      clearInterval(timer);
    };
  }, [filters, vehicleType]);

  function handleSwapLocations() {
    setSelectedRideId(null);
    setFilters((prev) => ({
      ...prev,
      pickup: prev.destination,
      destination: prev.pickup
    }));
  }

  function handlePickFromMap(kind, locationName) {
    setSelectedRideId(null);
    setFilters((prev) => ({
      ...prev,
      [kind === "pickup" ? "pickup" : "destination"]: locationName
    }));
  }

  function handlePreviewOnMap(ride) {
    setSelectedRideId((prev) => (prev === ride.rideId ? null : ride.rideId));
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleBook(payload) {
    setBookingBusy(true);
    setFeedback(null);
    try {
      const res = await bookingService.requestSeat(payload);
      setRides((prev) =>
        prev.map((r) =>
          r.rideId === payload.rideId
            ? { ...r, myBookingStatus: res.booking?.status || "PENDING", myBookingId: res.booking?.bookingId }
            : r
        )
      );
      setSelectedRideId(payload.rideId);
      setFeedback({ type: "success", message: res.message });
      setToast("Booking request sent. Your shared route is highlighted on the map.");
      setTimeout(() => setToast(""), 4200);
      await runSearch(filters, vehicleType);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBookingBusy(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    setSelectedRideId(null);
    runSearch(filters, vehicleType);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="eyebrow">KIIT • Bhubaneswar mobility network</div>
        <div className="find-heading">
          <div>
            <h1>Find your ride.</h1>
            <p>Share the journey, split the fare, and preview live campus & city routes on the map.</p>
          </div>
          <div className="live-pill">● Live ride matching ({rides.length} available)</div>
        </div>

        <div className="planner-layout">
          <form className="planner-panel" onSubmit={handleFormSubmit}>
            <h2>Plan your journey</h2>
            <p className="planner-sub">
              Tell us where you're going. We match active drivers and scheduled rides along your corridor.
            </p>

            <div className="form-grid" style={{ gap: "0.85rem" }}>
              <div className="form-group">
                <label className="form-label" htmlFor="find-pickup">Pickup location</label>
                <input
                  id="find-pickup"
                  list="find-ride-places"
                  className="input"
                  placeholder="Choose pickup point (e.g. KIIT Campus 15)"
                  value={filters.pickup}
                  onChange={(e) => {
                    setSelectedRideId(null);
                    setFilters((p) => ({ ...p, pickup: e.target.value }));
                  }}
                />
              </div>

              <div className="swap-row">
                <button type="button" className="swap-btn" onClick={handleSwapLocations}>
                  <ArrowUpDown size={13} /> Swap locations
                </button>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="find-destination">Destination</label>
                <input
                  id="find-destination"
                  list="find-ride-places"
                  className="input"
                  placeholder="Where to? (e.g. Bhubaneswar Airport)"
                  value={filters.destination}
                  onChange={(e) => {
                    setSelectedRideId(null);
                    setFilters((p) => ({ ...p, destination: e.target.value }));
                  }}
                />
              </div>

              <div className="form-grid form-grid-2" style={{ gap: "0.65rem" }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="find-date">Travel date</label>
                  <input
                    id="find-date"
                    type="date"
                    className="input"
                    value={filters.departureDate}
                    onChange={(e) => setFilters((p) => ({ ...p, departureDate: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="find-time">Preferred time</label>
                  <input
                    id="find-time"
                    type="time"
                    className="input"
                    value={filters.preferredTime}
                    onChange={(e) => setFilters((p) => ({ ...p, preferredTime: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-grid form-grid-2" style={{ gap: "0.65rem" }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="find-seats">Seats needed</label>
                  <select
                    id="find-seats"
                    className="select"
                    value={filters.seats}
                    onChange={(e) => setFilters((p) => ({ ...p, seats: Number(e.target.value) }))}
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} seat{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="find-flex">Flexibility</label>
                  <select
                    id="find-flex"
                    className="select"
                    value={filters.flexibleMinutes}
                    onChange={(e) => setFilters((p) => ({ ...p, flexibleMinutes: Number(e.target.value) }))}
                  >
                    <option value={30}>± 30 mins</option>
                    <option value={60}>± 1 hour</option>
                    <option value={120}>± 2 hours</option>
                    <option value={240}>± 4 hours</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="find-vehicle">Vehicle preference</label>
                <select
                  id="find-vehicle"
                  aria-label="Filter by vehicle type"
                  className="select"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                >
                  <option value="ALL">Any vehicle</option>
                  <option value="CAR">Cars Only</option>
                  <option value="CAB_SPLIT">Cab Splits</option>
                  <option value="BIKE">Two-Wheelers</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "0.82rem" }}>
                <Search size={16} /> Find shared rides →
              </button>
            </div>

            <p style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: "0.85rem", marginBottom: 0 }}>
              40/30/30 smart matching scores destination/sub-stop overlap, pickup proximity, and departure-time fit. Click any map pin to set pickup or destination.
            </p>

            <datalist id="find-ride-places">
              {KIIT_LOCATIONS.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </form>

          <div ref={mapRef}>
            <RideMap
              pickup={filters.pickup}
              destination={filters.destination}
              rides={rides}
              selectedRideId={selectedRideId}
              onSelectRide={(ride) => setSelectedRideId(ride.rideId)}
              onPickLocation={handlePickFromMap}
              height={500}
            />
          </div>
        </div>

        <div ref={resultsRef} style={{ marginTop: "1.85rem" }}>
          {feedback && (
            <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-success"}`}>
              {feedback.message}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem",
              marginBottom: "1rem"
            }}
          >
            <h2 style={{ fontSize: "1.25rem", margin: 0 }}>Best matches for your route</h2>
            <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
              {rides.length} ride{rides.length === 1 ? "" : "s"} found • sorted by shared-route fit
            </span>
          </div>

          {loading ? (
            <div className="card">Searching active drivers & matching routes...</div>
          ) : rides.length === 0 ? (
            <div className="card">
              <strong>No active drivers or matching rides found around this route.</strong>
              <p style={{ color: "var(--slate-600)", marginBottom: 0 }}>
                Try widening your time window, clearing filters, or checking the Term Break Travel Board.
              </p>
            </div>
          ) : (
            <div className="grid-3">
              {rides.map((ride) => (
                <RideCard
                  key={ride.rideId}
                  ride={ride}
                  isSelected={selectedRideId === ride.rideId}
                  onPreviewMap={handlePreviewOnMap}
                  isOwnRide={user?.userId === ride.driverId}
                  isBooking={bookingBusy}
                  onBook={handleBook}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast-banner" role="status">
          {toast}
        </div>
      )}
    </section>
  );
}
