<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";

onLaunch(() => {
  console.log("App Launch");
});
onShow(() => {
  console.log("App Show");
});
onHide(() => {
  console.log("App Hide");
});
</script>

<style lang="scss">
@import "uview-plus/index.scss";

page {
  background: #f5f5f5;
  min-height: 100vh;
  color: #333333;
}

view,
text {
  box-sizing: border-box;
}

.u-navbar__content {
  background: #3db0fc !important;
}

.u-navbar__content__title {
  color: #ffffff !important;
}

.u-navbar__content__left .u-icon {
  color: #ffffff !important;
}

.u-tabs__wrapper__nav__item--active .u-tabs__wrapper__nav__item__text {
  color: #3db0fc !important;
}

.u-dropdown__menu__item__text {
  color: #333333 !important;
}

.u-cell__title-text {
  color: #333333 !important;
}

.u-cell__value {
  color: #666666 !important;
}

.u-cell__label {
  color: #999999 !important;
}

.u-empty__text {
  color: #999999 !important;
}

.fade-in {
  animation: fade-in 0.2s ease;
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
