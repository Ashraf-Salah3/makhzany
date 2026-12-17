import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/authStore";
import Login from "@/views/Login.vue";
import Dashboard from "@/views/Dashboard.vue";
import ItemsList from "@/views/items/ItemsList.vue";
import AddItem from "@/views/items/AddItem.vue";
import EditItem from "@/views/items/EditItem.vue";
import Moves from "@/views/Moves.vue";
import Settings from "@/views/Settings.vue";
import Invoice from "@/views/Invoice.vue";
export const routes = [
  {
    path: "/login",
    name: "login",
    component: Login,
    meta: {
      title: "تسجيل الدخول",
      public: true,
      hideActions: true,
      hideChrome: true,
    },
  },
  {
    path: "/",
    name: "dashboard",
    component: Dashboard,
    meta: { title: "لوحة التحكم", icon: "dash", showInSidebar: true },
  },
  {
    path: "/items",
    name: "items",
    component: ItemsList,
    meta: { title: "الأصناف", icon: "box", showInSidebar: true },
  },
  {
    path: "/items/new",
    name: "item-new",
    component: AddItem,
    meta: {
      title: "إضافة صنف",
      icon: "plus",
      hideActions: true,
      showInSidebar: true,
    },
  },
  {
    path: "/items/:id",
    name: "item-edit",
    component: EditItem,
    meta: { title: "تعديل صنف", hideActions: true, showInSidebar: false },
  },
  {
    path: "/moves",
    name: "moves",
    component: Moves,
    meta: { title: "الحركات", icon: "swap", showInSidebar: true },
  },
  {
    path: "/invoice/:id",
    name: "invoice",
    component: Invoice,
    meta: { title: "فاتورة", hideActions: true, hideChrome: true },
  },
  {
    path: "/settings",
    name: "settings",
    component: Settings,
    meta: { title: "الإعدادات", icon: "gear", showInSidebar: true },
  },
  { path: "/:pathMatch(.*)*", redirect: "/" },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.init();

  if (to.meta.public) {
    return auth.isAuthenticated && to.name === "login"
      ? { name: "dashboard" }
      : true;
  }

  if (!auth.isAuthenticated) {
    return {
      name: "login",
      query: to.fullPath !== "/" ? { redirect: to.fullPath } : {},
    };
  }
});

router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} | مخزني`
    : "مخزني | إدارة المخزون";
});

export default router;
