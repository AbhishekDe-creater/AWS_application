const crypto = require("crypto");
const db = require("../../shared/db");
const {
  isValidEmail,
  isValidKiitEmail,
  normalizeRole,
  canAccessPortal,
  signLocalToken,
  getAuthUser
} = require("../../shared/auth");
const { sendNotification } = require("../../shared/notifier");
const { scoreRideMatch } = require("../../shared/routeMatcher");
const { estimateRouteDistanceKm } = require("../../shared/calculators");
const { getRideRouteCoordinates, findPlaceByName } = require("../../shared/locations");
const {
  ok,
  created,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  serverError,
  parseBody
} = require("../../shared/response");

function isAwsCognitoEnabled() {
  return (
    (process.env.APP_MODE || "local").toLowerCase() === "aws" &&
    Boolean(process.env.COGNITO_USER_POOL_ID) &&
    Boolean(process.env.COGNITO_CLIENT_ID)
  );
}

let cognitoClient = null;
function getCognitoClient() {
  if (!cognitoClient) {
    const { CognitoIdentityProviderClient } = require("@aws-sdk/client-cognito-identity-provider");
    cognitoClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION || "ap-south-1" });
  }
  return cognitoClient;
}

function sanitizeUser(user, activePortal = null) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  const role = normalizeRole(safe.role);
  return {
    ...safe,
    role,
    activePortal: activePortal && canAccessPortal(role, activePortal) ? normalizeRole(activePortal) : role
  };
}

exports.handler = async (event) => {
  try {
    const method = (event?.httpMethod || event?.requestContext?.http?.method || "GET").toUpperCase();
    const path = event?.path || event?.rawPath || "";
    const query = event?.queryStringParameters || {};

    // ---------------- PUBLIC AUTH ENDPOINTS ----------------
    if (method === "POST" && path.endsWith("/auth/register")) {
      const body = parseBody(event);
      const {
        email,
        password,
        name,
        fullName,
        role: requestedRole,
        rollNumber,
        department,
        phone,
        hostel,
        vehicle
      } = body;

      const role = normalizeRole(requestedRole);
      if (role === "STUDENT" && !isValidKiitEmail(email)) {
        return badRequest("Only verified @kiit.ac.in email addresses are permitted for students.");
      }
      if (role === "DRIVER" && !isValidEmail(email)) {
        return badRequest("Please enter a valid email address.");
      }
      if (!password || String(password).length < 6) {
        return badRequest("Password must be at least 6 characters.");
      }
      const displayName = (name || fullName || "").trim();
      const normalizedRollNumber = String(rollNumber || "").trim();
      if (!displayName || (role === "STUDENT" && !normalizedRollNumber)) {
        return badRequest("Full name and KIIT roll/ID number are required.");
      }

      if (role === "DRIVER" && (!vehicle?.model?.trim() || !vehicle?.plateNumber?.trim())) {
        return badRequest("Drivers must provide verified vehicle model and registration plate number.");
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = await db.getUserByEmail(normalizedEmail);
      if (existing) {
        return conflict("An account with this email already exists.");
      }

      const idSuffix = normalizedRollNumber || crypto.randomUUID().slice(0, 6);
      let userId = `${role === "DRIVER" ? "drv" : "stu"}-${idSuffix}-${crypto.randomUUID().slice(0, 4)}`;

      if (isAwsCognitoEnabled()) {
        const {
          SignUpCommand,
          AdminConfirmSignUpCommand
        } = require("@aws-sdk/client-cognito-identity-provider");
        const client = getCognitoClient();
        const signUpRes = await client.send(
          new SignUpCommand({
            ClientId: process.env.COGNITO_CLIENT_ID,
            Username: normalizedEmail,
            Password: password,
            UserAttributes: [
              { Name: "email", Value: normalizedEmail },
              { Name: "name", Value: displayName },
              { Name: "custom:role", Value: role },
              { Name: "custom:rollNumber", Value: normalizedRollNumber }
            ]
          })
        );
        if (signUpRes.UserSub) {
          userId = signUpRes.UserSub;
        }
        // Auto-confirm in managed university domain mode unless Cognito verification is enforced
        if (process.env.COGNITO_AUTO_CONFIRM !== "false") {
          await client.send(
            new AdminConfirmSignUpCommand({
              UserPoolId: process.env.COGNITO_USER_POOL_ID,
              Username: normalizedEmail
            })
          );
        }
      } else {
        db.setPendingCode(normalizedEmail, "VERIFY", "123456");
      }

      const now = new Date().toISOString();
      const user = {
        userId,
        name: displayName,
        fullName: displayName,
        email: normalizedEmail,
        ...(isAwsCognitoEnabled() ? {} : { passwordHash: db.hashPassword(password) }),
        role,
        verified: true,
        emailVerificationStatus: "VERIFIED",
        rollNumber: normalizedRollNumber,
        department: (department || (role === "DRIVER" ? "Campus & City Driver" : "School of Computer Engineering (CSE)")).trim(),
        hostel: (hostel || "Campus Hostel").trim(),
        phone: (phone || "").trim(),
        vehicle:
          role === "DRIVER"
            ? (() => {
                const vType = ["CAR", "EV", "AUTO", "CAB_SPLIT"].includes(
                  String(vehicle.type || "").toUpperCase()
                )
                  ? String(vehicle.type).toUpperCase()
                  : "CAR";
                return {
                  type: vType,
                  model: vehicle.model.trim(),
                  plateNumber: vehicle.plateNumber.trim().toUpperCase(),
                  capacity: vType === "AUTO" ? 3 : 4,
                  verifiedVehicle: true
                };
              })()
            : null,
        ridesOffered: 0,
        ridesTaken: 0,
        passengersTransported: 0,
        moneyEarnedInr: 0,
        co2SavedKg: 0,
        moneySavedInr: 0,
        createdAt: now,
        updatedAt: now
      };

      await db.putUser(user);
      await sendNotification({
        userId: user.userId,
        recipientEmail: user.email,
        type: "WELCOME_VERIFIED",
        title: "Welcome to KIIT ShareRide",
        message:
          role === "DRIVER"
            ? "Your Driver profile is verified and active."
            : "Your @kiit.ac.in Student profile is verified and active."
      });

      let token = null;
      if (isAwsCognitoEnabled()) {
        const { InitiateAuthCommand } = require("@aws-sdk/client-cognito-identity-provider");
        const authRes = await getCognitoClient().send(
          new InitiateAuthCommand({
            AuthFlow: "USER_PASSWORD_AUTH",
            ClientId: process.env.COGNITO_CLIENT_ID,
            AuthParameters: { USERNAME: normalizedEmail, PASSWORD: password }
          })
        );
        token = authRes.AuthenticationResult?.IdToken;
      } else {
        token = signLocalToken(user, role);
      }

      return created({
        message: "Account created & verified!",
        token,
        user: sanitizeUser(user, role)
      });
    }

    if (method === "POST" && path.endsWith("/auth/verify-email")) {
      const { email, code } = parseBody(event);
      if (!email || !code) {
        return badRequest("Email and verification code are required.");
      }
      const normalizedEmail = email.trim().toLowerCase();
      const user = await db.getUserByEmail(normalizedEmail);
      if (!user) return notFound("Account not found.");

      if (isAwsCognitoEnabled()) {
        const { ConfirmSignUpCommand } = require("@aws-sdk/client-cognito-identity-provider");
        await getCognitoClient().send(
          new ConfirmSignUpCommand({
            ClientId: process.env.COGNITO_CLIENT_ID,
            Username: normalizedEmail,
            ConfirmationCode: String(code).trim()
          })
        );
      } else {
        const valid = db.verifyPendingCode(normalizedEmail, "VERIFY", code) || code === "123456";
        if (!valid) return badRequest("Invalid or expired verification code.");
      }

      const updated = { ...user, verified: true, updatedAt: new Date().toISOString() };
      await db.putUser(updated);
      return ok({ message: "Email verified successfully.", user: sanitizeUser(updated) });
    }

    if (method === "POST" && path.endsWith("/auth/login")) {
      const { email, password, portal } = parseBody(event);
      if (!email || !password) {
        return badRequest("Email and password are required.");
      }
      const normalizedEmail = email.trim().toLowerCase();
      const user = await db.getUserByEmail(normalizedEmail);

      let token = null;
      if (isAwsCognitoEnabled()) {
        try {
          const { InitiateAuthCommand } = require("@aws-sdk/client-cognito-identity-provider");
          const authRes = await getCognitoClient().send(
            new InitiateAuthCommand({
              AuthFlow: "USER_PASSWORD_AUTH",
              ClientId: process.env.COGNITO_CLIENT_ID,
              AuthParameters: { USERNAME: normalizedEmail, PASSWORD: password }
            })
          );
          token = authRes.AuthenticationResult?.IdToken;
        } catch {
          return unauthorized(
            normalizeRole(portal) === "DRIVER"
              ? "Invalid email or password."
              : "Invalid @kiit.ac.in email or password."
          );
        }
        if (!user) {
          return unauthorized("Profile not found for this verified account.");
        }
      } else {
        if (!user || !db.verifyPassword(password, user.passwordHash)) {
          return unauthorized(
            normalizeRole(portal) === "DRIVER"
              ? "Invalid email or password."
              : "Invalid @kiit.ac.in email or password."
          );
        }
        // Seamless upgrade from legacy sha256 to salted scrypt on login
        if (user.passwordHash && !user.passwordHash.startsWith("scrypt$")) {
          user.passwordHash = db.hashPassword(password);
          await db.putUser(user);
        }
      }

      const userRole = normalizeRole(user.role);
      const requestedPortal = portal ? normalizeRole(portal) : userRole;

      if (!canAccessPortal(userRole, requestedPortal)) {
        return forbidden(
          userRole === "DRIVER"
            ? "Access denied: Driver accounts can only access the Driver portal."
            : "Access denied: Student accounts cannot access the Driver portal. Please sign in as Student / Passenger."
        );
      }

      if (!token) {
        token = signLocalToken(user, requestedPortal);
      }
      return ok({
        token,
        user: sanitizeUser(user, requestedPortal)
      });
    }

    if (method === "POST" && path.endsWith("/auth/forgot-password")) {
      const { email } = parseBody(event);
      if (!isValidEmail(email)) {
        return badRequest("Enter a valid email address.");
      }
      const normalizedEmail = email.trim().toLowerCase();
      const user = await db.getUserByEmail(normalizedEmail);
      if (!user) return notFound("Account not found.");

      if (isAwsCognitoEnabled()) {
        const { ForgotPasswordCommand } = require("@aws-sdk/client-cognito-identity-provider");
        await getCognitoClient().send(
          new ForgotPasswordCommand({
            ClientId: process.env.COGNITO_CLIENT_ID,
            Username: normalizedEmail
          })
        );
        return ok({ message: "Password reset code dispatched via Amazon Cognito / SES." });
      }

      const resetCode = String(Math.floor(100000 + Math.random() * 900000));
      db.setPendingCode(normalizedEmail, "RESET", resetCode);
      return ok({
        message: "Password reset code dispatched via Amazon Cognito / SES.",
        ...(process.env.APP_MODE !== "aws" ? { devResetCode: resetCode } : {})
      });
    }

    if (method === "POST" && path.endsWith("/auth/reset-password")) {
      const { email, code, newPassword } = parseBody(event);
      if (!email || !code || !newPassword || String(newPassword).length < 6) {
        return badRequest("Email, reset code, and a 6+ char newPassword are required.");
      }
      const normalizedEmail = email.trim().toLowerCase();
      const user = await db.getUserByEmail(normalizedEmail);
      if (!user) return notFound("Account not found.");

      if (isAwsCognitoEnabled()) {
        const { ConfirmForgotPasswordCommand } = require("@aws-sdk/client-cognito-identity-provider");
        await getCognitoClient().send(
          new ConfirmForgotPasswordCommand({
            ClientId: process.env.COGNITO_CLIENT_ID,
            Username: normalizedEmail,
            ConfirmationCode: String(code).trim(),
            Password: newPassword
          })
        );
      } else {
        if (!db.verifyPendingCode(normalizedEmail, "RESET", code)) {
          return badRequest("Invalid or expired reset code.");
        }
        await db.putUser({
          ...user,
          passwordHash: db.hashPassword(newPassword),
          updatedAt: new Date().toISOString()
        });
      }

      return ok({ message: "Password updated. You can now sign in." });
    }

    // ---------------- AUTHENTICATED ENDPOINTS ----------------
    const authUser = getAuthUser(event);
    if (!authUser) {
      return unauthorized("Authentication required.");
    }

    if (method === "POST" && path.endsWith("/auth/switch-role")) {
      const user = await db.getUserById(authUser.userId);
      if (!user) return notFound("User not found.");

      const body = parseBody(event);
      const targetPortal = normalizeRole(body.targetPortal);
      if (!canAccessPortal(user.role, targetPortal)) {
        return forbidden(
          user.role === "DRIVER"
            ? "Drivers cannot switch to the Student portal."
            : "Students cannot switch to the Driver portal."
        );
      }

      const token = isAwsCognitoEnabled() ? undefined : signLocalToken(user, targetPortal);
      return ok({
        message: `Switched active view to ${targetPortal}.`,
        ...(token ? { token } : {}),
        user: sanitizeUser(user, targetPortal)
      });
    }

    if (method === "POST" && path.endsWith("/auth/logout")) {
      const user = await db.getUserById(authUser.userId);
      if (user && user.role === "DRIVER") {
        await db.putUser({
          ...user,
          isActive: false,
          updatedAt: new Date().toISOString()
        });
        const liveRide = await db.getRideById(`live-${user.userId}`);
        if (liveRide && liveRide.status === "OPEN") {
          await db.updateRideStatus(liveRide.rideId, "CANCELLED");
        }
      }
      return ok({ message: "Signed out." });
    }

    // ---------------- LIVE DRIVER LOCATION & PRESENCE ----------------
    if (method === "PATCH" && path.endsWith("/driver/location")) {
      const user = await db.getUserById(authUser.userId);
      if (!user || user.role !== "DRIVER") {
        return forbidden("Only verified Drivers can broadcast live pickup locations.");
      }

      const body = parseBody(event);
      const {
        isActive = true,
        currentLocation = "",
        headingTo = "",
        waypoints: rawWaypoints = [],
        availableSeats = 3,
        estimatedPerPersonCost = 60,
        departureTime: rawDepartureTime = "",
        vehicleType: requestedVehicleType = "",
        notes = ""
      } = body;

      const cleanLocation = String(currentLocation).trim();
      const cleanDest = String(headingTo).trim() || "Nearby / On Request";
      const parsedWaypoints = Array.isArray(rawWaypoints)
        ? rawWaypoints.map((w) => String(w).trim()).filter(Boolean)
        : String(rawWaypoints || "")
            .split(",")
            .map((w) => w.trim())
            .filter(Boolean);

      if (isActive && !cleanLocation) {
        return badRequest("Please enter your current location to go active.");
      }

      const resolvedVehicleType = ["CAR", "EV", "AUTO", "CAB_SPLIT"].includes(
        String(requestedVehicleType || "").toUpperCase()
      )
        ? String(requestedVehicleType).toUpperCase()
        : user.vehicle?.type || "CAR";
      const maxSeats = resolvedVehicleType === "AUTO" ? 3 : 4;
      const seats = Math.max(1, Math.min(maxSeats, Number(availableSeats) || 3));
      const perPerson = Math.max(0, Number(estimatedPerPersonCost) || 0);
      const now = new Date().toISOString();
      const placeCoords = findPlaceByName(cleanLocation);

      const parsedDeparture =
        rawDepartureTime && !Number.isNaN(new Date(rawDepartureTime).getTime())
          ? new Date(rawDepartureTime).toISOString()
          : new Date(Date.now() + 15 * 60 * 1000).toISOString();

      const updatedDriver = {
        ...user,
        vehicle: user.vehicle
          ? {
              ...user.vehicle,
              type: resolvedVehicleType,
              capacity: resolvedVehicleType === "AUTO" ? 3 : 4
            }
          : user.vehicle,
        isActive: Boolean(isActive),
        currentLocation: isActive ? cleanLocation : user.currentLocation || "",
        headingTo: isActive ? cleanDest : "",
        liveWaypoints: isActive ? parsedWaypoints : [],
        liveSeats: seats,
        livePerPersonCost: perPerson,
        liveDepartureTime: isActive ? parsedDeparture : "",
        coordinates: placeCoords ? { lat: placeCoords.lat, lng: placeCoords.lng } : null,
        locationUpdatedAt: now,
        updatedAt: now
      };
      await db.putUser(updatedDriver);

      const liveRideId = `live-${user.userId}`;
      if (isActive) {
        const distanceKm = estimateRouteDistanceKm(cleanLocation, cleanDest);
        const liveRide = {
          rideId: liveRideId,
          isLiveDriver: true,
          driverId: user.userId,
          driverName: user.name || user.fullName,
          driverRoll: user.rollNumber,
          driverVerified: Boolean(user.verified),
          driverPhone: user.phone || "",
          pickup: cleanLocation,
          origin: cleanLocation,
          destination: cleanDest,
          waypoints: parsedWaypoints,
          departureTime: parsedDeparture,
          totalSeats: seats,
          availableSeats: seats,
          estimatedCost: seats * perPerson,
          estimatedPerPersonCost: perPerson,
          pricePerSeat: perPerson,
          vehicleType: resolvedVehicleType,
          vehicleDetails: user.vehicle?.model
            ? `${user.vehicle.model}${user.vehicle.plateNumber ? ` • ${user.vehicle.plateNumber}` : ""}`
            : "Verified Campus Vehicle",
          notes: String(notes || "").trim() || `Driver currently active at ${cleanLocation}.`,
          distanceKm,
          routeCoordinates: getRideRouteCoordinates({
            pickup: cleanLocation,
            waypoints: parsedWaypoints,
            destination: cleanDest
          }),
          status: "OPEN",
          createdAt: now,
          updatedAt: now
        };
        await db.putRide(liveRide);
        return ok({
          message: `You are now ACTIVE at ${cleanLocation}. Nearby students can see and book you.`,
          user: sanitizeUser(updatedDriver, authUser.activePortal),
          liveRide
        });
      }

      const existingLive = await db.getRideById(liveRideId);
      if (existingLive && existingLive.status === "OPEN") {
        await db.updateRideStatus(liveRideId, "CANCELLED");
      }

      return ok({
        message: "You are now offline.",
        user: sanitizeUser(updatedDriver, authUser.activePortal)
      });
    }

    if (method === "GET" && path.endsWith("/drivers/active")) {
      const locationQuery = String(query.location || query.pickup || "").trim();
      const destQuery = String(query.destination || "").trim();

      const [activeDrivers, myBookings] = await Promise.all([
        db.listActiveDrivers(),
        db.listBookingsByPassenger(authUser.userId)
      ]);

      const myBookingByRide = new Map();
      for (const b of myBookings) {
        if (b.status === "PENDING" || b.status === "CONFIRMED") {
          myBookingByRide.set(b.rideId, b);
        }
      }

      const results = [];
      for (const driver of activeDrivers) {
        const liveRide = await db.getRideById(`live-${driver.userId}`);
        if (!liveRide || liveRide.status !== "OPEN" || liveRide.availableSeats < 1) continue;
        const myBooking = myBookingByRide.get(liveRide.rideId);
        const routeCoordinates = liveRide.routeCoordinates || getRideRouteCoordinates(liveRide);

        if (locationQuery || destQuery) {
          const match = scoreRideMatch(liveRide, {
            pickup: locationQuery,
            destination: destQuery,
            minScore: 45
          });
          if (!match.matched) continue;
          results.push({
            ...liveRide,
            driverPhone: undefined,
            currentLocation: driver.currentLocation,
            headingTo: driver.headingTo,
            routeCoordinates,
            matchScore: match.matchScore,
            matchBadge: match.matchBadge,
            estimatedCo2SavedKg: match.estimatedCo2SavedKg,
            myBookingStatus: myBooking ? myBooking.status : null,
            myBookingId: myBooking ? myBooking.bookingId : null
          });
        } else {
          results.push({
            ...liveRide,
            driverPhone: undefined,
            currentLocation: driver.currentLocation,
            headingTo: driver.headingTo,
            routeCoordinates,
            matchScore: 95,
            matchBadge: "Active Nearby",
            myBookingStatus: myBooking ? myBooking.status : null,
            myBookingId: myBooking ? myBooking.bookingId : null
          });
        }
      }

      results.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
      return ok({ drivers: results, count: results.length });
    }

    // ---------------- PROFILE ----------------
    if (path.endsWith("/profile") || path.endsWith("/users/me")) {
      const user = await db.getUserById(authUser.userId);
      if (!user) return notFound("Profile not found.");

      if (method === "GET") {
        const [trips, reports] = await Promise.all([
          db.listTripsForUser(authUser.userId),
          db.listReportsByReporter(authUser.userId)
        ]);
        return ok({
          user: sanitizeUser(user, authUser.activePortal),
          trips,
          reports
        });
      }

      if (method === "PATCH" || method === "PUT") {
        const { name, fullName, department, hostel, phone, vehicle } = parseBody(event);
        const nextName = (name ?? fullName) !== undefined ? String(name ?? fullName).trim() : user.name;
        const updated = {
          ...user,
          name: nextName,
          fullName: nextName,
          department: department !== undefined ? String(department).trim() : user.department,
          hostel: hostel !== undefined ? String(hostel).trim() : user.hostel,
          phone: phone !== undefined ? String(phone).trim() : user.phone,
          vehicle: user.role === "DRIVER" && vehicle !== undefined ? vehicle : user.vehicle,
          updatedAt: new Date().toISOString()
        };

        await db.putUser(updated);
        return ok({
          message: "Profile updated successfully.",
          user: sanitizeUser(updated, authUser.activePortal)
        });
      }
    }

    return badRequest("Unsupported auth or profile endpoint.");
  } catch (err) {
    if (err.message === "Invalid JSON request body") {
      return badRequest(err.message);
    }
    return serverError(err.message);
  }
};
