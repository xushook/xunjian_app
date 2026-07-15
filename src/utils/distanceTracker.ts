/** 接近农户阈值（米） */
export const NEAR_THRESHOLD_METERS = 50;

/** 两次定位间允许的最大跳变（米），超出视为异常点丢弃 */
export const MAX_DISTANCE_JUMP_METERS = 800;

/** 精度过低时不触发自动签到（米） */
export const MAX_ACCURACY_METERS = 150;

/** 连续接近次数（每次轮询 5s，2 次 ≈ 10s 稳定接近） */
export const CONSECUTIVE_NEAR_REQUIRED = 2;

export interface DistanceEvaluateResult {
  accepted: boolean;
  displayMeters: number | null;
  shouldAutoCheckIn: boolean;
  lowAccuracy: boolean;
  jumpRejected: boolean;
}

/** 距离读数防抖与合理性判断，降低 GPS 跳变导致误签到 */
export class DistanceTracker {
  private lastAccepted: number | null = null;
  private consecutiveNear = 0;

  reset(): void {
    this.lastAccepted = null;
    this.consecutiveNear = 0;
  }

  evaluate(rawMeters: number, accuracy?: number): DistanceEvaluateResult {
    const lowAccuracy =
      accuracy !== undefined &&
      accuracy > 0 &&
      accuracy > MAX_ACCURACY_METERS;

    if (
      this.lastAccepted !== null &&
      Math.abs(rawMeters - this.lastAccepted) > MAX_DISTANCE_JUMP_METERS
    ) {
      return {
        accepted: false,
        displayMeters: this.lastAccepted,
        shouldAutoCheckIn: false,
        lowAccuracy,
        jumpRejected: true,
      };
    }

    this.lastAccepted = rawMeters;

    if (lowAccuracy) {
      this.consecutiveNear = 0;
      return {
        accepted: true,
        displayMeters: rawMeters,
        shouldAutoCheckIn: false,
        lowAccuracy: true,
        jumpRejected: false,
      };
    }

    if (rawMeters <= NEAR_THRESHOLD_METERS) {
      this.consecutiveNear += 1;
    } else {
      this.consecutiveNear = 0;
    }

    return {
      accepted: true,
      displayMeters: rawMeters,
      shouldAutoCheckIn: this.consecutiveNear >= CONSECUTIVE_NEAR_REQUIRED,
      lowAccuracy: false,
      jumpRejected: false,
    };
  }
}
