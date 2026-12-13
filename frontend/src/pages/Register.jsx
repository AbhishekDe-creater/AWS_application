import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, GraduationCap, Car } from "lucide-react";
import { authService } from "../services/authService";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    role: "STUDENT",
    name: "",
    email: "",
    rollNumber: "",
    department: "School of Computer Engineering (CSE)",
    hostel: "KP-7",
    phone: "",
    password: "",
    vehicleType: "CAR",
    vehicleModel: "",
    plateNumber: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const normalizedEmail = form.email.trim().toLowerCase();
    if (form.role === "STUDENT" && !normalizedEmail.endsWith("@kiit.ac.in")) {
      setError("Only verified @kiit.ac.in university emails are permitted for students.");
      return;
    }
    if (form.role === "DRIVER" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.role === "DRIVER" && (!form.vehicleModel.trim() || !form.plateNumber.trim())) {
      setError("Drivers must provide their vehicle model and registration plate number.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        role: form.role,
        name: form.name,
        email: form.email,
        rollNumber: form.rollNumber,
        department: form.department,
        hostel: form.hostel,
        phone: form.phone,
        password: form.password,
        ...(form.role === "DRIVER"
          ? {
              vehicle: {
                type: form.vehicleType,
                model: form.vehicleModel,
                plateNumber: form.plateNumber
              }
            }
          : {})
      };
      const res = await authService.register(payload);
      navigate(res.user?.role === "DRIVER" ? "/driver" : "/student");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: "580px" }}>
        <div className="card">
          <h1 style={{ marginTop: 0, fontSize: "1.6rem" }}>Register for KIIT ShareRide</h1>
          <p style={{ color: "var(--slate-600)", marginTop: "0.25rem", marginBottom: "1rem" }}>
            {form.role === "DRIVER" ? (
              "Drivers can register with any valid email address."
            ) : (
              <>
                Select your account role. Verified <strong>@kiit.ac.in</strong> email is enforced via Amazon Cognito.
              </>
            )}
          </p>

          <div
            role="group"
            aria-label="Account Role Selection"
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem", marginBottom: "1.1rem" }}
          >
            <button
              type="button"
              className={`btn ${form.role === "STUDENT" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => updateField("role", "STUDENT")}
            >
              <GraduationCap size={17} /> Student / Passenger
            </button>
            <button
              type="button"
              className={`btn ${form.role === "DRIVER" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => updateField("role", "DRIVER")}
            >
              <Car size={17} /> Driver / Ride Provider
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">Full Name</label>
                <input
                  id="reg-name"
                  required
                  className="input"
                  placeholder="Priya Mishra"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-roll">
                  {form.role === "DRIVER" ? "Driver ID / License Number (Optional)" : "KIIT Roll / ID Number"}
                </label>
                <input
                  id="reg-roll"
                  required={form.role === "STUDENT"}
                  className="input"
                  placeholder={form.role === "DRIVER" ? "OD-02-DL-2026" : "2205999"}
                  value={form.rollNumber}
                  onChange={(e) => updateField("rollNumber", e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">
                {form.role === "DRIVER" ? "Email Address" : "KIIT Email Address"}
              </label>
              <input
                id="reg-email"
                type="email"
                required
                className="input"
                placeholder={form.role === "DRIVER" ? "driver@example.com" : "2205999@kiit.ac.in"}
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
              />
            </div>

            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-dept">School / Department</label>
                <input
                  id="reg-dept"
                  className="input"
                  value={form.department}
                  onChange={(e) => updateField("department", e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-hostel">Hostel / Campus Zone</label>
                <input
                  id="reg-hostel"
                  className="input"
                  value={form.hostel}
                  onChange={(e) => updateField("hostel", e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-phone">Phone Number</label>
                <input
                  id="reg-phone"
                  required
                  className="input"
                  placeholder="+9198XXXXXXXX"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">Password</label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  className="input"
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                />
              </div>
            </div>

            {form.role === "DRIVER" && (
              <div
                style={{
                  background: "var(--emerald-50)",
                  border: "1px solid var(--emerald-100)",
                  borderRadius: "12px",
                  padding: "0.95rem",
                  display: "grid",
                  gap: "0.75rem"
                }}
              >
                <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--emerald-900)" }}>
                  Verified Driver Vehicle Details (Required)
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-vtype">Vehicle Type</label>
                    <select
                      id="reg-vtype"
                      className="select"
                      value={form.vehicleType}
                      onChange={(e) => updateField("vehicleType", e.target.value)}
                    >
                      <option value="CAR">Normal Car</option>
                      <option value="EV">EV Vehicle ⚡</option>
                      <option value="AUTO">Auto-Rickshaw (Max 3 seats)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-vmodel">Vehicle Model & Color</label>
                    <input
                      id="reg-vmodel"
                      required
                      className="input"
                      placeholder="e.g. Swift Dzire White"
                      value={form.vehicleModel}
                      onChange={(e) => updateField("vehicleModel", e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-vplate">Registration Plate Number</label>
                  <input
                    id="reg-vplate"
                    required
                    className="input"
                    placeholder="e.g. OD-02-AB-1234"
                    value={form.plateNumber}
                    onChange={(e) => updateField("plateNumber", e.target.value)}
                  />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              <UserPlus size={17} />
              {loading
                ? form.role === "DRIVER"
                  ? "Creating Driver Account..."
                  : "Verifying @kiit.ac.in..."
                : `Create ${form.role === "DRIVER" ? "Driver" : "Student"} Account`}
            </button>
          </form>

          <p style={{ marginTop: "1.15rem", marginBottom: 0, fontSize: "0.88rem", color: "var(--slate-600)" }}>
            Already registered?{" "}
            <Link to="/login" style={{ color: "var(--emerald-700)", fontWeight: 600 }}>
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
