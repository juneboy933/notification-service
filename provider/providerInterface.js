export class ProviderInterface {
  async send(notification) {
    throw new Error("send() method must be implemented by the provider");
  }
}