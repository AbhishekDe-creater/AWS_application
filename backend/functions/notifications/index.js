const crypto = require("crypto");
const db = require("../../shared/db");
const { getAuthUser } = require("../../shared/auth");
const { sendNotification } = require("../../shared/notifier");
const { ok, created, badRequest, unauthorized, serverError, parseBody } = require("../../shared/response");

exports.handler = async (event) => {
  try {
    // EventBridge Scheduler reminder trigger
    if (event?.source === "aws.events" || event?.action === "SEND_REMINDERS") {
      const upcomingPool = await db.listUpcomingRides();
      const now = Date.now();
      const upcoming = upcomingPool.filter((ride) => {
        const diffMs = new Date(ride.departureTime).getTime() - now;
        return diffMs > 0 && diffMs <= 45 * 60 * 1000;
      });

      let remindersSent = 0;
      for (const ride of upcoming) {
        const bookings = await db.listBookingsByRide(ride.rideId);
        const confirmed = bookings.filter((b) => b.status === "CONFIRMED");
        for (const booking of confirmed) {
          await sendNotification({
            userId: booking.passengerId,
            type: "TRIP_REMINDER",
            title: "Upcoming Trip Reminder",
            message: `Reminder: Your KIIT ShareRide from ${ride.pickup || ride.origin} to ${ride.destination} departs soon!`,
            rideId: ride.rideId,
            bookingId: booking.bookingId
          });
          remindersSent += 1;
        }
      }

      return ok({ message: "Departure reminder sweep complete", remindersSent });
    }

    const authUser = getAuthUser(event);
    if (!authUser) {
      return unauthorized("Authentication required.");
    }

    const method = (event?.httpMethod || event?.requestContext?.http?.method || "GET").toUpperCase();
    const path = event?.path || event?.rawPath || "";

    // Safety & Reporting: POST /api/reports & GET /api/reports/my
    if (path.includes("/reports")) {
      if (method === "POST") {
        const body = parseBody(event);
        const reason = (body.reason || "").trim();
        const reportType = ["REPORT_DRIVER", "REPORT_PASSENGER", "UNSAFE_TRIP"].includes(body.reportType)
          ? body.reportType
          : "UNSAFE_TRIP";

        if (!reason) {
          return badRequest("Please provide a reason for the safety report.");
        }

        const report = {
          reportId: `rep-${crypto.randomUUID().slice(0, 8)}`,
          reporterId: authUser.userId,
          reporterName: authUser.name,
          reportedUserId: (body.reportedUserId || "").trim(),
          rideId: (body.rideId || "").trim(),
          reportType,
          reason,
          details: (body.details || "").trim(),
          status: "OPEN",
          createdAt: new Date().toISOString()
        };

        await db.putReport(report);
        return created({
          message: "Safety report submitted for campus moderation review.",
          report
        });
      }

      const reports = await db.listReportsByReporter(authUser.userId);
      return ok({ reports });
    }

    // Notifications: GET /api/notifications & PATCH /api/notifications
    if (method === "GET") {
      const notifications = await db.listNotificationsByUser(authUser.userId);
      const unreadCount = notifications.filter((n) => !n.read).length;
      return ok({ notifications, unreadCount });
    }

    if (method === "PATCH") {
      const body = parseBody(event);
      await db.markNotificationsRead(authUser.userId, body.notificationId || null);
      const notifications = await db.listNotificationsByUser(authUser.userId);
      const unreadCount = notifications.filter((n) => !n.read).length;
      return ok({ message: "Notifications updated.", notifications, unreadCount });
    }

    return badRequest(`Unsupported method ${method}`);
  } catch (err) {
    if (err.message === "Invalid JSON request body") {
      return badRequest(err.message);
    }
    return serverError(err.message);
  }
};
