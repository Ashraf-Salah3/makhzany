import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { computed, toValue } from "vue";
import { movesApi } from "@/api/movesApi";

const invalidateStock = (queryClient) =>
  Promise.all(
    ["moves", "items", "item", "reports"].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ),
  );

const useMovesQuery = (params) => {
  const filters = computed(() => {
    const raw = { ...toValue(params) };
    return Object.fromEntries(
      Object.entries(raw).filter(([, v]) => v !== "" && v != null),
    );
  });
  return useQuery({
    queryKey: computed(() => ["moves", filters.value]),
    queryFn: () => movesApi.getAll(filters.value),
  });
};

const useMoveQuery = (id) =>
  useQuery({
    queryKey: computed(() => ["moves", "one", toValue(id)]),
    queryFn: () => movesApi.getById(toValue(id)),
    enabled: computed(() => !!toValue(id)),
  });

const useCreateMoveMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => movesApi.create(payload),
    onSuccess: () => invalidateStock(queryClient),
  });
};

const useDeleteMoveMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => movesApi.remove(id),
    onSuccess: () => invalidateStock(queryClient),
  });
};

export {
  useMoveQuery,
  useCreateMoveMutation,
  useDeleteMoveMutation,
  useMovesQuery,
};
