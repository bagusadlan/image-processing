import axios, { type AxiosError, type AxiosResponse } from "axios";
import type { ApiErrorBody, ApiSuccess } from "@/types/api";

const baseURL = import.meta.env.VITE_API_URL ?? "";

export const api = axios.create({
  baseURL: baseURL === "" ? undefined : baseURL,
});

api.interceptors.response.use(
  (res: AxiosResponse) => {
    const d = res.data as ApiSuccess<unknown> | ApiErrorBody;
    if (
      d &&
      typeof d === "object" &&
      "status" in d &&
      d.status === "error"
    ) {
      return Promise.reject(new Error((d as ApiErrorBody).message));
    }
    return res;
  },
  (err: AxiosError<ApiErrorBody>) => {
    const msg = err.response?.data?.message ?? err.message;
    return Promise.reject(new Error(msg));
  }
);
