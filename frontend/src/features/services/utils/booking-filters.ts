import type { BookingsFindByServiceStatus } from "@/api/generated/models";
import { BookingsFindByServiceStatus as BookingStatus } from "@/api/generated/models";

export interface BookingFilters {
  status: "ALL" | BookingsFindByServiceStatus;
  from: string;
  to: string;
}

export const DEFAULT_BOOKING_FILTERS: BookingFilters = {
  status: "ALL",
  from: "",
  to: "",
};

export const BOOKING_STATUS_OPTIONS: {
  value: BookingsFindByServiceStatus;
  label: string;
}[] = [
  { value: BookingStatus.PENDING_PAYMENT, label: "Chờ thanh toán" },
  { value: BookingStatus.CONFIRMED, label: "Đã xác nhận" },
  { value: BookingStatus.COMPLETED, label: "Hoàn thành" },
  { value: BookingStatus.EXPIRED, label: "Hết hạn" },
  { value: BookingStatus.CANCELLED, label: "Đã hủy" },
  { value: BookingStatus.NO_SHOW, label: "Không đến" },
];
