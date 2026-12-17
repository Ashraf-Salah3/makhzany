<script setup>
defineOptions({ inheritAttrs: false });

const isOpen = defineModel({ type: Boolean, default: false });

defineProps({
  title: {
    type: String,
    default: "",
  },
});
const emit = defineEmits(["update:modelValue", "close"]);

const close = () => {
  isOpen.value = false;
  emit("update:modelValue", false);
  emit("close");
};
</script>

<template>
  <teleport to="body">
    <transition name="fade">
      <div
        v-if="isOpen"
        class="fixed inset-0 z-1000 grid place-items-center bg-black/50 p-3 sm:p-4"
        @click.self="close"
      >
        <div
          class="max-h-[90vh] max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-(--surface) p-4 sm:p-5 text-(--ink) shadow-xl"
          :class="$attrs.class"
        >
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-lg font-bold">
              {{ title }}
            </h3>

            <button type="button" @click="close" aria-label="إغلاق">✕</button>
          </div>

          <slot />
        </div>
      </div>
    </transition>
  </teleport>
</template>
