import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Wallet,
} from "lucide-react";
import type { BookingStatisticsSummaryDto } from "@/api/generated/models";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBookingCurrency } from "@/features/bookings/utils/booking-formatters";

interface StatisticsSummaryCardsProps {
  summary: BookingStatisticsSummaryDto;
}

export default function StatisticsSummaryCards({
  summary,
}: StatisticsSummaryCardsProps) {
  const cards = [
    {
      title: "Tổng lượt đặt",
      value: summary.totalBookings.toLocaleString("vi-VN"),
      subtitle: `${summary.totalSlots.toLocaleString("vi-VN")} slot dịch vụ đã đặt`,
      icon: CalendarCheck2,
      iconClass: "bg-amber-100 text-amber-700",
    },
    {
      title: "Doanh thu ghi nhận",
      value: formatBookingCurrency(summary.confirmedRevenue),
      subtitle: `TB ${formatBookingCurrency(summary.averageBookingValue)} / đơn đã xác nhận`,
      icon: Wallet,
      iconClass: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Tỷ lệ xác nhận / hoàn thành",
      value: `${summary.completionRate}%`,
      subtitle: `${summary.paidBookingsCount} thành công · ${summary.cancelledBookingsCount} hủy / hết hạn`,
      icon: CheckCircle2,
      iconClass: "bg-blue-100 text-blue-700",
    },
    {
      title: "Chờ thanh toán",
      value: formatBookingCurrency(summary.pendingRevenue),
      subtitle: "Giá trị từ các đơn đang giữ chỗ",
      icon: Clock,
      iconClass: "bg-stone-100 text-stone-700",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ title, value, subtitle, icon: Icon, iconClass }) => (
        <Card key={title}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {title}
            </CardTitle>
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${iconClass}`}
            >
              <Icon className="size-4" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
