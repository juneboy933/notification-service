import africastalking from "africastalking";

export class AfricasTalkingProvider {
  constructor() {
    this.client = africastalking({
      apiKey: process.env.AT_API_KEY,
      username: process.env.AT_USERNAME, // DO NOT hardcode
    });

    this.sms = this.client.SMS;
  }

  async send(notification) {
    return Promise.race([
      this._send(notification),
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("AFRICASTALKING_TIMEOUT")),
          15000
        )
      ),
    ]);
  }

  async _send(notification) {
    const response = await this.sms.send({
      to: notification.recipient.phoneNumber,
      message: notification.message.body,
    });

    console.log("[AT] Sending SMS to:", notification.recipient.phoneNumber);

    return {
      success: true,
      messageId:
        response.SMSMessageData?.Recipients?.[0]?.messageId ??
        null,
      responseCode: "200",
      responseMessage: "Message accepted",
    };
  }
}