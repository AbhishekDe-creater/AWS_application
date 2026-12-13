import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BookingCard from "../components/BookingCard";
import ReportModal from "../components/ReportModal";
import { bookingService } from "../services/bookingService";
import { formatDateTime } from "../assets/locations";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [filterTab, setFilterTab] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);

  async function loadAll() {
    setLoading(true);
    try {
      const [bRes, tRes] = await Promise.all([
        bookingService.getMyBookings(),
        bookingService.getMyTrips()
      ]);
      setBookings(bRes.bookings || []);
      setTrips(tRes.trips || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCancel(bookingId) {
    setBusyId(bookingId);
    setFeedback(null);
    try {
      const res = await bookingService.cancelBooking(bookingId);
      setFeedback({ type: "success", message: res.message });
      await loadAll();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBusyId(null);
    }
  }

  const completedTrips = trips.filter((t) => t.completionStatus === "COMPLETED");
  const filteredBookings =
    filterTab === "ALL" ? bookings : bookings.filter((b) => b.status === filterTab);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>My Bookings</h1>
            <p>Track pending requests, accepted rides, rejected/cancelled requests, and completed trips</p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            {[
              { id: "ALL", label: `All (${bookings.length})` },
              { id: "PENDING", label: "Pending" },
              { id: "CONFIRMED", label: "Accepted" },
              { id: "REJECTED", label: "Rejected" },
              { id: "CANCELLED", label: "Cancelled" },
              { id: "COMPLETED", label: `Completed Trips (${completedTrips.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`btn btn-sm ${filterTab === t.id ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setFilterTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-success"}`}>
            {feedback.message}
          </div>
        )}

        {loading ? (
          <div className="card">Loading bookings...</div>
        ) : filterTab === "COMPLETED" ? (
          completedTrips.length === 0 ? (
            <div className="card">No completed trips yet.</div>
          ) : (
            <div className="grid-2">
              {completedTrips.map((trip) => (
                <div key={trip.tripId} className="card" style={{ display: "grid", gap: "0.5rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="badge badge-green">COMPLETED</span>
                    <span style={{ fontSize: "0.82rem", color: "var(--emerald-700)", fontWeight: 700 }}>
                      Est. {trip.estimatedCo2SavedKg} kg CO₂ saved
                    </span>
                  </div>
                  <strong>{trip.pickup} → {trip.destination}</strong>
                  <div style={{ fontSize: "0.85rem", color: "var(--slate-600)" }}>
                    Driver: {trip.driverName} • {formatDateTime(trip.departureTime)}
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        setReportTarget({
                          reportedUserId: trip.driverId,
                          rideId: trip.rideId,
                          defaultType: "UNSAFE_TRIP",
                          label: `${trip.driverName} (${trip.pickup} -> ${trip.destination})`
                        })
                      }
                    >
                      Report Unsafe Trip
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : filteredBookings.length === 0 ? (
          <div className="card">
            No bookings in this category.{" "}
            <Link to="/student/find-ride" style={{ color: "var(--emerald-700)", fontWeight: 600 }}>
              Find a Ride
            </Link>
          </div>
        ) : (
          <div className="grid-2">
            {filteredBookings.map((b) => (
              <BookingCard
                key={b.bookingId}
                booking={b}
                role="passenger"
                busyId={busyId}
                onAction={(id) => handleCancel(id)}
                onReport={(target) => setReportTarget(target)}
              />
            ))}
          </div>
        )}

        <ReportModal
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmitted={(msg) => setFeedback({ type: "success", message: msg })}
        />
      </div>
    </section>
  );
}
