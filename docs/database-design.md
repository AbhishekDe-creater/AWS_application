# Database Design — Amazon DynamoDB

KIIT ShareRide uses four DynamoDB tables configured with **On-Demand (`PAY_PER_REQUEST`)** billing to scale effortlessly with campus semester traffic spikes.

---

## 1. `KIIT_ShareRide_Users`
- **Partition Key**: `userId` (`S`) — Cognito `sub` UUID
- **GSI (`EmailIndex`)**: `email` (`S`)
- **Attributes**:
  - `userId`, `email`, `fullName`, `rollNumber`, `department`, `phone`, `role` (`STUDENT | DRIVER`)
  - `vehicle` (`{ type, model, plateNumber, color, capacity }`) — capacity `4` students per driver (`CAR | AUTO | CAB_SPLIT`)
  - `rating` (`N`), `ridesOffered` (`N`), `ridesTaken` (`N`), `co2SavedKg` (`N`), `moneySavedInr` (`N`)
  - `createdAt`, `updatedAt`
- **Seeded Database Directory**: 2 verified `DRIVER` records (each with 4-student carrying capacity) and 10 verified `@kiit.ac.in` `STUDENT` records stored in `KIIT_ShareRide_Users` (`backend/.local-db.json` & `backend/shared/db.js`).

---

## 2. `KIIT_ShareRide_Rides`
- **Partition Key**: `rideId` (`S`)
- **GSI 1 (`DriverIndex`)**: `driverId` (`S`) + `departureTime` (`S`)
- **GSI 2 (`StatusDepartureIndex`)**: `status` (`S`) + `departureTime` (`S`)
- **Attributes**:
  - `rideId`, `driverId`, `driverName`, `driverRoll`, `driverPhone`, `driverRating`
  - `origin` (`S`), `destination` (`S`), `waypoints` (`L` of ordered intermediate stop strings)
  - `corridor` (`S`), `departureTime` (`S` ISO-8601)
  - `totalSeats` (`N`, default `4`), `availableSeats` (`N`), `pricePerSeat` (`N`)
  - `vehicleType` (`CAR | AUTO | CAB_SPLIT`), `vehicleDetails` (`S`)
  - `instantBook` (`BOOL`), `notes` (`S`)
  - `status` (`OPEN | FULL | CANCELLED | COMPLETED`)
  - `createdAt`, `updatedAt`

---

## 3. `KIIT_ShareRide_Bookings`
- **Partition Key**: `bookingId` (`S`)
- **GSI 1 (`RideBookingsIndex`)**: `rideId` (`S`) + `createdAt` (`S`)
- **GSI 2 (`PassengerBookingsIndex`)**: `passengerId` (`S`) + `createdAt` (`S`)
- **Attributes**:
  - `bookingId`, `rideId`, `passengerId`, `passengerName`, `passengerRoll`, `passengerPhone`
  - `driverId`, `seatsBooked` (`N`), `totalFare` (`N`)
  - `pickupPoint` (`S`), `passengerNote` (`S`)
  - `status` (`PENDING | CONFIRMED | REJECTED | CANCELLED_BY_PASSENGER | CANCELLED_BY_DRIVER`)
  - `createdAt`, `updatedAt`

### Concurrency Control (Preventing Overbooking)
When `bookRide` runs, DynamoDB performs an atomic `UpdateItem` on `KIIT_ShareRide_Rides`:
```text
UpdateExpression: SET availableSeats = availableSeats - :seats
ConditionExpression: #status = :open AND availableSeats >= :seats
```
If two students click "Book Last Seat" at the same millisecond, only the first succeeds; the second receives `ConditionalCheckFailedException` (HTTP `409 Conflict`).

---

## 4. `KIIT_ShareRide_Notifications`
- **Partition Key**: `userId` (`S`)
- **Sort Key**: `notificationId` (`S`) — timestamp-prefixed ULID/UUID for chronological ordering
- **Attributes**:
  - `userId`, `notificationId`, `type`, `title`, `message`, `rideId`, `bookingId`, `read` (`BOOL`), `snsMessageId` (`S`), `createdAt`

---

## 5. `KIIT_ShareRide_FareModel` (EV Fare & Cost Planning Model)
- **Partition Key**: `recordType` (`S` — `ASSUMPTIONS | ROUTE_FARE | TRIP_COST_MODEL | MARKET_REFERENCES`)
- **Sort Key**: `recordKey` (`S`)
- **Pricing Assumptions**:
  - Base charge: `₹50`, Distance rate: `₹14/km`, Time rate: `₹1.50/min`, Booking fee: `₹10`, Minimum fare: `₹100`, Max capacity: `4` (`3` for Auto).
  - Full-car fare formula: `MAX(100, 50 + km * 14 + minutes * 1.50 + 10)`
  - Per-student split: `ROUNDUP(fullCarFare / occupiedSeats, 0)` (1, 2, 3, or 4 students).
  - EV efficiency assumption: `6 km/kWh` (`₹8–₹12/kWh` electricity); waiting: `5 min` free then `₹1.50/min`; night surcharge after 10 PM: `₹20`.
- **Seeded Destination Route Estimates (12 KIIT–Bhubaneswar routes)**:
  - `Patia Square` (2 km / 8 min / ₹100 full / 0.33 kWh), `Infocity Square` (3 km / 10 min / ₹117 / 0.50 kWh), `Nandankanan Zoo` (8 km / 20 min / ₹202 / 1.33 kWh), `Jaydev Vihar` (8 km / 20 min / ₹202 / 1.33 kWh), `Esplanade One Mall` (10 km / 25 min / ₹238 / 1.67 kWh), `Ram Mandir` (11 km / 25 min / ₹252 / 1.83 kWh), `Bhubaneswar Railway Station` (12 km / 28 min / ₹270 / 2.00 kWh), `Baramunda Bus Stand` (13 km / 30 min / ₹287 / 2.17 kWh), `DN Regalia Mall` (14 km / 30 min / ₹301 / 2.33 kWh), `Bhubaneswar Airport` (14 km / 30 min / ₹301 / 2.33 kWh), `Lingaraj Temple` (17 km / 35 min / ₹351 / 2.83 kWh), `Khandagiri Caves` (18 km / 40 min / ₹372 / 3.00 kWh).
- **Illustrative Airport Trip Cost Allocation (`₹300`)**: Driver payout `₹150`, Electricity `₹25`, Tyres/maintenance `₹20`, Depreciation & insurance `₹45`, Platform/payment `₹30`, Contingency `₹30`.
- **Accuracy Caveat**: Values are editable planning inputs (not live ride-hailing quotes or audited operator invoices); validate with live route distances, charging bills, and driver quotes before production billing.
