import { computed } from "vue";

const DAY = 1000 * 60 * 60 * 24;

const getStockStatus = (item) => {
  const quantity = Number(item.quantity) || 0;
  const minStock = Number(item.minStock) || 0;

  if (quantity <= 0) {
    return { text: "نفذ", type: "bad" };
  }

  if (quantity <= minStock) {
    return { text: "منخفض", type: "warn" };
  }

  return { text: "متوفر", type: "ok" };
};

const getExpiryStatus = (expiry) => {
  if (!expiry) return null;

  const expiryDate = new Date(expiry);

  if (Number.isNaN(expiryDate.getTime())) return null;

  expiryDate.setHours(23, 59, 59, 999);

  const days = Math.ceil((expiryDate.getTime() - Date.now()) / DAY);

  if (days < 0) {
    return {
      text: "منتهي الصلاحية",
      type: "bad",
    };
  }

  return {
    text: `ينتهي خلال ${days} يوم`,
    type: days <= 30 ? "warn" : "ok",
  };
};

const getCategoryName = (category) => {
  if (!category) return "بدون فئة";

  return typeof category === "object" ? category.name || "بدون فئة" : category;
};

export const useItemsTable = (items, sortBy) => {
  const formattedItems = computed(() => {
    return (items.value || []).map((item) => ({
      ...item,

      categoryName: getCategoryName(item.category),

      costPriceNumber: Number(item.costPrice) || 0,

      sellPriceNumber: Number(item.sellPrice) || 0,

      stockValue: (Number(item.costPrice) || 0) * (Number(item.quantity) || 0),

      stockStatus: getStockStatus(item),

      expiryStatus: getExpiryStatus(item.expiry),
    }));
  });

  const sortedItems = computed(() => {
    if (!sortBy) return formattedItems.value;

    const items = [...formattedItems.value];

    switch (sortBy.value) {
      case "quantity":
        return items.sort((a, b) => Number(a.quantity) - Number(b.quantity));

      case "value":
        return items.sort((a, b) => b.stockValue - a.stockValue);

      case "newest":
        return items.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );

      case "name":
      default:
        return items.sort((a, b) => a.name.localeCompare(b.name, "ar"));
    }
  });

  return {
    formattedItems,
    sortedItems,
  };
};
