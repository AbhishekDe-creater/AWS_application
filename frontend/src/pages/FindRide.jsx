import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpDown, Search, RotateCcw, Car, Users } from "lucide-react";
import RideCard from "../components/RideCard";
import RideMap from "../components/RideMap";
import { rideService } from "../services/rideService";
import { bookingService } from "../services/bookingService";
import { KIIT_LOCATIONS } from "../assets/locations";

const EMPTY_FILTERS = {
  pickup: "",
  destination: "",
  departureDate: "",
  preferredTime: "",
  flexibleMinutes: 120,
  seats: 1
};

export default function FindRide({ user }) {
  const [searchParams] = useSearchParams();
  const initialPickup = searchParams.get("pickup") || searchParams.get("origin") || "";
  const initialDest = searchParams.get("destination") || "";
  const initialDate = searchParams.get("departureDate") || "";
  const initialTime = searchParams.get("preferredTime") || "";

  const initialFilterObj = {
    pickup: initialPickup,
    destination: initialDest,
    departureDate: initialDate,
    preferredTime: initialTime,
    flexibleMinutes: Number(searchParams.get("flexibleMinutes") || 120),
    seats: Number(searchParams.get("seats") || 1)
  };

  const hasInitialCriteria = Boolean(initialPickup || initialDest || initialDate || initialTime);

  const [rides, setRides] = useState([]);
  const [allDrivers, setAllDrivers] = useState([]);
  const [activeTab, setActiveTab] = useState(hasInitialCriteria ? "matched" : "all");
  const [vehicleType, setVehicleType] = useState("ALL");
  const [selectedRideId, setSelectedRideId] = useState(null);
  const [draftFilters, setDraftFilters] = useState(initialFilterObj);
  const [submittedFilters, setSubmittedFilters] = useState(
    hasInitialCriteria ? initialFilterObj : EMPTY_FILTERS
  );
  const [hasAppliedSearch, setHasAppliedSearch] = useState(hasInitialCriteria);
  const [loading, setLoading] = useState(true);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [toast, setToast] = useState("");
  const resultsRef = useRef(null);
  const mapRef = useRef(null);

  async function runSearch(filtersToApply, nextVehicleType = vehicleType, applied = hasAppliedSearch) {
    setSubmittedFilters(filtersToApply);
    setHasAppliedSearch(applied);
    setLoading(true);
    setFeedback(null);
    try {
      const [allRes, matchedRes] = await Promise.all([
        rideService.matchRides({ vehicleType: nextVehicleType }),
        applied
          ? rideService.matchRides({ ...filtersToApply, vehicleType: nextVehicleType })
          : Promise.resolve(null)
      ]);
      const allOpen = allRes.rides || [];
      const matched = matchedRes ? matchedRes.rides || [] : allOpen;
      setAllDrivers(allOpen);
      setRides(matched);

      const visibleList = applied ? matched : allOpen;
      if (selectedRideId && !visibleList.some((r) => r.rideId === selectedRideId)) {
        setSelectedRideId(null);
      }
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runSearch(submittedFilters, vehicleType, hasAppliedSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleType]);

  // Poll using only the currently applied search (never partial draft inputs)
  useEffect(() => {
    function handleFocus() {
      Promise.all([
        rideService.matchRides({ vehicleType }),
        hasAppliedSearch
          ? rideService.matchRides({ ...submittedFilters, vehicleType })
          : Promise.resolve(null)
      ])
        .then(([allRes, matchedRes]) => {
          const allOpen = allRes.rides || [];
          setAllDrivers(allOpen);
          setRides(matchedRes ? matchedRes.rides || [] : allOpen);
        })
        .catch(() => {});
    }
    window.addEventListener("focus", handleFocus);
    const timer = setInterval(handleFocus, 10000);
    return () => {
      window.removeEventListener("focus", handleFocus);
      clearInterval(timer);
    };
  }, [submittedFilters, vehicleType, hasAppliedSearch]);

  function handleSwapLocations() {
    setSelectedRideId(null);
    setDraftFilters((prev) => ({
      ...prev,
      pickup: prev.destination,
      destination: prev.pickup
    }));
  }

  function handlePickFromMap(kind, locationName) {
    setSelectedRideId(null);
    setDraftFilters((prev) => ({
      ...prev,
      [kind === "pickup" ? "pickup" : "destination"]: locationName
    }));
  }

  function handlePreviewOnMap(ride) {
    setSelectedRideId((prev) => (prev === ride.rideId ? null : ride.rideId));
    setTimeout(() => {
      mapRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }, 60);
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
      await runSearch(submittedFilters, vehicleType, hasAppliedSearch);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBookingBusy(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    setSelectedRideId(null);
    const isFiltering = Boolean(
      draftFilters.pickup.trim() ||
        draftFilters.destination.trim() ||
        draftFilters.departureDate ||
        draftFilters.preferredTime
    );
    setActiveTab(isFiltering ? "matched" : "all");
    runSearch(draftFilters, vehicleType, isFiltering);
    resultsRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  }

  function handleShowAllDrivers() {
    setSelectedRideId(null);
    setDraftFilters(EMPTY_FILTERS);
    setVehicleType("ALL");
    setActiveTab("all");
    runSearch(EMPTY_FILTERS, "ALL", false);
  }

  const displayedRidesRaw = activeTab === "all" ? allDrivers : rides;
  const displayedRides =
    vehicleType === "ALL"
      ? displayedRidesRaw
      : displayedRidesRaw.filter((r) => (r.vehicleType || "CAR") === vehicleType);

  return (
    <section className="page-section">
      <div className="container">
        <div className="eyebrow">KIIT • Bhubaneswar mobility network</div>
        <div className="find-heading">
          <div>
            <h1>Find your ride.</h1>
            <p>
              Browse all available drivers below, or enter your pickup, destination, date & time to filter exact route matches.
            </p>
          </div>
          <div className="live-pill">● Live ride matching ({displayedRides.length} available)</div>
        </div>

        <div className="planner-layout planner-layout-compact">
          <form className="planner-panel" onSubmit={handleFormSubmit}>
            <h2>Plan your journey</h2>
            <p className="planner-sub">
              Leave fields blank to see every open driver, or enter route & timing to match drivers passing your stops.
            </p>

            <div className="form-grid" style={{ gap: "0.85rem" }}>
              <div className="form-group">
                <label className="form-label" htmlFor="find-pickup">Pickup location</label>
                <input
                  id="find-pickup"
                  list="find-ride-places"
                  className="input"
                  placeholder="Choose pickup point (e.g. KIIT Campus 15)"
                  value={draftFilters.pickup}
                  onChange={(e) => {
                    setSelectedRideId(null);
                    setDraftFilters((p) => ({ ...p, pickup: e.target.value }));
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
                  value={draftFilters.destination}
                  onChange={(e) => {
                    setSelectedRideId(null);
                    setDraftFilters((p) => ({ ...p, destination: e.target.value }));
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
                    value={draftFilters.departureDate}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, departureDate: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="find-time">Preferred time</label>
                  <input
                    id="find-time"
                    type="time"
                    className="input"
                    value={draftFilters.preferredTime}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, preferredTime: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="swap-btn"
                  onClick={() => {
                    const now = new Date(Date.now() + 15 * 60 * 1000);
                    setDraftFilters((p) => ({
                      ...p,
                      departureDate: now.toLocaleDateString("en-CA"),
                      preferredTime: `${String(now.getHours()).padStart(2, "0")}:${String(
                        now.getMinutes()
                      ).padStart(2, "0")}`
                    }));
                  }}
                >
                  Leaving Now
                </button>
                <button
                  type="button"
                  className="swap-btn"
                  onClick={() => {
                    const later = new Date(Date.now() + 60 * 60 * 1000);
                    setDraftFilters((p) => ({
                      ...p,
                      departureDate: later.toLocaleDateString("en-CA"),
                      preferredTime: `${String(later.getHours()).padStart(2, "0")}:${String(
                        later.getMinutes()
                      ).padStart(2, "0")}`
                    }));
                  }}
                >
                  In 1 Hour
                </button>
                <button type="button" className="swap-btn" onClick={handleShowAllDrivers}>
                  <RotateCcw size={12} /> Show All Drivers
                </button>
              </div>

              <div className="form-grid form-grid-2" style={{ gap: "0.65rem" }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="find-seats">Seats needed</label>
                  <select
                    id="find-seats"
                    className="select"
                    value={draftFilters.seats}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, seats: Number(e.target.value) }))}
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
                    value={draftFilters.flexibleMinutes}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, flexibleMinutes: Number(e.target.value) }))}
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
                  <option value="CAR">Cars Only (Normal)</option>
                  <option value="EV">EV Vehicles ⚡</option>
                  <option value="AUTO">Auto-Rickshaws</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "0.82rem" }}>
                <Search size={16} /> Find shared rides →
              </button>
            </div>

            <p style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: "0.85rem", marginBottom: 0 }}>
              Only drivers whose start location, ordered intermediate stops, final destination, and schedule match your search appear after filtering.
            </p>

            <datalist id="find-ride-places">
              {KIIT_LOCATIONS.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </form>

          <div ref={mapRef} className="find-map-compact">
            <RideMap
              pickup={draftFilters.pickup}
              destination={draftFilters.destination}
              rides={displayedRides}
              vehicleFilter={vehicleType}
              selectedRideId={selectedRideId}
              onSelectRide={(ride) => setSelectedRideId(ride.rideId)}
              onPickLocation={handlePickFromMap}
              height={310}
            />
          </div>
        </div>

        <div ref={resultsRef} style={{ marginTop: "1.85rem" }}>
          <div
            role="tablist"
            aria-label="Driver and ride views"
            style={{
              display: "flex",
              gap: "0.55rem",
              flexWrap: "wrap",
              marginBottom: "1rem",
              borderBottom: "1px solid var(--line)",
              paddingBottom: "0.75rem"
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "all"}
              className={`pill ${activeTab === "all" ? "active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.55rem 0.95rem", fontSize: "0.86rem" }}
              onClick={() => {
                setSelectedRideId(null);
                setActiveTab("all");
              }}
            >
              <Car size={15} /> All Available Drivers ({allDrivers.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "matched"}
              className={`pill ${activeTab === "matched" ? "active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.55rem 0.95rem", fontSize: "0.86rem" }}
              onClick={() => {
                setSelectedRideId(null);
                setActiveTab("matched");
              }}
            >
              <Users size={15} /> Matched Shared Rides ({rides.length})
            </button>
          </div>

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
            <div>
              <h2 style={{ fontSize: "1.25rem", margin: 0 }}>
                {activeTab === "all"
                  ? `All Available Drivers & Shared Rides (${displayedRides.length})`
                  : hasAppliedSearch
                  ? `Matching Drivers & Shared Rides (${displayedRides.length})`
                  : `All Available Drivers & Shared Rides (${displayedRides.length})`}
              </h2>
              <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                {activeTab === "matched" && hasAppliedSearch
                  ? "Filtered strictly to drivers matching your route, stops & date/time • click Send Request for Ride to book"
                  : "Showing all currently available drivers • enter source, destination, date & time above to filter exact matches"}
              </span>
            </div>

            {hasAppliedSearch && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleShowAllDrivers}>
                <RotateCcw size={13} /> Show All Available Drivers
              </button>
            )}
          </div>

          {loading ? (
            <div className="card">Searching active drivers & matching routes...</div>
          ) : displayedRides.length === 0 ? (
            <div className="card">
              <strong>
                {activeTab === "matched" && hasAppliedSearch
                  ? "No drivers match your entered route, date, or time."
                  : "No available drivers right now."}
              </strong>
              <p style={{ color: "var(--slate-600)", marginBottom: "0.75rem" }}>
                Only drivers whose start location, intermediate stops (in order), final destination, and departure timing match your criteria are shown.
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleShowAllDrivers}>
                <RotateCcw size={13} /> Reset Filters & Show All Available Drivers
              </button>
            </div>
          ) : (
            <div className="grid-3">
              {displayedRides.map((ride) => (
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
