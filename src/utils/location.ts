import { ensurePermission } from "@/utils/permission";

/** 国内地图统一使用 GCJ-02 坐标系 */
export const MAP_COORD_TYPE = "gcj02" as const;

export interface CurrentLocation {
  latitude: number;
  longitude: number;
  /** 定位精度（米），平台支持时返回 */
  accuracy?: number;
}

export interface MapTarget {
  latitude: number;
  longitude: number;
  name: string;
  address: string;
}

export type LocationErrorCode = "denied" | "unavailable" | "unknown";

export interface LocationResult {
  ok: boolean;
  location?: CurrentLocation;
  errorCode?: LocationErrorCode;
  errorMessage?: string;
}

/** 获取当前位置（GCJ-02），含权限处理 */
export async function getCurrentLocation(): Promise<LocationResult> {
  const permitted = await ensurePermission("location");
  if (!permitted) {
    return {
      ok: false,
      errorCode: "denied",
      errorMessage: "定位权限未开启",
    };
  }

  return new Promise((resolve) => {
    uni.getLocation({
      type: MAP_COORD_TYPE,
      isHighAccuracy: true,
      highAccuracyExpireTime: 4000,
      success: (res) => {
        resolve({
          ok: true,
          location: {
            latitude: res.latitude,
            longitude: res.longitude,
            accuracy: res.accuracy,
          },
        });
      },
      fail: (err) => {
        const errMsg = err.errMsg || "";
        const denied =
          errMsg.includes("auth deny") ||
          errMsg.includes("authorize") ||
          errMsg.includes("permission");

        resolve({
          ok: false,
          errorCode: denied ? "denied" : "unavailable",
          errorMessage: denied
            ? "定位权限被拒绝，可手动签到"
            : "GPS 获取失败，可手动签到",
        });
      },
    });
  });
}

/**
 * 调起系统地图导航（目标坐标为 GCJ-02）
 * uni.openLocation 在 App/小程序端均使用 GCJ-02，与 getLocation type:gcj02 一致
 */
export function openMapNavigation(target: MapTarget): void {
  uni.openLocation({
    latitude: target.latitude,
    longitude: target.longitude,
    name: target.name,
    address: target.address,
    scale: 16,
    success: () => {
      // 真机/App/小程序会调起系统地图应用
    },
    fail: (err) => {
      const msg = err.errMsg || "";
      uni.showToast({
        title: msg.includes("cancel")
          ? "已取消导航"
          : msg.includes("fail")
            ? "请使用真机测试导航功能"
            : "无法打开地图",
        icon: "none",
      });
    },
  });
}
