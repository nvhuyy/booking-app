import type { BookingResponseDto } from "@/api/generated/models";

const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

const STATUS_LABELS: Record<BookingResponseDto["status"], string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Hoàn thành",
  EXPIRED: "Hết hạn",
  CANCELLED: "Đã hủy",
  NO_SHOW: "Không đến",
};

const STATUS_STYLES: Record<BookingResponseDto["status"], string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  EXPIRED: "bg-stone-100 text-stone-700",
  CANCELLED: "bg-rose-100 text-rose-800",
  NO_SHOW: "bg-orange-100 text-orange-800",
};

export function formatBookingDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date);
}

export function formatBookingCurrency(value: number) {
  return currencyFormatter.format(value);
}

export function getBookingStatusLabel(status: BookingResponseDto["status"]) {
  return STATUS_LABELS[status];
}

export function getBookingStatusClassName(
  status: BookingResponseDto["status"],
) {
  return STATUS_STYLES[status];
}
