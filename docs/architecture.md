# System Architecture — KIIT ShareRide

## High-Level AWS Architecture

KIIT ShareRide uses a 100% serverless, event-driven architecture on AWS (`ap-south-1` Mumbai region for minimal latency in Odisha):

```text
+-------------------------------------------------------------------+
|                        Student Web Browser                        |
|                    React 18 + Vite + Tailwind                     |
+---------------------------------+---------------------------------+
                                  | HTTPS (Global CDN)
                                  v
+-------------------------------------------------------------------+
|                           AWS Amplify                             |
|           CI/CD Pipeline + Static Hosting + Env Config            |
+----------------+--------------------------------+-----------------+
                 | Auth (JWT)                     | REST API Calls
                 v                                v
+--------------------------------+  +-------------------------------+
|        Amazon Cognito          |  |      Amazon API Gateway       |
| - User Pool (@kiit.ac.in check)|  | - Cognito JWT Authorizer      |
| - PreSignUp Lambda Trigger     |  | - Throttling & CORS           |
+--------------------------------+  +---------------+---------------+
                                                    | Proxy Integration
                                                    v
+-------------------------------------------------------------------+
|                        AWS Lambda (Node.js 20)                    |
|  createRide | searchRides | bookRide | manageBooking | cancelRide |
+----+-----------------------------+---------------------------+----+
     |                             |                           |
     v                             v                           v
+-------------------------+  +--------------------+  +--------------+
|    Amazon DynamoDB      |  |    Amazon SNS      |  | EventBridge  |
| - Users Table           |  | - Booking Alerts   |  | - Ride       |
| - Rides Table (GSIs)    |  | - Status Updates   |  |   Reminders  |
| - Bookings Table (GSIs) |  | - Cancellations    |  |              |
| - Notifications Table   |  +--------------------+  +--------------+
+-------------------------+
```

## Request Flows

### 1. Authentication Flow
1. Student registers on the frontend using their `@kiit.ac.in` email, full name, roll number, and phone number.
2. **Amazon Cognito** invokes the `preSignUp` validation trigger (`aws/cognito/pre-signup-domain-validator.js`) to reject non-KIIT email domains.
3. Upon verification, Cognito issues ID/Access JWT tokens used in the `Authorization: Bearer <token>` header for all API Gateway endpoints.

### 2. Smart Ride Matching Flow (`GET /rides/search`)
1. Passenger enters pickup, destination, desired departure date/time, and optional seats needed.
2. API Gateway routes the request to `searchRides` Lambda.
3. Lambda queries `Rides` table via the `StatusDepartureIndex` GSI (`status = OPEN`), then executes the **Route & Corridor Scoring Engine** (`backend/shared/routeMatcher.js`):
   - Checks exact origin/destination match, corridor waypoint overlap (e.g., *Campus 15 → Patia → Jaydev Vihar → Master Canteen → Airport*), and campus hub proximity.
   - Scores departure time delta within ±90 minutes (highest score within ±20 minutes).
   - Returns ranked matches with a `matchScore` (0–100%), estimated fare split, and CO₂ savings.

### 3. Seat Booking & Driver Notification Flow (`POST /bookings`)
1. Passenger submits a seat request for a ride.
2. `bookRide` Lambda validates ride ownership (drivers cannot book their own ride) and prevents duplicate active bookings by the same passenger.
3. Booking is created with `PENDING` status (or `CONFIRMED` if `instantBook` is enabled) and seats are atomically reserved in DynamoDB using `ConditionExpression: availableSeats >= :seats`.
4. `bookRide` triggers `notifications` / **Amazon SNS** to alert the driver with passenger details and one-click Approve/Decline context.

### 4. Booking Decision & Ride Cancellation Flow
- **Approve / Reject (`PATCH /bookings/{bookingId}`)**: `manageBooking` verifies the caller is the ride's driver. Rejecting restores seats atomically in DynamoDB and notifies the passenger via SNS.
- **Cancel Ride (`POST /rides/{rideId}/cancel`)**: `cancelRide` marks the ride `CANCELLED`, updates all active bookings to `CANCELLED_BY_DRIVER`, and broadcasts an SNS cancellation alert to every affected passenger.
