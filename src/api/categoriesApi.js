import http from "./http";

export const categoriesApi = {
  async getAll(params = {}) {
    const { data } = await http.get("/categories", { params });
    return data.data;
  },
  async getById(id) {
    const { data } = await http.get(`/categories/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await http.post("/categories", payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await http.put(`/categories/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await http.delete(`/categories/${id}`);
    return data.data;
  },
};
