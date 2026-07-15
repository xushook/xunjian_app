const INSPECTION_DIR = "inspection_photos";

/** 判断是否为已持久化的本地路径 */
export function isPersistedPhotoPath(path: string): boolean {
  if (!path || path.startsWith("blob:") || path.startsWith("http")) {
    return false;
  }
  return (
    path.includes(INSPECTION_DIR) ||
    path.startsWith("_doc/") ||
    path.startsWith("file://") ||
    path.startsWith("wxfile://") ||
    path.includes("uniapp_save") ||
    path.includes("store")
  );
}

function buildFileName(taskId: string, itemId: string): string {
  return `${taskId}_${itemId}_${Date.now()}.jpg`;
}

/** App 端：复制到 _doc/inspection_photos/ 目录 */
function persistPhotoAppPlus(tempPath: string, fileName: string): Promise<string> {
  return new Promise((resolve, reject) => {
    plus.io.resolveLocalFileSystemURL(
      tempPath,
      (srcEntry) => {
        plus.io.resolveLocalFileSystemURL(
          "_doc/",
          (docEntry) => {
            (docEntry as PlusIoDirectoryEntry).getDirectory(
              INSPECTION_DIR,
              { create: true },
              (dirEntry) => {
                srcEntry.copyTo(
                  dirEntry,
                  fileName,
                  (newEntry) => {
                    resolve(newEntry.toLocalURL());
                  },
                  (err) => reject(err),
                );
              },
              (err) => reject(err),
            );
          },
          (err) => reject(err),
        );
      },
      (err) => reject(err),
    );
  });
}

/** 小程序/App 通用 saveFile */
function persistPhotoSaveFile(tempPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    uni.saveFile({
      tempFilePath: tempPath,
      success: (res) => resolve(res.savedFilePath),
      fail: (err) => reject(err),
    });
  });
}

/**
 * 将临时照片路径持久化到本地目录，避免临时文件失效
 * - App: 复制到 _doc/inspection_photos/
 * - 小程序: uni.saveFile
 * - H5: 保留临时路径（开发调试用）
 */
export async function persistPhoto(
  tempPath: string,
  taskId: string,
  itemId: string,
): Promise<string> {
  if (isPersistedPhotoPath(tempPath)) {
    return tempPath;
  }

  const fileName = buildFileName(taskId, itemId);

  // #ifdef APP-PLUS
  try {
    return await persistPhotoAppPlus(tempPath, fileName);
  } catch {
    return persistPhotoSaveFile(tempPath);
  }
  // #endif

  // #ifdef MP
  return persistPhotoSaveFile(tempPath);
  // #endif

  // #ifdef H5
  return tempPath;
  // #endif
}

/** 批量持久化照片路径 */
export async function persistPhotoList(
  paths: string[],
  taskId: string,
  itemId: string,
): Promise<string[]> {
  const results: string[] = [];
  for (let i = 0; i < paths.length; i++) {
    const saved = await persistPhoto(paths[i], taskId, `${itemId}_${i}`);
    results.push(saved);
  }
  return results;
}

export interface ChooseImageOptions {
  count: number;
  preferCamera?: boolean;
}

export interface ChooseImageResult {
  ok: boolean;
  paths: string[];
  fromAlbum?: boolean;
  errorMessage?: string;
}

/** 选择图片，相机权限失败时自动降级为相册 */
export async function chooseImageWithPermission(
  options: ChooseImageOptions,
): Promise<ChooseImageResult> {
  const sourceType: Array<"camera" | "album"> = options.preferCamera !== false
    ? ["camera", "album"]
    : ["album"];

  const tryChoose = (sources: Array<"camera" | "album">): Promise<ChooseImageResult> => {
    return new Promise((resolve) => {
      uni.chooseImage({
        count: options.count,
        sizeType: ["compressed"],
        sourceType: sources,
        success: (res) => {
          const paths = Array.isArray(res.tempFilePaths)
            ? res.tempFilePaths
            : [res.tempFilePaths];
          resolve({
            ok: true,
            paths,
            fromAlbum: sources.length === 1 && sources[0] === "album",
          });
        },
        fail: async (err) => {
          const errMsg = err.errMsg || "";
          const cameraDenied =
            sources.includes("camera") &&
            (errMsg.includes("auth deny") ||
              errMsg.includes("authorize") ||
              errMsg.includes("permission") ||
              errMsg.includes("camera"));

          if (cameraDenied && sources.includes("camera")) {
            const useAlbum = await new Promise<boolean>((res) => {
              uni.showModal({
                title: "相机不可用",
                content: "相机权限未开启，是否从相册选择照片？",
                confirmText: "选相册",
                cancelText: "取消",
                success: (modal) => res(!!modal.confirm),
              });
            });

            if (useAlbum) {
              const albumResult = await tryChoose(["album"]);
              resolve(albumResult);
              return;
            }

            resolve({
              ok: false,
              paths: [],
              errorMessage: "相机权限被拒绝",
            });
            return;
          }

          resolve({
            ok: false,
            paths: [],
            errorMessage: errMsg.includes("cancel") ? "已取消" : "选择图片失败",
          });
        },
      });
    });
  };

  return tryChoose(sourceType);
}
