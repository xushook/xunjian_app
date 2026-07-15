<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import { storeToRefs } from "pinia";
import { useTaskStore } from "@/store";
import { openMapNavigation } from "@/utils/location";
import { NAVBAR_BG, PRIMARY_COLOR } from "@/constants/theme";
import type { TaskStatus } from "@/types/task";

const taskStore = useTaskStore();
const { tasks } = storeToRefs(taskStore);

const taskId = ref("");
const mapError = ref(false);

const task = computed(() => tasks.value.find((item) => item.id === taskId.value));

const isCheckedIn = computed(() => {
  if (!task.value) return false;
  return ["checked_in", "inspecting", "completed"].includes(task.value.status);
});

const isCompleted = computed(() => task.value?.status === "completed");

const currentStep = computed(() => {
  if (!task.value) return 0;
  const map: Record<TaskStatus, number> = {
    pending: 0,
    checked_in: 1,
    inspecting: 2,
    completed: 3,
  };
  return map[task.value.status];
});

const markers = computed(() => {
  if (!task.value) return [];
  return [
    {
      id: 1,
      latitude: task.value.latitude,
      longitude: task.value.longitude,
      title: task.value.farmerName,
      width: 32,
      height: 32,
    },
  ];
});

onLoad((options) => {
  taskId.value = (options?.taskId as string) || "";
});

onShow(() => {
  taskStore.reloadFromStorage();
  if (taskId.value && !task.value) {
    uni.showToast({ title: "?????", icon: "none" });
  }
});

function goBack(): void {
  uni.navigateBack();
}

function callPhone(): void {
  if (!task.value?.phone) return;
  uni.makePhoneCall({ phoneNumber: task.value.phone });
}

function openNavigation(): void {
  if (!task.value) return;
  openMapNavigation({
    latitude: task.value.latitude,
    longitude: task.value.longitude,
    name: task.value.farmerName,
    address: task.value.address,
  });
}

function goCheckin(): void {
  uni.navigateTo({ url: `/pages/task/checkin?taskId=${taskId.value}` });
}

function goReport(): void {
  uni.navigateTo({ url: `/pages/task/report?taskId=${taskId.value}` });
}

function previewPhotos(index: number): void {
  if (!task.value?.photoUrls.length) return;
  uni.previewImage({ urls: task.value.photoUrls, current: index });
}

function onMapError(): void {
  mapError.value = true;
}
</script>

<template>
  <view class="page">
    <u-navbar
      :title="task?.farmerName || '????'"
      left-icon="arrow-left"
      :auto-back="false"
      fixed
      placeholder
      :bg-color="NAVBAR_BG"
      @left-click="goBack"
    />

    <view v-if="task" class="content">
      <GlassCard :padding="24" class="steps-card">
        <u-steps :current="currentStep" :active-color="PRIMARY_COLOR" inactive-color="#cccccc">
          <u-steps-item title="??" />
          <u-steps-item title="??" />
          <u-steps-item title="??" />
          <u-steps-item title="??" />
        </u-steps>
      </GlassCard>

      <GlassCard :padding="28" class="info-card">
        <view class="info-row">
          <text class="info-label">??</text>
          <text class="info-value">{{ task.farmerName }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">??</text>
          <text class="info-value">{{ task.village }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">??</text>
          <text class="info-value info-value--wrap">{{ task.address }}</text>
        </view>
        <view class="info-row info-row--phone" @click="callPhone">
          <text class="info-label">??</text>
          <view class="phone-wrap">
            <text class="info-value">{{ task.phone }}</text>
            <u-icon name="phone-fill" :color="PRIMARY_COLOR" size="18" />
          </view>
        </view>
        <view v-if="task.photoUrls.length" class="photo-grid">
          <u-image
            v-for="(url, index) in task.photoUrls"
            :key="`${url}-${index}`"
            :src="url"
            width="160rpx"
            height="120rpx"
            radius="12"
            mode="aspectFill"
            @click="previewPhotos(index)"
          />
        </view>
      </GlassCard>

      <GlassCard :padding="0" class="map-card">
        <map
          v-if="!mapError"
          class="map-view"
          :latitude="task.latitude"
          :longitude="task.longitude"
          :markers="markers"
          :scale="15"
          :enable-zoom="true"
          :enable-scroll="true"
          @error="onMapError"
        />
        <view v-else class="map-fallback">
          <u-icon name="map" :color="PRIMARY_COLOR" size="40" />
          <text class="map-coord">GCJ-02: {{ task.latitude }}, {{ task.longitude }}</text>
        </view>
      </GlassCard>
    </view>

    <view v-if="task" class="bottom-bar">
      <view class="btn-row">
        <view class="grad-btn grad-btn--phone btn-scale" @click="callPhone">
          <u-icon name="phone-fill" color="#fff" size="18" />
          <text>????</text>
        </view>
        <view class="grad-btn grad-btn--map btn-scale" @click="openNavigation">
          <u-icon name="map-fill" color="#fff" size="18" />
          <text>????</text>
        </view>
      </view>
      <view
        v-if="isCompleted"
        class="grad-btn grad-btn--primary btn-scale full-btn"
        @click="goReport"
      >
        <text>????</text>
      </view>
      <view
        v-else-if="isCheckedIn"
        class="grad-btn grad-btn--primary btn-scale full-btn"
        @click="goReport"
      >
        <text>????</text>
      </view>
      <view v-else class="grad-btn grad-btn--primary btn-scale full-btn" @click="goCheckin">
        <text>????</text>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
@import "@/styles/theme.scss";

.page {
  @include page-container;
  padding-bottom: calc(280rpx + env(safe-area-inset-bottom));
}

.content {
  padding: 24rpx;
}

.steps-card,
.info-card,
.map-card {
  margin-bottom: 24rpx;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12rpx 0;
  border-bottom: 1rpx solid $theme-border;

  &:last-of-type {
    border-bottom: none;
  }
}

.info-row--phone:active {
  opacity: 0.8;
}

.info-label {
  font-size: 26rpx;
  color: $theme-text-muted;
  flex-shrink: 0;
  width: 100rpx;
}

.info-value {
  font-size: 28rpx;
  color: $theme-text;
  text-align: right;
  flex: 1;
}

.info-value--wrap {
  line-height: 1.5;
}

.phone-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.photo-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 20rpx;
}

.map-card {
  overflow: hidden;
}

.map-view {
  width: 100%;
  height: 360rpx;
}

.map-fallback {
  height: 360rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  background: #f5f5f5;
}

.map-coord {
  font-size: 24rpx;
  color: $theme-text-muted;
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20rpx 24rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  border-top: 1rpx solid $theme-border;
}

.btn-row {
  display: flex;
  gap: 16rpx;
  margin-bottom: 12rpx;
}

.grad-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  height: 80rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
}

.grad-btn--phone {
  @include solid-btn-outline;
  color: $theme-text;
  border-color: $theme-border;
}

.grad-btn--map {
  @include solid-btn-outline;
}

.grad-btn--primary {
  @include solid-btn;
  color: #fff;
}

.full-btn {
  width: 100%;
}
</style>
