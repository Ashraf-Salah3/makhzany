import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { computed } from "vue";
import { settingsApi } from "@/api/settingsApi";
import { useAuthStore } from "@/stores/authStore";

export const useSettingsQuery = () => {
  const auth = useAuthStore();
  return useQuery({
    queryKey: ["settings"],
    queryFn: () => settingsApi.get(),
    enabled: computed(() => auth.isAuthenticated),
  });
};

export const useUpdateSettingsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => settingsApi.update(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings"] }),
  });
};
