export type ProviderErrorCode =
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "UNAVAILABLE"
  | "BAD_RESPONSE";

export class ProviderError extends Error {
  constructor(public code: ProviderErrorCode, message: string) {
    super(message);
    this.name = "ProviderError";
  }
}

export const HTTP_STATUS: Record<ProviderErrorCode, number> = {
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  TIMEOUT: 504,
  UNAVAILABLE: 502,
  BAD_RESPONSE: 502,
};
