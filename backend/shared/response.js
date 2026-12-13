const DEFAULT_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": process.env.CORS_ORIGIN || "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
};

function json(statusCode, payload) {
  return {
    statusCode,
    headers: DEFAULT_HEADERS,
    body: JSON.stringify(payload)
  };
}

function parseBody(event) {
  if (!event || !event.body) return {};
  if (typeof event.body === "object") return event.body;
  try {
    return JSON.parse(event.body);
  } catch {
    throw new Error("Invalid JSON request body");
  }
}

module.exports = {
  ok: (data) => json(200, data),
  created: (data) => json(201, data),
  badRequest: (message, details) => json(400, { error: message, ...(details ? { details } : {}) }),
  unauthorized: (message = "Authentication required") => json(401, { error: message }),
  forbidden: (message = "You are not authorized to perform this action") => json(403, { error: message }),
  notFound: (message = "Resource not found") => json(404, { error: message }),
  conflict: (message) => json(409, { error: message }),
  serverError: (message = "Internal server error") => json(500, { error: message }),
  parseBody
};
