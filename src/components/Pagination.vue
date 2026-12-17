<script setup>
import { computed } from 'vue'
import { fmt } from '@/utils/helper'

const page = defineModel('page', { type: Number, default: 1 })
const limit = defineModel('limit', { type: Number, default: 10 })

const props = defineProps({
    total: { type: Number, default: 0 },
    pageSizes: { type: Array, default: () => [10, 25, 50, 100] },
    loading: { type: Boolean, default: false }
})

const pages = computed(() => Math.max(Math.ceil(props.total / limit.value), 1))
const from = computed(() => (props.total ? (page.value - 1) * limit.value + 1 : 0))
const to = computed(() => Math.min(page.value * limit.value, props.total))

// أرقام الصفحات مع نقط: 1 … 4 5 6 … 12
const items = computed(() => {
    const last = pages.value
    const current = page.value
    if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)

    const set = new Set([1, last, current - 1, current, current + 1])
    if (current <= 3) [2, 3, 4].forEach((n) => set.add(n))
    if (current >= last - 2) [last - 1, last - 2, last - 3].forEach((n) => set.add(n))

    const nums = [...set].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b)
    const out = []
    nums.forEach((n, i) => {
        if (i && n - nums[i - 1] > 1) out.push('…')
        out.push(n)
    })
    return out
})

const go = (n) => {
    if (n >= 1 && n <= pages.value && n !== page.value) page.value = n
}

const changeLimit = (e) => {
    limit.value = Number(e.target.value)
    page.value = 1
}

const pageBtn = 'min-w-8.5 h-8.5 px-2 rounded-lg border border-(--line) text-sm hover:bg-(--surface2) disabled:opacity-40 disabled:cursor-not-allowed'
</script>

<template>
    <nav class="flex items-center justify-between gap-3 flex-wrap pt-3 border-t border-(--line)" aria-label="التنقل بين الصفحات">
        <div class="flex items-center gap-3 text-sm">
            <label class="flex items-center gap-2">
                <span class="sub">عدد الصفوف</span>
                <select :value="limit" class="w-auto!" aria-label="عدد الصفوف" @change="changeLimit">
                    <option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option>
                </select>
            </label>
            <span class="sub num">
                <template v-if="total">{{ fmt(from) }}–{{ fmt(to) }} من {{ fmt(total) }}</template>
                <template v-else>لا نتائج</template>
            </span>
        </div>

        <div v-if="pages > 1" class="flex items-center gap-1" :class="{ 'opacity-60': loading }">
            <button type="button" :class="pageBtn" :disabled="page <= 1" @click="go(page - 1)">السابق</button>
            <template v-for="(n, i) in items" :key="i">
                <span v-if="n === '…'" class="px-1 text-(--muted)">…</span>
                <button v-else type="button" class="num" :aria-current="n === page ? 'page' : undefined"
                    :class="[pageBtn, n === page ? 'bg-(--accent)! text-(--accent-ink) border-transparent font-bold' : '']"
                    @click="go(n)">{{ n }}</button>
            </template>
            <button type="button" :class="pageBtn" :disabled="page >= pages" @click="go(page + 1)">التالي</button>
        </div>
    </nav>
</template>
