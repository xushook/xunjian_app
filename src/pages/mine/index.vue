<script setup lang="ts">
import { ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { useTaskStore } from "@/store";
import { NAVBAR_BG, PRIMARY_COLOR } from "@/constants/theme";

const taskStore = useTaskStore();
const showImportModal = ref(false);
const showClearModal = ref(false);
const importText = ref("");

const appVersion = "1.0.0";

onShow(() => {
  taskStore.reloadFromStorage();
});

function exportData(): void {
  const result = taskStore.exportStorageData();
  if (!result.ok || !result.data) {
    uni.showToast({ title: result.message || "导出失败", icon: "none" });
    return;
  }
  uni.setClipboardData({
    data: result.data,
    success: () => {
      uni.showToast({ title: "已复制，可发送到电脑保存", icon: "success" });
    },
  });
}

function openImportModal(): void {
  importText.value = "";
  showImportModal.value = true;
}

function confirmImport(): void {
  const result = taskStore.importStorageData(importText.value);
  showImportModal.value = false;
  uni.showToast({
    title: result.message || (result.ok ? "导入成功" : "导入失败"),
    icon: result.ok ? "success" : "none",
  });
}

async function importFromClipboard(): Promise<void> {
  uni.getClipboardData({
    success: (res) => {
      importText.value = res.data || "";
      if (!importText.value.trim()) {
        uni.showToast({ title: "剪贴板为空", icon: "none" });
        return;
      }
      confirmImport();
    },
    fail: () => {
      uni.showToast({ title: "读取剪贴板失败", icon: "none" });
    },
  });
}

function confirmClear(): void {
  const result = taskStore.clearStorage();
  showClearModal.value = false;
  uni.showToast({
    title: result.message || (result.ok ? "已清除" : "清除失败"),
    icon: result.ok ? "success" : "none",
  });
}
</script>

<template>
  <view class="page">
    <u-navbar title="我的" :auto-back="false" left-icon="" fixed placeholder :bg-color="NAVBAR_BG" />

    <view class="content">
      <GlassCard :padding="32" class="profile-card">
        <view class="avatar">⚡</view>
        <text class="profile-name">光伏运维员</text>
        <text class="profile-desc">农村户用光伏离线巡检助手</text>
      </GlassCard>

      <GlassCard :padding="0" class="menu-card">
        <view class="menu-title">数据管理</view>
        <u-cell-group :border="false">
          <u-cell title="导出全部数据" is-link clickable @click="exportData">
            <template #icon>
              <u-icon name="download" :color="PRIMARY_COLOR" size="20" />
            </template>
          </u-cell>
          <u-cell title="导入数据" is-link clickable @click="openImportModal">
            <template #icon>
              <u-icon name="upload" :color="PRIMARY_COLOR" size="20" />
            </template>
          </u-cell>
          <u-cell title="清除所有数据" is-link clickable @click="showClearModal = true">
            <template #icon>
              <u-icon name="trash" color="#fa5151" size="20" />
            </template>
          </u-cell>
        </u-cell-group>
      </GlassCard>

      <GlassCard :padding="32" class="about-card">
        <text class="about-title">关于本应用</text>
        <text class="about-line">版本：v{{ appVersion }}</text>
        <text class="about-line">面向农村散落户用光伏电站维修员的离线巡检工具，数据全本地存储，无需服务器。</text>
      </GlassCard>
    </view>

    <u-modal
      :show="showImportModal"
      title="导入数据"
      :show-cancel-button="true"
      confirm-text="确认导入"
      @confirm="confirmImport"
      @cancel="showImportModal = false"
      @close="showImportModal = false"
    >
      <view class="import-body">
        <text class="import-tip">粘贴 JSON 或从剪贴板读取</text>
        <u-textarea v-model="importText" placeholder="粘贴备份 JSON..." maxlength="-1" height="180" />
        <u-button size="small" type="primary" text="从剪贴板读取" @click="importFromClipboard" />
      </view>
    </u-modal>

    <u-modal
      :show="showClearModal"
      title="清除所有数据"
      content="此操作不可恢复，将重置为初始 5 条任务，确认继续？"
      :show-cancel-button="true"
      confirm-text="确认清除"
      confirm-color="#fa5151"
      @confirm="confirmClear"
      @cancel="showClearModal = false"
      @close="showClearModal = false"
    />

    <AppTabBar current="mine" />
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

.profile-card {
  text-align: center;
  margin-bottom: 24rpx;
}

.avatar {
  width: 100rpx;
  height: 100rpx;
  margin: 0 auto 16rpx;
  border-radius: 50%;
  background: #f0f8ff;
  border: 1rpx solid $theme-border;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48rpx;
}

.profile-name {
  display: block;
  font-size: 36rpx;
  font-weight: 600;
  color: $theme-text;
}

.profile-desc {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $theme-text-secondary;
}

.menu-card {
  margin-bottom: 24rpx;
  overflow: hidden;
}

.menu-title {
  padding: 24rpx 32rpx 8rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: $theme-text-secondary;
}

.about-card {
  margin-bottom: 24rpx;
}

.about-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: $theme-text;
  margin-bottom: 16rpx;
}

.about-line {
  display: block;
  font-size: 24rpx;
  color: $theme-text-secondary;
  line-height: 1.7;
  margin-bottom: 8rpx;
}

.import-body {
  padding: 16rpx 0;
}

.import-tip {
  display: block;
  font-size: 24rpx;
  color: $theme-text-muted;
  margin-bottom: 16rpx;
}
</style>
