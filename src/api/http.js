import axios from "axios";

export const TOKEN_KEY = "makhzany_token";

const rawBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const baseURL = rawBaseUrl.replace(/\/+$/, "");

const http = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const isAuthEntry = (url = "") => /\/auth\/(login|setup|status)$/.test(url);

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const isTimeout = error.code === "ECONNABORTED";
    const isNetworkError = !error.response;

    let message = "حدث خطأ غير متوقع أثناء الاتصال بالخادم";

    if (isTimeout) {
      message = "انتهت مهلة الاتصال بالخادم، حاول مرة أخرى";
    } else if (isNetworkError) {
      message =
        "تعذر الوصول إلى الخادم، تأكد من الاتصال بالإنترنت أو تشغيل الـ Backend";
    } else {
      message =
        error.response?.data?.message ||
        `فشل تنفيذ الطلب (رمز الحالة: ${error.response.status})`;
    }

    if (error.response?.status === 401 && !isAuthEntry(error.config?.url)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("auth:logout"));
    }

    const normalizedError = new Error(message);
    normalizedError.status = error.response?.status || null;
    normalizedError.data = error.response?.data || null;
    normalizedError.originalError = error;

    return Promise.reject(normalizedError);
  },
);

export default http;
