import { useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import BookingCard from "../components/BookingCard";
import ReportModal from "../components/ReportModal";
import { bookingService } from "../services/bookingService";

export default function PassengerRequests() {
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState("PENDING");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [inspected, setInspected] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);

  async function loadRequests() {
    setLoading(true);
    try {
      const res = await bookingService.getDriverBookings();
      setBookings(res.bookings || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  async function handleAction(bookingId, action) {
    setBusyId(bookingId);
    setFeedback(null);
    try {
      const res =
        action === "APPROVE"
          ? await bookingService.acceptBooking(bookingId)
          : await bookingService.rejectBooking(bookingId);
      setFeedback({ type: "success", message: res.message });
      await loadRequests();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setBusyId(null);
    }
  }

  const filtered = tab === "ALL" ? bookings : bookings.filter((b) => b.status === tab);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Passenger Requests & Management</h1>
            <p>Verify seat availability and accept or reject incoming KIIT student requests</p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            {[
              { id: "PENDING", label: `Pending (${bookings.filter((b) => b.status === "PENDING").length})` },
              { id: "CONFIRMED", label: `Confirmed (${bookings.filter((b) => b.status === "CONFIRMED").length})` },
              { id: "ALL", label: `All (${bookings.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`btn btn-sm ${tab === t.id ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setTab(t.id)}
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
          <div className="card">Loading incoming passenger requests...</div>
        ) : filtered.length === 0 ? (
          <div className="card">No passenger requests in this category.</div>
        ) : (
          <div className="grid-2">
            {filtered.map((b) => (
              <BookingCard
                key={b.bookingId}
                booking={b}
                role="driver"
                busyId={busyId}
                onAction={handleAction}
                onInspectPassenger={(pax) => setInspected(pax)}
                onReport={(target) => setReportTarget(target)}
              />
            ))}
          </div>
        )}

        {inspected && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Passenger Profile"
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "1rem",
              zIndex: 100
            }}
          >
            <div className="card" style={{ width: "100%", maxWidth: "420px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0 }}>Verified Student Profile</h3>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInspected(null)}>
                  <X size={15} />
                </button>
              </div>
              <div style={{ display: "grid", gap: "0.5rem", marginTop: "0.9rem", fontSize: "0.9rem" }}>
                <div><strong>Name:</strong> {inspected.passengerName}</div>
                <div><strong>Roll No:</strong> {inspected.passengerRoll || "N/A"}</div>
                <div><strong>Department:</strong> {inspected.passengerDepartment || "KIIT University"}</div>
                <div>
                  <span className="badge badge-green">
                    <ShieldCheck size={12} /> Verified Campus Member
                  </span>
                </div>
                {inspected.status === "CONFIRMED" ? (
                  <div><strong>Contact:</strong> {inspected.passengerPhone || "Not provided"}</div>
                ) : (
                  <div style={{ fontSize: "0.8rem", color: "var(--slate-600)" }}>
                    Phone number is visible after booking confirmation.
                  </div>
                )}
              </div>
            </div>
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
