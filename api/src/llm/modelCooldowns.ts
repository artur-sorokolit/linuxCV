const COOLDOWN_WITHOUT_RETRY_AFTER_MS = 60 * 1000;
export const MAX_COOLDOWN_MS = 60 * 60 * 1000;

const cooldownUntil = (retryAfterSeconds?: number): number =>
  Date.now() +
  Math.min(
    retryAfterSeconds ? retryAfterSeconds * 1000 : COOLDOWN_WITHOUT_RETRY_AFTER_MS,
    MAX_COOLDOWN_MS
  );

export class ModelCooldowns {
  private readonly cooldownUntilByModel = new Map<string, number>();
  private freeTierCooldownUntil = 0;

  isCoolingDown(modelId: string): boolean {
    const until = this.cooldownUntilByModel.get(modelId);
    if (until === undefined) {
      return false;
    }
    if (Date.now() >= until) {
      this.cooldownUntilByModel.delete(modelId);
      return false;
    }
    return true;
  }

  isFreeTierCoolingDown(): boolean {
    return Date.now() < this.freeTierCooldownUntil;
  }

  markRateLimited(modelId: string, retryAfterSeconds?: number): void {
    this.cooldownUntilByModel.set(modelId, cooldownUntil(retryAfterSeconds));
  }

  markFreeTierLimited(retryAfterSeconds?: number): void {
    this.freeTierCooldownUntil = cooldownUntil(retryAfterSeconds);
  }
}
