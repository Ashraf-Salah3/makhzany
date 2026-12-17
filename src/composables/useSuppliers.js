import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { suppliersApi } from "@/api/suppliersApi";

export const useSuppliersQuery = () =>
  useQuery({
    queryKey: ["suppliers"],
    queryFn: () => suppliersApi.getAll(),
  });

export const useCreateSupplierMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => suppliersApi.create(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["suppliers"] }),
  });
};

export const useUpdateSupplierMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => suppliersApi.update(id, payload),
    onSuccess: () => {
      // إعادة تسمية المورد تغيّر الأصناف أيضًا
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
    },
  });
};

export const useDeleteSupplierMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => suppliersApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["suppliers"] }),
  });
};
