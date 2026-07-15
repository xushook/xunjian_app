/** 任务数据 Storage 键名 */
export const STORAGE_KEY = "xunjian_tasks";

/** 存储体积告警阈值（约 800KB，微信本地存储上限 10MB） */
export const STORAGE_SIZE_WARN_BYTES = 800 * 1024;

/** 照片路径总数告警阈值（仅存路径，通常不会超限） */
export const MAX_PHOTO_PATHS_WARN = 80;

/** 导出数据包版本 */
export const STORAGE_EXPORT_VERSION = 1;

export interface StoragePersistResult {
  ok: boolean;
  message?: string;
  sizeBytes?: number;
}

let lastErrorToastAt = 0;
const ERROR_TOAST_INTERVAL_MS = 3000;

/** 估算 JSON 序列化后的字节大小 */
export function estimateJsonSize(data: unknown): number {
  try {
    const json = JSON.stringify(data);
    // UTF-8 估算：ASCII 为主的路径字符串，length 接近字节数
    return json.length;
  } catch {
    return 0;
  }
}

/** Storage 写入失败等异常提示（防抖，避免连续弹窗） */
export function showStorageToast(message: string): void {
  const now = Date.now();
  if (now - lastErrorToastAt < ERROR_TOAST_INTERVAL_MS) {
    return;
  }
  lastErrorToastAt = now;
  uni.showToast({
    title: message,
    icon: "none",
    duration: 3000,
  });
}

/** 写入 uni.storage，失败时返回错误信息 */
export function writeStorageSync(
  key: string,
  data: unknown,
): StoragePersistResult {
  try {
    uni.setStorageSync(key, data);
    return { ok: true, sizeBytes: estimateJsonSize(data) };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const isQuota =
      errMsg.includes("quota") ||
      errMsg.includes("exceed") ||
      errMsg.includes("limit") ||
      errMsg.includes("存储");

    return {
      ok: false,
      message: isQuota
        ? "本地存储空间不足，请导出备份后清理照片"
        : "数据保存失败，请稍后重试",
    };
  }
}

/** 读取 uni.storage */
export function readStorageSync<T>(key: string): T | null {
  try {
    const value = uni.getStorageSync(key) as T;
    if (value === undefined || value === null || value === "") {
      return null;
    }
    return value;
  } catch (error) {
    console.warn(`[storage] 读取 ${key} 失败`, error);
    return null;
  }
}

/** 检查存储体积并在超阈值时提醒 */
export function checkStorageSizeWarning(
  data: unknown,
  photoPathCount: number,
): string | null {
  const sizeBytes = estimateJsonSize(data);

  if (sizeBytes >= STORAGE_SIZE_WARN_BYTES) {
    return `本地数据较大（${Math.round(sizeBytes / 1024)}KB），建议导出备份并清理`;
  }

  if (photoPathCount >= MAX_PHOTO_PATHS_WARN) {
    return `照片路径较多（${photoPathCount} 条），请注意存储空间`;
  }

  return null;
}
