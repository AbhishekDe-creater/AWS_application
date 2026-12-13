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
import TermBreakBoard from "./pages/TermBreakBoard";
import DriverDashboard from "./pages/DriverDashboard";
import OfferRide from "./pages/OfferRide";
import ManageRides from "./pages/ManageRides";
import PassengerRequests from "./pages/PassengerRequests";
import DriverHistory from "./pages/DriverHistory";
import Profile from "./pages/Profile";
import { getStoredUser } from "./services/authService";

function RequireAuth({ user, children }) {
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

/**
 * Strict RBAC Route Guard:
 * Students can NEVER access Driver routes.
 */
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

            {/* Student / Passenger Portal */}
            <Route
              path="/student"
              element={
                <RequireAuth user={user}>
                  <StudentHome user={user} />
                </RequireAuth>
              }
            />
            <Route
              path="/student/find-ride"
              element={
                <RequireAuth user={user}>
                  <FindRide user={user} />
                </RequireAuth>
              }
            />
            <Route
              path="/student/bookings"
              element={
                <RequireAuth user={user}>
                  <MyBookings user={user} />
                </RequireAuth>
              }
            />
            <Route
              path="/student/travel-board"
              element={
                <RequireAuth user={user}>
                  <TermBreakBoard user={user} />
                </RequireAuth>
              }
            />
            <Route
              path="/student/profile"
              element={
                <RequireAuth user={user}>
                  <Profile user={user} />
                </RequireAuth>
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
            <Route path="/profile" element={<Navigate to="/student/profile" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
