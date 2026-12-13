const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const authHandler = require("./functions/auth/index").handler;
const createRideHandler = require("./functions/createRide/index").handler;
const searchRidesHandler = require("./functions/searchRides/index").handler;
const bookRideHandler = require("./functions/bookRide/index").handler;
const manageBookingHandler = require("./functions/manageBooking/index").handler;
const cancelRideHandler = require("./functions/cancelRide/index").handler;
const notificationsHandler = require("./functions/notifications/index").handler;

function toLambdaEvent(req) {
  return {
    httpMethod: req.method,
    path: req.path,
    rawPath: req.path,
    headers: req.headers,
    queryStringParameters: req.query,
    pathParameters: req.params,
    body: req.body
  };
}

function sendLambdaResponse(res, lambdaRes) {
  if (lambdaRes.headers) {
    Object.entries(lambdaRes.headers).forEach(([k, v]) => res.setHeader(k, v));
  }
  const payload = typeof lambdaRes.body === "string" ? JSON.parse(lambdaRes.body) : lambdaRes.body;
  return res.status(lambdaRes.statusCode || 200).json(payload);
}

function createAuthRateLimiter() {
  const hits = new Map();
  const WINDOW_MS = 15 * 60 * 1000;
  const MAX_REQUESTS = 100;

  return (req, res, next) => {
    if (process.env.NODE_ENV === "test") return next();
    const key = req.ip || "local";
    const now = Date.now();
    const record = hits.get(key);
    if (!record || record.resetAt < now) {
      hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
      return next();
    }
    record.count += 1;
    if (record.count > MAX_REQUESTS) {
      return res.status(429).json({
        error: "Too many authentication requests. Please wait a few minutes and try again."
      });
    }
    return next();
  };
}

function createApp() {
  const app = express();
  const corsOrigin = process.env.CORS_ORIGIN || "*";

  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.use(
    cors({
      origin: corsOrigin === "*" ? true : corsOrigin.split(",").map((o) => o.trim()),
      credentials: false
    })
  );
  app.use(express.json({ limit: "1mb" }));

  const authRateLimiter = createAuthRateLimiter();

  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      service: "KIIT ShareRide API",
      mode: process.env.APP_MODE || "local",
      awsServices: ["Cognito", "API Gateway", "Lambda", "DynamoDB", "SES", "SNS", "S3", "EventBridge"]
    });
  });

  // ---------------- LOCATIONS & FARE MODEL ----------------
  app.get("/api/locations", async (req, res) => sendLambdaResponse(res, await searchRidesHandler(toLambdaEvent(req))));
  app.get("/api/fare-model", async (req, res) => sendLambdaResponse(res, await searchRidesHandler(toLambdaEvent(req))));

  // ---------------- AUTHENTICATION & PROFILES ----------------
  app.post("/api/auth/register", authRateLimiter, async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );
  app.post("/api/auth/verify-email", authRateLimiter, async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );
  app.post("/api/auth/login", authRateLimiter, async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );
  app.post("/api/auth/forgot-password", authRateLimiter, async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );
  app.post("/api/auth/reset-password", authRateLimiter, async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );
  app.post("/api/auth/switch-role", async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );
  app.post("/api/auth/logout", async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );

  // ---------------- LIVE DRIVER LOCATION & PRESENCE ----------------
  app.patch("/api/driver/location", async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );
  app.get("/api/drivers/active", async (req, res) =>
    sendLambdaResponse(res, await authHandler(toLambdaEvent(req)))
  );

  // ---------------- PROFILES ----------------
  app.get("/api/profile", async (req, res) => sendLambdaResponse(res, await authHandler(toLambdaEvent(req))));
  app.patch("/api/profile", async (req, res) => sendLambdaResponse(res, await authHandler(toLambdaEvent(req))));
  app.get("/api/users/me", async (req, res) => sendLambdaResponse(res, await authHandler(toLambdaEvent(req))));
  app.put("/api/users/me", async (req, res) => sendLambdaResponse(res, await authHandler(toLambdaEvent(req))));

  // ---------------- RIDES ----------------
  app.post("/api/rides", async (req, res) => sendLambdaResponse(res, await createRideHandler(toLambdaEvent(req))));
  app.get("/api/rides/match", async (req, res) => sendLambdaResponse(res, await searchRidesHandler(toLambdaEvent(req))));
  app.get("/api/rides/search", async (req, res) => sendLambdaResponse(res, await searchRidesHandler(toLambdaEvent(req))));
  app.get("/api/rides/mine", async (req, res) => sendLambdaResponse(res, await searchRidesHandler(toLambdaEvent(req))));
  app.get("/api/rides", async (req, res) => sendLambdaResponse(res, await searchRidesHandler(toLambdaEvent(req))));
  app.get("/api/rides/:id", async (req, res) => sendLambdaResponse(res, await searchRidesHandler(toLambdaEvent(req))));
  app.patch("/api/rides/:id", async (req, res) => sendLambdaResponse(res, await cancelRideHandler(toLambdaEvent(req))));
  app.delete("/api/rides/:id", async (req, res) => sendLambdaResponse(res, await cancelRideHandler(toLambdaEvent(req))));

  // ---------------- BOOKINGS ----------------
  app.post("/api/bookings", async (req, res) => sendLambdaResponse(res, await bookRideHandler(toLambdaEvent(req))));
  app.get("/api/bookings/my", async (req, res) => sendLambdaResponse(res, await manageBookingHandler(toLambdaEvent(req))));
  app.get("/api/bookings/driver", async (req, res) => sendLambdaResponse(res, await manageBookingHandler(toLambdaEvent(req))));
  app.patch("/api/bookings/:id/accept", async (req, res) => sendLambdaResponse(res, await manageBookingHandler(toLambdaEvent(req))));
  app.patch("/api/bookings/:id/reject", async (req, res) => sendLambdaResponse(res, await manageBookingHandler(toLambdaEvent(req))));
  app.patch("/api/bookings/:id/cancel", async (req, res) => sendLambdaResponse(res, await manageBookingHandler(toLambdaEvent(req))));

  // ---------------- TRIPS, REPORTS & NOTIFICATIONS ----------------
  app.get("/api/trips/my", async (req, res) => sendLambdaResponse(res, await manageBookingHandler(toLambdaEvent(req))));
  app.patch("/api/trips/:id/complete", async (req, res) => sendLambdaResponse(res, await manageBookingHandler(toLambdaEvent(req))));
  app.post("/api/reports", async (req, res) => sendLambdaResponse(res, await notificationsHandler(toLambdaEvent(req))));
  app.get("/api/reports/my", async (req, res) => sendLambdaResponse(res, await notificationsHandler(toLambdaEvent(req))));
  app.get("/api/notifications", async (req, res) => sendLambdaResponse(res, await notificationsHandler(toLambdaEvent(req))));
  app.patch("/api/notifications", async (req, res) => sendLambdaResponse(res, await notificationsHandler(toLambdaEvent(req))));

  // Unknown API route handler
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
  });

  // Production SPA static hosting from frontend/dist
  const distDir = path.resolve(__dirname, "..", "frontend", "dist");
  const indexHtml = path.join(distDir, "index.html");
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(distDir, { maxAge: "1d", index: false }));
    app.get("*", (req, res) => {
      res.sendFile(indexHtml);
    });
  }

  return app;
}

if (require.main === module) {
  const PORT = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`KIIT ShareRide API running at http://localhost:${PORT}/api`);
  });
}

module.exports = { createApp };
