import { useEffect, useState } from "react";
import { Calendar, Compass, Map as MapIcon } from "lucide-react";
import RideCard from "../components/RideCard";
import RideMap from "../components/RideMap";
import { rideService } from "../services/rideService";
import { bookingService } from "../services/bookingService";
import { KIIT_LOCATIONS } from "../assets/locations";

const BOARD_GROUPS = [
  "KIIT to Bhubaneswar Airport",
  "KIIT to Bhubaneswar Railway Station",
  "KIIT to Cuttack",
  "KIIT to Other Destinations"
];

export default function TermBreakBoard({ user }) {
  const [rides, setRides] = useState([]);
  const [filters, setFilters] = useState({
    destination: "",
    pickup: "",
    date: "",
    timeWindow: "ALL"
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showMap, setShowMap] = useState(true);
  const [selectedRideId, setSelectedRideId] = useState(null);

  async function loadBoard(activeFilters = filters) {
    setLoading(true);
    try {
      const res = await rideService.listRides(activeFilters);
      setRides(res.rides || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRequestSeat(payload) {
    setBusy(true);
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
      setFeedback({ type: "success", message: res.message });
      await loadBoard();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  function handleFilterSubmit(e) {
    e.preventDefault();
    loadBoard(filters);
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Compass size={26} color="#087f5b" /> Term Break Travel Board
            </h1>
            <p>Discover upcoming campus departures grouped by airport, railway station, Cuttack & city corridors</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowMap((p) => !p)}
          >
            <MapIcon size={15} /> {showMap ? "Hide Corridor Map" : "Show Corridor Map"}
          </button>
        </div>

        <form className="card" style={{ marginBottom: "1.5rem" }} onSubmit={handleFilterSubmit}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "0.75rem",
              alignItems: "end"
            }}
          >
            <div className="form-group">
              <label className="form-label">Destination Corridor</label>
              <input
                list="board-locations"
                className="input"
                placeholder="Airport, Railway, Cuttack..."
                value={filters.destination}
                onChange={(e) => setFilters((p) => ({ ...p, destination: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Pickup Point</label>
              <input
                list="board-locations"
                className="input"
                placeholder="Campus 15, KP-7, Patia..."
                value={filters.pickup}
                onChange={(e) => setFilters((p) => ({ ...p, pickup: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Departure Date</label>
              <input
                type="date"
                className="input"
                value={filters.date}
                onChange={(e) => setFilters((p) => ({ ...p, date: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Time Window</label>
              <select
                className="select"
                value={filters.timeWindow}
                onChange={(e) => setFilters((p) => ({ ...p, timeWindow: e.target.value }))}
              >
                <option value="ALL">All Times</option>
                <option value="MORNING">Morning (5 AM – 12 PM)</option>
                <option value="AFTERNOON">Afternoon (12 PM – 5 PM)</option>
                <option value="EVENING">Evening (5 PM – 9 PM)</option>
                <option value="NIGHT">Night (9 PM – 5 AM)</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ height: "42px" }}>
              <Calendar size={16} /> Filter Board
            </button>
          </div>
          <datalist id="board-locations">
            {KIIT_LOCATIONS.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
        </form>

        {feedback && (
          <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-success"}`}>
            {feedback.message}
          </div>
        )}

        {showMap && rides.length > 0 && (
          <div style={{ marginBottom: "1.5rem" }}>
            <RideMap
              pickup={filters.pickup}
              destination={filters.destination}
              rides={rides}
              selectedRideId={selectedRideId}
              onSelectRide={(ride) => setSelectedRideId(ride.rideId)}
              title="Term Break Corridor Map"
              subtitle="Click any ride or pin to preview its route"
              height={310}
            />
          </div>
        )}

        {loading ? (
          <div className="card">Loading Term Break Travel Board from DynamoDB...</div>
        ) : rides.length === 0 ? (
          <div className="card">
            <strong>No open rides posted on the travel board matching these filters.</strong>
            <p style={{ color: "var(--slate-600)", marginBottom: 0 }}>
              Check back soon or widen your date/time window.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "2rem" }}>
            {BOARD_GROUPS.map((group) => {
              const groupRides = rides.filter((r) => r.boardGroup === group);
              if (groupRides.length === 0) return null;
              return (
                <div key={group}>
                  <h2 style={{ fontSize: "1.2rem", marginBottom: "0.75rem", color: "var(--emerald-900)" }}>
                    {group} ({groupRides.length})
                  </h2>
                  <div className="grid-2">
                    {groupRides.map((ride) => (
                      <RideCard
                        key={ride.rideId}
                        ride={ride}
                        isSelected={selectedRideId === ride.rideId}
                        onPreviewMap={(r) => setSelectedRideId(r.rideId)}
                        isOwnRide={user?.userId === ride.driverId}
                        isBooking={busy}
                        onBook={handleRequestSeat}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
