import { useEffect, useState } from "react";
import { Leaf, Fuel, Users, CheckCircle2 } from "lucide-react";
import { rideService } from "../services/rideService";
import { bookingService } from "../services/bookingService";
import { formatDateTime } from "../assets/locations";

export default function DriverHistory() {
  const [rides, setRides] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([rideService.getDriverRides(), bookingService.getMyTrips()])
      .then(([rRes, tRes]) => {
        setRides(rRes.rides || []);
        setTrips(tRes.trips || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const completedTrips = trips.filter((t) => t.completionStatus === "COMPLETED");
  const cancelledRides = rides.filter((r) => r.status === "CANCELLED");

  const totalPassengers = completedTrips.reduce((sum, t) => sum + (t.totalPassengers || 0), 0);
  const totalCo2 = completedTrips.reduce((sum, t) => sum + (t.estimatedCo2SavedKg || 0), 0);
  const totalFuel = completedTrips.reduce((sum, t) => sum + (t.estimatedFuelSavedLiters || 0), 0);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Driver Trip History & Impact</h1>
            <p>Review completed & cancelled rides and estimated environmental savings</p>
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: "1.5rem" }}>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Users size={18} /> Passengers Transported
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>{totalPassengers}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)" }}>
              Across {completedTrips.length} completed trips
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Fuel size={18} /> Est. Fuel Saved
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>{totalFuel.toFixed(1)} L</div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)" }}>Informational estimate (14 km/L)</div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Leaf size={18} /> Est. CO₂ Avoided
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>{totalCo2.toFixed(1)} kg</div>
            <div style={{ fontSize: "0.75rem", color: "var(--slate-600)" }}>Informational estimate (0.192 kg/km)</div>
          </div>
        </div>

        {loading ? (
          <div className="card">Loading trip history...</div>
        ) : (
          <div className="grid-2">
            <div>
              <h2 style={{ fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <CheckCircle2 size={18} color="#059669" /> Completed Rides ({completedTrips.length})
              </h2>
              {completedTrips.length === 0 ? (
                <div className="card" style={{ color: "var(--slate-600)" }}>No completed trips yet.</div>
              ) : (
                <div style={{ display: "grid", gap: "0.8rem" }}>
                  {completedTrips.map((t) => (
                    <div key={t.tripId} className="card">
                      <strong>{t.pickup} → {t.destination}</strong>
                      <div style={{ fontSize: "0.84rem", color: "var(--slate-600)", marginTop: "0.25rem" }}>
                        {formatDateTime(t.departureTime)} • {t.totalPassengers || 0} passenger(s) • Est.{" "}
                        {t.estimatedCo2SavedKg} kg CO₂ saved
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 style={{ fontSize: "1.15rem" }}>Cancelled Rides ({cancelledRides.length})</h2>
              {cancelledRides.length === 0 ? (
                <div className="card" style={{ color: "var(--slate-600)" }}>No cancelled rides.</div>
              ) : (
                <div style={{ display: "grid", gap: "0.8rem" }}>
                  {cancelledRides.map((r) => (
                    <div key={r.rideId} className="card">
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <strong>{r.pickup || r.origin} → {r.destination}</strong>
                        <span className="badge badge-rose">CANCELLED</span>
                      </div>
                      <div style={{ fontSize: "0.84rem", color: "var(--slate-600)", marginTop: "0.25rem" }}>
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
