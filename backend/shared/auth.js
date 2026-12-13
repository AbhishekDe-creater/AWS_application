const crypto = require("crypto");

const TOKEN_SECRET = process.env.LOCAL_JWT_SECRET || "kiit-shareride-local-dev-secret";
const ALLOWED_DOMAIN = (process.env.ALLOWED_EMAIL_DOMAIN || "kiit.ac.in").toLowerCase();
const VALID_ROLES = new Set(["STUDENT", "DRIVER"]);

function isValidKiitEmail(email) {
  if (!email || typeof email !== "string") return false;
  const normalized = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) && normalized.endsWith(`@${ALLOWED_DOMAIN}`);
}

function normalizeRole(role) {
  const upper = String(role || "STUDENT").trim().toUpperCase();
  return VALID_ROLES.has(upper) ? upper : "STUDENT";
}

/**
 * Asymmetric RBAC check:
 * - STUDENT can ONLY access STUDENT features (cannot switch to or access DRIVER).
 * - DRIVER (with verified profile) can access DRIVER features AND switch to STUDENT view.
 */
function canAccessPortal(userRole, targetPortal) {
  const role = normalizeRole(userRole);
  const portal = normalizeRole(targetPortal);
  if (portal === "DRIVER") {
    return role === "DRIVER";
  }
  return role === "STUDENT" || role === "DRIVER";
}

function base64UrlEncode(obj) {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}

function signLocalToken(user, activePortal = null) {
  const role = normalizeRole(user.role);
  const portal = activePortal && canAccessPortal(role, activePortal) ? normalizeRole(activePortal) : role;
  const header = base64UrlEncode({ alg: "HS256", typ: "JWT" });
  const payload = base64UrlEncode({
    sub: user.userId,
    email: user.email,
    name: user.name || user.fullName,
    role,
    activePortal: portal,
    verified: Boolean(user.verified),
    rollNumber: user.rollNumber || "",
    phone_number: user.phone || "",
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600
  });
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${sig}`;
}

function verifyLocalToken(token) {
  const parts = (token || "").split(".");
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(`${header}.${payload}`).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function getAuthUser(event) {
  const claims = event?.requestContext?.authorizer?.claims;
  if (claims?.sub) {
    const role = normalizeRole(claims["custom:role"] || claims.role || "STUDENT");
    return {
      userId: claims.sub,
      email: claims.email,
      name: claims.name || claims.email,
      role,
      activePortal: role,
      verified: claims.email_verified !== "false",
      rollNumber: claims["custom:rollNumber"] || claims.rollNumber || "",
      phone: claims.phone_number || ""
    };
  }

  const headers = event?.headers || {};
  const authHeader = headers.Authorization || headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const decoded = verifyLocalToken(token);
    if (decoded?.sub) {
      const role = normalizeRole(decoded.role || "STUDENT");
      return {
        userId: decoded.sub,
        email: decoded.email,
        name: decoded.name || decoded.email,
        role,
        activePortal: normalizeRole(decoded.activePortal || role),
        verified: Boolean(decoded.verified),
        rollNumber: decoded.rollNumber || "",
        phone: decoded.phone_number || ""
      };
    }
  }

  return null;
}

module.exports = {
  ALLOWED_DOMAIN,
  VALID_ROLES,
  isValidKiitEmail,
  normalizeRole,
  canAccessPortal,
  signLocalToken,
  verifyLocalToken,
  getAuthUser
};
