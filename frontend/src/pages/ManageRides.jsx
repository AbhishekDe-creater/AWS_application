import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit3, Trash2, Play, CheckCircle2, Users } from "lucide-react";
import { rideService } from "../services/rideService";
import { bookingService } from "../services/bookingService";
import { formatDateTime } from "../assets/locations";

export default function ManageRides() {
  const [rides, setRides] = useState([]);
  const [editingRide, setEditingRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  async function loadRides() {
    setLoading(true);
    try {
      const res = await rideService.getDriverRides();
      setRides(res.rides || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRides();
  }, []);

  async function handleSaveEdit(e) {
    e.preventDefault();
    setBusyId(editingRide.rideId);
    setFeedback(null);
    try {
      const res = await rideService.updateRide(editingRide.rideId, {
        pickup: editingRide.pickup,
        destination: editingRide.destination,
        waypoints: editingRide.waypoints,
        totalSeats: Number(editingRide.totalSeats),
        estimatedCost: Number(editingRide.estimatedCost),
        notes: editingRide.notes
      });
      setFeedback({ type: "success", message: res.message });
      setEditingRide(null);
      await loadRides();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function handleTripStatus(rideId, status) {
    setBusyId(rideId);
    setFeedback(null);
    try {
      const res = await bookingService.updateTripStatus(rideId, status);
      setFeedback({ type: "success", message: res.message });
      await loadRides();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancelRide(rideId) {
    setBusyId(rideId);
    setFeedback(null);
    try {
      const res = await rideService.cancelRide(rideId);
      setFeedback({
        type: "success",
        message: `${res.message} (${res.notifiedPassengers} passenger(s) notified)`
      });
      await loadRides();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Manage Rides</h1>
            <p>Edit eligible rides, inspect confirmed passengers, start/complete trips, or cancel</p>
          </div>
          <Link to="/driver/create-ride" className="btn btn-primary btn-sm">
            + Create Ride
          </Link>
        </div>

        {feedback && (
          <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-success"}`}>
            {feedback.message}
          </div>
        )}

        {editingRide && (
          <form className="card" style={{ marginBottom: "1.5rem" }} onSubmit={handleSaveEdit}>
            <h3 style={{ marginTop: 0 }}>Edit Ride ({editingRide.rideId})</h3>
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label">Pickup</label>
                <input
                  className="input"
                  value={editingRide.pickup}
                  onChange={(e) => setEditingRide((p) => ({ ...p, pickup: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Destination</label>
                <input
                  className="input"
                  value={editingRide.destination}
                  onChange={(e) => setEditingRide((p) => ({ ...p, destination: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Total Seats</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  className="input"
                  value={editingRide.totalSeats}
                  onChange={(e) => setEditingRide((p) => ({ ...p, totalSeats: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Total Cost (₹)</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={editingRide.estimatedCost}
                  onChange={(e) => setEditingRide((p) => ({ ...p, estimatedCost: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-group" style={{ marginTop: "0.75rem" }}>
              <label className="form-label">Intermediate Waypoints (comma-separated)</label>
              <input
                className="input"
                placeholder="Patia Square, Jaydev Vihar"
                value={Array.isArray(editingRide.waypoints) ? editingRide.waypoints.join(", ") : editingRide.waypoints || ""}
                onChange={(e) => setEditingRide((p) => ({ ...p, waypoints: e.target.value }))}
              />
            </div>
            <div className="form-group" style={{ marginTop: "0.75rem" }}>
              <label className="form-label">Notes</label>
              <input
                className="input"
                value={editingRide.notes || ""}
                onChange={(e) => setEditingRide((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
            <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.9rem" }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busyId === editingRide.rideId}>
                Save Changes
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingRide(null)}>
                Cancel Edit
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="card">Loading your rides...</div>
        ) : rides.length === 0 ? (
          <div className="card">
            You have not created any rides yet.{" "}
            <Link to="/driver/create-ride" style={{ color: "var(--emerald-700)", fontWeight: 600 }}>
              Create your first ride
            </Link>
          </div>
        ) : (
          <div className="grid-2">
            {rides.map((ride) => {
              const confirmed = (ride.bookings || []).filter((b) => b.status === "CONFIRMED");
              const pending = (ride.bookings || []).filter((b) => b.status === "PENDING");
              const isMutable = !["CANCELLED", "COMPLETED"].includes(ride.status);

              return (
                <article key={ride.rideId} className="card" style={{ display: "grid", gap: "0.75rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      className={`badge ${
                        ride.status === "CANCELLED"
                          ? "badge-rose"
                          : ride.status === "COMPLETED"
                          ? "badge-slate"
                          : "badge-green"
                      }`}
                    >
                      {ride.status}
                    </span>
                    <span style={{ fontWeight: 700, color: "var(--emerald-700)" }}>
                      {ride.availableSeats}/{ride.totalSeats} seats open • Est. ₹{ride.estimatedPerPersonCost}/person
                    </span>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                    {ride.pickup || ride.origin} → {ride.destination}
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--slate-600)" }}>
                    {formatDateTime(ride.departureTime)} • {pending.length} pending • {confirmed.length} confirmed
                  </div>

                  {confirmed.length > 0 && (
                    <div style={{ background: "var(--emerald-50)", padding: "0.65rem", borderRadius: "10px", fontSize: "0.84rem" }}>
                      <strong style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                        <Users size={14} /> Confirmed Passengers:
                      </strong>
                      {confirmed.map((b) => (
                        <div key={b.bookingId} style={{ marginTop: "0.25rem" }}>
                          {b.passengerName} ({b.seatsRequested} seat{b.seatsRequested > 1 ? "s" : ""})
                          {b.passengerPhone ? ` • ${b.passengerPhone}` : ""}
                        </div>
                      ))}
                    </div>
                  )}

                  {isMutable && (
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditingRide({ ...ride, pickup: ride.pickup || ride.origin })}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      {ride.status !== "IN_PROGRESS" && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyId === ride.rideId}
                          onClick={() => handleTripStatus(ride.rideId, "STARTED")}
                        >
                          <Play size={14} /> Start Trip
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === ride.rideId}
                        onClick={() => handleTripStatus(ride.rideId, "COMPLETED")}
                      >
                        <CheckCircle2 size={14} /> Mark Completed
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === ride.rideId}
                        onClick={() => handleCancelRide(ride.rideId)}
                      >
                        <Trash2 size={14} /> Cancel Ride
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
