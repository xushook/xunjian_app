import { defineStore } from "pinia";
import { computed, ref, watch } from "vue";
import dayjs from "dayjs";
import type { CheckinRecord, InspectionItem, ReportData, Task, TaskStatus, VillageSummary } from "@/types/task";
import { buildReportData as createReportData } from "@/utils/report";
import {
  STORAGE_EXPORT_VERSION,
  STORAGE_KEY,
  checkStorageSizeWarning,
  readStorageSync,
  showStorageToast,
  writeStorageSync,
} from "@/utils/storage";
import {
  canCheckIn,
  canStartInspecting,
  canSubmitInspection,
  countPhotoPaths,
  isAlreadyCheckedIn,
  normalizeTasks,
} from "@/utils/taskGuard";

export interface StoreActionResult {
  ok: boolean;
  message?: string;
}

export interface StorageExportPayload {
  version: number;
  key: string;
  exportedAt: string;
  tasks: Task[];
}

/** Mock 种子数据（来自 mock 数据文档） */
export const SEED_TASKS: Task[] = [
  {
    id: "T001",
    farmerName: "张建国",
    village: "大柳树村",
    address: "大柳树村三组25号，村东头大槐树旁",
    phone: "13812345678",
    latitude: 34.2612,
    longitude: 108.9501,
    photoUrls: [
      "/static/mock/photos/site-1.png",
      "/static/mock/photos/site-2.png",
    ],
    status: "pending",
    checkInTime: null,
    inspectionData: null,
    mockDistance: 1280,
  },
  {
    id: "T002",
    farmerName: "李秀莲",
    village: "小杨庄",
    address: "小杨庄东头第一家，红色铁门",
    phone: "13998765432",
    latitude: 34.2635,
    longitude: 108.9523,
    photoUrls: ["/static/mock/photos/site-3.png"],
    status: "pending",
    checkInTime: null,
    inspectionData: null,
    mockDistance: 860,
  },
  {
    id: "T003",
    farmerName: "王大牛",
    village: "大柳树村",
    address: "大柳树村二组，村委会对面胡同内",
    phone: "13655556666",
    latitude: 34.2605,
    longitude: 108.9489,
    photoUrls: [],
    status: "pending",
    checkInTime: null,
    inspectionData: null,
    mockDistance: 420,
  },
  {
    id: "T004",
    farmerName: "赵玉芬",
    village: "赵家沟",
    address: "赵家沟最南边，独立院，蓝色彩钢瓦",
    phone: "13533332222",
    latitude: 34.2701,
    longitude: 108.9402,
    photoUrls: [],
    status: "pending",
    checkInTime: null,
    inspectionData: null,
    mockDistance: 2150,
  },
  {
    id: "T005",
    farmerName: "刘根生",
    village: "小杨庄",
    address: "小杨庄西边鱼塘旁",
    phone: "13788889999",
    latitude: 34.2648,
    longitude: 108.9511,
    photoUrls: [],
    status: "pending",
    checkInTime: null,
    inspectionData: null,
    mockDistance: 35,
  },
];

function cloneSeedTasks(): Task[] {
  return JSON.parse(JSON.stringify(SEED_TASKS)) as Task[];
}

function loadTasksFromStorage(): Task[] {
  const stored = readStorageSync<unknown>(STORAGE_KEY);
  const normalized = normalizeTasks(stored);

  if (normalized) {
    return normalized;
  }

  if (stored !== null) {
    console.warn("[task store] 存储数据无效，回退到种子数据");
    showStorageToast("本地数据异常，已恢复初始任务");
  }

  return cloneSeedTasks();
}

function persistTasks(tasks: Task[], options?: { silent?: boolean }): boolean {
  const payload = JSON.parse(JSON.stringify(tasks)) as Task[];
  const result = writeStorageSync(STORAGE_KEY, payload);

  if (!result.ok) {
    if (!options?.silent) {
      showStorageToast(result.message || "数据保存失败");
    }
    return false;
  }

  const warnMessage = checkStorageSizeWarning(
    payload,
    countPhotoPaths(payload),
  );
  if (warnMessage && !options?.silent) {
    showStorageToast(warnMessage);
  }

  return true;
}

export const useTaskStore = defineStore("task", () => {
  const tasks = ref<Task[]>(loadTasksFromStorage());
  const isInitializedFromSeed = ref(false);
  let skipNextPersist = false;

  /** 首次启动且无有效 Storage 时为 true */
  const storedOnBoot = readStorageSync<unknown>(STORAGE_KEY);
  if (!normalizeTasks(storedOnBoot)) {
    isInitializedFromSeed.value = true;
    persistTasks(tasks.value, { silent: true });
  }

  /** 数据变更后自动同步到 uni.storage */
  watch(
    tasks,
    (newTasks) => {
      if (skipNextPersist) {
        skipNextPersist = false;
        return;
      }
      persistTasks(newTasks);
    },
    { deep: true },
  );

  function replaceTasks(nextTasks: Task[]): void {
    skipNextPersist = true;
    tasks.value = nextTasks;
  }

  /** 待巡检任务数量 */
  const pendingCount = computed((): number => {
    return tasks.value.filter((task) => task.status !== "completed").length;
  });

  /** 已巡检任务数量 */
  const completedCount = computed((): number => {
    return tasks.value.filter((task) => task.status === "completed").length;
  });

  /** 所有村落（去重） */
  const villages = computed((): string[] => {
    return [...new Set(tasks.value.map((task) => task.village))];
  });

  /** 按村落筛选 */
  function getTasksByVillage(village: string): Task[] {
    if (!village) {
      return tasks.value;
    }
    return tasks.value.filter((task) => task.village === village);
  }

  /** 按状态筛选 */
  function getTasksByStatus(status: TaskStatus): Task[] {
    return tasks.value.filter((task) => task.status === status);
  }

  /** 根据 ID 获取任务 */
  function getTaskById(taskId: string): Task | undefined {
    return tasks.value.find((task) => task.id === taskId);
  }

  /** 待巡检任务列表 */
  const pendingTasks = computed((): Task[] => {
    return tasks.value.filter((task) => task.status !== "completed");
  });

  /** 已巡检任务列表 */
  const completedTasks = computed((): Task[] => {
    return tasks.value.filter((task) => task.status === "completed");
  });

  /** 按村落聚合任务统计 */
  function getVillageStats(): VillageSummary[] {
    const map = new Map<string, VillageSummary>();

    for (const task of tasks.value) {
      const existing = map.get(task.village) ?? {
        village: task.village,
        total: 0,
        completed: 0,
        pending: 0,
        progress: 0,
      };

      existing.total += 1;
      if (task.status === "completed") {
        existing.completed += 1;
      } else {
        existing.pending += 1;
      }

      map.set(task.village, existing);
    }

    return [...map.values()]
      .map((item) => ({
        ...item,
        progress: item.total > 0 ? Math.round((item.completed / item.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }

  /** 最近 3 条签到记录 */
  function getRecentCheckins(limit = 3): CheckinRecord[] {
    return tasks.value
      .filter((task) => task.checkInTime)
      .map((task) => ({
        taskId: task.id,
        farmerName: task.farmerName,
        village: task.village,
        checkInTime: task.checkInTime as string,
      }))
      .sort((a, b) => (a.checkInTime < b.checkInTime ? 1 : -1))
      .slice(0, limit);
  }

  /** 删除任务 */
  function deleteTask(taskId: string): StoreActionResult {
    const index = tasks.value.findIndex((item) => item.id === taskId);
    if (index === -1) {
      return { ok: false, message: "任务不存在" };
    }

    tasks.value.splice(index, 1);
    return { ok: true, message: "任务已删除" };
  }

  /** 清空 Storage 后重新初始化种子数据 */
  function initializeFromSeed(): StoreActionResult {
    const seed = cloneSeedTasks();
    replaceTasks(seed);
    isInitializedFromSeed.value = true;
    const saved = persistTasks(seed);
    return {
      ok: saved,
      message: saved ? "已恢复初始任务数据" : "初始化失败，请重试",
    };
  }

  /** 签到：记录到达时间，更新状态（防重复签到） */
  function checkIn(taskId: string): StoreActionResult {
    const task = tasks.value.find((item) => item.id === taskId);
    if (!task) {
      return { ok: false, message: "任务不存在" };
    }

    if (task.status === "completed") {
      return { ok: false, message: "该任务已完成巡检" };
    }

    if (isAlreadyCheckedIn(task)) {
      return {
        ok: false,
        message: `已于 ${task.checkInTime} 签到，无需重复操作`,
      };
    }

    if (!canCheckIn(task)) {
      return { ok: false, message: "当前状态不可签到" };
    }

    task.checkInTime = dayjs().format("YYYY-MM-DD HH:mm:ss");
    task.status = "checked_in";
    return { ok: true, message: "签到成功" };
  }

  /** 开始点检（仅 checked_in 可进入） */
  function startInspecting(taskId: string): StoreActionResult {
    const task = tasks.value.find((item) => item.id === taskId);
    if (!task) {
      return { ok: false, message: "任务不存在" };
    }

    if (task.status === "completed") {
      return { ok: false, message: "该任务已完成，请查看报告" };
    }

    if (task.status === "inspecting") {
      return { ok: true, message: "继续点检" };
    }

    if (!canStartInspecting(task)) {
      return { ok: false, message: "请先完成签到" };
    }

    task.status = "inspecting";
    return { ok: true };
  }

  /** 提交点检数据（防重复提交） */
  function submitInspection(
    taskId: string,
    items: InspectionItem[],
  ): StoreActionResult {
    const task = tasks.value.find((item) => item.id === taskId);
    if (!task) {
      return { ok: false, message: "任务不存在" };
    }

    if (task.status === "completed") {
      return { ok: false, message: "该任务已提交，请勿重复操作" };
    }

    if (!canSubmitInspection(task)) {
      return { ok: false, message: "请先签到后再提交点检" };
    }

    task.inspectionData = JSON.parse(JSON.stringify(items)) as InspectionItem[];
    task.status = "completed";
    return { ok: true, message: "提交成功" };
  }

  /** 重置单个任务为种子数据 */
  function resetTask(taskId: string): StoreActionResult {
    const seed = SEED_TASKS.find((item) => item.id === taskId);
    const index = tasks.value.findIndex((item) => item.id === taskId);
    if (!seed || index === -1) {
      return { ok: false, message: "无法重置该任务" };
    }
    tasks.value[index] = JSON.parse(JSON.stringify(seed)) as Task;
    return { ok: true, message: "任务已重置" };
  }

  /** 从 uni.storage 重新加载；空或无效时恢复种子数据 */
  function reloadFromStorage(): StoreActionResult {
    const stored = readStorageSync<unknown>(STORAGE_KEY);
    const normalized = normalizeTasks(stored);

    if (normalized) {
      replaceTasks(normalized);
      return { ok: true };
    }

    return initializeFromSeed();
  }

  /** 获取任务报告数据 */
  function getReportData(taskId: string): ReportData | null {
    const task = tasks.value.find((item) => item.id === taskId);
    if (!task) {
      return null;
    }
    return createReportData(task);
  }

  /** 导出 Storage 数据为 JSON 字符串（用于换机迁移） */
  function exportStorageData(): StoreActionResult & { data?: string } {
    const payload: StorageExportPayload = {
      version: STORAGE_EXPORT_VERSION,
      key: STORAGE_KEY,
      exportedAt: dayjs().format("YYYY-MM-DD HH:mm:ss"),
      tasks: JSON.parse(JSON.stringify(tasks.value)) as Task[],
    };

    return {
      ok: true,
      data: JSON.stringify(payload),
      message: "导出数据已生成",
    };
  }

  /** 从 JSON 字符串导入 Storage 数据 */
  function importStorageData(jsonText: string): StoreActionResult {
    if (!jsonText.trim()) {
      return { ok: false, message: "导入内容为空" };
    }

    try {
      const parsed = JSON.parse(jsonText) as StorageExportPayload | Task[];

      let importedTasks: Task[] | null = null;

      if (Array.isArray(parsed)) {
        importedTasks = normalizeTasks(parsed);
      } else if (parsed && Array.isArray(parsed.tasks)) {
        if (
          parsed.version !== STORAGE_EXPORT_VERSION &&
          parsed.key !== STORAGE_KEY
        ) {
          console.warn("[task store] 导入数据版本或键名不完全匹配，尝试兼容导入");
        }
        importedTasks = normalizeTasks(parsed.tasks);
      }

      if (!importedTasks) {
        return { ok: false, message: "导入数据格式无效" };
      }

      replaceTasks(importedTasks);
      const saved = persistTasks(importedTasks);
      return {
        ok: saved,
        message: saved
          ? `成功导入 ${importedTasks.length} 条任务`
          : "导入后保存失败，请重试",
      };
    } catch {
      return { ok: false, message: "JSON 解析失败，请检查复制内容" };
    }
  }

  /** 清空本地 Storage（测试用，清空后需重新初始化） */
  function clearStorage(): StoreActionResult {
    try {
      uni.removeStorageSync(STORAGE_KEY);
      return initializeFromSeed();
    } catch {
      return { ok: false, message: "清空存储失败" };
    }
  }

  return {
    tasks,
    isInitializedFromSeed,
    pendingCount,
    completedCount,
    pendingTasks,
    completedTasks,
    villages,
    getTasksByVillage,
    getTasksByStatus,
    getTaskById,
    getVillageStats,
    getRecentCheckins,
    initializeFromSeed,
    checkIn,
    startInspecting,
    submitInspection,
    resetTask,
    deleteTask,
    reloadFromStorage,
    getReportData,
    exportStorageData,
    importStorageData,
    clearStorage,
  };
});
