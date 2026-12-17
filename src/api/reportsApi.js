import http from "./http";

export const reportsApi = {
  async getSummary(params = {}) {
    const { data } = await http.get("/reports/summary", { params });
    return data.data;
  },
};
