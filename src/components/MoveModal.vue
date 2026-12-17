<script setup>
import { computed, reactive, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { useRouter } from "vue-router";
import { AnOutlinedClose } from "@kalimahapps/vue-icons";
import BaseModal from "./BaseModal.vue";
import { useItemsQuery } from "@/composables/useItems.js";
import { useCreateMoveMutation } from "@/composables/useMoves.js";
import { useSettingsStore } from "@/stores/settingsStore";
import { storeToRefs } from "pinia";
import { fmt, fmtQty, MOVE_REASONS, r3, toLocalInput } from "@/utils/helper";
import { useSuppliersQuery } from "@/composables/useSuppliers";

const isOpen = defineModel({ type: Boolean, default: false });
const mode = defineModel("mode", { type: String, default: "out" });

const props = defineProps({
  initialValues: {
    type: Object,
    default: () => ({}),
  },
});

const router = useRouter();
const { currency, taxRate: defaultTaxRate } = storeToRefs(useSettingsStore());
const { mutate: createMove, isPending } = useCreateMoveMutation();
const { data: suppliers } = useSuppliersQuery();

const search = ref("");
const { data: itemsData } = useItemsQuery(
  computed(() => ({ search: search.value.trim() })),
  { enabled: computed(() => isOpen.value && !!search.value.trim()) },
);
const suggestions = computed(() =>
  search.value.trim() ? itemsData.value || [] : [],
);

const modes = [
  { value: "in", label: "دخول" },
  { value: "out", label: "خروج" },
  { value: "adjust", label: "جرد" },
];

const descriptions = {
  in: "دخول: شراء أو مرتجع. تُضاف الكميات للمخزون ويتحدث سعر الشراء بآخر سعر تدخله.",
  out: "خروج: بيع أو استهلاك أو تالف. تُخصم الكميات من المخزون تلقائيًا ولا يُسمح بالخروج بأكثر من المتاح.",
  adjust:
    "جرد: اكتب الكمية الفعلية الموجودة على الرف، وسيعدل النظام الرصيد ويسجل الفرق.",
};

const reasons = computed(() => Object.entries(MOVE_REASONS[mode.value] || {}));
const firstReason = (m) => Object.keys(MOVE_REASONS[m])[0];

const createDefaultValues = () => ({
  reason: firstReason(mode.value),
  date: toLocalInput(Date.now()),
  invoiceNumber: "",
  counterparty: "",
  lines: [],
  note: "",
  discountType: "amount",
  discountValue: 0,
  taxRate: Number(defaultTaxRate.value) || 0,
});
const form = reactive(createDefaultValues());

const defaultPrice = (line, m) =>
  m === "out" ? line.sellPrice : line.costPrice;

const toLine = (item) => ({
  id: item._id,
  name: item.name,
  unit: item.unit,
  available: Number(item.quantity) || 0,
  quantity: mode.value === "adjust" ? Number(item.quantity) || 0 : 1,
  costPrice: Number(item.costPrice) || 0,
  sellPrice: Number(item.sellPrice) || 0,
  price: defaultPrice(
    { costPrice: item.costPrice, sellPrice: item.sellPrice },
    mode.value,
  ),
});

const resetForm = () => {
  search.value = "";
  Object.assign(form, createDefaultValues(), {
    lines: (props.initialValues?.items || []).map(toLine),
  });
};

watch(
  isOpen,
  (open) => {
    if (open) resetForm();
  },
  { immediate: true },
);

watch(mode, (m) => {
  form.reason = firstReason(m);
  form.lines.forEach((line) => {
    line.price = defaultPrice(line, m);
    line.quantity = m === "adjust" ? line.available : 1;
  });
});

const addLine = (item) => {
  const existing = form.lines.find((line) => line.id === item._id);
  if (!existing) {
    form.lines.push(toLine(item));
  } else if (mode.value !== "adjust") {
    existing.quantity = r3(Number(existing.quantity || 0) + 1);
  }
  search.value = "";
};

const addFromSearch = () => {
  const q = search.value.trim().toLowerCase();
  const list = suggestions.value;
  const exact = list.find((p) => p.sku?.toLowerCase() === q || p.barcode === q);
  const item = exact || (list.length === 1 ? list[0] : null);
  if (item) addLine(item);
};

const removeLine = (index) => form.lines.splice(index, 1);

const exceedsStock = (line) =>
  mode.value === "out" && Number(line.quantity) > line.available;
const lineTotal = (line) =>
  r3(Number(line.quantity || 0) * Number(line.price || 0));
const diff = (line) => r3(Number(line.quantity || 0) - line.available);

const subtotal = computed(() =>
  r3(
    form.lines.reduce(
      (sum, line) =>
        sum +
        (mode.value === "adjust"
          ? diff(line) * line.costPrice
          : lineTotal(line)),
      0,
    ),
  ),
);

const isSale = computed(() => mode.value === "out" && form.reason === "sale");

const discountAmount = computed(() => {
  if (!isSale.value) return 0;
  const v = Math.max(Number(form.discountValue) || 0, 0);
  return r3(
    form.discountType === "percent"
      ? (subtotal.value * Math.min(v, 100)) / 100
      : v,
  );
});
const taxAmount = computed(() =>
  isSale.value
    ? r3(
        ((subtotal.value - discountAmount.value) *
          (Number(form.taxRate) || 0)) /
          100,
      )
    : 0,
);
const total = computed(() =>
  isSale.value
    ? r3(subtotal.value - discountAmount.value + taxAmount.value)
    : subtotal.value,
);

const title = computed(() => modes.find((m) => m.value === mode.value)?.label);

const validate = () => {
  if (!form.lines.length) return "أضف صنفًا واحدًا على الأقل";
  if (!form.date || Number.isNaN(new Date(form.date).getTime()))
    return "التاريخ غير صالح";
  for (const line of form.lines) {
    const q = Number(line.quantity);
    if (!Number.isFinite(q) || q < 0 || (mode.value !== "adjust" && q === 0))
      return `كمية غير صالحة للصنف "${line.name}"`;
    if (exceedsStock(line))
      return `الكمية أكبر من المتاح للصنف "${line.name}" (${fmtQty(line.available)})`;
    if (
      mode.value !== "adjust" &&
      line.price !== "" &&
      !(Number(line.price) >= 0)
    )
      return `سعر غير صالح للصنف "${line.name}"`;
  }
  if (isSale.value) {
    const v = Number(form.discountValue) || 0;
    if (v < 0) return "الخصم لا يمكن أن يكون سالبًا";
    if (form.discountType === "percent" && v > 100)
      return "نسبة الخصم لا تزيد عن 100%";
    if (discountAmount.value > subtotal.value)
      return "الخصم أكبر من إجمالي الفاتورة";
    const t = Number(form.taxRate) || 0;
    if (t < 0 || t > 100) return "نسبة الضريبة يجب أن تكون بين 0 و 100";
  }
  return "";
};

const submit = () => {
  if (isPending.value) return;
  const error = validate();
  if (error) return toast.error(error);

  const payload = {
    type: mode.value,
    reason: form.reason,
    invoiceNumber: form.invoiceNumber,
    counterparty: form.counterparty,
    note: form.note,
    movedAt: new Date(form.date).toISOString(),
    ...(isSale.value
      ? {
          discountType: form.discountType,
          discountValue: Number(form.discountValue) || 0,
          taxRate: Number(form.taxRate) || 0,
        }
      : {}),
    lines: form.lines.map((line) => ({
      itemId: line.id,
      quantity: Number(line.quantity),
      ...(mode.value !== "adjust" && line.price !== ""
        ? { unitPrice: Number(line.price) }
        : {}),
    })),
  };

  createMove(payload, {
    onSuccess: (move) => {
      if (move?.reason === "sale" && move?.type === "out") {
        toast.success(`تم تسجيل البيع — فاتورة ${move.invoiceNumber}`, {
          action: {
            label: "طباعة الفاتورة",
            onClick: () => router.push(`/invoice/${move._id}`),
          },
          duration: 10000,
        });
      } else {
        toast.success(
          mode.value === "adjust" ? "تم اعتماد الجرد" : "تم تسجيل الحركة بنجاح",
        );
      }
      isOpen.value = false;
    },
    onError: (err) => toast.error(err.message || "فشل تسجيل الحركة"),
  });
};

const submitLabel = computed(() => {
  if (isPending.value) return "جاري الحفظ...";
  return {
    out: "تسجيل الخروج وخصم الكمية",
    in: "تسجيل الدخول وإضافة الكمية",
    adjust: "اعتماد الجرد",
  }[mode.value];
});
const isPurchase = computed(
  () => mode.value === "in" && form.reason === "purchase",
);

const counterpartyLabel = computed(() =>
  isPurchase.value ? "المورد (اختياري)" : "العميل / الجهة (اختياري)",
);

watch(
  () => form.reason,
  () => {
    form.counterparty = "";
  },
);
</script>

<template>
  <BaseModal v-model="isOpen" :title="title" class="max-w-3xl!">
    <header>
      <div
        class="inline-flex max-w-full border border-(--line) rounded-[10px] overflow-hidden"
      >
        <button
          v-for="m in modes"
          :key="m.value"
          type="button"
          class="py-2 px-3 sm:px-3.5 border-l border-(--line) font-medium text-sm sm:text-base"
          :class="{ 'bg-(--accent) text-(--accent-ink)': mode === m.value }"
          @click="mode = m.value"
        >
          {{ m.label }}
        </button>
      </div>

      <p class="my-3 text-xs">{{ descriptions[mode] }}</p>
    </header>

    <form @submit.prevent="submit">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
        <label class="flex flex-col gap-1">
          <span>السبب</span>
          <select v-model="form.reason" required :disabled="mode === 'adjust'">
            <option v-for="[key, label] in reasons" :key="key" :value="key">
              {{ label }}
            </option>
          </select>
        </label>
        <label class="flex flex-col gap-1">
          <span>التاريخ والوقت</span>
          <input
            v-model="form.date"
            type="datetime-local"
            dir="ltr"
            lang="en-US"
            class="mono"
            required
          />
        </label>
        <template v-if="mode !== 'adjust'">
          <label class="flex flex-col gap-1">
            <span>{{
              isSale ? "رقم الفاتورة" : "رقم فاتورة المورد / المرجع (اختياري)"
            }}</span>
            <input
              type="text"
              v-model.trim="form.invoiceNumber"
              class="mono"
              :placeholder="isSale ? 'يُولَّد تلقائيًا لو تركته فارغًا' : ''"
            />
          </label>
          <label class="flex flex-col gap-1">
            <span>{{ counterpartyLabel }}</span>
            <select
              v-if="isPurchase"
              v-model="form.counterparty"
              class="w-full"
            >
              <option value="">-- لا يوجد --</option>
              <option v-for="s in suppliers || []" :key="s._id" :value="s.name">
                {{ s.name }}
              </option>
            </select>
            <input
              v-else
              type="text"
              v-model.trim="form.counterparty"
              placeholder="اسم العميل أو الجهة"
            />
          </label>
        </template>
      </div>

      <div>
        <label class="flex flex-col gap-1">
          <span>أضف صنفًا: اكتب الاسم أو الكود أو امسح الباركود ثم Enter</span>
          <input
            type="text"
            v-model.trim="search"
            class="mono"
            autocomplete="off"
            @keydown.enter.prevent="addFromSearch"
          />
        </label>
        <div
          v-if="search && suggestions.length"
          class="flex flex-col justify-start items-start mt-2 border border-(--line) rounded-lg max-h-56 overflow-y-auto"
        >
          <button
            v-for="item in suggestions"
            :key="item._id"
            type="button"
            class="flex items-center justify-between w-full border-b border-(--line) py-2 px-3 cursor-pointer hover:bg-(--surface2)"
            @click="addLine(item)"
          >
            <span class="flex items-center gap-1">
              <b>{{ item.name }}</b>
              <span class="mono sub">{{ item.sku }}</span>
            </span>
            <small>المتاح {{ fmtQty(item.quantity) }} {{ item.unit }}</small>
          </button>
        </div>
        <p v-else-if="search" class="sub mt-2">لا توجد أصناف مطابقة.</p>
      </div>

      <div v-if="!form.lines.length" class="sub mt-4">لم تضف أصناف بعد.</div>
      <div v-else class="mt-4 flex flex-col gap-2">
        <div
          v-for="(line, index) in form.lines"
          :key="line.id"
          class="grid grid-cols-2 sm:grid-cols-[minmax(0,1.6fr)_96px_110px_110px_36px] gap-2 items-end py-2.5 border-b border-(--line)"
        >
          <div
            class="font-bold col-span-2 sm:col-span-1 min-w-0 wrap-break-word"
          >
            {{ line.name }}
            <div class="text-(--muted) text-[.85em]">
              المتاح {{ fmtQty(line.available) }} {{ line.unit }}
            </div>
          </div>

          <label class="flex flex-col gap-1">
            <span>{{ mode === "adjust" ? "الفعلي" : "الكمية" }}</span>
            <input
              type="number"
              v-model="line.quantity"
              class="mono"
              min="0"
              step="any"
              :class="{
                'border-red-500! text-red-600 focus:outline-red-500':
                  exceedsStock(line),
              }"
            />
          </label>

          <label v-if="mode !== 'adjust'" class="flex flex-col gap-1">
            <span>{{ mode === "in" ? "سعر الشراء" : "سعر البيع" }}</span>
            <input
              type="number"
              v-model="line.price"
              class="mono"
              min="0"
              step="any"
            />
          </label>
          <div v-else class="flex flex-col items-center gap-1">
            <span>الفرق</span>
            <p
              class="mono pb-1.5"
              :class="
                diff(line) < 0
                  ? 'text-(--bad)'
                  : diff(line) > 0
                    ? 'text-(--ok)'
                    : ''
              "
              dir="ltr"
            >
              {{ fmtQty(diff(line)) }}
            </p>
          </div>

          <div class="flex flex-col gap-1">
            <span>الإجمالي</span>
            <p class="pb-1.5 num">
              {{
                fmt(
                  mode === "adjust"
                    ? r3(diff(line) * line.costPrice)
                    : lineTotal(line),
                )
              }}
              {{ currency }}
            </p>
          </div>

          <button
            type="button"
            class="btn p-2 w-8.5 h-8.5 justify-self-end"
            aria-label="حذف السطر"
            @click="removeLine(index)"
          >
            <AnOutlinedClose />
          </button>
        </div>
      </div>

      <label class="flex flex-col gap-1 mt-3">
        <span>ملاحظات</span>
        <input type="text" v-model.trim="form.note" />
      </label>

      <div
        v-if="isSale"
        class="grid grid-cols-1 min-[420px]:grid-cols-3 gap-3 mt-3"
      >
        <label class="flex flex-col gap-1">
          <span>الخصم</span>
          <div class="flex gap-2">
            <input
              type="number"
              v-model="form.discountValue"
              min="0"
              step="any"
              class="mono"
            />
            <select
              v-model="form.discountType"
              class="w-24!"
              aria-label="نوع الخصم"
            >
              <option value="amount">{{ currency || "مبلغ" }}</option>
              <option value="percent">%</option>
            </select>
          </div>
        </label>
        <label class="flex flex-col gap-1">
          <span>نسبة الضريبة %</span>
          <input
            type="number"
            v-model="form.taxRate"
            min="0"
            max="100"
            step="any"
            class="mono"
          />
        </label>
      </div>

      <div class="my-3 border-t border-(--line) pt-3 flex flex-col gap-1">
        <template v-if="isSale">
          <p class="flex justify-between">
            <span class="text-(--muted)">الإجمالي الفرعي</span
            ><span class="num">{{ fmt(subtotal) }} {{ currency }}</span>
          </p>
          <p v-if="discountAmount > 0" class="flex justify-between">
            <span class="text-(--muted)">الخصم</span
            ><span class="num">- {{ fmt(discountAmount) }} {{ currency }}</span>
          </p>
          <p v-if="taxAmount > 0" class="flex justify-between">
            <span class="text-(--muted)"
              >الضريبة ({{ Number(form.taxRate) }}%)</span
            ><span class="num">{{ fmt(taxAmount) }} {{ currency }}</span>
          </p>
        </template>
        <div
          class="flex items-center justify-between flex-wrap gap-x-4 gap-y-1 font-bold"
        >
          <p>
            {{
              mode === "adjust"
                ? "قيمة فرق الجرد"
                : isSale
                  ? "الإجمالي المستحق"
                  : "الإجمالي"
            }}: <span class="num">{{ fmt(total) }} {{ currency }}</span>
          </p>
          <p v-if="mode !== 'adjust'" class="text-(--muted)">
            الكميات {{ mode === "in" ? "ستُضاف للمخزون" : "ستُخصم من المخزون" }}
          </p>
        </div>
      </div>

      <div class="flex flex-col-reverse sm:flex-row sm:items-center gap-3 mt-4">
        <button class="btn primary" type="submit" :disabled="isPending">
          {{ submitLabel }}
        </button>
        <button class="btn" type="button" @click="isOpen = false">إلغاء</button>
      </div>
    </form>
  </BaseModal>
</template>
