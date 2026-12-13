# KIIT ShareRide API Routes

Base URL:
- **Local**: `http://localhost:4000/api`
- **AWS API Gateway**: `https://<api-id>.execute-api.ap-south-1.amazonaws.com/prod/api`

All protected endpoints require `Authorization: Bearer <Cognito-JWT>` and enforce backend RBAC:
- `STUDENT` users can access Student/Passenger endpoints only (blocked `403` from all Driver endpoints and cannot escalate to `DRIVER`).
- `DRIVER` users with a verified profile can access Driver endpoints AND switch into Student/Passenger portal endpoints.

---

## Authentication & Profiles
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register verified `@kiit.ac.in` user as `STUDENT` or `DRIVER` |
| `POST` | `/api/auth/verify-email` | Public | Verify email confirmation code |
| `POST` | `/api/auth/login` | Public | Login with portal selection (`STUDENT` or `DRIVER`) + RBAC check |
| `POST` | `/api/auth/forgot-password` | Public | Request password reset code |
| `POST` | `/api/auth/reset-password` | Public | Confirm password reset |
| `POST` | `/api/auth/switch-role` | Authenticated | Allows `DRIVER` to switch active portal (`DRIVER` <-> `STUDENT`); blocks `STUDENT` -> `DRIVER` (`403`) |
| `GET` | `/api/profile` | Authenticated | Fetch profile, verification status, travel history, savings & CO2 estimates |
| `PATCH` | `/api/profile` | Authenticated | Update profile or vehicle info (role elevation blocked) |

## Rides
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/rides` | `DRIVER` only | Create & publish a ride (`OPEN`) |
| `GET` | `/api/rides` | Authenticated | List open rides (Term Break Board grouping/filters) or driver's own rides (`?mine=true`) |
| `GET` | `/api/rides/match` | Authenticated | Smart Ride Matching (40% destination + 30% pickup + 30% departure time) |
| `GET` | `/api/rides/:id` | Authenticated | Get ride details & role-scoped passenger details |
| `PATCH` | `/api/rides/:id` | `DRIVER` owner | Edit ride or update status (`OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) |
| `DELETE` | `/api/rides/:id` | `DRIVER` owner | Cancel ride & notify booked passengers via SES/SNS |

## Bookings
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/bookings` | Authenticated | Request seats (`PENDING`) & notify driver via SES/SNS |
| `GET` | `/api/bookings/my` | Authenticated | List passenger's own bookings (contact hidden until `CONFIRMED`) |
| `GET` | `/api/bookings/driver` | `DRIVER` only | List incoming requests & confirmed passengers for driver's rides |
| `PATCH` | `/api/bookings/:id/accept` | `DRIVER` owner | Atomic seat check + decrement + confirm + SES notification |
| `PATCH` | `/api/bookings/:id/reject` | `DRIVER` owner | Reject request + SES notification |
| `PATCH` | `/api/bookings/:id/cancel` | Passenger owner | Cancel request/booking & restore seat if already `CONFIRMED` |

## Trips, Safety Reports & Notifications
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/trips/my` | Authenticated | Trip history & estimated CO2 / fuel / cost sharing stats |
| `PATCH` | `/api/trips/:id/complete` | `DRIVER` owner | Mark trip `STARTED` or `COMPLETED` and record impact estimates |
| `POST` | `/api/reports` | Authenticated | Report Driver, Report Passenger, or Report Unsafe Trip |
| `GET` | `/api/reports/my` | Authenticated | View submitted safety reports and statuses |
| `GET` | `/api/notifications` | Authenticated | View notification feed & unread count |
| `PATCH` | `/api/notifications` | Authenticated | Mark notifications as read |
