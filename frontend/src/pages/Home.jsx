import { Link } from "react-router-dom";
import { ShieldCheck, Route, Mail, Leaf, ArrowRight, Car, GraduationCap } from "lucide-react";

export default function Home({ user }) {
  const isDriverPortal = user?.role === "DRIVER";

  return (
    <div className="home-beige-page" style={{ padding: "0.25rem 1rem 2.5rem" }}>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge" style={{ background: "rgba(255,255,255,0.16)", color: "#fff" }}>
              Same Destination. Shared Journey. Lower Cost.
            </span>
            <h1>KIIT ShareRide — Smart Campus Carpooling on AWS</h1>
            <p>
              Verified KIIT students and ride providers sharing daily campus commutes, railway station runs,
              airport drops, and term-break journeys with strict role-based security.
            </p>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              {user ? (
                <Link
                  to={isDriverPortal ? "/driver" : "/student"}
                  className="btn"
                  style={{ background: "#fff", color: "var(--emerald-900)" }}
                >
                  Open {isDriverPortal ? "Driver Dashboard" : "Student Dashboard"} <ArrowRight size={16} />
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn" style={{ background: "#fff", color: "var(--emerald-900)" }}>
                    Sign In to Portal <ArrowRight size={16} />
                  </Link>
                  <Link
                    to="/register"
                    className="btn"
                    style={{ background: "rgba(255,255,255,0.14)", color: "#fff", borderColor: "rgba(255,255,255,0.3)" }}
                  >
                    Register (@kiit.ac.in)
                  </Link>
                </>
              )}
            </div>

            <div className="hero-stats">
              <div className="stat-box">
                <div className="stat-value">40 / 30 / 30</div>
                <div className="stat-label">Smart route-time matching</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">2 Portals</div>
                <div className="stat-label">Student & Driver RBAC</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">0.16 kg</div>
                <div className="stat-label">Base CO₂ rate / km</div>
              </div>
            </div>
          </div>

          <div className="card" style={{ color: "var(--slate-900)" }}>
            <h3 style={{ marginTop: 0, marginBottom: "1rem" }}>Two Dedicated Role Portals</h3>
            <div style={{ display: "grid", gap: "0.9rem" }}>
              <div className="home-feature-tile" style={{ padding: "0.85rem", borderRadius: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700, color: "var(--emerald-900)" }}>
                  <GraduationCap size={19} /> Student / Passenger Portal
                </div>
                <p style={{ margin: "0.3rem 0 0", fontSize: "0.84rem", color: "var(--slate-700)" }}>
                  Smart ride matching, Bhubaneswar live route map, seat requests, and safety reporting.
                </p>
              </div>

              <div className="home-feature-tile" style={{ padding: "0.85rem", borderRadius: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700, color: "var(--amber-700)" }}>
                  <Car size={19} /> Driver / Ride Provider Portal
                </div>
                <p style={{ margin: "0.3rem 0 0", fontSize: "0.84rem", color: "var(--slate-700)" }}>
                  Publish rides, broadcast live pickup locations, review verified passenger requests atomically, and view impact.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem", fontSize: "0.82rem", color: "var(--slate-600)" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <ShieldCheck size={15} color="#087f5b" /> Amazon Cognito Auth
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <Route size={15} color="#087f5b" /> DynamoDB Atomic Seats
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <Mail size={15} color="#087f5b" /> Amazon SES Alerts
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <Leaf size={15} color="#087f5b" /> S3 / Amplify Hosting
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
