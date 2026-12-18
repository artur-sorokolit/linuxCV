export interface RateWindow {
  bucket: string;
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimiter {
  allow(window: RateWindow): Promise<boolean>;
}
