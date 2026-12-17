import http from "./http";

export const dataApi = {
  async exportBackup() {
    const { data } = await http.get("/data/backup");
    return data ?? null;
  },
  async restoreBackup(payload) {
    const { data } = await http.post("/data/restore", payload);
    return data ?? null;
  },
  async exportCsv() {
    const { data } = await http.get("/data/items.csv", { responseType: "text" });
    return data;
  },
  async importCsv(csv) {
    const { data } = await http.post("/data/items/import", csv, {
      headers: { "Content-Type": "text/csv" },
      transformRequest: [(body) => body],
    });
    return data ?? null;
  },
};
