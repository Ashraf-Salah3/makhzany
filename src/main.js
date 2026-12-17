import { createApp } from "vue";
import { createPinia } from "pinia";

import App from "./App.vue";
import router from "./router";

import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";

import { createVuetify } from "vuetify";

import { VDataTable, VDataTableServer } from "vuetify/components/VDataTable";
import { ar } from "vuetify/locale";
import "@mdi/font/css/materialdesignicons.css";
import { vFocus } from "./directives/focus";
import { useAuthStore } from "./stores/authStore";

import "./style.css";

const app = createApp(App);
const pinia = createPinia();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
const vuetify = createVuetify({
  components: { VDataTable, VDataTableServer },
  locale: {
    locale: "ar",
    fallback: "ar",
    messages: { ar },
    rtl: { ar: true },
  },
});

app.use(pinia);
app.use(VueQueryPlugin, { queryClient });
app.use(vuetify);
app.directive("focus", vFocus);
app.use(router);

window.addEventListener("auth:logout", () => {
  useAuthStore().clear();
  queryClient.clear();
  if (router.currentRoute.value.name !== "login") {
    router.replace({
      name: "login",
      query: { redirect: router.currentRoute.value.fullPath },
    });
  }
});

app.mount("#app");
