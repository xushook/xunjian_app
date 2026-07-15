/** 定位权限 scope（小程序） */
const LOCATION_SCOPE = "scope.userLocation";

/** 相机权限 scope（小程序） */
const CAMERA_SCOPE = "scope.camera";

/** 相册权限 scope（小程序） */
const ALBUM_SCOPE = "scope.album";

export type PermissionType = "location" | "camera" | "album";

function getScope(type: PermissionType): string {
  if (type === "location") {
    return LOCATION_SCOPE;
  }
  if (type === "camera") {
    return CAMERA_SCOPE;
  }
  return ALBUM_SCOPE;
}

function getDeniedMessage(type: PermissionType): string {
  if (type === "location") {
    return "定位权限未开启，无法计算与农户的距离";
  }
  if (type === "camera") {
    return "相机权限未开启，可选择从相册上传照片";
  }
  return "相册权限未开启，请前往设置开启";
}

/** 打开系统设置页（小程序/App 各平台适配） */
export function openSystemSettings(): void {
  // #ifdef MP
  uni.openSetting({});
  // #endif

  // #ifdef APP-PLUS
  uni.openAppAuthorizeSetting({});
  // #endif

  // #ifdef H5
  uni.showToast({ title: "请在浏览器设置中允许定位", icon: "none" });
  // #endif
}

/** 权限被拒绝时弹窗引导前往设置 */
export function showPermissionGuide(type: PermissionType): Promise<boolean> {
  return new Promise((resolve) => {
    uni.showModal({
      title: "权限提示",
      content: `${getDeniedMessage(type)}，是否前往设置？`,
      confirmText: "去设置",
      cancelText: "取消",
      success: (res) => {
        if (res.confirm) {
          openSystemSettings();
          resolve(true);
        } else {
          resolve(false);
        }
      },
      fail: () => resolve(false),
    });
  });
}

/** 检查并请求权限，返回是否已授权 */
export async function ensurePermission(type: PermissionType): Promise<boolean> {
  // #ifdef H5
  if (type === "location") {
    return true;
  }
  return true;
  // #endif

  // #ifndef H5
  const scope = getScope(type);

  const setting = await new Promise<UniApp.GetSettingSuccessResult>((resolve) => {
    uni.getSetting({
      success: resolve,
      fail: () =>
        resolve({
          authSetting: {} as UniApp.AuthSetting,
          subscriptionsSetting: {
            mainSwitch: false,
            itemSettings: {},
          },
        }),
    });
  });

  const authSetting = setting.authSetting as unknown as Record<
    string,
    boolean | undefined
  >;
  if (authSetting[scope]) {
    return true;
  }

  if (authSetting[scope] === false) {
    return showPermissionGuide(type);
  }

  return new Promise((resolve) => {
    uni.authorize({
      scope,
      success: () => resolve(true),
      fail: async () => {
        const opened = await showPermissionGuide(type);
        resolve(opened);
      },
    });
  });
  // #endif
}
