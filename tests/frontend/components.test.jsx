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

    fireEvent.click(screen.getByRole("button", { name: /Request Seat/i }));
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
    expect(screen.getByRole("button", { name: /Dark/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Street/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Carto/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /\+ API Map/i })).toBeInTheDocument();
    expect(screen.getByText(/16 km road route/i)).toBeInTheDocument();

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
            vehicleType: "CAB_SPLIT",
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
    expect(screen.getByText("Excellent Match • 88%")).toBeInTheDocument();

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
  });
});
