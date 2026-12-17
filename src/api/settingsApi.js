import http from "./http";

export const settingsApi = {
  async get() {
    const { data } = await http.get("/settings");
    return data.data;
  },
  async update(payload) {
    const { data } = await http.put("/settings", payload);
    return data.data;
  },
};
