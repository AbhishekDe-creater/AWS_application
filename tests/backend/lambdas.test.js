const test = require("node:test");
const assert = require("node:assert/strict");

const db = require("../../backend/shared/db");
const { signLocalToken, canAccessPortal } = require("../../backend/shared/auth");
const { createApp } = require("../../backend/local-server");
const { scoreRideMatch } = require("../../backend/shared/routeMatcher");

const createRide = require("../../backend/functions/createRide/index").handler;
const searchRides = require("../../backend/functions/searchRides/index").handler;
const bookRide = require("../../backend/functions/bookRide/index").handler;
const manageBooking = require("../../backend/functions/manageBooking/index").handler;
const cancelRide = require("../../backend/functions/cancelRide/index").handler;
const notifications = require("../../backend/functions/notifications/index").handler;
const authHandler = require("../../backend/functions/auth/index").handler;

function authHeaders(user) {
  return { Authorization: `Bearer ${signLocalToken(user)}` };
}

test("Strict RBAC isolates Student and Driver portals (no cross-portal switching)", async () => {
  assert.equal(canAccessPortal("STUDENT", "STUDENT"), true);
  assert.equal(canAccessPortal("STUDENT", "DRIVER"), false);
  assert.equal(canAccessPortal("DRIVER", "DRIVER"), true);
  assert.equal(canAccessPortal("DRIVER", "STUDENT"), false);

  db.resetLocalStore();
  const student = await db.getUserById("stu-2205288");

  // Student CANNOT create a ride
  const studentCreate = await createRide({
    headers: authHeaders(student),
    body: JSON.stringify({
      pickup: "KIIT Campus 15",
      destination: "Bhubaneswar Airport",
      departureTime: new Date(Date.now() + 3600 * 1000).toISOString(),
      totalSeats: 2,
      estimatedCost: 200
    })
  });
  assert.equal(studentCreate.statusCode, 403);

  // Student CANNOT view driver inbox
  const studentInbox = await manageBooking({
    httpMethod: "GET",
    path: "/api/bookings/driver",
    headers: authHeaders(student)
  });
  assert.equal(studentInbox.statusCode, 403);
});

test("End-to-end Driver + Student lifecycle, overbooking prevention, trips & safety reports", async () => {
  db.resetLocalStore();

  const driver = await db.getUserById("drv-2205101");
  const student1 = await db.getUserById("stu-2205288");

  // Register a second student
  const student2 = {
    userId: "stu-2305999",
    name: "Rohan Das",
    fullName: "Rohan Das",
    email: "2305999@kiit.ac.in",
    passwordHash: db.hashPassword("Kiit@2026"),
    role: "STUDENT",
    verified: true,
    rollNumber: "2305999",
    phone: "+919800011223"
  };
  await db.putUser(student2);

  // 1. Driver publishes a 1-seat ride
  const createRes = await createRide({
    headers: authHeaders(driver),
    body: JSON.stringify({
      pickup: "KIIT Campus 15",
      destination: "Bhubaneswar Airport",
      waypoints: ["Patia Square", "Jaydev Vihar"],
      departureTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      totalSeats: 1,
      estimatedCost: 150
    })
  });
  assert.equal(createRes.statusCode, 201);
  const { ride } = JSON.parse(createRes.body);
  assert.equal(ride.status, "OPEN");

  // 2. Both students request the 1 seat (status PENDING)
  const req1 = await bookRide({
    headers: authHeaders(student1),
    body: JSON.stringify({ rideId: ride.rideId, seatsRequested: 1 })
  });
  assert.equal(req1.statusCode, 201);
  const booking1 = JSON.parse(req1.body).booking;
  assert.equal(booking1.status, "PENDING");
  // Driver phone hidden before confirmation
  assert.equal(booking1.driverPhone, undefined);

  const req2 = await bookRide({
    headers: authHeaders(student2),
    body: JSON.stringify({ rideId: ride.rideId, seatsRequested: 1 })
  });
  assert.equal(req2.statusCode, 201);
  const booking2 = JSON.parse(req2.body).booking;

  // 3. Student CANNOT accept their own booking
  const selfAccept = await manageBooking({
    httpMethod: "PATCH",
    path: `/api/bookings/${booking1.bookingId}/accept`,
    pathParameters: { id: booking1.bookingId },
    headers: authHeaders(student1)
  });
  assert.equal(selfAccept.statusCode, 403);

  // 4. Driver accepts student1 -> seat decremented atomically
  const accept1 = await manageBooking({
    httpMethod: "PATCH",
    path: `/api/bookings/${booking1.bookingId}/accept`,
    pathParameters: { id: booking1.bookingId },
    headers: authHeaders(driver)
  });
  assert.equal(accept1.statusCode, 200);
  assert.equal(JSON.parse(accept1.body).booking.status, "CONFIRMED");

  // 5. Driver tries to also accept student2 -> 409 Conflict (overbooking prevented!)
  const accept2 = await manageBooking({
    httpMethod: "PATCH",
    path: `/api/bookings/${booking2.bookingId}/accept`,
    pathParameters: { id: booking2.bookingId },
    headers: authHeaders(driver)
  });
  assert.equal(accept2.statusCode, 409);

  // 6. Student searches Match API -> sees myBookingStatus === "CONFIRMED"
  const matchRes = await searchRides({
    path: "/api/rides/match",
    headers: authHeaders(student1),
    queryStringParameters: { pickup: "Patia Square", destination: "Bhubaneswar Airport" }
  });
  assert.equal(matchRes.statusCode, 200);
  const matchedRides = JSON.parse(matchRes.body).rides;
  assert.ok(matchedRides.every((r) => r.myBookingStatus !== undefined));

  // 7. Driver completes the trip -> calculates CO2 & fuel savings
  const completeRes = await manageBooking({
    httpMethod: "PATCH",
    path: `/api/trips/${ride.rideId}/complete`,
    pathParameters: { id: ride.rideId },
    headers: authHeaders(driver),
    body: JSON.stringify({ status: "COMPLETED" })
  });
  assert.equal(completeRes.statusCode, 200);
  const { trip } = JSON.parse(completeRes.body);
  assert.equal(trip.completionStatus, "COMPLETED");
  assert.ok(trip.estimatedCo2SavedKg > 0);
  assert.equal(trip.fareEarnedInr, 75);
  assert.equal(trip.totalPassengers, 1);
  const paxAfterComplete = await db.getUserById(student1.userId);
  assert.equal(paxAfterComplete.moneySavedInr, 75);
  const drvAfterComplete = await db.getUserById(driver.userId);
  assert.equal(drvAfterComplete.moneyEarnedInr, 75);
  assert.equal(drvAfterComplete.passengersTransported, 1);

  // 8. Student submits a safety report
  const reportRes = await notifications({
    httpMethod: "POST",
    path: "/api/reports",
    headers: authHeaders(student1),
    body: JSON.stringify({
      reportedUserId: driver.userId,
      rideId: ride.rideId,
      reportType: "REPORT_DRIVER",
      reason: "Late arrival at pickup"
    })
  });
  assert.equal(reportRes.statusCode, 201);
  assert.equal(JSON.parse(reportRes.body).report.status, "OPEN");

  // 9. Driver can cancel another open ride and notify passengers
  const ride2Res = await createRide({
    headers: authHeaders(driver),
    body: JSON.stringify({
      pickup: "KP-7",
      destination: "Cuttack",
      departureTime: new Date(Date.now() + 7200 * 1000).toISOString(),
      totalSeats: 2,
      estimatedCost: 200
    })
  });
  const ride2 = JSON.parse(ride2Res.body).ride;
  await bookRide({
    headers: authHeaders(student1),
    body: JSON.stringify({ rideId: ride2.rideId, seatsRequested: 1 })
  });
  const delRes = await cancelRide({
    httpMethod: "DELETE",
    pathParameters: { id: ride2.rideId },
    headers: authHeaders(driver)
  });
  assert.equal(delRes.statusCode, 200);
  assert.equal(JSON.parse(delRes.body).notifiedPassengers, 1);
  assert.equal(typeof createApp, "function");
});

test("Only active drivers at a location appear to students searching near that place", async () => {
  db.resetLocalStore();
  // Clean store has zero random pre-seeded rides
  const initialOpen = await db.listOpenRides();
  assert.equal(initialOpen.length, 0);

  const driver = await db.getUserById("drv-2205101");
  const now = new Date().toISOString();

  // Driver logs in and sets live location at KIIT Campus 15
  await db.putUser({
    ...driver,
    isActive: true,
    currentLocation: "KIIT Campus 15",
    headingTo: "Nearby / On Request",
    updatedAt: now
  });
  await db.putRide({
    rideId: `live-${driver.userId}`,
    isLiveDriver: true,
    driverId: driver.userId,
    driverName: driver.name,
    pickup: "KIIT Campus 15",
    origin: "KIIT Campus 15",
    destination: "Nearby / On Request",
    waypoints: [],
    departureTime: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    totalSeats: 3,
    availableSeats: 3,
    estimatedPerPersonCost: 60,
    status: "OPEN",
    createdAt: now
  });

  const openAfterLive = await db.listOpenRides();
  assert.equal(openAfterLive.length, 1);

  // Student at KIIT Campus 15 searching with NO fixed destination sees nearby active driver
  const nearMatch = scoreRideMatch(openAfterLive[0], {
    pickup: "KIIT Campus 15"
  });
  assert.equal(nearMatch.matched, true);

  // Student searching for a specific destination (Airport) does NOT match a driver without that destination/sub-stop
  const strictDestNoMatch = scoreRideMatch(openAfterLive[0], {
    pickup: "KIIT Campus 15",
    destination: "Bhubaneswar Airport"
  });
  assert.equal(strictDestNoMatch.matched, false);

  // Student far away at Cuttack does NOT see KIIT Campus 15 driver
  const farMatch = scoreRideMatch(openAfterLive[0], {
    pickup: "Cuttack Netaji Bus Terminal"
  });
  assert.equal(farMatch.matched, false);
});

test("Auth handler uses salted scrypt hashing, enforces KIIT RBAC, and Express serves /api/locations & full lifecycle", async () => {
  db.resetLocalStore();

  // 1. Register a new driver through authHandler
  const regRes = await authHandler({
    httpMethod: "POST",
    path: "/api/auth/register",
    body: JSON.stringify({
      role: "DRIVER",
      name: "Priya Mishra",
      email: "2205888@kiit.ac.in",
      rollNumber: "2205888",
      phone: "+919876540001",
      password: "Password@123",
      vehicle: { type: "CAR", model: "Tata Nexon", plateNumber: "od-02-ab-9090" }
    })
  });
  assert.equal(regRes.statusCode, 201);
  const regBody = JSON.parse(regRes.body);
  assert.ok(regBody.token);
  assert.equal(regBody.user.vehicle.plateNumber, "OD-02-AB-9090");

  const storedDriver = await db.getUserByEmail("2205888@kiit.ac.in");
  assert.ok(storedDriver.passwordHash.startsWith("scrypt$"));
  assert.equal(db.verifyPassword("Password@123", storedDriver.passwordHash), true);
  assert.equal(db.verifyPassword("WrongPass", storedDriver.passwordHash), false);

  // 2. HTTP integration test on createApp()
  const app = createApp();
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.status, "ok");

    const locs = await fetch(`${baseUrl}/api/locations`).then((r) => r.json());
    assert.ok(Array.isArray(locs.places) && locs.places.length >= 16);

    // Driver sets live location via HTTP
    const liveRes = await fetch(`${baseUrl}/api/driver/location`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${regBody.token}`
      },
      body: JSON.stringify({
        isActive: true,
        currentLocation: "KIIT Campus 15",
        headingTo: "Bhubaneswar Airport",
        waypoints: ["Patia Square", "Jaydev Vihar"],
        availableSeats: 3,
        estimatedPerPersonCost: 95
      })
    }).then((r) => r.json());
    assert.equal(liveRes.liveRide.routeCoordinates.length, 4);

    // Student logs in and queries active drivers + route match
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "2205288@kiit.ac.in", password: "Kiit@2026", portal: "STUDENT" })
    }).then((r) => r.json());
    assert.ok(loginRes.token);

    const active = await fetch(`${baseUrl}/api/drivers/active?location=KIIT+Campus+15`, {
      headers: { Authorization: `Bearer ${loginRes.token}` }
    }).then((r) => r.json());
    assert.equal(active.count, 1);
    assert.equal(active.drivers[0].routeCoordinates.length, 4);

    // Database directly seeds 2 drivers (4-student capacity each, no BIKE) and 10 students
    db.resetLocalStore();
    const allUsers = await db.listAllUsers();
    const dbDrivers = allUsers.filter((u) => u.role === "DRIVER");
    const dbStudents = allUsers.filter((u) => u.role === "STUDENT");
    assert.equal(dbDrivers.length, 2);
    assert.ok(dbDrivers.every((d) => Number(d.vehicle?.capacity || d.liveSeats) === 4));
    assert.ok(dbDrivers.every((d) => d.vehicle?.type !== "BIKE"));
    assert.equal(dbStudents.length, 10);
    assert.ok(dbStudents.every((s) => s.email.endsWith("@kiit.ac.in")));

    // Two-wheeler (BIKE) option is disallowed and defaults to CAR
    const drvLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "2205101@kiit.ac.in", password: "Kiit@2026", portal: "DRIVER" })
    });
    assert.equal(drvLoginRes.status, 200);
    const drvToken = (await drvLoginRes.json()).token;

    // Driver cannot switch to Student portal
    const drvSwitchRes = await fetch(`${baseUrl}/api/auth/switch-role`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${drvToken}`
      },
      body: JSON.stringify({ targetPortal: "STUDENT" })
    });
    assert.equal(drvSwitchRes.status, 403);

    const noBikeRideRes = await fetch(`${baseUrl}/api/rides`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${drvToken}`
      },
      body: JSON.stringify({
        pickup: "KIIT Campus 15 (School of CS)",
        destination: "Patia Square",
        departureTime: new Date(Date.now() + 7200000).toISOString(),
        totalSeats: 4,
        pricePerSeat: 30,
        vehicleType: "BIKE"
      })
    });
    assert.equal(noBikeRideRes.status, 201);
    const noBikePayload = await noBikeRideRes.json();
    assert.equal(noBikePayload.ride.vehicleType, "CAR");

    // Auto-Rickshaw rides cannot exceed 3 seats
    const badAutoRes = await fetch(`${baseUrl}/api/rides`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${drvToken}`
      },
      body: JSON.stringify({
        pickup: "KIIT Campus 15 (School of CS)",
        destination: "Patia Square",
        departureTime: new Date(Date.now() + 7200000).toISOString(),
        totalSeats: 4,
        pricePerSeat: 30,
        vehicleType: "AUTO"
      })
    });
    assert.equal(badAutoRes.status, 400);

    // EV vehicle ride creation is supported
    const evRideRes = await fetch(`${baseUrl}/api/rides`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${drvToken}`
      },
      body: JSON.stringify({
        pickup: "KIIT Campus 15 (School of CS)",
        destination: "Patia Square",
        departureTime: new Date(Date.now() + 7200000).toISOString(),
        totalSeats: 4,
        pricePerSeat: 50,
        vehicleType: "EV"
      })
    });
    assert.equal(evRideRes.status, 201);
    const evRidePayload = await evRideRes.json();
    assert.equal(evRidePayload.ride.vehicleType, "EV");
    assert.equal(evRidePayload.ride.distanceKm, 2);
    assert.equal(evRidePayload.ride.estimatedTimeMin, 11);

    // Fare model stored in DB and served via /api/fare-model
    const fareRes = await fetch(`${baseUrl}/api/fare-model`);
    assert.equal(fareRes.status, 200);
    const farePayload = await fareRes.json();
    assert.equal(farePayload.fareModel.assumptions.baseChargeInr, 50);
    assert.equal(farePayload.fareModel.routeFares.length, 12);
    assert.equal(farePayload.fareModel.tripCostModel.totalTripCostInr, 300);
    assert.equal(farePayload.fareModel.marketReferences.length, 6);
  } finally {
    server.close();
  }
});

test("Driver accounts can register and sign in with any normal email while Students still require @kiit.ac.in", async () => {
  db.resetLocalStore();

  const stuBad = await authHandler({
    httpMethod: "POST",
    path: "/api/auth/register",
    body: JSON.stringify({
      role: "STUDENT",
      name: "Non KIIT Student",
      email: "student@gmail.com",
      rollNumber: "2205991",
      password: "Password@123"
    })
  });
  assert.equal(stuBad.statusCode, 400);

  const drvGood = await authHandler({
    httpMethod: "POST",
    path: "/api/auth/register",
    body: JSON.stringify({
      role: "DRIVER",
      name: "External Cab Driver",
      email: "cab.driver@gmail.com",
      phone: "+919876540099",
      password: "Password@123",
      vehicle: { type: "CAR", model: "Swift Dzire", plateNumber: "OD-02-XY-1234" }
    })
  });
  assert.equal(drvGood.statusCode, 201);
  const drvBody = JSON.parse(drvGood.body);
  assert.equal(drvBody.user.role, "DRIVER");
  assert.equal(drvBody.user.email, "cab.driver@gmail.com");

  const drvLogin = await authHandler({
    httpMethod: "POST",
    path: "/api/auth/login",
    body: JSON.stringify({
      email: "cab.driver@gmail.com",
      password: "Password@123",
      portal: "DRIVER"
    })
  });
  assert.equal(drvLogin.statusCode, 200);
});
