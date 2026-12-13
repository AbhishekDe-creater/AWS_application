/**
 * Amazon Cognito Pre-SignUp Lambda Trigger
 * Enforces that Student accounts use verified @kiit.ac.in emails,
 * while Driver accounts can register with any valid email address.
 */
exports.handler = async (event) => {
  const allowedDomain = (process.env.ALLOWED_EMAIL_DOMAIN || "kiit.ac.in").toLowerCase();
  const email = (event.request?.userAttributes?.email || "").trim().toLowerCase();
  const role = (event.request?.userAttributes?.["custom:role"] || "STUDENT").trim().toUpperCase();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Please provide a valid email address.");
  }

  if (role !== "DRIVER" && !email.endsWith(`@${allowedDomain}`)) {
    throw new Error(`Student registration is restricted to verified @${allowedDomain} email addresses.`);
  }

  return event;
};
