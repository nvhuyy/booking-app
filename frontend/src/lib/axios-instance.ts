import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { authRefresh } from "@/api/generated/endpoints/auth/auth"; // sửa lại path theo output của Orval
import { useAuthStore } from "@/features/auth/stores/auth-store";

export const AXIOS_INSTANCE = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true, // có gửi/nhận HttpOnly cookie (chứa refresh token) ko
});

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string | null) => void;
  reject: (err: unknown) => void;
}> = [];

function flushQueue(error: unknown, token: string | null = null) {
  pendingQueue.forEach((item) => {
    if (error) item.reject(error);
    else item.resolve(token);
  });
  pendingQueue = [];
}

// Gắn accessToken nếu có
AXIOS_INSTANCE.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Tự refresh khi gặp 401 (trừ chính các route auth)
AXIOS_INSTANCE.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    const url = originalRequest?.url ?? "";
    const isAuthEndpoint =
      url.includes("/auth/login") ||
      url.includes("/auth/register") ||
      url.includes("/auth/refresh");

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isAuthEndpoint
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    // Đang có request refresh khác chạy -> xếp hàng chờ token mới
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({
          resolve: (newToken) => {
            if (newToken && originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
            }
            resolve(AXIOS_INSTANCE(originalRequest));
          },
          reject,
        });
      });
    }

    isRefreshing = true;

    try {
      // Gọi qua hàm Orval gen (đi qua customInstance -> AXIOS_INSTANCE).
      // Không bị lặp vì isAuthEndpoint đã loại /auth/refresh khỏi nhánh xử lý 401.
      const { accessToken } = await authRefresh();

      useAuthStore.getState().setAccessToken(accessToken);
      flushQueue(null, accessToken);

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      }
      return AXIOS_INSTANCE(originalRequest);
    } catch (refreshError) {
      flushQueue(refreshError, null);
      useAuthStore.getState().clearAuth(); // xoá token; điều hướng về login ở nơi khác (xem ghi chú)
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
