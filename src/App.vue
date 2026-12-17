<script setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { AkArrowDown, AkArrowUp, AkPlus } from "@kalimahapps/vue-icons";
import "vue-sonner/style.css";
import { Toaster } from "vue-sonner";
import Sidebar from "./components/Sidebar.vue";
import MoveModal from "./components/MoveModal.vue";
import { useAuthStore } from "./stores/authStore";
import { useMoveModal } from "./composables/useMoveModal";

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { isOpen, mode, initialValues, openMove } = useMoveModal();

const openItem = () => router.push("/items/new");

const showChrome = computed(
  () => auth.isAuthenticated && !route.meta.hideChrome,
);
</script>

<template>
  <Toaster richColors position="top-center" theme="dark" />

  <div
    v-if="showChrome"
    class="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[232px_minmax(0,1fr)] gap-4 lg:gap-8 xl:gap-12 max-w-380 mx-auto pt-4 lg:pt-5 pb-(--bottom-nav-space) lg:pb-10"
  >
    <Sidebar />
    <main class="flex flex-col gap-4.5 min-w-0">
      <router-view v-slot="{ Component, route }">
        <div
          v-if="!route.meta.hideActions"
          class="page-head"
        >
          <h1>{{ route.meta.title }}</h1>
          <div class="page-actions">
            <button
              class="btn bg-(--warn-soft) text-(--warn) border-transparent"
              @click="openMove('out')"
            >
              <AkArrowUp /> تسجيل خروج
            </button>
            <button
              class="btn bg-(--ok-soft) text-(--ok) border-transparent"
              @click="openMove('in')"
            >
              <AkArrowDown /> تسجيل دخول
            </button>
            <button
              class="btn bg-(--accent) text-(--accent-ink) border-transparent"
              @click="openItem()"
            >
              <AkPlus /> صنف جديد
            </button>
          </div>
        </div>

        <Transition name="page" mode="out-in">
          <KeepAlive>
            <component :is="Component" :key="route.name" />
          </KeepAlive>
        </Transition>
      </router-view>
    </main>

    <MoveModal
      v-model="isOpen"
      v-model:mode="mode"
      :initial-values="initialValues"
    />
  </div>

  <router-view v-else />
</template>
