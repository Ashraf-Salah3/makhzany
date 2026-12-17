<script setup>
import { reactive, watch } from "vue";
import { validateForm } from "@/utils/validateItemForm";
import { useCategoriesQuery } from "@/composables/useCategories";
import { useRouter } from "vue-router";
import { toLocalInput } from "@/utils/helper";
import { useSettingsStore } from "@/stores/settingsStore";
import { storeToRefs } from "pinia";
import { useSuppliersQuery } from "@/composables/useSuppliers";

const props = defineProps({
  initialValues: {
    type: Object,
    default: () => ({}),
  },

  mode: {
    type: String,
    default: "create",
    validator: (value) => ["create", "edit"].includes(value),
  },

  isSuccess: {
    type: Boolean,
    default: false,
  },
  isSubmitting: {
    type: Boolean,
    default: false,
  },
});
const { data: suppliers } = useSuppliersQuery();

const emit = defineEmits(["submit"]);

const LOCATION_SHELF = "رف";
const LOCATION_WAREHOUSE = "المخزن";

const router = useRouter();

const settingsStore = useSettingsStore();
const { defaultMinStock } = storeToRefs(settingsStore);

const makeDefaults = () => ({
  name: "",
  sku: "",
  barcode: "",
  category: "",
  unit: "",
  costPrice: 0,
  sellPrice: 0,
  quantity: 0,
  minStock: defaultMinStock.value,
  supplier: "",
  location: "",
  expiry: "",
  notes: "",
  shelfNumber: "",
});

const formValues = reactive(makeDefaults());

const errors = reactive({
  default: "",
  name: "",
  sku: "",
  barcode: "",
  category: "",
  unit: "",
  costPrice: "",
  sellPrice: "",
  quantity: "",
  shelfNumber: "",
  minStock: "",
  supplier: "",
  location: "",
  expiry: "",
  notes: "",
});

const resetForm = () => {
  Object.assign(formValues, makeDefaults());
  clearErrors();
};

const { data: categories } = useCategoriesQuery();

const clearErrors = () => {
  Object.keys(errors).forEach((key) => {
    errors[key] = "";
  });
};

watch(
  () => [props.initialValues, props.mode, props.initialValues._id],
  ([newValues]) => {
    Object.assign(formValues, makeDefaults(), {
      ...newValues,
      expiry: newValues?.expiry ? toLocalInput(newValues.expiry) : "",
    });
    clearErrors();
  },
  { immediate: true },
);
watch(defaultMinStock, (next, prev) => {
  if (props.mode === "create" && formValues.minStock === prev)
    formValues.minStock = next;
});

watch(
  () => props.isSuccess,
  (success) => {
    if (success) {
      resetForm();
    }
  },
);

const handleSubmit = () => {
  if (props.isSubmitting) return;

  const isValid = validateForm({ formValues, errors, clearErrors });
  if (!isValid) {
    return;
  }

  const payload = {
    ...formValues,
    shelfNumber:
      formValues.location === LOCATION_SHELF &&
      formValues.shelfNumber !== "" &&
      formValues.shelfNumber != null
        ? Number(formValues.shelfNumber)
        : null,
    expiry: formValues.expiry
      ? new Date(formValues.expiry).toISOString()
      : null,
  };

  if (props.mode === "edit") delete payload.quantity;
  delete payload._id;
  delete payload.createdAt;
  delete payload.updatedAt;
  delete payload.__v;
  emit("submit", payload);
};

const fmt = (value) => {
  return new Intl.NumberFormat("ar-EG").format(value);
};

</script>

<template>
  <div class="flex flex-col gap-4.5">
    <h1 v-if="mode === 'create'">إضافة صنف جديد</h1>
    <h1 v-else>تعديل الصنف</h1>

    <form
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-label="بيانات الصنف"
      @submit.prevent="handleSubmit"
    >
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label class="sm:col-span-2 flex flex-col gap-1">
          <span>اسم الصنف *</span>
          <input v-focus type="text" v-model.trim="formValues.name" required />
          <span v-if="errors.name" class="text-red-500 text-sm">
            {{ errors.name }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>الكود (SKU) يولد تلقائيًا لو تُرك فارغاً</span>
          <input type="text" v-model.trim="formValues.sku" class="mono" />
          <span v-if="errors.sku" class="text-red-500 text-sm">
            {{ errors.sku }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>الباركود</span>

          <input
            type="text"
            v-model.trim="formValues.barcode"
            class="mono"
            inputmode="numeric"
            autocomplete="off"
            @keydown.enter.prevent
          />

          <small class="text-gray-500">
            اتركه فارغًا ليتم توليده تلقائيًا عند الحفظ، أو امسحه باستخدام
            Barcode Scanner.
          </small>

          <span v-if="errors.barcode" class="text-red-500 text-sm">
            {{ errors.barcode }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>الفئة *</span>
          <select v-model.trim="formValues.category" list="dl-cats" required>
            <option value="" disabled>اختر الفئة</option>
            <option v-for="cat in categories" :key="cat._id" :value="cat.name">
              {{ cat.name }}
            </option>
          </select>
          <span v-if="errors.category" class="text-red-500 text-sm">
            {{ errors.category }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>وحدة القياس *</span>
          <select v-model.trim="formValues.unit" list="dl-units" required>
            <option value="" disabled>اختر وحدة القياس</option>
            <option value="قطعة">قطعة</option>
            <option value="كجم">كجم</option>
            <option value="لتر">لتر</option>
          </select>
          <span v-if="errors.unit" class="text-red-500 text-sm">
            {{ errors.unit }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>سعر الشراء</span>
          <input
            type="number"
            min="0"
            step="any"
            v-model.number="formValues.costPrice"
          />
          <span v-if="errors.costPrice" class="text-red-500 text-sm">
            {{ errors.costPrice }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>سعر البيع</span>
          <input
            type="number"
            min="0"
            step="any"
            v-model.number="formValues.sellPrice"
          />
          <span v-if="errors.sellPrice" class="text-red-500 text-sm">
            {{ errors.sellPrice }}
          </span>
        </label>

        <label v-if="mode === 'create'" class="flex flex-col gap-1">
          <span>الكمية الحالية (رصيد افتتاحي)</span>
          <input
            type="number"
            min="0"
            step="any"
            v-model.number="formValues.quantity"
          />
          <span v-if="errors.quantity" class="text-red-500 text-sm">
            {{ errors.quantity }}
          </span>
        </label>

        <div v-else class="flex flex-col gap-1">
          <span>الكمية الحالية</span>
          <div class="flex items-center gap-2">
            <b class="num">{{ fmt(formValues.quantity) }}</b>
            <small>تتغير بالدخول والخروج والجرد فقط</small>
          </div>
        </div>

        <label class="flex flex-col gap-1">
          <span>الحد الأدنى للتنبيه</span>
          <input
            type="number"
            min="0"
            step="any"
            v-model.number="formValues.minStock"
          />
          <span v-if="errors.minStock" class="text-red-500 text-sm">
            {{ errors.minStock }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>المورد</span>
          <select v-model.trim="formValues.supplier" list="dl-sup">
            <option value="" disabled>اختر المورد</option>
            <option
              v-for="supplier in suppliers || []"
              :key="supplier._id"
              :value="supplier.name"
            >
              {{ supplier.name }}
            </option>
          </select>
          <span v-if="errors.supplier" class="text-red-500 text-sm">
            {{ errors.supplier }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>مكان التخزين (رف / مخزن)</span>
          <select v-model.trim="formValues.location" list="dl-loc">
            <option value="" disabled>اختر مكان التخزين</option>
            <option :value="LOCATION_SHELF">{{ LOCATION_SHELF }}</option>

            <option :value="LOCATION_WAREHOUSE">{{ LOCATION_WAREHOUSE }}</option>
          </select>
          <label
            class="flex flex-col gap-1"
            v-if="formValues.location === LOCATION_SHELF"
          >
            <span> رقم الرف</span>
            <input
              v-model.number="formValues.shelfNumber"
              type="number"
              min="1"
              step="1"
            />
          </label>

          <span v-if="errors.location" class="text-red-500 text-sm">
            {{ errors.location }}
          </span>
        </label>

        <label class="flex flex-col gap-1">
          <span>تاريخ الانتهاء (اختياري)</span>
          <input
            v-model="formValues.expiry"
            type="datetime-local"
            dir="ltr"
            lang="en-US"
            class="mono"
          />
          <span v-if="errors.expiry" class="text-red-500 text-sm">
            {{ errors.expiry }}
          </span>
        </label>

        <label class="sm:col-span-2 flex flex-col gap-1">
          <span>ملاحظات</span>
          <textarea v-model.trim="formValues.notes" maxlength="500"></textarea>
          <span v-if="errors.notes" class="text-red-500 text-sm">
            {{ errors.notes }}
          </span>
        </label>
      </div>

      <div class="err" v-if="errors.default">
        {{ errors.default }}
      </div>

      <footer class="mt-4 flex items-center gap-4">
        <button
          type="submit"
          :disabled="isSubmitting"
          class="btn bg-(--accent) text-(--accent-ink) border-transparent"
        >
          {{ isSubmitting ? "جاري الحفظ..." : "حفظ" }}
        </button>
        <button
          type="button"
          class="btn border-(--bad) text-(--bad)"
          @click="router.push('/items')"
        >
          إلغاء
        </button>
      </footer>
    </form>
  </div>
</template>
