/** 任务状态 */
export type TaskStatus = "pending" | "checked_in" | "inspecting" | "completed";

/** 检查项状态：null 表示未填写 */
export type InspectionItemStatus = "normal" | "abnormal" | null;

/** 任务实体 */
export interface Task {
  id: string;
  farmerName: string;
  village: string;
  address: string;
  phone: string;
  latitude: number;
  longitude: number;
  photoUrls: string[];
  status: TaskStatus;
  checkInTime: string | null;
  inspectionData: InspectionItem[] | null;
  /** 模拟当前距离（米），用于列表/首页展示 */
  mockDistance?: number;
}

/** 检查项实体 */
export interface InspectionItem {
  itemId: string;
  itemName: string;
  status: InspectionItemStatus;
  remark: string;
  photos: string[];
}

/** 村落任务统计 */
export interface VillageSummary {
  village: string;
  total: number;
  completed: number;
  pending: number;
  /** 完成比例 0-100 */
  progress: number;
}

/** 最近签到记录 */
export interface CheckinRecord {
  taskId: string;
  farmerName: string;
  village: string;
  checkInTime: string;
}

/** 报告中的单项结果 */
export interface ReportItemResult {
  itemId: string;
  itemName: string;
  status: "normal" | "abnormal";
  remark: string;
  photos: string[];
}

/** 报告聚合结构（运行时生成） */
export interface ReportData {
  taskId: string;
  farmerName: string;
  village: string;
  address: string;
  checkInTime: string;
  items: ReportItemResult[];
  abnormalItemNames: string[];
  reportText: string;
}

/** 标准点检项模板（5 项） */
export const DEFAULT_CHECK_ITEMS: InspectionItem[] = [
  {
    itemId: "支架",
    itemName: "光伏支架",
    status: null,
    remark: "",
    photos: [],
  },
  {
    itemId: "组件",
    itemName: "光伏组件",
    status: null,
    remark: "",
    photos: [],
  },
  {
    itemId: "逆变器",
    itemName: "逆变器",
    status: null,
    remark: "",
    photos: [],
  },
  {
    itemId: "电缆",
    itemName: "交流电缆",
    status: null,
    remark: "",
    photos: [],
  },
  {
    itemId: "接地",
    itemName: "防雷接地",
    status: null,
    remark: "",
    photos: [],
  },
];

/** 检查项对应 uView 图标名 */
export const INSPECTION_ITEM_ICONS: Record<string, string> = {
  支架: "setting",
  组件: "grid",
  逆变器: "server-man",
  电缆: "link",
  接地: "warning",
};
