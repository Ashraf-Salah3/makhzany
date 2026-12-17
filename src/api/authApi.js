import http from "./http";

export const authApi = {
  async status() {
    const { data } = await http.get("/auth/status");
    return data.data;
  },
  async setup(payload) {
    const { data } = await http.post("/auth/setup", payload);
    return data.data;
  },
  async login(payload) {
    const { data } = await http.post("/auth/login", payload);
    return data.data;
  },
  async me() {
    const { data } = await http.get("/auth/me");
    return data.data;
  },
  async changePassword(payload) {
    const { data } = await http.put("/auth/password", payload);
    return data;
  },
  async getUsers() {
    const { data } = await http.get("/auth/users");
    return data.data;
  },
  async createUser(payload) {
    const { data } = await http.post("/auth/users", payload);
    return data.data;
  },
  async deleteUser(id) {
    await http.delete(`/auth/users/${id}`);
  },
};
