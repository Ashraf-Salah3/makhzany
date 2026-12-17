<script setup>
import { useRoute, useRouter } from "vue-router";
import { toast } from "vue-sonner";
import ItemForm from "@/components/ItemForm.vue";
import { useItemQuery, useUpdateItemMutation } from "@/composables/useItems.js";
import { computed } from "vue";
import Loading from "@/components/Loading.vue";

const route = useRoute();
const router = useRouter();
const itemId = computed(() => route.params.id);
const { data: item, isLoading, isError, refetch } = useItemQuery(itemId);
const { mutate: updateItemMutation, isPending: isUpdating } =
  useUpdateItemMutation();

const handleUpdateItem = (itemData) => {
  updateItemMutation(
    {
      id: item.value._id,
      payload: itemData,
    },
    {
      onSuccess: () => {
        toast.success("تم تعديل الصنف بنجاح");
        router.push("/items");
      },

      onError: (error) => {
        toast.error(error.message || "حدث خطأ أثناء تعديل الصنف");
      },
    },
  );
};
</script>

<template>
  <Loading v-if="isLoading" />

  <div v-else-if="isError" class="text-center py-10">
    <p class="text-(--bad) mb-3">
      {{ error?.message || "تعذر تحميل بيانات الصنف" }}
    </p>
    <button class="btn" @click="refetch">إعادة المحاولة</button>
  </div>

  <ItemForm
    v-else-if="item"
    mode="edit"
    :initial-values="item"
    :is-submitting="isUpdating"
    @submit="handleUpdateItem"
  />
</template>
