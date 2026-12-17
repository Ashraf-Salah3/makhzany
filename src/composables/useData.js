import { dataApi } from "@/api/dataApi";
import { useMutation, useQueryClient } from "@tanstack/vue-query";

export const useExportBackup = () =>
  useMutation({ mutationFn: () => dataApi.exportBackup() });

export const useExportCsv = () =>
  useMutation({ mutationFn: () => dataApi.exportCsv() });

export const useRestoreBackup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => dataApi.restoreBackup(payload),
    onSuccess: () => queryClient.invalidateQueries(),
  });
};

export const useImportCsv = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (csv) => dataApi.importCsv(csv),
    onSuccess: () => queryClient.invalidateQueries(),
  });
};
