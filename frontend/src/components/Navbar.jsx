import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bell, LogOut, ArrowLeftRight, ShieldCheck, Menu, X } from "lucide-react";
import { authService } from "../services/authService";
import { bookingService } from "../services/bookingService";
import { formatDateTime } from "../assets/locations";

export default function Navbar({ user }) {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activePortal = user?.activePortal || user?.role || "STUDENT";
  const isDriverPortal = user?.role === "DRIVER" && activePortal === "DRIVER";

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    let cancelled = false;
    async function loadNotifications() {
      try {
        const data = await bookingService.getNotifications();
        if (!cancelled) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {
        // Ignore transient polling failures
      }
    }

    loadNotifications();
    const timer = setInterval(loadNotifications, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user]);

  async function handleMarkAllRead() {
    try {
      const data = await bookingService.markNotificationsRead();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore error
    }
  }

  async function handleSwitchPortal() {
    if (user?.role !== "DRIVER") return;
    const nextPortal = isDriverPortal ? "STUDENT" : "DRIVER";
    try {
      await authService.switchRole(nextPortal);
      setMobileOpen(false);
      navigate(nextPortal === "DRIVER" ? "/driver" : "/student");
    } catch {
      // Ignore
    }
  }

  async function handleLogout() {
    await authService.logout();
    setShowNotifs(false);
    setMobileOpen(false);
    navigate("/login");
  }

  const studentNav = [
    { to: "/student", label: "Home", end: true },
    { to: "/student/find-ride", label: "Find Rides" },
    { to: "/student/bookings", label: "My Bookings" },
    { to: "/student/travel-board", label: "Term Break Board" },
    { to: "/student/profile", label: "My Profile" }
  ];

  const driverNav = [
    { to: "/driver", label: "Dashboard", end: true },
    { to: "/driver/create-ride", label: "Create Ride" },
    { to: "/driver/manage-rides", label: "Manage Rides" },
    { to: "/driver/requests", label: "Passenger Requests" },
    { to: "/driver/history", label: "Trip History" },
    { to: "/driver/profile", label: "My Profile" }
  ];

  const navItems = user ? (isDriverPortal ? driverNav : studentNav) : [];

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={user ? (isDriverPortal ? "/driver" : "/student") : "/"} className="brand">
          <img src="/logo.png" alt="KIIT ShareRide Logo" />
          <span>
            KIIT <span className="accent">ShareRide</span>
          </span>
        </Link>

        {user && (
          <nav className="nav-links" aria-label={isDriverPortal ? "Driver Navigation" : "Student Navigation"}>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="nav-actions">
          {user ? (
            <>
              <span className={`badge ${isDriverPortal ? "badge-amber" : "badge-green"}`}>
                <ShieldCheck size={12} />
                {isDriverPortal ? "Driver Portal" : "Student Portal"}
              </span>

              {user.role === "DRIVER" && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSwitchPortal}
                  title="Switch between Driver and Student mode"
                >
                  <ArrowLeftRight size={14} />
                  {isDriverPortal ? "Student View" : "Driver View"}
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowNotifs((prev) => !prev)}
                aria-label="Notifications"
              >
                <Bell size={16} />
                {unreadCount > 0 && <span className="badge badge-green">{unreadCount}</span>}
              </button>

              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout} title="Sign Out">
                <LogOut size={16} />
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm mobile-menu-btn"
                aria-label="Toggle navigation menu"
                onClick={() => setMobileOpen((prev) => !prev)}
              >
                {mobileOpen ? <X size={17} /> : <Menu size={17} />}
              </button>

              {showNotifs && (
                <div className="notif-popover" role="dialog" aria-label="Email & Ride Notifications">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.65rem"
                    }}
                  >
                    <strong style={{ fontSize: "0.92rem" }}>SES / Ride Notifications</strong>
                    {unreadCount > 0 && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
                        Mark read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p style={{ color: "var(--slate-600)", fontSize: "0.85rem", margin: 0 }}>
                      No notifications yet.
                    </p>
                  ) : (
                    <div style={{ display: "grid", gap: "0.55rem" }}>
                      {notifications.map((n) => (
                        <div
                          key={n.notificationId}
                          style={{
                            padding: "0.6rem",
                            borderRadius: "10px",
                            background: n.read ? "var(--slate-50)" : "var(--emerald-50)",
                            border: "1px solid var(--slate-200)"
                          }}
                        >
                          <div style={{ fontWeight: 600, fontSize: "0.84rem" }}>{n.title}</div>
                          <div style={{ fontSize: "0.8rem", color: "var(--slate-600)", marginTop: "0.2rem" }}>
                            {n.message}
                          </div>
                          <div style={{ fontSize: "0.72rem", color: "var(--slate-400)", marginTop: "0.25rem" }}>
                            {formatDateTime(n.createdAt)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register (@kiit.ac.in)
              </Link>
            </>
          )}
        </div>
      </div>

      {user && (
        <div className={`mobile-nav-drawer ${mobileOpen ? "open" : ""}`}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  );
}
