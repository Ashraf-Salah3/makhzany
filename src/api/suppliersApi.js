import http from "./http";

export const suppliersApi = {
  async getAll() {
    const { data } = await http.get("/suppliers");
    return data.data;
  },
  async create(payload) {
    const { data } = await http.post("/suppliers", payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await http.put(`/suppliers/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await http.delete(`/suppliers/${id}`);
    return data.data;
  },
};
