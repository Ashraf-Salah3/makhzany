<script setup>
import { onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { CoBrandCodesandbox } from "@kalimahapps/vue-icons";
import { authApi } from "@/api/authApi";
import { useAuthStore } from "@/stores/authStore";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const loading = ref(true);
const submitting = ref(false);
const hasUsers = ref(true);
const error = ref("");
const form = reactive({ name: "", email: "", password: "" });

onMounted(async () => {
  try {
    hasUsers.value = (await authApi.status()).hasUsers;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});

const submit = async () => {
  error.value = "";
  if (!hasUsers.value && form.name.trim().length < 2)
    return (error.value = "الاسم مطلوب (حرفين على الأقل)");
  if (!form.email.trim() || !form.password)
    return (error.value = "البريد وكلمة المرور مطلوبان");
  if (form.password.length < 6 && !hasUsers.value)
    return (error.value = "كلمة المرور يجب ألا تقل عن 6 أحرف");

  submitting.value = true;
  try {
    if (hasUsers.value)
      await auth.login({ email: form.email.trim(), password: form.password });
    else
      await auth.setup({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

    const target =
      typeof route.query.redirect === "string" &&
      route.query.redirect.startsWith("/")
        ? route.query.redirect
        : "/";
    router.replace(target);
  } catch (err) {
    error.value = err.message;
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div class="min-h-[85vh] grid place-items-center">
    <div
      class="w-full max-w-sm bg-(--surface) border border-(--line) rounded-2xl p-6 shadow-(--shadow)"
    >
      <div class="flex items-center gap-3 mb-5">
        <span
          class="w-11 h-11 bg-(--accent) place-items-center grid rounded-xl"
        >
          <CoBrandCodesandbox class="w-6 h-6 text-(--accent-ink)" />
        </span>
        <div>
          <strong class="block font-(--f-display) text-2xl">مخزني</strong>
          <small>إدارة المخزون</small>
        </div>
      </div>

      <p v-if="loading" class="sub">جاري التحميل...</p>

      <form v-else class="flex flex-col gap-3" @submit.prevent="submit">
        <h2>{{ hasUsers ? "تسجيل الدخول" : "إنشاء حساب المدير" }}</h2>
        <p v-if="!hasUsers" class="sub">
          هذه أول مرة تشغّل فيها النظام. هذا الحساب سيكون حساب المدير، ويمكنه إضافة باقي
          المستخدمين.
        </p>

        <label v-if="!hasUsers" class="flex flex-col gap-1">
          <span>الاسم</span>
          <input
            v-focus
            type="text"
            v-model.trim="form.name"
            autocomplete="name"
          />
        </label>
        <label class="flex flex-col gap-1">
          <span>البريد الإلكتروني</span>
          <input
            v-focus="hasUsers"
            type="text"
            dir="ltr"
            inputmode="email"
            v-model.trim="form.email"
            autocomplete="username"
          />
        </label>
        <label class="flex flex-col gap-1">
          <span>كلمة المرور</span>
          <input
            type="password"
            dir="ltr"
            v-model="form.password"
            :autocomplete="hasUsers ? 'current-password' : 'new-password'"
          />
        </label>

        <p v-if="error" class="text-(--bad) text-sm" role="alert">
          {{ error }}
        </p>

        <button class="btn primary" type="submit" :disabled="submitting">
          {{
            submitting
              ? "جاري الدخول..."
              : hasUsers
                ? "دخول"
                : "إنشاء الحساب والدخول"
          }}
        </button>
      </form>
    </div>
  </div>
</template>
