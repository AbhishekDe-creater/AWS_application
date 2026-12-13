import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { bookingService } from "../services/bookingService";

export default function ReportModal({ target, onClose, onSubmitted }) {
  const [reportType, setReportType] = useState(target?.defaultType || "UNSAFE_TRIP");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!target) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await bookingService.submitReport({
        reportedUserId: target.reportedUserId || "",
        rideId: target.rideId || "",
        reportType,
        reason,
        details
      });
      onSubmitted?.(res.message || "Safety report submitted.");
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Submit Safety Report"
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
      <div className="card" style={{ width: "100%", maxWidth: "480px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--rose-700)" }}>
            <AlertTriangle size={19} /> Safety & Incident Report
          </h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        {target.label && (
          <p style={{ fontSize: "0.86rem", color: "var(--slate-600)", marginTop: 0 }}>
            Reporting: <strong>{target.label}</strong>
          </p>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label">Report Category</label>
            <select
              className="select"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              <option value="REPORT_DRIVER">Report Driver</option>
              <option value="REPORT_PASSENGER">Report Passenger</option>
              <option value="UNSAFE_TRIP">Report Unsafe Trip</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Reason Summary</label>
            <input
              required
              className="input"
              placeholder="e.g. Rash driving, no-show, unverified passenger"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Details (Optional)</label>
            <textarea
              rows={3}
              className="textarea"
              placeholder="Provide date, pickup point, or incident details..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-danger btn-sm" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Safety Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
