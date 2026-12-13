import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@testing-library/jest-dom";

import RideCard from "../../frontend/src/components/RideCard";
import RideMap from "../../frontend/src/components/RideMap";
import SearchBar from "../../frontend/src/components/SearchBar";
import BookingCard from "../../frontend/src/components/BookingCard";
import FindRide from "../../frontend/src/pages/FindRide";
import Home from "../../frontend/src/pages/Home";
import Navbar from "../../frontend/src/components/Navbar";
import StudentHome from "../../frontend/src/pages/StudentHome";
import DriverHistory from "../../frontend/src/pages/DriverHistory";
import Login from "../../frontend/src/pages/Login";
import Profile from "../../frontend/src/pages/Profile";

describe("KIIT ShareRide Frontend Components", () => {
  it("renders RideCard with Smart Match badge and sends seat request", () => {
    const ride = {
      rideId: "ride-1",
      driverId: "drv-1",
      driverName: "Aarav Mohanty",
      driverVerified: true,
      pickup: "KIIT Campus 15",
      destination: "Bhubaneswar Airport",
      waypoints: ["Patia Square"],
      departureTime: "2026-12-20T08:30:00.000Z",
      totalSeats: 3,
      availableSeats: 2,
      estimatedPerPersonCost: 100,
      vehicleType: "CAR",
      vehicleDetails: "Hyundai i20",
      matchScore: 96,
      matchBadge: "Excellent Match"
    };

    const onBook = vi.fn();
    render(<RideCard ride={ride} onBook={onBook} />);

    expect(screen.getByText("Excellent Match • 96%")).toBeInTheDocument();
    expect(screen.getByText("KIIT Campus 15")).toBeInTheDocument();
    expect(screen.getByText("Bhubaneswar Airport")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Send Request for Ride/i }));
    fireEvent.click(screen.getByRole("button", { name: /Send Seat Request/i }));

    expect(onBook).toHaveBeenCalledTimes(1);
    expect(onBook.mock.calls[0][0].rideId).toBe("ride-1");
  });

  it("renders Request Sent and Request Approved badges based on myBookingStatus", () => {
    const baseRide = {
      rideId: "ride-2",
      driverId: "drv-1",
      driverName: "Aarav Mohanty",
      pickup: "KIIT Campus 15",
      destination: "Bhubaneswar Airport",
      departureTime: "2026-12-20T08:30:00.000Z",
      totalSeats: 3,
      availableSeats: 2,
      estimatedPerPersonCost: 100
    };

    const { rerender } = render(<RideCard ride={{ ...baseRide, myBookingStatus: "PENDING" }} onBook={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Request Sent/i })).toBeDisabled();

    rerender(<RideCard ride={{ ...baseRide, myBookingStatus: "CONFIRMED" }} onBook={vi.fn()} />);
    expect(screen.getByText(/Request Approved/i)).toBeInTheDocument();
  });

  it("submits SearchBar filters including pickup, destination, and seats", () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);

    fireEvent.change(screen.getByLabelText(/Pickup Location/i), {
      target: { value: "Patia Square" }
    });
    fireEvent.change(screen.getByLabelText(/Destination/i), {
      target: { value: "Bhubaneswar Airport" }
    });
    fireEvent.click(screen.getByRole("button", { name: /Find Rides/i }));

    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        pickup: "Patia Square",
        destination: "Bhubaneswar Airport",
        seats: 1
      })
    );
  });

  it("triggers Driver Accept and Reject actions on BookingCard", () => {
    const booking = {
      bookingId: "bkg-101",
      pickup: "KIIT Campus 15",
      destination: "Bhubaneswar Airport",
      departureTime: "2026-12-20T08:30:00.000Z",
      createdAt: "2026-12-19T10:00:00.000Z",
      seatsRequested: 1,
      estimatedContribution: 100,
      passengerName: "Sneha Patnaik",
      passengerRoll: "2205288",
      status: "PENDING"
    };

    const onAction = vi.fn();
    render(<BookingCard booking={booking} role="driver" onAction={onAction} />);

    fireEvent.click(screen.getByRole("button", { name: /Accept Request/i }));
    expect(onAction).toHaveBeenCalledWith("bkg-101", "APPROVE");

    fireEvent.click(screen.getByRole("button", { name: /Reject Request/i }));
    expect(onAction).toHaveBeenCalledWith("bkg-101", "REJECT");
  });

  it("renders RideMap header, view toggles, and triggers RideCard map preview", () => {
    const ride = {
      rideId: "ride-map-1",
      driverId: "drv-1",
      driverName: "Aarav Mohanty",
      pickup: "KIIT Campus 15",
      destination: "Bhubaneswar Airport",
      waypoints: ["Patia Square"],
      departureTime: "2026-12-20T08:30:00.000Z",
      totalSeats: 3,
      availableSeats: 2,
      estimatedPerPersonCost: 95
    };

    const onPreviewMap = vi.fn();
    render(
      <div>
        <RideMap pickup="KIIT Campus 15" destination="Bhubaneswar Airport" rides={[ride]} />
        <RideCard ride={ride} onBook={vi.fn()} onPreviewMap={onPreviewMap} />
      </div>
    );

    expect(screen.getByText("Bhubaneswar & KIIT Live Map")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /All matches/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Bhubaneswar/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /KIIT campus/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Autos$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Dark/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Street/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Carto/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /\+ API Map/i })).toBeInTheDocument();
    expect(screen.getByText(/14 km road route/i)).toBeInTheDocument();
    expect(screen.getByText(/30–40 min off-peak/i)).toBeInTheDocument();
    expect(screen.getByText(/without live traffic conditions/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Map$/i }));
    expect(onPreviewMap).toHaveBeenCalledWith(ride);
  });

  it("renders integrated FindRide planner, map, and matched rides from API", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        rides: [
          {
            rideId: "ride-api-1",
            driverId: "drv-1",
            driverName: "Priya Mishra",
            pickup: "KIIT Square",
            destination: "Bhubaneswar Airport",
            departureTime: "2026-12-20T11:00:00.000Z",
            totalSeats: 3,
            availableSeats: 2,
            estimatedPerPersonCost: 110,
            vehicleType: "CAR",
            matchScore: 88,
            matchBadge: "Excellent Match"
          }
        ]
      })
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter>
        <FindRide user={{ userId: "stu-1", role: "STUDENT" }} />
      </MemoryRouter>
    );

    expect(screen.getByText("Plan your journey")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Swap locations/i })).toBeInTheDocument();
    expect(screen.getByText("Bhubaneswar & KIIT Live Map")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Priya Mishra")).toBeInTheDocument();
    });
    expect(screen.getByText(/All Available Drivers & Shared Rides/i)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /All Available Drivers \(1\)/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Matched Shared Rides \(1\)/i })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Two-Wheeler/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Cab Splits/i })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: /EV Vehicles/i })).toBeInTheDocument();
    expect(screen.getByText("Excellent Match • 88%")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Pickup location/i), {
      target: { value: "KIIT Square" }
    });
    fireEvent.change(screen.getByLabelText(/Destination/i), {
      target: { value: "Bhubaneswar Airport" }
    });
    fireEvent.click(screen.getByRole("button", { name: /Find shared rides/i }));

    await waitFor(() => {
      expect(screen.getByText(/Matching Drivers & Shared Rides/i)).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("pickup=KIIT+Square&destination=Bhubaneswar+Airport"),
      expect.any(Object)
    );

    // Clicking All Available Drivers tab restores full driver view
    fireEvent.click(screen.getByRole("tab", { name: /All Available Drivers/i }));
    await waitFor(() => {
      expect(screen.getByText(/All Available Drivers & Shared Rides/i)).toBeInTheDocument();
    });

    // Selecting Cars Only shows only cars on the map (no autos)
    const vehicleSelect = screen.getByLabelText(/Filter by vehicle type/i);
    fireEvent.change(vehicleSelect, { target: { value: "CAR" } });
    await waitFor(() => {
      expect(screen.getByText(/1 car/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/6 autos/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Autos$/i })).toBeDisabled();

    // Selecting EV Vehicles displays EV mode on map without autos
    fireEvent.change(vehicleSelect, { target: { value: "EV" } });
    await waitFor(() => {
      expect(screen.getByText(/0 EV vehicles/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/6 autos/i)).not.toBeInTheDocument();

    // Selecting Auto-Rickshaws shows autos only (excludes car rides)
    fireEvent.change(vehicleSelect, { target: { value: "AUTO" } });
    await waitFor(() => {
      expect(screen.getByText(/6 autos/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/1 car/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Priya Mishra")).not.toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("renders Home without the map and shows both role portals", () => {
    render(
      <MemoryRouter>
        <Home user={null} />
      </MemoryRouter>
    );

    expect(screen.getByText(/KIIT ShareRide — Smart Campus Carpooling on AWS/i)).toBeInTheDocument();
    expect(screen.getByText(/Two Dedicated Role Portals/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Interactive Bhubaneswar KIIT ShareRide Map/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Term Break Travel Board/i)).not.toBeInTheDocument();
  });

  it("renders Student Navbar with ONLY Home, Find Rides, My Bookings, and My Profile", () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ notifications: [] }) }));

    render(
      <MemoryRouter>
        <Navbar user={{ userId: "stu-1", role: "STUDENT", fullName: "Sneha Patnaik", activePortal: "STUDENT" }} />
      </MemoryRouter>
    );

    const nav = screen.getByRole("navigation", { name: /Student Navigation/i });
    const links = Array.from(nav.querySelectorAll("a")).map((a) => a.textContent.trim());
    expect(links).toEqual(["Home", "Find Rides", "My Bookings", "My Profile"]);
    expect(screen.queryByText(/Term Break/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Drivers & Schema/i)).not.toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("renders Driver Navbar strictly for Driver portal without Student View switcher", () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ notifications: [] }) }));

    render(
      <MemoryRouter>
        <Navbar user={{ userId: "drv-1", role: "DRIVER", fullName: "Aarav Mohanty", activePortal: "DRIVER" }} />
      </MemoryRouter>
    );

    expect(screen.getByText("Driver Portal")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Student View/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Driver View/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: /Student Navigation/i })).not.toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("renders StudentHome with Future Aspects, Upcoming Features, and cumulative money saved", async () => {
    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("/bookings/my")) {
        return {
          ok: true,
          json: async () => ({
            bookings: [
              {
                bookingId: "bkg-1",
                rideId: "ride-300",
                driverName: "Aarav Mohanty",
                pickup: "KIIT Campus 15",
                destination: "Bhubaneswar Airport",
                departureTime: "2026-12-20T10:00:00.000Z",
                seatsBooked: 1,
                seatsRequested: 1,
                vehicleType: "EV",
                distanceKm: 10,
                totalFare: 300,
                peopleSharing: 3,
                estimatedContribution: 100,
                estimatedSavingsInr: 200,
                status: "CONFIRMED"
              }
            ]
          })
        };
      }
      if (String(url).includes("/trips/my")) {
        return { ok: true, json: async () => ({ trips: [] }) };
      }
      if (String(url).includes("/profile")) {
        return {
          ok: true,
          json: async () => ({
            user: {
              userId: "stu-1",
              role: "STUDENT",
              fullName: "Sneha Patnaik",
              moneySavedInr: 150,
              co2SavedKg: 12
            }
          })
        };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter>
        <StudentHome user={{ userId: "stu-1", role: "STUDENT", fullName: "Sneha Patnaik", moneySavedInr: 150, co2SavedKg: 12 }} />
      </MemoryRouter>
    );

    expect(screen.queryByText(/Active Drivers Around Your Location/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Search Scheduled & Live Rides/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Future Aspects of the Organization/i)).toBeInTheDocument();
    expect(screen.getByText(/Upcoming Features for Rides/i)).toBeInTheDocument();

    // Existing saved ₹150 + confirmed ride saving ₹200 (₹300 / 3 people = ₹100 paid -> ₹200 saved) = ₹350
    // Existing CO2 12 kg + 10 km EV ride * 0.16 kg/km (1.6 kg) = 13.6 kg CO2
    await waitFor(() => {
      expect(screen.getByText("₹350")).toBeInTheDocument();
      expect(screen.getByText("13.6 kg CO₂")).toBeInTheDocument();
    });

    vi.unstubAllGlobals();
  });

  it("renders DriverHistory with Money Earned and Passengers Transported without CO2 or Fuel cards", async () => {
    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("/profile")) {
        return {
          ok: true,
          json: async () => ({
            user: {
              userId: "drv-1",
              role: "DRIVER",
              fullName: "Aarav Mohanty",
              passengersTransported: 3,
              moneyEarnedInr: 450
            }
          })
        };
      }
      if (String(url).includes("/rides/mine")) {
        return { ok: true, json: async () => ({ rides: [] }) };
      }
      if (String(url).includes("/trips/my")) {
        return {
          ok: true,
          json: async () => ({
            trips: [
              {
                tripId: "trip-1",
                rideId: "ride-1",
                pickup: "KIIT Campus 15",
                destination: "Bhubaneswar Airport",
                departureTime: "2026-12-13T09:00:00.000Z",
                totalPassengers: 3,
                fareEarnedInr: 450,
                completionStatus: "COMPLETED"
              }
            ]
          })
        };
      }
      if (String(url).includes("/bookings/driver")) {
        return { ok: true, json: async () => ({ bookings: [] }) };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter>
        <DriverHistory />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("₹450")).toBeInTheDocument();
    });
    expect(screen.getByText("Passengers Transported")).toBeInTheDocument();
    expect(screen.getByText("Money Earned")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByText(/Est\. Fuel Saved/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Est\. CO₂ Avoided/i)).not.toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it("shows Create Account and switches to normal Email Address in Driver portal sign-in", () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    expect(screen.getByText("Create Account")).toBeInTheDocument();
    expect(screen.getByLabelText("KIIT Email")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Driver Portal/i }));

    expect(screen.getByText("Create Account")).toBeInTheDocument();
    expect(screen.getByLabelText("Email Address")).toBeInTheDocument();
    expect(screen.queryByLabelText("KIIT Email")).not.toBeInTheDocument();
  });

  it("renders cumulative CO2 avoided and money saved on Student Profile", async () => {
    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("/bookings/my")) {
        return {
          ok: true,
          json: async () => ({
            bookings: [
              {
                bookingId: "bkg-1",
                rideId: "ride-300",
                vehicleType: "EV",
                distanceKm: 10,
                totalFare: 300,
                peopleSharing: 3,
                estimatedContribution: 100,
                estimatedSavingsInr: 200,
                estimatedCo2SavedKg: 1.6,
                status: "CONFIRMED"
              }
            ]
          })
        };
      }
      if (String(url).includes("/profile")) {
        return {
          ok: true,
          json: async () => ({
            user: {
              userId: "stu-2205288",
              role: "STUDENT",
              name: "Sneha Patnaik",
              email: "2205288@kiit.ac.in",
              rollNumber: "2205288",
              verified: true,
              moneySavedInr: 0,
              co2SavedKg: 0,
              ridesTaken: 0
            },
            trips: [],
            reports: []
          })
        };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter>
        <Profile
          user={{
            userId: "stu-2205288",
            role: "STUDENT",
            name: "Sneha Patnaik",
            email: "2205288@kiit.ac.in",
            rollNumber: "2205288",
            verified: true,
            moneySavedInr: 0,
            co2SavedKg: 0
          }}
        />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("₹200")).toBeInTheDocument();
      expect(screen.getByText("1.6 kg")).toBeInTheDocument();
    });

    vi.unstubAllGlobals();
  });
});
