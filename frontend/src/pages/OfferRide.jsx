import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusCircle, ArrowUpDown, Plus, X } from "lucide-react";
import { KIIT_LOCATIONS, estimateRouteSummary } from "../assets/locations";
import { rideService } from "../services/rideService";
import RideMap from "../components/RideMap";

export default function OfferRide({ user }) {
  const navigate = useNavigate();
  const defaultDate = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    pickup: "KIIT Campus 15",
    destination: "Bhubaneswar Airport",
    waypoints: ["Patia Square", "Jaydev Vihar"],
    departureDate: defaultDate,
    departureTimeOnly: "09:00",
    totalSeats: 4,
    estimatedCost: 301,
    estimatedPerPersonCost: "",
    vehicleType: user?.vehicle?.type || "CAR",
    vehicleDetails: user?.vehicle?.model
      ? `${user.vehicle.model}${user.vehicle.plateNumber ? ` • ${user.vehicle.plateNumber}` : ""}`
      : "",
    notes: ""
  });
  const [newWaypoint, setNewWaypoint] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((prev) => {
      if (field === "vehicleType") {
        const nextType = String(value || "CAR").toUpperCase();
        const cappedSeats = nextType === "AUTO" ? Math.min(3, Number(prev.totalSeats) || 3) : prev.totalSeats;
        return { ...prev, vehicleType: nextType, totalSeats: cappedSeats };
      }
      if (field === "totalSeats") {
        const maxAllowed = prev.vehicleType === "AUTO" ? 3 : 4;
        const parsed = Math.min(maxAllowed, Math.max(1, Number(value) || 1));
        return { ...prev, totalSeats: parsed };
      }
      return { ...prev, [field]: value };
    });
  }

  function handleAddWaypoint() {
    const clean = newWaypoint.trim();
    if (!clean) return;
    setForm((prev) => ({
      ...prev,
      waypoints: prev.waypoints.includes(clean) ? prev.waypoints : [...prev.waypoints, clean]
    }));
    setNewWaypoint("");
  }

  function handleRemoveWaypoint(idx) {
    setForm((prev) => ({
      ...prev,
      waypoints: prev.waypoints.filter((_, i) => i !== idx)
    }));
  }

  const routeSummary = estimateRouteSummary(form.pickup, form.destination, form.totalSeats);
  const autoPerPerson = Math.ceil(
    Math.max(0, Number(form.estimatedCost || 0)) / Math.max(1, Number(form.totalSeats || 1))
  );
  const estDistKm = routeSummary.distanceKm;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const isoDeparture = new Date(`${form.departureDate}T${form.departureTimeOnly}:00`).toISOString();
      await rideService.createRide({
        pickup: form.pickup,
        destination: form.destination,
        waypoints: form.waypoints,
        departureTime: isoDeparture,
        totalSeats: Number(form.totalSeats),
        estimatedCost: Number(form.estimatedCost),
        ...(form.estimatedPerPersonCost !== ""
          ? { estimatedPerPersonCost: Number(form.estimatedPerPersonCost) }
          : {}),
        vehicleType: form.vehicleType,
        vehicleDetails: form.vehicleDetails,
        notes: form.notes
      });
      navigate("/driver/manage-rides");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Create a Ride</h1>
            <p>Set your start location, intermediate stops, final destination & timing so matching students can book</p>
          </div>
          <span className="badge badge-green">Est. Route Distance: ~{estDistKm} km</span>
        </div>

        <div className="create-ride-layout">
          <div className="card">
            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="create-pickup">Start Location</label>
                  <input
                    id="create-pickup"
                    list="driver-locations"
                    required
                    className="input"
                    value={form.pickup}
                    onChange={(e) => updateField("pickup", e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="create-destination">Final Destination</label>
                  <input
                    id="create-destination"
                    list="driver-locations"
                    required
                    className="input"
                    value={form.destination}
                    onChange={(e) => updateField("destination", e.target.value)}
                  />
                </div>
              </div>

              <div className="swap-row" style={{ marginTop: "-0.35rem" }}>
                <button
                  type="button"
                  className="swap-btn"
                  onClick={() =>
                    setForm((p) => ({ ...p, pickup: p.destination, destination: p.pickup }))
                  }
                >
                  <ArrowUpDown size={13} /> Swap start & final destination
                </button>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="create-waypoints">
                  Intermediate Locations (Ordered Stops Along Your Way)
                </label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    id="create-waypoints"
                    list="driver-locations"
                    className="input"
                    placeholder="Add intermediate stop (e.g. Patia Square, Jaydev Vihar)"
                    value={newWaypoint}
                    onChange={(e) => setNewWaypoint(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddWaypoint();
                      }
                    }}
                  />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddWaypoint}>
                    <Plus size={14} /> Add Stop
                  </button>
                </div>

                {form.waypoints.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginTop: "0.45rem" }}>
                    {form.waypoints.map((wp, idx) => (
                      <span key={`${wp}-${idx}`} className="badge badge-green" style={{ padding: "0.3rem 0.6rem" }}>
                        {idx + 1}. {wp}
                        <button
                          type="button"
                          aria-label={`Remove ${wp}`}
                          onClick={() => handleRemoveWaypoint(idx)}
                          style={{
                            border: 0,
                            background: "transparent",
                            color: "inherit",
                            cursor: "pointer",
                            display: "inline-flex",
                            padding: 0,
                            marginLeft: "0.25rem"
                          }}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="create-date">Departure Date</label>
                  <input
                    id="create-date"
                    type="date"
                    required
                    className="input"
                    value={form.departureDate}
                    onChange={(e) => updateField("departureDate", e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="create-time">Departure Time</label>
                  <input
                    id="create-time"
                    type="time"
                    required
                    className="input"
                    value={form.departureTimeOnly}
                    onChange={(e) => updateField("departureTimeOnly", e.target.value)}
                  />
                </div>
              </div>

              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="create-seats">
                    Total Available Seats {form.vehicleType === "AUTO" ? "(Max 3 for Auto)" : "(Max 4)"}
                  </label>
                  <input
                    id="create-seats"
                    type="number"
                    min={1}
                    max={form.vehicleType === "AUTO" ? 3 : 4}
                    required
                    className="input"
                    value={form.totalSeats}
                    onChange={(e) => updateField("totalSeats", e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="create-total-cost" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>Full-Car Fare (INR ₹)</span>
                    <button
                      type="button"
                      className="swap-btn"
                      onClick={() => updateField("estimatedCost", routeSummary.fullCarFareInr)}
                      title={`Formula: MAX(100, 50 + ${routeSummary.distanceKm}*14 + ${routeSummary.durationMin}*1.5 + 10)`}
                    >
                      Use Suggested ₹{routeSummary.fullCarFareInr}
                    </button>
                  </label>
                  <input
                    id="create-total-cost"
                    type="number"
                    min={0}
                    max={10000}
                    required
                    className="input"
                    value={form.estimatedCost}
                    onChange={(e) => updateField("estimatedCost", e.target.value)}
                  />
                </div>
              </div>

              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="create-per-person">
                    Per-Person Est. (Auto: ₹{autoPerPerson})
                  </label>
                  <input
                    id="create-per-person"
                    type="number"
                    min={0}
                    max={5000}
                    className="input"
                    placeholder={`₹${autoPerPerson}`}
                    value={form.estimatedPerPersonCost}
                    onChange={(e) => updateField("estimatedPerPersonCost", e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="create-vtype">Vehicle Mode</label>
                  <select
                    id="create-vtype"
                    className="select"
                    value={form.vehicleType}
                    onChange={(e) => updateField("vehicleType", e.target.value)}
                  >
                    <option value="CAR">Normal Car (Petrol/Diesel)</option>
                    <option value="EV">EV Vehicle ⚡ (Electric)</option>
                    <option value="AUTO">Auto-Rickshaw (Max 3 seats)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="create-vdetails">Vehicle Details</label>
                <input
                  id="create-vdetails"
                  className="input"
                  placeholder="e.g. Hyundai i20 White • OD-02-BZ-4821"
                  value={form.vehicleDetails}
                  onChange={(e) => updateField("vehicleDetails", e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="create-notes">Additional Instructions</label>
                <textarea
                  id="create-notes"
                  rows={2}
                  className="textarea"
                  placeholder="e.g. Pickup from Campus 15 Gate 2; cabin luggage only"
                  value={form.notes}
                  onChange={(e) => updateField("notes", e.target.value)}
                />
              </div>

              <div style={{ fontSize: "0.78rem", color: "var(--slate-600)" }}>
                Route estimate: ~{estDistKm} km • ~{routeSummary.durationMin} min • Suggested full-car fare ₹
                {routeSummary.fullCarFareInr} (₹{routeSummary.perStudentFareInr}/student
                {form.vehicleType === "EV" ? ` • ~${routeSummary.evEnergyKwh} kWh EV` : ""}).
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <PlusCircle size={17} />
                {submitting ? "Publishing Ride..." : "Publish Ride (Status: OPEN)"}
              </button>
            </form>

            <datalist id="driver-locations">
              {KIIT_LOCATIONS.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </div>

          <div className="create-ride-map-aside">
            <RideMap
              pickup={form.pickup}
              destination={form.destination}
              waypoints={form.waypoints}
              onPickLocation={(kind, loc) => updateField(kind === "pickup" ? "pickup" : "destination", loc)}
              title="Route Preview"
              subtitle="Click map pins to set start or destination"
              height={320}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
