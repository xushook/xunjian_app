<script setup lang="ts">
import { computed } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { storeToRefs } from "pinia";
import { useTaskStore } from "@/store";
import { NAVBAR_BG, PRIMARY_COLOR, switchTabPage } from "@/constants/theme";

const taskStore = useTaskStore();
const { pendingCount, pendingTasks } = storeToRefs(taskStore);

const villageStats = computed(() => taskStore.getVillageStats());
const recentCheckins = computed(() => taskStore.getRecentCheckins(3));
const firstPendingTask = computed(() => pendingTasks.value[0]);

onShow(() => {
  taskStore.reloadFromStorage();
});

function goRecentTask(): void {
  if (!firstPendingTask.value) {
    uni.showToast({ title: "暂无待巡检任务", icon: "none" });
    return;
  }
  uni.navigateTo({
    url: `/pages/task/detail?taskId=${firstPendingTask.value.id}`,
  });
}

function goTaskList(): void {
  switchTabPage("list");
}
</script>

<template>
  <view class="page">
    <u-navbar title="光伏运维助手" :auto-back="false" left-icon="" fixed placeholder :bg-color="NAVBAR_BG" />

    <view class="content">
      <GlassCard class="stat-card" :padding="32">
        <text class="stat-label">待巡检</text>
        <text class="stat-number">{{ pendingCount }}</text>
        <text class="stat-sub">当前待处理任务数</text>
      </GlassCard>

      <view class="section">
        <view class="section-head">
          <text class="section-title">各村任务</text>
          <text class="section-link" @click="goTaskList">查看全部</text>
        </view>
        <scroll-view scroll-x class="village-scroll" :show-scrollbar="false">
          <view class="village-row">
            <GlassCard
              v-for="item in villageStats"
              :key="item.village"
              class="village-card"
              :padding="20"
              :radius="12"
            >
              <text class="village-name">{{ item.village }}</text>
              <text class="village-count">{{ item.pending }}/{{ item.total }} 待检</text>
              <u-line-progress
                :percentage="item.progress"
                height="6"
                :show-text="false"
                :active-color="PRIMARY_COLOR"
                inactive-color="#eeeeee"
              />
              <text class="village-progress-text">完成 {{ item.progress }}%</text>
            </GlassCard>
          </view>
        </scroll-view>
      </view>

      <view class="section">
        <text class="section-title">最近签到</text>
        <GlassCard v-if="recentCheckins.length > 0" :padding="24">
          <view v-for="record in recentCheckins" :key="record.taskId" class="timeline-item">
            <view class="timeline-dot" />
            <view class="timeline-body">
              <text class="timeline-name">{{ record.farmerName }}</text>
              <text class="timeline-meta">{{ record.village }} · {{ record.checkInTime }}</text>
            </view>
          </view>
        </GlassCard>
        <view v-else class="empty-wrap">
          <u-empty text="暂无签到记录" mode="history" />
        </view>
      </view>
    </view>

    <view class="fab-wrap" @click="goRecentTask">
      <view class="fab-btn">
        <u-icon name="arrow-right" color="#fff" size="18" />
        <text class="fab-text">最近任务</text>
      </view>
    </view>

    <AppTabBar current="index" />
  </view>
</template>

<style lang="scss" scoped>
@import "@/styles/theme.scss";

.page {
  @include page-with-tabbar;
}

.content {
  padding: 24rpx;
}

.stat-card {
  margin-bottom: 24rpx;
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 26rpx;
  color: $theme-text-muted;
  margin-bottom: 8rpx;
}

.stat-number {
  display: block;
  font-size: 72rpx;
  font-weight: 600;
  color: $theme-primary;
  line-height: 1.2;
}

.stat-sub {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $theme-text-secondary;
}

.section {
  margin-bottom: 24rpx;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: $theme-text;
  margin-bottom: 16rpx;
}

.section-head .section-title {
  margin-bottom: 0;
}

.section-link {
  font-size: 24rpx;
  color: $theme-primary;
}

.village-scroll {
  white-space: nowrap;
}

.village-row {
  display: inline-flex;
  gap: 16rpx;
}

.village-card {
  width: 240rpx;
  flex-shrink: 0;
  display: inline-block;
}

.village-name {
  display: block;
  font-size: 26rpx;
  font-weight: 500;
  color: $theme-text;
  margin-bottom: 6rpx;
}

.village-count {
  display: block;
  font-size: 22rpx;
  color: $theme-text-secondary;
  margin-bottom: 12rpx;
}

.village-progress-text {
  display: block;
  margin-top: 8rpx;
  font-size: 20rpx;
  color: $theme-text-muted;
}

.timeline-item {
  display: flex;
  gap: 16rpx;
  padding: 12rpx 0;
  border-bottom: 1rpx solid $theme-border;

  &:last-child {
    border-bottom: none;
  }
}

.timeline-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: $theme-primary;
  margin-top: 12rpx;
  flex-shrink: 0;
}

.timeline-name {
  display: block;
  font-size: 28rpx;
  color: $theme-text;
}

.timeline-meta {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: $theme-text-muted;
}

.empty-wrap {
  padding: 32rpx 0;
}

.fab-wrap {
  position: fixed;
  right: 32rpx;
  bottom: calc(#{$tabbar-height} + 24rpx + env(safe-area-inset-bottom));
  z-index: 99;
}

.fab-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 18rpx 24rpx;
  border-radius: 8rpx;
  @include solid-btn;
}

.fab-text {
  font-size: 26rpx;
  color: #fff;
}
</style>
