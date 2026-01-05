import crypto from "crypto";
import Notification from "../models/notificationModel.js";
import { notificationQueue } from "../queue/notificationQueue.js";

export const receiveNotification = async (req, res) => {
  const { type, recipient, message } = req.body;

  const idempotencyKey = req.headers["idempotency-key"];
  const correlationId = req.headers["x-correlation-id"] || crypto.randomUUID();

  // Header validation
  if (!idempotencyKey) {
    return res.status(400).json({
      success: false,
      error: {
        code: "MISSING_IDEMPOTENCY_KEY",
        message: "Idempotency-Key header is required",
      },
    });
  }

  // Base payload validation
  if (!type || !recipient || !message?.body) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid notification payload",
      },
    });
  }

  // Type-specific validation
  if (type === "sms" && !recipient.phoneNumber) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "phoneNumber is required for sms notifications",
      },
    });
  }

  if (type === "email" && !recipient.email) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "email is required for email notifications",
      },
    });
  }

  try {
    // Idempotent lookup
    const existing = await Notification.findOne({ idempotencyKey });

    if (existing) {
      return res.status(202).json({
        success: true,
        data: {
          notificationId: existing._id,
          status: existing.status,
        },
        meta: {
          idempotent: true,
          correlationId,
        },
      });
    }

    // Persist notification intent
    const notification = await Notification.create({
      type,
      recipient,
      message,
      idempotencyKey,
      correlationId,
    });

    // Enqueue job
    await notificationQueue.add('send-notification', 
        {
            notificationId: notification._id.toString(),
        },
        {
            jobId: notification._id.toString()
        }
    )

    return res.status(202).json({
      success: true,
      data: {
        notificationId: notification._id,
        status: notification.status,
      },
      meta: {
        correlationId,
      },
    });
  } catch (error) {
    console.error("Error receiving notification:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to process notification",
      },
    });
  }
};