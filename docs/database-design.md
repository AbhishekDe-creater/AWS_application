# Database Design — Amazon DynamoDB

KIIT ShareRide uses four DynamoDB tables configured with **On-Demand (`PAY_PER_REQUEST`)** billing to scale effortlessly with campus semester traffic spikes.

---

## 1. `KIIT_ShareRide_Users`
- **Partition Key**: `userId` (`S`) — Cognito `sub` UUID
- **GSI (`EmailIndex`)**: `email` (`S`)
- **Attributes**:
  - `userId`, `email`, `fullName`, `rollNumber`, `department`, `phone`
  - `vehicle` (`{ type, model, plateNumber, color }`)
  - `rating` (`N`), `ridesOffered` (`N`), `ridesTaken` (`N`), `co2SavedKg` (`N`), `moneySavedInr` (`N`)
  - `createdAt`, `updatedAt`

---

## 2. `KIIT_ShareRide_Rides`
- **Partition Key**: `rideId` (`S`)
- **GSI 1 (`DriverIndex`)**: `driverId` (`S`) + `departureTime` (`S`)
- **GSI 2 (`StatusDepartureIndex`)**: `status` (`S`) + `departureTime` (`S`)
- **Attributes**:
  - `rideId`, `driverId`, `driverName`, `driverRoll`, `driverPhone`, `driverRating`
  - `origin` (`S`), `destination` (`S`), `waypoints` (`L` of strings)
  - `corridor` (`S`), `departureTime` (`S` ISO-8601)
  - `totalSeats` (`N`), `availableSeats` (`N`), `pricePerSeat` (`N`)
  - `vehicleType` (`CAR | BIKE | CAB_SPLIT`), `vehicleDetails` (`S`)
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
