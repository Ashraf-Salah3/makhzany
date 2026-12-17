<script setup>
import { onBeforeUnmount, reactive, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import { AnOutlinedDelete } from "@kalimahapps/vue-icons";
import BaseModal from "@/components/BaseModal.vue";
import { useRouter } from "vue-router";
import { useDeleteMoveMutation, useMovesQuery } from "@/composables/useMoves";
import { useMoveModal } from "@/composables/useMoveModal";
import { useModal } from "@/composables/useModal";
import { useSettingsStore } from "@/stores/settingsStore";
import {
  dt,
  fmt,
  fmtQty,
  MOVE_TYPES,
  reasonLabel,
  TYPE_CLASSES,
} from "@/utils/helper";
import Loading from "@/components/Loading.vue";

const { currency } = storeToRefs(useSettingsStore());
const { openMove } = useMoveModal();
const router = useRouter();

const searchInput = ref("");
const filters = reactive({ search: "", type: "", dateFrom: "", dateTo: "" });
let timer;
watch(searchInput, (value) => {
  clearTimeout(timer);
  timer = setTimeout(() => (filters.search = value.trim()), 300);
});
onBeforeUnmount(() => clearTimeout(timer));

const {
  data: moves,
  isPending,
  isError,
  error,
  refetch,
} = useMovesQuery(filters);
const { mutate: deleteMove, isPending: isDeleting } = useDeleteMoveMutation();

const { isOpen, openModal, closeModal } = useModal();
const selected = ref(null);

const askDelete = (move) => {
  selected.value = move;
  openModal();
};

const confirmDelete = () => {
  if (!selected.value || isDeleting.value) return;
  deleteMove(selected.value._id, {
    onSuccess: () => {
      toast.success("تم حذف الحركة وإرجاع الرصيد");
      closeModal();
      selected.value = null;
    },
    onError: (err) => toast.error(err.message || "فشل حذف الحركة"),
  });
};

const hasFilters = () => Object.values(filters).some(Boolean);
const resetFilters = () => {
  searchInput.value = "";
  Object.assign(filters, { search: "", type: "", dateFrom: "", dateTo: "" });
};

const diffClass = (d) => (d < 0 ? "text-(--bad)" : d > 0 ? "text-(--ok)" : "");
const panel =
  "bg-(--surface) border border-(--line) rounded-2xl p-4 shadow-(--shadow)";
</script>

<template>
  <div class="flex flex-col gap-4.5">
    <section :class="panel">
      <div class="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-end gap-3">
        <input
          v-model="searchInput"
          type="search"
          class="sm:flex-1"
          aria-label="بحث"
          placeholder="بحث بإسم الصنف أو رقم الفاتورة أو العميل/المورد"
        />
        <select v-model="filters.type" class="sm:w-auto!" aria-label="النوع">
          <option value="">كل الأنواع</option>
          <option value="in">دخول</option>
          <option value="out">خروج</option>
          <option value="adjust">جرد</option>
        </select>
        <label class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2"
          ><span class="sub">من</span>
          <input type="date" v-model="filters.dateFrom" class="sm:w-auto!"
        /></label>
        <label class="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2"
          ><span class="sub">إلى</span>
          <input type="date" v-model="filters.dateTo" class="sm:w-auto!"
        /></label>
        <button
          v-if="hasFilters()"
          class="btn col-span-2 sm:col-auto"
          @click="resetFilters"
        >
          مسح الفلاتر
        </button>
        <button class="btn col-span-2 sm:col-auto" @click="openMove('adjust')">
          تسجيل جرد
        </button>
      </div>
    </section>

    <Loading v-if="isPending" />

    <div v-else-if="isError" :class="panel" role="alert">
      <p class="text-(--bad) mb-3">
        {{ error?.message || "تعذر تحميل الحركات" }}
      </p>
      <button class="btn" @click="refetch()">إعادة المحاولة</button>
    </div>

    <div
      v-else-if="!moves?.length"
      :class="[panel, 'py-9 text-center text-(--muted)']"
    >
      {{ hasFilters() ? "لا توجد حركات مطابقة." : "لا توجد حركات بعد." }}
    </div>

    <template v-else>
      <p class="sub">{{ moves.length }} حركة</p>

      <article v-for="m in moves" :key="m._id" :class="panel">
        <header class="flex items-center gap-3 flex-wrap">
          <span
            class="rounded-full px-2.5 py-0.5 text-xs font-bold"
            :class="TYPE_CLASSES[m.type]"
            >{{ MOVE_TYPES[m.type] }}</span
          >
          <b>{{ reasonLabel(m.type, m.reason) }}</b>
          <span class="sub">{{ dt(m.movedAt) }}</span>
          <span v-if="m.invoiceNumber" class="sub mono"
            >#{{ m.invoiceNumber }}</span
          >
          <span v-if="m.counterparty" class="sub">· {{ m.counterparty }}</span>
          <span class="flex-1 max-sm:hidden"></span>
          <div
            class="flex items-center gap-2 max-sm:w-full max-sm:justify-between"
          >
            <span v-if="m.type !== 'adjust'" class="font-bold num"
              >{{ fmt(m.total) }} {{ currency }}</span
            >
            <button
              v-if="m.type !== 'adjust'"
              class="btn sm"
              @click="router.push(`/invoice/${m._id}`)"
            >
              {{
                m.type === "out" && m.reason === "sale"
                  ? "طباعة الفاتورة"
                  : "طباعة"
              }}
            </button>
            <button
              class="btn sm p-1.5 w-8.5 h-8.5 text-(--bad) border-(--bad)"
              title="حذف الحركة"
              aria-label="حذف الحركة"
              @click="askDelete(m)"
            >
              <AnOutlinedDelete />
            </button>
          </div>
        </header>

        <div class="mt-3 flex flex-col">
          <div
            v-for="(l, i) in m.lines"
            :key="i"
            class="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-1.5 border-t border-(--line) text-sm"
          >
            <span
              class="w-full sm:w-auto sm:flex-1 min-w-0 wrap-break-word sm:truncate"
            >
              {{ l.item?.name ?? "صنف محذوف" }}
              <span v-if="l.item?.sku" class="sub mono">{{ l.item.sku }}</span>
            </span>
            <span class="num sub max-sm:me-auto"
              >{{ fmtQty(l.previousQuantity) }} ←
              {{ fmtQty(l.newQuantity) }}</span
            >
            <b
              class="num w-20 text-end"
              :class="diffClass(l.difference)"
              dir="ltr"
            >
              {{ l.difference > 0 ? "+" : "" }}{{ fmtQty(l.difference) }}
              {{ l.item?.unit }}
            </b>
          </div>
        </div>
        <p v-if="m.discountAmount > 0 || m.taxAmount > 0" class="sub mt-2">
          <template v-if="m.discountAmount > 0"
            >خصم {{ fmt(m.discountAmount) }} {{ currency }}</template
          >
          <template v-if="m.discountAmount > 0 && m.taxAmount > 0">
            ·
          </template>
          <template v-if="m.taxAmount > 0"
            >ضريبة {{ fmt(m.taxAmount) }} {{ currency }}</template
          >
        </p>
        <p v-if="m.note" class="sub mt-2">ملاحظة: {{ m.note }}</p>
      </article>
    </template>

    <BaseModal v-model="isOpen" title="حذف الحركة" @close="closeModal">
      <p class="mb-2 font-bold">
        ستُحذف حركة "{{ selected ? MOVE_TYPES[selected.type] : "" }}" وسيعود
        رصيد الأصناف إلى ما كان عليه قبلها.
      </p>
      <p class="sub">
        إذا أصبح الرصيد بالسالب (بسبب حركات لاحقة) سيُرفض الحذف.
      </p>
      <div class="flex justify-end gap-3 mt-4">
        <button
          class="btn text-(--bad) border-(--bad)"
          :disabled="isDeleting"
          @click="confirmDelete"
        >
          {{ isDeleting ? "جاري الحذف..." : "حذف" }}
        </button>
        <button class="btn" @click="closeModal">إلغاء</button>
      </div>
    </BaseModal>
  </div>
</template>
