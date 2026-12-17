<script setup>
import { reactive, ref } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { authApi } from "@/api/authApi";
import { useAuthStore } from "@/stores/authStore";
import BaseModal from "./BaseModal.vue";
import { useModal } from "@/composables/useModal";

const auth = useAuthStore();
const queryClient = useQueryClient();
const panel =
  "bg-(--surface) border border-(--line) rounded-2xl p-4 shadow-(--shadow)";

const pw = reactive({ currentPassword: "", newPassword: "", confirm: "" });
const { mutate: changePassword, isPending: changing } = useMutation({
  mutationFn: (p) => authApi.changePassword(p),
});
const selectedUser = ref(null);
const { isOpen, openModal, closeModal } = useModal();
const submitPassword = () => {
  if (pw.newPassword.length < 6)
    return toast.error("كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف");
  if (pw.newPassword !== pw.confirm)
    return toast.error("تأكيد كلمة المرور غير مطابق");
  changePassword(
    { currentPassword: pw.currentPassword, newPassword: pw.newPassword },
    {
      onSuccess: () => {
        toast.success("تم تغيير كلمة المرور");
        Object.assign(pw, {
          currentPassword: "",
          newPassword: "",
          confirm: "",
        });
      },
      onError: (err) => toast.error(err.message),
    },
  );
};

const { data: users } = useQuery({
  queryKey: ["users"],
  queryFn: () => authApi.getUsers(),
  enabled: auth.isAdmin,
});
const invalidateUsers = () =>
  queryClient.invalidateQueries({ queryKey: ["users"] });
const { mutate: createUser, isPending: creating } = useMutation({
  mutationFn: (p) => authApi.createUser(p),
  onSuccess: invalidateUsers,
});
const { mutate: removeUser, isPending: deleting } = useMutation({
  mutationFn: (id) => authApi.deleteUser(id),
  onSuccess: invalidateUsers,
});

const newUser = reactive({ name: "", email: "", password: "", role: "staff" });
const showPw = ref(false);

const submitUser = () => {
  createUser(
    { ...newUser },
    {
      onSuccess: () => {
        toast.success("تمت إضافة المستخدم");
        Object.assign(newUser, {
          name: "",
          email: "",
          password: "",
          role: "staff",
        });
      },
      onError: (err) => toast.error(err.message),
    },
  );
};
const openDeleteUserModal = (user) => {
  selectedUser.value = user;
  openModal();
};
const deleteUser = (user) => {
  removeUser(user._id, {
    onSuccess: () => {
      toast.success("تم حذف المستخدم");
      closeModal();
    },
    onError: (err) => toast.error(err.message),
  });
};
</script>

<template>
  <section :class="panel">
    <header class="mb-2.5"><h2>حسابي</h2></header>
    <form
      class="grid grid-cols-1 sm:grid-cols-2 gap-3"
      @submit.prevent="submitPassword"
    >
      <label class="flex flex-col gap-1"
        ><span class="text-[.82em] text-(--muted) font-medium"
          >كلمة المرور الحالية</span
        >
        <input
          type="password"
          dir="ltr"
          v-model="pw.currentPassword"
          autocomplete="current-password"
          required
      /></label>
      <span class="hidden sm:block"></span>
      <label class="flex flex-col gap-1"
        ><span class="text-[.82em] text-(--muted) font-medium"
          >كلمة المرور الجديدة</span
        >
        <input
          type="password"
          dir="ltr"
          v-model="pw.newPassword"
          autocomplete="new-password"
          required
      /></label>
      <label class="flex flex-col gap-1"
        ><span class="text-[.82em] text-(--muted) font-medium"
          >تأكيد كلمة المرور</span
        >
        <input
          type="password"
          dir="ltr"
          v-model="pw.confirm"
          autocomplete="new-password"
          required
      /></label>
      <div>
        <button class="btn primary" type="submit" :disabled="changing">
          {{ changing ? "جاري الحفظ..." : "حفظ" }}
        </button>
      </div>
    </form>
  </section>

  <section v-if="auth.isAdmin" :class="panel">
    <header class="mb-2.5"><h2>المستخدمون</h2></header>
    <form
      class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3"
      @submit.prevent="submitUser"
    >
      <label class="flex flex-col gap-1">
        <span class="text-[.82em] text-(--muted) font-medium">الاسم</span>
        <input
          type="text"
          v-model.trim="newUser.name"
          placeholder="الاسم"
          autocomplete="off"
          required
        />
      </label>
      <label class="flex flex-col gap-1">
        <span class="text-[.82em] text-(--muted) font-medium"
          >البريد الإلكتروني</span
        >
        <input
          type="text"
          v-model.trim="newUser.email"
          dir="ltr"
          autocomplete="off"
          required
        />
      </label>
      <label class="flex flex-col gap-1">
        <span class="text-[.82em] text-(--muted) font-medium">كلمة المرور</span>
        <input
          :type="showPw ? 'text' : 'password'"
          v-model="newUser.password"
          dir="ltr"
          autocomplete="new-password"
          required
        />
      </label>
      <label class="flex flex-col gap-1">
        <span class="text-[.82em] text-(--muted) font-medium">الدور</span>
        <select v-model="newUser.role" required>
          <option value="staff">موظف (بدون نسخ احتياطي/استيراد)</option>
          <option value="admin">مدير</option>
        </select>
      </label>
      <div class="flex items-center gap-3">
        <button class="btn primary" type="submit" :disabled="creating">
          {{ creating ? "جاري الإضافة..." : "إضافة مستخدم" }}
        </button>
        <label class="flex items-center gap-1 text-sm"
          ><input type="checkbox" v-model="showPw" /> إظهار كلمة المرور</label
        >
      </div>
    </form>

    <div
      v-for="u in users"
      :key="u._id"
      class="flex items-center gap-3 py-2.5 border-b border-(--line) last:border-b-0"
    >
      <div class="flex-1 min-w-0">
        <b class="block truncate">{{ u.name }}</b>
        <span class="sub" dir="ltr">{{ u.email }}</span>
      </div>
      <span
        class="rounded-full px-2 py-0.5 text-xs"
        :class="
          u.role === 'admin'
            ? 'text-(--accent) bg-(--accent-soft)'
            : 'text-(--muted) bg-(--surface2)'
        "
      >
        {{ u.role === "admin" ? "مدير" : "موظف" }}
      </span>
      <button
        class="btn py-1 px-2 danger"
        :disabled="u._id === auth.user?._id"
        @click="openDeleteUserModal(u)"
      >
        حذف
      </button>
    </div>
  </section>
  <BaseModal v-model="isOpen" title="حذف المستخدم" @close="closeModal">
    <p>هل أنت متأكد من حذف المستخدم {{ selectedUser.name }}؟</p>
    <div class="flex justify-end gap-3 mt-4">
      <button class="btn secondary" @click="closeModal">إلغاء</button>
      <button
        class="btn danger"
        :disabled="deleting"
        @click="deleteUser(selectedUser)"
      >
        {{ deleting ? "جاري الحذف..." : "حذف" }}
      </button>
    </div>
  </BaseModal>
</template>
