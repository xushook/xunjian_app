import type { InspectionItem, Task, TaskStatus } from "@/types/task";

const VALID_STATUSES: TaskStatus[] = [
  "pending",
  "checked_in",
  "inspecting",
  "completed",
];

const VALID_ITEM_STATUS = new Set<string | null>([
  "normal",
  "abnormal",
  null,
]);

/** 校验单个任务结构 */
export function isValidTask(value: unknown): value is Task {
  if (!value || typeof value !== "object") {
    return false;
  }

  const task = value as Task;

  return (
    typeof task.id === "string" &&
    typeof task.farmerName === "string" &&
    typeof task.village === "string" &&
    typeof task.address === "string" &&
    typeof task.phone === "string" &&
    typeof task.latitude === "number" &&
    typeof task.longitude === "number" &&
    Array.isArray(task.photoUrls) &&
    VALID_STATUSES.includes(task.status) &&
    (task.checkInTime === null || typeof task.checkInTime === "string") &&
    (task.inspectionData === null || isValidInspectionItems(task.inspectionData)) &&
    (task.mockDistance === undefined || typeof task.mockDistance === "number")
  );
}

function isValidInspectionItems(items: unknown): items is InspectionItem[] {
  if (!Array.isArray(items)) {
    return false;
  }

  return items.every((item) => {
    if (!item || typeof item !== "object") {
      return false;
    }
    const row = item as InspectionItem;
    return (
      typeof row.itemId === "string" &&
      typeof row.itemName === "string" &&
      VALID_ITEM_STATUS.has(row.status) &&
      typeof row.remark === "string" &&
      Array.isArray(row.photos)
    );
  });
}

/** 校验并规范化任务列表，无效则返回 null */
export function normalizeTasks(raw: unknown): Task[] | null {
  if (!Array.isArray(raw) || raw.length === 0) {
    return null;
  }

  if (!raw.every(isValidTask)) {
    return null;
  }

  return raw as Task[];
}

/** 统计所有任务中的照片路径数量 */
export function countPhotoPaths(tasks: Task[]): number {
  let count = 0;

  for (const task of tasks) {
    count += task.photoUrls.length;
    if (task.inspectionData) {
      for (const item of task.inspectionData) {
        count += item.photos.length;
      }
    }
  }

  return count;
}

/** 状态流转是否合法 */
export function canCheckIn(task: Task): boolean {
  return task.status === "pending";
}

export function canStartInspecting(task: Task): boolean {
  return task.status === "checked_in";
}

export function canSubmitInspection(task: Task): boolean {
  return (
    (task.status === "checked_in" || task.status === "inspecting") &&
    task.checkInTime !== null
  );
}

export function isAlreadyCheckedIn(task: Task): boolean {
  return (
    task.status === "checked_in" ||
    task.status === "inspecting" ||
    task.status === "completed"
  );
}
