import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusCircle, ArrowUpDown } from "lucide-react";
import { KIIT_LOCATIONS, estimateDistanceKm } from "../assets/locations";
import { rideService } from "../services/rideService";
import RideMap from "../components/RideMap";

export default function OfferRide({ user }) {
  const navigate = useNavigate();
  const defaultDate = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    pickup: "KIIT Campus 15",
    destination: "Bhubaneswar Airport",
    waypoints: "Patia Square, Jaydev Vihar",
    departureDate: defaultDate,
    departureTimeOnly: "09:00",
    totalSeats: 3,
    estimatedCost: 300,
    estimatedPerPersonCost: "",
    vehicleType: user?.vehicle?.type || "CAR",
    vehicleDetails: user?.vehicle?.model
      ? `${user.vehicle.model}${user.vehicle.plateNumber ? ` • ${user.vehicle.plateNumber}` : ""}`
      : "",
    notes: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  const autoPerPerson = Math.round(
    Math.max(0, Number(form.estimatedCost || 0)) / Math.max(1, Number(form.totalSeats || 1))
  );
  const estDistKm = estimateDistanceKm(form.pickup, form.destination);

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
            <p>Publish your trip with live route mapping so verified KIIT students can request seats</p>
          </div>
          <span className="badge badge-green">Est. Route Distance: ~{estDistKm} km</span>
        </div>

        <div className="planner-layout">
          <div className="card">
            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="create-pickup">Pickup Location</label>
                <input
                  id="create-pickup"
                  list="driver-locations"
                  required
                  className="input"
                  value={form.pickup}
                  onChange={(e) => updateField("pickup", e.target.value)}
                />
              </div>

              <div className="swap-row">
                <button
                  type="button"
                  className="swap-btn"
                  onClick={() =>
                    setForm((p) => ({ ...p, pickup: p.destination, destination: p.pickup }))
                  }
                >
                  <ArrowUpDown size={13} /> Swap pickup & destination
                </button>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="create-destination">Destination</label>
                <input
                  id="create-destination"
                  list="driver-locations"
                  required
                  className="input"
                  value={form.destination}
                  onChange={(e) => updateField("destination", e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="create-waypoints">
                  Intermediate Waypoints (comma-separated)
                </label>
                <input
                  id="create-waypoints"
                  className="input"
                  placeholder="Patia Square, Jaydev Vihar, Master Canteen"
                  value={form.waypoints}
                  onChange={(e) => updateField("waypoints", e.target.value)}
                />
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
                  <label className="form-label" htmlFor="create-seats">Total Seats</label>
                  <input
                    id="create-seats"
                    type="number"
                    min={1}
                    max={6}
                    required
                    className="input"
                    value={form.totalSeats}
                    onChange={(e) => updateField("totalSeats", e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="create-total-cost">
                    Total Cost (INR ₹)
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
                    <option value="CAR">Car</option>
                    <option value="BIKE">Two-Wheeler</option>
                    <option value="CAB_SPLIT">Cab Split</option>
                  </select>
                </div>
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
                Estimated cost sharing figures are informational only. No payment is processed on the platform.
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

          <RideMap
            pickup={form.pickup}
            destination={form.destination}
            waypoints={form.waypoints}
            onPickLocation={(kind, loc) => updateField(kind === "pickup" ? "pickup" : "destination", loc)}
            title="Live Route Preview"
            subtitle="Click any map pin to set pickup or destination; sub-stops appear in amber"
            height={540}
          />
        </div>
      </div>
    </section>
  );
}
