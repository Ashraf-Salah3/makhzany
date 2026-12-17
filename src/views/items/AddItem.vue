<script setup>
import { ref } from "vue";
import { toast } from "vue-sonner";
import ItemForm from "@/components/ItemForm.vue";
import { useCreateItemMutation } from "@/composables/useItems.js";

const { mutate: createItemMutation, isPending: isCreating } =
  useCreateItemMutation();
const isSuccess = ref(false);

const handleCreateItem = (itemData) => {
  isSuccess.value = false;

  createItemMutation(itemData, {
    onSuccess: () => {
      isSuccess.value = true;
      toast.success("تمت إضافة الصنف بنجاح");
    },
    onError: (error) => {
      toast.error(error.message || "حدث خطأ أثناء إضافة الصنف");
    },
  });
};
</script>

<template>
  <ItemForm
    mode="create"
    :is-success="isSuccess"
    :is-submitting="isCreating"
    @submit="handleCreateItem"
  />
</template>
