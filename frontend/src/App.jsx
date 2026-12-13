import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentHome from "./pages/StudentHome";
import FindRide from "./pages/FindRide";
import MyBookings from "./pages/MyBookings";
import DriverDashboard from "./pages/DriverDashboard";
import OfferRide from "./pages/OfferRide";
import ManageRides from "./pages/ManageRides";
import PassengerRequests from "./pages/PassengerRequests";
import DriverHistory from "./pages/DriverHistory";
import Profile from "./pages/Profile";
import { getStoredUser } from "./services/authService";

/**
 * Strict RBAC Route Guards:
 * - Students can ONLY access Student routes.
 * - Drivers can ONLY access Driver routes.
 */
function RequireStudent({ user, children }) {
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "DRIVER") return <Navigate to="/driver" replace />;
  return children;
}

function RequireDriver({ user, children }) {
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "DRIVER") return <Navigate to="/student" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());

  useEffect(() => {
    function syncUser() {
      setUser(getStoredUser());
    }
    window.addEventListener("kiit-auth-change", syncUser);
    return () => window.removeEventListener("kiit-auth-change", syncUser);
  }, []);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar user={user} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home user={user} />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Student / Passenger Portal (Strictly Blocked for Drivers) */}
            <Route
              path="/student"
              element={
                <RequireStudent user={user}>
                  <StudentHome user={user} />
                </RequireStudent>
              }
            />
            <Route
              path="/student/find-ride"
              element={
                <RequireStudent user={user}>
                  <FindRide user={user} />
                </RequireStudent>
              }
            />
            <Route
              path="/student/bookings"
              element={
                <RequireStudent user={user}>
                  <MyBookings user={user} />
                </RequireStudent>
              }
            />
            <Route
              path="/student/profile"
              element={
                <RequireStudent user={user}>
                  <Profile user={user} />
                </RequireStudent>
              }
            />

            {/* Driver / Ride Provider Portal (Strictly Blocked for Students) */}
            <Route
              path="/driver"
              element={
                <RequireDriver user={user}>
                  <DriverDashboard user={user} />
                </RequireDriver>
              }
            />
            <Route
              path="/driver/create-ride"
              element={
                <RequireDriver user={user}>
                  <OfferRide user={user} />
                </RequireDriver>
              }
            />
            <Route
              path="/driver/manage-rides"
              element={
                <RequireDriver user={user}>
                  <ManageRides user={user} />
                </RequireDriver>
              }
            />
            <Route
              path="/driver/requests"
              element={
                <RequireDriver user={user}>
                  <PassengerRequests user={user} />
                </RequireDriver>
              }
            />
            <Route
              path="/driver/history"
              element={
                <RequireDriver user={user}>
                  <DriverHistory user={user} />
                </RequireDriver>
              }
            />
            <Route
              path="/driver/profile"
              element={
                <RequireDriver user={user}>
                  <Profile user={user} />
                </RequireDriver>
              }
            />

            {/* Legacy route redirects */}
            <Route path="/find-ride" element={<Navigate to="/student/find-ride" replace />} />
            <Route path="/offer-ride" element={<Navigate to="/driver/create-ride" replace />} />
            <Route path="/my-bookings" element={<Navigate to="/student/bookings" replace />} />
            <Route
              path="/profile"
              element={
                <Navigate to={user?.role === "DRIVER" ? "/driver/profile" : "/student/profile"} replace />
              }
            />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
