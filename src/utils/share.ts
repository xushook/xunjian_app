export interface ShareReportOptions {
  reportText: string;
  taskId: string;
  farmerName: string;
}

/** H5 报告页分享链接 */
export function getReportShareLink(taskId: string): string {
  // #ifdef H5
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/pages/task/report?taskId=${taskId}`;
  // #endif

  // #ifndef H5
  return `/pages/task/report?taskId=${taskId}`;
  // #endif
}

/** App 端使用 plus.share 系统分享，失败时降级 uni.share */
export function shareReportApp(options: ShareReportOptions): Promise<boolean> {
  return new Promise((resolve) => {
    // #ifdef APP-PLUS
    if (typeof plus !== "undefined" && plus.share) {
      plus.share.sendWithSystem(
        {
          type: "text",
          content: options.reportText,
        },
        () => resolve(true),
        () => {
          uni.share({
            provider: "weixin",
            scene: "WXSceneSession",
            type: 1,
            summary: options.reportText,
            success: () => resolve(true),
            fail: () => resolve(false),
          });
        },
      );
      return;
    }
    resolve(false);
    // #endif

    // #ifndef APP-PLUS
    resolve(false);
    // #endif
  });
}

/** H5 降级：复制分享链接 */
export function shareReportH5(options: ShareReportOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const link = getReportShareLink(options.taskId);
    const content = `${options.reportText}\n\n查看链接：${link}`;
    uni.setClipboardData({
      data: content,
      success: () => resolve(true),
      fail: () => resolve(false),
    });
  });
}

/** 小程序 onShareAppMessage 使用的分享 payload */
export function buildMpSharePayload(options: ShareReportOptions): {
  title: string;
  path: string;
} {
  return {
    title: `${options.farmerName} - 巡检报告`,
    path: `/pages/task/report?taskId=${options.taskId}`,
  };
}
