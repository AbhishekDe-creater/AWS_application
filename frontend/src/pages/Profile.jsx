import { useEffect, useState } from "react";
import { Leaf, Award, Car, Save, ShieldCheck, AlertTriangle } from "lucide-react";
import { authService } from "../services/authService";
import { bookingService } from "../services/bookingService";
import { formatDateTime } from "../assets/locations";
import { computeCumulativeStudentStats } from "../utils/savingsStats";

export default function Profile({ user }) {
  const [liveUser, setLiveUser] = useState(user);
  const [form, setForm] = useState({
    name: user?.name || user?.fullName || "",
    department: user?.department || "",
    hostel: user?.hostel || "",
    phone: user?.phone || "",
    vehicleType: user?.vehicle?.type || "CAR",
    vehicleModel: user?.vehicle?.model || "",
    plateNumber: user?.vehicle?.plateNumber || ""
  });
  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [reports, setReports] = useState([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setLiveUser(user);
  }, [user]);

  useEffect(() => {
    Promise.all([
      authService.getProfile(),
      user?.role === "STUDENT" ? bookingService.getMyBookings().catch(() => ({ bookings: [] })) : Promise.resolve({ bookings: [] })
    ])
      .then(([res, bRes]) => {
        if (res?.user) setLiveUser(res.user);
        setTrips(res.trips || []);
        setReports(res.reports || []);
        setBookings(bRes?.bookings || []);
      })
      .catch(() => {});
  }, [user?.role]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await authService.updateProfile({
        name: form.name,
        department: form.department,
        hostel: form.hostel,
        phone: form.phone,
        ...(user?.role === "DRIVER"
          ? {
              vehicle: {
                type: form.vehicleType,
                model: form.vehicleModel,
                plateNumber: form.plateNumber,
                verifiedVehicle: true
              }
            }
          : {})
      });
      setFeedback({ type: "success", message: "Profile updated in AWS DynamoDB." });
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  }

  const studentStats =
    liveUser?.role === "STUDENT"
      ? computeCumulativeStudentStats({ user: liveUser, bookings, trips })
      : null;
  const displayedCo2Saved =
    studentStats ? studentStats.totalCo2SavedKg : liveUser?.co2SavedKg || 0;
  const displayedMoneySaved =
    studentStats ? studentStats.totalMoneySavedInr : liveUser?.moneySavedInr || 0;
  const displayedRidesShared = studentStats
    ? (liveUser?.ridesTaken || 0) + studentStats.upcomingConfirmedBookings.length
    : (liveUser?.ridesOffered || 0) + (liveUser?.ridesTaken || 0);

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: "880px" }}>
        <div className="page-header">
          <div>
            <h1>{liveUser?.role === "DRIVER" ? "Driver Profile" : "Student Profile"}</h1>
            <p>{liveUser?.email}{liveUser?.rollNumber ? ` • Roll/ID: ${liveUser.rollNumber}` : ""}</p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <span className="badge badge-green">
              <ShieldCheck size={13} />{" "}
              {liveUser?.verified
                ? liveUser?.role === "DRIVER"
                  ? "Verified Driver"
                  : "Verified @kiit.ac.in"
                : "Unverified"}
            </span>
            <span className="badge badge-slate">Role: {liveUser?.role}</span>
          </div>
        </div>

        <div className="grid-3" style={{ marginBottom: "1.5rem" }}>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Leaf size={18} /> Est. CO₂ Avoided
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>
              {displayedCo2Saved} kg
            </div>
            <div style={{ fontSize: "0.74rem", color: "var(--slate-600)" }}>Estimated environmental impact</div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Award size={18} /> Est. Money Saved
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>
              ₹{displayedMoneySaved}
            </div>
            <div style={{ fontSize: "0.74rem", color: "var(--slate-600)" }}>Informational savings estimate</div>
          </div>

          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--emerald-700)", fontWeight: 700 }}>
              <Car size={18} /> Total Rides Shared
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.35rem" }}>
              {displayedRidesShared}
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: "1.5rem" }}>
          {feedback && (
            <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-success"}`}>
              {feedback.message}
            </div>
          )}

          <form onSubmit={handleSave} className="form-grid">
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label">Department / School</label>
                <input
                  className="input"
                  value={form.department}
                  onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Hostel / Residence</label>
                <input
                  className="input"
                  value={form.hostel}
                  onChange={(e) => setForm((p) => ({ ...p, hostel: e.target.value }))}
                />
              </div>
            </div>

            {user?.role === "DRIVER" && (
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">Vehicle Type</label>
                  <select
                    className="select"
                    value={form.vehicleType}
                    onChange={(e) => setForm((p) => ({ ...p, vehicleType: e.target.value }))}
                  >
                    <option value="CAR">Normal Car</option>
                    <option value="EV">EV Vehicle ⚡</option>
                    <option value="AUTO">Auto-Rickshaw (Max 3 seats)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Model</label>
                  <input
                    className="input"
                    value={form.vehicleModel}
                    onChange={(e) => setForm((p) => ({ ...p, vehicleModel: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Plate Number</label>
                  <input
                    className="input"
                    value={form.plateNumber}
                    onChange={(e) => setForm((p) => ({ ...p, plateNumber: e.target.value }))}
                  />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </div>

        <div className="grid-2">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Travel History ({trips.length})</h3>
            {trips.length === 0 ? (
              <p style={{ color: "var(--slate-600)", marginBottom: 0 }}>No trip history recorded yet.</p>
            ) : (
              <div style={{ display: "grid", gap: "0.65rem" }}>
                {trips.map((t) => (
                  <div key={t.tripId} style={{ padding: "0.65rem", background: "var(--slate-50)", borderRadius: "10px" }}>
                    <div style={{ fontWeight: 600 }}>{t.pickup} → {t.destination}</div>
                    <div style={{ fontSize: "0.8rem", color: "var(--slate-600)" }}>
                      {t.completionStatus} • {formatDateTime(t.departureTime)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <AlertTriangle size={17} color="#be123c" /> Safety Reports ({reports.length})
            </h3>
            {reports.length === 0 ? (
              <p style={{ color: "var(--slate-600)", marginBottom: 0 }}>No safety reports submitted.</p>
            ) : (
              <div style={{ display: "grid", gap: "0.65rem" }}>
                {reports.map((r) => (
                  <div key={r.reportId} style={{ padding: "0.65rem", background: "var(--slate-50)", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, fontSize: "0.88rem" }}>
                      <span>{r.reportType}</span>
                      <span className="badge badge-amber">{r.status}</span>
                    </div>
                    <div style={{ fontSize: "0.82rem", color: "var(--slate-600)", marginTop: "0.2rem" }}>
                      {r.reason}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
