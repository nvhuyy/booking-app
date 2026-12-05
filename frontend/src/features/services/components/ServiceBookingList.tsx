import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";

import { useBookingsFindByService } from "@/api/generated/endpoints/bookings/bookings";
import type {
  BookingResponseDto,
  BookingsFindByServiceParams,
} from "@/api/generated/models";

import BookingDetailsDialog from "@/features/bookings/components/BookingDetailsDialog";
import BookingItem from "@/features/bookings/components/BookingItem";
import BookingFiltersPanel from "./BookingFilters";
import BookingPagination from "./BookingPagination";
import {
  DEFAULT_BOOKING_FILTERS,
  type BookingFilters,
} from "../utils/booking-filters";

const PAGE_LIMIT = 3;

interface ServiceBookingListProps {
  serviceId: string;
  canConfirmBookings: boolean;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "Vui lòng thử lại.";
}

export default function ServiceBookingList({
  serviceId,
  canConfirmBookings,
}: ServiceBookingListProps) {
  const [draftFilters, setDraftFilters] =
    useState<BookingFilters>(DEFAULT_BOOKING_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<BookingFilters>(DEFAULT_BOOKING_FILTERS);
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] =
    useState<BookingResponseDto | null>(null);

  const params: BookingsFindByServiceParams = {
    page,
    limit: PAGE_LIMIT,
    status:
      appliedFilters.status === "ALL" ? undefined : appliedFilters.status,
    from: appliedFilters.from || undefined,
    to: appliedFilters.to || undefined,
  };

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
  } = useBookingsFindByService(serviceId, params, {
    query: {
      placeholderData: keepPreviousData,
    },
  });

  const bookings = data?.items ?? [];
  const meta = data?.meta;

  const applyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  };

  const resetFilters = () => {
    setDraftFilters(DEFAULT_BOOKING_FILTERS);
    setAppliedFilters(DEFAULT_BOOKING_FILTERS);
    setPage(1);
  };

  return (
    <section className="min-w-0 space-y-2">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Lịch đặt dịch vụ
        </h1>
      </div>

      <BookingFiltersPanel
        values={draftFilters}
        onChange={setDraftFilters}
        onApply={applyFilters}
        onReset={resetFilters}
      />

      {isFetching && !isLoading && (
        <p className="text-sm text-muted-foreground">Đang cập nhật...</p>
      )}

      {meta && (
        <BookingPagination
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          limit={meta.limit}
          disabled={isFetching}
          onPageChange={setPage}
        />
      )}

      {isLoading ? (
        <div className="rounded-xl border bg-white p-8 text-center text-muted-foreground">
          Đang tải danh sách lượt đặt...
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          Không thể tải danh sách lượt đặt: {getErrorMessage(error)}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border bg-white p-8 text-center text-muted-foreground">
          Không có lượt đặt khớp với bộ lọc.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <BookingItem
              key={booking.id}
              booking={booking}
              onViewDetails={setSelectedBooking}
            />
          ))}
        </div>
      )}

      {selectedBooking && (
        <BookingDetailsDialog
          booking={selectedBooking}
          serviceId={serviceId}
          canConfirm={canConfirmBookings}
          open
          onOpenChange={(open) => {
            if (!open) setSelectedBooking(null);
          }}
        />
      )}
    </section>
  );
}
