/**
 * Amazon Cognito Pre-SignUp Lambda Trigger
 * Enforces that only verified @kiit.ac.in student emails can register.
 */
exports.handler = async (event) => {
  const allowedDomain = (process.env.ALLOWED_EMAIL_DOMAIN || "kiit.ac.in").toLowerCase();
  const email = (event.request?.userAttributes?.email || "").trim().toLowerCase();

  if (!email || !email.endsWith(`@${allowedDomain}`)) {
    throw new Error(`Registration is restricted to verified @${allowedDomain} student email addresses.`);
  }

  return event;
};
