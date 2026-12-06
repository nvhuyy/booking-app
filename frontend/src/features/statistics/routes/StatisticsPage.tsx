import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link } from "react-router";
import { toast } from "sonner";

import { useBookingsGetStatistics } from "@/api/generated/endpoints/bookings/bookings";
import { useListServices } from "@/api/generated/endpoints/services/services";
import { useUsersMe } from "@/api/generated/endpoints/users/users";
import { Button } from "@/components/ui/button";
import { getUserFacingErrorMessage } from "@/lib/error-messages";
import StatisticsCharts from "../components/StatisticsCharts";
import StatisticsFiltersPanel from "../components/StatisticsFiltersPanel";
import StatisticsSummaryCards from "../components/StatisticsSummaryCards";
import {
  DEFAULT_STATISTICS_FILTERS,
  type StatisticsFilters,
} from "../utils/statistics-filters";

export default function StatisticsPage() {
  const [draftFilters, setDraftFilters] = useState<StatisticsFilters>(
    DEFAULT_STATISTICS_FILTERS,
  );
  const [appliedFilters, setAppliedFilters] = useState<StatisticsFilters>(
    DEFAULT_STATISTICS_FILTERS,
  );

  const { data: currentUser, isLoading: isUserLoading } = useUsersMe({
    query: {
      retry: false,
    },
  });

  const canViewStatistics = Boolean(
    currentUser?.roles.some((role) => role === "STAFF" || role === "ADMIN"),
  );

  const { data: servicesData } = useListServices(
    { page: 1, limit: 100 },
    {
      query: {
        enabled: canViewStatistics,
        retry: false,
      },
    },
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useBookingsGetStatistics(
      {
        from: appliedFilters.from || undefined,
        to: appliedFilters.to || undefined,
        month: appliedFilters.month || undefined,
        status:
          appliedFilters.status === "ALL" ? undefined : appliedFilters.status,
        serviceId:
          appliedFilters.serviceId === "ALL"
            ? undefined
            : appliedFilters.serviceId,
      },
      {
        query: {
          enabled: canViewStatistics,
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

  if (!canViewStatistics) {
    return (
      <section className="mx-auto max-w-xl space-y-3 py-12 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Thống kê</h1>
        <p className="text-muted-foreground">
          Chỉ tài khoản nhân viên (STAFF) hoặc quản trị viên (ADMIN) mới có
          quyền truy cập trang thống kê.
        </p>
        <Button asChild>
          <Link to="/">Quay lại trang chủ</Link>
        </Button>
      </section>
    );
  }

  const handleApplyFilters = () => {
    if (
      draftFilters.from &&
      draftFilters.to &&
      draftFilters.from > draftFilters.to
    ) {
      toast.error("Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.");
      return;
    }

    setAppliedFilters({ ...draftFilters });
  };

  const handleResetFilters = () => {
    setDraftFilters(DEFAULT_STATISTICS_FILTERS);
    setAppliedFilters(DEFAULT_STATISTICS_FILTERS);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Thống kê đặt lịch
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Theo dõi lượt đặt, doanh thu và tỷ lệ trạng thái theo ngày, tháng
            và dịch vụ.
          </p>
        </div>
        {isFetching && !isLoading && (
          <p className="text-sm text-muted-foreground">Đang cập nhật...</p>
        )}
      </div>

      <StatisticsFiltersPanel
        values={draftFilters}
        services={servicesData?.items ?? []}
        onChange={setDraftFilters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />

      {isLoading ? (
        <div className="rounded-xl border bg-white p-10 text-center text-muted-foreground">
          Đang tải dữ liệu thống kê...
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive"
        >
          <p>
            {getUserFacingErrorMessage(
              error,
              "Không thể tải dữ liệu thống kê. Vui lòng thử lại.",
            )}
          </p>
          <Button variant="outline" onClick={() => void refetch()}>
            Thử lại
          </Button>
        </div>
      ) : data ? (
        <>
          <StatisticsSummaryCards summary={data.summary} />
          <StatisticsCharts
            byDay={data.byDay}
            byMonth={data.byMonth}
            byStatus={data.byStatus}
            byService={data.byService}
          />
        </>
      ) : null}
    </section>
  );
}
