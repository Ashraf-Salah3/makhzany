import {
  useSettingsQuery,
  useUpdateSettingsMutation,
} from "@/composables/useSettings";
import { defineStore } from "pinia";
import { ref, watch } from "vue";

export const useSettingsStore = defineStore("settings", () => {
  const warehouseName = ref("");
  const currency = ref("");
  const defaultMinStock = ref(0);
  const taxRate = ref(0);
  const taxNumber = ref("");
  const phone = ref("");
  const address = ref("");
  const invoicePrefix = ref("INV-");

  const { data: settings, isLoading, error } = useSettingsQuery();
  const { mutateAsync: saveSettings } = useUpdateSettingsMutation();

  const applySettings = (next) => {
    warehouseName.value = next.warehouseName || "";
    currency.value = next.currency || "";
    defaultMinStock.value = next.defaultMinStock || 0;
    taxRate.value = next.taxRate || 0;
    taxNumber.value = next.taxNumber || "";
    phone.value = next.phone || "";
    address.value = next.address || "";
    invoicePrefix.value = next.invoicePrefix ?? "INV-";
  };

  watch(
    settings,
    (next) => {
      if (next) applySettings(next);
    },
    { immediate: true },
  );

  const updateSettings = async (payload) => {
    const data = await saveSettings(payload);
    if (data) applySettings(data);
    return data;
  };

  return {
    warehouseName,
    currency,
    defaultMinStock,
    taxRate,
    taxNumber,
    phone,
    address,
    invoicePrefix,
    settings,
    isLoading,
    error,
    applySettings,
    updateSettings,
  };
});
