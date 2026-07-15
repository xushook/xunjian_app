<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import { storeToRefs } from "pinia";
import { useTaskStore } from "@/store";
import type { Task } from "@/types/task";
import { calcDistanceMeters, formatDistance } from "@/utils/geo";
import { DistanceTracker } from "@/utils/distanceTracker";
import { getCurrentLocation } from "@/utils/location";
import { openSystemSettings } from "@/utils/permission";
import { NAVBAR_BG, PRIMARY_COLOR } from "@/constants/theme";

interface ToastExpose {
  show: (options: { message: string; type?: string }) => void;
}

const CHECKIN_RADIUS = 50;

const taskStore = useTaskStore();
const { tasks } = storeToRefs(taskStore);

const taskId = ref("");
const distance = ref<number | null>(null);
const locationError = ref("");
const locationDenied = ref(false);
const gpsQualityHint = ref("");
const showAutoModal = ref(false);
const autoPromptShown = ref(false);
const toastRef = ref<ToastExpose | null>(null);

let locationTimer: ReturnType<typeof setInterval> | null = null;
let redirectTimer: ReturnType<typeof setTimeout> | null = null;
const distanceTracker = new DistanceTracker();

const task = computed((): Task | undefined => {
  return tasks.value.find((item) => item.id === taskId.value);
});

const isCheckedIn = computed((): boolean => {
  if (!task.value) return false;
  return ["checked_in", "inspecting", "completed"].includes(task.value.status);
});

const distanceText = computed((): string => {
  if (locationError.value) return locationError.value;
  return formatDistance(distance.value);
});

const distanceMeters = computed(() => distance.value ?? task.value?.mockDistance ?? null);

const progressPercent = computed(() => {
  if (distanceMeters.value == null) return 0;
  return Math.max(0, Math.min(100, Math.round((1 - distanceMeters.value / CHECKIN_RADIUS) * 100)));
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

function afterCheckInSuccess(): void {
  showAutoModal.value = false;
  toastRef.value?.show({ message: "????", type: "success" });
  redirectTimer = setTimeout(() => {
    goInspection();
  }, 1500);
}

async function updateLocation(): Promise<void> {
  if (!task.value) return;

  const result = await getCurrentLocation();
  if (!result.ok || !result.location) {
    locationError.value = result.errorMessage || "GPS ??????????";
    locationDenied.value = result.errorCode === "denied";
    distance.value = task.value.mockDistance ?? null;
    return;
  }

  locationError.value = "";
  locationDenied.value = false;

  const rawMeters = calcDistanceMeters(
    result.location.latitude,
    result.location.longitude,
    task.value.latitude,
    task.value.longitude,
  );

  const evaluation = distanceTracker.evaluate(rawMeters, result.location.accuracy);

  if (evaluation.jumpRejected) {
    gpsQualityHint.value = "??????????????";
  } else if (evaluation.lowAccuracy) {
    gpsQualityHint.value = "???????????????";
  } else {
    gpsQualityHint.value = "";
  }

  distance.value = evaluation.displayMeters;

  if (!isCheckedIn.value && !autoPromptShown.value && evaluation.shouldAutoCheckIn) {
    autoPromptShown.value = true;
    showAutoModal.value = true;
  }
}

function startLocationPolling(): void {
  if (locationTimer) clearInterval(locationTimer);
  updateLocation();
  locationTimer = setInterval(updateLocation, 5000);
}

function doCheckIn(): void {
  if (!taskId.value) return;
  const result = taskStore.checkIn(taskId.value);
  if (result.ok) {
    afterCheckInSuccess();
    return;
  }
  toastRef.value?.show({ message: result.message || "????", type: "warning" });
}

function goInspection(): void {
  const result = taskStore.startInspecting(taskId.value);
  if (!result.ok) {
    toastRef.value?.show({ message: result.message || "??????", type: "warning" });
    return;
  }
  uni.navigateTo({ url: `/pages/task/inspection?taskId=${taskId.value}` });
}

function goBack(): void {
  uni.navigateBack();
}

function openSettings(): void {
  openSystemSettings();
}

onLoad((options) => {
  taskId.value = (options?.taskId as string) || "";
  if (!taskStore.getTaskById(taskId.value)) {
    uni.showToast({ title: "?????", icon: "none" });
    return;
  }
  distance.value = taskStore.getTaskById(taskId.value)?.mockDistance ?? null;
  startLocationPolling();
});

onShow(() => {
  taskStore.reloadFromStorage();
});

onUnmounted(() => {
  if (locationTimer) clearInterval(locationTimer);
  if (redirectTimer) clearTimeout(redirectTimer);
});
</script>

<template>
  <view class="page">
    <u-navbar
      title="????"
      left-icon="arrow-left"
      :auto-back="false"
      fixed
      placeholder
      :bg-color="NAVBAR_BG"
      @left-click="goBack"
    />

    <view v-if="task" class="map-wrap">
      <map
        class="full-map"
        :latitude="task.latitude"
        :longitude="task.longitude"
        :markers="markers"
        :show-location="true"
        :scale="16"
        :enable-zoom="true"
        :enable-scroll="true"
      />

      <GlassCard class="float-card" :padding="28" :radius="12">
        <text class="float-name">{{ task.farmerName }}</text>
        <text class="float-village">{{ task.village }}</text>

        <view v-if="isCheckedIn" class="checked-block">
          <u-icon name="checkmark-circle-fill" :color="PRIMARY_COLOR" size="40" />
          <text class="checked-text">????</text>
          <text class="checked-time">{{ task.checkInTime }}</text>
          <view class="action-btn" @click="goInspection">
            <text>????</text>
          </view>
        </view>

        <template v-else>
          <view class="distance-block">
            <text class="distance-num">{{ distanceText.replace(/[^\d.]/g, "") || "--" }}</text>
            <text class="distance-unit">?</text>
          </view>
          <text class="distance-label">???? {{ distanceText }}</text>
          <u-line-progress
            :percentage="progressPercent"
            height="8"
            :active-color="PRIMARY_COLOR"
            inactive-color="#eeeeee"
            :show-text="false"
          />
          <text v-if="gpsQualityHint" class="gps-warn">{{ gpsQualityHint }}</text>
          <view class="action-btn" @click="doCheckIn">
            <text>????</text>
          </view>
          <u-button
            v-if="locationDenied"
            size="small"
            type="warning"
            text="??????"
            :custom-style="{ marginTop: '16rpx' }"
            @click="openSettings"
          />
        </template>
      </GlassCard>
    </view>

    <u-modal
      :show="showAutoModal"
      title="????"
      content="???? 50 ??????????"
      :show-cancel-button="true"
      confirm-text="????"
      @confirm="doCheckIn"
      @cancel="showAutoModal = false"
      @close="showAutoModal = false"
    />

    <u-toast ref="toastRef" />
  </view>
</template>

<style lang="scss" scoped>
@import "@/styles/theme.scss";

.page {
  height: 100vh;
  overflow: hidden;
  background: $theme-bg;
}

.map-wrap {
  position: relative;
  width: 100%;
  height: 100vh;
}

.full-map {
  width: 100%;
  height: 100%;
}

.float-card {
  position: absolute;
  left: 24rpx;
  right: 24rpx;
  bottom: calc(48rpx + env(safe-area-inset-bottom));
}

.float-name {
  display: block;
  font-size: 36rpx;
  font-weight: 600;
  color: $theme-text;
}

.float-village {
  display: block;
  margin-bottom: 24rpx;
  font-size: 24rpx;
  color: $theme-text-secondary;
}

.distance-block {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8rpx;
  margin-bottom: 8rpx;
}

.distance-num {
  font-size: 64rpx;
  font-weight: 600;
  color: $theme-primary;
  line-height: 1;
}

.distance-unit {
  font-size: 26rpx;
  color: $theme-text-muted;
}

.distance-label {
  display: block;
  text-align: center;
  font-size: 24rpx;
  color: $theme-text-secondary;
  margin-bottom: 12rpx;
}

.gps-warn {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  color: $theme-orange;
  text-align: center;
}

.checked-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.action-btn {
  margin-top: 20rpx;
  height: 80rpx;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  @include solid-btn;
  font-size: 28rpx;
  color: #fff;
}

.checked-text {
  margin-top: 12rpx;
  font-size: 30rpx;
  color: $theme-primary;
  font-weight: 500;
}

.checked-time {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $theme-text-muted;
}
</style>
