import axios, { type AxiosError } from "axios";

const TECHNICAL_MESSAGE_PATTERN =
  /^(?:request failed with status code \d{3}|bad request|unauthorized|forbidden|not found|conflict|internal server error|bad gateway|service unavailable|gateway timeout)\.?$/i;
const HTTP_STATUS_PATTERN = /(?:status code|http status|http)\D{0,8}\d{3}/i;

function getApiMessage(error: AxiosError<unknown>): string | undefined {
  const data = error.response?.data;
  const message =
    typeof data === "object" && data !== null && "message" in data
      ? data.message
      : undefined;
  const text = Array.isArray(message)
    ? message.filter((item): item is string => typeof item === "string").join(", ")
    : typeof message === "string"
      ? message
      : "";
  const normalized = text.trim();

  if (
    !normalized ||
    TECHNICAL_MESSAGE_PATTERN.test(normalized) ||
    HTTP_STATUS_PATTERN.test(normalized)
  ) {
    return undefined;
  }

  return normalized;
}

export function getUserFacingErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (!axios.isAxiosError(error)) return fallback;

  const status = error.response?.status;
  const apiMessage = getApiMessage(error);

  if (status === 401) {
    if (
      error.config?.url?.includes("/auth/change-password") &&
      apiMessage
    ) {
      return apiMessage;
    }

    return error.config?.url?.includes("/auth/login")
      ? "Email hoặc mật khẩu không chính xác."
      : "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  }

  if (status === 403) {
    if (error.config?.url?.includes("/auth/login")) {
      return apiMessage ?? "Email chưa được xác minh. Vui lòng kiểm tra hộp thư.";
    }

    return "Bạn không có quyền thực hiện thao tác này.";
  }

  if (status === 400) {
    return apiMessage ?? "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.";
  }

  if (status === 404) {
    return apiMessage ?? "Không tìm thấy thông tin yêu cầu.";
  }

  if (status === 502 || status === 503 || status === 504 || (status && status >= 500)) {
    return "Hệ thống đang tạm thời gặp sự cố. Vui lòng thử lại sau.";
  }

  if (apiMessage) return apiMessage;

  if (!error.response) {
    return "Không thể kết nối đến hệ thống. Vui lòng kiểm tra kết nối và thử lại.";
  }

  return fallback;
}
