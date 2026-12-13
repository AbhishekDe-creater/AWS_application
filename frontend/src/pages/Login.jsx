import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn, GraduationCap, Car, KeyRound } from "lucide-react";
import { authService } from "../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const [portal, setPortal] = useState("STUDENT");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  // Forgot password state
  const [resetMode, setResetMode] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStep, setResetStep] = useState(1);

  async function submitLogin(loginEmail, loginPassword, targetPortal) {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await authService.login(loginEmail, loginPassword, targetPortal);
      const dest = res.user?.role === "DRIVER" ? "/driver" : "/student";
      navigate(dest);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    submitLogin(email, password, portal);
  }

  async function handleRequestReset(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email);
      setInfo(
        `${res.message}${res.devResetCode ? ` (Local reset code: ${res.devResetCode})` : ""}`
      );
      setResetStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmReset(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await authService.resetPassword(email, resetCode, newPassword);
      setInfo(res.message);
      setResetMode(false);
      setResetStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: "490px" }}>
        <div className="card">
          <h1 style={{ marginTop: 0, fontSize: "1.6rem" }}>KIIT ShareRide Sign In</h1>
          <p style={{ color: "var(--slate-600)", marginTop: "0.25rem", marginBottom: "1rem" }}>
            {portal === "DRIVER" ? (
              "Sign in to the Driver portal with your registered email account."
            ) : (
              <>
                Choose your portal and sign in with your verified <strong>@kiit.ac.in</strong> account.
              </>
            )}
          </p>

          {!resetMode ? (
            <>
              <div
                role="group"
                aria-label="Select Login Portal"
                style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem", marginBottom: "1rem" }}
              >
                <button
                  type="button"
                  className={`btn ${portal === "STUDENT" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setPortal("STUDENT")}
                >
                  <GraduationCap size={17} /> Student Portal
                </button>
                <button
                  type="button"
                  className={`btn ${portal === "DRIVER" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setPortal("DRIVER")}
                >
                  <Car size={17} /> Driver Portal
                </button>
              </div>

              <div
                style={{
                  fontSize: "0.8rem",
                  color: "var(--slate-600)",
                  background: "var(--slate-50)",
                  padding: "0.55rem 0.75rem",
                  borderRadius: "8px",
                  marginBottom: "1rem"
                }}
              >
                {portal === "STUDENT"
                  ? "Student portal requires a verified Student account. Driver accounts must sign into the Driver portal."
                  : "Driver portal requires a verified Driver account. Student accounts are restricted from Driver access."}
              </div>

              {error && <div className="alert alert-error">{error}</div>}
              {info && <div className="alert alert-success">{info}</div>}

              <form onSubmit={handleSubmit} className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="login-email">
                    {portal === "DRIVER" ? "Email Address" : "KIIT Email"}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    className="input"
                    placeholder={portal === "DRIVER" ? "driver@example.com" : "2205288@kiit.ac.in"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="login-password">Password</label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    className="input"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <LogIn size={17} />
                  {loading
                    ? "Authenticating..."
                    : `Sign in to ${portal === "DRIVER" ? "Driver" : "Student"} Dashboard`}
                </button>
              </form>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.9rem" }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setResetMode(true);
                    setError("");
                    setInfo("");
                  }}
                >
                  <KeyRound size={14} /> Forgot Password?
                </button>

                {portal === "STUDENT" && (
                  <Link to="/register" style={{ color: "var(--emerald-700)", fontWeight: 600, fontSize: "0.88rem" }}>
                    Create Account
                  </Link>
                )}
              </div>

              <div style={{ marginTop: "1.2rem", paddingTop: "1rem", borderTop: "1px solid var(--slate-200)" }}>
                <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--slate-600)", marginBottom: "0.5rem" }}>
                  Local Verified Test Accounts:
                </div>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={loading}
                    onClick={() => submitLogin("2205288@kiit.ac.in", "Kiit@2026", "STUDENT")}
                  >
                    Sneha (Student)
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={loading}
                    onClick={() => submitLogin("2205101@kiit.ac.in", "Kiit@2026", "DRIVER")}
                  >
                    Aarav (Driver)
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div>
              {error && <div className="alert alert-error">{error}</div>}
              {info && <div className="alert alert-success">{info}</div>}

              {resetStep === 1 ? (
                <form onSubmit={handleRequestReset} className="form-grid">
                  <div className="form-group">
                    <label className="form-label">
                      {portal === "DRIVER" ? "Registered Email" : "Registered KIIT Email"}
                    </label>
                    <input
                      type="email"
                      required
                      className="input"
                      placeholder={portal === "DRIVER" ? "driver@example.com" : "2205288@kiit.ac.in"}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    Send Reset Code
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Verification Code</label>
                    <input
                      required
                      className="input"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      className="input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    Reset Password
                  </button>
                </form>
              )}

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: "0.8rem" }}
                onClick={() => setResetMode(false)}
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
