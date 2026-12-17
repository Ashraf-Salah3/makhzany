<script setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { useMoveQuery } from "@/composables/useMoves";
import { useSettingsStore } from "@/stores/settingsStore";
import { dt, fmtQty, MOVE_TYPES, reasonLabel } from "@/utils/helper";
import Loading from "@/components/Loading.vue";

const route = useRoute();
const router = useRouter();
const {
  data: move,
  isPending,
  isError,
  error,
} = useMoveQuery(computed(() => route.params.id));
const { warehouseName, currency, phone, address, taxNumber } =
  storeToRefs(useSettingsStore());

const isSale = computed(
  () => move.value?.type === "out" && move.value?.reason === "sale",
);
const money = (n) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);

const subtotal = computed(
  () =>
    move.value?.subtotal ||
    move.value?.lines.reduce((s, l) => s + l.lineTotal, 0) ||
    0,
);
const heading = computed(() =>
  isSale.value ? "فاتورة بيع" : `إذن ${MOVE_TYPES[move.value?.type] ?? ""}`,
);

const print = () => window.print();
const back = () =>
  window.history.length > 1 ? router.back() : router.push("/moves");
</script>

<template>
  <div class="invoice-page max-w-3xl mx-auto py-6">
    <div class="no-print flex items-center gap-3 mb-4">
      <button class="btn" @click="back">رجوع</button>
      <button class="btn primary" :disabled="!move" @click="print">
        طباعة / حفظ PDF
      </button>
    </div>

    <Loading v-if="isPending" />
    <p v-else-if="isError" class="text-(--bad)" role="alert">
      {{ error?.message || "تعذر تحميل الفاتورة" }}
    </p>

    <article
      v-else
      class="sheet bg-white text-black rounded-xl p-8 shadow-(--shadow)"
    >
      <header
        class="flex justify-between items-start gap-6 pb-4 border-b-2 border-black"
      >
        <div>
          <h1 class="text-2xl!">{{ warehouseName || "مخزني" }}</h1>
          <p v-if="address" class="text-sm">{{ address }}</p>
          <p v-if="phone" class="text-sm" dir="ltr">{{ phone }}</p>
          <p v-if="taxNumber" class="text-sm">
            الرقم الضريبي: <span dir="ltr">{{ taxNumber }}</span>
          </p>
        </div>
        <div class="text-end">
          <h2 class="text-xl!">{{ heading }}</h2>
          <p v-if="move.invoiceNumber" class="font-bold" dir="ltr">
            {{ move.invoiceNumber }}
          </p>
          <p class="text-sm">{{ dt(move.movedAt) }}</p>
        </div>
      </header>

      <section class="py-3 text-sm flex gap-8 flex-wrap">
        <p v-if="move.counterparty">
          <b>{{ move.type === "in" ? "المورد" : "العميل" }}:</b>
          {{ move.counterparty }}
        </p>
        <p><b>السبب:</b> {{ reasonLabel(move.type, move.reason) }}</p>
      </section>

      <table class="w-full text-sm border-collapse">
        <thead>
          <tr class="bg-gray-100 text-start">
            <th class="p-2 text-start">#</th>
            <th class="p-2 text-start">الصنف</th>
            <th class="p-2 text-start">الكمية</th>
            <template v-if="move.type !== 'adjust'">
              <th class="p-2 text-start">السعر</th>
              <th class="p-2 text-start">الإجمالي</th>
            </template>
            <th v-else class="p-2 text-start">الفرق</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(l, i) in move.lines"
            :key="i"
            class="border-b border-gray-300"
          >
            <td class="p-2">{{ i + 1 }}</td>
            <td class="p-2">{{ l.item?.name ?? "صنف محذوف" }}</td>
            <td class="p-2">{{ fmtQty(l.quantity) }} {{ l.item?.unit }}</td>
            <template v-if="move.type !== 'adjust'">
              <td class="p-2" dir="ltr">{{ money(l.unitPrice) }}</td>
              <td class="p-2" dir="ltr">{{ money(l.lineTotal) }}</td>
            </template>
            <td v-else class="p-2" dir="ltr">{{ fmtQty(l.difference) }}</td>
          </tr>
        </tbody>
      </table>

      <section
        v-if="move.type !== 'adjust'"
        class="mt-4 ms-auto w-full max-w-xs text-sm"
      >
        <div class="flex justify-between py-1">
          <span>الإجمالي الفرعي</span
          ><span dir="ltr">{{ money(subtotal) }} {{ currency }}</span>
        </div>
        <template v-if="isSale">
          <div v-if="move.discountAmount > 0" class="flex justify-between py-1">
            <span
              >الخصم<template v-if="move.discountType === 'percent'">
                ({{ fmtQty(move.discountValue) }}%)</template
              ></span
            >
            <span dir="ltr"
              >- {{ money(move.discountAmount) }} {{ currency }}</span
            >
          </div>
          <div v-if="move.taxRate > 0" class="flex justify-between py-1">
            <span>ضريبة ({{ fmtQty(move.taxRate) }}%)</span>
            <span dir="ltr">{{ money(move.taxAmount) }} {{ currency }}</span>
          </div>
        </template>
        <div
          class="flex justify-between py-2 mt-1 border-t-2 border-black font-bold text-base"
        >
          <span>الإجمالي المستحق</span
          ><span dir="ltr">{{ money(move.total) }} {{ currency }}</span>
        </div>
      </section>

      <p v-if="move.note" class="mt-4 text-sm">
        <b>ملاحظات:</b> {{ move.note }}
      </p>
      <footer
        v-if="isSale"
        class="mt-8 pt-3 border-t border-gray-300 text-center text-xs text-gray-600"
      >
        شكرًا لتعاملكم معنا
      </footer>
    </article>
  </div>
</template>

<style>
@media print {
  @page {
    margin: 12mm;
  }
  body {
    background: #fff !important;
    padding: 0 !important;
  }
  .no-print {
    display: none !important;
  }
  .invoice-page {
    max-width: none;
    padding: 0;
  }
  .invoice-page .sheet {
    box-shadow: none;
    border-radius: 0;
    padding: 0;
  }
}
</style>
