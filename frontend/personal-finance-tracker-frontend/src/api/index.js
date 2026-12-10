import client from "./client";

const clean = (params) => Object.fromEntries(Object.entries(params || {}).filter(([, v]) => v !== "" && v != null));

export const auth = {
  login: (body) => client.post("/auth/login", body),
  register: (body) => client.post("/auth/register", body),
  me: () => client.get("/auth/me"),
};

export const user = {
  update: (body) => client.put("/user/profile", body),
  changePassword: (body) => client.put("/user/password", body),
};

export const transactions = {
  list: (params) => client.get("/transactions", { params: clean(params) }),
  create: (body) => client.post("/transactions", body),
  update: (id, body) => client.put(`/transactions/${id}`, body),
  remove: (id) => client.delete(`/transactions/${id}`),
};

export const categories = {
  list: () => client.get("/categories"),
  create: (body) => client.post("/categories", body),
  update: (id, body) => client.put(`/categories/${id}`, body),
  remove: (id) => client.delete(`/categories/${id}`),
};

export const budgets = {
  list: (month) => client.get("/budgets", { params: clean({ month }) }),
  save: (body) => client.post("/budgets", body),
  remove: (id) => client.delete(`/budgets/${id}`),
};

export const goals = {
  list: () => client.get("/goals"),
  create: (body) => client.post("/goals", body),
  update: (id, body) => client.put(`/goals/${id}`, body),
  contribute: (id, amount) => client.post(`/goals/${id}/contribute`, { amount }),
  remove: (id) => client.delete(`/goals/${id}`),
};

export const reports = {
  summary: (params) => client.get("/reports/summary", { params: clean(params) }),
  forecast: (months = 3) => client.get("/reports/forecast", { params: { months } }),
  // Downloads need the auth header, so fetch as a blob and save.
  async download(format, params) {
    const blob = await client.get("/reports/export", { params: clean({ ...params, format }), responseType: "blob" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: `finance-report.${format}` });
    a.click();
    URL.revokeObjectURL(url);
  },
};

export const notifications = {
  list: () => client.get("/notifications"),
  read: (id) => client.post(`/notifications/${id}/read`),
  readAll: () => client.post("/notifications/read-all"),
  remove: (id) => client.delete(`/notifications/${id}`),
};
