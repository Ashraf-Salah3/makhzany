import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { authApi } from "@/api/authApi";
import { TOKEN_KEY } from "@/api/http";

export const useAuthStore = defineStore("auth", () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || "");
  const user = ref(null);
  const ready = ref(false);

  const isAuthenticated = computed(() => !!token.value && !!user.value);
  const isAdmin = computed(() => user.value?.role === "admin");

  const setSession = ({ token: newToken, user: newUser }) => {
    token.value = newToken;
    user.value = newUser;
    localStorage.setItem(TOKEN_KEY, newToken);
  };

  const clear = () => {
    token.value = "";
    user.value = null;
    localStorage.removeItem(TOKEN_KEY);
  };

  const init = async () => {
    if (ready.value) return;
    if (token.value) {
      try {
        user.value = await authApi.me();
      } catch (err) {
        if (err.status === 401) clear();
      }
    }
    ready.value = true;
  };

  const login = async (payload) => setSession(await authApi.login(payload));
  const setup = async (payload) => setSession(await authApi.setup(payload));

  return {
    token,
    user,
    ready,
    isAuthenticated,
    isAdmin,
    init,
    login,
    setup,
    clear,
  };
});
