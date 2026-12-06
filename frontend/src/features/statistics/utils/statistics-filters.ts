import {
  BookingsGetStatisticsStatus,
  type BookingStatisticsByStatusDtoStatus,
} from "@/api/generated/models";

export interface StatisticsFilters {
  from: string;
  to: string;
  month: string;
  status: "ALL" | BookingsGetStatisticsStatus;
  serviceId: "ALL" | string;
}

export const DEFAULT_STATISTICS_FILTERS: StatisticsFilters = {
  from: "",
  to: "",
  month: "",
  status: "ALL",
  serviceId: "ALL",
};

export const STATISTICS_STATUS_OPTIONS: {
  value: BookingsGetStatisticsStatus;
  label: string;
  color: string;
}[] = [
  {
    value: BookingsGetStatisticsStatus.PENDING_PAYMENT,
    label: "Chờ thanh toán",
    color: "#f59e0b",
  },
  {
    value: BookingsGetStatisticsStatus.CONFIRMED,
    label: "Đã xác nhận",
    color: "#3b82f6",
  },
  {
    value: BookingsGetStatisticsStatus.COMPLETED,
    label: "Hoàn thành",
    color: "#10b981",
  },
  {
    value: BookingsGetStatisticsStatus.EXPIRED,
    label: "Hết hạn",
    color: "#78716c",
  },
  {
    value: BookingsGetStatisticsStatus.CANCELLED,
    label: "Đã hủy",
    color: "#f43f5e",
  },
  {
    value: BookingsGetStatisticsStatus.NO_SHOW,
    label: "Không đến",
    color: "#f97316",
  },
];

export const STATUS_COLOR_MAP: Record<
  BookingStatisticsByStatusDtoStatus,
  string
> = {
  PENDING_PAYMENT: "#f59e0b",
  CONFIRMED: "#3b82f6",
  COMPLETED: "#10b981",
  EXPIRED: "#78716c",
  CANCELLED: "#f43f5e",
  NO_SHOW: "#f97316",
};

export function formatDayLabel(isoDay: string): string {
  const parts = isoDay.split("-");
  if (parts.length !== 3) return isoDay;
  return `${parts[2]}/${parts[1]}`;
}

export function formatMonthLabel(isoMonth: string): string {
  const parts = isoMonth.split("-");
  if (parts.length !== 2) return isoMonth;
  return `${parts[1]}/${parts[0]}`;
}

export function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1)} tỷ`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)} tr`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return String(value);
}
