<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import { AkCopy, AkPlus } from "@kalimahapps/vue-icons";
import { useSummaryQuery } from "@/composables/useReports";
import { useMoveModal } from "@/composables/useMoveModal";
import { useSettingsStore } from "@/stores/settingsStore";
import {
  dOnly,
  dt,
  fmt,
  fmtQty,
  MOVE_TYPES,
  reasonLabel,
  TYPE_CLASSES,
} from "@/utils/helper";
import Loading from "@/components/Loading.vue";

const router = useRouter();
const { openMove } = useMoveModal();
const { currency } = storeToRefs(useSettingsStore());
const {
  data: summary,
  isPending,
  isError,
  error,
  refetch,
} = useSummaryQuery(14);

const lowStock = computed(() => summary.value?.lowStockItems ?? []);
const expiring = computed(() => summary.value?.expiringItems ?? []);
const recentMoves = computed(() => summary.value?.recentMoves ?? []);
const byCategory = computed(() =>
  (summary.value?.byCategory ?? []).slice(0, 7),
);
const series = computed(() => summary.value?.movesByDay ?? []);

const seriesMax = computed(() =>
  Math.max(1, ...series.value.flatMap((d) => [d.in, d.out])),
);
const catMax = computed(() =>
  Math.max(1, ...byCategory.value.map((c) => c.costValue)),
);
const alerts = computed(() => lowStock.value.length);

const dayLabel = (day) => day.slice(5).replace("-", "/");

const expiryInfo = (expiry) => {
  const days = Math.ceil((new Date(expiry).getTime() - Date.now()) / 864e5);
  return days < 0
    ? { text: "منتهي الصلاحية", cls: "text-(--bad) bg-(--bad-soft)" }
    : { text: `ينتهي خلال ${days} يوم`, cls: "text-(--warn) bg-(--warn-soft)" };
};

const moveTitle = (move) => {
  const n = move.lines.length;
  const units = move.lines.reduce((sum, l) => sum + l.quantity, 0);
  const first = move.lines[0]?.item?.name ?? "صنف محذوف";
  if (move.type === "adjust") return `جرد ${n} صنف`;
  return `${n === 1 ? first : `${n} أصناف`} · ${fmtQty(units)} وحدة`;
};

const copyReorder = async () => {
  const text = lowStock.value
    .map((it) => `${it.name} — ${fmtQty(it.suggestedOrder)} ${it.unit}`)
    .join("\n");
  try {
    await navigator.clipboard.writeText(text);
    toast.success("تم نسخ قائمة الشراء");
  } catch {
    toast.error("تعذر النسخ، انسخ القائمة يدويًا");
  }
};

const panel =
  "bg-(--surface) border border-(--line) rounded-2xl p-4 shadow-(--shadow)";
const row =
  "flex items-center gap-3 py-2.5 border-b border-(--line) last:border-b-0";
</script>

<template>
  <div class="flex flex-col gap-4.5">
    <Loading v-if="isPending" />

    <div v-else-if="isError" :class="panel" role="alert">
      <p class="text-(--bad) mb-3">
        {{ error?.message || "تعذر تحميل البيانات" }}
      </p>
      <button class="btn" @click="refetch()">إعادة المحاولة</button>
    </div>

    <div
      v-else-if="!summary.totalItems"
      :class="[panel, 'py-9 flex flex-col items-center gap-4 text-center']"
    >
      <h2>المخزون فارغ</h2>
      <p class="max-w-[46ch] text-(--muted)">
        أضف أول صنف لك، أو استورد أصنافك من ملف CSV من صفحة الإعدادات.
      </p>
      <div class="flex items-center gap-3 justify-center">
        <button class="btn primary" @click="router.push('/items/new')">
          <AkPlus /> إضافة أول صنف
        </button>
        <button class="btn" @click="router.push('/settings')">
          استيراد من ملف
        </button>
      </div>
    </div>

    <template v-else>
      <div class="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div :class="panel">
          <div class="text-2xl font-extrabold num">
            {{ fmt(summary.totalCostValue) }} <small>{{ currency }}</small>
          </div>
          <div class="sub">قيمة المخزون بسعر الشراء</div>
        </div>
        <div :class="panel">
          <div class="text-2xl font-extrabold num">
            {{ fmt(summary.totalItems) }}
          </div>
          <div class="sub">
            صنف · {{ fmtQty(summary.totalUnits) }} وحدة في المخزن
          </div>
        </div>
        <div :class="[panel, alerts > 0 ? 'border-(--warn)!' : '']">
          <div
            class="text-2xl font-extrabold num"
            :class="alerts > 0 ? 'text-(--warn)' : ''"
          >
            {{ fmt(alerts) }}
          </div>
          <div class="sub">
            تحتاج إعادة طلب ({{ fmt(summary.outOfStockCount) }} نفدت)
          </div>
        </div>
        <div :class="panel">
          <div class="text-2xl font-extrabold num">
            {{ fmt(summary.todayMoves) }}
          </div>
          <div class="sub">حركة مسجلة اليوم</div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section :class="panel">
          <header
            class="flex items-center justify-between gap-2 mb-2 flex-wrap"
          >
            <h2>تحتاج إعادة طلب</h2>
            <span v-if="lowStock.length" class="flex items-center gap-2">
              <router-link class="btn sm" to="/items">عرض الكل</router-link>
              <button class="btn sm" @click="copyReorder">
                <AkCopy /> نسخ قائمة الشراء
              </button>
            </span>
          </header>
          <p v-if="!lowStock.length" class="sub">كل الأصناف فوق الحد الأدنى.</p>
          <div v-for="it in lowStock.slice(0, 8)" :key="it._id" :class="row">
            <div class="flex-1 min-w-0">
              <b class="block truncate">{{ it.name }}</b>
              <span class="sub"
                >المتبقي {{ fmtQty(it.quantity) }} {{ it.unit }} · الحد الأدنى
                {{ fmtQty(it.minStock) }} · المقترح شراء
                {{ fmtQty(it.suggestedOrder) }}</span
              >
            </div>
            <span
              class="rounded-full px-2 py-0.5 text-xs whitespace-nowrap"
              :class="
                it.quantity <= 0
                  ? 'text-(--bad) bg-(--bad-soft)'
                  : 'text-(--warn) bg-(--warn-soft)'
              "
            >
              {{ it.quantity <= 0 ? "نفد المخزون" : "مخزون منخفض" }}
            </span>
            <button
              class="btn sm text-(--ok) bg-(--ok-soft) border-transparent"
              @click="openMove('in', [it])"
            >
              دخول
            </button>
          </div>
          <p v-if="lowStock.length > 8" class="sub mt-2">
            و {{ lowStock.length - 8 }} أصناف أخرى في صفحة الأصناف.
          </p>
        </section>
        <section :class="panel">
          <header class="flex items-center justify-between gap-2 mb-2">
            <h2>آخر الحركات</h2>
            <button class="btn sm" @click="router.push('/moves')">
              كل الحركات
            </button>
          </header>
          <p v-if="!recentMoves.length" class="sub">لا توجد حركات بعد.</p>
          <div v-for="m in recentMoves.slice(0, 6)" :key="m._id" :class="row">
            <span
              class="rounded-full px-2 py-0.5 text-xs"
              :class="TYPE_CLASSES[m.type]"
              >{{ MOVE_TYPES[m.type] }}</span
            >
            <div class="flex-1 min-w-0">
              <b class="block truncate">{{ moveTitle(m) }}</b>
              <span class="sub"
                >{{ dt(m.movedAt) }} · {{ reasonLabel(m.type, m.reason) }}</span
              >
            </div>
            <span class="num">{{ fmt(m.total) }} {{ currency }}</span>
          </div>
        </section>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section :class="panel">
          <header
            class="flex items-center justify-between gap-2 mb-3 flex-wrap"
          >
            <h2>الدخول والخروج آخر 14 يوم</h2>
            <div class="flex items-center gap-3 text-xs text-(--muted)">
              <span class="flex items-center gap-1"
                ><i class="w-2.5 h-2.5 rounded-sm bg-(--ok)"></i>دخول</span
              >
              <span class="flex items-center gap-1"
                ><i class="w-2.5 h-2.5 rounded-sm bg-(--warn)"></i>خروج</span
              >
            </div>
          </header>
          <div
            class="grid gap-1 items-end h-40"
            :style="{
              gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
            }"
          >
            <div
              v-for="d in series"
              :key="d.day"
              class="flex flex-col items-center justify-end h-full gap-1"
              :title="`${d.day} — دخول ${fmtQty(d.in)} / خروج ${fmtQty(d.out)}`"
            >
              <div class="flex items-end gap-0.5 w-full flex-1">
                <i
                  class="flex-1 rounded-t-sm bg-(--ok) min-h-px"
                  :style="{ height: (d.in / seriesMax) * 100 + '%' }"
                ></i>
                <i
                  class="flex-1 rounded-t-sm bg-(--warn) min-h-px"
                  :style="{ height: (d.out / seriesMax) * 100 + '%' }"
                ></i>
              </div>
              <small class="num text-[10px]">{{ dayLabel(d.day) }}</small>
            </div>
          </div>
          <p class="sub mt-2">الأعمدة بعدد الوحدات (الجرد غير محسوب).</p>
        </section>
        <section :class="panel">
          <header class="mb-3"><h2>قيمة المخزون حسب الفئة</h2></header>
          <div class="flex flex-col gap-2.5">
            <div
              v-for="c in byCategory"
              :key="c.category"
              class="grid grid-cols-[88px_minmax(0,1fr)_auto] sm:grid-cols-[110px_minmax(0,1fr)_auto] items-center gap-3"
            >
              <span class="truncate">{{ c.category }}</span>
              <div class="h-2.5 rounded-full bg-(--surface2) overflow-hidden">
                <i
                  class="block h-full bg-(--accent) rounded-full"
                  :style="{ width: (c.costValue / catMax) * 100 + '%' }"
                ></i>
              </div>
              <span class="num text-sm">{{ fmt(c.costValue) }}</span>
            </div>
          </div>
        </section>
      </div>
      <section v-if="expiring.length" :class="panel">
        <header class="mb-2"><h2>صلاحية تنتهي قريبًا</h2></header>
        <div v-for="it in expiring.slice(0, 6)" :key="it._id" :class="row">
          <div class="flex-1 min-w-0">
            <b class="block truncate">{{ it.name }}</b>
            <span class="sub"
              >{{ fmtQty(it.quantity) }} {{ it.unit }} · ينتهي
              {{ dOnly(it.expiry) }}</span
            >
          </div>
          <span
            class="rounded-full px-2 py-0.5 text-xs"
            :class="expiryInfo(it.expiry).cls"
            >{{ expiryInfo(it.expiry).text }}</span
          >
          <button
            class="btn sm text-(--warn) bg-(--warn-soft) border-transparent"
            @click="openMove('out', [it])"
          >
            خروج
          </button>
        </div>
      </section>
    </template>
  </div>
</template>
