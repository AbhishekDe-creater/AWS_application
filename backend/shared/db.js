const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { buildInitialFareModelRecords, findRouteFareEstimate } = require("./fareModel");

const TABLE_NAMES = {
  USERS: process.env.USERS_TABLE || "KIIT_ShareRide_Users",
  RIDES: process.env.RIDES_TABLE || "KIIT_ShareRide_Rides",
  BOOKINGS: process.env.BOOKINGS_TABLE || "KIIT_ShareRide_Bookings",
  REPORTS: process.env.REPORTS_TABLE || "KIIT_ShareRide_Reports",
  TRIPS: process.env.TRIPS_TABLE || "KIIT_ShareRide_Trips",
  NOTIFICATIONS: process.env.NOTIFICATIONS_TABLE || "KIIT_ShareRide_Notifications",
  FARE_MODEL: process.env.FARE_MODEL_TABLE || "KIIT_ShareRide_FareModel"
};

const LOCAL_DB_FILE = path.join(__dirname, "..", ".local-db.json");

function isAwsMode() {
  return (process.env.APP_MODE || "local").toLowerCase() === "aws";
}

function isTestMode() {
  return process.env.NODE_ENV === "test" || process.argv.some((a) => a.includes("test"));
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== "string") return false;
  if (storedHash.startsWith("scrypt$")) {
    const parts = storedHash.split("$");
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  // Legacy SHA-256 verification for pre-seeded local fixture records
  const legacyHex = crypto.createHash("sha256").update(`kiit-salt:${password}`).digest("hex");
  const legacyBuf = Buffer.from(legacyHex, "utf8");
  const storedBuf = Buffer.from(storedHash, "utf8");
  if (legacyBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(legacyBuf, storedBuf);
}

function buildInitialLocalState() {
  const users = new Map([
    [
      "stu-2205288",
      {
        userId: "stu-2205288",
        name: "Sneha Patnaik",
        fullName: "Sneha Patnaik",
        email: "2205288@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205288",
        department: "School of Electronics Engineering (ECE)",
        hostel: "QC-4",
        phone: "+919876501122",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 0,
        co2SavedKg: 0,
        moneySavedInr: 0,
        createdAt: "2026-08-15T10:30:00.000Z"
      }
    ],
    [
      "drv-2205101",
      {
        userId: "drv-2205101",
        name: "Aarav Mohanty",
        fullName: "Aarav Mohanty",
        email: "2205101@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "DRIVER",
        verified: true,
        isActive: false,
        currentLocation: "",
        headingTo: "",
        rollNumber: "2205101",
        department: "School of Computer Engineering (CSE)",
        hostel: "KP-7",
        phone: "+919876543210",
        vehicle: {
          type: "CAR",
          model: "Hyundai i20 (White)",
          plateNumber: "OD-02-BZ-4821",
          capacity: 4,
          verifiedVehicle: true
        },
        ridesOffered: 0,
        ridesTaken: 0,
        passengersTransported: 0,
        moneyEarnedInr: 0,
        co2SavedKg: 0,
        moneySavedInr: 0,
        createdAt: "2026-08-01T08:00:00.000Z"
      }
    ],
    [
      "drv-2305412",
      {
        userId: "drv-2305412",
        name: "Rohan Das",
        fullName: "Rohan Das",
        email: "2305412@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "DRIVER",
        verified: true,
        isActive: false,
        currentLocation: "",
        headingTo: "",
        rollNumber: "2305412",
        department: "School of Mechanical Engineering",
        hostel: "KP-12",
        phone: "+919861223344",
        vehicle: {
          type: "EV",
          model: "Tata Nexon EV (Green)",
          plateNumber: "OD-02-AB-7643",
          capacity: 4,
          verifiedVehicle: true
        },
        ridesOffered: 0,
        ridesTaken: 0,
        passengersTransported: 0,
        moneyEarnedInr: 0,
        co2SavedKg: 0,
        moneySavedInr: 0,
        createdAt: "2026-09-02T09:15:00.000Z"
      }
    ],
    [
      "stu-2205102",
      {
        userId: "stu-2205102",
        name: "Ananya Sen",
        fullName: "Ananya Sen",
        email: "2205102@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205102",
        department: "School of Computer Engineering (CSE)",
        hostel: "QC-2",
        phone: "+919861001102",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 2,
        co2SavedKg: 5.4,
        moneySavedInr: 260,
        createdAt: "2026-08-16T09:00:00.000Z"
      }
    ],
    [
      "stu-2205103",
      {
        userId: "stu-2205103",
        name: "Debashish Panda",
        fullName: "Debashish Panda",
        email: "2205103@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205103",
        department: "School of Electronics Engineering (ECE)",
        hostel: "KP-7",
        phone: "+919861001103",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 1,
        co2SavedKg: 3.1,
        moneySavedInr: 140,
        createdAt: "2026-08-17T09:00:00.000Z"
      }
    ],
    [
      "stu-2205104",
      {
        userId: "stu-2205104",
        name: "Ishita Roy",
        fullName: "Ishita Roy",
        email: "2205104@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205104",
        department: "School of Computer Engineering (CSE)",
        hostel: "QC-4",
        phone: "+919861001104",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 3,
        co2SavedKg: 8.6,
        moneySavedInr: 390,
        createdAt: "2026-08-18T09:00:00.000Z"
      }
    ],
    [
      "stu-2205105",
      {
        userId: "stu-2205105",
        name: "Karanveer Nayak",
        fullName: "Karanveer Nayak",
        email: "2205105@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205105",
        department: "School of Information Technology (IT)",
        hostel: "KP-12",
        phone: "+919861001105",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 2,
        co2SavedKg: 6.2,
        moneySavedInr: 280,
        createdAt: "2026-08-19T09:00:00.000Z"
      }
    ],
    [
      "stu-2205106",
      {
        userId: "stu-2205106",
        name: "Meera Tripathy",
        fullName: "Meera Tripathy",
        email: "2205106@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205106",
        department: "School of Biotechnology",
        hostel: "QC-1",
        phone: "+919861001106",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 1,
        co2SavedKg: 2.8,
        moneySavedInr: 120,
        createdAt: "2026-08-20T09:00:00.000Z"
      }
    ],
    [
      "stu-2205107",
      {
        userId: "stu-2205107",
        name: "Nikhil Sahoo",
        fullName: "Nikhil Sahoo",
        email: "2205107@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205107",
        department: "School of Electrical Engineering (EEE)",
        hostel: "KP-5",
        phone: "+919861001107",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 4,
        co2SavedKg: 11.4,
        moneySavedInr: 510,
        createdAt: "2026-08-21T09:00:00.000Z"
      }
    ],
    [
      "stu-2205108",
      {
        userId: "stu-2205108",
        name: "Pooja Swain",
        fullName: "Pooja Swain",
        email: "2205108@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205108",
        department: "School of Civil Engineering",
        hostel: "QC-3",
        phone: "+919861001108",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 2,
        co2SavedKg: 4.9,
        moneySavedInr: 220,
        createdAt: "2026-08-22T09:00:00.000Z"
      }
    ],
    [
      "stu-2205109",
      {
        userId: "stu-2205109",
        name: "Ritik Agarwal",
        fullName: "Ritik Agarwal",
        email: "2205109@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205109",
        department: "School of Mechanical Engineering",
        hostel: "KP-6",
        phone: "+919861001109",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 1,
        co2SavedKg: 3.4,
        moneySavedInr: 150,
        createdAt: "2026-08-23T09:00:00.000Z"
      }
    ],
    [
      "stu-2205110",
      {
        userId: "stu-2205110",
        name: "Shreya Rout",
        fullName: "Shreya Rout",
        email: "2205110@kiit.ac.in",
        passwordHash: hashPassword("Kiit@2026"),
        role: "STUDENT",
        verified: true,
        rollNumber: "2205110",
        department: "School of Computer Engineering (CSE)",
        hostel: "QC-4",
        phone: "+919861001110",
        vehicle: null,
        ridesOffered: 0,
        ridesTaken: 3,
        co2SavedKg: 7.8,
        moneySavedInr: 360,
        createdAt: "2026-08-24T09:00:00.000Z"
      }
    ]
  ]);

  return {
    users,
    rides: new Map(),
    bookings: new Map(),
    reports: new Map(),
    trips: new Map(),
    notifications: new Map(),
    pendingCodes: new Map(),
    fareModel: new Map(buildInitialFareModelRecords())
  };
}

function loadLocalStore() {
  if (!isTestMode() && fs.existsSync(LOCAL_DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, "utf8"));
      return {
        users: new Map(parsed.users || []),
        rides: new Map(parsed.rides || []),
        bookings: new Map(parsed.bookings || []),
        reports: new Map(parsed.reports || []),
        trips: new Map(parsed.trips || []),
        notifications: new Map(parsed.notifications || []),
        pendingCodes: new Map(parsed.pendingCodes || []),
        fareModel: new Map(
          Array.isArray(parsed.fareModel) && parsed.fareModel.length > 0
            ? parsed.fareModel
            : buildInitialFareModelRecords()
        )
      };
    } catch {
      // Fallback to fresh store if snapshot corrupted
    }
  }
  return buildInitialLocalState();
}

let localStore = loadLocalStore();

function persistLocalStore() {
  if (isAwsMode() || isTestMode()) return;
  try {
    const serialized = {
      users: Array.from(localStore.users.entries()),
      rides: Array.from(localStore.rides.entries()),
      bookings: Array.from(localStore.bookings.entries()),
      reports: Array.from(localStore.reports.entries()),
      trips: Array.from(localStore.trips.entries()),
      notifications: Array.from(localStore.notifications.entries()),
      pendingCodes: Array.from(localStore.pendingCodes.entries()),
      fareModel: Array.from((localStore.fareModel || new Map(buildInitialFareModelRecords())).entries())
    };
    fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(serialized, null, 2), "utf8");
  } catch {
    // Ignore write failure in read-only environments
  }
}

function resetLocalStore() {
  localStore = buildInitialLocalState();
}

let awsDocClient = null;
function getAwsDocClient() {
  if (!awsDocClient) {
    const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
    const { DynamoDBDocumentClient } = require("@aws-sdk/lib-dynamodb");
    const client = new DynamoDBClient({ region: process.env.AWS_REGION || "ap-south-1" });
    awsDocClient = DynamoDBDocumentClient.from(client, {
      marshallOptions: { removeUndefinedValues: true }
    });
  }
  return awsDocClient;
}

const db = {
  TABLES: TABLE_NAMES,
  hashPassword,
  verifyPassword,
  resetLocalStore,

  // ---------------- USERS ----------------
  async getUserById(userId) {
    if (isAwsMode()) {
      const { GetCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new GetCommand({ TableName: TABLE_NAMES.USERS, Key: { userId } })
      );
      return res.Item || null;
    }
    return localStore.users.get(userId) || null;
  },

  async getUserByEmail(email) {
    const normalized = String(email || "").trim().toLowerCase();
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new QueryCommand({
          TableName: TABLE_NAMES.USERS,
          IndexName: "EmailIndex",
          KeyConditionExpression: "email = :email",
          ExpressionAttributeValues: { ":email": normalized }
        })
      );
      return res.Items?.[0] || null;
    }
    for (const user of localStore.users.values()) {
      if (user.email.toLowerCase() === normalized) return user;
    }
    return null;
  },

  async putUser(user) {
    if (isAwsMode()) {
      const { PutCommand } = require("@aws-sdk/lib-dynamodb");
      await getAwsDocClient().send(new PutCommand({ TableName: TABLE_NAMES.USERS, Item: user }));
      return user;
    }
    localStore.users.set(user.userId, { ...user });
    persistLocalStore();
    return user;
  },

  async listActiveDrivers() {
    if (isAwsMode()) {
      const { ScanCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new ScanCommand({
          TableName: TABLE_NAMES.USERS,
          FilterExpression: "#role = :driver AND isActive = :true",
          ExpressionAttributeNames: { "#role": "role" },
          ExpressionAttributeValues: { ":driver": "DRIVER", ":true": true }
        })
      );
      return res.Items || [];
    }
    return Array.from(localStore.users.values()).filter(
      (u) => u.role === "DRIVER" && u.isActive === true && u.currentLocation
    );
  },

  async listAllUsers() {
    if (isAwsMode()) {
      const { ScanCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(new ScanCommand({ TableName: TABLE_NAMES.USERS }));
      return res.Items || [];
    }
    return Array.from(localStore.users.values());
  },

  setPendingCode(email, type, code) {
    localStore.pendingCodes.set(`${type}:${email.toLowerCase()}`, {
      code,
      expiresAt: Date.now() + 15 * 60 * 1000
    });
    persistLocalStore();
  },

  verifyPendingCode(email, type, code) {
    const key = `${type}:${email.toLowerCase()}`;
    const entry = localStore.pendingCodes.get(key);
    if (!entry) return false;
    if (entry.expiresAt < Date.now() || entry.code !== String(code).trim()) return false;
    localStore.pendingCodes.delete(key);
    persistLocalStore();
    return true;
  },

  // ---------------- RIDES ----------------
  async getRideById(rideId) {
    if (isAwsMode()) {
      const { GetCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new GetCommand({ TableName: TABLE_NAMES.RIDES, Key: { rideId } })
      );
      return res.Item || null;
    }
    return localStore.rides.get(rideId) || null;
  },

  async putRide(ride) {
    if (isAwsMode()) {
      const { PutCommand } = require("@aws-sdk/lib-dynamodb");
      await getAwsDocClient().send(new PutCommand({ TableName: TABLE_NAMES.RIDES, Item: ride }));
      return ride;
    }
    localStore.rides.set(ride.rideId, { ...ride });
    persistLocalStore();
    return ride;
  },

  async listOpenRides() {
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new QueryCommand({
          TableName: TABLE_NAMES.RIDES,
          IndexName: "StatusDepartureIndex",
          KeyConditionExpression: "#status = :open",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: { ":open": "OPEN" }
        })
      );
      return res.Items || [];
    }
    return Array.from(localStore.rides.values())
      .filter((r) => r.status === "OPEN")
      .sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
  },

  async listUpcomingRides() {
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const [openRes, fullRes] = await Promise.all([
        getAwsDocClient().send(
          new QueryCommand({
            TableName: TABLE_NAMES.RIDES,
            IndexName: "StatusDepartureIndex",
            KeyConditionExpression: "#status = :s",
            ExpressionAttributeNames: { "#status": "status" },
            ExpressionAttributeValues: { ":s": "OPEN" }
          })
        ),
        getAwsDocClient().send(
          new QueryCommand({
            TableName: TABLE_NAMES.RIDES,
            IndexName: "StatusDepartureIndex",
            KeyConditionExpression: "#status = :s",
            ExpressionAttributeNames: { "#status": "status" },
            ExpressionAttributeValues: { ":s": "FULL" }
          })
        )
      ]);
      return [...(openRes.Items || []), ...(fullRes.Items || [])];
    }
    return Array.from(localStore.rides.values()).filter(
      (r) => r.status === "OPEN" || r.status === "FULL"
    );
  },

  async listRidesByDriver(driverId) {
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new QueryCommand({
          TableName: TABLE_NAMES.RIDES,
          IndexName: "DriverIndex",
          KeyConditionExpression: "driverId = :driverId",
          ExpressionAttributeValues: { ":driverId": driverId }
        })
      );
      return res.Items || [];
    }
    return Array.from(localStore.rides.values())
      .filter((r) => r.driverId === driverId)
      .sort((a, b) => new Date(b.departureTime) - new Date(a.departureTime));
  },

  /**
   * Atomically checks & decrements availableSeats using DynamoDB ConditionExpression
   * when a driver ACCEPTS a booking request.
   */
  async reserveRideSeats(rideId, seats) {
    if (isAwsMode()) {
      const { UpdateCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new UpdateCommand({
          TableName: TABLE_NAMES.RIDES,
          Key: { rideId },
          UpdateExpression: "SET availableSeats = availableSeats - :seats, updatedAt = :now",
          ConditionExpression: "#status = :open AND availableSeats >= :seats",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: {
            ":seats": seats,
            ":open": "OPEN",
            ":now": new Date().toISOString()
          },
          ReturnValues: "ALL_NEW"
        })
      );
      const updated = res.Attributes;
      if (updated && updated.availableSeats === 0) {
        await getAwsDocClient().send(
          new UpdateCommand({
            TableName: TABLE_NAMES.RIDES,
            Key: { rideId },
            UpdateExpression: "SET #status = :full",
            ExpressionAttributeNames: { "#status": "status" },
            ExpressionAttributeValues: { ":full": "FULL" }
          })
        );
        updated.status = "FULL";
      }
      return updated;
    }

    const ride = localStore.rides.get(rideId);
    if (!ride || ride.status !== "OPEN" || ride.availableSeats < seats) {
      const err = new Error("Not enough seats available on this ride");
      err.name = "ConditionalCheckFailedException";
      throw err;
    }
    ride.availableSeats -= seats;
    if (ride.availableSeats === 0) {
      ride.status = "FULL";
    }
    ride.updatedAt = new Date().toISOString();
    localStore.rides.set(rideId, ride);
    persistLocalStore();
    return { ...ride };
  },

  async releaseRideSeats(rideId, seats) {
    if (isAwsMode()) {
      const { UpdateCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new UpdateCommand({
          TableName: TABLE_NAMES.RIDES,
          Key: { rideId },
          UpdateExpression: "SET availableSeats = availableSeats + :seats, updatedAt = :now",
          ConditionExpression: "#status <> :cancelled AND #status <> :completed",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: {
            ":seats": seats,
            ":cancelled": "CANCELLED",
            ":completed": "COMPLETED",
            ":now": new Date().toISOString()
          },
          ReturnValues: "ALL_NEW"
        })
      );
      const ride = res.Attributes;
      if (ride && ride.status === "FULL" && ride.availableSeats > 0) {
        await getAwsDocClient().send(
          new UpdateCommand({
            TableName: TABLE_NAMES.RIDES,
            Key: { rideId },
            UpdateExpression: "SET #status = :open",
            ExpressionAttributeNames: { "#status": "status" },
            ExpressionAttributeValues: { ":open": "OPEN" }
          })
        );
        ride.status = "OPEN";
      }
      return ride;
    }

    const ride = localStore.rides.get(rideId);
    if (!ride || ride.status === "CANCELLED" || ride.status === "COMPLETED") return ride || null;
    ride.availableSeats = Math.min(ride.totalSeats, ride.availableSeats + seats);
    if (ride.status === "FULL" && ride.availableSeats > 0) {
      ride.status = "OPEN";
    }
    ride.updatedAt = new Date().toISOString();
    localStore.rides.set(rideId, ride);
    persistLocalStore();
    return { ...ride };
  },

  async updateRideStatus(rideId, status) {
    if (isAwsMode()) {
      const { UpdateCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new UpdateCommand({
          TableName: TABLE_NAMES.RIDES,
          Key: { rideId },
          UpdateExpression: "SET #status = :status, updatedAt = :now",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: { ":status": status, ":now": new Date().toISOString() },
          ReturnValues: "ALL_NEW"
        })
      );
      return res.Attributes;
    }
    const ride = localStore.rides.get(rideId);
    if (!ride) return null;
    ride.status = status;
    ride.updatedAt = new Date().toISOString();
    localStore.rides.set(rideId, ride);
    persistLocalStore();
    return { ...ride };
  },

  // ---------------- BOOKINGS ----------------
  async getBookingById(bookingId) {
    if (isAwsMode()) {
      const { GetCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new GetCommand({ TableName: TABLE_NAMES.BOOKINGS, Key: { bookingId } })
      );
      return res.Item || null;
    }
    return localStore.bookings.get(bookingId) || null;
  },

  async putBooking(booking) {
    if (isAwsMode()) {
      const { PutCommand } = require("@aws-sdk/lib-dynamodb");
      await getAwsDocClient().send(new PutCommand({ TableName: TABLE_NAMES.BOOKINGS, Item: booking }));
      return booking;
    }
    localStore.bookings.set(booking.bookingId, { ...booking });
    persistLocalStore();
    return booking;
  },

  async listBookingsByRide(rideId) {
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new QueryCommand({
          TableName: TABLE_NAMES.BOOKINGS,
          IndexName: "RideBookingsIndex",
          KeyConditionExpression: "rideId = :rideId",
          ExpressionAttributeValues: { ":rideId": rideId }
        })
      );
      return res.Items || [];
    }
    return Array.from(localStore.bookings.values())
      .filter((b) => b.rideId === rideId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async listBookingsByPassenger(passengerId) {
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new QueryCommand({
          TableName: TABLE_NAMES.BOOKINGS,
          IndexName: "PassengerBookingsIndex",
          KeyConditionExpression: "passengerId = :passengerId",
          ExpressionAttributeValues: { ":passengerId": passengerId }
        })
      );
      return res.Items || [];
    }
    return Array.from(localStore.bookings.values())
      .filter((b) => b.passengerId === passengerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async listBookingsForDriver(driverId) {
    if (isAwsMode()) {
      const rides = await db.listRidesByDriver(driverId);
      const lists = await Promise.all(rides.map((r) => db.listBookingsByRide(r.rideId)));
      return lists.flat().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return Array.from(localStore.bookings.values())
      .filter((b) => b.driverId === driverId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async updateBookingStatus(bookingId, status) {
    if (isAwsMode()) {
      const { UpdateCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new UpdateCommand({
          TableName: TABLE_NAMES.BOOKINGS,
          Key: { bookingId },
          UpdateExpression: "SET #status = :status, updatedAt = :now",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: { ":status": status, ":now": new Date().toISOString() },
          ReturnValues: "ALL_NEW"
        })
      );
      return res.Attributes;
    }
    const booking = localStore.bookings.get(bookingId);
    if (!booking) return null;
    booking.status = status;
    booking.updatedAt = new Date().toISOString();
    localStore.bookings.set(bookingId, booking);
    persistLocalStore();
    return { ...booking };
  },

  // ---------------- TRIPS ----------------
  async getTripById(tripId) {
    if (isAwsMode()) {
      const { GetCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new GetCommand({ TableName: TABLE_NAMES.TRIPS, Key: { tripId } })
      );
      return res.Item || null;
    }
    return localStore.trips.get(tripId) || null;
  },

  async getTripByRideId(rideId) {
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new QueryCommand({
          TableName: TABLE_NAMES.TRIPS,
          IndexName: "RideTripIndex",
          KeyConditionExpression: "rideId = :rideId",
          ExpressionAttributeValues: { ":rideId": rideId }
        })
      );
      return res.Items?.[0] || null;
    }
    for (const trip of localStore.trips.values()) {
      if (trip.rideId === rideId) return trip;
    }
    return null;
  },

  async putTrip(trip) {
    if (isAwsMode()) {
      const { PutCommand } = require("@aws-sdk/lib-dynamodb");
      await getAwsDocClient().send(new PutCommand({ TableName: TABLE_NAMES.TRIPS, Item: trip }));
      return trip;
    }
    localStore.trips.set(trip.tripId, { ...trip });
    persistLocalStore();
    return trip;
  },

  async listTripsForUser(userId) {
    if (isAwsMode()) {
      const { ScanCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(new ScanCommand({ TableName: TABLE_NAMES.TRIPS }));
      return (res.Items || []).filter(
        (t) =>
          t.driverId === userId ||
          (Array.isArray(t.passengers) && t.passengers.some((p) => p.passengerId === userId))
      );
    }
    return Array.from(localStore.trips.values())
      .filter(
        (t) =>
          t.driverId === userId ||
          (Array.isArray(t.passengers) && t.passengers.some((p) => p.passengerId === userId))
      )
      .sort((a, b) => new Date(b.departureTime) - new Date(a.departureTime));
  },

  // ---------------- REPORTS ----------------
  async putReport(report) {
    if (isAwsMode()) {
      const { PutCommand } = require("@aws-sdk/lib-dynamodb");
      await getAwsDocClient().send(new PutCommand({ TableName: TABLE_NAMES.REPORTS, Item: report }));
      return report;
    }
    localStore.reports.set(report.reportId, { ...report });
    persistLocalStore();
    return report;
  },

  async listReportsByReporter(reporterId) {
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new QueryCommand({
          TableName: TABLE_NAMES.REPORTS,
          IndexName: "ReporterIndex",
          KeyConditionExpression: "reporterId = :reporterId",
          ExpressionAttributeValues: { ":reporterId": reporterId }
        })
      );
      return res.Items || [];
    }
    return Array.from(localStore.reports.values())
      .filter((r) => r.reporterId === reporterId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  // ---------------- NOTIFICATIONS ----------------
  async putNotification(notification) {
    if (isAwsMode()) {
      const { PutCommand } = require("@aws-sdk/lib-dynamodb");
      await getAwsDocClient().send(
        new PutCommand({ TableName: TABLE_NAMES.NOTIFICATIONS, Item: notification })
      );
      return notification;
    }
    const existing = localStore.notifications.get(notification.userId) || [];
    existing.unshift({ ...notification });
    localStore.notifications.set(notification.userId, existing);
    persistLocalStore();
    return notification;
  },

  async listNotificationsByUser(userId) {
    if (isAwsMode()) {
      const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(
        new QueryCommand({
          TableName: TABLE_NAMES.NOTIFICATIONS,
          KeyConditionExpression: "userId = :userId",
          ExpressionAttributeValues: { ":userId": userId },
          ScanIndexForward: false
        })
      );
      return res.Items || [];
    }
    return [...(localStore.notifications.get(userId) || [])];
  },

  async markNotificationsRead(userId, notificationId) {
    if (isAwsMode()) {
      const { UpdateCommand } = require("@aws-sdk/lib-dynamodb");
      const items = notificationId
        ? [{ userId, notificationId }]
        : (await db.listNotificationsByUser(userId)).filter((n) => !n.read);

      await Promise.all(
        items.map((item) =>
          getAwsDocClient().send(
            new UpdateCommand({
              TableName: TABLE_NAMES.NOTIFICATIONS,
              Key: { userId, notificationId: item.notificationId },
              UpdateExpression: "SET #read = :true",
              ExpressionAttributeNames: { "#read": "read" },
              ExpressionAttributeValues: { ":true": true }
            })
          )
        )
      );
      return true;
    }

    const items = localStore.notifications.get(userId) || [];
    for (const item of items) {
      if (!notificationId || item.notificationId === notificationId) {
        item.read = true;
      }
    }
    persistLocalStore();
    return true;
  },

  // ---------------- FARE MODEL & REFERENCE DATA ----------------
  async getFareModel() {
    if (isAwsMode()) {
      const { ScanCommand } = require("@aws-sdk/lib-dynamodb");
      const res = await getAwsDocClient().send(new ScanCommand({ TableName: TABLE_NAMES.FARE_MODEL }));
      const items = res.Items || [];
      if (items.length > 0) {
        const assumptions = items.find((i) => i.recordType === "ASSUMPTIONS") || null;
        const tripCostModel = items.find((i) => i.recordType === "TRIP_COST_MODEL") || null;
        const marketRefRow = items.find((i) => i.recordType === "MARKET_REFERENCES") || null;
        const routeFares = items.filter((i) => i.recordType === "ROUTE_FARE");
        return {
          assumptions,
          routeFares,
          tripCostModel,
          marketReferences: marketRefRow?.items || []
        };
      }
    }

    const entries = Array.from((localStore.fareModel || new Map(buildInitialFareModelRecords())).values());
    const assumptions = entries.find((i) => i.recordType === "ASSUMPTIONS") || null;
    const tripCostModel = entries.find((i) => i.recordType === "TRIP_COST_MODEL") || null;
    const marketRefRow = entries.find((i) => i.recordType === "MARKET_REFERENCES") || null;
    const routeFares = entries.filter((i) => i.recordType === "ROUTE_FARE");
    return {
      assumptions,
      routeFares,
      tripCostModel,
      marketReferences: marketRefRow?.items || []
    };
  },

  async listRouteFares() {
    const model = await db.getFareModel();
    return model.routeFares || [];
  },

  async getRouteFareEstimate(destination) {
    const routeFares = await db.listRouteFares();
    return findRouteFareEstimate(destination, routeFares);
  },

  async putFareModelRecord(record) {
    if (isAwsMode()) {
      const { PutCommand } = require("@aws-sdk/lib-dynamodb");
      await getAwsDocClient().send(new PutCommand({ TableName: TABLE_NAMES.FARE_MODEL, Item: record }));
      return record;
    }
    if (!localStore.fareModel) {
      localStore.fareModel = new Map(buildInitialFareModelRecords());
    }
    localStore.fareModel.set(record.recordKey || record.recordType, { ...record });
    persistLocalStore();
    return record;
  }
};

module.exports = db;
