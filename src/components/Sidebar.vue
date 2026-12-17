<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import { storeToRefs } from 'pinia'
import { AkArrowUpDown, AkBox, AkDashboard, AkGear, AkPerson, AkPlus, AkSignOut, CoBrandCodesandbox } from '@kalimahapps/vue-icons'
import { routes } from '@/router'
import { useAuthStore } from '@/stores/authStore'
import { useSettingsStore } from '@/stores/settingsStore'

const navRoutes = routes.filter((route) => route.meta?.showInSidebar)
const icons = { dash: AkDashboard, box: AkBox, plus: AkPlus, swap: AkArrowUpDown, gear: AkGear }

const auth = useAuthStore()
const router = useRouter()
const queryClient = useQueryClient()
const { warehouseName } = storeToRefs(useSettingsStore())
const roleLabel = computed(() => (auth.isAdmin ? 'مدير' : 'موظف'))

const logout = async () => {
    auth.clear()
    queryClient.clear()
    await router.replace({ name: 'login' })
}
</script>

<template>
    <!-- سطح المكتب: شريط جانبي -->
    <aside class="hidden lg:flex lg:sticky lg:top-7 self-start flex-col">
        <div class="flex items-center gap-4">
            <span class="w-10 h-10 bg-(--accent) place-items-center grid rounded-xl">
                <CoBrandCodesandbox class="w-6 h-6 text-(--accent-ink)" />
            </span>
            <div class="min-w-0">
                <strong class="block font-(--f-display) text-2xl">مخزني</strong>
                <small class="block truncate">{{ warehouseName || 'إدارة المخزون' }}</small>
            </div>
        </div>

        <nav aria-label="التنقل" class="flex flex-col gap-1 my-4">
            <router-link v-for="r in navRoutes" :key="r.name" :to="r.path"
                class="flex items-center gap-2.5 text-(--ink) rounded-lg py-2.5 px-3 hover:bg-(--surface2) whitespace-nowrap"
                exact-active-class="active">
                <component :is="icons[r.meta.icon] || AkDashboard" />
                <span>{{ r.meta.title }}</span>
            </router-link>
        </nav>

        <div class="flex items-center gap-2 border-t border-(--line) pt-3">
            <span class="w-8 h-8 grid place-items-center rounded-full bg-(--accent-soft) text-(--accent)">
                <AkPerson />
            </span>
            <div class="flex-1 min-w-0">
                <b class="block truncate text-sm">{{ auth.user?.name }}</b>
                <small>{{ roleLabel }}</small>
            </div>
            <button class="btn sm p-1.5" title="تسجيل الخروج" aria-label="تسجيل الخروج" @click="logout">
                <AkSignOut />
            </button>
        </div>
    </aside>

    <!-- الموبايل والتابلت: شريط علوي -->
    <header class="lg:hidden flex items-center gap-3 min-w-0">
        <span class="w-10 h-10 shrink-0 bg-(--accent) place-items-center grid rounded-xl">
            <CoBrandCodesandbox class="w-6 h-6 text-(--accent-ink)" />
        </span>
        <div class="flex-1 min-w-0">
            <strong class="block font-(--f-display) text-xl leading-tight">مخزني</strong>
            <small class="block truncate">{{ warehouseName || 'إدارة المخزون' }}</small>
        </div>
        <div class="flex items-center gap-2 min-w-0">
            <span class="hidden sm:block text-sm truncate max-w-32">{{ auth.user?.name }}</span>
            <button class="btn icon" title="تسجيل الخروج" aria-label="تسجيل الخروج" @click="logout">
                <AkSignOut />
            </button>
        </div>
    </header>

    <!-- الموبايل والتابلت: شريط تنقل سفلي ثابت -->
    <nav aria-label="التنقل" class="bottom-nav lg:hidden">
        <router-link v-for="r in navRoutes" :key="r.name" :to="r.path" class="bottom-nav__link"
            exact-active-class="bottom-nav__link--active">
            <component :is="icons[r.meta.icon] || AkDashboard" class="w-5 h-5" />
            <span>{{ r.meta.title }}</span>
        </router-link>
    </nav>
</template>
