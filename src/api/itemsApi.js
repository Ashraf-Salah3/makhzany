import http from "./http";

export const itemsApi = {
  async getAll(params = {}) {
    const { data } = await http.get("/items", { params });
    return data.data;
  },
  async getPage(params = {}) {
    const { data } = await http.get("/items", { params });
    return { items: data.data, meta: data.meta };
  },
  async getById(id) {
    const { data } = await http.get(`/items/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await http.post("/items", payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await http.put(`/items/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await http.delete(`/items/${id}`);
    return data.data;
  },
};
