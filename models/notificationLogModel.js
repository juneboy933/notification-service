import mongoose from "mongoose";

const notificationLogSchema = new mongoose.Schema(
  {
    notificationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Notification",
      required: true,
      index: true,
    },

    attemptNumber: {
      type: Number,
      required: true,
    },

    provider: {
      name: {
        type: String,
        required: true,
      },
      requestId: {
        type: String,
        default: null,
        index: true,
      },
      responseCode: {
        type: String,
        default: null,
      },
      responseMessage: {
        type: String,
        default: null,
      },
    },

    status: {
      type: String,
      enum: ["SUCCESS", "FAILED"],
      required: true,
      index: true,
    },

    error: {
      code: {
        type: String,
        default: null,
      },
      message: {
        type: String,
        default: null,
      },
    },

    latencyMs: {
      type: Number,
      default: null,
    },

    occurredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    versionKey: false,
  }
);

notificationLogSchema.index(
  { notificationId: 1, attemptNumber: 1 },
  { unique: true }
);

const NotificationLog = mongoose.model(
  "NotificationLog",
  notificationLogSchema
);

export default NotificationLog;
