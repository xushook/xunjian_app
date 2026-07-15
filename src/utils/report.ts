import type { InspectionItem, ReportData, ReportItemResult, Task } from "@/types/task";

const STATUS_LABEL: Record<"normal" | "abnormal", string> = {
  normal: "正常",
  abnormal: "异常",
};

function toReportItem(item: InspectionItem): ReportItemResult | null {
  if (item.status !== "normal" && item.status !== "abnormal") {
    return null;
  }
  return {
    itemId: item.itemId,
    itemName: item.itemName,
    status: item.status,
    remark: item.remark,
    photos: [...item.photos],
  };
}

/** 根据任务数据生成报告聚合结构 */
export function buildReportData(task: Task): ReportData | null {
  if (!task.checkInTime || !task.inspectionData) {
    return null;
  }

  const items = task.inspectionData
    .map(toReportItem)
    .filter((item): item is ReportItemResult => item !== null);

  const abnormalItemNames = items
    .filter((item) => item.status === "abnormal")
    .map((item) => item.itemName);

  const lines: string[] = [
    "巡检报告",
    `农户：${task.farmerName}`,
    `村落：${task.village}`,
    `地址：${task.address}`,
    `签到时间：${task.checkInTime}`,
    "检查结果：",
  ];

  items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.itemName} - ${STATUS_LABEL[item.status]}`);
    if (item.status === "abnormal") {
      if (item.remark) {
        lines.push(`   备注：${item.remark}`);
      }
      item.photos.forEach((photo) => {
        lines.push(`   照片：${photo}`);
      });
    }
  });

  if (abnormalItemNames.length > 0) {
    lines.push(`异常项：${abnormalItemNames.join("、")}`);
  }

  return {
    taskId: task.id,
    farmerName: task.farmerName,
    village: task.village,
    address: task.address,
    checkInTime: task.checkInTime,
    items,
    abnormalItemNames,
    reportText: lines.join("\n"),
  };
}
