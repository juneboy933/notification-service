import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["sms", "email", "push"],
      required: true,
      index: true,
    },

    recipient: {
      phoneNumber: {
        type: String,
        required: function () {
          return this.type === "sms";
        },
      },
      email: {
        type: String,
        required: function () {
          return this.type === "email";
        },
      },
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    },

    message: {
      body: {
        type: String,
        required: true,
        maxlength: 2000,
      },
    },

    provider: {
      name: {
        type: String,
        default: null,
      },
      messageId: {
        type: String,
        default: null,
        index: true,
      },
    },

    status: {
      type: String,
      enum: ["pending", "queued", "sending", "sent", "failed"],
      default: "pending",
      index: true,
    },

    attemptCount: {
      type: Number,
      default: 0,
    },

    maxAttempts: {
      type: Number,
      default: 3,
    },

    lastError: {
      code: {
        type: String,
        default: null,
      },
      message: {
        type: String,
        default: null,
      },
    },

    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    
    correlationId: {
      type: String,
      required: true,
      index: true,
    },  
  },
  { timestamps: true }
);

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;