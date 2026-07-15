<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { onPullDownRefresh, onReachBottom, onShow } from "@dcloudio/uni-app";
import { storeToRefs } from "pinia";
import { useTaskStore } from "@/store";
import type { Task } from "@/types/task";
import { NAVBAR_BG, PRIMARY_COLOR } from "@/constants/theme";

type StatusFilter = "all" | "pending" | "completed";

interface TabItem {
  name: string;
}

interface VillageOption {
  label: string;
  value: string;
}

const PAGE_SIZE = 10;

const taskStore = useTaskStore();
const { tasks, villages } = storeToRefs(taskStore);

const statusTabCurrent = ref(0);
const selectedVillage = ref("");
const listAnimKey = ref(0);
const displayCount = ref(PAGE_SIZE);
const showActionSheet = ref(false);
const actionTaskId = ref("");

const statusTabs: TabItem[] = [
  { name: "全部" },
  { name: "待巡检" },
  { name: "已巡检" },
];

const villageOptions = computed((): VillageOption[] => [
  { label: "全部村落", value: "" },
  ...villages.value.map((village) => ({ label: village, value: village })),
]);

const statusFilter = computed((): StatusFilter => {
  if (statusTabCurrent.value === 1) return "pending";
  if (statusTabCurrent.value === 2) return "completed";
  return "all";
});

const filteredTasks = computed((): Task[] => {
  let result = tasks.value;
  if (selectedVillage.value) {
    result = result.filter((task) => task.village === selectedVillage.value);
  }
  if (statusFilter.value === "pending") {
    result = result.filter((task) => task.status !== "completed");
  } else if (statusFilter.value === "completed") {
    result = result.filter((task) => task.status === "completed");
  }
  return result;
});

const visibleTasks = computed(() => filteredTasks.value.slice(0, displayCount.value));
const hasMore = computed(() => displayCount.value < filteredTasks.value.length);

const emptyHint = computed((): string => {
  if (filteredTasks.value.length > 0) return "";
  if (tasks.value.length === 0) return "暂无任务";
  return "暂无匹配任务，请调整筛选";
});

watch([selectedVillage, statusTabCurrent], () => {
  displayCount.value = PAGE_SIZE;
  listAnimKey.value += 1;
});

onShow(() => {
  taskStore.reloadFromStorage();
});

onPullDownRefresh(() => {
  taskStore.reloadFromStorage();
  displayCount.value = PAGE_SIZE;
  listAnimKey.value += 1;
  setTimeout(() => uni.stopPullDownRefresh(), 400);
});

onReachBottom(() => {
  if (hasMore.value) {
    displayCount.value += PAGE_SIZE;
  }
});

function onStatusTabChange(event: { index: number }): void {
  statusTabCurrent.value = event.index;
}

function isCompleted(task: Task): boolean {
  return task.status === "completed";
}

function shortenAddress(address: string): string {
  return address.length > 18 ? `${address.slice(0, 18)}...` : address;
}

function goDetail(taskId: string): void {
  uni.navigateTo({ url: `/pages/task/detail?taskId=${taskId}` });
}

function onLongPress(taskId: string): void {
  actionTaskId.value = taskId;
  showActionSheet.value = true;
}

function onActionSelect(item: { name: string }): void {
  showActionSheet.value = false;
  if (!actionTaskId.value) return;

  if (item.name === "重置任务") {
    const result = taskStore.resetTask(actionTaskId.value);
    uni.showToast({ title: result.message || "已重置", icon: result.ok ? "success" : "none" });
  } else if (item.name === "删除任务") {
    uni.showModal({
      title: "删除任务",
      content: "确认删除该任务？",
      success: (res) => {
        if (res.confirm) {
          const result = taskStore.deleteTask(actionTaskId.value);
          uni.showToast({ title: result.message || "已删除", icon: result.ok ? "success" : "none" });
        }
      },
    });
  }
}
</script>

<template>
  <view class="page">
    <u-navbar title="任务" :auto-back="false" left-icon="" fixed placeholder :bg-color="NAVBAR_BG" />

    <view class="filter-bar">
      <u-dropdown border-bottom>
        <u-dropdown-item v-model="selectedVillage" title="村落" :options="villageOptions" />
      </u-dropdown>
      <u-tabs
        :list="statusTabs"
        :current="statusTabCurrent"
        :line-color="PRIMARY_COLOR"
        :active-style="`color:${PRIMARY_COLOR};font-weight:600`"
        inactive-style="color:#999999"
        @change="onStatusTabChange"
      />
    </view>

    <view v-if="visibleTasks.length > 0" :key="listAnimKey" class="list-wrap fade-in">
      <view
        v-for="task in visibleTasks"
        :key="task.id"
        class="task-card btn-scale"
        @click="goDetail(task.id)"
        @longpress="onLongPress(task.id)"
      >
        <view class="task-bar" :class="isCompleted(task) ? 'task-bar--done' : 'task-bar--pending'" />
        <view class="task-body">
          <text class="task-name">{{ task.farmerName }}</text>
          <text class="task-village">{{ task.village }}</text>
          <text class="task-address">{{ shortenAddress(task.address) }}</text>
          <text v-if="task.mockDistance != null" class="task-distance">约 {{ task.mockDistance }}m</text>
        </view>
        <view class="task-side">
          <template v-if="isCompleted(task) && task.photoUrls[0]">
            <u-image :src="task.photoUrls[0]" width="80rpx" height="80rpx" radius="8" mode="aspectFill" />
          </template>
          <template v-else-if="isCompleted(task)">
            <u-icon name="checkmark-circle-fill" :color="PRIMARY_COLOR" size="28" />
          </template>
          <template v-else>
            <view class="status-circle" />
          </template>
        </view>
      </view>
      <view v-if="hasMore" class="load-more">上拉加载更多</view>
    </view>

    <view v-else class="empty-wrap">
      <u-empty :text="emptyHint" mode="list" icon="☀️" />
      <text class="empty-sub">农村户用光伏巡检任务</text>
    </view>

    <u-action-sheet
      :show="showActionSheet"
      :actions="[
        { name: '重置任务' },
        { name: '删除任务', color: '#ff6b6b' },
      ]"
      cancel-text="取消"
      @close="showActionSheet = false"
      @select="onActionSelect"
    />
    <AppTabBar current="list" />
  </view>
</template>

<style lang="scss" scoped>
@import "@/styles/theme.scss";

.page {
  @include page-with-tabbar;
}

.filter-bar {
  margin: 16rpx 24rpx;
  @include card-shadow;
  overflow: hidden;
}

.list-wrap {
  padding: 0 24rpx;
}

.task-card {
  display: flex;
  align-items: stretch;
  margin-bottom: 16rpx;
  @include card-shadow;
  overflow: hidden;
  @include tap-scale;
}

.task-bar {
  width: 6rpx;
  flex-shrink: 0;
}

.task-bar--pending {
  background: $theme-orange;
}

.task-bar--done {
  background: $theme-primary;
}

.task-body {
  flex: 1;
  padding: 24rpx 20rpx;
}

.task-name {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: $theme-text;
}

.task-village {
  display: block;
  margin-top: 6rpx;
  font-size: 24rpx;
  color: $theme-primary;
}

.task-address {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $theme-text-secondary;
  line-height: 1.5;
}

.task-distance {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: $theme-text-muted;
}

.task-side {
  display: flex;
  align-items: center;
  padding: 0 24rpx;
}

.status-circle {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  border: 3rpx solid $theme-orange;
}

.load-more {
  text-align: center;
  padding: 24rpx;
  font-size: 24rpx;
  color: $theme-text-muted;
}

.empty-wrap {
  padding-top: 160rpx;
}

.empty-sub {
  display: block;
  text-align: center;
  margin-top: 16rpx;
  font-size: 24rpx;
  color: $theme-text-muted;
}
</style>
