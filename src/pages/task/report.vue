<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShareAppMessage, onShow } from "@dcloudio/uni-app";
import { useTaskStore } from "@/store";
import type { ReportData, ReportItemResult } from "@/types/task";
import {
  buildMpSharePayload,
  shareReportApp,
  shareReportH5,
} from "@/utils/share";
import { NAVBAR_BG, PRIMARY_COLOR, switchTabPage } from "@/constants/theme";

interface ToastExpose {
  show: (options: { message: string; type?: string }) => void;
}

const taskStore = useTaskStore();
const taskId = ref("");
const report = ref<ReportData | null>(null);
const toastRef = ref<ToastExpose | null>(null);

const abnormalItems = computed((): ReportItemResult[] => {
  return report.value?.items.filter((item) => item.status === "abnormal") ?? [];
});

function refreshReport(): void {
  report.value = taskStore.getReportData(taskId.value);
}

function copyReport(): void {
  if (!report.value) return;
  uni.setClipboardData({
    data: report.value.reportText,
    success: () => {
      toastRef.value?.show({ message: "???", type: "success" });
    },
  });
}

async function handleAppShare(): Promise<void> {
  if (!report.value) return;
  const ok = await shareReportApp({
    reportText: report.value.reportText,
    taskId: taskId.value,
    farmerName: report.value.farmerName,
  });
  if (!ok) copyReport();
}

async function handleH5Share(): Promise<void> {
  if (!report.value) return;
  const ok = await shareReportH5({
    reportText: report.value.reportText,
    taskId: taskId.value,
    farmerName: report.value.farmerName,
  });
  toastRef.value?.show({
    message: ok ? "?????" : "????",
    type: ok ? "success" : "error",
  });
}

function goHome(): void {
  switchTabPage("index");
}

function goBack(): void {
  uni.navigateBack();
}

onLoad((options) => {
  taskId.value = (options?.taskId as string) || "";
  refreshReport();
  if (!report.value) {
    uni.showToast({ title: "???????", icon: "none" });
  }
});

onShow(() => {
  taskStore.reloadFromStorage();
  refreshReport();
});

// #ifdef MP-WEIXIN
onShareAppMessage(() => {
  if (!report.value) {
    return { title: "????", path: "/pages/index/index" };
  }
  return buildMpSharePayload({
    reportText: report.value.reportText,
    taskId: taskId.value,
    farmerName: report.value.farmerName,
  });
});
// #endif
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

    <view v-if="report" class="content">
      <GlassCard :padding="32" class="report-card">
        <text class="report-title">????</text>

        <u-cell-group :border="false">
          <u-cell title="??" :value="report.farmerName" />
          <u-cell title="??" :value="report.village" />
          <u-cell title="??" :label="report.address" />
          <u-cell title="????" :value="report.checkInTime" />
        </u-cell-group>

        <view class="result-section">
          <text class="section-label">????</text>
          <view v-for="item in report.items" :key="item.itemId" class="result-row">
            <text class="result-name">{{ item.itemName }}</text>
            <text :class="item.status === 'abnormal' ? 'result-bad' : 'result-ok'">
              {{ item.status === "normal" ? "??" : "??" }}
            </text>
          </view>
        </view>

        <u-collapse v-if="abnormalItems.length" :border="false">
          <u-collapse-item
            v-for="item in abnormalItems"
            :key="item.itemId"
            :title="`${item.itemName} - ????`"
            :name="item.itemId"
          >
            <text v-if="item.remark" class="collapse-remark">{{ item.remark }}</text>
            <view v-if="item.photos.length" class="collapse-photos">
              <u-image
                v-for="(photo, idx) in item.photos"
                :key="`${photo}-${idx}`"
                :src="photo"
                width="140rpx"
                height="140rpx"
                radius="8"
                mode="aspectFill"
              />
            </view>
          </u-collapse-item>
        </u-collapse>

        <text v-if="report.abnormalItemNames.length" class="abnormal-summary">
          ????{{ report.abnormalItemNames.join("?") }}
        </text>
      </GlassCard>
    </view>

    <view v-else class="empty-wrap">
      <u-empty text="??????" mode="data" />
    </view>

    <view v-if="report" class="bottom-bar">
      <view class="action-row">
        <view class="icon-btn" @click="copyReport">
          <u-icon name="file-text-fill" :color="PRIMARY_COLOR" size="18" />
          <text>??</text>
        </view>

        <!-- #ifdef MP-WEIXIN -->
        <button class="icon-btn mp-share-btn" open-type="share">
          <u-icon name="share" :color="PRIMARY_COLOR" size="18" />
          <text>??</text>
        </button>
        <!-- #endif -->

        <!-- #ifdef APP-PLUS -->
        <view class="icon-btn" @click="handleAppShare">
          <u-icon name="share" :color="PRIMARY_COLOR" size="18" />
          <text>??</text>
        </view>
        <!-- #endif -->

        <!-- #ifdef H5 -->
        <view class="icon-btn" @click="handleH5Share">
          <u-icon name="share" :color="PRIMARY_COLOR" size="18" />
          <text>??</text>
        </view>
        <!-- #endif -->
      </view>
      <view class="primary-btn" @click="goHome">
        <text>????</text>
      </view>
    </view>

    <u-toast ref="toastRef" />
  </view>
</template>

<style lang="scss" scoped>
@import "@/styles/theme.scss";

.page {
  @include page-container;
  padding-bottom: calc(240rpx + env(safe-area-inset-bottom));
}

.content {
  padding: 24rpx;
}

.report-title {
  display: block;
  text-align: center;
  font-size: 34rpx;
  font-weight: 600;
  color: $theme-text;
  margin-bottom: 24rpx;
}

.result-section {
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid $theme-border;
}

.section-label {
  display: block;
  font-size: 26rpx;
  color: $theme-text-secondary;
  margin-bottom: 12rpx;
}

.result-row {
  display: flex;
  justify-content: space-between;
  padding: 10rpx 0;
}

.result-name {
  font-size: 26rpx;
  color: $theme-text;
}

.result-ok {
  color: $theme-primary;
}

.result-bad {
  color: $theme-danger;
}

.collapse-remark {
  display: block;
  font-size: 24rpx;
  color: $theme-text-secondary;
  margin-bottom: 12rpx;
}

.collapse-photos {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.abnormal-summary {
  display: block;
  margin-top: 20rpx;
  font-size: 26rpx;
  color: $theme-danger;
}

.empty-wrap {
  padding-top: 120rpx;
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

.action-row {
  display: flex;
  gap: 12rpx;
  margin-bottom: 12rpx;
}

.icon-btn {
  flex: 1;
  height: 80rpx;
  border-radius: 8rpx;
  background: $theme-card;
  border: 1rpx solid $theme-border;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  font-size: 28rpx;
  color: $theme-text;
}

.mp-share-btn {
  margin: 0;
  padding: 0;
  line-height: normal;

  &::after {
    border: none;
  }
}

.primary-btn {
  height: 80rpx;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  @include solid-btn;
  font-size: 28rpx;
  color: #fff;
}
</style>
