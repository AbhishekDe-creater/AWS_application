import { useState } from "react";
import { Car, Users, Clock, MapPin, ShieldCheck, Leaf, CheckCircle2, Navigation, Send, Zap } from "lucide-react";
import { VEHICLE_LABELS, formatDateTime, formatTimeOnly } from "../assets/locations";

function getMatchBadgeClass(score) {
  if (score >= 85) return "badge badge-green";
  if (score >= 70) return "badge badge-amber";
  return "badge badge-slate";
}

function formatRelativeTiming(isoString) {
  if (!isoString) return "";
  const ms = new Date(isoString).getTime() - Date.now();
  if (Number.isNaN(ms)) return "";
  const mins = Math.round(ms / 60000);
  if (mins >= -5 && mins <= 15) return "Leaving soon";
  if (mins > 15 && mins < 180) return `In ${mins} min`;
  if (mins >= 180 && mins < 1440) return `In ${Math.round(mins / 60)} hr`;
  return "";
}

export default function RideCard({
  ride,
  onBook,
  onPreviewMap = null,
  isSelected = false,
  isOwnRide = false,
  isBooking = false
}) {
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [pickupPoint, setPickupPoint] = useState(ride.pickup || ride.origin);
  const [preferredPickupTime, setPreferredPickupTime] = useState(() => {
    if (!ride.departureTime) return "";
    const d = new Date(ride.departureTime);
    if (Number.isNaN(d.getTime())) return "";
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });
  const [passengerNote, setPassengerNote] = useState("");
  const [expanded, setExpanded] = useState(false);

  const pickupName = ride.pickup || ride.origin;
  const perPerson = ride.estimatedPerPersonCost ?? ride.pricePerSeat ?? 0;
  const VehicleIcon = ride.vehicleType === "EV" ? Zap : ride.vehicleType === "CAB_SPLIT" ? Users : Car;
  const bookedSeats = Math.max(0, (ride.totalSeats || 0) - (ride.availableSeats || 0));
  const relativeTag = formatRelativeTiming(ride.departureTime);

  function handleConfirmBook(e) {
    e.preventDefault();
    onBook({
      rideId: ride.rideId,
      seatsRequested,
      pickupPoint,
      preferredPickupTime,
      passengerNote
    });
    setExpanded(false);
  }

  return (
    <article
      className={`card card-hover ${isSelected ? "card-selected" : ""}`}
      style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {ride.matchScore !== undefined && (
            <span className={getMatchBadgeClass(ride.matchScore)}>
              {ride.matchBadge || "Match"} • {ride.matchScore}%
            </span>
          )}
          <span className={`badge ${ride.vehicleType === "EV" ? "badge-green" : "badge-slate"}`}>
            <VehicleIcon size={13} />
            {VEHICLE_LABELS[ride.vehicleType] || ride.vehicleType || "Normal Car"}
          </span>
          {ride.isLiveDriver && <span className="badge badge-green">Live Nearby</span>}
          {relativeTag && <span className="badge badge-amber">{relativeTag}</span>}
        </div>

        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "1.3rem", fontWeight: 850, color: "var(--emerald-600)", lineHeight: 1.1 }}>
            ₹{perPerson}
          </div>
          <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>est. / seat</div>
        </div>
      </div>

      <div className="route-timeline">
        <div className="route-track" aria-hidden="true">
          <i />
          <em />
          <i />
        </div>
        <div style={{ display: "grid", gap: "0.45rem" }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.96rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <MapPin size={14} color="#087f5b" />
              <span>{pickupName}</span>
            </div>
            {ride.waypoints?.length > 0 && (
              <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: "0.18rem" }}>
                Via: {ride.waypoints.join(" • ")}
              </div>
            )}
          </div>
          <div style={{ fontWeight: 700, fontSize: "0.96rem" }}>{ride.destination}</div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.85rem",
          fontSize: "0.82rem",
          color: "var(--slate-700)"
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
          <Clock size={14} color="#087f5b" />
          <strong>{formatTimeOnly(ride.departureTime) || formatDateTime(ride.departureTime)}</strong>
          <span style={{ color: "var(--muted)" }}>({formatDateTime(ride.departureTime)})</span>
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
          <Users size={14} color="#087f5b" />
          <strong>{ride.availableSeats}</strong> / {ride.totalSeats} seats open
          {bookedSeats > 0 ? ` (${bookedSeats} shared)` : ""}
        </span>
        {ride.estimatedCo2SavedKg && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", color: "var(--emerald-600)" }}>
            <Leaf size={14} /> Est. {ride.estimatedCo2SavedKg} kg CO₂ saved
          </span>
        )}
      </div>

      {ride.notes && (
        <p
          style={{
            margin: 0,
            fontSize: "0.82rem",
            color: "var(--slate-600)",
            background: "var(--slate-50)",
            padding: "0.5rem 0.72rem",
            borderRadius: "8px"
          }}
        >
          {ride.notes}
        </p>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid var(--line)",
          paddingTop: "0.75rem",
          gap: "0.6rem",
          flexWrap: "wrap"
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <span>{ride.driverName}</span>
            {ride.driverVerified !== false && (
              <span className="badge badge-green" style={{ padding: "0.14rem 0.45rem", fontSize: "0.68rem" }}>
                <ShieldCheck size={11} /> Verified
              </span>
            )}
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--muted)" }}>
            {ride.vehicleDetails || "Verified Campus Vehicle"}
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
          {onPreviewMap && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onPreviewMap(ride)}
              title="Preview route on map"
            >
              <Navigation size={13} /> {isSelected ? "On Map" : "Map"}
            </button>
          )}

          {isOwnRide ? (
            <span className="badge badge-slate">Your Ride</span>
          ) : ride.myBookingStatus === "CONFIRMED" ? (
            <span className="badge badge-green" style={{ padding: "0.42rem 0.8rem", fontSize: "0.8rem" }}>
              <CheckCircle2 size={14} /> Request Approved
            </span>
          ) : ride.myBookingStatus === "PENDING" ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled
              style={{ background: "var(--amber-100)", color: "var(--amber-700)", borderColor: "#fde68a", opacity: 1 }}
            >
              <Clock size={14} /> Request Sent
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={ride.availableSeats < 1 || isBooking}
              onClick={() => setExpanded((prev) => !prev)}
            >
              <Send size={13} />
              {ride.availableSeats < 1 ? "Full" : expanded ? "Hide Form" : "Send Request for Ride"}
            </button>
          )}
        </div>
      </div>

      {expanded && !isOwnRide && (
        <form
          onSubmit={handleConfirmBook}
          style={{
            background: "var(--emerald-50)",
            border: "1px solid var(--emerald-100)",
            borderRadius: "12px",
            padding: "0.9rem",
            display: "grid",
            gap: "0.7rem"
          }}
        >
          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">Seats</label>
              <select
                className="select"
                value={seatsRequested}
                onChange={(e) => setSeatsRequested(Number(e.target.value))}
              >
                {Array.from({ length: ride.availableSeats }, (_, idx) => idx + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} seat{n > 1 ? "s" : ""} (Est. ₹{n * perPerson})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Your Pickup Stop</label>
              <select
                className="select"
                value={pickupPoint}
                onChange={(e) => setPickupPoint(e.target.value)}
              >
                {[pickupName, ...(ride.waypoints || [])].map((stop) => (
                  <option key={stop} value={stop}>
                    {stop}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">Your Pickup Time</label>
              <input
                type="time"
                className="input"
                value={preferredPickupTime}
                onChange={(e) => setPreferredPickupTime(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Note for Driver (Optional)</label>
              <input
                className="input"
                placeholder="e.g. Waiting near Campus 15 Gate 2"
                value={passengerNote}
                onChange={(e) => setPassengerNote(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-sm" disabled={isBooking}>
            <Send size={13} />
            {isBooking ? "Sending Request..." : "Send Seat Request"}
          </button>
        </form>
      )}
    </article>
  );
}
