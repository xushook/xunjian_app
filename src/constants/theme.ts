/** 主题色常量，供 template 中 props 使用 */
export const PRIMARY_COLOR = "#3DB0FC";
export const NAVBAR_BG = "#3DB0FC";
export const PAGE_BG = "#f5f5f5";

export const TAB_PAGES = {
  index: "/pages/index/index",
  list: "/pages/task/list",
  mine: "/pages/mine/index",
} as const;

export type TabKey = keyof typeof TAB_PAGES;

export function switchTabPage(key: TabKey): void {
  uni.reLaunch({ url: TAB_PAGES[key] });
}
