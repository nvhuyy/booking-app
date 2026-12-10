import { CalendarDays, Clock, Eye } from "lucide-react";

import type { BookingResponseDto } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  formatBookingCurrency,
  formatBookingDateTime,
  getBookingStatusClassName,
  getBookingStatusLabel,
} from "../utils/booking-formatters";

interface BookingItemProps {
  booking: BookingResponseDto;
  onViewDetails: (booking: BookingResponseDto) => void;
}

export default function BookingItem({
  booking,
  onViewDetails,
}: BookingItemProps) {
  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">
              Khách: {booking.customer?.email ?? `Khách hàng ${booking.customerId}`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Mã đặt lịch: {booking.id}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${getBookingStatusClassName(booking.status)}`}
          >
            {getBookingStatusLabel(booking.status)}
          </span>
        </div>

        <div className="grid gap-2 border-t pt-3 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="size-4 shrink-0" />
            <span>Lịch hẹn: {formatBookingDateTime(booking.startTime)}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="size-4 shrink-0" />
            <span>Đặt lúc: {formatBookingDateTime(booking.createdAt)}</span>
          </div>
          <span>
            {booking.numBookingSlot} người ·{" "}
            <strong className="text-foreground">
              {formatBookingCurrency(booking.priceAtBooking)}
            </strong>
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="justify-self-start sm:justify-self-end"
            onClick={() => onViewDetails(booking)}
          >
            <Eye className="mr-1.5 size-4" />
            Chi tiết
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
