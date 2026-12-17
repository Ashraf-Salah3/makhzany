import { useQuery, useQueryClient, useMutation } from "@tanstack/vue-query";
import { computed, toValue } from "vue";
import { categoriesApi } from "@/api/categoriesApi";

export const useCategoriesQuery = (filtersRef = null) => {
  const params = computed(() => ({ ...toValue(filtersRef) }));
  return useQuery({
    queryKey: computed(() => ["categories", params.value]),
    queryFn: () => categoriesApi.getAll(params.value),
  });
};

export const useCategoryQuery = (id) =>
  useQuery({
    queryKey: computed(() => ["category", toValue(id)]),
    queryFn: () => categoriesApi.getById(toValue(id)),
    enabled: computed(() => !!toValue(id)),
  });

export const useCreateCategoryMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => categoriesApi.create(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });
};

export const useUpdateCategoryMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => categoriesApi.update(id, payload),
    onSuccess: () => {
      // إعادة تسمية الفئة تغيّر الأصناف أيضًا
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
    },
  });
};

export const useDeleteCategoryMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => categoriesApi.remove(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.removeQueries({ queryKey: ["category", id] });
    },
  });
};
