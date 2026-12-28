/** The request itself cannot be turned into a transaction. The message says what to change. */
export class IntentParamsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IntentParamsError";
  }
}

export function required<T>(value: T | null | undefined | "", message: string): T {
  if (value === undefined || value === null || value === "") throw new IntentParamsError(message);
  return value as T;
}
