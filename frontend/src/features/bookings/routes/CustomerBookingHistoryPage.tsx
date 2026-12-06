import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  useBookingsFindMyBookings,
} from "@/api/generated/endpoints/bookings/bookings";
import { useUsersMe } from "@/api/generated/endpoints/users/users";
import { Button } from "@/components/ui/button";
import { getUserFacingErrorMessage } from "@/lib/error-messages";
import { Card, CardContent } from "@/components/ui/card";
import {
  formatBookingCurrency,
  formatBookingDateTime,
  getBookingStatusClassName,
  getBookingStatusLabel,
} from "../utils/booking-formatters";
import BookingFiltersPanel from "@/features/services/components/BookingFilters";
import {
  DEFAULT_BOOKING_FILTERS,
  type BookingFilters,
} from "@/features/services/utils/booking-filters";

const PAGE_LIMIT = 10;

export default function CustomerBookingHistoryPage() {
  const [page, setPage] = useState(1);
  const [draftFilters, setDraftFilters] =
    useState<BookingFilters>(DEFAULT_BOOKING_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<BookingFilters>(DEFAULT_BOOKING_FILTERS);
  const {
    data: currentUser,
    isLoading: isUserLoading,
  } = useUsersMe({
    query: {
      retry: false,
    },
  });
  const isCustomer = currentUser?.roles.includes("CUSTOMER") ?? false;
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useBookingsFindMyBookings(
    {
      page,
      limit: PAGE_LIMIT,
      status:
        appliedFilters.status === "ALL" ? undefined : appliedFilters.status,
      from: appliedFilters.from || undefined,
      to: appliedFilters.to || undefined,
    },
    {
      query: {
        enabled: isCustomer,
        retry: false,
        placeholderData: keepPreviousData,
      },
    },
  );

  if (isUserLoading) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        Đang kiểm tra tài khoản...
      </p>
    );
  }

  if (!isCustomer) {
    return (
      <section className="mx-auto max-w-xl space-y-3 py-12 text-center">
        <h1 className="text-2xl font-bold tracking-tight">
          Lịch sử đặt lịch
        </h1>
        <p className="text-muted-foreground">
          Vui lòng đăng nhập bằng tài khoản khách hàng để xem lịch sử đặt lịch.
        </p>
        <Button asChild>
          <Link to="/">Quay lại trang chủ</Link>
        </Button>
      </section>
    );
  }

  const handleApplyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  };

  const handleResetFilters = () => {
    setDraftFilters(DEFAULT_BOOKING_FILTERS);
    setAppliedFilters(DEFAULT_BOOKING_FILTERS);
    setPage(1);
  };

  const hasActiveFilters =
    appliedFilters.status !== "ALL" ||
    Boolean(appliedFilters.from) ||
    Boolean(appliedFilters.to);

  return (
    <section className="space-y-1.5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Lịch sử đặt lịch
        </h1>
      </div>

      <BookingFiltersPanel
        values={draftFilters}
        onChange={setDraftFilters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />

      {isFetching && !isLoading && (
        <p className="text-sm text-muted-foreground">Đang cập nhật...</p>
      )}

      {data && data.meta.totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Trang {data.meta.page} / {data.meta.totalPages} · {data.meta.total}{" "}
            lịch đặt
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              disabled={data.meta.page <= 1 || isFetching}
              onClick={() => setPage((currentPage) => currentPage - 1)}
              aria-label="Trang trước"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={
                data.meta.page >= data.meta.totalPages || isFetching
              }
              onClick={() => setPage((currentPage) => currentPage + 1)}
              aria-label="Trang tiếp theo"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-xl border bg-white p-8 text-center text-muted-foreground">
          Đang tải lịch sử đặt lịch...
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive"
        >
          <p>
            {getUserFacingErrorMessage(
              error,
              "Không thể tải lịch sử đặt lịch. Vui lòng thử lại.",
            )}
          </p>
          <Button variant="outline" onClick={() => void refetch()}>
            Thử lại
          </Button>
        </div>
      ) : data?.items.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white p-10 text-center">
          <p className="font-medium">
            {hasActiveFilters
              ? "Không có lịch đặt phù hợp với bộ lọc."
              : "Bạn chưa có lịch đặt nào."}
          </p>
          {hasActiveFilters ? (
            <Button
              variant="outline"
              className="mt-4"
              onClick={handleResetFilters}
            >
              Xóa bộ lọc
            </Button>
          ) : (
            <Button asChild className="mt-4">
              <Link to="/">Khám phá dịch vụ</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {data?.items.map((booking) => (
            <Card key={booking.id} size="sm">
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">
                      {booking.service.name}
                    </h2>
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
                  <p>
                    Lịch hẹn: {formatBookingDateTime(booking.startTime)}
                  </p>
                  <p>
                    Đặt lúc: {formatBookingDateTime(booking.createdAt)}
                  </p>
                  <p>
                    {booking.numBookingSlot} lượt ·{" "}
                    {booking.sessionMinutesAtBooking} phút/lượt
                  </p>
                  <p className="font-semibold">
                    {formatBookingCurrency(booking.priceAtBooking)}
                  </p>
                  {booking.note && (
                    <p className="text-muted-foreground sm:col-span-2">
                      Ghi chú: {booking.note}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
