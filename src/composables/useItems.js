import { itemsApi } from "../api/itemsApi";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/vue-query";
import { computed, toValue } from "vue";

export const useItemsQuery = (filtersRef = null, options = {}) => {
  const params = computed(() => ({
    ...toValue(filtersRef),
  }));

  return useQuery({
    queryKey: computed(() => ["items", params.value]),
    queryFn: () => itemsApi.getAll(params.value),
    ...options,
  });
};
export const useItemsPageQuery = (paramsRef) => {
  const params = computed(() => ({ ...toValue(paramsRef) }));
  return useQuery({
    queryKey: computed(() => ["items", "page", params.value]),
    queryFn: () => itemsApi.getPage(params.value),
    placeholderData: keepPreviousData,
  });
};

export const useItemQuery = (id) => {
  const itemId = computed(() => toValue(id));

  return useQuery({
    queryKey: computed(() => ["item", itemId.value]),
    queryFn: () => itemsApi.getById(itemId.value),
    enabled: computed(() => !!itemId.value),
  });
};
export const useCreateItemMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => itemsApi.create(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["items"],
      });
    },
  });
};

export const useUpdateItemMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }) => itemsApi.update(id, payload),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["items"],
      });

      queryClient.invalidateQueries({
        queryKey: ["item", variables.id],
      });
    },
  });
};

export const useDeleteItemMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => itemsApi.remove(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({
        queryKey: ["items"],
      });
      queryClient.removeQueries({
        queryKey: ["item", id],
      });
    },
  });
};
