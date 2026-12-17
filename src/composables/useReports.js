import { useQuery } from "@tanstack/vue-query";
import { reportsApi } from "@/api/reportsApi";

export const useSummaryQuery = (days = 14) =>
  useQuery({
    queryKey: ["reports", "summary", days],
    queryFn: () => reportsApi.getSummary({ days }),
  });
