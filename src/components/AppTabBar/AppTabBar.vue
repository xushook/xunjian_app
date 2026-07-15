<script setup lang="ts">
import { PRIMARY_COLOR } from "@/constants/theme";
import { switchTabPage, type TabKey } from "@/constants/theme";

defineProps<{
  current: TabKey;
}>();

const tabs: Array<{
  key: TabKey;
  text: string;
  icon: string;
  activeIcon: string;
}> = [
  { key: "index", text: "首页", icon: "home", activeIcon: "home-fill" },
  { key: "list", text: "任务", icon: "order", activeIcon: "order" },
  { key: "mine", text: "我的", icon: "account", activeIcon: "account-fill" },
];

function onTabClick(key: TabKey): void {
  switchTabPage(key);
}
</script>

<template>
  <view class="app-tabbar">
    <view
      v-for="tab in tabs"
      :key="tab.key"
      class="app-tabbar__item"
      @click="onTabClick(tab.key)"
    >
      <u-icon
        :name="current === tab.key ? tab.activeIcon : tab.icon"
        :color="current === tab.key ? PRIMARY_COLOR : '#999999'"
        size="22"
      />
      <text class="app-tabbar__text" :class="{ 'app-tabbar__text--active': current === tab.key }">
        {{ tab.text }}
      </text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
@import "@/styles/theme.scss";

.app-tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  display: flex;
  height: $tabbar-height;
  padding-bottom: env(safe-area-inset-bottom);
  background: #fff;
  border-top: 1rpx solid $theme-border;
}

.app-tabbar__item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
}

.app-tabbar__text {
  font-size: 20rpx;
  color: $theme-text-muted;
}

.app-tabbar__text--active {
  color: $theme-primary;
}
</style>
