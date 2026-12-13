import { CheckCircle2, XCircle, Clock, MapPin, Phone, ShieldCheck, AlertTriangle } from "lucide-react";
import { formatDateTime } from "../assets/locations";

const STATUS_BADGE = {
  PENDING: { className: "badge badge-amber", label: "Pending Driver Approval" },
  CONFIRMED: { className: "badge badge-green", label: "Confirmed" },
  REJECTED: { className: "badge badge-rose", label: "Rejected" },
  CANCELLED: { className: "badge badge-slate", label: "Cancelled" }
};

export default function BookingCard({
  booking,
  role = "passenger",
  onAction,
  onReport,
  onInspectPassenger,
  busyId = null
}) {
  const statusInfo = STATUS_BADGE[booking.status] || { className: "badge badge-slate", label: booking.status };
  const isBusy = busyId === booking.bookingId;
  const seats = booking.seatsRequested || booking.seatsBooked || 1;
  const pickup = booking.pickup || booking.origin;

  return (
    <article className="card" style={{ display: "grid", gap: "0.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
        <span className={statusInfo.className}>{statusInfo.label}</span>
        <span style={{ fontWeight: 700, color: "var(--emerald-700)" }}>
          {seats} seat{seats > 1 ? "s" : ""} • Est. ₹{booking.estimatedContribution ?? booking.totalFare ?? 0}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700 }}>
        <MapPin size={16} color="#059669" />
        <span>{pickup}</span>
        <span style={{ color: "var(--slate-400)" }}>→</span>
        <span>{booking.destination}</span>
      </div>

      <div style={{ fontSize: "0.84rem", color: "var(--slate-600)", display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
          <Clock size={14} /> Driver Departs: {formatDateTime(booking.departureTime)}
        </span>
        {booking.preferredPickupTime && (
          <span>Student Pickup Time: <strong>{booking.preferredPickupTime}</strong></span>
        )}
        {booking.pickupPoint && (
          <span>Stop: <strong>{booking.pickupPoint}</strong></span>
        )}
        <span>Requested: {formatDateTime(booking.createdAt)}</span>
      </div>

      {role === "driver" ? (
        <div style={{ fontSize: "0.86rem", color: "var(--slate-700)", background: "var(--slate-50)", padding: "0.65rem", borderRadius: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
            <strong>{booking.passengerName}</strong>
            <span>({booking.passengerRoll})</span>
            {booking.passengerVerified !== false && (
              <span className="badge badge-green" style={{ padding: "0.1rem 0.45rem", fontSize: "0.7rem" }}>
                <ShieldCheck size={11} /> Verified Campus Member
              </span>
            )}
          </div>
          {booking.status === "CONFIRMED" && booking.passengerPhone && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", marginTop: "0.25rem", color: "var(--emerald-700)" }}>
              <Phone size={13} /> {booking.passengerPhone}
            </div>
          )}
          {booking.passengerNote && (
            <div style={{ marginTop: "0.25rem", color: "var(--slate-600)" }}>Note: "{booking.passengerNote}"</div>
          )}
        </div>
      ) : (
        <div style={{ fontSize: "0.86rem", color: "var(--slate-700)" }}>
          Driver: <strong>{booking.driverName}</strong>
          {booking.status === "CONFIRMED" && booking.driverPhone ? (
            <span style={{ marginLeft: "0.65rem", color: "var(--emerald-700)" }}>
              • Contact: {booking.driverPhone}
            </span>
          ) : (
            <span style={{ marginLeft: "0.5rem", color: "var(--slate-400)", fontSize: "0.8rem" }}>
              (Contact shared after confirmation)
            </span>
          )}
        </div>
      )}

      <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
        {role === "driver" && booking.status === "PENDING" && (
          <>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isBusy}
              onClick={() => onAction(booking.bookingId, "APPROVE")}
            >
              <CheckCircle2 size={15} /> Accept Request
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={isBusy}
              onClick={() => onAction(booking.bookingId, "REJECT")}
            >
              <XCircle size={15} /> Reject Request
            </button>
          </>
        )}

        {role === "driver" && onInspectPassenger && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onInspectPassenger(booking)}
          >
            View Passenger Profile
          </button>
        )}

        {role === "passenger" && ["PENDING", "CONFIRMED"].includes(booking.status) && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={isBusy}
            onClick={() => onAction(booking.bookingId, "CANCEL")}
          >
            Cancel Booking
          </button>
        )}

        {onReport && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              onReport({
                reportedUserId: role === "driver" ? booking.passengerId : booking.driverId,
                rideId: booking.rideId,
                defaultType: role === "driver" ? "REPORT_PASSENGER" : "REPORT_DRIVER",
                label: role === "driver" ? booking.passengerName : booking.driverName
              })
            }
          >
            <AlertTriangle size={14} /> Report
          </button>
        )}
      </div>
    </article>
  );
}
