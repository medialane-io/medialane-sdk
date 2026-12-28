/** The request itself cannot be turned into a transaction. The message says what to change. */
export class IntentParamsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IntentParamsError";
  }
}
