const crypto = require("crypto");
const db = require("./db");

function isAwsMode() {
  return (process.env.APP_MODE || "local").toLowerCase() === "aws";
}

let sesClient = null;
function getSesClient() {
  if (!sesClient) {
    const { SESClient } = require("@aws-sdk/client-ses");
    sesClient = new SESClient({ region: process.env.AWS_REGION || "ap-south-1" });
  }
  return sesClient;
}

let snsClient = null;
function getSnsClient() {
  if (!snsClient) {
    const { SNSClient } = require("@aws-sdk/client-sns");
    snsClient = new SNSClient({ region: process.env.AWS_REGION || "ap-south-1" });
  }
  return snsClient;
}

/**
 * Dispatches notifications via Amazon SES (email) + Amazon SNS (if configured)
 * when APP_MODE=aws, and persists every alert in DynamoDB Notifications table.
 */
async function sendNotification({
  userId,
  recipientEmail = "",
  type,
  title,
  message,
  rideId = "",
  bookingId = ""
}) {
  let deliveryChannel = "IN_APP_LOCAL";
  let externalMessageId = `local-ses-${crypto.randomUUID().slice(0, 8)}`;

  if (isAwsMode()) {
    // 1. Amazon SES Email Notification (non-fatal if SES sandbox email is unverified)
    const targetEmail = recipientEmail || (await db.getUserById(userId))?.email;
    const senderEmail = process.env.SES_SENDER_EMAIL;
    if (targetEmail && senderEmail) {
      try {
        const { SendEmailCommand } = require("@aws-sdk/client-ses");
        const sesRes = await getSesClient().send(
          new SendEmailCommand({
            Source: senderEmail,
            Destination: { ToAddresses: [targetEmail] },
            Message: {
              Subject: { Data: title, Charset: "UTF-8" },
              Body: {
                Text: { Data: `${message}\n\n— KIIT ShareRide`, Charset: "UTF-8" }
              }
            }
          })
        );
        externalMessageId = sesRes.MessageId || externalMessageId;
        deliveryChannel = "AMAZON_SES";
      } catch (sesErr) {
        console.warn("SES notification skipped:", sesErr.message);
      }
    }

    // 2. Optional Amazon SNS fan-out topic
    if (process.env.SNS_RIDE_ALERTS_TOPIC_ARN) {
      try {
        const { PublishCommand } = require("@aws-sdk/client-sns");
        await getSnsClient().send(
          new PublishCommand({
            TopicArn: process.env.SNS_RIDE_ALERTS_TOPIC_ARN,
            Subject: title.slice(0, 99),
            Message: JSON.stringify({ userId, type, title, message, rideId, bookingId })
          })
        );
      } catch (snsErr) {
        console.warn("SNS publish skipped:", snsErr.message);
      }
    }
  }

  const now = Date.now();
  const notification = {
    userId,
    notificationId: `${now}-${crypto.randomUUID().slice(0, 6)}`,
    type,
    title,
    message,
    rideId,
    bookingId,
    read: false,
    deliveryChannel,
    externalMessageId,
    createdAt: new Date(now).toISOString()
  };

  await db.putNotification(notification);
  return notification;
}

module.exports = { sendNotification };
