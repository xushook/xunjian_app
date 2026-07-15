<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    radius?: number | string;
    padding?: number | string;
  }>(),
  {
    radius: 16,
    padding: 28,
  },
);

const cardStyle = computed(() => ({
  borderRadius: typeof props.radius === "number" ? `${props.radius}rpx` : props.radius,
  padding: typeof props.padding === "number" ? `${props.padding}rpx` : props.padding,
}));
</script>

<template>
  <view class="glass-card" :style="cardStyle">
    <slot />
  </view>
</template>

<style lang="scss" scoped>
@import "@/styles/theme.scss";

.glass-card {
  @include card-shadow;
}
</style>
