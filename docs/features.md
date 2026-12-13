# Features — KIIT ShareRide

## 1. Verified KIIT Student Onboarding
- University-only sign-up (`@kiit.ac.in`) enforced at both client validation and Cognito Pre-SignUp Lambda trigger.
- Student profile stores KIIT Roll Number, Hostel/Campus Zone, School/Branch, Phone Number, Vehicle Type (Car / Bike / Auto-Share / Cab-Split), and Eco-Impact stats.

## 2. Smart Route & Time Matching Engine
- **Campus & Bhubaneswar Corridor Awareness**: Recognizes popular KIIT nodes (`Campus 15`, `Campus 6`, `KP-7 Hostel`, `QC-4`, `Patia Square`, `KIIT Square`, `Infocity`, `Jaydev Vihar`, `Master Canteen Railway Station`, `Bhubaneswar Airport`, `Esplanade One`, `Cuttack Netaji Bus Terminal`).
- **Waypoint Overlap**: A driver going `Campus 15 → Patia Square → Master Canteen → Bhubaneswar Airport` automatically matches a student looking for `Patia Square → Master Canteen`!
- **Time Window Flexibility**: Scores rides within a configurable departure window (e.g., ±15m, ±30m, ±60m) and displays clear match badges (`98% Best Match`, `85% Corridor Match`).

## 3. Offer Ride (Car, Two-Wheeler, or Shared Cab)
- Drivers specify origin, destination, intermediate stops/waypoints, departure date & time, total available seats, price per seat (INR), vehicle info, and optional **Instant Book** toggle.
- Supports **Cab-Split Mode** when a student books an Uber/Ola/Auto to the Airport or Station and wants 1–3 co-passengers to split the fare.

## 4. Seat Request & Management
- Passengers request 1 or more seats with an optional pickup note (e.g., *"Waiting near Campus 15 Gate 2"*).
- Drivers view incoming requests in **My Bookings** and can **Approve** or **Decline** in one click.
- Passengers can cancel a pending/confirmed seat, automatically releasing seats back into the ride pool.

## 5. Real-Time Notifications (Amazon SNS + In-App Feed)
- Notifications are dispatched via **Amazon SNS** (for SMS/email delivery in production) and persisted in the `Notifications` table for the in-app notification center.
- Events covered:
  - New booking request sent to driver
  - Booking approved / rejected sent to passenger
  - Passenger cancelled seat sent to driver
  - Ride cancelled by driver sent to all passengers
  - Upcoming ride reminder (EventBridge scheduled trigger)

## 6. Sustainability & Savings Dashboard
- Tracks total INR saved and estimated kg of CO₂ prevented per user and across the platform.
