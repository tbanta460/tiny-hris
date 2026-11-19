"use client";
import axios from "axios";
import type { ApiErrorBody } from "@/Types/api";
export class ApiError extends Error {
  constructor(
    public status: number,
    public body: ApiErrorBody,
  ) {
    super(body.error);
    this.name = "ApiError";
  }
}
// Browser transport only. Server database credentials never enter this module.
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api",
  withCredentials: true,
  timeout: 20000,
  headers: { Accept: "application/json" },
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) return Promise.reject(error);
    const body = error.response?.data as ApiErrorBody | undefined;
    return Promise.reject(
      new ApiError(
        error.response?.status ?? 0,
        body?.error
          ? body
          : {
              error:
                error.code === "ECONNABORTED"
                  ? "Permintaan melewati batas waktu. Muat ulang kondisi terbaru."
                  : "Server belum dapat dihubungi.",
            },
      ),
    );
  },
);
