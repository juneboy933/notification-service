import { Worker } from "bullmq";
import redisConnection from "../config/redis.js";
import Notification from "../models/notificationModel.js";
import NotificationLog from "../models/notificationLogModel.js";
import { AfricasTalkingProvider } from "../provider/africastalkingProvider.js";
import connectDB from "../config/database.js";

const QUEUE_NAME = "notifications";
const DEFAULT_MAX_ATTEMPTS = 3;

// Immediately connect to MongoDB before starting the worker
(async () => {
  try {
    await connectDB();
    console.log("MongoDB connected. Starting notification worker...");

    const notificationWorker = new Worker(
      QUEUE_NAME,
      async (job) => {
        const { notificationId } = job.data;

        if (!notificationId) {
          throw new Error("Notification ID missing in the job payload");
        }

        const notification = await Notification.findOneAndUpdate(
          {
            _id: notificationId,
            status: { $in: ["pending", "queued"] },
          },
          {
            $set: { status: "sending" },
            $inc: { attemptCount: 1 },
          },
          { new: true }
        );

        if (!notification) return;

        const attemptNumber = notification.attemptCount;
        const maxAttempts = notification.maxAttempts || DEFAULT_MAX_ATTEMPTS;

        try {
          const startTime = Date.now();
          const provider = new AfricasTalkingProvider();
          const response = await provider.send(notification);

          await new Promise((resolve) => setTimeout(resolve, 1000));

          if (!response.success) {
            throw new Error(response.responseMessage);
          }

          const latencyMs = Date.now() - startTime;

          await Notification.findByIdAndUpdate(notificationId, {
            status: "sent",
            provider: {
              name: "AfricasTalking",
              messageId: response.messageId,
            },
            lastError: null,
          });

          await NotificationLog.create({
            notificationId,
            attemptNumber,
            provider: {
              name: "AfricasTalking",
              requestId: response.messageId,
              responseCode: response.responseCode,
              responseMessage: response.responseMessage,
            },
            status: "SUCCESS",
            latencyMs,
          });
        } catch (error) {
          await NotificationLog.create({
            notificationId,
            attemptNumber,
            provider: { name: "AfricasTalking" },
            status: "FAILED",
            error: { code: "DELIVERY_ERROR", message: error.message },
          });

          if (attemptNumber >= maxAttempts) {
            await Notification.findByIdAndUpdate(notificationId, {
              status: "failed",
              lastError: { code: "DELIVERY_ERROR", message: error.message },
            });
            return;
          }

          throw error;
        }
      },
      {
        connection: redisConnection,
        concurrency: 5,
        removeOnComplete: true,
        removeOnFail: false,
      }
    );

    console.log("Notification worker is running...");
  } catch (err) {
    console.error("Failed to start worker:", err);
    process.exit(1);
  }
})();