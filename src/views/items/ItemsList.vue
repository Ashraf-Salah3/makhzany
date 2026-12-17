<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import {
  useItemsPageQuery,
  useDeleteItemMutation,
} from "@/composables/useItems.js";
import {
  AkArrowDown,
  AkArrowUp,
  AnOutlinedDelete,
  ByEdit,
} from "@kalimahapps/vue-icons";
import BaseModal from "../../components/BaseModal.vue";
import { useModal } from "@/composables/useModal.js";
import { toast } from "vue-sonner";
import { useCategoriesQuery } from "@/composables/useCategories";
import { useItemsTable } from "@/composables/useItemsTable.js";
import Pagination from "@/components/Pagination.vue";
import { useRouter } from "vue-router";
import { useMoveModal } from "@/composables/useMoveModal.js";
import { storeToRefs } from "pinia";
import { useSettingsStore } from "@/stores/settingsStore";
import Loading from "@/components/Loading.vue";

const filters = reactive({
  search: "",
  category: "",
  lowStock: "",
});
const searchInput = ref("");
let debounceTimer;

const router = useRouter();
const sortBy = ref("name");
const page = ref(1);
const savedSize = Number(localStorage.getItem("items_page_size"));
const limit = ref([10, 25, 50, 100].includes(savedSize) ? savedSize : 10);
const { openMove } = useMoveModal();

const queryParams = computed(() => ({
  ...filters,
  sort: sortBy.value,
  page: page.value,
  limit: limit.value,
}));
const {
  data: pageData,
  isPending,
  isFetching,
  isError,
  error,
  refetch,
} = useItemsPageQuery(queryParams);

const items = computed(() => pageData.value?.items ?? []);
const total = computed(() => pageData.value?.meta?.total ?? 0);
const pages = computed(() => pageData.value?.meta?.pages ?? 1);
const { mutate: deleteItemMutation, isPending: isDeleting } =
  useDeleteItemMutation();
const { isOpen, openModal, closeModal } = useModal();

const { sortedItems } = useItemsTable(items);
const { data: categories, isPending: isCategoriesPending } =
  useCategoriesQuery();
const settingsStore = useSettingsStore();
const { currency } = storeToRefs(settingsStore);

const selectedItem = ref(null);

const openDeleteModal = (item) => {
  selectedItem.value = item;
  openModal();
};

const deleteItem = () => {
  if (!selectedItem.value || isDeleting.value) return;

  deleteItemMutation(selectedItem.value._id, {
    onSuccess: () => {
      toast.success("تم حذف الصنف بنجاح");
      closeModal();
      selectedItem.value = null;
    },
    onError: (error) => {
      toast.error(error.message || "فشل حذف الصنف");
    },
  });
};

const openMoveModal = (mode, item) => openMove(mode, [item]);

watch(searchInput, (value) => {
  clearTimeout(debounceTimer);

  debounceTimer = setTimeout(() => {
    filters.search = value.trim();
  }, 300);
});

onBeforeUnmount(() => {
  clearTimeout(debounceTimer);
});

watch(
  [
    () => filters.search,
    () => filters.category,
    () => filters.lowStock,
    sortBy,
    limit,
  ],
  () => {
    page.value = 1;
  },
);

watch(limit, (n) => localStorage.setItem("items_page_size", String(n)));

watch(pages, (n) => {
  if (page.value > n) page.value = n;
});
const closeDeleteModal = () => {
  closeModal();
  selectedItem.value = null;
};

const headers = [
  { title: "الصنف", key: "name", sortable: false, align: "start" },
  { title: "الفئة", key: "categoryName", sortable: false, align: "start" },
  { title: "الكمية", key: "quantity", sortable: false, align: "start" },
  { title: "سعر الشراء", key: "costPrice", sortable: false, align: "center" },
  { title: "سعر البيع", key: "sellPrice", sortable: false, align: "center" },
  { title: "القيمة", key: "stockValue", sortable: false, align: "center" },
  { title: "", key: "actions", align: "end", sortable: false },
];
</script>

<template>
  <div class="flex flex-col gap-4.5">
    <Loading v-if="isPending" />
    <div v-else-if="isError" class="text-center py-10">
      <p class="text-(--bad) mb-3">
        {{ error?.message || "تعذر تحميل الأصناف" }}
      </p>
      <button class="btn" @click="refetch">إعادة المحاولة</button>
    </div>
    <section
      v-else
      class="bg-(--surface) border-(--line) rounded-2xl p-4 shadow-(--shadow)"
    >
      <div class="flex flex-col md:flex-row md:items-center gap-3">
        <input
          v-model="searchInput"
          class="md:flex-1"
          type="search"
          placeholder="ابحث بالاسم أو الكود أو الباركود"
          aria-label="بحث"
        />
        <div
          class="grid grid-cols-2 sm:grid-cols-3 md:flex md:items-center md:flex-1 gap-3"
        >
          <select v-model="filters.category" aria-label="الفئة">
            <option value="">كل الفئات</option>

            <option
              v-for="category in categories || []"
              :key="category._id"
              :value="category.name"
            >
              {{ category.name }}
            </option>
          </select>
          <select v-model="filters.lowStock" aria-label="الحالة">
            <option value="">كل الحالات</option>
            <option value="true">منخفض</option>
            <option value="false">متوفر</option>
            <option value="out">نفذ</option>
          </select>
          <select
            v-model="sortBy"
            aria-label="الترتيب"
            class="max-sm:col-span-2"
          >
            <option value="name">ترتيب بالاسم</option>
            <option value="quantity">الأقل كمية</option>
            <option value="value">الأعلى قيمة</option>
            <option value="newest">الأحدث</option>
          </select>
        </div>
      </div>

      <div class="sub" style="margin: 10px 0">{{ total }} صنف</div>

      <p v-if="isError" style="color: red">
        {{ error?.message || "حدث خطأ أثناء تحميل الأصناف" }}
      </p>

      <v-data-table-server
        class="items-table"
        :headers="headers"
        :items="sortedItems"
        :items-length="total"
        :items-per-page="limit"
        :page="page"
        :loading="isPending"
        hide-default-footer
        density="comfortable"
        item-value="_id"
      >
        <template #no-data>
          <div class="flex items-center flex-col py-9 px-4 gap-2.5">
            <p>لا توجد أصناف مطابقة.</p>

            <button class="btn primary" @click="router.push('/items/new')">
              إضافة صنف
            </button>
          </div>
        </template>
        <template #item.name="{ item }">
          <div class="flex flex-col items-start justify-start">
            <span class="font-bold text-[15px]">{{ item.name }}</span>
            <span v-if="item.barcode" class="text-xs text-muted"
              >{{ item.barcode.slice(0, 5) }} {{ item.location }}</span
            >
          </div>
        </template>

        <template #item.quantity="{ item }">
          <div class="flex items-center gap-1 justify-start">
            <span> {{ item.quantity }} {{ item.unit }} </span>

            <span
              v-if="item.stockStatus"
              :class="[
                item.stockStatus.type === 'bad'
                  ? 'text-(--bad) bg-(--bad-soft)'
                  : item.stockStatus.type === 'warn'
                    ? 'text-(--warn) bg-(--warn-soft)'
                    : 'text-(--ok) bg-(--ok-soft)',
                'rounded-full px-2 py-0.5 text-xs',
              ]"
            >
              {{ item.stockStatus.text }}
            </span>

            <span
              v-if="item.expiryStatus"
              :class="[
                item.expiryStatus.type === 'bad'
                  ? 'text-(--bad) bg-(--bad-soft)'
                  : item.expiryStatus.type === 'warn'
                    ? 'text-(--warn) bg-(--warn-soft)'
                    : 'text-(--ok) bg-(--ok-soft)',
                'rounded-full py-0.5 px-1 text-xs',
              ]"
            >
              {{ item.expiryStatus.text }}
            </span>
          </div>
        </template>

        <template #item.costPrice="{ item }">
          <div>{{ item.costPrice }} {{ currency }}</div>
        </template>
        <template #item.sellPrice="{ item }">
          <div>{{ item.sellPrice }} {{ currency }}</div>
        </template>
        <template #item.stockValue="{ item }">
          <div>{{ item.stockValue }} {{ currency }}</div>
        </template>

        <template #item.actions="{ item }">
          <div class="flex items-center gap-1 justify-center">
            <button
              class="btn sm p-1.5 w-8.5 h-8.5 bg-(--ok-soft) text-(--ok) border-transparent"
              title="دخول"
              aria-label="دخول"
              @click="openMoveModal('in', item)"
            >
              <AkArrowDown />
            </button>

            <button
              class="btn sm p-1.5 w-8.5 h-8.5 bg-(--warn-soft) text-(--warn) border-transparent"
              title="خروج"
              aria-label="خروج"
              @click="openMoveModal('out', item)"
            >
              <AkArrowUp />
            </button>

            <button
              class="btn sm p-1.5 w-8.5 h-8.5"
              title="تعديل"
              aria-label="تعديل"
              @click="router.push(`/items/${item._id}`)"
            >
              <ByEdit />
            </button>

            <button
              class="btn sm p-1.5 w-8.5 h-8.5 text-(--bad) border-(--bad)"
              title="حذف"
              aria-label="حذف"
              @click="openDeleteModal(item)"
            >
              <AnOutlinedDelete />
            </button>
          </div>
        </template>
      </v-data-table-server>
      <div class="items-cards flex flex-col gap-3">
        <div
          v-if="!sortedItems.length"
          class="flex items-center flex-col py-9 px-4 gap-2.5"
        >
          <p>لا توجد أصناف مطابقة.</p>
          <button class="btn primary" @click="router.push('/items/new')">
            إضافة صنف
          </button>
        </div>
        <article
          v-for="item in sortedItems"
          :key="item._id"
          class="rounded-xl border border-(--line) bg-(--surface) p-3 flex flex-col gap-2.5"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h3 class="wrap-break-word">{{ item.name }}</h3>
              <span class="sub block truncate">
                {{ item.categoryName || item.category
                }}<template v-if="item.location">
                  · {{ item.location }}</template
                >
              </span>
            </div>
            <span
              v-if="item.stockStatus"
              :class="[
                item.stockStatus.type === 'bad'
                  ? 'text-(--bad) bg-(--bad-soft)'
                  : item.stockStatus.type === 'warn'
                    ? 'text-(--warn) bg-(--warn-soft)'
                    : 'text-(--ok) bg-(--ok-soft)',
                'rounded-full px-2 py-0.5 text-xs whitespace-nowrap shrink-0',
              ]"
            >
              {{ item.stockStatus.text }}
            </span>
          </div>

          <dl class="grid grid-cols-3 gap-2 text-sm m-0">
            <div class="min-w-0">
              <dt class="sub">الكمية</dt>
              <dd class="m-0 font-bold">{{ item.quantity }} {{ item.unit }}</dd>
            </div>
            <div class="min-w-0">
              <dt class="sub">سعر البيع</dt>
              <dd class="m-0 font-bold">{{ item.sellPrice }} {{ currency }}</dd>
            </div>
            <div class="min-w-0">
              <dt class="sub">القيمة</dt>
              <dd class="m-0 font-bold">
                {{ item.stockValue }} {{ currency }}
              </dd>
            </div>
          </dl>

          <span
            v-if="item.expiryStatus"
            :class="[
              item.expiryStatus.type === 'bad'
                ? 'text-(--bad) bg-(--bad-soft)'
                : item.expiryStatus.type === 'warn'
                  ? 'text-(--warn) bg-(--warn-soft)'
                  : 'text-(--ok) bg-(--ok-soft)',
              'rounded-full py-0.5 px-2 text-xs self-start',
            ]"
          >
            {{ item.expiryStatus.text }}
          </span>

          <div class="grid grid-cols-4 gap-2">
            <button
              class="btn bg-(--ok-soft) text-(--ok) border-transparent"
              aria-label="دخول"
              @click="openMoveModal('in', item)"
            >
              <AkArrowDown />
            </button>
            <button
              class="btn bg-(--warn-soft) text-(--warn) border-transparent"
              aria-label="خروج"
              @click="openMoveModal('out', item)"
            >
              <AkArrowUp />
            </button>
            <button
              class="btn"
              aria-label="تعديل"
              @click="router.push(`/items/${item._id}`)"
            >
              <ByEdit />
            </button>
            <button
              class="btn text-(--bad) border-(--bad)"
              aria-label="حذف"
              @click="openDeleteModal(item)"
            >
              <AnOutlinedDelete />
            </button>
          </div>
        </article>
      </div>

      <Pagination
        v-model:page="page"
        v-model:limit="limit"
        :total="total"
        :loading="isFetching"
        class="mt-2"
      />
    </section>
    <BaseModal v-model="isOpen" title="حذف الصنف" @close="closeModal">
      <h3 class="mb-4 text-sm font-bold">
        سيتم حذف "{{ selectedItem?.name }}" نهائيًا من المخزون.
      </h3>

      <p>سجل حركاته القديمة يبقى محفوظًا.</p>

      <div class="flex justify-end gap-3 mt-4">
        <button
          class="btn text-(--bad) border-(--bad)"
          :disabled="isDeleting"
          @click="deleteItem"
        >
          {{ isDeleting ? "جاري الحذف..." : "حذف" }}
        </button>
        <button class="btn" @click="closeDeleteModal">إلغاء</button>
      </div>
    </BaseModal>
  </div>
</template>

<style scoped>
/* الجدول للشاشات العريضة فقط، والبطاقات لما دونها */
.items-table {
  display: none;
}
.items-cards {
  display: flex;
}
@media (min-width: 700px) {
  .items-cards {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .items-cards > div:first-child:not(article) {
    grid-column: 1 / -1;
  }
}
@media (min-width: 1100px) {
  .items-table {
    display: block;
  }
  .items-cards {
    display: none;
  }
}
</style>
