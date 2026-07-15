import { createSSRApp } from "vue";
import { createPinia } from "pinia";
import uviewPlus from "uview-plus";
import GlassCard from "@/components/GlassCard/GlassCard.vue";
import AppTabBar from "@/components/AppTabBar/AppTabBar.vue";
import App from "./App.vue";

export function createApp() {
  const app = createSSRApp(App);
  const pinia = createPinia();

  app.use(pinia);
  app.use(uviewPlus);
  app.component("GlassCard", GlassCard);
  app.component("AppTabBar", AppTabBar);

  return {
    app,
    pinia,
  };
}
