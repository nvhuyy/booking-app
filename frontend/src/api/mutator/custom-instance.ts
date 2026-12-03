import { AXIOS_INSTANCE } from "@/lib/axios-instance";
import type { AxiosError, AxiosRequestConfig } from "axios";

// Custom mutator cho Orval
export const customInstance = <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => {
  return AXIOS_INSTANCE({
    ...config,
    ...options,
  }).then(({ data }) => data);
};

// Error type cho React Query
export type ErrorType<T> = AxiosError<T>;

export type BodyType<T> = T;
