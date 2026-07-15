<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import { storeToRefs } from "pinia";
import { useTaskStore } from "@/store";
import { DEFAULT_CHECK_ITEMS, INSPECTION_ITEM_ICONS } from "@/types/task";
import type { InspectionItem, InspectionItemStatus, Task } from "@/types/task";
import { chooseImageWithPermission, persistPhotoList } from "@/utils/photo";
import { NAVBAR_BG, PRIMARY_COLOR } from "@/constants/theme";

interface ToastExpose {
  show: (options: { message: string; type?: string }) => void;
}

const taskStore = useTaskStore();
const { tasks } = storeToRefs(taskStore);

const taskId = ref("");
const formItems = ref<InspectionItem[]>([]);
const currentIndex = ref(0);
const submitting = ref(false);
const toastRef = ref<ToastExpose | null>(null);

const totalPages = computed(() => formItems.value.length + 1);

function getItemIcon(itemId: string): string {
  return INSPECTION_ITEM_ICONS[itemId] || "setting";
}

function initFormItems(sourceTask: Task): void {
  if (sourceTask.inspectionData?.length) {
    formItems.value = JSON.parse(JSON.stringify(sourceTask.inspectionData)) as InspectionItem[];
    return;
  }
  formItems.value = JSON.parse(JSON.stringify(DEFAULT_CHECK_ITEMS)) as InspectionItem[];
}

function setStatus(index: number, status: InspectionItemStatus): void {
  const item = formItems.value[index];
  if (!item) return;
  item.status = status;
  if (status === "normal") item.remark = "";
}

function onSwiperChange(event: { detail: { current: number } }): void {
  currentIndex.value = event.detail.current;
}

async function choosePhoto(index: number): Promise<void> {
  const item = formItems.value[index];
  if (!item) return;
  const remain = 3 - item.photos.length;
  if (remain <= 0) {
    toastRef.value?.show({ message: "???? 3 ???", type: "warning" });
    return;
  }

  const result = await chooseImageWithPermission({ count: remain });
  if (!result.ok) {
    if (result.errorMessage && result.errorMessage !== "???") {
      toastRef.value?.show({ message: result.errorMessage, type: "error" });
    }
    return;
  }

  uni.showLoading({ title: "????..." });
  try {
    const savedPaths = await persistPhotoList(result.paths, taskId.value, item.itemId);
    item.photos.push(...savedPaths);
  } catch {
    toastRef.value?.show({ message: "??????", type: "error" });
  } finally {
    uni.hideLoading();
  }
}

function removePhoto(itemIndex: number, photoIndex: number): void {
  formItems.value[itemIndex]?.photos.splice(photoIndex, 1);
}

function validateForm(): boolean {
  for (const item of formItems.value) {
    if (item.status !== "normal" && item.status !== "abnormal") {
      toastRef.value?.show({ message: `???${item.itemName}?????`, type: "warning" });
      return false;
    }
    if (item.status === "abnormal" && !item.remark.trim() && item.photos.length === 0) {
      toastRef.value?.show({ message: `?${item.itemName}??????????`, type: "warning" });
      return false;
    }
  }
  return true;
}

async function submitForm(): Promise<void> {
  if (submitting.value || !validateForm()) return;

  submitting.value = true;
  uni.showLoading({ title: "???..." });

  try {
    const itemsToSubmit = JSON.parse(JSON.stringify(formItems.value)) as InspectionItem[];
    for (const item of itemsToSubmit) {
      item.photos = await persistPhotoList(item.photos, taskId.value, item.itemId);
    }

    const result = taskStore.submitInspection(taskId.value, itemsToSubmit);
    if (!result.ok) {
      toastRef.value?.show({ message: result.message || "????", type: "warning" });
      return;
    }
    uni.navigateTo({ url: `/pages/task/report?taskId=${taskId.value}` });
  } catch {
    toastRef.value?.show({ message: "????????", type: "error" });
  } finally {
    submitting.value = false;
    uni.hideLoading();
  }
}

function goBack(): void {
  uni.navigateBack();
}

onLoad((options) => {
  taskId.value = (options?.taskId as string) || "";
  const found = taskStore.getTaskById(taskId.value);
  if (!found) {
    uni.showToast({ title: "?????", icon: "none" });
    return;
  }
  if (found.status === "checked_in") {
    taskStore.startInspecting(taskId.value);
  } else if (found.status === "completed") {
    uni.redirectTo({ url: `/pages/task/report?taskId=${taskId.value}` });
    return;
  }
  initFormItems(found);
});

onShow(() => {
  taskStore.reloadFromStorage();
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

    <swiper class="swiper" :current="currentIndex" @change="onSwiperChange">
      <swiper-item v-for="(item, index) in formItems" :key="item.itemId">
        <scroll-view scroll-y class="slide-scroll">
          <view class="slide-body">
            <view class="item-icon-wrap">
              <u-icon :name="getItemIcon(item.itemId)" :color="PRIMARY_COLOR" size="48" />
            </view>
            <text class="item-title">{{ item.itemName }}</text>

            <view class="status-btns">
              <view
                class="status-btn status-btn--normal"
                :class="{ 'status-btn--active': item.status === 'normal' }"
                @click="setStatus(index, 'normal')"
              >
                <text>??</text>
              </view>
              <view
                class="status-btn status-btn--abnormal"
                :class="{ 'status-btn--active': item.status === 'abnormal' }"
                @click="setStatus(index, 'abnormal')"
              >
                <text>??</text>
              </view>
            </view>

            <view v-if="item.status === 'abnormal'" class="abnormal-panel">
              <u-textarea v-model="item.remark" placeholder="???????" maxlength="200" count />
              <view class="photo-row">
                <view
                  v-for="(photo, photoIndex) in item.photos"
                  :key="`${photo}-${photoIndex}`"
                  class="photo-item"
                >
                  <u-image :src="photo" width="140rpx" height="140rpx" radius="12" mode="aspectFill" />
                  <view class="photo-del" @click="removePhoto(index, photoIndex)">
                    <u-icon name="close-circle-fill" size="18" color="#fa5151" />
                  </view>
                </view>
                <view v-if="item.photos.length < 3" class="photo-add" @click="choosePhoto(index)">
                  <u-icon name="camera-fill" size="28" :color="PRIMARY_COLOR" />
                </view>
              </view>
            </view>
          </view>
        </scroll-view>
      </swiper-item>

      <swiper-item>
        <scroll-view scroll-y class="slide-scroll">
          <view class="slide-body">
            <text class="item-title">????</text>
            <GlassCard v-for="item in formItems" :key="item.itemId" :padding="24" class="summary-card">
              <view class="summary-row">
                <text class="summary-name">{{ item.itemName }}</text>
                <text
                  class="summary-status"
                  :class="item.status === 'abnormal' ? 'summary-status--bad' : 'summary-status--ok'"
                >
                  {{ item.status === "normal" ? "??" : item.status === "abnormal" ? "??" : "??" }}
                </text>
              </view>
            </GlassCard>
            <view class="submit-btn" @click="submitForm">
              <text>{{ submitting ? "???..." : "???????" }}</text>
            </view>
          </view>
        </scroll-view>
      </swiper-item>
    </swiper>

    <view class="dots">
      <view
        v-for="(_, index) in totalPages"
        :key="index"
        class="dot"
        :class="{ 'dot--active': index === currentIndex }"
      />
    </view>

    <u-toast ref="toastRef" />
  </view>
</template>

<style lang="scss" scoped>
@import "@/styles/theme.scss";

.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: $theme-bg;
}

.swiper {
  flex: 1;
  height: 0;
}

.slide-scroll {
  height: 100%;
}

.slide-body {
  padding: 32rpx 24rpx 120rpx;
}

.item-icon-wrap {
  width: 100rpx;
  height: 100rpx;
  margin: 32rpx auto 20rpx;
  border-radius: 50%;
  background: rgba(61, 176, 252, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
}

.item-title {
  display: block;
  text-align: center;
  font-size: 34rpx;
  font-weight: 600;
  color: $theme-text;
  margin-bottom: 32rpx;
}

.status-btns {
  display: flex;
  gap: 16rpx;
  padding: 0 16rpx;
}

.status-btn {
  flex: 1;
  height: 88rpx;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  opacity: 0.5;
  border: 2rpx solid transparent;
}

.status-btn--normal {
  @include solid-btn($theme-primary-dark);
}

.status-btn--abnormal {
  background: $theme-danger;
  color: #fff;
}

.status-btn--active {
  opacity: 1;
  border-color: $theme-primary;
}

.abnormal-panel {
  margin-top: 32rpx;
}

.photo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 20rpx;
}

.photo-item {
  position: relative;
}

.photo-del {
  position: absolute;
  top: -8rpx;
  right: -8rpx;
}

.photo-add {
  width: 140rpx;
  height: 140rpx;
  border: 2rpx dashed $theme-border;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $theme-card;
}

.summary-card {
  margin-bottom: 12rpx;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.summary-name {
  font-size: 28rpx;
  color: $theme-text;
}

.summary-status--ok {
  color: $theme-primary;
}

.summary-status--bad {
  color: $theme-danger;
}

.submit-btn {
  margin-top: 24rpx;
  height: 88rpx;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  @include solid-btn;
  font-size: 30rpx;
  color: #fff;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 12rpx;
  padding: 20rpx 0 calc(20rpx + env(safe-area-inset-bottom));
  background: $theme-bg;
}

.dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: #dddddd;
}

.dot--active {
  width: 28rpx;
  border-radius: 6rpx;
  background: $theme-primary;
}
</style>
