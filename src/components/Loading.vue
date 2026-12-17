<template>
  <div class="min-h-[60vh] flex flex-col items-center justify-center gap-5">
    <div class="flex items-center justify-center gap-1.5 h-16">
      <span
        v-for="n in 5"
        :key="n"
        class="w-2 rounded-full bg-(--accent) animate-equalizer"
        :class="`delay-${n}`"
      ></span>
    </div>

    <p class="text-sm font-medium text-(--muted)">جاري التحميل...</p>
  </div>
</template>

<style scoped>
@keyframes equalizer {
  0%,
  100% {
    height: 12px;
    opacity: 0.5;
  }

  50% {
    height: 48px;
    opacity: 1;
  }
}

.animate-equalizer {
  animation: equalizer 0.8s ease-in-out infinite;
}

.delay-1 {
  animation-delay: 0s;
}
.delay-2 {
  animation-delay: 0.15s;
}
.delay-3 {
  animation-delay: 0.3s;
}
.delay-4 {
  animation-delay: 0.45s;
}
.delay-5 {
  animation-delay: 0.6s;
}
</style>
