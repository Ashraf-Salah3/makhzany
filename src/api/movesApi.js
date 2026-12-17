import http from "./http";

export const movesApi = {
  async getAll(params = {}) {
    const { data } = await http.get("/moves", { params });
    return data.data;
  },
  async getById(id) {
    const { data } = await http.get(`/moves/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await http.post("/moves", payload);
    return data.data;
  },
  async remove(id) {
    await http.delete(`/moves/${id}`);
  },
};
